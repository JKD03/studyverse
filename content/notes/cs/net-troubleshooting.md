## A layered method

1. **Define the symptom precisely**: which client, which endpoint, since when, all users or some, error message or hang?
2. **Name resolution**: does the name resolve to the expected address?
3. **Reachability**: can packets reach the host?
4. **Port/transport**: is something listening and accepting?
5. **TLS**: does the handshake succeed with a valid certificate?
6. **Application**: correct status codes, latency, logs?

Change one thing at a time and write down what you tested.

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

## Reading common errors

- **Could not resolve host** → DNS (typo, missing record, resolver issue, split-horizon DNS).
- **Connection refused** → host reachable, nothing listening on that port, or a firewall actively rejecting (RST).
- **Connection timed out** → packets dropped: firewall/security group, wrong route, host down.
- **TLS handshake failure / certificate error** → expired or mismatched certificate, missing intermediate, unsupported protocol/cipher, wrong SNI.
- **502 Bad Gateway** → a proxy couldn't get a valid response from upstream (upstream down/crashed).
- **504 Gateway Timeout** → upstream too slow for the proxy's timeout.
- **Intermittent failures** → one bad instance behind a load balancer, DNS returning a stale IP, connection pool exhaustion, MTU issues.

## curl timing breakdown

```bash
curl -o /dev/null -s -w 'dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://api.example.com/health
```

Large `ttfb − tls` means the server is slow; large `connect` means network latency or SYN drops.

## Recap

- Work bottom-up: DNS → reachability → port → TLS → app.
- Refused ≠ timed out; 502 ≠ 504.
- `curl -v` and timing variables answer most questions quickly.
