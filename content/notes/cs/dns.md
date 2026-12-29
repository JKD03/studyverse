## How does a browser find a site that moved?

You remember a name, but servers connect using addresses that can change. Updating every visitor’s bookmarks after a move would be impractical.

Look up the address from the name. Saving the answer speeds up later visits, while its expiry controls how long an old address might linger.

## The basics

Computers on the internet find each other by **IP address** (`142.250.183.14`), but people remember **names** (`google.com`). The **Domain Name System (DNS)** is the internet's phone book: it turns names into addresses (and other information).

Every time you open a website, your device asks DNS "what's the address for this name?" before anything else can happen. That makes DNS one of the most critical pieces of infrastructure: when a company's DNS breaks, its whole site disappears, even though every server is fine.

Names are **hierarchical**, read right to left:

```text
api.shop.example.com.
                    └─ root (the trailing dot, usually omitted)
                 └──── com          top-level domain (TLD)
         └──────────── example      the domain someone registered
    └───────────────── shop         a subdomain they created
└───────────────────── api          another level of subdomain
```

No single server holds every name. Each level only knows who is responsible for the level below it, so the system scales to hundreds of millions of domains, and each owner manages their own names.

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

The roles:

| Component | Job |
|---|---|
| Stub resolver | the small client in your OS; asks one recursive resolver and caches answers |
| Recursive resolver | does the legwork: walks the hierarchy on your behalf and caches results for all its users |
| Root servers | 13 named server clusters (hundreds of machines via anycast) that know where each TLD's servers are |
| TLD servers | know the authoritative servers for every domain under `.com`, `.org`, `.in`… |
| Authoritative servers | hold the actual records for a domain (Route 53, Cloudflare DNS, your own) |

**Recursive vs iterative queries**: your stub asks the recursive resolver one *recursive* question ("give me the final answer"); the recursive resolver asks root, TLD and authoritative servers *iterative* questions ("who should I ask next?").

**Caching at every layer** is what makes DNS fast: the browser caches, the OS caches, the recursive resolver caches. A popular name like `google.com` is almost always answered from the resolver's cache in a few milliseconds; a cold lookup through every level might take 50–200 ms.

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
| PTR | reverse lookup: IP → name (used by mail servers and logs) |

An example zone:

```text
example.com.        3600  IN  A      203.0.113.10
www.example.com.    3600  IN  CNAME  example.com.
api.example.com.     300  IN  A      203.0.113.20
api.example.com.     300  IN  A      203.0.113.21     ← two A records: clients pick one
example.com.        3600  IN  MX     10 mail.example.com.
example.com.        3600  IN  TXT    "v=spf1 include:_spf.mailprovider.com -all"
blog.example.com.   3600  IN  CNAME  example-blog.hostingplatform.net.
```

Each record has a name, a TTL in seconds, a class (almost always `IN`, internet), a type and a value.

**CNAME at the apex**: the root of a domain (`example.com`) must have SOA and NS records, so it can't be a CNAME. Providers offer "ALIAS"/"ANAME"/CNAME-flattening records that behave like a CNAME but return A records, which is how you point a bare domain at a load balancer or CDN hostname.

**Email records**: MX says where mail for the domain goes; TXT records hold SPF (which servers may send as this domain), DKIM (public keys for signing mail) and DMARC (what receivers should do with mail that fails those checks). Misconfigured email DNS is the usual reason messages land in spam.

## TTLs and migrations

TTL controls how long resolvers cache an answer. Before changing an IP (migration, failover), **lower the TTL** well in advance (wait out the old TTL), switch, then raise it again. Some clients and JVMs cache longer than the TTL — plan for stragglers.

```text
day 0: TTL 86 400 (1 day) → change to 60
day 1: old 1-day caches have expired; everyone now caches for only 60 s
day 1: switch the A record to the new server; within ~60 s most clients follow
day 2: raise the TTL again once you're confident
keep the old server running (or redirecting) a while longer for stragglers
```

Trade-off: short TTLs give fast changes and failover but more DNS queries (cost, latency on cache misses); long TTLs give fewer lookups and resilience if your DNS provider has a blip, but slow changes.

**Negative caching**: "this name doesn't exist" (NXDOMAIN) is cached too, for the time set in the SOA record. Creating a record right after someone looked it up can appear not to work for a while.

## DNS in system design

- **Load distribution**: multiple A records (round robin), weighted records.
- **Geo/latency-based routing**: return the nearest region's address.
- **Failover**: health-checked records swap to a standby region.
- **CDNs** use DNS to steer users to nearby edge servers.

Limitations: caching delays changes; clients choose among records unpredictably; DNS isn't a substitute for real load balancing.

Inside infrastructure, DNS is also the main **service discovery** mechanism: Kubernetes gives every service a name like `orders.default.svc.cluster.local`, and cloud providers offer private DNS zones visible only inside a VPC.

