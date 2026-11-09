-- Highlights keep their formatting: the selection as Markdown (bold, code, lists, code blocks,
-- tables), so the notebook can show it the way it looked in the notes. Plain `quote` stays the
-- anchor used to find the highlight again. Additive and nullable: older highlights fall back to
-- their plain quote.

alter table public.study_marks
  add column quote_md text check (char_length(quote_md) <= 8000);
