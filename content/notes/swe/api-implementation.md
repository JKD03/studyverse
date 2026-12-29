## Which failed request should a client retry?

An invalid quantity and a temporarily unavailable database both return a generic error. Retrying the bad input wastes work and hiding a temporary outage loses valid orders.

Validate input at the boundary and give each failure a clear response. Callers can then decide whether to fix the request or wait.

## The basics

Designing an API (deciding its endpoints and shapes) is covered in the HLD track. **Implementing** one is about writing the server code behind those endpoints so that it's correct, secure, maintainable and fast: parsing and validating requests, enforcing permissions, running business logic, talking to the database, and returning consistent responses and errors.

Every request to a well-built API passes through the same stages:

```text
request
  → routing (which handler?)
  → middleware: request id, logging, authentication, rate limiting
  → handler: parse + validate input
  → service: authorisation, business rules, transaction
  → repository: database queries
  ← map the result (or a domain error) to an HTTP response
  ← middleware: log the outcome, metrics
response
```

The rest of this topic is about keeping each stage in its place, so that business rules don't depend on HTTP details, and HTTP details don't leak into business rules.

## Layering

```text
HTTP handler / controller   → parse & validate input, auth, map errors to HTTP
service / use case          → business rules, transactions, orchestration
repository / gateway        → database and external API access
```

Business logic in the service layer can be unit-tested without HTTP or a database, and reused from jobs or CLIs.

A small vertical slice, end to end:

```python
# handler: HTTP concerns only
@app.post("/v1/links", status_code=201)
def create_link(body: CreateLink, user=Depends(current_user)):
    link = link_service.create(owner_id=user.id, long_url=str(body.long_url), alias=body.alias)
    return LinkResponse.from_domain(link)

# service: business rules, no HTTP
class LinkService:
    def __init__(self, repo, codes, clock):
        self.repo, self.codes, self.clock = repo, codes, clock

    def create(self, owner_id, long_url, alias=None):
        if is_blocked_domain(long_url):
            raise ValidationError("destination is not allowed")
        code = alias or self.codes.next()
        try:
            return self.repo.insert(Link(code, long_url, owner_id, self.clock.now()))
        except UniqueViolation:
            raise Conflict(f"alias '{code}' is taken")

# repository: SQL only
class LinkRepository:
    def insert(self, link):
        self.db.execute(
            "INSERT INTO links (code, long_url, owner_id, created_at) VALUES (%s, %s, %s, %s)",
            (link.code, link.long_url, link.owner_id, link.created_at),
        )
        return link
```

```java
@PostMapping("/v1/links")
ResponseEntity<LinkResponse> create(@Valid @RequestBody CreateLink body, @AuthenticationPrincipal User user) {
    Link link = linkService.create(user.id(), body.longUrl(), body.alias());
    return ResponseEntity.status(HttpStatus.CREATED).body(LinkResponse.from(link));
}
```

## Validation at the boundary

Validate type, presence, ranges, formats and sizes **on the server** — client validation is only a convenience. Use a schema library (Zod, Pydantic, Bean Validation) and reject unknown fields where appropriate.

```python
from pydantic import BaseModel, Field, HttpUrl

class CreateLink(BaseModel):
    long_url: HttpUrl
    alias: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]{4,32}$")

@app.post("/v1/links", status_code=201)
def create_link(body: CreateLink, user=Depends(current_user)):
    return links.create(owner=user.id, long_url=str(body.long_url), alias=body.alias)
```

```typescript
import { z } from "zod";

const CreateLink = z.object({
  longUrl: z.string().url().max(2048),
  alias: z.string().regex(/^[A-Za-z0-9_-]{4,32}$/).optional(),
}).strict();                                    // reject unknown fields

const body = CreateLink.parse(await req.json()); // throws a detailed error on bad input
```

Two kinds of validation, in two places:

