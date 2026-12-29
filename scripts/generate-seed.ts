/**
 * Compiles content/ into supabase/seed.sql.
 * The seed is idempotent (upserts), so it can be re-run against production to publish content updates.
 *
 *   npm run seed:generate      # write supabase/seed.sql
 *   npm run seed:check         # validate only
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { practiceReplacements } from "../content/leetcode-practice";
import { assignPools, poolSizes, POOL_MIN } from "../content/pools";
import path from "node:path";
import {
  achievements, avatars, challengeTemplates, cosmetics, mockPrompts, planWeeks, problems, sheetLessonId, sheetProblemId, sheetSections,
  trackResources, tracks,
  VERIFIED_ON, type ProblemDef, type CompletionRequirements, type MasteryRequirements, type QuizQuestion, type Resource, type TopicDef,
} from "../content";

const root = path.resolve(__dirname, "..");
const errors: string[] = [];
const fail = (msg: string) => errors.push(msg);

// ---------------------------------------------------------------------------
// SQL helpers
// ---------------------------------------------------------------------------
function lit(v: unknown): string {
  if (v === null || v === undefined) return "null";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  const s = String(v);
  for (let i = 0; ; i++) {
    const tag = `$sv${i || ""}$`;
    if (!s.includes(tag)) return `${tag}${s}${tag}`;
  }
}
const json = (v: unknown) => `${lit(JSON.stringify(v))}::jsonb`;
const arr = (xs: string[]) => (xs.length ? `array[${xs.map(lit).join(", ")}]::text[]` : "'{}'::text[]");

function upsert(table: string, cols: string[], rows: unknown[][], conflict = "id"): string {
  if (!rows.length) return "";
  const updates = cols.filter((c) => !conflict.split(",").map((s) => s.trim()).includes(c))
    .map((c) => `${c} = excluded.${c}`).join(", ");
  const values = rows.map((r) => `  (${r.join(", ")})`).join(",\n");
  return `insert into public.${table} (${cols.join(", ")}) values\n${values}\non conflict (${conflict}) do ${updates ? `update set ${updates}` : "nothing"};\n\n`;
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
/** Every topic needs a real assessment pool: enough for a full 20-question mastery test. */
const MIN_QUESTIONS = Number(process.env.MIN_QUESTIONS ?? 20);

function validateQuestion(q: QuizQuestion, where: string) {
  const type = q.type ?? "single";
  const opts = q.options ?? [];
  if (!q.q.trim()) fail(`${where}: empty prompt`);
  if (!q.why.trim()) fail(`${where}: missing explanation`);
  if (opts.length && new Set(opts).size !== opts.length) fail(`${where}: duplicate options`);
  if (q.notes && q.notes.length !== opts.length) fail(`${where}: notes must match options`);
  for (const r of q.related ?? []) if (!topicIds.has(r)) fail(`${where}: unknown related topic ${r}`);
  const inRange = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < opts.length;
  switch (type) {
    case "single":
      if (opts.length < 2 || !inRange(q.answer)) fail(`${where}: single choice needs options and an answer in range`);
      break;
    case "multi":
      if (opts.length < 3 || !Array.isArray(q.answer) || !q.answer.length || !q.answer.every(inRange) || new Set<unknown>(q.answer).size !== q.answer.length)
        fail(`${where}: multi select needs 3+ options and distinct answer indices`);
      break;
    case "numeric":
      if (typeof q.answer !== "object" || Array.isArray(q.answer) || !Number.isFinite(q.answer?.value)) fail(`${where}: numeric needs { value }`);
      break;
    case "text":
      if (!Array.isArray(q.answer) || !q.answer.length || !q.answer.every((a) => typeof a === "string" && a.trim())) fail(`${where}: text needs accepted answers`);
      break;
    case "order":
      if (opts.length < 3) fail(`${where}: ordering needs 3+ steps`);
      break;
    case "open":
      if ((q.rubric ?? []).length < 2 || !q.model?.trim()) fail(`${where}: open answers need a rubric (2+) and a model answer`);
      break;
  }
}

/** Deterministic display order for ordering questions (never the solution order). */
function permutationFor(id: string, n: number): number[] {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const perm = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (i + 1);
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  if (perm.every((v, i) => v === i)) perm.push(perm.shift()!);
  return perm;
}

const DEFAULT_MINUTES = { single: 1, multi: 1.5, numeric: 2, text: 1.5, order: 2, open: 10 } as const;

