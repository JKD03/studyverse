# The study battle

The dashboard opens on a head-to-head between the two members of a group. Everything it shows is computed on the server
from records the database already holds; nothing is estimated, simulated or stored separately.

## Battle points

Battle points are **XP from problem solving, assessments and mock interviews only** (`COMPETITIVE_EVENTS` in
`src/lib/competition.ts`). The point values come from the existing `xp_rules` table:

| Counts | Event types |
|---|---|
| Problems (difficulty-weighted) | `solve_easy`, `solve_medium`, `solve_hard`, `assisted_easy`, `assisted_medium`, `assisted_hard`, `revision_success` |
| Assessments | `quiz_pass`, `quiz_perfect`, `personal_best`, `mastery_test`, `track_test`, `mixed_test`, `question_review` |
| Mock interviews | `mock_complete`, `mock_review` |

Reading notes, focus sessions, roadmap milestones (`topic_complete`, `topic_mastered`, `duo_topic`), challenge rewards and
achievement bonuses still earn XP for your level and the XP leaderboards, but they don't move the battle.

Why this can't be gamed: every XP event is awarded by a `SECURITY DEFINER` function and is unique per user (`xp_events`
dedupe key). A problem scores at its first solve only; failed attempts never score; re-submitting a test returns the stored
result. The browser never awards points.

## Periods and ranks

- **Weekly**: Monday 00:00 to Sunday 23:59 **UTC**, the same window the weekly XP leaderboard already used, so both players
  are always compared over identical ranges.
- **All-time**: every competitive event ever recorded. Weekly resets never touch it.
- Ranks use standard competition ranking (equal points share a rank). "Up from #2" compares with last week's final ranks.

## Other figures

| Figure | Source |
|---|---|
| Problems solved | First solve of each problem (`problem_attempts`), counted in the period; split by problem difficulty |
| Test accuracy | Correct ÷ answered questions in scored topic tests (`quiz_attempts`); shown as "—" when there are none |
| Streak, level | `group_leaderboard()` |
| Roadmap | Completed or mastered topics ÷ all topics (`topic_progress`) |
| Daily chart | Battle points and new problems solved per UTC day; days that haven't happened yet aren't drawn |
| Heatmap | Problem attempts, solves and points per UTC day for the last 26 weeks |
| Skills | Share of topics completed in each track, for both players |

No database migration was needed: all of these tables were already readable by both group members under existing RLS.
