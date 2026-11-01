## What DNS does

Translates names (`api.example.com`) into records — most often IP addresses. It is a globally distributed, hierarchical, heavily cached database.

## Resolution path

```text
app → OS stub resolver (local cache, /etc/hosts)
    → recursive resolver (ISP, 1.1.1.1, 8.8.8.8, corporate)
        → root server: "ask .com's servers"
        → .com TLD server: "ask example.com's authoritative servers"
        → authoritative server: "api.example.com A 203.0.113.10, TTL 300"
    ← answer cached at each level for its TTL
```

Most lookups are answered from a cache somewhere along the path.

## Record types

| Type | Meaning |
|---|---|
| A / AAAA | IPv4 / IPv6 address |
| CNAME | alias to another name (can't coexist with other records at the same name) |
| MX | mail servers |
| TXT | arbitrary text (domain verification, SPF, DKIM) |
| NS | authoritative name servers for a zone |
| SOA | zone metadata |
| SRV | service location (host + port) |
| CAA | which CAs may issue certificates |

## TTLs and migrations

TTL controls how long resolvers cache an answer. Before changing an IP (migration, failover), **lower the TTL** well in advance (wait out the old TTL), switch, then raise it again. Some clients and JVMs cache longer than the TTL — plan for stragglers.

## DNS in system design

- **Load distribution**: multiple A records (round robin), weighted records.
- **Geo/latency-based routing**: return the nearest region's address.
- **Failover**: health-checked records swap to a standby region.
- **CDNs** use DNS to steer users to nearby edge servers.

Limitations: caching delays changes; clients choose among records unpredictably; DNS isn't a substitute for real load balancing.

## Transport and security

DNS mostly uses UDP port 53, falling back to TCP for large responses and zone transfers. DNSSEC signs records to prevent spoofing; DNS-over-HTTPS/TLS encrypts queries for privacy.

## Debugging

`dig api.example.com +trace` shows the full resolution path; `dig @8.8.8.8 name` queries a specific resolver; check the TTL in answers to understand caching.

## Recap

- Stub → recursive → root → TLD → authoritative, cached at every step.
- Know A/AAAA/CNAME/MX/TXT/NS.
- Lower TTLs before migrations; DNS routing is coarse and cached.
