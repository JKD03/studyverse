## Why does one website fail when everything else works?

A browser timeout gives few clues. The name might fail to resolve, a port might be unreachable, or the application might be taking too long.

Test one stage at a time. A successful name lookup narrows the next question to connecting, securing the connection and receiving a response.

## The basics

"The site is down", "the API is slow", "it works on my machine but not in production": network problems arrive as vague symptoms. Troubleshooting means turning the vague symptom into a precise question, then answering it with tools, one layer at a time.

The core insight is that a request depends on a **chain** of steps, and it fails at the first broken link:

```text
name → address (DNS) → route to the host (IP) → open port (TCP) → secure channel (TLS) → correct answer (HTTP/app)
```

Each tool tests one link. Check them in order and the first one that fails tells you where to look. Jumping straight to "restart the server" or "it must be the database" wastes time when the real problem is an expired certificate or a wrong DNS record.

A good troubleshooting habit, whatever the problem: write down what you observed, what you changed, and what happened. It keeps you from going in circles, and it becomes the timeline for the incident write-up.

## A layered method

1. **Define the symptom precisely**: which client, which endpoint, since when, all users or some, error message or hang?
2. **Name resolution**: does the name resolve to the expected address?
3. **Reachability**: can packets reach the host?
4. **Port/transport**: is something listening and accepting?
5. **TLS**: does the handshake succeed with a valid certificate?
6. **Application**: correct status codes, latency, logs?

Change one thing at a time and write down what you tested.

Questions that narrow the symptom quickly:

- **Who** is affected? Everyone, one region, one ISP, one customer, only mobile, only one office network?
- **What** fails? Every endpoint or one? Every request or 1 in 20?
- **Since when?** What changed around then: a deploy, a config change, a certificate renewal, a DNS edit, a provider incident?
- **How** does it fail? An error message (which one?), a hang until timeout, or a slow success?

"1 in 20 requests fails" points at one bad instance behind a load balancer. "Only users of one ISP" points at DNS or routing. "Everything since 14:02" points at whatever changed at 14:02.

## Tools

| Question | Tool |
|---|---|
| Does DNS resolve? To what, with what TTL? | `dig name`, `dig +trace name`, `nslookup` |
| Is the host reachable? | `ping` (ICMP may be blocked), `traceroute`/`tracert`, `mtr` |
| Is the port open? | `nc -vz host 443`, `telnet host 443`, `Test-NetConnection -Port` |
| What does the HTTP layer say? | `curl -v https://host/path`, `curl -w '%{time_connect} %{time_starttransfer}'` |
| TLS details | `openssl s_client -connect host:443 -servername host` |
| What's listening locally? | `ss -tlnp` / `netstat -an` |
| What's on the wire? | `tcpdump`, Wireshark |

### A walk through the layers

```bash
# 1. DNS: does the name resolve, and to the address you expect?
dig +short api.example.com

# 2. Reachability: do packets get there? (ICMP may be blocked even when the service is fine)
ping -c 3 api.example.com
mtr -rwc 20 api.example.com          # per-hop loss and latency

# 3. Port: is anything listening and reachable through firewalls?
nc -vz api.example.com 443

# 4. TLS: does the handshake work, and is the certificate right?
openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null | openssl x509 -noout -subject -dates

# 5. HTTP: what does the application actually return?
curl -v https://api.example.com/health
```

On Windows, `Resolve-DnsName`, `Test-NetConnection api.example.com -Port 443`, `tracert` and `curl.exe` cover the same ground.

**Test from where the problem is.** A request that works from your laptop may fail from inside a container, another region, or a customer's network. Run the same checks from the affected place (`kubectl exec` into a pod, an instance in that region) before concluding anything.

## Reading common errors

- **Could not resolve host** → DNS (typo, missing record, resolver issue, split-horizon DNS).
- **Connection refused** → host reachable, nothing listening on that port, or a firewall actively rejecting (RST).
- **Connection timed out** → packets dropped: firewall/security group, wrong route, host down.
- **TLS handshake failure / certificate error** → expired or mismatched certificate, missing intermediate, unsupported protocol/cipher, wrong SNI.
- **502 Bad Gateway** → a proxy couldn't get a valid response from upstream (upstream down/crashed).
- **504 Gateway Timeout** → upstream too slow for the proxy's timeout.
- **Intermittent failures** → one bad instance behind a load balancer, DNS returning a stale IP, connection pool exhaustion, MTU issues.

More you'll meet:

- **Connection reset by peer** → the other side (or a proxy, NAT or firewall in the middle) abruptly closed the connection; often an idle timeout shorter than the client's keep-alive, or a server crash mid-request.
- **SSL certificate problem: unable to get local issuer certificate** → the server isn't sending its intermediate certificate, or the client's CA bundle is outdated.
- **503 Service Unavailable** → no healthy backends, or the server is shedding load (check health checks and capacity).
- **Works by IP, fails by name** → DNS or virtual-host/SNI routing.
- **Small requests work, large ones hang** → MTU / fragmentation problems on the path (often VPNs).
- **Works on the server itself (`curl localhost`), not from outside** → the app listens only on `127.0.0.1`, or a firewall/security group blocks the port.

