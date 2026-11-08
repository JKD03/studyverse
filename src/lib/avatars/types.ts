/** Real app events the companions react to (dispatched with emitAvatarEvent). */
export type AvatarEventType =
  | "click" | "hover" | "xp" | "problemSolved" | "achievement" | "levelUp" | "streak"
  | "studyStart" | "studyEnd" | "challenge" | "inactive" | "active";

export interface AvatarEvent {
  type: AvatarEventType;
  amount?: number;
  label?: string;
}

/** What a page asks its study-corner companion to be doing. */
export type AvatarMode = "idle" | "study" | "rest";
