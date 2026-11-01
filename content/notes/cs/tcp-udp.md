## TCP: reliable byte stream

**Connection setup (three-way handshake)**

```text
client → SYN (seq = x)
server → SYN-ACK (seq = y, ack = x + 1)
client → ACK (ack = y + 1)        → connection established (1 RTT before data)
```

**Guarantees**: in-order, reliable delivery of a byte stream via sequence numbers, acknowledgements, and retransmission of lost segments.

**Flow control**: the receiver advertises a window so a fast sender doesn't overflow a slow receiver.

**Congestion control**: the sender adapts its rate to network capacity — slow start, congestion avoidance, fast retransmit/recovery (Reno/CUBIC/BBR). Packet loss is interpreted as congestion.

**Teardown**: FIN/ACK in each direction. The side that closes first sits in **TIME_WAIT** (≈ 2 × max segment lifetime) — many short-lived outbound connections can exhaust ephemeral ports, one reason to reuse connections.

**Head-of-line blocking**: one lost segment stalls delivery of everything after it in that stream.

## UDP: datagrams

No connection, no ordering, no retransmission, no congestion control — just ports and a checksum on top of IP. Cheap and low-latency.

## Comparison

| | TCP | UDP |
|---|---|---|
| Connection | yes (handshake) | no |
| Reliability/order | yes | no |
| Flow/congestion control | yes | no (app's job) |
| Header | 20+ bytes | 8 bytes |
| Typical uses | HTTP/1.1, HTTP/2, databases, SSH | DNS, VoIP, video calls, games, QUIC (HTTP/3) |

## QUIC

QUIC runs over UDP and implements reliability, congestion control and TLS 1.3 in user space, with **independent streams** (no cross-stream head-of-line blocking) and faster handshakes (often 1-RTT, 0-RTT on resumption). HTTP/3 uses it.

## Practical implications

- Reuse connections (keep-alive, pools) to avoid handshake latency.
- Nagle's algorithm batches small writes; disable it (`TCP_NODELAY`) for latency-sensitive small messages.
- "Reliable" TCP doesn't mean the *application* got the message — add application-level acknowledgements when it matters.

## Recap

- TCP: handshake, ordered reliable stream, flow + congestion control, TIME_WAIT.
- UDP: minimal, fast, unreliable; reliability (if needed) built above it.
- QUIC brings TCP-like guarantees over UDP without head-of-line blocking between streams.