const topicIds = new Set<string>();
const topicTrack = new Map<string, string>();
for (const t of tracks) {
  for (const topic of t.topics) {
    if (topicIds.has(topic.id)) fail(`duplicate topic id ${topic.id}`);
    topicIds.add(topic.id);
    topicTrack.set(topic.id, t.id);
  }
}

const problemSlugs = new Set<string>();
const problemsByTopic = new Map<string, number>();
for (const p of problems) {
  if (problemSlugs.has(p.slug)) fail(`duplicate problem ${p.slug}`);
  problemSlugs.add(p.slug);
  if (!topicIds.has(p.topic)) fail(`problem ${p.slug} references unknown topic ${p.topic}`);
  if (!/^[a-z0-9-]+$/.test(p.slug)) fail(`bad slug ${p.slug}`);
  if (p.url && !p.url.startsWith("https://")) fail(`non-https problem url for ${p.slug}`);
  if (p.platform && p.platform !== "leetcode" && !p.url) fail(`problem ${p.slug} on ${p.platform} needs a url`);
  problemsByTopic.set(p.topic, (problemsByTopic.get(p.topic) ?? 0) + 1);
}

// Roadmap: the A2Z sheet and the 12-week plan must agree with the library and with each other.
const LEVEL = { E: "easy", M: "medium", H: "hard" } as const;
const problemBySlug = new Map(problems.map((p) => [p.slug, p]));
const lessonIds = new Set<string>();
const sectionNeed = new Map<string, readonly number[]>();
for (const s of sheetSections) {
  if (sectionNeed.has(s.id)) fail(`duplicate sheet section ${s.id}`);
  sectionNeed.set(s.id, s.need ?? [0, 0, 0]);
  const available = { easy: new Set<string>(), medium: new Set<string>(), hard: new Set<string>() };
  for (const g of s.groups) {
    if (!topicIds.has(g.topic)) fail(`sheet group ${s.id}/${g.name} references unknown topic ${g.topic}`);
    for (const row of g.rows) {
      const id = sheetProblemId(row);
      if (!id) { lessonIds.add(sheetLessonId(row[0])); continue; }
      const p = problemBySlug.get(id);
      const level = LEVEL[row[2] as "E" | "M" | "H"];
      if (!p) fail(`sheet row ${s.id}/${row[0]} has no library problem ${id}`);
      else if (p.difficulty !== level) fail(`sheet row ${s.id}/${row[0]} is ${level} but ${id} is ${p.difficulty}`);
      available[level].add(id);
    }
  }
  s.need?.forEach((n, i) => {
    const have = Object.values(available)[i].size;
    if (n > have) fail(`sheet section ${s.id} needs ${n} ${Object.keys(available)[i]} problems but only has ${have}`);
  });
}
const taskIds = new Set<string>();
const planned = new Map<string, number[]>();
for (const task of planWeeks.flatMap((w) => w.tasks)) {
  if (taskIds.has(task.id)) fail(`duplicate plan task ${task.id}`);
  taskIds.add(task.id);
  const topicId = task.link?.href.match(/^\/topics\/(.+)$/)?.[1];
  if (topicId && !topicIds.has(topicId)) fail(`plan task ${task.id} links to unknown topic ${topicId}`);
  for (const id of task.sections ?? []) {
    const need = sectionNeed.get(id);
    if (!need) { fail(`plan task ${task.id} uses unknown sheet section ${id}`); continue; }
    const share = task.need ?? need;
    planned.set(id, (planned.get(id) ?? [0, 0, 0]).map((n, i) => n + share[i]));
  }
}
for (const [id, need] of sectionNeed) {
  if (String(planned.get(id) ?? [0, 0, 0]) !== String(need)) fail(`plan tasks ask for ${planned.get(id)} from ${id}, the sheet needs ${need}`);
}

function notesFor(trackId: string, topic: TopicDef): string {
  if (topic.notes) return topic.notes;
  const file = path.join(root, "content/notes", trackId, `${topic.id}.md`);
  if (!existsSync(file)) {
    fail(`missing notes file ${path.relative(root, file)}`);
    return "";
  }
  const md = readFileSync(file, "utf8").trim();
  if (md.length < 800) fail(`notes for ${topic.id} look too short (${md.length} chars)`);
  // Word boundaries so identifiers like mapToDouble in code samples don't trip it.
  if (/lorem ipsum|\bTODO\b|\bTBD\b/i.test(md)) fail(`placeholder text in notes for ${topic.id}`);
  return md;
}

