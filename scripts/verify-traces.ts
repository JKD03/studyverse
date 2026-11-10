/**
 * Runs every numeric "trace" question whose context is a complete Python program (it calls
 * print) and checks that the printed value matches the stored answer key. Needs `python` on PATH;
 * not part of `npm run check` because CI doesn't have to have Python.
 *
 *   npx tsx scripts/verify-traces.ts
 */
import { spawnSync } from "node:child_process";
import { tracks } from "../content/index";

let checked = 0;
const failures: string[] = [];
for (const t of tracks) for (const topic of t.topics) topic.quiz.forEach((q, i) => {
  if (q.type !== "numeric" || !q.context) return;
  const m = /^```python\n([\s\S]*?)\n```$/.exec(q.context.trim());
  if (!m || !/\bprint\(/.test(m[1])) return;
  const run = spawnSync("python", ["-I", "-c", m[1]], { encoding: "utf8", timeout: 20_000 });
  checked++;
  const id = `${topic.id}:q${i + 1}`;
  if (run.status !== 0) { failures.push(`${id}: crashed: ${run.stderr.trim().split("\n").pop()}`); return; }
  const out = Number(run.stdout.trim().split("\n").pop());
  const { value, tolerance = 0 } = q.answer as { value: number; tolerance?: number };
  if (!(Math.abs(out - value) <= tolerance)) failures.push(`${id}: key says ${value}, program prints ${run.stdout.trim()} — ${q.q}`);
});

console.log(`Checked ${checked} runnable trace questions.`);
if (failures.length) {
  console.error(`${failures.length} mismatches:\n - ${failures.join("\n - ")}`);
  process.exit(1);
}
