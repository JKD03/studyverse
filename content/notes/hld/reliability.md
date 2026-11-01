## Design for failure

Machines, disks, networks, dependencies and deploys all fail. Reliability comes from **redundancy**, **isolation**, and **fast detection and recovery** — not from hoping components won't fail.

## Availability arithmetic

| Availability | Downtime per year |
|---|---|
| 99% | ~3.65 days |
| 99.9% | ~8.8 hours |
| 99.99% | ~53 minutes |

Components in **series** multiply: two 99.9% services in a chain ≈ 99.8%. Components in **parallel** (redundant) improve it: two independent 99% replicas ≈ 99.99%.

## Patterns

- **Redundancy**: multiple instances across availability zones; replicated data.
- **Timeouts**: every network call needs one. No timeout = a thread stuck forever.
- **Retries with exponential backoff + jitter**: only for idempotent operations and transient errors; cap total attempts.
- **Circuit breaker**: after repeated failures, stop calling a dependency for a cool-down and fail fast; probe with a few requests before closing.
- **Bulkheads**: separate thread/connection pools per dependency so one slow dependency can't exhaust everything.
- **Graceful degradation**: serve cached or partial results ("recommendations unavailable") instead of failing the whole page.
- **Load shedding**: reject low-priority work early when overloaded.
- **Safe deploys**: canary releases, feature flags, automated rollback.

## Observability: logs, metrics, traces

- **Logs** — discrete events with context. Use structured JSON with request IDs; don't log secrets or personal data.
- **Metrics** — numeric time series. Track the **RED** method for services (Rate, Errors, Duration) and **USE** for resources (Utilisation, Saturation, Errors).
- **Traces** — follow one request across services with a propagated trace ID; spans show where time goes.

## SLIs, SLOs, SLAs

- **SLI**: a measured indicator — e.g., proportion of requests under 300 ms.
- **SLO**: the target — 99.9% of requests under 300 ms over 30 days.
- **SLA**: a contractual promise with penalties (set looser than the SLO).
- **Error budget**: 100% − SLO. Spending it too fast means slowing feature releases to improve reliability.

Alert on **symptoms users feel** (SLO burn rate, error rate), not every CPU spike.

## Disaster recovery

Define **RPO** (how much data loss is tolerable) and **RTO** (how long recovery may take). Backups are only real if restores are tested.

## Recap

- Redundancy, timeouts, backoff, circuit breakers, bulkheads, graceful degradation.
- Logs + metrics + traces with correlation IDs.
- SLOs and error budgets turn reliability into a measurable goal.