// Prerequisites must exist and form a DAG.
const prereqEdges: [string, string][] = [];
for (const t of tracks) for (const topic of t.topics) {
  for (const pre of topic.prereqs ?? []) {
    if (!topicIds.has(pre)) fail(`topic ${topic.id} has unknown prerequisite ${pre}`);
    prereqEdges.push([topic.id, pre]);
  }
}
{
  const adj = new Map<string, string[]>();
  for (const [a, b] of prereqEdges) adj.set(a, [...(adj.get(a) ?? []), b]);
  const color = new Map<string, number>();
  const visit = (u: string, stack: string[]): void => {
    color.set(u, 1);
    for (const v of adj.get(u) ?? []) {
      if (color.get(v) === 1) fail(`prerequisite cycle: ${[...stack, u, v].join(" → ")}`);
      else if (!color.get(v)) visit(v, [...stack, u]);
    }
    color.set(u, 2);
  };
  for (const id of topicIds) if (!color.get(id)) visit(id, []);
}

for (const t of tracks) for (const topic of t.topics) {
  if (topic.quiz.length < MIN_QUESTIONS) fail(`topic ${topic.id} has ${topic.quiz.length} questions; needs at least ${MIN_QUESTIONS}`);
  // Quick, topic and mastery tests draw from disjoint pools; each must be bigger than one attempt.
  const sizes = poolSizes(topic.id, topic.quiz);
  for (const pool of ["quick", "topic", "mastery"] as const)
    if (sizes[pool] < POOL_MIN[pool]) fail(`topic ${topic.id}: ${pool} pool has ${sizes[pool]} auto-graded questions; needs ${POOL_MIN[pool]}`);
  topic.quiz.forEach((q, i) => validateQuestion(q, `${topic.id}#${i + 1}`));
  if (!(topic.resources ?? []).length) fail(`topic ${topic.id} has no resources`);
  for (const r of topic.resources ?? []) if (!r.url.startsWith("https://")) fail(`non-https resource in ${topic.id}`);
}

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------
function completionFor(topic: TopicDef): CompletionRequirements {
  if (topic.completion) return topic.completion;
  if (problemsByTopic.get(topic.id)) return { notes: true, quizPct: 65, coreSolvedPct: 60 };
  if (topic.checklist?.length) return { notes: true, quizPct: 65, checklist: true };
  return { notes: true, quizPct: 65 };
}
function masteryFor(topic: TopicDef): MasteryRequirements {
  if (topic.mastery) return topic.mastery;
  if (problemsByTopic.get(topic.id)) return { quizPct: 80, independentCorePct: 70, revisionsPassed: 1 };
  return { quizPct: 80, revisionsPassed: 1 };
}

// ---------------------------------------------------------------------------
// Emit SQL
// ---------------------------------------------------------------------------
let sql = `-- GENERATED by scripts/generate-seed.ts from content/ — do not edit by hand.
-- Idempotent: safe to re-run to publish curriculum updates.
begin;

`;

sql += upsert("avatars", ["id", "name", "collection", "tagline", "personality", "palette", "attribution", "sort_order"],
  avatars.map((a, i) => [lit(a.id), lit(a.name), lit(a.collection), lit(a.tagline), lit(a.personality), json(a.palette), lit(a.attribution ?? null), lit(i + 1)]));

sql += upsert("cosmetics", ["id", "name", "kind", "description", "unlock_level", "value", "sort_order"],
  cosmetics.map((c, i) => [lit(c.id), lit(c.name), lit(c.kind), lit(c.description), lit(c.unlockLevel), lit(c.value), lit(i + 1)]));

sql += upsert("achievements", ["id", "title", "description", "icon", "category", "xp_reward", "sort_order"],
  achievements.map((a, i) => [lit(a.id), lit(a.title), lit(a.description), lit(a.icon), lit(a.category), lit(a.xpReward), lit(i + 1)]));

sql += upsert("challenge_templates", ["id", "title", "description", "metric", "target", "scope", "xp_reward", "active"],
  challengeTemplates.map((c) => [lit(c.id), lit(c.title), lit(c.description), lit(c.metric), lit(c.target), lit(c.scope), lit(c.xpReward), "true"]));

sql += upsert("app_config", ["key", "value", "description"],
  [[lit("mock_prompts"), json(mockPrompts), lit("Prompts used by start_mock() for non-coding mocks")]], "key");