## curl timing breakdown

```bash
curl -o /dev/null -s -w 'dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://api.example.com/health
```

Large `ttfb − tls` means the server is slow; large `connect` means network latency or SYN drops.

```text
dns=0.004 connect=0.031 tls=0.072 ttfb=1.906 total=1.910
           └ ~27 ms network RTT   └ TLS ok  └ ~1.8 s waiting for the server: the problem is in the app
```

Reading each value (they're cumulative from the start of the request):

| Value | Measures | If large |
|---|---|---|
| `time_namelookup` | DNS resolution | resolver slow or misconfigured |
| `time_connect` − namelookup | TCP handshake (≈ 1 RTT) | distance, packet loss, overloaded host |
| `time_appconnect` − connect | TLS handshake | TLS overhead, slow certificate checks, distance |
| `time_starttransfer` − appconnect | server think time | application, database, downstream calls |
| `time_total` − starttransfer | downloading the body | large responses, slow bandwidth |

## When the network is fine but the app is slow

Once DNS, connection and TLS look healthy and the time is in "server think time", the problem is inside the service: look at application latency metrics, traces (which downstream call is slow?), database query times, connection pool waits, CPU and memory, and recent deploys. That's the territory of the SWE Debugging and Profiling topics.

## Inside containers and clouds

- **Security groups / firewall rules / network policies**: the most common cause of timeouts in the cloud. Check both the outbound rule on the caller and the inbound rule on the target.
- **Kubernetes**: test DNS from a pod (`nslookup my-svc`), check the Service has endpoints (`kubectl get endpoints`), and that the pod is Ready (failing readiness probes remove it from the Service).
- **Private vs public endpoints**: a private DNS zone may resolve a name differently inside the VPC than outside.
- **Proxies**: corporate or service-mesh proxies can intercept TLS, add timeouts, or require specific headers.

## Capturing packets (when all else fails)

```bash
sudo tcpdump -i any -nn host 203.0.113.20 and port 443 -w capture.pcap
```

Open the file in Wireshark: you can see whether SYNs get SYN-ACKs, where resets come from, retransmissions, and the TLS handshake messages. It's the ground truth when two teams each say "the problem is on your side".

## In depth: a layer-by-layer playbook

### Name resolution

```bash
dig +short api.example.com           # what does DNS say?
dig @1.1.1.1 api.example.com         # bypass local caches
getent hosts api.example.com         # what the OS resolver (incl. /etc/hosts) returns
```

### Reachability and path

```bash
ping -c 4 10.0.3.7                   # ICMP may be blocked; failure isn't conclusive
mtr -rw api.example.com              # per-hop loss and latency over time
traceroute -T -p 443 api.example.com # TCP traceroute through firewalls that drop ICMP
```

### Ports and connections

```bash
nc -vz api.example.com 443           # can I open TCP to the port?
ss -tnp state established            # who is connected, from which process
ss -s                                # totals: many TIME_WAIT or CLOSE_WAIT?
```

"Connection refused" means the host answered with RST: nothing listening, or a firewall rejecting. A **timeout** means packets are being dropped: security group, firewall, routing or a down host. Many `CLOSE_WAIT` sockets mean your application isn't closing connections.

### TLS

```bash
openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null
```

Check the chain, expiry and SAN names; missing intermediates break some clients but not browsers that cache them.

### HTTP

```bash
curl -sv -o /dev/null https://api.example.com/health
curl -w 'dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' -o /dev/null -s https://api.example.com/
```

The timing breakdown tells you which layer is slow: slow DNS, slow TCP connect (distance or loss), slow TLS, or a slow server (TTFB).

### Packets

`tcpdump -i any -nn host 10.0.3.7 and port 443 -w cap.pcap` and open it in Wireshark: look for SYNs without SYN-ACKs, retransmissions, zero windows, RSTs and TLS alerts.

### Common culprits

Security groups or NACLs, wrong DNS records or stale caches, expired certificates, MTU black holes on VPNs, keep-alive timeout mismatches behind load balancers (intermittent 502s), connection pool exhaustion, ephemeral port exhaustion, clock skew breaking TLS or token validation, and IPv6 being preferred but broken.

## Common mistakes

- Treating "refused" and "timed out" as the same.
- Concluding a host is down because `ping` fails (ICMP is often blocked).
- Testing from your laptop instead of from where the failure happens.
- Changing several things at once, so you can't tell what fixed it.
- Ignoring "what changed recently?".

## Interview tips

- Describe the layered method before naming tools.
- Explain what each common error tells you about which layer failed.
- Use `curl` timing to separate network time from server time.

## Recap

- Work bottom-up: DNS → reachability → port → TLS → app.
- Refused ≠ timed out; 502 ≠ 504.
- Test from where the problem happens; ask what changed.
- `curl -v` and timing variables answer most questions quickly.
