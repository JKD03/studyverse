## Which request caused a failed payment?

Hundreds of orders pass through three services in one minute. A log saying payment failed gives no way to follow that order.

Carry a request ID through each service. Logs show the events, traces show where time went and metrics show how many customers were affected.

## The basics

Once software runs in production, you can't attach a debugger or watch it run. **Observability** is the ability to understand what a running system is doing, and why, from the data it emits. Good observability lets you answer questions like "why are checkouts failing for users in Germany since 14:05?" without deploying new code to find out.

The data comes in three main forms, often called the **three pillars**:

| Signal | What it is | Answers | Example |
|---|---|---|---|
| **Logs** | timestamped records of individual events | *what happened, with details?* | "payment declined for order 981: insufficient funds" |
| **Metrics** | numbers aggregated over time | *how much, how often, how fast?* | 1 240 requests/s, 0.4% errors, p99 latency 310 ms |
| **Traces** | the path of one request through every service it touched | *where did the time go?* | 2.1 s total: 1.8 s in the inventory service's database call |

They work together: a **metric** alert says error rates jumped; a **trace** shows the failing requests all stall in one dependency; **logs** from that dependency show the exact error.

**Monitoring** is watching known signals for known failure modes (is the error rate above 1%?). **Observability** is broader: being able to investigate *unknown* problems by slicing rich data in new ways.

## Logs

**Structured** logs (JSON key/values) are searchable and aggregatable:

```json
{"ts":"2026-11-01T10:15:03Z","level":"warn","msg":"payment declined","request_id":"req_8f2","user_id":"u_42","provider":"stripe","latency_ms":412}
```

Levels: `debug` (development detail), `info` (significant business events), `warn` (unexpected but handled), `error` (failed operation needing attention). Don't log at `error` for user mistakes like invalid input.

**Never log** passwords, tokens, full card numbers, or unnecessary personal data. Redact at the logger level.

Compare with an unstructured line: `WARN payment declined for u_42 via stripe (412ms)`. A human can read it, but searching "all declines from stripe over 400 ms" means fragile text parsing. With fields, it's a query.

```python
import logging, json

class JsonFormatter(logging.Formatter):
    def format(self, record):
        payload = {"ts": self.formatTime(record), "level": record.levelname.lower(), "msg": record.getMessage()}
        payload.update(getattr(record, "fields", {}))
        return json.dumps(payload)

log = logging.getLogger("checkout")
log.warning("payment declined", extra={"fields": {"request_id": rid, "order_id": order.id, "provider": "stripe"}})
```

```java
// SLF4J + a JSON encoder (Logback/Log4j2); MDC adds context to every line on this thread
MDC.put("request_id", requestId);
log.warn("payment declined orderId={} provider={}", order.id(), "stripe");
MDC.clear();
```

What to log:

- **Request summaries**: one line per request with method, route, status, duration, user id, request id.
- **Significant business events**: order placed, payment failed, user signed up.
- **Errors with context**: the exception, its stack trace, and the ids needed to find the affected data.
- **State transitions** of long-running work: job started, retried, finished.

What not to log: secrets, full request bodies by default, personal data you don't need, and high-volume noise in hot loops (cost and signal-to-noise).

### Log levels in practice

| Level | Meaning | Alert? |
|---|---|---|
| `debug` | details for developers; usually off in production | no |
| `info` | normal, notable events | no |
| `warn` | something odd but handled (a retry succeeded, a fallback was used) | maybe, on rates |
| `error` | an operation failed and someone may need to act | on rates or patterns |

Logging a validation failure ("email is invalid") at `error` floods dashboards with things that aren't problems; that's `info` or `warn`.

## Correlation

Generate (or accept) a **request ID** at the edge, attach it to every log line, and propagate it to downstream calls (e.g., `traceparent` header in W3C Trace Context). Now one ID ties together everything that happened for a request across services.

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             version  trace id (whole request)    parent span id   sampled
```

Return the request id to the client (`X-Request-Id`) and show it on error pages, so a user's bug report leads you straight to the logs.

## Metrics

Numeric time series, cheap to store and alert on.

- **RED** for request-driven services: **R**ate (requests/s), **E**rrors (failed/s or %), **D**uration (latency histograms → p50/p95/p99).
- **USE** for resources: **U**tilisation, **S**aturation (queue length, pool waits), **E**rrors.
- Business metrics: sign-ups, orders, payment success rate.

Use histograms for latency (not averages), and keep label cardinality low (no user IDs as labels).

Metric types:

| Type | Behaviour | Example |
|---|---|---|
| Counter | only goes up (resets on restart) | `http_requests_total`, `payments_failed_total` |
| Gauge | goes up and down | `queue_depth`, `active_connections`, `memory_bytes` |
| Histogram | counts observations into buckets | `http_request_duration_seconds` → p50/p95/p99 |

```python
from prometheus_client import Counter, Histogram

REQUESTS = Counter("http_requests_total", "Requests", ["route", "status"])
LATENCY = Histogram("http_request_duration_seconds", "Latency", ["route"])

@LATENCY.labels(route="/v1/orders").time()
def create_order(...):
    ...
    REQUESTS.labels(route="/v1/orders", status="201").inc()
```

**Why percentiles, not averages**: if 99 requests take 50 ms and one takes 5 s, the average (≈100 ms) looks fine while 1% of users wait 5 seconds. p99 shows them.

**Why low cardinality**: every unique combination of label values is a separate time series. `route` × `status` gives dozens; adding `user_id` gives millions and can take down the metrics system. Put per-user details in logs and traces instead.

## Traces

A trace is a tree of spans showing where a request spent time across services and dependencies. Instrument with OpenTelemetry; sample in high-traffic systems (head or tail sampling).

```text
GET /checkout                                 ████████████████████████  820 ms
├─ auth.verify_token                          █                          12 ms
├─ cart-service GET /carts/77                 ███                        95 ms
│  └─ postgres SELECT cart_items              ██                         61 ms
├─ pricing-service POST /quote                ██                         58 ms
└─ payment-service POST /charges              ███████████████           610 ms   ← the slow part
   └─ stripe.charges.create                   ██████████████            590 ms