sql += upsert("tracks", ["id", "code", "title", "summary", "overview_md", "objectives", "completion_criteria", "estimated_hours", "color", "icon", "sort_order"],
  tracks.map((t, i) => [lit(t.id), lit(t.code), lit(t.title), lit(t.summary), lit(t.overview), arr(t.objectives), lit(t.completionCriteria),
    lit(t.topics.reduce((s, x) => s + x.hours, 0)), lit(t.color), lit(t.icon), lit(i + 1)]));

const topicRows: unknown[][] = [];
for (const t of tracks) t.topics.forEach((topic, i) => {
  topicRows.push([lit(topic.id), lit(t.id), lit(topic.title), lit(topic.kind ?? "concept"), lit(topic.summary), arr(topic.objectives),
    lit(topic.hours), lit(notesFor(t.id, topic)), arr(topic.checklist ?? []), json(completionFor(topic)), json(masteryFor(topic)), lit(i + 1)]);
});
sql += upsert("topics", ["id", "track_id", "title", "kind", "summary", "objectives", "estimated_hours", "notes_md", "checklist", "completion_requirements", "mastery_requirements", "sort_order"], topicRows);

sql += `delete from public.topic_prerequisites where topic_id in (${[...topicIds].map(lit).join(", ")});\n`;
sql += upsert("topic_prerequisites", ["topic_id", "prerequisite_id"], prereqEdges.map(([a, b]) => [lit(a), lit(b)]), "topic_id, prerequisite_id");

const resRows: unknown[][] = [];
const pushRes = (id: string, r: Resource, topicId: string | null, trackId: string | null, order: number) => {
  resRows.push([lit(id), lit(topicId), lit(trackId), lit(r.kind), lit(r.title), lit(r.url), lit(r.instructor), lit(r.platform ?? "YouTube"),
    lit(r.language ?? null), lit(r.description), lit(r.playlist ?? null), lit(!!r.primary),
    lit(r.verified ? "verified" : "unverified"), r.verified ? `${lit(VERIFIED_ON)}::timestamptz` : "null", lit(order)]);
};
for (const t of tracks) {
  (trackResources[t.id] ?? []).forEach((r, i) => pushRes(`${t.id}:track:${i + 1}`, r, null, t.id, i + 1));
  for (const topic of t.topics) (topic.resources ?? []).forEach((r, i) => pushRes(`${topic.id}:${i + 1}`, r, topic.id, null, i + 1));
}
sql += `delete from public.learning_resources where id not in (${resRows.map((r) => r[0]).join(", ")});\n`;
sql += upsert("learning_resources", ["id", "topic_id", "track_id", "kind", "title", "url", "instructor", "platform", "language", "description", "playlist_title", "is_primary", "verification_status", "verified_at", "sort_order"], resRows);

sql += upsert("problems", ["id", "title", "platform", "url", "difficulty", "pattern", "tags", "estimated_minutes", "hint", "is_premium"],
  problems.map((p) => [lit(p.slug), lit(p.title), lit(p.platform ?? "leetcode"), lit(p.url ?? `https://leetcode.com/problems/${p.slug}/`), `${lit(p.difficulty)}::public.difficulty`,
    lit(p.pattern), arr([p.pattern, topicTrack.get(p.topic) ?? ""]), lit(p.minutes), lit(p.hint ?? null), lit(!!p.premium)]));

// Retain old notes and attempts, but remove paid entries from mocks and offer free links on old bookmarks.
const alternatives = new Map<string, ProblemDef>();
for (const [topic, oldId, slug] of practiceReplacements) {
  const p = problemBySlug.get(slug);
  if (!p || p.premium || (p.platform && p.platform !== "leetcode") || !topicIds.has(topic)) {
    throw new Error(`Invalid free practice replacement for ${oldId}: ${slug}`);
  }
  if (p.topic !== topic) alternatives.set(`${topic}/${slug}`, { ...p, topic, set: "extension" });
}
sql += `update public.problems as p set is_premium = true, url = target.url
from (values
${practiceReplacements.map(([, oldId, slug]) => `  (${lit(oldId)}, ${lit(slug)})`).join(",\n")}
) as mapping(old_id, slug)
join public.problems as target on target.id = mapping.slug
where p.id = mapping.old_id and p.platform = 'dsamaster';

-- Keep legacy attempts reachable without counting retired problems toward completion.
update public.problem_topics as pt set is_core = false, problem_set = 'extension'
from public.problems as p where p.id = pt.problem_id and p.platform = 'dsamaster' and pt.is_core;\n\n`;