| Kind | Example | Where |
|---|---|---|
| Shape | `quantity` is an integer between 1 and 100 | at the boundary (schema) |
| Business rule | you can't order more than is in stock; a coupon can't be used twice | in the service (needs data and rules) |

Also limit **request size** (body bytes, array lengths, string lengths) so one request can't exhaust memory, and normalise inputs (trim whitespace, lowercase emails) in one place.

## Error handling and mapping

Define domain errors in the service layer and map them once at the edge:

| Domain error | HTTP |
|---|---|
| `ValidationError` | 400 / 422 |
| `NotAuthenticated` | 401 |
| `Forbidden` | 403 |
| `NotFound` | 404 |
| `Conflict` (duplicate alias, version mismatch) | 409 |
| `RateLimited` | 429 |
| unexpected exception | 500 (generic message; full details only in logs) |

Use one error body shape everywhere and include a request ID so users can report it.

```python
ERROR_STATUS = {ValidationError: 422, NotFound: 404, Forbidden: 403, Conflict: 409, RateLimited: 429}

@app.exception_handler(DomainError)
def handle_domain_error(request, exc):
    status = ERROR_STATUS.get(type(exc), 400)
    return JSONResponse(status_code=status, content={
        "error": {"code": exc.code, "message": str(exc), "requestId": request.state.request_id}
    })

@app.exception_handler(Exception)
def handle_unexpected(request, exc):
    log.exception("unhandled error", extra={"request_id": request.state.request_id})
    return JSONResponse(status_code=500, content={
        "error": {"code": "internal", "message": "Something went wrong", "requestId": request.state.request_id}
    })
```

Never return stack traces, SQL errors or internal hostnames to clients: they help attackers and confuse users. Log them, with the request id, for yourself.

## Authorization in code

Derive the acting user from the verified session/token — never from a request field. Check ownership in the query itself (`WHERE id = $1 AND owner_id = $2`) so a missing check can't leak data. Database row-level security is a strong second line of defence.

```python
def get_order(order_id, user):
    row = db.fetch_one("SELECT * FROM orders WHERE id = %s AND customer_id = %s", (order_id, user.id))
    if row is None:
        raise NotFound("order")          # same response whether it doesn't exist or isn't yours
    return Order.from_row(row)
```

Role checks (`if not user.is_admin: raise Forbidden`) belong in the service or in a policy object, not scattered through handlers; centralising them makes them auditable.

## Database access

- **Parameterised queries** always: `WHERE email = %s` with a parameter, never string formatting. That one habit prevents SQL injection.
- **Transactions** wrap multi-step writes in the service layer, so they commit or roll back together.
- **Connection pools** sized to the database's capacity, not the web server's thread count.
- **No N+1**: fetch related data in batches (see DB Query optimisation).
- **Timeouts** on queries (`statement_timeout`) so one slow query can't hold a connection forever.

## Idempotency and concurrency

- Accept an `Idempotency-Key` for create/payment endpoints; store and replay results.
- Use unique constraints to prevent duplicates under races, and handle the constraint violation as a 409.
- Optimistic concurrency with `ETag`/`If-Match` or a version field for updates.

```http
GET /v1/documents/7          → 200, ETag: "v12"
PUT /v1/documents/7
If-Match: "v12"              → 200 if still v12; 412 Precondition Failed if someone else saved first
```

## Pagination, filtering, limits

Cursor-based pagination with a maximum `limit`; validate sort fields against an allow-list (never interpolate them into SQL).

```python
SORTABLE = {"created_at": "created_at", "total": "total_cents"}

def list_orders(user, sort="created_at", limit=20, cursor=None):
    column = SORTABLE.get(sort)
    if column is None:
        raise ValidationError(f"cannot sort by {sort}")
    limit = min(max(limit, 1), 100)                    # clamp
    ...
```

Column names can't be query parameters in SQL, so an allow-list mapping is the only safe way to make them configurable.

## Cross-cutting concerns (middleware)

