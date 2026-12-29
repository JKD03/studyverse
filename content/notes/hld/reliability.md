## Can retries turn a slow service into an outage?

A dependency starts taking five seconds. Every client retries three times before the original call finishes. Work multiplies exactly when capacity is scarce.

Set a time budget, limit retries and spread them out. Decide which part of the page can still work while that dependency recovers.

## The basics

**Reliability** is a system's ability to keep doing its job correctly when things go wrong. Things *will* go wrong: at large scale, disks fail every day, servers reboot, networks drop packets, a dependency slows down, someone deploys a bug.

Related words that are often mixed up:

| Term | Meaning | Measured as |
|---|---|---|
| Availability | the system responds when asked | % of time or % of successful requests |
| Reliability | it responds *correctly* over time | error rate, mean time between failures |
| Durability | data, once saved, isn't lost | "eleven nines" for object storage |
| Resilience | it degrades gracefully and recovers quickly | time to recover, blast radius |
| Fault tolerance | it keeps working despite a component failing | which failures it survives |

A **fault** is one component misbehaving (a disk dies). A **failure** is the whole system stopping working for users. Reliability engineering is about stopping faults from becoming failures.

## Design for failure

Machines, disks, networks, dependencies and deploys all fail. Reliability comes from **redundancy**, **isolation**, and **fast detection and recovery** — not from hoping components won't fail.

A useful exercise for any diagram: point at each box and ask "what happens when this is down? slow? returning garbage?". Every answer should be something other than "the whole site goes down".

### Single points of failure

A **single point of failure (SPOF)** is any component whose loss takes the system down: one database without a replica, one load balancer, one region, one DNS provider, one engineer who knows how deployments work. Remove them by running more than one, in different failure domains.

**Failure domains** nest: process → machine → rack → availability zone (a datacenter) → region → cloud provider. Spread replicas across at least two (ideally three) availability zones; that survives the most common large outages.

## Availability arithmetic

| Availability | Downtime per year |
|---|---|
| 99% | ~3.65 days |
| 99.9% | ~8.8 hours |
| 99.99% | ~53 minutes |

Components in **series** multiply: two 99.9% services in a chain ≈ 99.8%. Components in **parallel** (redundant) improve it: two independent 99% replicas ≈ 99.99%.

```text
series:    A (99.9%) → B (99.9%) → C (99.9%)     0.999³ ≈ 99.7%
parallel:  A1 or A2, each 99%                    1 − 0.01² = 99.99%
```

The series rule is why deep call chains hurt: a page that needs ten services, each 99.9% available, is only ~99% available unless it can tolerate some of them failing.

## Patterns

- **Redundancy**: multiple instances across availability zones; replicated data.
- **Timeouts**: every network call needs one. No timeout = a thread stuck forever.
- **Retries with exponential backoff + jitter**: only for idempotent operations and transient errors; cap total attempts.
- **Circuit breaker**: after repeated failures, stop calling a dependency for a cool-down and fail fast; probe with a few requests before closing.
- **Bulkheads**: separate thread/connection pools per dependency so one slow dependency can't exhaust everything.
- **Graceful degradation**: serve cached or partial results ("recommendations unavailable") instead of failing the whole page.
- **Load shedding**: reject low-priority work early when overloaded.
- **Safe deploys**: canary releases, feature flags, automated rollback.

### Timeouts and retries, done properly

```python
import random, time

def call_with_retries(fn, attempts=4, base=0.1, cap=2.0):
    for i in range(attempts):
        try:
            return fn(timeout=0.5)                 # every call has a timeout
        except TransientError:
            if i == attempts - 1:
                raise
            sleep = min(cap, base * 2 ** i)
            time.sleep(random.uniform(0, sleep))   # "full jitter"
```

- **Why jitter**: without it, thousands of clients that failed at the same moment retry at the same moment, and the recovering service is knocked over again (a *retry storm*).
- **Retry budgets**: cap retries to, say, 10% of normal traffic per client, so retries can't multiply load during an outage.
- **Retry at one layer only**: if the browser, the gateway, service A and service B each retry 3 times, one failure can turn into 81 calls at the bottom.
- **Timeout budgets**: a request with a 2 s deadline should pass the *remaining* time to each downstream call, not give each a fresh 2 s.

### Circuit breaker states

```text
CLOSED ──(failure rate above threshold)──▶ OPEN ──(cool-down elapsed)──▶ HALF-OPEN
   ▲                                                                       │
   └──────────────(trial requests succeed)──────────────────────────────────┘
                   (trial requests fail → back to OPEN)
```

While open, calls fail immediately (or return a fallback) instead of waiting for timeouts, which frees threads and gives the dependency room to recover.

### Graceful degradation examples

- A product page without personalised recommendations still sells the product.
- A feed served from a cache a few minutes old beats an error page.
- A search that falls back to a simpler index is better than no search.
- Read-only mode during a database failover keeps most of a site usable.

Decide in advance which features are **critical** (checkout, login) and which are **optional**, and wire the optional ones to fail soft.

## Observability: logs, metrics, traces

- **Logs** — discrete events with context. Use structured JSON with request IDs; don't log secrets or personal data.
- **Metrics** — numeric time series. Track the **RED** method for services (Rate, Errors, Duration) and **USE** for resources (Utilisation, Saturation, Errors).
- **Traces** — follow one request across services with a propagated trace ID; spans show where time goes.

Together they answer different questions: metrics tell you **that** something is wrong (error rate jumped), traces tell you **where** (the payment call takes 4 s), logs tell you **why** (connection refused to host X).

