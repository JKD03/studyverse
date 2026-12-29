## Should a late packet hold up the next one?

A missing byte can corrupt a downloaded file. A missing voice sample during a call may be less disruptive than pausing the whole conversation.

Choose the delivery promise the application needs. TCP provides ordered reliable bytes. UDP lets the application decide how to handle missing or late data.

## The basics

IP (the network layer) delivers packets from one machine to another, **on a best-effort basis**: packets can be lost, duplicated, delayed or arrive out of order, and IP doesn't care which program they're for. The **transport layer** sits on top and gives programs something usable. The two classic transport protocols make very different promises:

| | TCP | UDP |
|---|---|---|
| Analogy | a phone call: connect first, then talk; nothing is lost and order is kept | posting letters: each one goes on its own; some may get lost or arrive out of order |
| Promise | a reliable, ordered stream of bytes | individual messages, no guarantees |
| Cost | setup time, more overhead, waits for lost data | almost none |

Both use **ports** so the receiving machine knows which program each packet is for.

Choosing between them is about what hurts more: **a late packet or a lost one**. A web page or a file must arrive complete and correct (TCP). A live video call is better served by dropping a late frame than freezing to wait for it (UDP).

## TCP: reliable byte stream

**Connection setup (three-way handshake)**

```text
client → SYN (seq = x)
server → SYN-ACK (seq = y, ack = x + 1)
client → ACK (ack = y + 1)        → connection established (1 RTT before data)
```

Each side picks a random starting sequence number; the handshake confirms both directions work and both sides know each other's numbers. **RTT** (round-trip time) is the time for a packet to go there and back: ~1 ms inside a datacenter, 20–50 ms across a country, 150+ ms across the world.

**Guarantees**: in-order, reliable delivery of a byte stream via sequence numbers, acknowledgements, and retransmission of lost segments.

```text
sender                         receiver
seg 1 (bytes 1–1000)  ───────▶  ACK 1001  ("I have everything up to 1000")
seg 2 (bytes 1001–2000) ──X     (lost)
seg 3 (bytes 2001–3000) ──────▶ ACK 1001  (duplicate ACK: still missing 1001)
seg 4 (bytes 3001–4000) ──────▶ ACK 1001
… after a timeout, or 3 duplicate ACKs (fast retransmit):
seg 2 resent ─────────────────▶ ACK 4001  (now everything up to 4000 is in)
```

TCP is a **byte stream**, not a sequence of messages: two `send()` calls of 100 bytes may arrive as one read of 200 bytes or several smaller reads. Applications must frame their own messages (length prefixes, delimiters like newlines, or a protocol like HTTP that defines it).

**Flow control**: the receiver advertises a window so a fast sender doesn't overflow a slow receiver.

**Congestion control**: the sender adapts its rate to network capacity — slow start, congestion avoidance, fast retransmit/recovery (Reno/CUBIC/BBR). Packet loss is interpreted as congestion.

```text
congestion window (how much unacknowledged data may be in flight)
slow start:            1 → 2 → 4 → 8 → 16 …     (doubles every RTT)
congestion avoidance:  … 32 → 33 → 34 …         (+1 per RTT after a threshold)
loss detected:         cut the window (halve it), then grow again
```

Flow control protects the **receiver**; congestion control protects the **network**. Slow start is why a new connection doesn't reach full speed immediately, and another reason to reuse connections.

**Throughput limit**: at most one window per round trip. A 64 KB window over a 100 ms RTT caps a connection at ~640 KB/s, however fast the link is; TCP window scaling allows much larger windows on high-latency links.

**Teardown**: FIN/ACK in each direction. The side that closes first sits in **TIME_WAIT** (≈ 2 × max segment lifetime) — many short-lived outbound connections can exhaust ephemeral ports, one reason to reuse connections.

```text
client → FIN          (I'm done sending)
server → ACK
server → FIN          (I'm done too)
client → ACK          → client waits in TIME_WAIT, then the connection is gone
```

A **RST** (reset) aborts a connection immediately; you see it as "connection reset by peer", often when a server crashed or a proxy killed an idle connection.

**Head-of-line blocking**: one lost segment stalls delivery of everything after it in that stream.

### TCP states you'll see in `netstat`/`ss`

| State | Meaning |
|---|---|
| LISTEN | server waiting for connections |
| SYN_SENT / SYN_RECEIVED | handshake in progress |
| ESTABLISHED | open connection |
| FIN_WAIT / CLOSE_WAIT | closing; many CLOSE_WAIT usually means *your* app forgot to close sockets |
| TIME_WAIT | recently closed by this side; waiting out stray packets |

## UDP: datagrams

No connection, no ordering, no retransmission, no congestion control — just ports and a checksum on top of IP. Cheap and low-latency.

Each `send` is one datagram, and each `recv` returns one whole datagram (or nothing): message boundaries are preserved, unlike TCP. Datagrams larger than the path MTU are fragmented by IP, and losing any fragment loses the whole datagram, so UDP protocols keep messages small (DNS answers traditionally under 512 bytes).

Applications on UDP add exactly the reliability they need: a game may resend only important events and simply send the latest position again; a video call uses forward error correction and drops late frames.

## Comparison

