## Where did the message go wrong?

A chat message can fail because Wi-Fi dropped, a route vanished or the receiving app rejected the text. Each failure looks like a missing message.

Split the journey into layers. Test the local connection, routing, delivery and application response separately to narrow the cause.

## The basics

A **computer network** lets machines exchange data. When your browser loads a web page, the request travels from your laptop over Wi-Fi to a router, across your internet provider and several other networks, to a server in a datacenter, and the response comes back the same way, usually in a fraction of a second.

That journey involves many separate problems: turning bits into radio waves, getting a packet to the right machine on your home network, routing it across the world, delivering it to the right program on the server, making sure nothing is lost, and agreeing on what "GET /index.html" means. Networking splits these problems into **layers**: each layer solves one problem and relies on the layer below.

A useful analogy is posting a letter:

| Layer idea | Letter analogy |
|---|---|
| Application | what the letter says, in a language both people understand |
| Transport | registered post that guarantees delivery, or a postcard that might get lost |
| Network | the address and the postal routing between cities |
| Link | the local delivery van between sorting office and your street |
| Physical | the roads themselves |

Each layer only needs to understand its own part, which is why Wi-Fi can be swapped for Ethernet without changing HTTP, and HTTP can run over any network.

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

A common mnemonic for OSI from layer 1 up: "**P**lease **D**o **N**ot **T**hrow **S**ausage **P**izza **A**way" (Physical, Data link, Network, Transport, Session, Presentation, Application).

The name of a chunk of data changes by layer: **frames** (L2), **packets** (L3), **segments** (TCP) or **datagrams** (UDP) at L4, and **messages** at L7.

## Encapsulation

Each layer wraps the payload from the layer above with its own header:

```text
[ Ethernet hdr | IP hdr | TCP hdr | HTTP request ... ] Ethernet trailer
```

On receipt, each layer strips its header and hands the payload up.

```text
sender                                         receiver
HTTP  "GET / HTTP/1.1 …"                       HTTP  reads the request
TCP   + ports, sequence numbers   ─┐      ┌─   TCP   reorders, acknowledges, strips header
IP    + source/destination IP     ─┤ wire ├─   IP    checks address, strips header
Eth   + MAC addresses, checksum   ─┘      └─   Eth   checks frame, strips header
```

Routers in the middle only look as deep as the IP header; they don't care what's inside. Switches look only at the Ethernet header.

## Addresses at each layer

- **Port** (L4) identifies the process/socket: 443 for HTTPS, 5432 for PostgreSQL.
- **IP address** (L3) identifies a host interface across networks.
- **MAC address** (L2) identifies a network card on the local link; ARP maps IP → MAC.

A TCP connection is identified by a **5-tuple**: (protocol, source IP, source port, destination IP, destination port). That's how one server on port 443 can hold a million distinct connections: each client contributes a different source IP or port.

### IP addresses and subnets

- **IPv4**: 32 bits, written as four bytes: `192.168.1.20`. About 4.3 billion addresses, not enough for every device, hence NAT.
- **IPv6**: 128 bits, written in hex groups: `2001:db8::1`. Effectively unlimited.
- **CIDR notation** `10.0.0.0/16` means "the first 16 bits are the network part": 2¹⁶ = 65 536 addresses from `10.0.0.0` to `10.0.255.255`. A `/24` holds 256 addresses; a `/32` is one address.
- **Subnet mask** is the same idea written as `255.255.255.0` (= /24).

Cloud networks (VPCs) are carved up with CIDR: a `/16` for the VPC, `/24`s for public and private subnets in each availability zone.

### Well-known ports

| Port | Protocol |
|---|---|
| 22 | SSH |
| 53 | DNS |
| 80 / 443 | HTTP / HTTPS |
| 25 / 587 | SMTP (mail) |
| 3306 / 5432 | MySQL / PostgreSQL |
| 6379 | Redis |

Ports below 1024 are privileged on Unix; clients use random high **ephemeral** ports for their side of a connection.

## Devices

- **Switch** (L2): forwards frames by MAC within a LAN.
- **Router** (L3): forwards packets between networks by IP.
- **L4 load balancer**: forwards TCP/UDP connections.
- **L7 proxy/load balancer**: understands HTTP.

Also: **firewalls** (allow or block traffic by IP, port, protocol, or deeper inspection), **gateways** (the router a host sends non-local traffic to), and **access points** (bridge Wi-Fi to a wired network).

## How a packet finds its way

1. Your laptop checks whether the destination IP is on its own subnet. If not, it sends the packet to its **default gateway** (the home router).
2. To send on the local link it needs the gateway's MAC address; it asks with **ARP** ("who has 192.168.1.1?").
3. Each router looks up the destination in its **routing table** and forwards the packet one **hop** closer, decrementing the TTL (time-to-live) so lost packets can't circle forever.
4. Across the internet, networks owned by different organisations (autonomous systems) exchange routes with **BGP**.
5. The final router delivers the packet to the server on its local network.

