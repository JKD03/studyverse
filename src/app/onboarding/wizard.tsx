"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Copy, Link2, Users } from "lucide-react";
import { CharacterPicker, type AvatarMeta } from "@/components/characters/character-picker";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Button, Card, Field, inputClass, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { acceptInvitation, createGroup, createInvitation, saveBasics } from "@/app/actions/onboarding";
import { LANGUAGE_LABEL } from "@/lib/format";

type Step = "profile" | "character" | "group" | "invite" | "done";
const STEPS: { id: Step; label: string }[] = [
  { id: "profile", label: "About you" }, { id: "character", label: "Character" }, { id: "group", label: "Study group" },
];

export function OnboardingWizard({ initialStep, profile, avatars, joinPath, prefs }: {
  initialStep: Step;
  profile: { displayName: string; language: string; avatarId: string | null };
  avatars: AvatarMeta[];
  joinPath: string | null;
  prefs: { enable3d: boolean; reducedMotion: boolean };
}) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState<Step>(initialStep === "done" ? "invite" : initialStep);
  const [name, setName] = useState(profile.displayName);
  const [language, setLanguage] = useState(profile.language);
  const [groupName, setGroupName] = useState("");
  const [inviteInput, setInviteInput] = useState(joinPath ?? "");
  const [invite, setInvite] = useState<{ url: string; expiresAt: string } | null>(null);
  const [pending, start] = useTransition();

  const stepIndex = STEPS.findIndex((s) => s.id === step);

  const submitBasics = () => start(async () => {
    const r = await saveBasics({ displayName: name, language: language as "python", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    if (!r.ok) return toast({ kind: "error", title: r.error });
    setStep("character");
  });

  const submitGroup = () => start(async () => {
    const r = await createGroup(groupName || `${name}'s study universe`);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    const inv = await createInvitation();
    if (inv.ok) setInvite({ url: `${window.location.origin}/join/${inv.data.token}`, expiresAt: inv.data.expiresAt });
    setStep("invite");
  });

  const submitJoin = () => start(async () => {
    const r = await acceptInvitation(inviteInput);
    if (r && !r.ok) toast({ kind: "error", title: r.error });
  });

  const copy = async () => {
    if (!invite) return;
    try {
      await navigator.clipboard.writeText(invite.url);
      toast({ kind: "success", title: "Invite link copied" });
    } catch {
      toast({ kind: "info", title: "Copy the link manually", body: invite.url });
    }
  };

  return (
    <div>
      <div className="mb-8 flex items-center gap-3">
        <CharacterSvg id={profile.avatarId ?? "bunny"} size={52} mood="happy" animated={!prefs.reducedMotion} />
        <div>
          <p className="text-sm font-bold text-primary-500">Welcome to Studyverse</p>
          <h1 className="font-display text-title-1 font-semibold">Let&apos;s set up your universe</h1>
        </div>
      </div>

      {step !== "invite" && (
        <ol className="mb-8 flex gap-2" aria-label="Onboarding progress">
          {STEPS.map((s, i) => (
            <li key={s.id} aria-current={s.id === step ? "step" : undefined}
              className={cn("flex flex-1 items-center gap-2 rounded-full border px-3 py-2 text-sm font-bold",
                i < stepIndex ? "border-mint-300 bg-mint-100 text-mint-700" : i === stepIndex ? "border-primary-300 bg-primary-100 text-primary-700" : "border-line text-muted")}>
              <span className="grid size-6 place-items-center rounded-full bg-surface text-xs">{i + 1}</span>
              <span className="hidden sm:inline">{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      {step === "profile" && (
        <Card className="max-w-xl">
          <form onSubmit={(e) => { e.preventDefault(); submitBasics(); }} className="space-y-5">
            <Field label="Display name" hint="Your partner sees this. 1–40 characters." htmlFor="name">
              <input id="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required autoFocus />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-sm font-bold">Interview language</legend>
              <p className="mb-2 text-xs text-muted">Code examples default to this language. You can change it later.</p>
              <div className="flex flex-wrap gap-2">
                {["python", "java", "cpp", "javascript", "go"].map((l) => (
                  <label key={l} className={cn("cursor-pointer rounded-full border px-4 py-2 text-sm font-bold",
                    language === l ? "border-secondary-300 bg-secondary-100 text-secondary-700 dark:bg-secondary-700/25 dark:text-secondary-100" : "border-line text-ink-soft")}>
                    <input type="radio" name="language" value={l} checked={language === l} onChange={() => setLanguage(l)} className="sr-only" />
                    {LANGUAGE_LABEL[l]}
                  </label>
                ))}
              </div>
            </fieldset>
            <Button type="submit" size="lg" pending={pending} disabled={!name.trim()}>{pending ? "Saving…" : "Continue"} <ArrowRight className="size-4" /></Button>
          </form>
        </Card>
      )}

      {step === "character" && (
        <CharacterPicker avatars={avatars} current={profile.avatarId} enable3d={prefs.enable3d} reducedMotion={prefs.reducedMotion}
          confirmLabel="Choose & continue" onDone={() => { setStep("group"); router.refresh(); }} />
      )}

      {step === "group" && (
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <h2 className="flex items-center gap-2 font-display text-title-3 font-semibold"><Users className="size-5 text-primary-500" /> Create a study group</h2>
            <p className="mt-1 text-sm text-muted">You&apos;ll get a private invite link for your partner. Groups have exactly two members.</p>
            <form onSubmit={(e) => { e.preventDefault(); submitGroup(); }} className="mt-4 space-y-4">
              <Field label="Group name" htmlFor="gname">
                <input id="gname" className={inputClass} value={groupName} maxLength={60} onChange={(e) => setGroupName(e.target.value)} placeholder={`${name || "Our"}'s study universe`} />
              </Field>
              <Button type="submit" pending={pending}>{pending ? "Creating…" : "Create group"}</Button>
            </form>
          </Card>
          <Card>
            <h2 className="flex items-center gap-2 font-display text-title-3 font-semibold"><Link2 className="size-5 text-secondary-500" /> Join your partner</h2>
            <p className="mt-1 text-sm text-muted">Paste the invite link your partner sent you.</p>
            <form onSubmit={(e) => { e.preventDefault(); submitJoin(); }} className="mt-4 space-y-4">
              <Field label="Invite link" htmlFor="invite">
                <input id="invite" className={inputClass} value={inviteInput} onChange={(e) => setInviteInput(e.target.value)} placeholder="https://…/join/…" required />
              </Field>
              <Button type="submit" variant="secondary" pending={pending} disabled={!inviteInput}>{pending ? "Joining…" : "Join group"}</Button>
            </form>
          </Card>
        </div>
      )}

      {step === "invite" && (
        <Card className="max-w-xl">
          <h2 className="font-display text-title-2 font-semibold">Invite your partner</h2>
          <p className="mt-1 text-sm text-muted">
            Send this private link to the one person you&apos;re studying with. It works once and expires in 72 hours.
            You can create a new one any time in Settings.
          </p>
          {invite ? (
            <div className="mt-4 flex gap-2">
              <input readOnly value={invite.url} className={cn(inputClass, "font-mono text-xs")} aria-label="Invite link" onFocus={(e) => e.target.select()} />
              <Button variant="secondary" onClick={copy} aria-label="Copy invite link"><Copy className="size-4" /></Button>
            </div>
          ) : (
            <Button className="mt-4" variant="secondary" pending={pending} onClick={() => start(async () => {
              const inv = await createInvitation();
              if (!inv.ok) return toast({ kind: "error", title: inv.error });
              setInvite({ url: `${window.location.origin}/join/${inv.data.token}`, expiresAt: inv.data.expiresAt });
            })}>Generate invite link</Button>
          )}
          <Button className="mt-6" size="lg" onClick={() => router.push("/dashboard")}>Go to my dashboard <ArrowRight className="size-4" /></Button>
        </Card>
      )}
    </div>
  );
}
