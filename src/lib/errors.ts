// Maps error codes raised by the Postgres RPCs to friendly messages.
const MESSAGES: Record<string, string> = {
  not_authenticated: "Your session has expired. Please sign in again.",
  invalid_display_name: "Display names need 1–40 characters.",
  invalid_language: "Please choose one of the supported languages.",
  invalid_avatar: "That character isn't available.",
  cosmetic_locked: "That cosmetic unlocks at a higher level.",
  too_many_items: "That's a lot of decor — pick up to 12 items.",
  one_wallpaper: "Choose one wallpaper at a time.",
  invalid_group_name: "Group names need 1–60 characters.",
  already_in_group: "You're already in a study group. Leave it first to join another.",
  not_in_group: "You're not in a study group yet.",
  group_full: "This study group already has two members.",
  invalid_invitation: "This invitation link isn't valid. Ask your partner for a new one.",
  invitation_revoked: "This invitation was replaced by a newer one. Ask your partner for the latest link.",
  invitation_used: "This invitation has already been used.",
  invitation_expired: "This invitation has expired. Ask your partner for a new link.",
  invalid_topic: "That topic doesn't exist.",
  invalid_problem: "That problem doesn't exist.",
  invalid_checklist_item: "That checklist item doesn't exist.",
  invalid_hints: "Hints must be between 0 and 10.",
  invalid_duration: "Please enter a duration between 0 and 600 minutes.",
  invalid_confidence: "Confidence must be between 1 and 5.",
  invalid_revision: "That revision item isn't available.",
  rate_limited: "You're going a little fast — take a breath and try again shortly.",
  no_quiz: "This topic doesn't have an assessment yet.",
  invalid_answers: "Please answer every question.",
  session_active: "You already have a focus session running.",
  invalid_session: "That focus session has already ended.",
  invalid_challenge: "That challenge isn't available to your group.",
  challenge_closed: "This challenge has closed.",
  challenge_incomplete: "Not quite there yet — keep going!",
  invalid_mock_kind: "Unknown mock interview type.",
  mock_active: "You already have a mock interview in progress.",
  no_mock_prompts: "No prompts are configured for this mock type.",
  invalid_mock: "That mock interview isn't available.",
  invalid_rubric: "Please score every rubric item from 1 to 4.",
  invalid_solved_count: "Solved count must be between 0 and the number of problems.",
  forbidden: "You don't have access to that.",
  invalid_mode: "Unknown test type.",
  invalid_track: "That track doesn't exist.",
  nothing_due: "Nothing is due for review right now. Missed questions come back here on a schedule.",
  not_found: "That test isn't available.",
  already_submitted: "This test has already been submitted.",
  time_up: "Time's up — your saved answers have been submitted.",
  invalid_question: "That question isn't part of this test.",
  answer_too_long: "That answer is too long — keep it under about 1,000 words.",
  invalid_time: "Choose a time limit between 1 minute and 4 hours.",
  invalid_score: "Choose a score within the rubric.",
  invalid_roadmap_item: "That roadmap item isn't available.",
  invalid_study_day: "You can only change study time for this week, up to today.",
  invalid_study_minutes: "Study time changes by up to 4 hours at once.",
};

export function friendlyError(error: unknown): string {
  const message =
    typeof error === "string" ? error : error && typeof error === "object" && "message" in error ? String(error.message) : "";
  const code = Object.keys(MESSAGES).find((k) => message === k || message.includes(k));
  if (code) return MESSAGES[code];
  if (/JWT|session|auth/i.test(message)) return MESSAGES.not_authenticated;
  return "Something went wrong. Please try again.";
}