const order = new Map<string, number>();
sql += upsert("problem_topics", ["problem_id", "topic_id", "problem_set", "is_core", "sort_order"],
  [...problems, ...alternatives.values()].map((p) => {
    const n = (order.get(p.topic) ?? 0) + 1;
    order.set(p.topic, n);
    return [lit(p.slug), lit(p.topic), lit(p.set), lit(p.set !== "extension"), lit(n)];
  }), "problem_id, topic_id");

// What can be ticked by hand: plan tasks and sheet lessons. Retired ids stay, so nobody's ticks vanish.
sql += upsert("roadmap_items", ["id", "kind"],
  [...planWeeks.flatMap((w) => w.tasks).filter((t) => !t.sections).map((t) => [lit(t.id), lit("task")]),
    ...[...lessonIds].map((id) => [lit(id), lit("lesson")])]);

const quizRows: unknown[][] = [];
const keyRows: unknown[][] = [];
const typeCounts: Record<string, number> = {};
const diffCounts: Record<string, number> = {};
for (const t of tracks) for (const topic of t.topics) {
  const pools = assignPools(topic.id, topic.quiz);
  topic.quiz.forEach((q, i) => {
  const id = `${topic.id}:q${i + 1}`;
  const type = q.type ?? "single";
  // Legacy single-choice questions: recall is easy, applied kinds are medium.
  const difficulty = q.difficulty ?? (q.kind === "concept" || !q.kind ? "easy" : "medium");
  typeCounts[type] = (typeCounts[type] ?? 0) + 1;
  diffCounts[difficulty] = (diffCounts[difficulty] ?? 0) + 1;
  let options = q.options ?? [];
  let answer: unknown = {};
  if (type === "single") answer = { index: q.answer };
  if (type === "multi") answer = { indices: q.answer };
  if (type === "numeric") answer = q.answer;
  if (type === "text") answer = { accept: q.answer };
  if (type === "order") {
    const perm = permutationFor(id, options.length);
    const steps = options;
    options = perm.map((o) => steps[o]);
    answer = { order: steps.map((_, step) => perm.indexOf(step)) };
  }
  quizRows.push([lit(id), lit(topic.id), lit(q.kind ?? "concept"), lit(q.q), json(options), lit(i + 1), lit(type), lit(difficulty),
    lit(q.context ?? null), arr(q.concepts ?? []), json(q.hints ?? []), lit(q.minutes ?? DEFAULT_MINUTES[type]),
    arr(q.related ?? []), lit(q.source ?? null), lit(pools.get(id))]);
  keyRows.push([lit(id), lit(type === "single" ? q.answer : null), lit(q.why), json(answer), json(q.notes ?? []),
    lit(q.model ?? null), json(q.rubric ?? [])]);
  });
}
sql += `delete from public.quiz_questions where topic_id in (${[...topicIds].map(lit).join(", ")}) and id not in (${quizRows.map((r) => r[0]).join(", ")});\n`;
sql += upsert("quiz_questions", ["id", "topic_id", "kind", "prompt", "options", "sort_order", "qtype", "difficulty", "context",
  "concepts", "hints", "minutes", "related_topics", "source", "pool"], quizRows);
sql += upsert("quiz_answer_keys", ["question_id", "correct_index", "explanation", "answer", "option_notes", "model_answer", "rubric"],
  keyRows, "question_id");

sql += "commit;\n";

// ---------------------------------------------------------------------------
const stats = {
  tracks: tracks.length,
  topics: topicIds.size,
  problems: problems.length,
  coreProblems: problems.filter((p) => p.set !== "extension").length,
  dsaProblems: problems.filter((p) => topicTrack.get(p.topic) === "dsa").length,
  sheetRows: sheetSections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.rows.length, 0), 0),
  planTasks: taskIds.size,
  quizQuestions: quizRows.length,
  questionTypes: typeCounts,
  difficulties: diffCounts,
  resources: resRows.length,
};

if (errors.length) {
  console.error(`Content validation failed (${errors.length}):\n - ${errors.join("\n - ")}`);
  process.exit(1);
}
console.log("Content OK:", stats);
if (!process.argv.includes("--check")) {
  writeFileSync(path.join(root, "supabase/seed.sql"), sql);
  console.log(`Wrote supabase/seed.sql (${(sql.length / 1024).toFixed(0)} KB)`);
}
