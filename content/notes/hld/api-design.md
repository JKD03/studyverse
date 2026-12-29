## What happens when a buyer taps Pay twice?

The first request times out just after the order is saved. A second request looks like a new order unless the server can recognize the retry.

Give the operation a stable key and define what a repeat request returns. This is one example of a contract customers can rely on even when the network fails.

## The basics

An **API** (application programming interface) is the contract between two pieces of software: what you can ask for, how to ask, and what you'll get back. In system design, it usually means the network interface your service exposes to clients (web and mobile apps, other services, third-party developers).

A good API is the part of a system that's hardest to change later, because other people's code depends on it. Internal implementation can be rewritten freely; a public endpoint, once used, must keep working.

Most web APIs run over **HTTP**. A request has:

```http
POST /v1/orders HTTP/1.1                  ← method and path
Host: api.example.com
Authorization: Bearer eyJhbGciOi…         ← headers: auth, content type, caching, idempotency
Content-Type: application/json
Idempotency-Key: 6f1c…

{ "items": [{ "sku": "A12", "qty": 2 }] }  ← body
```

and a response has a **status code**, headers, and usually a JSON body:

```http
HTTP/1.1 201 Created
Location: /v1/orders/ord_9xK2

{ "id": "ord_9xK2", "status": "pending", "total": 4200 }
```

In an interview, sketching 3–6 endpoints right after requirements makes the rest of the design concrete: every endpoint becomes a request flow you can walk through the architecture.

## REST, resource-first

Model **nouns** and use HTTP methods for verbs.

```http
POST   /v1/urls                 → create a short URL
GET    /v1/urls/{code}          → read metadata
DELETE /v1/urls/{code}          → delete
GET    /{code}                  → 302 redirect
GET    /v1/users/{id}/urls?cursor=…&limit=20
```

| Method | Safe | Idempotent | Typical use |
|---|---|---|---|
| GET | yes | yes | read |
| PUT | no | yes | replace/upsert at a known id |
| PATCH | no | not necessarily | partial update |
| DELETE | no | yes | remove |
| POST | no | no | create, actions |

**Safe** means the request doesn't change anything (so caches and crawlers may repeat it freely). **Idempotent** means sending it once or ten times leaves the server in the same state, which is what makes retries safe.

Naming conventions that keep an API predictable:

- Plural nouns for collections: `/users`, `/users/{id}`, `/users/{id}/orders`.
- Nest at most one or two levels; beyond that, use query parameters or top-level resources.
- Filters, sorting and search go in the query string: `/orders?status=paid&sort=-created_at`.
- Actions that don't fit CRUD become sub-resources or POSTs to a verb-like noun: `POST /orders/{id}/cancellation` (or, pragmatically, `POST /orders/{id}:cancel`).
- Use consistent casing (`snake_case` or `camelCase`) and consistent timestamp format (ISO 8601 in UTC).

## Status codes that matter

`200` OK, `201` Created, `204` No Content, `400` bad input, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `422` validation failed, `429` rate limited, `500` server error, `503` unavailable (retry later).

Return a consistent error body: `{ "error": { "code": "invalid_url", "message": "…" } }`.

| Range | Meaning | Client should… |
|---|---|---|
| 2xx | success | use the result |
| 3xx | go elsewhere (`301` permanent, `302`/`307` temporary, `304` not modified) | follow or use its cache |
| 4xx | the client's request is wrong | fix the request; retrying unchanged won't help (except `429`, after waiting) |
| 5xx | the server failed | retry with backoff if the operation is idempotent |

The 4xx/5xx split matters for retries and alerting: a spike in 5xx is your problem; a spike in 4xx might be a broken client release.

## Pagination

- **Offset** (`?page=5`) is simple but slow for deep pages and unstable when rows are inserted.
- **Cursor** (`?cursor=<opaque>`) encodes the last seen sort key; the query becomes `WHERE (created_at, id) < (…) ORDER BY created_at DESC LIMIT 20`, which uses an index and stays stable.

```json
{
  "data": [ … 20 items … ],
  "next_cursor": "eyJjIjoiMjAyNi0xMS0wOFQxMDowMDowMFoiLCJpIjo5ODd9",
  "has_more": true
}
```

Why offset gets slow: `OFFSET 100000 LIMIT 20` makes the database walk and discard 100 000 rows. Why it's unstable: if a new item is inserted while a user pages, every later page shifts by one and they see a duplicate. Make the cursor **opaque** (base64 of the sort key) so you can change its contents later.

## Idempotency

Networks fail after the server commits. Clients retry. For non-idempotent operations (payments, orders), accept an `Idempotency-Key` header, store `key → result` for a window, and return the stored result on repeat.

```text
1. Client generates a unique key per logical operation and sends it.
2. Server: INSERT key with status "in progress" (unique constraint).
   - Conflict and finished → return the stored response.
   - Conflict and in progress → 409, retry later.
3. Do the work; store the response under the key (e.g. for 24 h).
```

