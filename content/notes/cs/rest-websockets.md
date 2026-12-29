## Why does a live score need constant refreshing?

Checking once a minute makes scores stale. Checking every second creates thousands of empty requests when nothing changes.

A regular request suits a one-time lookup. A persistent connection lets the server send updates as events happen, at the cost of maintaining that connection.

## The basics

Two communication styles cover most of what web and mobile apps do:

- **Request–response** (REST over HTTP): the client asks, the server answers, done. "Load my profile", "place this order". Simple, cacheable, and easy to scale.
- **Real-time push** (WebSockets and friends): the server sends data the moment something happens, without the client asking. "A new chat message arrived", "your driver moved", "the build finished".

```text
REST:        client ──request──▶ server
             client ◀─response── server          (connection may be reused, but each exchange is independent)

WebSocket:   client ══════ open connection ══════ server
             client ◀── message (server-initiated)
             client ──▶ message
             client ◀── message …                (either side can send at any time)
```

The design question is always: **who needs to know about a change, and how quickly?** If a few seconds of delay is fine, polling with plain REST may be simplest. If updates must arrive instantly or flow both ways constantly, a persistent connection is worth its complexity.

## REST constraints (the parts that matter)

- **Client–server** separation and **statelessness**: each request carries what the server needs (auth token, parameters). Servers scale horizontally because no request depends on in-memory session state.
- **Uniform interface**: resources identified by URLs, manipulated with standard methods and representations.
- **Cacheability**: responses declare whether they can be cached.

REST (Representational State Transfer) is an architectural style described by Roy Fielding in 2000, not a protocol or a standard. In practice "REST API" means: resources named by URLs (`/orders/42`), HTTP methods as verbs (GET, POST, PUT, PATCH, DELETE), status codes for outcomes, and JSON representations. The HLD API design topic covers naming, pagination, versioning and idempotency.

```http
GET /v1/orders?status=shipped&limit=20      → 200 + a page of orders
POST /v1/orders                             → 201 + Location: /v1/orders/981
PATCH /v1/orders/981 {"address": "…"}       → 200 + the updated order
DELETE /v1/orders/981                       → 204
```

**Statelessness** is the property that matters most for scaling: because no server keeps per-client memory between requests, any server behind the load balancer can handle any request, and servers can be added or replaced freely. State lives in the database, a cache, or the request itself (tokens, cookies, cursors).

**HATEOAS** (links in responses telling clients what they can do next) is part of Fielding's definition but rarely used in practice; it's fine to mention, not necessary to implement.

### REST vs RPC-style APIs

| Style | Shape | Example |
|---|---|---|
| REST | nouns + standard methods | `POST /orders`, `GET /orders/42` |
| RPC (gRPC, JSON-RPC) | named procedures | `CreateOrder(...)`, `GetOrder(42)` |
| GraphQL | one endpoint, client-chosen fields | `query { order(id: 42) { total items { name } } }` |

gRPC is popular for internal service-to-service calls (strict schemas, generated clients, HTTP/2 streaming); REST remains the default for public APIs (simple, cacheable, works with any HTTP tool).

## Real-time options

| Technique | Direction | How | Use when |
|---|---|---|---|
| Short polling | client pulls | request every N seconds | simple, low-frequency updates |
| Long polling | client pulls | server holds the request until data or timeout | legacy-friendly push |
| Server-Sent Events | server → client | one long HTTP response streaming events | notifications, live feeds, progress |
| WebSockets | bidirectional | HTTP Upgrade to a persistent full-duplex connection | chat, collaboration, games |
| WebRTC | peer-to-peer | UDP-based media/data | calls, low-latency media |

### Polling, short and long

```text
short polling (every 5 s):  GET /notifications?since=… → 200 [] … 200 [] … 200 [new item]
                            simple, but most requests return nothing, and updates can be 5 s late

long polling:               GET /notifications?since=…   (server holds it open up to ~30 s)
                            ← responds as soon as there's news; the client immediately asks again
```

Long polling gives near-instant delivery over plain HTTP and works through any proxy, at the cost of constant reconnects and held server connections.

### Server-Sent Events (SSE)

```http
GET /v1/builds/77/events
Accept: text/event-stream

HTTP/1.1 200 OK
Content-Type: text/event-stream

event: progress
data: {"percent": 40}

event: progress
data: {"percent": 80}

event: done
data: {"status": "passed"}
```

In the browser:

```javascript
const source = new EventSource("/v1/builds/77/events");
source.addEventListener("progress", (e) => render(JSON.parse(e.data)));
source.addEventListener("done", () => source.close());
```

SSE is one-way (server → client), text-only, runs over ordinary HTTP (works with HTTP/2 multiplexing and most proxies), and the browser reconnects automatically, resending the last event id it saw. It's an excellent fit for notifications, progress bars, live dashboards and streaming LLM responses.

### WebSockets

WebSocket handshake: `GET /chat` with `Upgrade: websocket` → `101 Switching Protocols`. After that, frames flow both ways on the same TCP connection.

```http
GET /chat HTTP/1.1
Host: example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

In the browser:

```javascript
const ws = new WebSocket("wss://example.com/chat");
ws.onopen = () => ws.send(JSON.stringify({ type: "join", room: "general" }));
ws.onmessage = (e) => showMessage(JSON.parse(e.data));
ws.onclose = () => scheduleReconnect();           // with exponential backoff + jitter
```

Operational notes for WebSockets: sticky routing or a pub/sub backplane so messages reach the right server; heartbeats (ping/pong) to detect dead connections; reconnection with backoff and resync from a cursor; limits on connections per server.

```text
user A ── ws ── gateway 1 ─┐
                           ├── pub/sub (Redis, Kafka, NATS): "deliver to user B"
