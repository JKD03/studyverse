-- Small, deterministic catalog used by the database integration tests.
insert into public.avatars (id, name, collection, tagline, personality, sort_order) values
  ('bunny', 'Bunny', 'small', 'Soft and steady', 'Calm', 1),
  ('cat', 'Cat', 'furry', 'Curious', 'Playful', 2)
on conflict (id) do update set name = excluded.name, collection = excluded.collection, tagline = excluded.tagline,
  personality = excluded.personality, sort_order = excluded.sort_order;

insert into public.cosmetics (id, name, kind, description, unlock_level, value) values
  ('bow', 'Ribbon bow', 'accessory', 'A bow', 1, 'bow'),
  ('crown', 'Tiny crown', 'accessory', 'A crown', 5, 'crown'),
  ('decor-plant', 'Plant', 'decor', 'A plant', 1, 'plant'),
  ('decor-wall-lavender', 'Lavender wall', 'decor', 'Wall', 1, 'wall'),
  ('decor-wall-mint', 'Mint wall', 'decor', 'Wall', 1, 'wall'),
  ('decor-poster', 'Poster', 'decor', 'Poster', 6, 'poster');

insert into public.tracks (id, code, title, summary, overview_md, completion_criteria, estimated_hours, color, icon, sort_order)
values ('dsa', 'A', 'DSA', 'Algorithms', '# DSA', 'Complete topics', 100, '#f9c', 'code', 1);

insert into public.topics (id, track_id, title, summary, estimated_hours, notes_md, completion_requirements, mastery_requirements, sort_order, checklist)
values
  ('arrays', 'dsa', 'Arrays', 'Arrays', 4, '# Arrays',
   '{"notes":true,"quizPct":70,"coreSolvedPct":50}', '{"quizPct":85,"independentCorePct":100,"revisionsPassed":1}', 1, '{}'),
  ('design-basics', 'dsa', 'Design basics', 'Checklist topic', 2, '# Design',
   '{"notes":true,"quizPct":70,"checklist":true}', '{"quizPct":85,"revisionsPassed":1}', 2, '{"Step one","Step two"}');

insert into public.problems (id, title, url, difficulty, pattern, estimated_minutes) values
  ('two-sum', 'Two Sum', 'https://leetcode.com/problems/two-sum/', 'easy', 'hashing', 15),
  ('3sum', '3Sum', 'https://leetcode.com/problems/3sum/', 'medium', 'two pointers', 30),
  ('trapping-rain-water', 'Trapping Rain Water', 'https://leetcode.com/problems/trapping-rain-water/', 'hard', 'two pointers', 40);

insert into public.problem_topics (problem_id, topic_id, problem_set, is_core, sort_order) values
  ('two-sum', 'arrays', 'foundation', true, 1),
  ('3sum', 'arrays', 'core', true, 2),
  ('trapping-rain-water', 'arrays', 'advanced', false, 3);

insert into public.quiz_questions (id, topic_id, prompt, options, sort_order) values
  ('arrays-q1', 'arrays', 'Index access cost?', '["O(1)","O(n)"]', 1),
  ('arrays-q2', 'arrays', 'Insert at front cost?', '["O(1)","O(n)"]', 2),
  ('design-q1', 'design-basics', 'Start with?', '["Requirements","Code"]', 1);

insert into public.quiz_answer_keys (question_id, correct_index, explanation) values
  ('arrays-q1', 0, 'Contiguous memory'),
  ('arrays-q2', 1, 'Shift every element'),
  ('design-q1', 0, 'Clarify first');

insert into public.achievements (id, title, description, icon, category, xp_reward) values
  ('first_solve', 'First solve', 'Solve one problem', 'star', 'practice', 5),
  ('first_independent', 'On my own', 'Solve without hints', 'star', 'practice', 5),
  ('first_hard', 'Hard', 'Solve a hard', 'flame', 'practice', 20),
  ('topic_first_complete', 'Complete', 'Complete a topic', 'check', 'mastery', 10),
  ('duo_first', 'Duo', 'Both complete', 'heart', 'together', 10),
  ('challenge_first', 'Challenger', 'Claim a challenge', 'trophy', 'together', 10);

insert into public.challenge_templates (id, title, description, metric, target, scope, xp_reward) values
  ('shared-solves', 'Solve 2 together', 'Solve two problems between you', 'solves', 2, 'shared', 40),
  ('solo-hard', 'One hard', 'Solve one hard problem', 'hard_solves', 1, 'individual', 50);

insert into public.app_config (key, value) values
  ('mock_prompts', '{"system_design":["Design a URL shortener"],"lld":["Design a parking lot"],"behavioral":["Tell me about a conflict","A failure","A proud project"]}')
on conflict (key) do update set value = excluded.value;