## Transport and security

DNS mostly uses UDP port 53, falling back to TCP for large responses and zone transfers. DNSSEC signs records to prevent spoofing; DNS-over-HTTPS/TLS encrypts queries for privacy.

Threats worth naming:

- **Cache poisoning / spoofing**: an attacker races to inject a forged answer into a resolver's cache. Random query ids and source ports make it hard; DNSSEC makes forged answers detectable.
- **Domain hijacking**: someone gains access to your registrar account and changes your NS records. Use registrar locks and multi-factor authentication.
- **Dangling CNAMEs / subdomain takeover**: a CNAME still points at a deleted cloud resource (`myapp.herokuapp.com`), and an attacker claims that name. Remove DNS records when you delete resources.
- **DDoS on DNS providers** takes down everything that depends on them; some large sites use two DNS providers.
- **Privacy**: plain DNS is visible to anyone on the network path; DoH/DoT encrypt it.

## Debugging

`dig api.example.com +trace` shows the full resolution path; `dig @8.8.8.8 name` queries a specific resolver; check the TTL in answers to understand caching.

```text
$ dig api.example.com +short
203.0.113.20
203.0.113.21

$ dig api.example.com
;; ANSWER SECTION:
api.example.com.   287   IN   A   203.0.113.20     ← 287 s left in this resolver's cache
```

Other tools: `nslookup` (everywhere, including Windows), `host`, and online "DNS propagation" checkers that query resolvers worldwide. Typical problems: a typo in a record, the record created in the wrong zone or provider (NS records point elsewhere), stale caches during a migration, or `/etc/hosts` overriding DNS on one machine.

## Going deeper

- **Anycast**: root servers, big resolvers (1.1.1.1, 8.8.8.8) and CDNs announce the same IP from many locations; routing delivers your query to the nearest one.
- **EDNS Client Subnet** lets a resolver pass part of the client's IP to authoritative servers so geo-routing can pick a nearby region even when the resolver is far away.
- **Split-horizon DNS** returns different answers inside and outside a network (internal IPs to employees, public IPs to everyone else).
- **Zone transfers** (AXFR/IXFR) replicate a zone from primary to secondary authoritative servers; leave them restricted.

## In depth: resolution, caching and operations

### The resolution chain

Stub resolver (your OS) → recursive resolver (ISP, 8.8.8.8, 1.1.1.1, or your VPC resolver) → root servers → TLD servers (`.com`) → authoritative servers for the domain. Every answer is cached for its TTL at each level, so most lookups are answered from cache in a millisecond. `dig +trace example.com` walks the chain yourself.

### Records you'll configure

A/AAAA (addresses), CNAME (alias; not allowed at the zone apex, so providers offer ALIAS/ANAME), MX (mail), TXT (SPF, DKIM, DMARC, domain verification), NS (delegation), SOA (zone metadata and negative-caching TTL), SRV (service host and port), CAA (which CAs may issue certificates), and PTR (reverse DNS, important for mail servers).

### TTL strategy

Long TTLs (hours) reduce load and latency but make changes slow to propagate. Before a migration, lower the TTL to 60–300 seconds a day ahead (wait for the old TTL to expire), switch, verify, then raise it again. Negative answers (NXDOMAIN) are cached too, using the SOA's minimum TTL.

### DNS as a traffic tool

Weighted records for gradual migrations, latency- or geo-based routing to the nearest region, and health-checked failover records. Because clients and resolvers cache answers (and some ignore TTLs), DNS failover takes minutes; use anycast or load balancers for faster failover.

### Security

DNSSEC signs records so resolvers can verify them (protecting against cache poisoning); DNS over HTTPS/TLS encrypts queries from clients to resolvers. Protect your registrar account with MFA and registry locks: domain hijacking through registrar compromise is a common real attack.

### Debugging checklist

`dig @8.8.8.8 example.com A` vs `dig @your-authoritative-server …` to separate caching from configuration; check NS delegation at the registrar matches your DNS provider; check for a stale local cache or `/etc/hosts` override; inside Kubernetes, check `ndots` and search domains, which multiply lookups.

## Common mistakes

- Changing a record without lowering the TTL first, then waiting a day for the change to take effect.
- Pointing an apex domain at a CNAME.
- Forgetting that DNS failover is slow because of caching.
- Deleting a cloud resource but leaving its DNS record pointing at it.

## Interview tips

- Walk through the resolution path, naming who caches what.
- Mention TTL trade-offs whenever DNS is used for routing or failover.
- Say DNS is coarse-grained load balancing; real balancing happens in load balancers behind the name.

## Recap

- Stub → recursive → root → TLD → authoritative, cached at every step.
- Know A/AAAA/CNAME/MX/TXT/NS.
- Lower TTLs before migrations; DNS routing is coarse and cached.
- Protect DNS: registrar locks, DNSSEC where appropriate, no dangling records.