user B ── ws ── gateway 2 ─┘   gateway 2 holds B's socket and pushes the message
```

Because each user is connected to one particular server, the system needs a way to route a message to whichever server holds the recipient's connection: a shared registry of `user → gateway`, or broadcasting through a pub/sub channel that every gateway subscribes to.

Security notes: use `wss://` (TLS); authenticate during the handshake (a token or session cookie), because there are no per-message headers; check the `Origin` header to stop other sites opening sockets with your users' cookies; validate and rate-limit every incoming message.

### Choosing

| Need | Choose |
|---|---|
| Updates every few minutes; simplicity matters | short polling |
| Server → client only (notifications, progress, feeds) | SSE |
| Frequent two-way messages (chat, multiplayer, collaborative editing) | WebSockets |
| Audio/video or peer-to-peer data with lowest latency | WebRTC |
| Mobile app in the background | push notifications (APNs/FCM), not an open socket |

## Connection management

- **Keep-alive and pooling**: reuse TCP/TLS connections; size pools to downstream capacity.
- **Timeouts**: connect timeout (seconds), read/response timeout (based on the SLA), and an overall deadline. Propagate deadlines across service calls.
- **Retries**: only idempotent requests, with exponential backoff + jitter, bounded attempts.
- **Back-pressure**: bounded queues; reject (429/503) rather than accept unbounded work.
- **Graceful shutdown**: stop accepting new connections, finish in-flight requests, close idle keep-alives.

```python
import httpx

client = httpx.Client(
    timeout=httpx.Timeout(connect=2.0, read=5.0, write=5.0, pool=2.0),
    limits=httpx.Limits(max_connections=100, max_keepalive_connections=20),
)
```

Create **one client per process** and reuse it; creating a new client per request throws away the connection pool and pays a fresh TCP and TLS handshake every time.

## Going deeper

- **WebSocket scaling limits**: each open connection uses memory (buffers, TLS state) and a file descriptor; tune OS limits (`ulimit -n`) and plan for reconnect storms when a server restarts (jittered reconnects, staged draining).
- **HTTP/2 and HTTP/3 streams** make SSE and long-lived streams cheaper, since many streams share one connection.
- **gRPC streaming** (server, client or bidirectional streams over HTTP/2) is the internal-service equivalent of WebSockets.
- **CRDTs and operational transforms** power collaborative editors on top of WebSockets, merging concurrent edits without conflicts.

## In depth: long-lived connections at scale

### Picking a real-time transport

| Need | Use |
| --- | --- |
| Server → client updates only | Server-Sent Events (simple, auto-reconnect, works through HTTP/2) |
| Bidirectional, low latency | WebSockets |
| Peer-to-peer media/data | WebRTC |
| Fallback through restrictive proxies | long polling |
| Service-to-service streaming | gRPC streams |

### WebSocket lifecycle

An HTTP `GET` with `Upgrade: websocket` gets `101 Switching Protocols`, then both sides exchange frames (text, binary, ping/pong, close). Authenticate during the handshake (cookie or token), and re-check authorisation for each subscription. Use `wss://` always.

### Keeping connections healthy

- Heartbeats (ping/pong every 20–30 s) detect dead peers and keep NAT and proxy mappings open.
- Load balancers need WebSocket support and idle timeouts longer than your heartbeat interval.
- Each connection costs memory (buffers, TLS state): budget per server and test with realistic connection counts.

### Scaling out

Connections pin users to a specific server, so a message for user X must reach whichever server holds X's socket. Use a pub/sub backplane (Redis, NATS, Kafka) or a routing registry. Slow consumers need bounded send buffers: drop, coalesce or disconnect clients that can't keep up rather than letting memory grow.

### Reconnects and resume

Clients reconnect with exponential backoff plus jitter (avoid synchronised reconnect storms after a deploy), then resume from the last event ID they saw. SSE has this built in (`Last-Event-ID`); for WebSockets, include sequence numbers in your protocol.

### REST hygiene for the rest of the API

Stateless requests, resource-oriented URLs, correct methods and status codes, pagination, idempotency keys for unsafe retries, and HTTP caching where data allows. Use HTTP/2 connection reuse from clients and pooled connections between services; set connect, read and overall timeouts on every client.

## Common mistakes

- Keeping server-side session state in memory and then load-balancing without sticky sessions.
- Choosing WebSockets for one-way notifications that SSE would handle more simply.
- No heartbeats, so dead connections linger and messages are "sent" to nobody.
- No resync after reconnect, so messages sent while disconnected are lost.
- Missing timeouts on HTTP clients.

## Interview tips

- Justify the transport by direction and latency needs.
- For WebSockets, always mention routing across servers, heartbeats, and reconnect-with-resync.
- Mention statelessness as the reason REST services scale horizontally.

## Recap

- REST is stateless and cache-aware; that's what makes it scale.
- Pick polling, SSE or WebSockets by direction and frequency.
- Real-time systems need routing between servers, heartbeats and resync.
- Always set timeouts; pool connections; retry carefully.