`traceroute` (or `tracert` on Windows) shows these hops by sending packets with increasing TTLs and listening for the "time exceeded" replies.

## Using layers to debug

Work bottom-up: Is there connectivity (L1–L3: ping, routes)? Can I open the port (L4: `nc`, "connection refused" vs. "timeout")? Does TLS negotiate? Does the application respond correctly (L7: status codes, logs)?

| Symptom | Likely layer | Check |
|---|---|---|
| No link, no Wi-Fi | 1–2 | cable, adapter, access point |
| Can't reach any host by IP | 3 | IP address, gateway, routes |
| Names don't resolve | 7 (DNS) | `dig`/`nslookup` |
| "Connection refused" | 4 | nothing listening on that port |
| "Connection timed out" | 3–4 | firewall or security group dropping packets |
| Certificate errors | TLS | expiry, hostname, chain |
| 4xx/5xx responses | 7 | application logs |

(The Network troubleshooting topic expands this into a full playbook.)

## NAT and private addresses

Private ranges (10/8, 172.16/12, 192.168/16) are translated to public IPs by NAT, which is why inbound connections to home or private cloud hosts need port forwarding, load balancers or tunnels.

How NAT works: the router rewrites each outgoing packet's private source address and port to its own public address and a chosen port, and remembers the mapping. Replies to that port are translated back. Unsolicited inbound packets have no mapping, so they're dropped, which is why peer-to-peer apps (video calls) need tricks like STUN/TURN to connect two NAT'd devices.

## Going deeper

- **ICMP** carries control messages (`ping` uses echo request/reply; "destination unreachable", "time exceeded").
- **MTU** (maximum transmission unit, typically 1 500 bytes on Ethernet) limits packet size; larger data is split into many packets, and mismatched MTUs along a path cause mysterious hangs for large transfers.
- **DHCP** gives devices their IP address, gateway and DNS server automatically when they join a network.
- **VLANs and overlays** let one physical network carry many isolated logical networks; cloud VPCs are overlays on the provider's physical network.
- **IPv6** removes the need for NAT and uses neighbour discovery instead of ARP.

## In depth: following a packet

### Encapsulation on the wire

An HTTPS request is application data, wrapped in TLS records, a TCP segment (ports, sequence numbers), an IP packet (source and destination addresses, TTL) and an Ethernet frame (MAC addresses), then sent as signals. Each hop strips and rebuilds only what it needs: switches look at frames, routers at IP packets, load balancers at TCP or HTTP.

### Addressing

- **IPv4 CIDR**: `10.0.0.0/16` has 65 536 addresses; `/24` has 256. A subnet mask decides which destinations are local (ARP for their MAC) and which go to the default gateway.
- **Private ranges**: `10/8`, `172.16/12`, `192.168/16`, reached from the internet only through NAT.
- **IPv6**: 128-bit addresses, no NAT needed, neighbour discovery replaces ARP, and `/64` subnets per link.

### Routing

Each router forwards by **longest-prefix match** in its routing table. Inside an organisation, OSPF or IS-IS compute shortest paths; between organisations (autonomous systems), **BGP** exchanges reachable prefixes and policies. BGP misconfigurations or hijacks can make large parts of the internet unreachable.

### NAT and its consequences

NAT rewrites source IP and port, tracking connections in a table. Inbound connections need port forwarding, and idle mappings expire (often after a few minutes), which is why long-lived connections need keepalives and why peer-to-peer apps use STUN/TURN for NAT traversal.

### MTU and fragmentation

Ethernet's MTU is 1 500 bytes. Path MTU discovery relies on ICMP "fragmentation needed" messages; firewalls that drop ICMP create black holes where small requests work and large ones hang. VPNs and tunnels reduce the effective MTU.

### Cloud networking vocabulary

VPCs and subnets, route tables, security groups (stateful firewalls per instance) vs network ACLs (stateless per subnet), NAT gateways for outbound traffic from private subnets, and private endpoints that keep traffic off the public internet.

## Common mistakes

- Putting TLS at layer 4 or HTTP at layer 4 in answers.
- Confusing MAC addresses (local, hardware) with IP addresses (routable, logical).
- Reading "connection refused" and "timed out" as the same problem.
- Assuming a private IP is reachable from the internet.

## Interview tips

- Know which layer each common protocol sits at, and what an "L4 vs L7" load balancer can see.
- Walk through encapsulation for one HTTP request.
- When debugging, say you'll go layer by layer from the bottom.

## Recap

- Know the layers and where TCP/UDP, IP, HTTP and TLS live.
- Encapsulation adds a header per layer.
- Ports identify processes, IPs identify hosts, MACs identify local network cards.
- Debug layer by layer.
