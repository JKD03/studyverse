## Why is one server overloaded while two sit idle?

Three identical servers can answer requests, but every browser connects to the same address. Adding machines alone changes nothing about where requests land.

Put a distributor behind that address. It chooses a healthy machine for each request. Long requests and failed machines are where the choice of rule starts to matter.

## The basics

A **load balancer** is a component that receives incoming requests and passes each one to one of several servers behind it. To clients it looks like one service at one address; behind it, you can add, remove or replace servers freely.

It solves three problems at once:

1. **Capacity**: ten servers handle roughly ten times the traffic of one (if the app scales horizontally).
2. **Availability**: when a server crashes, the balancer stops sending it traffic, and users don't notice.
3. **Operability**: you can deploy new versions one server at a time, or move traffic gradually between versions.

**Vertical scaling** (a bigger machine) is simpler but has a ceiling and keeps a single point of failure. **Horizontal scaling** (more machines behind a load balancer) has no fixed ceiling, but only works if any server can handle any request, which is why app servers should be **stateless**.

## Why

One server has finite CPU, memory and connections, and it fails. A load balancer spreads traffic across many identical, **stateless** servers, detects unhealthy ones, and lets you deploy without downtime.

```text
clients → DNS → load balancer ─┬─ app-1
                               ├─ app-2
                               └─ app-3 → shared DB / cache
```

Load balancing happens at several levels of a large system:

```text
user → DNS (picks a region) → global/edge LB (picks a datacenter)
     → regional LB (picks a service cluster) → service LB / sidecar (picks an instance)
```

## L4 vs. L7

| | Layer 4 (transport) | Layer 7 (application) |
|---|---|---|
| Sees | IP, port, TCP/UDP | HTTP method, path, headers, cookies |
| Can do | fast forwarding | path routing, TLS termination, header rewrites, auth |
| Cost | cheaper, higher throughput | more CPU per request |

An L4 balancer forwards TCP connections without reading them, so it's very fast and protocol-agnostic (databases, game servers, anything TCP/UDP). An L7 balancer terminates the HTTP request, so it can route `/api/*` to one service and `/images/*` to another, add headers, retry failed requests, and do A/B or canary splits by cookie.

A common layout uses both: an L4 balancer spreads raw connections across a fleet of L7 proxies, which do the smart routing.

## Algorithms

- **Round robin** (and weighted): simple, good when requests are similar.
- **Least connections / least response time**: better when request costs vary.
- **IP or consistent hashing**: same client → same server (cache affinity); minimises reshuffling when servers change.
- **Power of two choices**: pick two random servers, send to the less loaded — near-optimal with little coordination.

| Algorithm | Keeps state? | Handles uneven request costs? | Typical use |
|---|---|---|---|
| Round robin | no | no | uniform, short requests |
| Weighted round robin | no | partly (by capacity) | mixed instance sizes |
| Least connections | yes (counts) | yes | long-lived or variable requests |
| Least response time | yes (latency) | yes | heterogeneous backends |
| Hash (IP, user id, key) | no | no | affinity, local caches, sharded state |
| Power of two choices | light | yes | large fleets, many balancers |

**Why power of two choices works so well**: picking one random server leaves the busiest server with a load around log n / log log n times the average; picking the less loaded of two random servers drops that to about log log n. Tiny effort, big improvement, and no global view needed.

### Consistent hashing in one picture

Plain `hash(key) % N` remaps almost every key when N changes. Consistent hashing puts servers and keys on a ring; a key goes to the next server clockwise. Adding or removing a server moves only the keys in its arc (~1/N of them). **Virtual nodes** (each server placed at many points on the ring) smooth out uneven arcs.

```text
          S1
      k3      k1          k1 → S2, k2 → S3, k3 → S1
   S3            S2       remove S2: only k1 moves (to S3)
         k2
```

Used by cache clusters, sharded databases (Cassandra, DynamoDB) and L7 balancers that want cache affinity.

## Health checks and draining

Active checks (`GET /healthz`) remove failing servers; **connection draining** lets in-flight requests finish during deploys. Distinguish *liveness* (process alive) from *readiness* (able to serve, e.g., connected to the database).

- **Active checks**: the balancer polls each server every few seconds; after k consecutive failures it's removed, after m successes it's re-added (hysteresis avoids flapping).
- **Passive checks / outlier detection**: the balancer notices real requests failing or slowing on one server and ejects it temporarily.
- **Health check design**: readiness should check what the server needs to serve (DB connection, warm caches), but not deep dependencies shared by everyone; otherwise one database blip marks *every* server unhealthy and the balancer has nowhere to send traffic.

### Deploy strategies the balancer enables

| Strategy | How | Trade-off |
|---|---|---|
| Rolling | replace instances a few at a time | simple; old and new versions run side by side briefly |
| Blue-green | bring up a full new fleet, switch traffic at once | instant rollback; double capacity during the switch |
| Canary | send 1% → 10% → 100% to the new version, watching metrics | catches bad releases early; needs good metrics |

## Avoiding a single point of failure

Run load balancers in pairs (active-passive with a floating IP, or active-active), across availability zones. Managed cloud load balancers do this for you. Global traffic uses **DNS-based** or **anycast** routing to the nearest healthy region.

