# Curriculum content

All learning content is data in `content/` and is compiled into `supabase/seed.sql`.

```text
content/types.ts         Types + helpers (problemsFor, yt, ytList, babbar)
content/dsa.ts …         One file per track: topics, objectives, prerequisites, quizzes, resources, checklists
content/dsa-problems.ts  Curated LeetCode problems (slug, title, difficulty, pattern, minutes, set, original hint)
content/striver-sheet.ts Striver’s A2Z sheet: sections, groups, steps and the number needed per level
content/roadmap-plan.ts  The 12-week plan: weeks, tasks, daily study goals and the pocket guide
content/notes/<track>/<topic>.md   Reading notes (Markdown)
content/catalog.ts       Characters, cosmetics, achievements, weekly challenge templates, mock prompts
```

## Adding or editing

1. **Topic**: add an entry to the track's `topics` array (unique `id`), list `prereqs`, write ≥ 3 quiz questions, add resources, and create `content/notes/<track>/<id>.md`.
2. **Problem**: add a row to the relevant `problemsFor("<topic>", [...])` list. Use the exact LeetCode slug. Write your own one-line hint — never copy problem statements or editorials.
3. **Video**: use `babbar(id, title, description)` for Love Babbar lessons or `yt(...)`/`ytList(...)` for others, with the title and channel exactly as on YouTube. Only mark `verified` resources you've checked.
4. **Code in notes**: consecutive fenced blocks (```` ```python ````, ```` ```cpp ````, ```` ```java ````) render as tabs that default to the learner's language.
5. **Roadmap**: edit `content/roadmap-plan.ts` or `content/striver-sheet.ts`. Keep task ids and slugs stable, because ticks are saved against them. The generator checks that every section has enough problems at each level and that plan tasks add up to the sheet's numbers.
6. Run:

```bash
npm run seed:check         # validation only
npm run resources:verify   # checks each YouTube URL still exists and matches its channel
npm run seed:generate      # writes supabase/seed.sql
npx supabase db push --include-seed
```

The seed upserts by id, removes resources/quiz questions that no longer exist in content, and leaves user progress untouched.
Curriculum pages are cached for up to an hour; redeploy or wait for revalidation to see changes.

## Current inventory

8 tracks · 113 topics · 1,297 problems (789 LeetCode, 312 DSA Master, 170 takeUforward, 26 GeeksforGeeks) · 495 A2Z sheet steps · 57 plan tasks · 356 quiz questions ·
253 resource entries (234 unique YouTube URLs, all verified via YouTube oEmbed on 2026-11-01).
Love Babbar's *Complete C++ Placement DSA Course* is the primary DSA companion, supplemented by NeetCode, Striver (take U forward),
Abdul Bari, WilliamFiset and others where they add coverage.

## Content principles

- Original explanations, templates and hints; LeetCode and takeUforward pages are linked, not reproduced.
- No placeholder text (the generator rejects "TODO", "TBD", "lorem ipsum" and very short notes).
- Readiness messaging never promises offers.
