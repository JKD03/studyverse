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

## Status codes that matter

`200` OK, `201` Created, `204` No Content, `400` bad input, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `422` validation failed, `429` rate limited, `500` server error, `503` unavailable (retry later).

Return a consistent error body: `{ "error": { "code": "invalid_url", "message": "…" } }`.

## Pagination

- **Offset** (`?page=5`) is simple but slow for deep pages and unstable when rows are inserted.
- **Cursor** (`?cursor=<opaque>`) encodes the last seen sort key; the query becomes `WHERE (created_at, id) < (…) ORDER BY created_at DESC LIMIT 20`, which uses an index and stays stable.

## Idempotency

Networks fail after the server commits. Clients retry. For non-idempotent operations (payments, orders), accept an `Idempotency-Key` header, store `key → result` for a window, and return the stored result on repeat.

## Versioning and evolution

- Version in the path (`/v1`) or header.
- Additive changes (new optional fields) are backward compatible; renames and removals aren't.
- Never reuse a field name with a new meaning.

## REST vs. alternatives

| Need | Choose |
|---|---|
| Public, cache-friendly CRUD | REST/JSON |
| Internal service-to-service, strict schemas, streaming | gRPC (Protocol Buffers over HTTP/2) |
| Clients choose fields; many entity types | GraphQL |
| Server push, real-time bidirectional | WebSockets / Server-Sent Events |
| Fire-and-forget between services | Message queue |

## Security basics

Authenticate every request (session cookie or bearer token), authorise per resource ("does this user own this URL?"), validate all input, rate-limit, and never trust client-supplied IDs for authorization.

## Common mistakes

- Verbs in URLs (`/getUser`) and inconsistent naming.
- Leaking internal IDs or stack traces in errors.
- Unbounded list endpoints without pagination.

## Recap

- Resources + methods + clear status codes.
- Cursor pagination, idempotency keys, additive versioning.
- Pick REST, gRPC, GraphQL or streaming from the use case.
