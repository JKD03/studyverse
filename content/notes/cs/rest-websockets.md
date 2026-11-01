## REST constraints (the parts that matter)

- **Client–server** separation and **statelessness**: each request carries what the server needs (auth token, parameters). Servers scale horizontally because no request depends on in-memory session state.
- **Uniform interface**: resources identified by URLs, manipulated with standard methods and representations.
- **Cacheability**: responses declare whether they can be cached.

## Real-time options

| Technique | Direction | How | Use when |
|---|---|---|---|
| Short polling | client pulls | request every N seconds | simple, low-frequency updates |
| Long polling | client pulls | server holds the request until data or timeout | legacy-friendly push |
| Server-Sent Events | server → client | one long HTTP response streaming events | notifications, live feeds, progress |
| WebSockets | bidirectional | HTTP Upgrade to a persistent full-duplex connection | chat, collaboration, games |
| WebRTC | peer-to-peer | UDP-based media/data | calls, low-latency media |

WebSocket handshake: `GET /chat` with `Upgrade: websocket` → `101 Switching Protocols`. After that, frames flow both ways on the same TCP connection.

Operational notes for WebSockets: sticky routing or a pub/sub backplane so messages reach the right server; heartbeats (ping/pong) to detect dead connections; reconnection with backoff and resync from a cursor; limits on connections per server.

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

## Recap

- REST is stateless and cache-aware; that's what makes it scale.
- Pick polling, SSE or WebSockets by direction and frequency.
- Always set timeouts; pool connections; retry carefully.
