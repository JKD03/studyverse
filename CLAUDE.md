@AGENTS.md

# Studyverse notes for agents
- Curriculum lives in `content/`; never edit `supabase/seed.sql` by hand — run `npm run seed:generate`.
- All progress/XP writes go through SECURITY DEFINER RPCs in `supabase/migrations/*_functions.sql`; add new migrations rather than editing applied ones.
- `npm run check` must pass (content validation, typecheck, lint, Vitest incl. PGlite database tests).
