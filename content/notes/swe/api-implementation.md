## Layering

```text
HTTP handler / controller   → parse & validate input, auth, map errors to HTTP
service / use case          → business rules, transactions, orchestration
repository / gateway        → database and external API access
```

Business logic in the service layer can be unit-tested without HTTP or a database, and reused from jobs or CLIs.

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

## Authorization in code

Derive the acting user from the verified session/token — never from a request field. Check ownership in the query itself (`WHERE id = $1 AND owner_id = $2`) so a missing check can't leak data. Database row-level security is a strong second line of defence.

## Idempotency and concurrency

- Accept an `Idempotency-Key` for create/payment endpoints; store and replay results.
- Use unique constraints to prevent duplicates under races, and handle the constraint violation as a 409.
- Optimistic concurrency with `ETag`/`If-Match` or a version field for updates.

## Pagination, filtering, limits

Cursor-based pagination with a maximum `limit`; validate sort fields against an allow-list (never interpolate them into SQL).

## Recap

- Handler → service → repository.
- Validate on the server; map domain errors to consistent responses.
- Authorize with server-derived identity in every query; make writes idempotent.
