## Continuous integration

Every push triggers an automated pipeline. A typical CI pipeline:

```text
checkout → install (cached) → lint & typecheck → unit tests → build → integration tests → publish artifact
```

Principles: fast feedback (aim for < 10 minutes), fail early on cheap checks, reproducible builds (pinned dependencies, lockfiles), and a protected main branch that requires passing checks and review.

## Continuous delivery / deployment

- **Delivery**: every passing build is deployable; a human approves production.
- **Deployment**: every passing build goes to production automatically.

Promote the **same artifact** through environments (dev → staging → prod) with environment-specific configuration — don't rebuild per environment.

## Deployment strategies

| Strategy | How | Trade-off |
|---|---|---|
| Rolling | replace instances gradually | simple; mixed versions during rollout |
| Blue-green | switch traffic from old (blue) to new (green) environment | instant rollback; double capacity |
| Canary | send a small % of traffic to the new version, watch metrics, expand | limits blast radius; needs good metrics |
| Feature flags | deploy dark, enable per user/percentage | decouples deploy from release; flag debt |

## Database migrations in CD

Old and new code run simultaneously during rollouts, so migrations must be **backward compatible**. Use expand → migrate → contract:

1. **Expand**: add the new column/table (nullable), deploy code that writes both.
2. **Migrate**: backfill in batches.
3. **Contract**: switch reads, then remove the old column in a later release.

Never ship a destructive migration in the same release as the code that stops using the old schema.

## Rollbacks

Automate them and practise them. Prefer rolling back the artifact (or flipping a flag) to hot-fixing under pressure. Keep releases small so cause and effect are clear.

## Secrets and supply chain

Secrets live in the CI provider's secret store or a secrets manager, never in the repository. Pin and scan dependencies; restrict who can change pipeline definitions.

## Recap

- CI: fast, reproducible checks on every push; protected main.
- CD: one artifact promoted through environments; canary/blue-green/flags reduce risk.
- Backward-compatible migrations and practised rollbacks.