```

Each **span** records a name, start time, duration, attributes (status, route, db statement) and its parent. Auto-instrumentation libraries create spans for HTTP servers, clients and database drivers with little code.

**Sampling**: tracing every request at high volume is expensive. **Head sampling** decides at the start (keep 1%); **tail sampling** decides after seeing the whole trace (keep all errors and slow traces, 1% of the rest), which keeps the interesting ones.

## Alerting

- Alert on **symptoms** that users feel (error rate, latency SLO burn), not on every cause (CPU 80%).
- Every alert needs an owner and a runbook link.
- Page only for urgent, actionable issues; route the rest to tickets.

A good alert is **actionable** (someone must do something now), **urgent** (it can't wait until morning), and **real** (low false positives). Alerts that fire constantly train people to ignore them (alert fatigue), and then the real one gets missed.

SLO-based alerting (see the HLD Reliability topic) pages when the error budget is being consumed fast, which ties alerts directly to user impact.

## Dashboards

One service dashboard with RED metrics, saturation of key resources, dependency health, and deploy markers. Deploy markers make "it broke after the release" obvious.

A good layout, top to bottom: user-facing health (requests, errors, latency percentiles), then dependencies (database latency, cache hit ratio, downstream error rates), then resources (CPU, memory, connection pools, queue depth). A dashboard should answer "is it broken, and roughly where?" in ten seconds.

## Investigating an incident with observability

1. **Alert** fires: checkout error rate 6% (normal 0.2%).
2. **Dashboard**: errors started at 14:05; a deploy marker sits at 14:03; only the `/checkout` route is affected.
3. **Traces** of failing requests: all fail in `payment-service` with a 500 from a new code path.
4. **Logs** for one failing trace id: `KeyError: 'currency'` in the new payment mapper.
5. **Mitigate**: roll back the 14:03 deploy; errors return to normal; then fix forward with a test.

## Going deeper

- **OpenTelemetry** is the vendor-neutral standard for emitting logs, metrics and traces; you can switch backends (Grafana, Datadog, Honeycomb, Jaeger) without re-instrumenting.
- **Exemplars** link a metric data point (a slow p99 bucket) to a trace id that produced it.
- **Wide events**: instead of three separate signals, emit one rich event per request with many fields (user tier, region, version, feature flags) and query it flexibly; high-cardinality tools are built for this.
- **Cost control**: sample debug logs, set retention tiers, drop noisy fields; observability bills can rival compute bills.
- **Synthetic monitoring** runs scripted requests against production from outside to catch outages even when there's no traffic.

## In depth: instrumenting a service properly

### Structured, correlated logs

Log JSON with consistent fields (`timestamp`, `level`, `service`, `trace_id`, `request_id`, `user_id` where allowed, `event`, `duration_ms`, `error`). Log events, not essays: `{"event": "payment_failed", "provider": "stripe", "code": "card_declined"}` is searchable and countable.

```python
import json, logging, time, uuid

class JsonFormatter(logging.Formatter):
    def format(self, record):
        base = {"ts": time.time(), "level": record.levelname, "event": record.getMessage()}
        base.update(getattr(record, "fields", {}))
        return json.dumps(base)

log = logging.getLogger("api")
handler = logging.StreamHandler()
handler.setFormatter(JsonFormatter())
log.addHandler(handler)
log.setLevel(logging.INFO)

request_id = str(uuid.uuid4())
log.info("order_created", extra={"fields": {"request_id": request_id, "order_id": 991, "total_cents": 4500}})
```

### Metrics that matter

- **RED** for services: Rate, Errors, Duration (latency histograms, not averages).
- **USE** for resources: Utilisation, Saturation, Errors (CPU, memory, disk, connection pools, queues).
- **Business metrics**: sign-ups, orders, payments succeeded.

Use histograms so percentiles can be aggregated across instances, and keep label cardinality bounded (never user IDs as labels).

### Traces

OpenTelemetry creates a span per operation (HTTP handler, DB query, outbound call), propagates trace context in headers (`traceparent`), and exports to a backend (Jaeger, Tempo, Honeycomb). Traces answer "where did the time go for this slow request?". Sample to control cost; tail-based sampling keeps slow and failed traces.

### Alerting

Alert on user-visible symptoms tied to SLOs (error rate, latency, availability), using multi-window burn rates. Every alert needs an owner, a runbook link and a clear action; delete alerts nobody acts on. Use dashboards for investigation, not for paging.

### Linking the three

Put trace IDs in logs, attach exemplars (trace IDs) to metric data points, and you can jump from a latency spike on a dashboard to a slow trace to the exact log lines.

## Common mistakes

- Unstructured logs with no request ids.
- Logging secrets or personal data.
- Averages instead of percentiles for latency.
- User ids or other high-cardinality values as metric labels.
- Alerts on causes, without owners or runbooks, that nobody acts on.

## Interview tips

- When you design or debug a system, say which metrics you'd watch (RED) and how you'd trace a request.
- Explain why p99 matters more than the average.
- Mention correlation ids whenever several services are involved.

## Recap

- Structured logs with request IDs; never log secrets.
- RED + USE metrics with latency histograms; keep labels low-cardinality.
- Traces for cross-service latency; alerts on user-facing symptoms with runbooks.
- Signals work together: metrics detect, traces locate, logs explain.
