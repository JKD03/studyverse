## How can a reviewer spot a one-line bug fix?

A change mixes a large rename, formatting and a tiny correction. The important line disappears in the diff.

Separate mechanical edits from behaviour changes. A focused commit gives the reviewer a specific claim to check and a smaller change to undo.

## The basics

**Version control** records every change to a project's files over time, so you can see who changed what and why, go back to any earlier state, and work in parallel with others without overwriting each other's work. **Git** is the version control system almost everyone uses; GitHub, GitLab and Bitbucket host Git repositories and add pull requests, code review and CI.

Core vocabulary:

| Term | Meaning |
|---|---|
| Repository (repo) | the project plus its full history |
| Commit | a saved snapshot of the project, with a message, author and a link to its parent commit(s) |
| Branch | a named line of development (a pointer to a commit) |
| `main` | the primary branch, usually what's deployed |
| Working tree | the files you're editing right now |
| Staging area (index) | changes you've selected to go into the next commit |
| Remote (`origin`) | a copy of the repo on a server you push to and pull from |
| Pull request (PR) / merge request | a proposal to merge a branch, where review happens |

The daily loop is: create a branch, make small commits, push, open a pull request, get it reviewed, merge it into `main`.

```text
edit files → git add (stage) → git commit (snapshot) → git push (share) → PR → review → merge
```

## Git mental model

Commits are snapshots linked to parents; branches are movable pointers to commits; `HEAD` points to what you have checked out. Most "scary" operations just move pointers — and `git reflog` can find lost commits for a while.

```text
            A ── B ── C          ← main
                  \
                   D ── E        ← feature   (HEAD → feature)
```

- Committing on `feature` creates F after E and moves the `feature` pointer to it.
- A **merge** of `feature` into `main` creates a new commit with two parents (C and E).
- A **rebase** of `feature` onto `main` re-creates D and E as new commits D′ and E′ after C.

Each commit is identified by a hash of its contents and its parent's hash, so history can't be silently altered: changing an old commit changes every hash after it.

The three places your changes live:

```text
working tree ──git add──▶ staging area ──git commit──▶ local repository ──git push──▶ remote
     ◀──git restore──          ◀──git restore --staged──         ◀──git pull / fetch──
```

## Everyday workflow

```bash
git switch -c feature/rate-limit       # branch from up-to-date main
git add -p                             # stage hunks deliberately
git commit -m "Add token bucket limiter"
git fetch origin
git rebase origin/main                 # replay your commits on the latest main
git push -u origin feature/rate-limit
```

Useful looking-around commands:

```bash
git status                     # what's changed, what's staged
git diff                       # unstaged changes;  git diff --staged for staged ones
git log --oneline --graph -20  # recent history as a graph
git blame path/to/file         # who last changed each line (and in which commit)
git show <sha>                 # what a commit changed
```

`git add -p` (patch mode) shows each change and asks whether to stage it: the habit that keeps commits focused and stops debug prints sneaking in.

## Merge vs. rebase

- **Merge** preserves history exactly with a merge commit. Safe for shared branches.
- **Rebase** rewrites your commits on top of a new base for a linear history. Great for local/feature branches; never rebase commits others have already based work on (unless coordinated).
- **Squash merge** collapses a PR into one commit on main — clean history, loses intermediate steps.

Interactive cleanup before review: `git rebase -i origin/main` to reorder, squash fixups and reword messages.

```text
merge:   A ── B ── C ──────── M      (M has parents C and E; history shows the branch)
                \           /
                 D ─────── E

rebase:  A ── B ── C ── D′ ── E′     (linear; D′ and E′ are new commits with new hashes)
```

**The golden rule of rebasing**: don't rebase commits that other people already have. Their copies still point to the old commits, and the histories diverge. If you must rewrite a pushed branch that only you use, push with `git push --force-with-lease`, which refuses to overwrite work you haven't seen.

### Resolving merge conflicts

A conflict happens when two branches changed the same lines. Git marks the file:

```text
<<<<<<< HEAD
timeout = 30
=======
timeout = 45
>>>>>>> feature/slow-clients
```

Edit the file to the correct combined result (not just "pick mine"), remove the markers, run the tests, then `git add` the file and continue (`git commit` for a merge, `git rebase --continue` for a rebase). Conflicts in generated files (lockfiles, compiled assets) are usually resolved by regenerating them.

## Branching strategies

| Strategy | How | Suits |
|---|---|---|
| Trunk-based development | short-lived branches (hours to a couple of days) merged to `main` often, unfinished work hidden behind feature flags | continuous delivery; most modern teams |
| GitHub flow | branch → PR → review → merge to `main` → deploy | web apps and services |
| Git flow | long-lived `develop` and release branches | versioned software with scheduled releases |

Long-lived branches drift away from `main` and produce painful merges; small, frequent merges keep integration easy.

## Good commits

- Small and focused; each builds and passes tests.
- Message: imperative summary (< 72 chars), blank line, *why* in the body.
- Separate refactors from behaviour changes.

```text
Limit login attempts per IP to 10 per 15 minutes

Credential-stuffing traffic last week hit the login endpoint with
~40k attempts/min from a few hundred IPs. Per-account limits alone
didn't help because each IP tried many accounts.

Uses the existing token-bucket limiter; returns 429 with Retry-After.
```

The summary says *what*; the body says *why*, which is the part the diff can't show. Good history makes `git blame` and `git bisect` genuinely useful months later.

## Pull requests that get good reviews

- **Small** (a few hundred lines at most) and single-purpose.
- Description: what, why, how to test, risks, screenshots for UI.
- Self-review the diff before requesting review.
- Include tests; call out anything you're unsure about.

