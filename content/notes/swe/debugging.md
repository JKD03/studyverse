## Why does checkout fail only on the second attempt?

A fresh run succeeds. Repeating the same action fails. Changing several parts of the code at once may hide the cause.

Reproduce the two calls and compare the state just before each. The first unexpected difference gives you a smaller hypothesis to test.

## The basics

**Debugging** is finding out *why* a program behaves differently from what you expect, and fixing the cause. It's a skill, not luck: experienced engineers debug faster mainly because they follow a disciplined process, not because they guess better.

The mindset shift that matters most: a bug is a **gap between what you believe the code does and what it actually does**. Your job is to find exactly where belief and reality diverge, by observing reality, not by rereading the code and believing it harder.

Three kinds of evidence drive every investigation:

| Evidence | Tells you | Examples |
|---|---|---|
| The error itself | what failed and where | exception type, message, stack trace, status code |
| The state | what the program believed at the time | variable values, inputs, configuration, database rows |
| The history | what changed | recent commits, deploys, dependency upgrades, data changes |

## The debugging loop

1. **Reproduce** reliably — the same input, environment and steps. Shrink it to a minimal case.
2. **Observe** — read the error and stack trace carefully; gather logs, metrics, inputs.
3. **Hypothesise** — one specific, testable explanation.
4. **Test** the hypothesis — a print, a breakpoint, a unit test, a changed input.
5. **Fix** the root cause, not the symptom.
6. **Verify** with a regression test that fails without the fix.

Write hypotheses down. Debugging goes wrong when people change many things at once or stop at the first plausible story.

### Reproducing

A bug you can trigger on demand is half solved. If it only happens in production or "sometimes":

- Capture the exact inputs (request body, user id, feature flags, time, locale) from logs.
- Copy the environment differences: versions, configuration, data volume, concurrency.
- Turn it into an automated test as early as possible, then shrink it: remove inputs and steps until removing anything more makes the bug disappear.

A **minimal reproduction** often makes the cause obvious, and it's what you'd attach to a bug report or a question to another team.

### Reading a stack trace

```text
Traceback (most recent call last):
  File "app/server.py", line 88, in handle_request          ← entry point (framework → your code)
    order = checkout(cart, user)
  File "app/checkout.py", line 41, in checkout
    total = pricing.total(cart)
  File "app/pricing.py", line 17, in total
    return sum(i.price * i.qty for i in cart.items) - cart.discount.amount
AttributeError: 'NoneType' object has no attribute 'amount'  ← what went wrong, at the deepest frame
```

Read the **last line** first (what happened), then the **deepest frame in your code** (where), then walk up to see **how you got there**. Here: `cart.discount` was `None`. The real question is *why* it was `None` (a cart with no discount is valid?), and the fix is in whichever layer's assumption was wrong, not necessarily on line 17.

In Java the order is reversed (the exception and deepest frame at the top, "Caused by:" sections for wrapped exceptions; the root cause is usually the *last* "Caused by").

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

With 1 000 commits between good and bad, bisect needs only about 10 steps (log₂ 1000). `git bisect run ./test.sh` automates it entirely if a script can tell good from bad.

### Using a debugger well

| Feature | Use it for |
|---|---|
| Breakpoint | stop at a line and inspect everything in scope |
| Conditional breakpoint | stop only when `order.id == 4012` (the failing case among thousands) |
| Step over / into / out | follow execution at the right level of detail |
| Watch expressions | track a value as you step |
| Call stack panel | inspect variables in the frames that led here |
| Exception breakpoints | stop the moment an exception is thrown, before it's caught and logged |

Python: `breakpoint()` drops into `pdb` (`n` next, `s` step, `p expr` print, `c` continue). Java/C++/JS: IDE debuggers, or `jdb`/`gdb`/browser DevTools. Remote debugging attaches to a running process in a staging environment.

### Print debugging done right

Prints are fine when they're **targeted**: log the inputs and outputs of the suspect function, with an identifier, on the failing case only. Then remove them (or turn them into proper debug-level logs).

```python
log.debug("pricing.total", extra={"cart_id": cart.id, "items": len(cart.items), "discount": cart.discount})
```

### Checking assumptions

Most bugs hide in something "obviously true". List your assumptions explicitly and verify each one:

- Is this function even being called? (Add a log or breakpoint.)
- Is the input what I think it is? (Print its type and value.)
- Am I running the code I think I'm running? (Stale build, wrong branch, cached module, old container image.)
- Is the configuration what I think? (Print the effective config at startup.)
- Is the data what I think? (Query the actual row.)

## Common bug families

