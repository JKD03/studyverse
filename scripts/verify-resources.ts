/**
 * Re-verifies every YouTube resource against YouTube's public oEmbed endpoint and reports
 * links that no longer resolve or whose channel changed. Run before publishing content updates:
 *
 *   npm run resources:verify
 *
 * oEmbed confirms the video/playlist exists and returns its current title and channel.
 */
import { trackResources, tracks, type Resource } from "../content";

const all: { where: string; r: Resource }[] = [];
for (const t of tracks) {
  for (const r of trackResources[t.id] ?? []) all.push({ where: t.id, r });
  for (const topic of t.topics) for (const r of topic.resources ?? []) all.push({ where: topic.id, r });
}

const unique = new Map<string, { where: string; r: Resource }>();
for (const x of all) if (x.r.platform !== undefined && x.r.platform !== "YouTube") continue; else unique.set(x.r.url, x);

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

async function check({ where, r }: { where: string; r: Resource }) {
  const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(r.url)}`);
  if (!res.ok) return `✗ ${where}: ${r.url} → HTTP ${res.status}`;
  const data = (await res.json()) as { title: string; author_name: string };
  const channelOk = normalise(r.instructor).includes(normalise(data.author_name)) || normalise(data.author_name).includes(normalise(r.instructor));
  return channelOk ? null : `? ${where}: channel is "${data.author_name}" (stored "${r.instructor}") — ${data.title}`;
}

(async () => {
  const items = [...unique.values()];
  const problems: string[] = [];
  for (let i = 0; i < items.length; i += 8) {
    const out = await Promise.all(items.slice(i, i + 8).map(check));
    problems.push(...out.filter((x): x is string => !!x));
  }
  console.log(`Checked ${items.length} unique YouTube URLs.`);
  if (problems.length) {
    console.log(problems.join("\n"));
    process.exitCode = problems.some((p) => p.startsWith("✗")) ? 1 : 0;
  } else {
    console.log("All resources resolve and match their channels.");
  }
})();
