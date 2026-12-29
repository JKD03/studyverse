## What changes when the app leaves your laptop?

The frontend goes live while the database still lacks a table used by a new page. A successful build gives no sign of the missing table.

List the dependencies of the user journey. Apply compatible schema changes, deploy the app, then open the affected page and verify a real read.

## The basics

Code on your laptop helps nobody. **Deploying** means running your application on servers that the world can reach, reliably, securely, and in a way you can repeat and undo. **Operating** it means knowing whether it's healthy, finding out quickly when it isn't, and recovering.

Most side projects stop at "it runs locally". Going further is what makes a project stand out, because production introduces a whole category of problems tutorials skip: configuration and secrets, database migrations against live data, logs you can search, metrics, alerts, rollbacks, cost, and limits.

The goals for this phase:

| Goal | Evidence you can show |
|---|---|
| Reproducible deploys | a pipeline that builds once and deploys the same artifact everywhere |
| Safe changes | migrations as a gated step; a tested rollback |
| Visibility | structured logs, request ids, dashboards with RED metrics |
| A reliability target | one SLO with an alert on its error budget |
| Operational knowledge | a runbook written from a real drill |

## Deploy reproducibly

Pick a platform you can explain (a PaaS like Vercel/Render/Fly.io, or containers on a cloud provider). Requirements:

- **Build once**, deploy the same artifact to staging and production.
- **Configuration via environment variables**; secrets in the platform's secret store.
- **Migrations** run as an explicit, logged step before the new version receives traffic.
- **Health endpoints**: `/healthz` (liveness: process up) and `/readyz` (readiness: DB reachable).

### Containerising the app

```dockerfile
# Dockerfile
FROM python:3.12-slim AS base
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

COPY requirements.lock .
RUN pip install --no-cache-dir -r requirements.lock      # dependency layer, cached between builds

COPY app ./app
COPY migrations ./migrations
USER 1000                                                 # don't run as root
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Copying the lockfile before the source means code changes don't reinstall dependencies, which keeps builds fast. Tag the image with the git commit sha, so you always know exactly what's running.

### Configuration

```text
DATABASE_URL=postgres://…          (secret store)
SESSION_SECRET=…                   (secret store)
LOG_LEVEL=info
ALLOWED_ORIGINS=https://pulse.example.com
```

Read configuration once at startup, validate it (fail fast with a clear message if a required variable is missing), and never log secret values. The same image runs in staging and production with different variables.

### Health checks

```python
@app.get("/healthz")
def healthz():
    return {"ok": True}                                  # liveness: the process is running

@app.get("/readyz")
def readyz():
    db.execute("select 1")                               # readiness: can actually serve requests
    return {"ok": True, "version": settings.git_sha}
```

The platform restarts instances that fail liveness and stops routing to instances that fail readiness. Including the version in `/readyz` makes "which build is live?" a single request.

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

Ship logs somewhere searchable (the platform's log viewer, or a hosted service with a free tier) and practise finding one request by its id.

## Metrics and an SLO

Track request rate, error rate and latency histograms per route. Define one SLO, for example:

> 99.5% of `GET /v1/summary` requests succeed in under 300 ms over 28 days.

Alert when the **error budget burn rate** is high (e.g., 2% of the monthly budget consumed in an hour), not on single slow requests.

The arithmetic: a 99.5% target allows 0.5% of requests to be slow or failed. At 100 000 summary requests a month, the budget is 500 bad requests. Burning 2% of it in one hour (10 bad requests in an hour) is about 14× the sustainable rate, worth a notification. A single slow request is not.

A minimal dashboard: requests per second, error percentage, p50/p95/p99 latency per route, database connection pool usage, and deploy markers.

## Rollback drill

Deploy a deliberately broken version to staging (e.g., a failing health check), watch it get rejected or roll it back, and time how long recovery takes. Write down the steps — that's your first runbook.

```text
Drill log, 2026-11-09 (staging)
14:00 deployed build 7c2e with /readyz returning 500
14:01 platform kept old instances serving; new ones never became ready  ✓ (bad build never took traffic)
14:03 deployed build 7c2e-b that passes readiness but returns 500 on /v1/summary
14:05 error-rate alert fired in staging channel                         ✓
14:06 rolled back via `platform deploy --image app:5a91`
14:08 error rate back to 0                                               recovery: 3 min from alert
Gap found: rollback command wasn't documented; added to RUNBOOK.md
```

A drill that finds a gap is a successful drill.

## Database operations

- **Backups**: confirm automated backups are on, and restore one into a scratch database at least once. An untested backup is a hope, not a backup.
- **Migrations**: run them in the pipeline before the new version takes traffic; make them backward compatible (expand → migrate → contract) so a rollback still works.
- **Connection pooling**: each app instance opens connections; with autoscaling or serverless, use a pooler or cap instances so you don't exceed the database's connection limit.

## Security in production

- HTTPS only (most platforms provide certificates automatically), HSTS enabled.
- Secrets only in the secret store; rotate anything that ever leaked into a log or commit.
- CORS restricted to your frontend's origin; security headers set.
- Dependency and image scanning in CI.
- Rate limiting on auth endpoints and on share-link lookups (to stop token guessing).
- A way to export and delete a user's data, as promised in the spec.

## Cost and limits

Note free-tier limits (connections, cold starts, bandwidth). Connection pooling matters on serverless platforms where each instance opens its own DB connections.

Keep a short table in your docs: platform, plan, monthly cost, limits that matter, and what you'd change at 10× traffic. Interviewers like candidates who think about cost, not just code.

## In depth: shipping and operating it

### Containerise properly

Multi-stage builds, a small base image, a non-root user, a `.dockerignore`, one process per container, logs to stdout, configuration via environment variables, and a health endpoint.

```dockerfile
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app ./
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]
```

### Environments and secrets

Separate dev, staging and production with their own databases and secrets. Store secrets in the platform's secret manager, never in the repo; commit a `.env.example` documenting every variable.

### Release process

CI builds an image per commit, runs migrations in a separate step before the new version receives traffic (migrations backward compatible with the old version), deploys with health checks, runs smoke tests, and can roll back by redeploying the previous image tag.

### Observability from day one

- Structured logs with request IDs, shipped to a searchable store.
- Error tracking (Sentry or similar) with release tags.
- Metrics: request rate, error rate, latency percentiles per endpoint, plus database and queue health.
- An uptime check from outside your infrastructure and an alert to your phone.
- A simple dashboard you'd actually look at during an incident.

### Cost and limits

Know your platform's free-tier limits (sleeping instances, connection caps, bandwidth), set budget alerts, and use connection pooling for serverless functions that would otherwise exhaust database connections.

### Backups

Automated daily backups with point-in-time recovery if available, and a restore you've actually tested into a scratch database.

## Common mistakes

- Rebuilding the app separately for each environment.
- Running migrations by hand and forgetting one in production.
- Health checks that always return OK.
- Alerts on every error instead of on the error budget.
- Never having tried a rollback or a restore.

## Recap

- Same artifact everywhere, env-based config, explicit migrations, health checks.
- Structured logs with request IDs; RED metrics; one real SLO with a burn-rate alert.
- Test backups and practise a rollback before you need them.
- Know your costs and limits.
