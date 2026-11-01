"use client";

import { useState, useTransition } from "react";
import { Copy } from "lucide-react";
import { Button, Card, CardTitle, ButtonLink, inputClass, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { createInvitation, leaveGroup, revokeInvitations } from "@/app/actions/onboarding";
import { relativeTime } from "@/lib/format";

export function GroupPanel({ group, partnerName, liveInviteExpires }: { group: { name: string } | null; partnerName: string | null; liveInviteExpires: string | null }) {
  const [url, setUrl] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();

  if (!group) {
    return (
      <Card id="group">
        <CardTitle>Study group</CardTitle>
        <p className="mb-3 text-sm text-muted">You&apos;re not in a group.</p>
        <ButtonLink href="/onboarding">Create or join a group</ButtonLink>
      </Card>
    );
  }

  return (
    <Card id="group">
      <CardTitle>Study group</CardTitle>
      <p className="font-bold">{group.name}</p>
      <p className="text-sm text-muted">{partnerName ? `With ${partnerName}` : "Waiting for your partner to join"}</p>
      {!partnerName && (
        <div className="mt-4 space-y-2">
          {url ? (
            <div className="flex gap-2">
              <input readOnly value={url} className={cn(inputClass, "font-mono text-xs")} aria-label="Invite link" onFocus={(e) => e.target.select()} />
              <Button variant="secondary" aria-label="Copy" onClick={async () => { try { await navigator.clipboard.writeText(url); toast({ kind: "success", title: "Copied" }); } catch { /* manual copy */ } }}><Copy className="size-4" /></Button>
            </div>
          ) : (
            <p className="text-xs text-muted">{liveInviteExpires ? `An invite link is active (expires ${relativeTime(liveInviteExpires)}). For security we only show links once — create a new one if you lost it.` : "No active invite link."}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={pending} onClick={() => start(async () => {
              const r = await createInvitation();
              if (!r.ok) return toast({ kind: "error", title: r.error });
              setUrl(`${window.location.origin}/join/${r.data.token}`);
            })}>{liveInviteExpires ? "Create new link" : "Create invite link"}</Button>
            {liveInviteExpires && <Button size="sm" variant="ghost" disabled={pending} onClick={() => start(async () => { await revokeInvitations(); setUrl(null); toast({ kind: "info", title: "Invite links revoked" }); })}>Revoke links</Button>}
          </div>
        </div>
      )}
      <div className="mt-5 border-t border-line pt-4">
        {confirmLeave ? (
          <div className="space-y-2">
            <p className="text-sm text-ink-soft">Leaving keeps all your own progress, but your partner will no longer see it and shared challenges stop. Continue?</p>
            <div className="flex gap-2">
              <Button variant="danger" size="sm" disabled={pending} onClick={() => start(async () => { const r = await leaveGroup(); if (r && !r.ok) toast({ kind: "error", title: r.error }); })}>Leave group</Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmLeave(false)}>Cancel</Button>
            </div>
          </div>
        ) : <Button variant="ghost" size="sm" onClick={() => setConfirmLeave(true)}>Leave group…</Button>}
      </div>
    </Card>
  );
}
