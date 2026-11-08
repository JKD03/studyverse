"use client";

import { useState } from "react";
import { AvatarStage } from "@/components/avatars/avatar-stage";
import { CharacterPicker, type AvatarMeta } from "@/components/characters/character-picker";
import { Card, CardTitle, cn, inputClass } from "@/components/ui/primitives";

export function MeetGallery({ avatars }: { avatars: AvatarMeta[] }) {
  return (
    <>
      <CharacterPicker avatars={avatars} current={null} enable3d reducedMotion={false} confirmable={false} />
      <RoomDemo avatars={avatars} />
    </>
  );
}

/** A preview of the study corner companions live in on the dashboard. */
function RoomDemo({ avatars }: { avatars: AvatarMeta[] }) {
  const [avatarId, setAvatarId] = useState("hamster");
  return (
    <Card className="mt-8 overflow-hidden p-0" data-testid="room-demo">
      <AvatarStage key={avatarId} avatarId={avatarId} variant="room" decor={["decor-plant", "decor-mug", "decor-books", "decor-lights"]}
        height={340} listen={false} className="bg-[#f8ece8] dark:bg-[#2b2233]" />
      <div className="flex flex-wrap items-end justify-between gap-4 p-5">
        <div>
          <CardTitle className="mb-1">Their study corner</CardTitle>
          <p className="text-sm text-muted">Companions live their own little lives: they wander, read, snack and nap. During your focus sessions they study at the desk with you.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="room-avatar">Companion</label>
          <select id="room-avatar" value={avatarId} onChange={(e) => setAvatarId(e.target.value)} className={cn(inputClass, "w-auto")}>
            {avatars.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      </div>
    </Card>
  );
}
