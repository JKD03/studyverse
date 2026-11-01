/**
 * Compiles content/ into supabase/seed.sql.
 * The seed is idempotent (upserts), so it can be re-run against production to publish content updates.
 *
 *   npm run seed:generate      # write supabase/seed.sql
 *   npm run seed:check         # validate only
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import {
  achievements, avatars, challengeTemplates, cosmetics, mockPrompts, problems, trackResources, tracks,
  VERIFIED_ON, type CompletionRequirements, type MasteryRequirements, type Resource, type TopicDef,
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
  problemsByTopic.set(p.topic, (problemsByTopic.get(p.topic) ?? 0) + 1);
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
  if (/lorem ipsum|TODO|TBD/i.test(md)) fail(`placeholder text in notes for ${topic.id}`);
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
  if (topic.quiz.length < 3) fail(`topic ${topic.id} needs at least 3 quiz questions`);
  topic.quiz.forEach((q, i) => {
    if (q.answer < 0 || q.answer >= q.options.length) fail(`quiz ${topic.id}#${i} answer out of range`);
    if (new Set(q.options).size !== q.options.length) fail(`quiz ${topic.id}#${i} has duplicate options`);
  });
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
  problems.map((p) => [lit(p.slug), lit(p.title), lit("leetcode"), lit(`https://leetcode.com/problems/${p.slug}/`), `${lit(p.difficulty)}::public.difficulty`,
    lit(p.pattern), arr([p.pattern, topicTrack.get(p.topic) ?? ""]), lit(p.minutes), lit(p.hint ?? null), lit(!!p.premium)]));

const order = new Map<string, number>();
sql += upsert("problem_topics", ["problem_id", "topic_id", "problem_set", "is_core", "sort_order"],
  problems.map((p) => {
    const n = (order.get(p.topic) ?? 0) + 1;
    order.set(p.topic, n);
    return [lit(p.slug), lit(p.topic), lit(p.set), lit(p.set !== "extension"), lit(n)];
  }), "problem_id, topic_id");

const quizRows: unknown[][] = [];
const keyRows: unknown[][] = [];
for (const t of tracks) for (const topic of t.topics) topic.quiz.forEach((q, i) => {
  const id = `${topic.id}:q${i + 1}`;
  quizRows.push([lit(id), lit(topic.id), lit(q.kind ?? "concept"), lit(q.q), json(q.options), lit(i + 1)]);
  keyRows.push([lit(id), lit(q.answer), lit(q.why)]);
});
sql += `delete from public.quiz_questions where topic_id in (${[...topicIds].map(lit).join(", ")}) and id not in (${quizRows.map((r) => r[0]).join(", ")});\n`;
sql += upsert("quiz_questions", ["id", "topic_id", "kind", "prompt", "options", "sort_order"], quizRows);
sql += upsert("quiz_answer_keys", ["question_id", "correct_index", "explanation"], keyRows, "question_id");

sql += "commit;\n";

// ---------------------------------------------------------------------------
const stats = {
  tracks: tracks.length,
  topics: topicIds.size,
  problems: problems.length,
  coreProblems: problems.filter((p) => p.set !== "extension").length,
  dsaProblems: problems.filter((p) => topicTrack.get(p.topic) === "dsa").length,
  quizQuestions: quizRows.length,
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