A useful PR description template:

```text
What: Add per-IP rate limiting to POST /login.
Why: Credential stuffing (incident #482). Per-account limits weren't enough.
How: Token bucket in Redis, 10 req / 15 min per IP; 429 + Retry-After.
Testing: unit tests for the limiter; integration test for the endpoint; tried locally with a loop.
Risks: users behind one corporate NAT share an IP; limit chosen from last month's p99 per-IP traffic.
```

Large changes can be split into a stack of small PRs (refactor first, then the feature), each reviewable on its own.

## Reviewing well

Priorities: **correctness → security → design/maintainability → tests → readability → style** (let linters handle style).

- Ask questions instead of issuing commands ("What happens if `items` is empty?").
- Explain *why* and suggest alternatives.
- Distinguish blocking issues from nits (prefix "nit:").
- Approve when it's good enough and safe; perfection isn't the bar.

Receiving review: assume good intent, respond to every comment, push follow-up commits, and don't take it personally.

A reviewer's checklist:

- Does it do what the description says? Do the tests prove it?
- What happens with empty, huge, duplicate or malicious input? Concurrent requests? A failing dependency?
- Are authorisation checks present on every new endpoint or query?
- Will it be easy to change next month? Are names clear?
- Is anything risky to deploy (migrations, config changes, removed fields)? Is there a rollback plan?

Review promptly: a PR waiting a day blocks its author and invites merge conflicts.

## Useful recovery commands

`git restore <file>` (discard working changes), `git reset --soft HEAD~1` (undo last commit, keep changes), `git revert <sha>` (undo a pushed commit safely), `git reflog` (find lost commits), `git stash` (park work).

| Situation | Command |
|---|---|
| Typo in the last commit message (not pushed) | `git commit --amend` |
| Forgot a file in the last commit (not pushed) | `git add file && git commit --amend --no-edit` |
| Committed to `main` by mistake (not pushed) | `git branch fix-branch && git reset --hard origin/main` |
| Undo a bad commit that's already pushed | `git revert <sha>` (a new commit that reverses it) |
| "I lost my commits after a reset/rebase" | `git reflog`, then `git branch rescue <sha>` |
| Need to switch tasks with uncommitted work | `git stash`, later `git stash pop` |

`git reset --hard` and `git clean -fd` discard uncommitted work permanently; `git status` first.

## Keep secrets out of Git

Never commit passwords, API keys or `.env` files; add them to `.gitignore`. If a secret is committed, consider it leaked: **rotate it immediately**. Removing it from history (with `git filter-repo`) is secondary, because clones and forks may already have it. Secret scanners in CI and pre-commit hooks catch most accidents.

## Going deeper

- **`git worktree`** checks out several branches in separate folders at once.
- **Hooks** (`pre-commit`, `commit-msg`) run linters, formatters and secret scanners automatically.
- **Signed commits** prove who made them; protected branches require reviews and passing CI before merging.
- **Monorepos** keep many projects in one repository, with tooling (code owners, sparse checkout, build caching) to keep it fast.

## In depth: history you can trust and reviews that matter

### How git stores things

Commits are snapshots (trees of blobs) with parent pointers and metadata, identified by hashes; branches and tags are just names pointing at commits. That's why rebasing "rewrites history": it creates new commits with new hashes. `git reflog` records where HEAD has been, so almost nothing is truly lost locally.

### Everyday power tools

```bash
git switch -c feature/invoice-pdf      # new branch
git add -p                             # stage hunks selectively
git commit --fixup <sha>               # mark a fix for an earlier commit
git rebase -i --autosquash main        # fold fixups in before review (local branches only)
git push --force-with-lease            # safe force push of your own branch
git log --oneline --graph --decorate --all
git blame -w -C path/to/file           # ignore whitespace, follow moved code
git worktree add ../hotfix main        # second checkout without stashing
```

### Merge strategies

- **Merge commits** preserve exact history, including branch structure.
- **Squash merges** give one commit per PR on main: clean and easy to revert.
- **Rebase merges** keep individual commits linear.

Teams choose one for consistency. Never rewrite branches others have pulled.

### Writing a good PR

Small and focused (a few hundred lines at most), a description with *why*, *what* and *how it was tested*, screenshots for UI, and notes on risky areas. Separate refactoring from behaviour changes. Use draft PRs for early feedback.

### Reviewing well

1. Understand the goal from the description.
2. Check design and correctness first: edge cases, error handling, concurrency, security, data migrations, backward compatibility.
3. Check tests: do they cover the change and would they fail without it?
4. Then readability; leave formatting to automated tools.
5. Label comments by severity ("blocking", "suggestion", "nit") and explain reasons.

Review within a working day, approve when the change improves the codebase even if it isn't how you'd write it, and pair on large disagreements instead of long comment threads.

### Branching models

Trunk-based development (short-lived branches, frequent merges, feature flags) supports continuous delivery. GitFlow-style long-lived release branches suit products shipped in versions with long support windows.

## Common mistakes

- Giant PRs mixing refactors, formatting and features.
- Commit messages like "fix" and "wip" that explain nothing.
- Force-pushing over a shared branch.
- Resolving conflicts by blindly taking one side.
- Committing secrets, large binaries or generated files.

## Interview tips

- Describe your workflow: small branches, PRs with context, CI, review, merge.
- Explain merge vs rebase and when you'd use each.
- In behavioural rounds, a story about giving or receiving a tough code review lands well.

## Recap

- Commits are snapshots, branches are pointers, reflog is your safety net.
- Rebase local work, merge shared history.
- Small, focused commits and PRs with context.
- Review for correctness first; be specific and kind.
