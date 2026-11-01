## Security checklist for any design

1. **Authentication** — who is calling? Sessions with secure, HttpOnly cookies; or short-lived tokens (JWT/OAuth access tokens) with refresh rotation. Delegate to an identity provider when possible.
2. **Authorization** — what may they do? Check ownership/roles on **every** request server-side. Never trust IDs or roles sent by the client. Least privilege for services too.
3. **Encryption** — TLS in transit everywhere (including internal traffic where feasible); encryption at rest for databases and object storage; keys in a KMS.
4. **Secrets** — in a secrets manager or environment variables, rotated, never in source control, logs or client bundles.
5. **Input handling** — validate and size-limit inputs; parameterised SQL (no string concatenation); escape output to prevent XSS; CSRF protection for cookie-based auth.
6. **Abuse prevention** — rate limits, CAPTCHAs on sensitive flows, anomaly detection.
7. **Privacy** — collect the minimum, define retention, support deletion, restrict access to PII, audit logs for sensitive actions.

The OWASP Top 10 is a good mental checklist: broken access control, injection, cryptographic failures, insecure design, misconfiguration and so on.

## Finding performance bottlenecks

Don't guess. Measure from the user inward:

1. **Is it latency or throughput?** p50 vs. p99 latency, and requests/second at saturation.
2. **Where is time spent?** Distributed traces show which hop dominates.
3. **Which resource is saturated?** CPU, memory, disk I/O, network, connection pools, locks, or a downstream dependency.

| Symptom | Likely cause | Typical fix |
|---|---|---|
| High CPU, low I/O | inefficient code, serialization, regex | profile and optimise hot paths |
| Low CPU, high latency | waiting on DB/network/locks | indexes, caching, batching, async I/O |
| Connection pool waits | DB saturation or too-small pool | query fixes, read replicas, pool tuning |
| Memory growth, GC pauses | leaks, large objects | fix leaks, streaming, tune GC |
| p99 ≫ p50 | contention, GC, slow dependency tail | timeouts, hedged requests, isolate slow paths |

## Common fixes

- **N+1 queries** → batch or join.
- **Missing index** → add a composite index matching the filter/sort.
- **Chatty services** → batch APIs, colocate data.
- **Large payloads** → pagination, compression, field selection.
- **Hot keys** → caching, key splitting.
- **Synchronous work in the request path** → move to a queue.

## Recap

- AuthN, AuthZ, encryption, secrets, input validation, abuse prevention, privacy.
- Measure before optimising: traces → saturated resource → targeted fix.
