## Two models

| OSI layer | Responsibility | Examples | TCP/IP layer |
|---|---|---|---|
| 7 Application | app protocols | HTTP, DNS, SMTP, gRPC | Application |
| 6 Presentation | encoding, encryption | TLS (often placed here), JSON, compression | Application |
| 5 Session | sessions | (mostly folded into apps/TLS) | Application |
| 4 Transport | process-to-process delivery | TCP, UDP, QUIC | Transport |
| 3 Network | addressing and routing across networks | IP, ICMP | Internet |
| 2 Data link | frames within a local network | Ethernet, Wi-Fi, ARP, MAC addresses | Link |
| 1 Physical | bits on a medium | cables, radio | Link |

The TCP/IP model is what the internet actually uses; OSI is the vocabulary interviewers use ("an L4 vs. L7 load balancer").

## Encapsulation

Each layer wraps the payload from the layer above with its own header:

```text
[ Ethernet hdr | IP hdr | TCP hdr | HTTP request ... ] Ethernet trailer
```

On receipt, each layer strips its header and hands the payload up.

## Addresses at each layer

- **Port** (L4) identifies the process/socket: 443 for HTTPS, 5432 for PostgreSQL.
- **IP address** (L3) identifies a host interface across networks.
- **MAC address** (L2) identifies a network card on the local link; ARP maps IP → MAC.

## Devices

- **Switch** (L2): forwards frames by MAC within a LAN.
- **Router** (L3): forwards packets between networks by IP.
- **L4 load balancer**: forwards TCP/UDP connections.
- **L7 proxy/load balancer**: understands HTTP.

## Using layers to debug

Work bottom-up: Is there connectivity (L1–L3: ping, routes)? Can I open the port (L4: `nc`, "connection refused" vs. "timeout")? Does TLS negotiate? Does the application respond correctly (L7: status codes, logs)?

## NAT and private addresses

Private ranges (10/8, 172.16/12, 192.168/16) are translated to public IPs by NAT, which is why inbound connections to home or private cloud hosts need port forwarding, load balancers or tunnels.

## Recap

- Know the layers and where TCP/UDP, IP, HTTP and TLS live.
- Encapsulation adds a header per layer.
- Debug layer by layer.