- **Request ids**: generate one per request (or accept one from the caller), put it in every log line and the response header (`X-Request-Id`), and pass it to downstream calls.
- **Structured logging**: one log event per request with method, path, status, duration, user id (see Logging and observability).
- **Metrics**: request count, error count and latency histogram per endpoint.
- **Timeouts**: an overall deadline per request, and timeouts on every outbound call.
- **CORS, security headers, compression** configured once.

## Testing an API

- **Unit tests** for services with fake repositories (business rules, error cases).
- **Integration tests** through the framework's test client against a real test database: status codes, response shapes, authorisation ("user B gets 404 for user A's order").
- **Contract tests** or OpenAPI validation to keep docs and implementation in sync.

## Going deeper

- **OpenAPI** specs can be generated from code (FastAPI, springdoc) or code generated from specs; either way, publish them so clients can generate SDKs.
- **Background work**: return `202 Accepted` and process slow tasks in a queue worker (emails, exports).
- **API versioning in code**: keep version-specific request/response mapping at the edge so services stay version-agnostic.
- **Graceful shutdown**: stop accepting requests, finish in-flight ones, close pools.

## In depth: production-grade handlers

### A layered request path

1. **Edge middleware**: request ID, logging, authentication, rate limiting, body size limits, timeouts.
2. **Validation**: parse into typed objects; reject unknown or invalid fields with field-level errors.
3. **Authorisation**: can *this* caller act on *this* resource?
4. **Service layer**: business rules in a transaction.
5. **Error mapping**: domain errors → HTTP statuses in one place.

```python
from fastapi import FastAPI, HTTPException, Header
from pydantic import BaseModel, Field

app = FastAPI()

class CreateTransfer(BaseModel):
    to_account: str = Field(min_length=1)
    amount_cents: int = Field(gt=0)

class InsufficientFunds(Exception): ...

@app.post("/transfers", status_code=201)
def create_transfer(body: CreateTransfer, idempotency_key: str = Header(...)):
    try:
        return transfers.create(body.to_account, body.amount_cents, idempotency_key)
    except InsufficientFunds:
        raise HTTPException(status_code=422, detail={"code": "insufficient_funds"})
```

### Idempotency and concurrency

Store idempotency keys with the result in the same transaction as the side effect. Use optimistic concurrency (ETag / `If-Match`, version columns) to prevent lost updates, returning 409 or 412 on conflicts.

### Timeouts, retries and deadlines

Every outbound call needs a timeout. Propagate the remaining request deadline to downstream calls; retry only idempotent operations, with backoff and jitter, and only while budget remains. Wrap flaky dependencies in circuit breakers.

### Pagination, filtering and limits

Cap page sizes server-side, use cursors for large collections, whitelist sortable and filterable fields, and protect expensive endpoints with stricter rate limits.

### Operational endpoints

`/healthz` (liveness: the process is up) and `/readyz` (readiness: dependencies reachable, warm-up done), metrics endpoints, and graceful shutdown on SIGTERM: stop accepting connections, finish in-flight requests within a grace period, close pools.

### Security checklist

Parameterised queries, output encoding, CORS restricted to known origins, CSRF protection for cookie auth, secrets from a secrets manager, no sensitive data in logs or URLs, dependency vulnerability scanning, and authorisation tests for every endpoint (including "user A can't read user B's resource").

## Common mistakes

- Business logic in controllers, so it can't be reused or unit-tested.
- Trusting `user_id` from the request body.
- Leaking internal errors to clients.
- Building SQL with string formatting.
- Unbounded list endpoints and unvalidated sort parameters.

## Interview tips

- Describe the handler → service → repository split and what lives where.
- Mention validation, authorisation in the query, error mapping and idempotency for any write endpoint.
- Show the parameterised query; say why.

## Recap

- Handler → service → repository.
- Validate on the server; map domain errors to consistent responses.
- Authorize with server-derived identity in every query; make writes idempotent.
- Parameterised SQL, transactions in the service, request ids everywhere.
