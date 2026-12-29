## Why are users seeing errors you cannot reproduce?

A page fails in production and works locally. The two systems may have different settings, data or database versions.

Start with one failed request and its timestamp. Compare the release and its dependencies with a working request before changing production.

## The basics

Debugging in production is different from debugging on your laptop. You can't pause the program, you often can't reproduce the problem on demand, real users are affected while you investigate, and the evidence is whatever the system already recorded: logs, metrics, traces, database state.

So the priorities change:

1. **Stop the harm** before understanding it fully (mitigation).
2. **Keep everyone informed** so effort isn't duplicated and users and stakeholders know what's happening.
3. **Investigate with data**, narrowing down *what changed*, *who is affected*, and *where* in the request path things go wrong.
4. **Fix the cause and add a guardrail** so it can't happen the same way again.

An **incident** is any unplanned event that degrades the service for users. Teams classify incidents by **severity** so the response matches the impact:

| Severity | Example | Response |
|---|---|---|
| SEV-1 | site down, data loss, security breach | all hands now, status page updates, leadership informed |
| SEV-2 | a major feature broken or badly degraded for many users | on-call + incident lead now |
| SEV-3 | minor feature broken, workaround exists | fix during working hours |

## Incident mindset

1. **Mitigate first** when users are impacted: roll back, disable a feature flag, scale up, fail over.
2. **Communicate**: one channel, regular status updates, a named incident lead.
3. **Investigate** with telemetry: what changed, when, for whom?
4. **Fix and verify**; then write the postmortem.

### Roles during an incident

- **Incident lead (commander)**: coordinates, decides, keeps the timeline. Doesn't debug.
- **Investigators**: dig into logs, traces and code, and report findings to the lead.
- **Communicator**: posts regular updates (internal channel, status page) so investigators aren't interrupted.

For a small team or a solo project, one person plays all roles, but naming them still helps: "right now I'm mitigating, not investigating."

### Mitigation options, fastest first

| Mitigation | When |
|---|---|
| Roll back the last deploy | the problem started right after a release |
| Turn off a feature flag | a new feature is misbehaving |
| Scale up / add capacity | overload, saturation |
| Fail over / reroute traffic | one region, zone or instance is unhealthy |
| Rate-limit or block | abusive or runaway traffic |
| Serve degraded responses | a non-critical dependency is down |

Mitigation doesn't need a root cause. "Errors started at 10:03, we deployed at 10:02, roll back" is correct even before anyone knows which line is wrong.

## Scenario 1 — errors spike after a deploy

Signals: 5xx rate jumps from 0.1% to 8% within minutes of release; errors concentrated on `POST /v1/checkins`.

Approach: roll back immediately (mitigation). Then compare the diff, inspect error logs by request ID, reproduce in staging. Likely culprits: a migration not applied, a renamed field, a missing environment variable. Add a pre-deploy check or contract test so it can't recur.

What the evidence looks like:

```text
dashboard:   error rate on POST /v1/checkins: 0.1% → 8% at 10:05; deploy marker at 10:02
logs:        {"level":"error","msg":"unhandled","route":"/v1/checkins","error":"column \"source\" does not exist"}
diff:        release 1.8.0 adds `source` to the INSERT; migration 0007 adds the column
check:       SELECT version FROM schema_migrations → latest is 0006 in production
```

## Scenario 2 — p99 latency climbs, p50 flat

Signals: p99 from 300 ms to 4 s; CPU normal; only some requests slow.

Approach: segment by endpoint, tenant, instance and query. Traces show time in the database for users with large histories → a query scanning all check-ins. Mitigate with a limit or cache; fix with an index or pre-aggregation. Lesson: test with realistic data distributions, including heavy users.

How segmentation finds it:

```text
slow requests by route:      98% are GET /v1/summary
by instance:                 evenly spread → not one bad machine
by user (trace attribute):   a few hundred users, all with > 2 years of history
slowest span:                SELECT … FROM checkins WHERE habit_id = ANY(…)   3.6 s, Seq Scan
```

A flat p50 with a rising p99 almost always means "a subset of requests is slow", so the question becomes "which subset, and what do they have in common?".

## Scenario 3 — memory grows until restart

Signals: heap grows linearly, OOM restarts every ~6 hours, GC time rising.

Approach: take heap snapshots an hour apart and compare retained objects. Typical cause: an in-process cache without eviction keyed by user or request, or listeners never removed. Fix with bounded caches (LRU + TTL) and a memory alert.

```text
memory graph:   saw-tooth with a rising floor → leak (a flat floor with saw-teeth is normal GC)
snapshot diff:  dict entries +1.2 M in one hour; retained by module `summary_cache`
code:           summary_cache[(user_id, week)] = result     ← never evicted
fix:            functools.lru_cache(maxsize=10_000) or a TTL cache; alert at 80% of the memory limit
```