| Symptom | Usual suspects |
|---|---|
| Works locally, fails in CI/prod | environment variables, time zones, file paths, missing migrations, concurrency |
| Intermittent / flaky | race conditions, shared test state, time-dependent code, network |
| Off-by-one results | loop bounds, inclusive/exclusive ranges |
| Wrong only for some users | locale, data shape, permissions, feature flags |
| Memory/CPU creep | leaks, unbounded caches, accidental O(n²) |
| Fails after a dependency upgrade | changed defaults, removed behaviour, transitive version conflicts |
| Wrong around midnight / month end / DST | time zones, date arithmetic, `now()` called twice |
| Garbled text | character encoding (UTF-8 vs Latin-1), normalisation |
| Numbers slightly off | floating point, integer division, rounding order |

### Intermittent bugs

Heisenbugs (bugs that change or vanish when observed) are usually concurrency, timing or uninitialised state. Approaches: run the test in a loop thousands of times, add randomised delays to widen race windows, run with a race detector or sanitiser, and log thread ids and timestamps. Look for shared mutable state and check-then-act sequences (see the LLD concurrency topic).

## Debugging production

You usually can't attach a debugger to production. Instead:

1. Check **dashboards**: when did errors start? Which endpoint, region, version?
2. Correlate with **changes**: deploys, config, feature flags, traffic spikes, provider incidents.
3. Follow one failing request through **logs and traces** using its request/trace id.
4. **Mitigate first** if users are hurting (roll back, disable the flag, scale up), then investigate calmly.

The Projects track's production debugging and incident analysis topics go further.

## Fixing properly

- Fix the **root cause**: "why was `discount` None?" rather than adding `if discount:` everywhere.
- Ask "**where else** does this pattern occur?" and fix the class of bug, not just this instance.
- Add the **regression test** that reproduces the bug; it must fail before the fix and pass after.
- Write a short note in the commit or ticket: symptom, cause, fix. Future you will search for it.

## Debugging under interview conditions

If your code fails a test case during an interview, trace it by hand on the smallest failing input, narrate what each variable should be, and find where reality diverges. This is a positive signal when done calmly.

A compact routine:

1. Pick the smallest input that fails.
2. Write the expected value of each key variable after each step.
3. Execute your code by hand, line by line, comparing actual to expected.
4. The first mismatch is the bug; explain it before changing anything.

## Going deeper

- **Time-travel / record-replay debugging** (rr for Linux, some IDE features) records execution so you can step *backwards* from a crash.
- **Core dumps** capture a crashed native process's memory for post-mortem debugging with gdb.
- **Delta debugging** automates input shrinking: repeatedly remove chunks of a failing input while it still fails.
- **Observability-driven debugging**: high-cardinality structured events (with user id, version, region) let you slice production behaviour to find which subset is failing.

## In depth: a systematic debugging method

### 1. Reproduce and minimise

Get a reliable reproduction, then shrink it: smaller input, fewer steps, fewer components. Delta debugging (repeatedly removing half of the input while the bug persists) automates this. A minimal repro often makes the cause obvious and becomes your regression test.

### 2. Observe before guessing

Read the full error and stack trace (the first frame in *your* code is usually the interesting one). Check logs around the time, recent changes (`git log`, deploy history), configuration and input data. Write down what you expect versus what happens.

### 3. Form a hypothesis and test it cheaply

Use a debugger with conditional breakpoints and watch expressions, targeted logging, or assertions that fail fast at the first wrong state. Change one thing at a time.

### 4. Bisect

Bisect **history** with `git bisect` (automate with `git bisect run ./test.sh`), bisect **input**, bisect **configuration** (turn features off half at a time), and bisect **code** by checking intermediate values halfway through the computation.

```bash
git bisect start
git bisect bad HEAD
git bisect good v2.3.0
git bisect run pytest tests/test_invoice.py -x -q
git bisect reset
```

### 5. Fix the cause, then prevent recurrence

Fix the root cause rather than the symptom, add a test that fails without the fix, and ask whether the same mistake exists elsewhere.

### Hard categories

- **Heisenbugs** (races, timing): stress tests, race detectors, logging with timestamps and thread IDs, record-and-replay debuggers (`rr`).
- **Environment-only bugs**: diff configs, dependency versions, data and permissions between environments.
- **Memory corruption** (native code): AddressSanitizer, Valgrind.
- **Performance bugs**: profile, don't guess.
- **Distributed bugs**: correlation IDs, distributed traces, and clock-aware log merging.

## Common mistakes

- Changing code at random hoping the bug disappears.
- Stopping at the first plausible explanation without testing it.
- Fixing the symptom where it surfaced rather than where it originated.
- Not writing a regression test, so the bug comes back.
- Debugging production by deploying guesses.

## Interview tips

- Narrate: "I expected X here, I'm seeing Y, so the problem is between these two points."
- Use the smallest failing input.
- After fixing, mention the test you'd add.

## Recap

- Reproduce → observe → hypothesise → test → fix → regression test.
- Read stack traces from the error, then the deepest frame in your code.
- Bisect inputs and history; use a real debugger; verify assumptions.
- Fix root causes and lock them in with tests.
