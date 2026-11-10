# Assessments and the question bank

## Question bank

Every topic's questions come from two places, compiled into `supabase/seed.sql` by `npm run seed:generate`:

- the topic's original `quiz` array in `content/<track>.ts`, and
- `content/bank/<track>.ts`, appended after it (see `content/bank/index.ts`).

Question IDs are positional (`<topic>:q<n>`), so **only ever append** to a topic's list. `npm run seed:check` fails if any
topic has fewer than 20 questions (enough for a full mastery test) or if a question is malformed.

| Format | Authoring helper | Graded how |
|---|---|---|
| Single choice | `mc(d, q, options, answerIndex, why, { notes })` | Server, exact index |
| Multi-select | `ms(d, q, options, [indices], why)` | Server, all-or-nothing |
| Numeric | `num(d, q, value, why, { tolerance })` | Server, within tolerance |
| Short text | `txt(d, q, [accepted…], why)` | Server, case- and punctuation-insensitive |
| Ordering | `ord(d, q, stepsInCorrectOrder, why)` | Server; steps are shuffled deterministically for display |
| Written | `open(d, q, rubric, modelAnswer)` | Self-review against the rubric after submitting; never earns XP |

Optional extras: `context` (Markdown: code, schema plus sample rows, requirements), `hints`, `notes` (why each option is
right or wrong), `concepts`, `minutes`, `related`, `source`.

SQL questions in `content/bank/db.ts` share one sample schema. `tests/db/sql-bank.test.ts` runs their queries against that
data in an isolated in-memory Postgres, so the stated answers are machine-checked. `tests/db/seed.test.ts` answers every
auto-graded question in the generated seed with its stored key and checks it grades correct.

## Modes

Each topic's questions are split into three **disjoint pools** (`content/pools.ts`, stored as `quiz_questions.pool`), so
the quick quiz, topic test and mastery test never share a question: the easiest questions form the quick pool, the
hardest form the mastery pool, and the middle band is the topic pool. Every pool is bigger than one attempt (at least
7 / 18 / 24 auto-graded questions, enforced by `npm run seed:check`) so retakes draw a different mix. Timed, track and
mixed tests draw from all pools.

| Mode | Questions | Counts towards topic score | XP |
|---|---|---|---|
| Quick quiz | 5 from the topic's quick pool, hints shown | No (practice) | None |
| Topic test | 15 from the topic pool, at most 1 written | Yes | Pass and perfect bonuses, once per topic |
| Timed challenge | 5–30, chosen limit | Yes, if topic-scoped | As topic test |
| Mastery test | 20 from the mastery pool, at most 2 written | Yes | `mastery_test` at 80%+, once per topic |
| Track assessment | 10–40 spread across the track | No | `track_test` at 70%+, once per track |
| Mixed interview test | 10–30 across all tracks | No | `mixed_test` at 70%+, once per ISO week |
| Revision quiz | Up to 20 due questions | No | `question_review` per due question answered correctly, once per review step |
| Mock interview | Existing `/mock-interview` flow | — | Existing rules |

Displayed durations are computed from the questions' `minutes`, not hard-coded.

## Integrity

- `quiz_answer_keys` is not readable by clients; `get_assessment` includes keys only after an attempt is submitted.
- The server selects questions (`md5(seed || id)` ordering, so an attempt can be reproduced from its seed) and owns the
  clock: `expires_at` is set on start, saves after the deadline (plus a small grace period) are rejected, and expired
  attempts are scored automatically the next time they're read.
- `submit_assessment` is idempotent: a second call returns the stored result with `xpAwarded: 0`. Every XP award uses a
  dedupe key in `xp_events`.
- Attempts, per-question results and reviews are visible only to their owner (RLS).
- Answers autosave (debounced) and are also kept in `localStorage` until confirmed, so refreshing or going briefly
  offline loses nothing. Each saved answer records when it changed and how often.
- Code isn't executed. Coding skill is practised on linked LeetCode problems; the bank tests approach, complexity and
  tracing. Arbitrary user code must never run on the app server.

## Adaptive revision and recommendations

- Every auto-graded answer updates `question_reviews` (spaced repetition with the intervals in `app_config.srs_intervals`).
  A wrong answer resets to step 0; a correct answer advances only if the review was due, so retaking a quiz can't
  fast-forward the schedule. Weak self-reviews on written answers are scheduled too.
- After each test, `src/lib/recommend.ts` suggests next steps (prerequisite, re-read, practice problem, harder problem,
  mastery test, revision) and lists the results that caused each one. One strong result is never treated as mastery.
- The Assessments page shows accuracy by difficulty, recent trend, pace and repeated mistakes from real answers.
