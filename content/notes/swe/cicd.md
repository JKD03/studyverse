## Why does a release work on only one laptop?

A developer’s machine has an extra package and a local configuration file. Manual releases quietly depend on both.

Build from a clean checkout and run the same checks on every change. Deploy the tested build so the release uses what the checks actually covered.

## The basics

Before automation, releasing software meant someone building it on their laptop, running a few tests by hand, copying files to servers and hoping. Releases were rare, big and scary, and broke often.

**CI/CD** automates that path from code to production:

- **Continuous Integration (CI)**: every change is merged into the shared main branch frequently, and each change is automatically built and tested. Problems are found within minutes of being introduced, while the change is still fresh in the author's head.
- **Continuous Delivery (CD)**: every change that passes CI is automatically packaged and ready to release; deploying is a button press.
- **Continuous Deployment**: the button press is automated too; every passing change goes to production.

```text
developer pushes → CI: build, lint, test → package an artifact → deploy to staging → checks → deploy to production
                   (minutes)                                                          (manual approval, or automatic)
```

The payoff is counter-intuitive: **releasing more often makes releases safer**. Small changes are easy to review, test and roll back, and when something breaks, the cause is obvious because only a little changed.

Common tools: GitHub Actions, GitLab CI, Jenkins, CircleCI, Buildkite (pipelines); Docker (packaging); Argo CD, Spinnaker, cloud deploy services (delivery).

## Continuous integration

Every push triggers an automated pipeline. A typical CI pipeline:

```text
checkout → install (cached) → lint & typecheck → unit tests → build → integration tests → publish artifact
```

Principles: fast feedback (aim for < 10 minutes), fail early on cheap checks, reproducible builds (pinned dependencies, lockfiles), and a protected main branch that requires passing checks and review.

```yaml
# .github/workflows/ci.yml (GitHub Actions)
name: ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci                 # exact versions from the lockfile
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run build
```

Ways to keep CI fast:

- **Cache** dependencies and build outputs between runs.
- **Parallelise** test suites across machines.
- **Order checks by cost**: formatting and linting in seconds before tests that take minutes.
- **Run only what changed** in large monorepos (affected-project detection).
- Move very slow suites (long E2E, load tests) to a post-merge or nightly pipeline.

A red main branch blocks everyone: fix or revert immediately ("stop the line").

## Continuous delivery / deployment

- **Delivery**: every passing build is deployable; a human approves production.
- **Deployment**: every passing build goes to production automatically.

Promote the **same artifact** through environments (dev → staging → prod) with environment-specific configuration — don't rebuild per environment.

Why the same artifact: rebuilding for production can pull a different dependency version or compiler and produce something you never tested. Build once (a Docker image tagged with the commit sha), then deploy that exact image everywhere, injecting configuration (URLs, credentials, feature flags) per environment through environment variables or a config service.

```text
commit a1b2c3 → image registry/app:a1b2c3 → dev → staging (smoke tests) → production (canary → 100%)
```

### Environments

| Environment | Purpose |
|---|---|
| Local | development on your machine |
| CI | isolated build and test runs |
| Preview / ephemeral | a temporary deployment per pull request, for reviewers |
| Staging | production-like, for final checks and integration with real dependencies |
| Production | real users |

Keep staging as close to production as practical (same infrastructure code, similar data shapes); "works in staging, breaks in prod" is usually an environment difference.

## Deployment strategies

| Strategy | How | Trade-off |
|---|---|---|
| Rolling | replace instances gradually | simple; mixed versions during rollout |
| Blue-green | switch traffic from old (blue) to new (green) environment | instant rollback; double capacity |
| Canary | send a small % of traffic to the new version, watch metrics, expand | limits blast radius; needs good metrics |
| Feature flags | deploy dark, enable per user/percentage | decouples deploy from release; flag debt |

A canary in practice:

```text
deploy v2 to 5% of traffic
watch for 10 minutes: error rate, p99 latency, key business metric (checkout success)
  healthy   → 25% → 50% → 100%
  unhealthy → automatic rollback to v1, alert the team
```

**Deploy vs release**: with feature flags, *deploying* (putting code on servers) and *releasing* (letting users see a feature) become separate decisions. You can deploy unfinished work hidden behind a flag, turn a feature on for employees first, then 10% of users, and turn it off instantly without a deploy. Remove flags once a feature is fully launched, or they accumulate as confusing dead branches.

## Database migrations in CD

Old and new code run simultaneously during rollouts, so migrations must be **backward compatible**. Use expand → migrate → contract:

1. **Expand**: add the new column/table (nullable), deploy code that writes both.
2. **Migrate**: backfill in batches.
3. **Contract**: switch reads, then remove the old column in a later release.

Never ship a destructive migration in the same release as the code that stops using the old schema.

Example: renaming `users.fullname` to `users.display_name`.

