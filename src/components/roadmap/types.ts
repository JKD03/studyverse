export interface Person { name: string; avatarId: string | null; accessory: string | null }
export interface RunningSession { id: string; startedAt: string; plannedMinutes: number }

/** One Monday-to-Sunday week of study time, in minutes per day. */
export interface StudyWeek {
  days: string[];
  todayIndex: number;
  minutes: number[];
  running: RunningSession | null;
  /** Whether your partner can see your study time. */
  shared: boolean;
  partner: { private: boolean; minutes: number[]; running: RunningSession | null } | null;
}