Latency should be tracked as **percentiles** (p50, p95, p99), not averages: an average of 100 ms can hide 1% of users waiting 5 seconds.

## SLIs, SLOs, SLAs

- **SLI**: a measured indicator — e.g., proportion of requests under 300 ms.
- **SLO**: the target — 99.9% of requests under 300 ms over 30 days.
- **SLA**: a contractual promise with penalties (set looser than the SLO).
- **Error budget**: 100% − SLO. Spending it too fast means slowing feature releases to improve reliability.

Alert on **symptoms users feel** (SLO burn rate, error rate), not every CPU spike.

```text
SLO: 99.9% of requests succeed over 30 days
error budget: 0.1% of requests ≈ 43 minutes of full outage per month
burn-rate alert: page someone if the budget is being spent 14× faster than sustainable over the last hour
```

Error budgets turn the endless argument "ship features vs. improve stability" into a rule both sides agreed on.

## Disaster recovery

Define **RPO** (how much data loss is tolerable) and **RTO** (how long recovery may take). Backups are only real if restores are tested.

| Strategy | RPO / RTO | Cost |
|---|---|---|
| Backups restored to a new region | hours / hours | lowest |
| Pilot light (data replicated, minimal standby infra) | minutes / tens of minutes | low |
| Warm standby (scaled-down copy running) | seconds–minutes / minutes | medium |
| Active-active multi-region | near zero / near zero | highest; hardest consistency problems |

Backups need: a schedule (plus continuous log archiving for point-in-time recovery), copies in another region or account (so one mistake or attacker can't delete both), encryption, retention rules, and regular **restore drills** measuring how long they actually take.

## Testing reliability

- **Load tests** find the breaking point before users do.
- **Game days / chaos engineering**: deliberately kill instances, add latency, or cut a zone in a controlled way to confirm the system and the team respond as designed.
- **Failure injection in tests**: make dependencies time out or return errors in integration tests.
- **Runbooks** for known failure modes, and **blameless postmortems** after incidents, so each failure makes the system stronger.

## Going deeper

- **Cell-based architecture**: split users into independent cells (full copies of the stack, each serving a slice of customers). A bad deploy or a poison request only hurts one cell, which limits the blast radius.
- **Static stability**: design so that if the control plane (deployment, autoscaling, config service) goes down, the data plane keeps serving with its last known configuration.
- **Hedged requests**: for latency-critical reads, send a second request to another replica if the first hasn't answered within the p95 time, and use whichever returns first. It trims tail latency at the cost of a few percent extra load.
- **Idempotency + retries + timeouts** are the minimum reliability toolkit for every network call; most outages involve at least one of them missing.

## In depth: designing for failure

### Failure modes to plan for

Crash, hang (worse than crash: it holds resources), slowness, partial network partitions, bad deploys, bad config, dependency outages, overload, data corruption, region loss, and human error. Most large outages are triggered by **changes** (deploys, config, traffic shifts), so safe change is the biggest reliability lever.

### Defences, layer by layer

- **Timeouts everywhere**, budgeted so inner calls time out before outer ones; propagate deadlines.
- **Retries** with exponential backoff, full jitter and a retry budget; only on idempotent operations.
- **Circuit breakers** fail fast when a dependency's error rate is high and probe it with a few requests before closing.
- **Bulkheads**: separate thread and connection pools per dependency so one slow dependency can't take every thread.
- **Load shedding and graceful degradation**: drop low-priority work, serve cached or simplified responses.
- **Static stability**: keep serving with the last known good config if the control plane (config service, service discovery) is down.
- **Cell-based architecture**: split users into independent cells (each a full stack) so a failure or bad deploy hits only a fraction of users.

### Availability arithmetic

Components in series multiply: three 99.9% dependencies give ~99.7%. Redundant components in parallel multiply their *unavailability*: two independent 99% replicas give 99.99%. Correlated failures (same rack, same bad config) break the independence assumption, which is why redundancy must cross failure domains.

### SLOs and error budgets

Define SLIs from the user's view (successful requests ÷ total; p99 latency of checkout). The SLO is the target (99.9% over 28 days), and the **error budget** is what's left (about 40 minutes). Alert on **burn rate**: consuming the monthly budget 14× faster than sustainable over the last hour pages someone; slower burns open a ticket. When the budget is spent, freeze risky launches and spend time on reliability.

### Recovery

- **RPO**: how much data you can lose (drives replication and backup frequency).
- **RTO**: how long recovery may take (drives automation and standby capacity).
- Test restores and regional failovers regularly (game days); an untested failover plan is a hope.
- Progressive delivery (canaries, feature flags, automatic rollback on SLO regression) limits the blast radius of changes.

## Common mistakes

- No timeouts on outbound calls (default timeouts are often infinite or minutes long).
- Retrying non-idempotent operations, or retrying at every layer.
- Health checks that depend on a shared resource, so one blip removes every instance.
- Backups that have never been restored.
- Alerting on causes (CPU 80%) instead of symptoms (users getting errors), which floods the on-call engineer.

## Interview tips

- After drawing the design, walk through "what if X fails" for the database, cache, a service, and a whole zone.
- Mention timeouts, retries with backoff and jitter, and circuit breakers together; they're a set.
- State an SLO for the system you're designing and how you'd measure it.

## Recap

- Redundancy across failure domains; remove single points of failure.
- Timeouts, backoff with jitter, circuit breakers, bulkheads, graceful degradation.
- Logs + metrics + traces with correlation IDs.
- SLOs and error budgets turn reliability into a measurable goal; test restores and failures on purpose.
