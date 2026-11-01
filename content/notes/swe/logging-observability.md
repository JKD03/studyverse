## Logs

**Structured** logs (JSON key/values) are searchable and aggregatable:

```json
{"ts":"2026-11-01T10:15:03Z","level":"warn","msg":"payment declined","request_id":"req_8f2","user_id":"u_42","provider":"stripe","latency_ms":412}
```

Levels: `debug` (development detail), `info` (significant business events), `warn` (unexpected but handled), `error` (failed operation needing attention). Don't log at `error` for user mistakes like invalid input.

**Never log** passwords, tokens, full card numbers, or unnecessary personal data. Redact at the logger level.

## Correlation

Generate (or accept) a **request ID** at the edge, attach it to every log line, and propagate it to downstream calls (e.g., `traceparent` header in W3C Trace Context). Now one ID ties together everything that happened for a request across services.

## Metrics

Numeric time series, cheap to store and alert on.

- **RED** for request-driven services: **R**ate (requests/s), **E**rrors (failed/s or %), **D**uration (latency histograms → p50/p95/p99).
- **USE** for resources: **U**tilisation, **S**aturation (queue length, pool waits), **E**rrors.
- Business metrics: sign-ups, orders, payment success rate.

Use histograms for latency (not averages), and keep label cardinality low (no user IDs as labels).

## Traces

A trace is a tree of spans showing where a request spent time across services and dependencies. Instrument with OpenTelemetry; sample in high-traffic systems (head or tail sampling).

## Alerting

- Alert on **symptoms** that users feel (error rate, latency SLO burn), not on every cause (CPU 80%).
- Every alert needs an owner and a runbook link.
- Page only for urgent, actionable issues; route the rest to tickets.

## Dashboards

One service dashboard with RED metrics, saturation of key resources, dependency health, and deploy markers. Deploy markers make "it broke after the release" obvious.

## Recap

- Structured logs with request IDs; never log secrets.
- RED + USE metrics with latency histograms.
- Traces for cross-service latency; alerts on user-facing symptoms with runbooks.