The key must be scoped to the caller (so two users can't collide) and stored in the same transaction as the side effect where possible, so "done" and "recorded" can't disagree.

## Versioning and evolution

- Version in the path (`/v1`) or header.
- Additive changes (new optional fields) are backward compatible; renames and removals aren't.
- Never reuse a field name with a new meaning.

Rules that keep clients working:

- **Be liberal in what you accept, strict in what you send**: ignore unknown request fields; never remove response fields that clients read.
- Make new request fields optional with sensible defaults.
- Deprecate in stages: announce, add a `Deprecation`/`Sunset` header, monitor usage, then remove in the next major version.
- Mobile apps stay installed for years, so old versions of your client will keep calling old shapes.

## Request and response design

- **Use ids, not positions or names**, to refer to things; names change.
- **Return the created resource** (or at least its id and `Location` header) from a POST so clients don't need a second call.
- **Money** as integers in the smallest unit (cents) plus a currency code, never floats.
- **Partial responses**: `?fields=id,name` or GraphQL for bandwidth-sensitive clients.
- **Batch endpoints** (`POST /v1/events:batch`) reduce round trips for chatty clients; define what happens if one item fails.
- **Long-running work**: return `202 Accepted` with a job id; the client polls `GET /jobs/{id}` or receives a webhook.

## Caching at the HTTP level

- `Cache-Control: public, max-age=300` lets CDNs and browsers reuse a response for 5 minutes.
- `ETag` + `If-None-Match` lets a client ask "has this changed?" and get a cheap `304 Not Modified`.
- Never cache personalised responses in shared caches (`Cache-Control: private`).

## REST vs. alternatives

| Need | Choose |
|---|---|
| Public, cache-friendly CRUD | REST/JSON |
| Internal service-to-service, strict schemas, streaming | gRPC (Protocol Buffers over HTTP/2) |
| Clients choose fields; many entity types | GraphQL |
| Server push, real-time bidirectional | WebSockets / Server-Sent Events |
| Fire-and-forget between services | Message queue |

A quick feel for each:

- **gRPC** defines methods in a `.proto` schema and generates client code. Binary encoding and HTTP/2 multiplexing make it fast; browsers need a proxy.
- **GraphQL** exposes one endpoint and a typed schema; clients ask for exactly the fields they need, solving over-fetching. Costs: caching is harder, and naive resolvers cause N+1 database queries (use batching/dataloaders) and expensive queries (add depth and cost limits).
- **WebSockets** keep a two-way connection open for chat, games and live collaboration. **Server-Sent Events** are one-way (server → client) over plain HTTP, simpler for notifications and live feeds.
- **Webhooks** are "reverse APIs": your service calls the customer's URL when something happens. Sign payloads, retry with backoff, and expect duplicates.

## Security basics

Authenticate every request (session cookie or bearer token), authorise per resource ("does this user own this URL?"), validate all input, rate-limit, and never trust client-supplied IDs for authorization.

- **Authentication** answers "who are you?" (sessions, OAuth 2.0 / OpenID Connect, API keys for server-to-server).
- **Authorisation** answers "may you do this to *this* object?". Checking only that a user is logged in, not that they own order 123, is the most common API vulnerability (broken object-level authorisation).
- Use HTTPS everywhere; never put secrets or personal data in URLs (they end up in logs).
- Return the same `404` for "doesn't exist" and "not yours" when revealing existence would leak information.

## In depth: APIs that survive real clients

### Resource modelling

Model nouns and use HTTP methods as verbs: `POST /orders`, `GET /orders/{id}`, `PATCH /orders/{id}`. For actions that don't fit (cancel, refund), either model a sub-resource (`POST /orders/{id}/cancellation`) or accept a pragmatic verb endpoint (`POST /orders/{id}:cancel`, Google's style). Consistency matters more than purity.

### Idempotency, properly

GET, PUT and DELETE are idempotent by definition; POST isn't. For anything that charges money or creates side effects:

1. Client generates an `Idempotency-Key` (UUID) per logical operation and reuses it on retries.
2. Server stores `(key, request hash, status, response)` in a table with a unique constraint, inside the same transaction as the side effect.
3. A repeat with the same key returns the stored response; the same key with a *different* body returns 422.
4. Keys expire after 24 hours or so.

### Pagination at scale

Offset pagination (`?page=500`) makes the database scan and discard rows and shows duplicates when items are inserted. **Cursor (keyset) pagination** returns an opaque cursor encoding the last row's sort key, e.g. `(created_at, id)`, and the next query is `WHERE (created_at, id) < (:c, :i) ORDER BY created_at DESC, id DESC LIMIT 20`. It's O(page size) regardless of depth and stable under inserts.

### Versioning and evolution

- **Additive changes are free**: new optional fields, new endpoints. Clients must ignore unknown fields.
- **Breaking changes** (renaming, removing, changing types or semantics) need a new version (`/v2/` or a header) and a deprecation window with usage monitoring and `Sunset` headers.
- Use expand → migrate → contract for renames: add the new field, move clients, remove the old one.

### Errors clients can act on

Return a stable machine-readable `code`, a human `message`, per-field `details` for validation, and a `request_id` for support. Use the status code family correctly: 4xx is the caller's problem, 5xx is yours. 429 and 503 should carry `Retry-After`.

### REST, gRPC or GraphQL?

- **REST/JSON**: public APIs, browsers, caching via HTTP.
- **gRPC**: internal service calls, streaming, strict contracts, low overhead; needs a proxy for browsers.
- **GraphQL**: many client types needing different shapes of the same data; requires query cost limits, persisted queries and DataLoader-style batching to avoid N+1 queries.
- **Webhooks** for server-to-server events: sign payloads (HMAC with a timestamp), retry with backoff, and let receivers dedupe by event id.

## Common mistakes

- Verbs in URLs (`/getUser`) and inconsistent naming.
- Leaking internal IDs or stack traces in errors.
- Unbounded list endpoints without pagination.
- Using `200` with an error body, which breaks clients, caches and monitoring.
- Non-idempotent retries on payment-like endpoints.
- Breaking changes without a version bump.

## Interview tips

- Write the endpoints with method, path, request and response fields; 3–6 is plenty.
- Point out which endpoints are hot (the redirect, the feed read) and which need idempotency (create order).
- Mention pagination on any list and auth on every endpoint, briefly.

## Recap

- Resources + methods + clear status codes.
- Cursor pagination, idempotency keys, additive versioning.
- Pick REST, gRPC, GraphQL or streaming from the use case.
- Authenticate every request and authorise every object.
