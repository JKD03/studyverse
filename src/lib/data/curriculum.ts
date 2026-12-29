import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";
import type { Problem, ProblemTopic, Resource, Topic, Track } from "@/lib/types";

/** The API returns at most 1,000 rows per request, so bigger tables are read in pages (in a stable order). */
async function allRows<T>(table: string, order: string[]): Promise<T[]> {
  const PAGE = 1000;
  const supabase = createPublicClient();
  const rows: T[] = [];
  for (;;) {
    let q = supabase.from(table).select("*");
    for (const column of order) q = q.order(column);
    const { data, error } = await q.range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(`Failed to load curriculum: ${error.message}`);
    rows.push(...(data as T[]));
    if (data.length < PAGE) return rows;
  }
}

/** Curriculum catalog is public and shared by all users, so it's cached across requests. */
const loadCatalog = unstable_cache(
  async () => {
    const supabase = createPublicClient();
    const [tracks, topics, prereqs, problemTopics, problems] = await Promise.all([
      supabase.from("tracks").select("*").order("sort_order"),
      supabase.from("topics")
        .select("id, track_id, title, kind, summary, objectives, estimated_hours, checklist, completion_requirements, mastery_requirements, sort_order")
        .order("sort_order"),
      supabase.from("topic_prerequisites").select("topic_id, prerequisite_id"),
      allRows<ProblemTopic>("problem_topics", ["sort_order", "problem_id", "topic_id"]),
      allRows<Problem>("problems", ["id"]),
    ]);
    for (const r of [tracks, topics, prereqs]) {
      if (r.error) throw new Error(`Failed to load curriculum: ${r.error.message}`);
    }
    return {
      tracks: tracks.data as Track[],
      topics: topics.data as Topic[],
      prereqs: prereqs.data as { topic_id: string; prerequisite_id: string }[],
      problemTopics,
      problems,
    };
  },
  ["curriculum-catalog-v3"],
  { revalidate: 3600, tags: ["curriculum"] },
);

export async function getCurriculum() {
  const raw = await loadCatalog();
  const trackById = new Map(raw.tracks.map((t) => [t.id, t]));
  const topicById = new Map(raw.topics.map((t) => [t.id, t]));
  const problemById = new Map(raw.problems.map((p) => [p.id, p]));
  const prereqs: Record<string, string[]> = {};
  const dependents: Record<string, string[]> = {};
  for (const { topic_id, prerequisite_id } of raw.prereqs) {
    (prereqs[topic_id] ??= []).push(prerequisite_id);
    (dependents[prerequisite_id] ??= []).push(topic_id);
  }
  const coreByTopic: Record<string, number> = {};
  const problemsByTopic: Record<string, ProblemTopic[]> = {};
  const topicOfProblem: Record<string, string> = {};
  for (const pt of raw.problemTopics) {
    if (problemById.get(pt.problem_id)?.platform === "dsamaster") continue;
    (problemsByTopic[pt.topic_id] ??= []).push(pt);
    if (pt.is_core) coreByTopic[pt.topic_id] = (coreByTopic[pt.topic_id] ?? 0) + 1;
    if (pt.is_core || !topicOfProblem[pt.problem_id]) topicOfProblem[pt.problem_id] = pt.topic_id;
  }
  // Topics ordered by track order then topic order.
  const orderedTopics = [...raw.topics].sort(
    (a, b) => (trackById.get(a.track_id)?.sort_order ?? 0) - (trackById.get(b.track_id)?.sort_order ?? 0) || a.sort_order - b.sort_order,
  );
  return {
    ...raw,
    problems: raw.problems.filter((p) => p.platform !== "dsamaster"),
    topics: orderedTopics,
    trackById, topicById, problemById, prereqs, dependents, coreByTopic, problemsByTopic, topicOfProblem,
    topicsByTrack: (trackId: string) => orderedTopics.filter((t) => t.track_id === trackId),
  };
}

export type Curriculum = Awaited<ReturnType<typeof getCurriculum>>;

export const getTopicNotes = unstable_cache(
  async (topicId: string) => {
    const { data } = await createPublicClient().from("topics").select("notes_md").eq("id", topicId).maybeSingle();
    return (data?.notes_md as string | undefined) ?? null;
  },
  ["topic-notes-v2"],
  { revalidate: 3600, tags: ["curriculum"] },
);

export const getResources = unstable_cache(
  async () => {
    const { data, error } = await createPublicClient().from("learning_resources").select("*").order("sort_order");
    if (error) throw new Error(error.message);
    return data as Resource[];
  },
  ["resources-v1"],
  { revalidate: 3600, tags: ["curriculum"] },
);