- **DNS load balancing** returns different IPs to different clients (round robin, geography, latency). It's coarse: clients and resolvers cache answers for the TTL, so failover takes seconds to minutes.
- **Anycast** announces the same IP from many locations; internet routing delivers each packet to the nearest one. CDNs and DNS providers use it for fast, automatic failover.

## Proxies and gateways

- **Reverse proxy** (NGINX, Envoy): sits in front of servers — TLS termination, compression, caching, buffering slow clients.
- **API gateway**: a reverse proxy with API concerns — authentication, rate limiting, request validation, routing to microservices, API keys.
- **Service mesh** sidecars handle service-to-service traffic, retries and mTLS.

A **forward proxy** is the opposite direction: it sits in front of *clients* (corporate networks, scrapers) and makes requests on their behalf.

**TLS termination** at the balancer means servers receive plain HTTP inside the private network, and certificates live in one place. If traffic must be encrypted end to end (compliance), the balancer re-encrypts to the backends or passes TLS through at L4.

## Stateless servers

Keep session state in a shared store (Redis) or in signed tokens. Sticky sessions are a last resort: they unbalance load and lose sessions when a server dies.

State that commonly sneaks into app servers, and where it should go instead:

| State | Move it to |
|---|---|
| User sessions | Redis, or signed cookies / JWTs |
| Uploaded files | object storage (S3), not local disk |
| Scheduled jobs | a job scheduler or queue with one consumer |
| In-memory caches | fine as an optimisation, but never as the source of truth |
| WebSocket connections | inherently sticky; track "user → gateway server" in a shared registry |

## Long-lived connections

WebSockets and gRPC streams stay open for minutes or hours, so per-request balancing doesn't apply: the balancer picks a server once per connection. Problems: newly added servers get no traffic until clients reconnect, and a deploy drops many connections at once. Mitigations: least-connections balancing, periodic forced reconnects with jitter, and draining before shutdown.

## Going deeper

- **Direct server return**: in some L4 setups the response goes from server to client directly, bypassing the balancer, which then only handles the (small) inbound side.
- **Client-side load balancing** (gRPC, service meshes): clients fetch the list of instances from service discovery and pick one themselves, removing a network hop.
- **Load shedding**: when overloaded, reject some requests early (with `503` and `Retry-After`) rather than slowing every request until all of them time out.
- **Zone-aware routing**: prefer instances in the caller's availability zone to cut latency and cross-zone data costs, but fail over across zones.

## In depth: from DNS to the backend

### The layers of balancing

1. **DNS / GeoDNS / anycast** steer users to a region or edge location.
2. **L4 load balancers** (AWS NLB, IPVS, Maglev) forward TCP/UDP connections by IP and port at millions of packets per second.
3. **L7 load balancers / reverse proxies** (Envoy, NGINX, HAProxy, ALB) terminate TLS, route by host, path or header, retry and enforce timeouts.
4. **Client-side balancing** in service meshes or gRPC picks a backend from a registry without an extra hop.

### Algorithms and when they fit

| Algorithm | Good when | Weakness |
| --- | --- | --- |
| Round robin | uniform requests and servers | ignores load |
| Weighted round robin | servers of different sizes | static weights |
| Least connections / least outstanding requests | variable request durations | needs shared state per LB |
| Power of two random choices | many LBs, no coordination | slight imbalance |
| Consistent hashing (ring, Maglev, rendezvous) | cache affinity, sticky routing | uneven load without virtual nodes |
| EWMA latency (peak-EWMA) | heterogeneous backends | tuning |

"Power of two choices" (pick two random backends, send to the less loaded) gets exponentially better balance than one random choice, with no global state, which is why Envoy and Finagle use it.

### Health and failure handling

- **Active checks** probe `/health` periodically; **passive checks** (outlier detection) eject hosts that return consecutive 5xx.
- **Readiness vs liveness**: a host that's alive but warming its cache should receive no traffic yet.
- **Slow start** ramps a new host's weight over a minute so it isn't flattened with a cold cache.
- **Connection draining** stops new requests to a host being removed while in-flight ones finish.
- **Retries** only for idempotent requests, with a retry budget so retries can't multiply load during an outage.

### Keep-alive and timeouts

The backend's idle keep-alive timeout must be **longer** than the load balancer's, or the LB will reuse a connection the backend just closed and return intermittent 502s. Set timeouts at every hop, shrinking inward (LB 30 s > service 25 s > DB query 20 s), so the innermost call fails first and errors propagate cleanly.

### The load balancer as a SPOF

Run LBs in pairs or clusters per availability zone, use a floating virtual IP (VRRP/keepalived) or managed LBs, and spread backends across zones. Anycast plus ECMP lets many L4 LBs share one IP, each handling a slice of flows.

## Common mistakes

- Putting a single load balancer in front of a redundant fleet: it becomes the single point of failure.
- Health checks that test too much (shared DB) or too little (process up, but can't serve).
- Relying on sticky sessions for correctness.
- Forgetting that DNS failover is slow because of caching.

## Interview tips

- Draw the load balancer as soon as there are multiple app servers, and say the servers are stateless.
- Mention health checks and redundancy of the balancer itself in one sentence each.
- Choose the algorithm based on request variability or affinity needs, and say why.

## Recap

- Load balancers add capacity and fault tolerance.
- L4 is fast; L7 is smart.
- Pick algorithms by request variability; consistent hashing for affinity.
- Make the balancer itself redundant; keep app servers stateless.
