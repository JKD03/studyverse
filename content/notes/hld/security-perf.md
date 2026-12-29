## Why can a faster page show someone else’s order?

A shared cache saves the first response for the address /orders. The next visitor asks for the same address and receives another shopper’s details.

Trace who is allowed to see each answer before deciding where to reuse it. Public product images and private order histories need different caching rules.

## The basics

Two cross-cutting concerns appear in every design, whatever the product:

- **Security**: only the right people can do the right things to the right data, and the system resists abuse.
- **Performance**: the system responds fast enough and handles enough load at an acceptable cost.

Neither is a box you add at the end. Security is shaped by where you check identity and permissions; performance is shaped by data layout, caching and how many network hops a request makes. In interviews, a short, specific pass over both (rather than "and it'll be secure and fast") is a strong signal.

Security vocabulary:

| Term | Meaning |
|---|---|
| Authentication (AuthN) | proving who you are (password, passkey, OAuth login, API key) |
| Authorisation (AuthZ) | deciding what you're allowed to do |
| Confidentiality | only authorised parties can read data |
| Integrity | data can't be altered undetected |
| Least privilege | every user and service gets the minimum access it needs |
| Defence in depth | several independent layers, so one failure isn't a breach |
| Attack surface | everything an attacker can reach: endpoints, ports, inputs, dependencies |

Performance vocabulary:

| Term | Meaning |
|---|---|
| Latency | time for one request (track p50, p95, p99) |
| Throughput | requests handled per second |
| Saturation | how close a resource is to its limit |
| Tail latency | the slowest few percent of requests |
| Bottleneck | the resource that limits throughput first |

## Security checklist for any design

1. **Authentication** — who is calling? Sessions with secure, HttpOnly cookies; or short-lived tokens (JWT/OAuth access tokens) with refresh rotation. Delegate to an identity provider when possible.
2. **Authorization** — what may they do? Check ownership/roles on **every** request server-side. Never trust IDs or roles sent by the client. Least privilege for services too.
3. **Encryption** — TLS in transit everywhere (including internal traffic where feasible); encryption at rest for databases and object storage; keys in a KMS.
4. **Secrets** — in a secrets manager or environment variables, rotated, never in source control, logs or client bundles.
5. **Input handling** — validate and size-limit inputs; parameterised SQL (no string concatenation); escape output to prevent XSS; CSRF protection for cookie-based auth.
6. **Abuse prevention** — rate limits, CAPTCHAs on sensitive flows, anomaly detection.
7. **Privacy** — collect the minimum, define retention, support deletion, restrict access to PII, audit logs for sensitive actions.

The OWASP Top 10 is a good mental checklist: broken access control, injection, cryptographic failures, insecure design, misconfiguration and so on.

### Sessions vs tokens

| | Server-side session | Stateless token (JWT) |
|---|---|---|
| Stored | random session id in a cookie; data in Redis/DB | signed claims in the token itself |
| Revocation | delete the session: immediate | hard until expiry; keep tokens short-lived or keep a denylist |
| Scaling | needs a shared session store | any server can verify the signature |
| Typical use | web apps | APIs, mobile, service-to-service |

Whichever you choose: cookies should be `Secure`, `HttpOnly` and `SameSite`; tokens should expire in minutes, with longer-lived refresh tokens that rotate on use.

**OAuth 2.0 / OpenID Connect**: users log in with an identity provider (Google, Okta, your own auth service) and your app receives tokens. You don't store passwords, and you get MFA and account recovery for free.

**Passwords**, if you must store them: hash with a slow, salted algorithm (Argon2, bcrypt, scrypt), never a plain fast hash like SHA-256, and never encryption you can reverse.

### Authorisation models

- **RBAC** (role-based): users have roles (admin, editor, viewer); roles have permissions. Simple and common.
- **ABAC** (attribute-based): rules over attributes ("managers can approve expenses under $1 000 in their own department").
- **ReBAC** (relationship-based): permissions follow relationships ("can edit if a member of the document's team"); Google Zanzibar-style systems.

The most common real vulnerability is **IDOR / broken object-level authorisation**: the API checks that you're logged in, but not that order 123 is *yours*. Every data access must be scoped to the caller (`WHERE id = $1 AND owner_id = $current_user`).

### Common attacks and their defences

| Attack | What happens | Defence |
|---|---|---|
| SQL injection | input becomes part of a query | parameterised queries / ORM |
| XSS | attacker's script runs in another user's browser | escape output, Content-Security-Policy, HttpOnly cookies |
| CSRF | a malicious site makes the user's browser call your API with their cookies | SameSite cookies, CSRF tokens |
| SSRF | your server is tricked into calling internal URLs | allowlist outbound destinations, block metadata IPs |
| Credential stuffing | leaked passwords tried at scale | rate limits, MFA, breached-password checks |
| Mass assignment | client sets fields it shouldn't (`role=admin`) | explicit allowlists of writable fields |
| Dependency compromise | a library you use is malicious or vulnerable | lockfiles, scanning, minimal dependencies |

### Encryption

- **In transit**: TLS 1.2+ for every external connection; mTLS (both sides present certificates) between internal services in zero-trust setups.
- **At rest**: disks and buckets encrypted with keys managed in a KMS. For very sensitive fields (national IDs), add application-level encryption so database admins can't read them.
- **Envelope encryption**: data is encrypted with a data key; the data key is encrypted with a master key held in the KMS. Rotating the master key doesn't require re-encrypting all data.

### Network design

