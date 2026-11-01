## The debugging loop

1. **Reproduce** reliably — the same input, environment and steps. Shrink it to a minimal case.
2. **Observe** — read the error and stack trace carefully; gather logs, metrics, inputs.
3. **Hypothesise** — one specific, testable explanation.
4. **Test** the hypothesis — a print, a breakpoint, a unit test, a changed input.
5. **Fix** the root cause, not the symptom.
6. **Verify** with a regression test that fails without the fix.

Write hypotheses down. Debugging goes wrong when people change many things at once or stop at the first plausible story.

## Techniques

- **Read the stack trace bottom-up and top-down**: where it crashed vs. where your code called in.
- **Binary search the problem space**: comment out halves, bisect inputs, or `git bisect` commit history.
- **Debugger**: breakpoints, conditional breakpoints, watches, stepping into/over, inspecting frames. Faster than print loops for complex state.
- **Targeted logging**: log inputs/outputs at boundaries with IDs, not noise everywhere.
- **Rubber duck**: explaining the code line by line exposes wrong assumptions.
- **Diff against a working version**: config, dependency versions, data.

```bash
git bisect start
git bisect bad                 # current commit is broken
git bisect good v1.4.0         # last known good
# git checks out midpoints; run the test and mark each:
git bisect good   # or: git bisect bad
git bisect reset
```

## Common bug families

| Symptom | Usual suspects |
|---|---|
| Works locally, fails in CI/prod | environment variables, time zones, file paths, missing migrations, concurrency |
| Intermittent / flaky | race conditions, shared test state, time-dependent code, network |
| Off-by-one results | loop bounds, inclusive/exclusive ranges |
| Wrong only for some users | locale, data shape, permissions, feature flags |
| Memory/CPU creep | leaks, unbounded caches, accidental O(n²) |

## Debugging under interview conditions

If your code fails a test case during an interview, trace it by hand on the smallest failing input, narrate what each variable should be, and find where reality diverges. This is a positive signal when done calmly.

## Recap

- Reproduce → observe → hypothesise → test → fix → regression test.
- Bisect inputs and history; use a real debugger.
- Fix root causes and lock them in with tests.
