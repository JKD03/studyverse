## Why postmortems

Incidents are expensive lessons; a postmortem makes sure you only pay once. **Blameless** means assuming people acted reasonably given the information and tools they had, and fixing the system that let a mistake cause harm.

## Template

```markdown
# Postmortem: Check-ins failing after release 1.8.0
Date: 2026-11-01 · Severity: SEV-2 · Duration: 42 min · Author: …

## Summary
For 42 minutes, 8% of check-in requests failed with 500 errors after a deploy.

## Impact
~3 400 failed requests; ~900 users affected; no data loss (clients retried).

## Timeline (UTC)
10:02 deploy 1.8.0 starts · 10:05 error-rate alert fires · 10:09 incident declared
10:14 rollback started · 10:18 errors return to baseline · 10:44 incident closed

## Root cause
The release read a new column `checkins.source`, but its migration hadn't run in production.

## Contributing factors
- Migrations ran manually, separate from deploys.
- No readiness check verified schema version.
- Staging was migrated by hand earlier, hiding the issue.

## What went well / what was hard
Alerting caught it in 3 minutes; rollback was quick. Finding the cause took 15 minutes because logs lacked the SQL error code.

## Action items
| Action | Owner | Due | Verification |
|---|---|---|---|
| Run migrations automatically as a gated deploy step | Ana | Nov 8 | Deploy fails if migration fails |
| Readiness probe checks expected schema version | Ben | Nov 10 | Probe test in CI |
| Include DB error codes in structured logs | Ana | Nov 5 | Log sample reviewed |
```

## Finding contributing factors

**Five whys** from the trigger down to systemic causes:

1. Why did requests fail? Code queried a missing column.
2. Why was it missing? The migration hadn't run.
3. Why not? Migrations are a manual step.
4. Why manual? The pipeline was set up before migrations existed.
5. Why wasn't it caught? Staging and production drifted; no schema check.

Stop when you reach something you can change in the system. There are usually **several** contributing factors — avoid declaring a single root cause and stopping.

## Action items that stick

Specific, owned, dated, prioritised, and **verifiable**. "Be more careful" is not an action item. Track them like any other work and review completion.

## Recap

- Blameless: fix systems, not people.
- Timeline → impact → root cause → contributing factors → actions.
- Actions must be owned and verifiable.
