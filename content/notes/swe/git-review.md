## Git mental model

Commits are snapshots linked to parents; branches are movable pointers to commits; `HEAD` points to what you have checked out. Most "scary" operations just move pointers — and `git reflog` can find lost commits for a while.

## Everyday workflow

```bash
git switch -c feature/rate-limit       # branch from up-to-date main
git add -p                             # stage hunks deliberately
git commit -m "Add token bucket limiter"
git fetch origin
git rebase origin/main                 # replay your commits on the latest main
git push -u origin feature/rate-limit
```

## Merge vs. rebase

- **Merge** preserves history exactly with a merge commit. Safe for shared branches.
- **Rebase** rewrites your commits on top of a new base for a linear history. Great for local/feature branches; never rebase commits others have already based work on (unless coordinated).
- **Squash merge** collapses a PR into one commit on main — clean history, loses intermediate steps.

Interactive cleanup before review: `git rebase -i origin/main` to reorder, squash fixups and reword messages.

## Good commits

- Small and focused; each builds and passes tests.
- Message: imperative summary (< 72 chars), blank line, *why* in the body.
- Separate refactors from behaviour changes.

## Pull requests that get good reviews

- **Small** (a few hundred lines at most) and single-purpose.
- Description: what, why, how to test, risks, screenshots for UI.
- Self-review the diff before requesting review.
- Include tests; call out anything you're unsure about.

## Reviewing well

Priorities: **correctness → security → design/maintainability → tests → readability → style** (let linters handle style).

- Ask questions instead of issuing commands ("What happens if `items` is empty?").
- Explain *why* and suggest alternatives.
- Distinguish blocking issues from nits (prefix "nit:").
- Approve when it's good enough and safe; perfection isn't the bar.

Receiving review: assume good intent, respond to every comment, push follow-up commits, and don't take it personally.

## Useful recovery commands

`git restore <file>` (discard working changes), `git reset --soft HEAD~1` (undo last commit, keep changes), `git revert <sha>` (undo a pushed commit safely), `git reflog` (find lost commits), `git stash` (park work).

## Recap

- Rebase local work, merge shared history.
- Small, focused commits and PRs with context.
- Review for correctness first; be specific and kind.