```text
release 1: add display_name (nullable); code writes both columns, reads fullname
backfill:  UPDATE users SET display_name = fullname WHERE display_name IS NULL  (in batches)
release 2: code reads display_name (still writes both, so a rollback to release 1 is safe)
release 3: code stops writing fullname
release 4: drop fullname
```

Run migrations as a separate pipeline step before the new code rolls out, make them idempotent, and set lock timeouts so a migration can't freeze a busy table.

## Rollbacks

Automate them and practise them. Prefer rolling back the artifact (or flipping a flag) to hot-fixing under pressure. Keep releases small so cause and effect are clear.

**Roll back or fix forward?** Roll back when the cause isn't immediately obvious or users are significantly affected; fix forward only for trivial, well-understood fixes. Rollbacks only work if the database changes were backward compatible, which is the whole point of expand/contract.

## Secrets and supply chain

Secrets live in the CI provider's secret store or a secrets manager, never in the repository. Pin and scan dependencies; restrict who can change pipeline definitions.

More:

- Use short-lived credentials (OIDC federation from CI to the cloud) instead of long-lived keys stored in CI.
- Pin third-party CI actions/plugins to exact versions or commit hashes.
- Scan dependencies (Dependabot, Renovate, `npm audit`) and container images for known vulnerabilities.
- Protect the main branch and the pipeline configuration: a compromised pipeline can deploy anything.
- Sign build artifacts and record provenance, so production only runs images built by your pipeline.

## Infrastructure as code

Servers, networks, databases and DNS defined in versioned files (Terraform, Pulumi, CloudFormation, Kubernetes manifests) and applied by pipelines, not by clicking in a console. Changes get reviewed like code, environments are reproducible, and drift is detectable. **GitOps** goes one step further: the desired state of production lives in a Git repository, and an agent (Argo CD, Flux) continuously makes the cluster match it.

## Measuring delivery (DORA metrics)

| Metric | Elite teams (roughly) |
|---|---|
| Deployment frequency | on demand, many times a day |
| Lead time for changes (commit → production) | under a day |
| Change failure rate | low (a few percent to ~15%) |
| Time to restore service | under an hour |

The research behind these shows speed and stability go together: teams that deploy small changes often also break things less and recover faster.

## Going deeper

- **Trunk-based development** pairs naturally with CI/CD: short-lived branches merged daily, unfinished work behind flags.
- **Progressive delivery** tools automate canary analysis against metrics and roll back on regressions.
- **Monorepo CI** uses build graphs (Bazel, Nx, Turborepo) with remote caching to build and test only what's affected.
- **Release trains** batch changes on a schedule for products that can't deploy continuously (mobile apps go through app-store review).

## In depth: pipelines that are fast, safe and secure

### Pipeline stages

1. **Fast checks** (seconds to a few minutes): format, lint, type-check, unit tests.
2. **Build once**: produce an immutable artifact (container image tagged with the commit SHA), plus an SBOM.
3. **Integration tests** against real dependencies in containers.
4. **Security**: dependency and image vulnerability scans, secret scanning, static analysis.
5. **Deploy to staging** automatically, run smoke and end-to-end tests.
6. **Progressive production rollout** with automated verification and rollback.

### A minimal GitHub Actions workflow

```yaml
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint && npm run typecheck
      - run: npm test -- --coverage
```

Pin third-party actions to commit SHAs in sensitive repos, give workflows the least `permissions` they need, and use OIDC to cloud providers instead of long-lived secrets.

### Making CI fast

Cache dependencies and build layers, run jobs in parallel, shard test suites, run only affected tests in monorepos (Nx, Bazel, Turborepo), and keep the critical path under ~10 minutes; slow CI leads to batching changes, which makes failures harder to pin down.

### Deployment strategies

Rolling (replace instances gradually), blue-green (switch traffic between two full environments, instant rollback), canary (small percentage first, compare metrics automatically) and feature flags (deploy dark, release gradually, kill switch). Database migrations must be backward compatible with the previous version, because both versions run during a rollout.

### Measuring delivery

DORA metrics: deployment frequency, lead time for changes, change failure rate and time to restore service. Elite teams deploy on demand with low failure rates; the practices above (small changes, automation, fast rollback) are what get them there.

## Common mistakes

- A slow, flaky pipeline that people bypass or ignore.
- Rebuilding artifacts per environment.
- Destructive migrations shipped together with the code change.
- No tested rollback path.
- Secrets in the repository or in build logs.

## Interview tips

- Walk through a pipeline from push to production, naming each check and why it's there.
- Explain how you'd deploy a schema change with zero downtime (expand/contract).
- Mention canaries and feature flags as ways to limit blast radius.

## Recap

- CI: fast, reproducible checks on every push; protected main.
- CD: one artifact promoted through environments; canary/blue-green/flags reduce risk.
- Backward-compatible migrations and practised rollbacks.
- Small, frequent releases are both faster and safer.