## Scenario 4 — data looks wrong for some users

Signals: users in Asia report missing check-ins for "today".

Approach: reproduce with the user's time zone; inspect stored timestamps vs. computed day. Root cause: days computed in UTC on the server. Fix: compute day boundaries in the user's time zone, backfill affected rows, add tests across zones and DST transitions.

Data bugs need two fixes: the code (so new data is right) and the **data repair** (a careful, reviewed, reversible backfill for rows already written wrong). Run the repair on a copy first, keep a record of what changed, and tell affected users if the impact was visible.

## Scenario 5 — intermittent failures

Signals: about 1 in 20 requests fails with 502, at random, on every endpoint.

Approach: "1 in N" suggests one of N instances is unhealthy. Group errors by instance id: all come from one instance whose database connections were exhausted after a network blip, while its readiness check still passed. Mitigation: replace the instance. Fix: make readiness check the database connection pool, and add connection timeouts and pool health checks.

## Scenario 6 — a dependency is slow

Signals: latency rises everywhere; your own CPU and database look fine; traces show long spans calling the email provider during sign-up.

Approach: the sign-up request waits synchronously on email delivery. Mitigation: shorten the timeout and skip the email on failure (queue it for retry). Fix: send email asynchronously via a queue; add a circuit breaker around the provider.

## Questions that crack most incidents

- What changed (deploys, config, traffic, dependencies, data)?
- Is it everyone or a segment? Which one?
- When exactly did it start? What else happened then?
- What does one failing request look like end to end (trace + logs by request ID)?

Also useful:

- Is it getting worse, stable, or recovering on its own?
- Did this happen before? (Search past incidents and runbooks.)
- What's the simplest explanation consistent with *all* the evidence, not just some of it?

## Keeping notes during the incident

Write a running timeline as you go, with timestamps: alerts, observations, actions, and their effects. It keeps the team aligned, prevents trying the same thing twice, and becomes the backbone of the postmortem.

```text
10:05 alert: checkin 5xx 8%
10:07 noted deploy 1.8.0 at 10:02; errors only on POST /v1/checkins
10:09 declared SEV-2; Ana leads, Ben investigates
10:11 rollback started
10:15 errors back to baseline; investigating cause in staging
```

## In depth: debugging live systems

### First five minutes

1. **Scope**: which users, endpoints, regions? Since when? Dashboards first.
2. **Recent changes**: deploys, config changes, feature flags, traffic shifts, dependency incidents (check status pages).
3. **Mitigate**: roll back, disable the flag, scale out, fail over or shed load. Restore service before root-causing.
4. **Communicate**: declare an incident, post status updates at a regular cadence.

### Narrowing down with signals

- **Error rate up after a deploy** → roll back, then diff.
- **Latency up, CPU flat** → waiting on something: database, locks, a dependency, connection pool exhaustion. Check traces and pool metrics.
- **Latency up with CPU** → hot code path, GC pressure, traffic increase. Profile in production with a sampling profiler.
- **Memory climbing until restarts** → leak; take heap dumps at intervals and compare.
- **Errors only on some instances** → bad host, configuration drift, uneven load, a poisoned cache.
- **Intermittent 502/504** → timeouts or keep-alive mismatches between proxy and app, or instances being killed.

### Useful commands under pressure

```bash
kubectl get pods -o wide && kubectl describe pod api-7d9f   # restarts, OOMKilled, events
kubectl logs api-7d9f --previous                            # logs from the crashed container
kubectl top pods                                            # CPU and memory now
psql -c "select pid, state, wait_event, now() - query_start as age, left(query, 80) from pg_stat_activity order by age desc limit 10;"
```

### Database-specific checks

Long-running queries and transactions, lock waits (`pg_locks` joined to `pg_stat_activity`), connection counts versus `max_connections`, replication lag, and disk space. Kill a runaway query with `pg_cancel_backend(pid)` before `pg_terminate_backend`.

### After mitigation

Capture evidence (logs, dumps, graphs) before it expires, write the timeline while it's fresh, and fix the root cause with a test. Then add the alert or dashboard that would have caught it sooner.

## Common mistakes

- Investigating for an hour before trying an obvious rollback.
- Several people making changes at once without telling each other.
- Restarting everything and losing the evidence (take heap dumps, copy logs first when it's safe).
- Fixing the code but not repairing data that was already written wrong.
- Closing the incident without a guardrail (test, alert, check) that prevents a repeat.

## Recap

- Mitigate, communicate, investigate, fix, learn.
- Segment the problem; follow one request end to end.
- Ask what changed, who is affected, and since when.
- Each scenario should end with a guardrail, not just a fix.
