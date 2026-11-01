## Documentation people actually use

**README** — the front door:

```markdown
# Pulse
One sentence on what it does and for whom.
## Quick start   (clone → env vars → migrate → run → test, copy-pasteable)
## Architecture  (diagram + 5 bullets)
## Decisions     (links to ADRs)
## Operations    (deploy, rollback, runbooks, dashboards)
```

**API reference** — generate OpenAPI from code (FastAPI, springdoc, tsoa) so docs can't drift; include auth, error format and pagination conventions.

**Runbooks** — for each likely incident: symptoms, dashboards to check, diagnosis steps, mitigation, escalation. Example: "Summary endpoint slow → check DB CPU and slow query log → if a missing index, apply the prepared migration; if load, scale replicas."

## A load test

Use k6 or Locust against staging:

```javascript
import http from "k6/http";
import { check } from "k6";

export const options = { stages: [{ duration: "2m", target: 50 }, { duration: "3m", target: 200 }] };

export default function () {
  const res = http.get(`${__ENV.BASE_URL}/v1/summary?week=2026-W44`, {
    headers: { Authorization: `Bearer ${__ENV.TOKEN}` },
  });
  check(res, { "status is 200": (r) => r.status === 200 });
}
```

Record p50/p95/p99, error rate and the throughput where latency starts climbing.

## One evidence-based optimisation

Typical candidates: a missing composite index for the summary query, an N+1 in habit listing, or caching the weekly summary per user with invalidation on check-in. Report it like an engineer:

> `GET /v1/summary` p95 went from 480 ms to 95 ms at 200 RPS after adding an index on `checkins(habit_id, day)` and batching habit lookups. Verified with the same k6 script on staging.

## Recap

- README, generated API docs, and runbooks.
- Load-test with percentiles, not averages.
- One measured before/after improvement is worth more than ten guesses.
