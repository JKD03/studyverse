## Why

One server has finite CPU, memory and connections, and it fails. A load balancer spreads traffic across many identical, **stateless** servers, detects unhealthy ones, and lets you deploy without downtime.

```text
clients → DNS → load balancer ─┬─ app-1
                               ├─ app-2
                               └─ app-3 → shared DB / cache
```

## L4 vs. L7

| | Layer 4 (transport) | Layer 7 (application) |
|---|---|---|
| Sees | IP, port, TCP/UDP | HTTP method, path, headers, cookies |
| Can do | fast forwarding | path routing, TLS termination, header rewrites, auth |
| Cost | cheaper, higher throughput | more CPU per request |

## Algorithms

- **Round robin** (and weighted): simple, good when requests are similar.
- **Least connections / least response time**: better when request costs vary.
- **IP or consistent hashing**: same client → same server (cache affinity); minimises reshuffling when servers change.
- **Power of two choices**: pick two random servers, send to the less loaded — near-optimal with little coordination.

## Health checks and draining

Active checks (`GET /healthz`) remove failing servers; **connection draining** lets in-flight requests finish during deploys. Distinguish *liveness* (process alive) from *readiness* (able to serve, e.g., connected to the database).

## Avoiding a single point of failure

Run load balancers in pairs (active-passive with a floating IP, or active-active), across availability zones. Managed cloud load balancers do this for you. Global traffic uses **DNS-based** or **anycast** routing to the nearest healthy region.

## Proxies and gateways

- **Reverse proxy** (NGINX, Envoy): sits in front of servers — TLS termination, compression, caching, buffering slow clients.
- **API gateway**: a reverse proxy with API concerns — authentication, rate limiting, request validation, routing to microservices, API keys.
- **Service mesh** sidecars handle service-to-service traffic, retries and mTLS.

## Stateless servers

Keep session state in a shared store (Redis) or in signed tokens. Sticky sessions are a last resort: they unbalance load and lose sessions when a server dies.

## Recap

- Load balancers add capacity and fault tolerance.
- L4 is fast; L7 is smart.
- Pick algorithms by request variability; make the balancer itself redundant.
- Keep app servers stateless.
