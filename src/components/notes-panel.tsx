"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { Lock, Trash2, Users } from "lucide-react";
import { Button, cn, inputClass } from "./ui/primitives";
import { useToast } from "./ui/toast";
import { deleteNote, saveNote } from "@/app/actions/learning";
import { relativeTime } from "@/lib/format";
import type { UserNote } from "@/lib/types";

export function NotesPanel({ topicId, problemId, notes, meId, partnerName }: {
  topicId: string | null; problemId: string | null; notes: UserNote[]; meId: string; partnerName: string | null;
}) {
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState<"private" | "group">("private");
  const [pending, start] = useTransition();
  const toast = useToast();
  const path = usePathname();

  const add = () => start(async () => {
    const r = await saveNote({ id: null, topicId, problemId, content, visibility });
    if (!r.ok) return toast({ kind: "error", title: r.error });
    setContent("");
    toast({ kind: "success", title: "Note saved" });
  });

  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="space-y-2">
        <label htmlFor={`note-${topicId ?? problemId}`} className="sr-only">New note</label>
        <textarea id={`note-${topicId ?? problemId}`} value={content} onChange={(e) => setContent(e.target.value)} rows={4} maxLength={10000}
          placeholder="Key insight, a mistake to avoid, a template…" className={cn(inputClass, "resize-y text-sm")} />
        <div className="flex items-center justify-between gap-2">
          <div className="flex rounded-full border border-line p-0.5 text-xs font-bold" role="radiogroup" aria-label="Visibility">
            {(["private", "group"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={visibility === v} onClick={() => setVisibility(v)}
                className={cn("flex items-center gap-1 rounded-full px-2.5 py-1", visibility === v ? "bg-ink text-bg" : "text-muted")}>
                {v === "private" ? <Lock className="size-3" /> : <Users className="size-3" />}{v === "private" ? "Private" : `Share${partnerName ? ` with ${partnerName}` : ""}`}
              </button>
            ))}
          </div>
          <Button type="submit" size="sm" pending={pending} disabled={!content.trim()}>{pending ? "Saving…" : "Save"}</Button>
        </div>
      </form>
      <ul className="mt-4 space-y-2.5">
        {notes.length === 0 && <li className="text-sm text-muted">No notes yet.</li>}
        {notes.map((n) => (
          <li key={n.id} className={cn("rounded-xl border p-3 text-sm", n.user_id === meId ? "border-line bg-surface-2/60" : "border-secondary-200 bg-secondary-50 dark:bg-secondary-700/15")}>
            <p className="whitespace-pre-wrap text-ink-soft">{n.content}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-muted">
              <span className="flex items-center gap-1">
                {n.user_id === meId ? (n.visibility === "group" ? <><Users className="size-3" /> Shared</> : <><Lock className="size-3" /> Private</>) : `From ${partnerName ?? "partner"}`}
                {" · "}{relativeTime(n.updated_at)}
              </span>
              {n.user_id === meId && (
                <button type="button" aria-label="Delete note" className="rounded p-1 hover:bg-coral-100 hover:text-coral-500"
                  onClick={() => start(async () => { const r = await deleteNote(n.id, path); if (!r.ok) toast({ kind: "error", title: r.error }); })}>
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
