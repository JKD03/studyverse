## Deploy reproducibly

Pick a platform you can explain (a PaaS like Vercel/Render/Fly.io, or containers on a cloud provider). Requirements:

- **Build once**, deploy the same artifact to staging and production.
- **Configuration via environment variables**; secrets in the platform's secret store.
- **Migrations** run as an explicit, logged step before the new version receives traffic.
- **Health endpoints**: `/healthz` (liveness: process up) and `/readyz` (readiness: DB reachable).

## Logging

Structured JSON logs with `request_id`, `user_id` (where appropriate), route, status and latency. Make the request ID appear in error responses so users can report it.

```python
@app.middleware("http")
async def request_context(request, call_next):
    rid = request.headers.get("x-request-id") or new_id()
    start = time.perf_counter()
    response = await call_next(request)
    log.info("request", request_id=rid, path=request.url.path,
             status=response.status_code, ms=round((time.perf_counter() - start) * 1000))
    response.headers["x-request-id"] = rid
    return response
```

## Metrics and an SLO

Track request rate, error rate and latency histograms per route. Define one SLO, for example:

> 99.5% of `GET /v1/summary` requests succeed in under 300 ms over 28 days.

Alert when the **error budget burn rate** is high (e.g., 2% of the monthly budget consumed in an hour), not on single slow requests.

## Rollback drill

Deploy a deliberately broken version to staging (e.g., a failing health check), watch it get rejected or roll it back, and time how long recovery takes. Write down the steps — that's your first runbook.

## Cost and limits

Note free-tier limits (connections, cold starts, bandwidth). Connection pooling matters on serverless platforms where each instance opens its own DB connections.

## Recap

- Same artifact everywhere, env-based config, explicit migrations, health checks.
- Structured logs with request IDs; RED metrics; one real SLO with a burn-rate alert.
- Practise a rollback before you need it.