| | TCP | UDP |
|---|---|---|
| Connection | yes (handshake) | no |
| Reliability/order | yes | no |
| Flow/congestion control | yes | no (app's job) |
| Header | 20+ bytes | 8 bytes |
| Typical uses | HTTP/1.1, HTTP/2, databases, SSH | DNS, VoIP, video calls, games, QUIC (HTTP/3) |
| Message boundaries | no (byte stream) | yes (datagrams) |
| Broadcast / multicast | no | yes |

## QUIC

QUIC runs over UDP and implements reliability, congestion control and TLS 1.3 in user space, with **independent streams** (no cross-stream head-of-line blocking) and faster handshakes (often 1-RTT, 0-RTT on resumption). HTTP/3 uses it.

Why build on UDP instead of fixing TCP? TCP is implemented in operating system kernels and middleboxes (firewalls, NATs) across the internet, so changing it takes a decade. UDP passes through almost everything, and QUIC can evolve in application libraries. QUIC also supports **connection migration**: a phone switching from Wi-Fi to mobile data keeps the same connection, because connections are identified by an id rather than the IP/port 4-tuple.

```text
setup cost before the first request
TCP + TLS 1.2:  3 round trips   (TCP handshake 1 + TLS 2)
TCP + TLS 1.3:  2 round trips
QUIC:           1 round trip    (0 on resumption)
```

## Sockets: how programs use TCP and UDP

```python
import socket

# TCP server: listen, accept a connection, echo one message
srv = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
srv.bind(("0.0.0.0", 9000))
srv.listen()
conn, addr = srv.accept()            # blocks until a client completes the handshake
data = conn.recv(4096)               # may be part of a message, or several messages
conn.sendall(data)
conn.close()

# UDP: no connection; each sendto/recvfrom is one datagram
u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
u.sendto(b"ping", ("127.0.0.1", 9001))
```

## Practical implications

- Reuse connections (keep-alive, pools) to avoid handshake latency.
- Nagle's algorithm batches small writes; disable it (`TCP_NODELAY`) for latency-sensitive small messages.
- "Reliable" TCP doesn't mean the *application* got the message — add application-level acknowledgements when it matters.

More:

- **Timeouts**: TCP itself may retry for minutes before giving up; set connect and read timeouts in your code.
- **Keepalives**: idle connections can be silently dropped by NATs and load balancers; TCP keepalive or application pings detect it.
- **Connection pools** to databases and services save a handshake (and TLS negotiation) per request.
- **Bandwidth-delay product**: to fill a fast long-distance link, many bytes must be in flight; tuning buffer sizes matters for bulk transfer between regions.

## Going deeper

- **SYN floods** exhaust a server's half-open connection table; **SYN cookies** let the server avoid storing state until the handshake completes.
- **TCP Fast Open** sends data in the SYN on repeat connections, saving a round trip.
- **BBR** congestion control estimates bottleneck bandwidth and RTT instead of treating loss as the signal, which helps on lossy links.
- **SCTP** offers multi-stream, message-oriented reliable transport; it's used in telecoms (and WebRTC data channels run SCTP over DTLS over UDP).

## In depth: TCP's machinery

### Reliability

Every byte has a sequence number. The receiver sends cumulative ACKs (and **SACK** blocks for out-of-order data). The sender retransmits on a retransmission timeout (RTO, computed from smoothed RTT and its variance) or after three duplicate ACKs (fast retransmit).

### Flow control vs congestion control

- **Flow control** protects the receiver: it advertises a window of free buffer space.
- **Congestion control** protects the network: the sender's congestion window (cwnd) grows exponentially in slow start, then linearly (congestion avoidance), and shrinks on loss. **CUBIC** (Linux default) grows as a cubic function of time since the last loss; **BBR** models bottleneck bandwidth and RTT instead of reacting to loss, which helps on lossy, long links.

Throughput ≤ window ÷ RTT. A 64 KB window over a 100 ms RTT caps a connection at about 5 Mbps, which is why window scaling and large buffers matter on high bandwidth-delay paths.

### Connection lifecycle costs

The three-way handshake costs one RTT before data; TLS 1.3 adds another (or zero with resumption). Reusing connections (keep-alive, pooling, HTTP/2 multiplexing) removes both. The side that closes first enters **TIME_WAIT** for 2 × MSL; many short outgoing connections can exhaust ephemeral ports, another reason to pool.

### Latency knobs

Nagle's algorithm batches small writes; combined with delayed ACKs it can add up to ~200 ms to request/response protocols, so interactive protocols set `TCP_NODELAY`. Keepalives detect dead peers and keep NAT mappings alive.

### UDP and QUIC

UDP is just ports and a checksum: no handshake, no ordering, no retransmission, no congestion control. Applications that use it (DNS, games, VoIP, video) add only what they need. **QUIC** builds a reliable, encrypted, multiplexed transport on UDP: per-stream ordering (no cross-stream head-of-line blocking), 1-RTT or 0-RTT setup, and connection migration across networks via connection IDs. HTTP/3 runs on it.

### Observing TCP

`ss -ti` shows per-connection RTT, cwnd and retransmits; `tcpdump`/Wireshark show the handshake, window sizes and retransmissions; rising retransmission rates point at loss or congestion on the path.

## Common mistakes

- Treating TCP reads as whole messages.
- Assuming UDP is "faster" in every sense: without congestion control, it can flood a network and lose most of its packets.
- Forgetting connect/read timeouts and hanging forever on a dead peer.
- Opening a new connection per request in high-traffic services.

## Interview tips

- Draw the three-way handshake and say what each number acknowledges.
- Explain flow control vs congestion control in one sentence each.
- Pick TCP or UDP for an example (chat, video call, DNS, file transfer) and justify it with "late vs lost".

## Recap

- TCP: handshake, ordered reliable stream, flow + congestion control, TIME_WAIT.
- UDP: minimal, fast, unreliable; reliability (if needed) built above it.
- QUIC brings TCP-like guarantees over UDP without head-of-line blocking between streams.
- Reuse connections and always set timeouts.
