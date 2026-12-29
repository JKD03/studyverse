## Who else could read a sign-in request?

A browser can send a perfectly valid request across a network you do not control. An observer on the path could read or change unprotected data.

HTTP defines the request and response. TLS authenticates the server and protects those messages in transit, giving us HTTPS.

## The basics

**HTTP** (HyperText Transfer Protocol) is the language web browsers, mobile apps and servers use to talk to each other. It's a simple **request–response** protocol: a client sends a request ("give me this page", "create this order"), and the server sends back exactly one response.

HTTP is **stateless**: each request stands alone, and the server doesn't automatically remember previous requests from the same client. Features like logins work by sending something with every request (a cookie or a token) that lets the server recognise the user.

**HTTPS** is HTTP sent through an encrypted, authenticated tunnel (**TLS**). It guarantees three things: nobody on the network can read the traffic, nobody can tamper with it undetected, and you're really talking to the site named in the address bar. Today almost all web traffic is HTTPS.

```text
plain HTTP:  your request → Wi-Fi → ISP → … → server     anyone on the path can read and alter it
HTTPS:       your request → [encrypted tunnel …………………] → server     only the endpoints can read it
```

## HTTP basics

A request has a **method**, **path**, **headers** and optional **body**; a response has a **status code**, headers and body.

```http
GET /v1/users/42 HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJ...
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: private, max-age=60
ETag: "a1b2c3"

{"id": 42, "name": "Ana"}
```

Status classes: 1xx informational, 2xx success, 3xx redirection, 4xx client error, 5xx server error.

### Methods

| Method | Meaning | Safe | Idempotent | Has a body |
|---|---|---|---|---|
| GET | read a resource | yes | yes | no |
| HEAD | like GET, headers only | yes | yes | no |
| POST | create, or perform an action | no | no | yes |
| PUT | replace a resource at a known URL | no | yes | yes |
| PATCH | partially update | no | not necessarily | yes |
| DELETE | remove | no | yes | rarely |
| OPTIONS | ask what's allowed (used by CORS preflight) | yes | yes | no |

**Safe** methods don't change server state; **idempotent** methods give the same result whether sent once or several times, which is what makes automatic retries safe (see the HLD API design topic).

### Headers you'll meet constantly

| Header | Purpose |
|---|---|
| `Host` | which site on this server (many sites share one IP) |
| `Content-Type` / `Accept` | format of the body sent / formats the client wants |
| `Authorization` | credentials (`Bearer <token>`) |
| `Cookie` / `Set-Cookie` | state the browser stores and sends back |
| `Cache-Control`, `ETag` | caching rules and validators |
| `Location` | where a redirect or newly created resource is |
| `Content-Length` / `Transfer-Encoding: chunked` | how the body's end is determined |
| `User-Agent` | what client is making the request |
| `Origin` | which site a browser request comes from (CORS) |

### Status codes worth memorising

`200 OK`, `201 Created`, `204 No Content`, `301 Moved Permanently`, `302 Found` / `307 Temporary Redirect`, `304 Not Modified`, `400 Bad Request`, `401 Unauthorized` (not authenticated), `403 Forbidden` (authenticated but not allowed), `404 Not Found`, `409 Conflict`, `429 Too Many Requests`, `500 Internal Server Error`, `502 Bad Gateway` (a proxy got a bad response from upstream), `503 Service Unavailable`, `504 Gateway Timeout` (a proxy's upstream didn't answer in time).

## Caching headers

- `Cache-Control: max-age=N` — fresh for N seconds; `public`/`private` (shared caches vs. browser only).
- `no-cache` — store but revalidate before use; `no-store` — never store.
- **Validators**: `ETag` + `If-None-Match`, or `Last-Modified` + `If-Modified-Since` → `304 Not Modified` saves bandwidth.

```text
first request:   GET /logo.png                       → 200, ETag: "v7", Cache-Control: max-age=3600
within an hour:  served from the browser cache, no request at all
after an hour:   GET /logo.png, If-None-Match: "v7"  → 304 Not Modified (no body: tiny response)
```

For static assets with content hashes in their names (`app.3f9a.js`), use `Cache-Control: public, max-age=31536000, immutable`: the file can be cached forever, because a new version gets a new name.

