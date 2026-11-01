## Incident mindset

1. **Mitigate first** when users are impacted: roll back, disable a feature flag, scale up, fail over.
2. **Communicate**: one channel, regular status updates, a named incident lead.
3. **Investigate** with telemetry: what changed, when, for whom?
4. **Fix and verify**; then write the postmortem.

## Scenario 1 — errors spike after a deploy

Signals: 5xx rate jumps from 0.1% to 8% within minutes of release; errors concentrated on `POST /v1/checkins`.

Approach: roll back immediately (mitigation). Then compare the diff, inspect error logs by request ID, reproduce in staging. Likely culprits: a migration not applied, a renamed field, a missing environment variable. Add a pre-deploy check or contract test so it can't recur.

## Scenario 2 — p99 latency climbs, p50 flat

Signals: p99 from 300 ms to 4 s; CPU normal; only some requests slow.

Approach: segment by endpoint, tenant, instance and query. Traces show time in the database for users with large histories → a query scanning all check-ins. Mitigate with a limit or cache; fix with an index or pre-aggregation. Lesson: test with realistic data distributions, including heavy users.

## Scenario 3 — memory grows until restart

Signals: heap grows linearly, OOM restarts every ~6 hours, GC time rising.

Approach: take heap snapshots an hour apart and compare retained objects. Typical cause: an in-process cache without eviction keyed by user or request, or listeners never removed. Fix with bounded caches (LRU + TTL) and a memory alert.

## Scenario 4 — data looks wrong for some users

Signals: users in Asia report missing check-ins for "today".

Approach: reproduce with the user's time zone; inspect stored timestamps vs. computed day. Root cause: days computed in UTC on the server. Fix: compute day boundaries in the user's time zone, backfill affected rows, add tests across zones and DST transitions.

## Questions that crack most incidents

- What changed (deploys, config, traffic, dependencies, data)?
- Is it everyone or a segment? Which one?
- When exactly did it start? What else happened then?
- What does one failing request look like end to end (trace + logs by request ID)?

## Recap

- Mitigate, communicate, investigate, fix, learn.
- Segment the problem; follow one request end to end.
- Each scenario should end with a guardrail, not just a fix.
