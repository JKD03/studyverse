## Why did the same outage happen twice?

Restarting a worker clears a backlog, but the next traffic spike fills it again. The restart restored service without explaining the buildup.

Reconstruct the timeline from the first warning to recovery. Identify what allowed the backlog to grow and which signal could have warned you sooner.

## The basics

After an incident is resolved, the team writes a **postmortem** (also called an incident review or retrospective): a document describing what happened, its impact, why it happened, and what will change so it doesn't happen again the same way.

The goal is **learning**, not punishment. Complex systems fail because of combinations of conditions (a missing check, an ambiguous runbook, a deploy at a busy time, an alert that didn't fire), and the person who pressed the button is rarely the real cause. If people fear blame, they hide mistakes, and the organisation stops learning. That's why good postmortems are **blameless**.

A postmortem answers five questions:

1. **What happened?** A clear summary and a timeline.
2. **What was the impact?** Users, requests, money, data, duration.
3. **Why did it happen?** The trigger and the contributing factors that allowed it to cause harm.
4. **What went well and what was hard?** Detection, response, communication, tooling.
5. **What will we change?** Specific, owned, verifiable action items.

For a personal project, writing one postmortem (for a real bug or a staged failure) is excellent interview material: it shows you think about systems, not just code.

## Why postmortems

Incidents are expensive lessons; a postmortem makes sure you only pay once. **Blameless** means assuming people acted reasonably given the information and tools they had, and fixing the system that let a mistake cause harm.

Blameless doesn't mean "nobody is accountable". It means asking "why did it make sense to do that at the time?" and "why did the system allow one mistake to reach users?", instead of "who messed up?". The fix for "Ana ran the wrong command" is not "Ana should be more careful"; it's "the command now asks for confirmation in production" or "the task is automated".

### When to write one

- Any SEV-1 or SEV-2 incident.
- Data loss or a security event of any size.
- A near miss that *could* have been serious (these are cheap lessons).
- Anything where the response itself went poorly (slow detection, confusion, unclear ownership).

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

### Writing each section well

- **Summary**: two or three sentences a busy executive could read: what broke, for how long, how badly, and that it's fixed.
- **Impact**: numbers, with how you measured them. Be honest about uncertainty ("~900 users, estimated from distinct user ids in error logs").
- **Timeline**: timestamps in one time zone, from the triggering change to full resolution, including detection, escalation and each mitigation attempt. Facts, not interpretations.
- **Root cause and contributing factors**: the trigger plus every condition that let it cause harm or made it worse.
- **What went well**: worth recording so good practices are kept (fast alerting, a smooth rollback).
- **Action items**: see below; this section is the reason the document exists.

### Useful metrics to record

| Metric | Meaning | In this incident |
|---|---|---|
| Time to detect (TTD) | trigger → first alert | 3 min |
| Time to mitigate (TTM) | trigger → user impact stopped | 16 min |
| Time to resolve | trigger → fully fixed | 42 min |

Tracking these across incidents shows whether detection and response are improving.

## Finding contributing factors

**Five whys** from the trigger down to systemic causes:

1. Why did requests fail? Code queried a missing column.
2. Why was it missing? The migration hadn't run.
3. Why not? Migrations are a manual step.
4. Why manual? The pipeline was set up before migrations existed.
5. Why wasn't it caught? Staging and production drifted; no schema check.

Stop when you reach something you can change in the system. There are usually **several** contributing factors — avoid declaring a single root cause and stopping.

Questions that surface more factors:

- **Prevention**: what would have stopped the trigger? (Automation, validation, review checklists, types, tests.)
- **Detection**: why didn't we notice sooner? Did an alert exist? Did it fire? Did anyone see it?
- **Diagnosis**: what slowed down finding the cause? (Missing logs, unclear dashboards, unknown ownership.)
- **Mitigation**: what slowed down recovery? (Rollback not automated, risky migration, no feature flag.)
- **Blast radius**: why did it affect so many users? (No canary, no cell isolation.)

Each answer is a candidate action item. Organising them by these categories avoids fixating on only prevention.

### A second worked example

```text
Incident: shared summary links exposed another user's data for 2 hours (SEV-1).
Trigger: a caching change keyed the summary cache by week only, not (user, week).
Contributing factors:
  - Code review missed it: the cache key was set in a helper far from the endpoint.
  - No test covered "two users, same week".
  - The cache layer bypassed the authorisation check in the service.
  - Detection relied on a user report; no alert could have caught it.
Actions:
  - Cache keys built by one function that requires user_id (type-enforced). Owner: Ben.
  - Integration test: two users request the same week, assert different results. Owner: Ana.
  - Authorisation check moved after cache lookup (verify ownership of cached result). Owner: Ana.
  - Notify affected users; security review of all caches. Owner: lead.
```

Security and privacy incidents add obligations: identify exactly whose data was exposed, notify them (and regulators where the law requires), and rotate any credentials involved.

## Action items that stick

Specific, owned, dated, prioritised, and **verifiable**. "Be more careful" is not an action item. Track them like any other work and review completion.

| Weak action item | Strong action item |
|---|---|
| "Be careful with migrations" | "Pipeline runs migrations as a gated step; deploy fails if a migration fails" |
| "Improve monitoring" | "Alert on 5xx rate > 2% for 3 min on any route, linked to runbook X" |
| "Add tests" | "Integration test: user B gets 404 for user A's habit, on every endpoint with an id" |
| "Document the process" | "Rollback steps in RUNBOOK.md, verified by a staging drill on Nov 12" |

Prefer actions higher up this ladder of effectiveness: **eliminate** the hazard (automate the manual step) > **guard** against it (validation, type checks, confirmation prompts) > **detect** it faster (alerts, tests) > **document** it (runbooks, checklists). Documentation alone is the weakest fix.

## Sharing and following up

- Hold a short review meeting where the timeline is read and actions agreed; keep it blameless (facilitators redirect "who" questions to "what" and "why").
- Publish the postmortem where others can learn from it; patterns across incidents (the same contributing factor three times) are the most valuable insights.
- Review open action items regularly; an unfinished action item is a known, unfixed risk.

## Using postmortems in interviews

"Tell me about a time something broke" is a common behavioural question. Structure the answer like a postmortem: the situation and impact, how you detected and mitigated it, how you found the contributing factors, and the systemic fixes you made, with numbers. It demonstrates calm under pressure, systems thinking and ownership in two minutes.

## In depth: running a postmortem that changes things

### Template

1. **Summary**: one paragraph a non-engineer can read.
2. **Impact**: users affected, duration, errors, revenue or SLO budget consumed.
3. **Timeline** (UTC): first bad change, first symptom, detection, key decisions, mitigation, resolution.
4. **Root cause and contributing factors**: the trigger and the conditions that let it cause harm.
5. **What went well / what went poorly / where we got lucky.**
6. **Action items**: specific, owned, prioritised, with due dates and tracking tickets.

### Finding contributing factors

Ask "how did the system allow this?" rather than "who did it?". For a bad configuration push: why wasn't it validated, why did it reach every region at once, why did detection take 20 minutes, why did rollback take 15? Each answer suggests a durable fix (config schema validation, staged rollout, better alerts, one-click rollback). The 5 Whys helps, but follow several branches: real incidents have multiple causes.

### Metrics to track across incidents

- **Time to detect** (alerts vs customer reports).
- **Time to mitigate** and **time to resolve**.
- **Recurrence**: incidents with the same root cause.
- **Action item completion rate**.

### Good vs weak action items

| Weak | Strong |
| --- | --- |
| Be more careful with config | Add schema validation to config deploys (owner, date) |
| Improve monitoring | Alert when checkout error rate > 2% for 5 min, linked runbook |
| Test more | Add an integration test reproducing the null-currency bug |
| Talk to the team | Require canary stage for payment service deploys |

### Culture

Blameless doesn't mean accountability-free; it means people describe what happened honestly because they won't be punished for it. Share postmortems widely, review them in a regular meeting, and celebrate near-miss reports, which are the cheapest lessons you'll get.

## Common mistakes

- Blaming individuals, so people stop reporting problems.
- Stopping at one "root cause".
- Action items that are vague, unowned or never done.
- Writing the postmortem weeks later, when details are forgotten.
- Only looking at prevention, not detection and mitigation.

## Recap

- Blameless: fix systems, not people.
- Timeline → impact → root cause → contributing factors → actions.
- Look at prevention, detection, diagnosis, mitigation and blast radius.
- Actions must be owned, verifiable, and prefer eliminating hazards over documenting them.