## Cookies

`Set-Cookie: session=…; HttpOnly; Secure; SameSite=Lax; Path=/` — HttpOnly blocks JavaScript access (XSS), Secure requires HTTPS, SameSite limits cross-site sending (CSRF).

| Attribute | Effect |
|---|---|
| `Expires` / `Max-Age` | persistent cookie; without them it's a session cookie (deleted when the browser closes) |
| `Domain` / `Path` | which hosts and paths receive it |
| `Secure` | only sent over HTTPS |
| `HttpOnly` | invisible to JavaScript (protects session cookies from XSS theft) |
| `SameSite=Strict / Lax / None` | whether it's sent on cross-site requests (CSRF protection); `None` requires `Secure` |

## CORS in one paragraph

Browsers block web pages from reading responses from a *different origin* (scheme + host + port) unless the server allows it. The server opts in with `Access-Control-Allow-Origin` (and related headers); for non-simple requests (custom headers, JSON POSTs, PUT/DELETE) the browser first sends an `OPTIONS` **preflight** request to ask permission. CORS protects users' browsers; it's not a server-side security control, and tools like `curl` ignore it entirely.

## HTTP versions

| Version | Key traits |
|---|---|
| HTTP/1.1 | text, keep-alive, one request at a time per connection → browsers open ~6 connections |
| HTTP/2 | binary framing, multiplexed streams on one TCP connection, header compression (HPACK) |
| HTTP/3 | HTTP over QUIC (UDP): no TCP head-of-line blocking, faster handshakes, connection migration |

Why HTTP/2 helped: a page needing 80 files over HTTP/1.1 queued them across ~6 connections; HTTP/2 sends all 80 concurrently over one connection as interleaved streams. Why HTTP/3 was still needed: HTTP/2's streams share one TCP connection, so a single lost packet stalls *all* streams (TCP head-of-line blocking); QUIC's streams are independent.

## TLS: what HTTPS adds

TLS provides **confidentiality** (encryption), **integrity** (tamper detection) and **authentication** of the server (and optionally the client).

TLS 1.3 handshake (simplified, 1 RTT):

```text
ClientHello (supported ciphers, key share) →
← ServerHello (chosen cipher, key share), Certificate, CertificateVerify, Finished
Finished → … encrypted application data
```

- Asymmetric cryptography (ECDHE) agrees on keys with **forward secrecy**; symmetric ciphers (AES-GCM, ChaCha20) encrypt the data.
- The **certificate** binds the domain to a public key, signed by a CA the client trusts; the client checks the chain, expiry and hostname (SNI tells the server which certificate to present).

### Why two kinds of cryptography

| | Asymmetric (public-key) | Symmetric |
|---|---|---|
| Keys | a public key anyone can know + a private key kept secret | one shared secret key |
| Speed | slow | very fast |
| Used in TLS for | proving identity (signatures) and agreeing on a shared secret | encrypting all the actual data |

The handshake uses asymmetric crypto to agree on fresh symmetric keys; everything after uses those fast symmetric keys.

**Forward secrecy**: the session keys come from temporary (ephemeral) Diffie–Hellman key shares that are thrown away afterwards. Even if the server's private key leaks years later, recorded past traffic can't be decrypted.

### Certificates and trust

```text
example.com certificate   (public key of example.com, signed by an intermediate CA)
   ↑ signed by
Intermediate CA           (signed by a root CA)
   ↑ signed by
Root CA                   (pre-installed and trusted by your OS/browser)
```

The client verifies each signature up the chain to a root it already trusts, checks the certificate hasn't expired or been revoked, and checks that the name matches the host it connected to. Let's Encrypt made free, automated certificates (90-day lifetimes, renewed by a bot) the norm.

**mTLS** (mutual TLS): the client also presents a certificate. Used between internal services and for high-security APIs.

## What happens when you open a URL

DNS lookup → TCP (or QUIC) connection → TLS handshake → HTTP request → server (load balancer → app → DB/cache) → response → browser parses HTML, fetches CSS/JS/images (often from a CDN), renders.

In more detail:

1. **Parse the URL**: scheme (`https`), host, port (default 443), path, query.
2. **Check caches**: HSTS list (force HTTPS), browser cache for the page, DNS cache.
3. **DNS**: resolve the host to an IP (see the DNS topic).
4. **Connect**: TCP three-way handshake (or QUIC), then the TLS handshake with certificate checks.
5. **Send the request**: `GET /path` with headers and cookies.
6. **Server side**: CDN or load balancer → web server → application code → caches and databases → response.
7. **Receive**: status, headers, body (possibly compressed with gzip or brotli).
8. **Render**: parse HTML into the DOM, fetch CSS/JS/images (more requests, often reusing the connection), build the render tree, lay out and paint; JavaScript may fetch more data.

## Going deeper

- **HSTS** tells browsers to always use HTTPS for a site, preventing downgrade attacks on the first plain-HTTP request.
- **Compression**: `Accept-Encoding: br, gzip` lets servers compress text responses, often by 70–90%.
- **Keep-alive and connection reuse** avoid repeating the TCP and TLS handshakes for every request.
- **TLS termination** usually happens at the load balancer or CDN; traffic inside the private network may be re-encrypted (mTLS) in zero-trust setups.
- **Session resumption / 0-RTT** reuse previous TLS secrets to skip handshake round trips, with replay caveats for 0-RTT data.

## In depth: HTTP versions and TLS

### HTTP/1.1, 2 and 3

- **HTTP/1.1**: text, one request at a time per connection (pipelining is unused), so browsers open about six connections per host. Keep-alive reuses connections.
- **HTTP/2**: binary frames, many concurrent streams over one TCP connection, HPACK header compression and stream priorities. A lost TCP packet still stalls every stream (TCP head-of-line blocking).
- **HTTP/3**: HTTP/2's model over QUIC (UDP), so streams are independent, handshakes are faster and connections survive network changes.

### TLS 1.3 handshake

The client sends supported ciphers and a key share; the server replies with its key share, certificate and a signature proving it holds the private key, all encrypted after the first message. One round trip, with forward secrecy from ephemeral (EC)DHE keys. Session resumption allows 0-RTT data, which can be **replayed**, so only use it for idempotent requests.

### Certificates

The server presents a leaf certificate plus intermediates; the client builds a chain to a trusted root and checks the hostname against the SAN list, validity dates and revocation (OCSP stapling). Automate issuance and renewal (ACME/Let's Encrypt) so certificates never expire unnoticed. HSTS (with preload) forces HTTPS and stops downgrade attacks.

### Caching semantics

`Cache-Control: max-age=…, public|private, no-store, must-revalidate, stale-while-revalidate`; validators `ETag`/`If-None-Match` and `Last-Modified`/`If-Modified-Since` give `304 Not Modified` responses; `Vary` tells caches which request headers change the response. Content-hashed asset URLs can be cached for a year as `immutable`.

### Cookies and cross-origin rules

Cookies should be `Secure; HttpOnly; SameSite=Lax` (or `Strict`) by default. The same-origin policy blocks scripts from reading cross-origin responses; **CORS** headers let a server opt in, with a preflight `OPTIONS` request for non-simple methods or headers. Credentials with CORS require an explicit origin, never `*`.

### Status codes worth knowing precisely

200, 201, 204, 301/308 (permanent), 302/307 (temporary; 307/308 keep the method), 304, 400, 401 (not authenticated), 403 (not allowed), 404, 409, 412, 422, 429, 500, 502 (bad upstream response), 503 (overloaded or down), 504 (upstream timeout).

## Common mistakes

- Confusing 401 (who are you?) with 403 (I know who you are; you can't).
- Caching personalised responses with `public`.
- Thinking CORS protects a server from non-browser clients.
- Using HTTP for anything with credentials or personal data.

## Interview tips

- For "what happens when you type a URL", go layer by layer and stop to explain whichever part the interviewer probes.
- Explain the TLS handshake as "agree on keys, prove identity, then encrypt symmetrically".
- Know the differences between HTTP/1.1, 2 and 3 in one line each.

## Recap

- Methods, status codes, headers; caching via Cache-Control and validators.
- Cookies with HttpOnly, Secure and SameSite; CORS is a browser rule.
- HTTP/2 multiplexes; HTTP/3 uses QUIC.
- TLS: ECDHE key exchange + certificates + symmetric encryption, with forward secrecy.