Put databases and internal services in private subnets with no public IPs; expose only load balancers and gateways. Security groups / firewalls allow only the ports each service needs. Admin access goes through a bastion or a zero-trust access proxy with audit logs.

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

### Latency budgets

Split the target into a budget per hop and design to it:

```text
target p99: 300 ms for the home feed
  TLS + edge          30 ms
  gateway + auth      20 ms
  feed service        50 ms
  parallel fan-out to 3 services   120 ms (the slowest one)
  rendering/serialisation          30 ms
  headroom            50 ms
```

If one hop can't meet its budget, change the design (cache it, precompute it, call it in parallel, or drop it from the critical path).

### Load testing

Ramp traffic up until latency or errors climb; note the throughput at which the system saturates and which resource saturates first. Test with realistic data sizes and access patterns (production-like skew), and include a soak test (hours at steady load) to catch leaks.

## Common fixes

- **N+1 queries** → batch or join.
- **Missing index** → add a composite index matching the filter/sort.
- **Chatty services** → batch APIs, colocate data.
- **Large payloads** → pagination, compression, field selection.
- **Hot keys** → caching, key splitting.
- **Synchronous work in the request path** → move to a queue.

More levers, roughly in order of how often they help:

- **Do less work**: avoid recomputing (cache), avoid fetching unused fields, precompute expensive results.
- **Do work in parallel**: independent downstream calls concurrently, not one after another.
- **Do work closer to the user**: CDNs, edge caching, regional replicas.
- **Do work later**: queues for anything the user doesn't wait for.
- **Do work in bulk**: batch inserts, batched network calls, bulk index builds.
- **Use resources better**: connection pooling, keep-alive, HTTP/2, efficient serialisation (protobuf), compression for large text payloads.

## Performance and cost

Every optimisation has a cost: memory for caches, money for replicas and CDNs, complexity for asynchronous paths. Good answers connect them: "a CDN adds cost per GB, but saves 2 GB/s of origin egress and cuts image latency from 300 ms to 30 ms for distant users, so it pays for itself".

## Going deeper

- **Zero-trust networking** treats the internal network as hostile: every service call is authenticated (mTLS, signed tokens) and authorised, regardless of where it comes from.
- **Threat modelling** (e.g. STRIDE: spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) is a structured way to find risks in a design before building it.
- **Supply-chain security**: signed builds, SBOMs (software bills of materials), and pinned, scanned dependencies.
- **Amdahl's law**: speeding up a part that takes 10% of the time can improve the total by at most ~10%. Always optimise the biggest slice first.
- **Tail at scale**: with wide fan-out, rare slow responses become common; hedging, timeouts and reducing fan-out matter more than average speed.

## In depth: securing and speeding up a system

### Authentication and sessions

- Passwords: Argon2id or bcrypt, rate-limited logins, breached-password checks, and MFA (TOTP or WebAuthn passkeys).
- Sessions: opaque random session IDs in `HttpOnly; Secure; SameSite` cookies are easy to revoke. JWTs avoid a lookup but are hard to revoke, so keep them short-lived (5–15 minutes) with rotating refresh tokens and reuse detection.
- Third-party login: OAuth 2.0 authorisation code flow with PKCE; OpenID Connect for identity.
- Service-to-service: mTLS (often via a service mesh) plus short-lived workload identities instead of shared static keys.

### Authorisation

Check authorisation on **every** object access, not just at login; IDOR (changing an ID in the URL) is consistently one of the most common real vulnerabilities. Centralise policy (RBAC for roles, ABAC or relationship-based models like Google Zanzibar for sharing), and deny by default.

### OWASP essentials in design terms

Injection (parameterised queries), XSS (output encoding, Content-Security-Policy), CSRF (SameSite cookies, tokens), SSRF (block internal address ranges for server-side fetches), insecure deserialisation, secrets in code (use a secrets manager and rotate), and missing rate limits on sensitive endpoints.

### Protecting data

TLS everywhere in transit; encryption at rest with keys in a KMS; **envelope encryption** (data keys encrypted by a master key) for scale and rotation; tokenise card data so most systems never see it; minimise and expire personal data for GDPR; keep tamper-evident audit logs.

### Performance, from the user backwards

1. **Edge**: CDN for static and cacheable responses, HTTP/2 or HTTP/3, compression (Brotli), image resizing.
2. **Network**: fewer round trips (batch APIs, connection reuse), regional deployments close to users.
3. **Application**: avoid N+1 queries, cache computed results, do slow work asynchronously, stream large responses.
4. **Data**: correct indexes, keyset pagination, read replicas, denormalised read models.

Optimise **tail latency** with timeouts, hedged requests (send a second request to another replica if the first is slow), and by removing sources of variance (GC pauses, cold caches, noisy neighbours). A page that fans out to 100 services is slow whenever *any* of them is.

## Common mistakes

- Checking authentication but not object-level authorisation.
- Secrets in code, logs, or front-end bundles.
- Rolling your own crypto or password hashing.
- Optimising without measuring, or optimising the average when users suffer at p99.
- Adding caches and replicas before fixing an obviously missing index.

## Interview tips

- Give a short security pass on your design: auth method, per-object authorisation, TLS, secrets, rate limits, PII handling.
- For performance, name the hot path, its latency budget, and the bottleneck you expect first.
- Tie each optimisation to a measured or estimated number.

## Recap

- AuthN, AuthZ, encryption, secrets, input validation, abuse prevention, privacy.
- Authorise every object access, not just every request.
- Measure before optimising: traces → saturated resource → targeted fix.
- Budget latency per hop; do less, in parallel, closer to the user, or later.
