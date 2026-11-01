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

## Caching headers

- `Cache-Control: max-age=N` — fresh for N seconds; `public`/`private` (shared caches vs. browser only).
- `no-cache` — store but revalidate before use; `no-store` — never store.
- **Validators**: `ETag` + `If-None-Match`, or `Last-Modified` + `If-Modified-Since` → `304 Not Modified` saves bandwidth.

## Cookies

`Set-Cookie: session=…; HttpOnly; Secure; SameSite=Lax; Path=/` — HttpOnly blocks JavaScript access (XSS), Secure requires HTTPS, SameSite limits cross-site sending (CSRF).

## HTTP versions

| Version | Key traits |
|---|---|
| HTTP/1.1 | text, keep-alive, one request at a time per connection → browsers open ~6 connections |
| HTTP/2 | binary framing, multiplexed streams on one TCP connection, header compression (HPACK) |
| HTTP/3 | HTTP over QUIC (UDP): no TCP head-of-line blocking, faster handshakes, connection migration |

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

## What happens when you open a URL

DNS lookup → TCP (or QUIC) connection → TLS handshake → HTTP request → server (load balancer → app → DB/cache) → response → browser parses HTML, fetches CSS/JS/images (often from a CDN), renders.

## Recap

- Methods, status codes, headers; caching via Cache-Control and validators.
- HTTP/2 multiplexes; HTTP/3 uses QUIC.
- TLS: ECDHE key exchange + certificates + symmetric encryption.
