## Definition

Refactoring changes the **structure** of code without changing its **behaviour**. Tests are the safety net that lets you prove behaviour didn't change.

## Code smells and their usual refactorings

| Smell | Refactoring |
|---|---|
| Long function | Extract function; introduce explaining variables |
| Large class / many responsibilities | Extract class; move method |
| Duplicated logic | Extract function/module (after the third copy — "rule of three") |
| Long parameter list | Introduce parameter object; pass the whole object |
| Type switches growing per feature | Replace conditional with polymorphism / strategy |
| Feature envy (method uses another class's data) | Move method to that class |
| Shotgun surgery (one change touches many files) | Consolidate responsibility |
| Primitive obsession (`String email` everywhere) | Introduce value object (`Email`) |
| Deep nesting | Guard clauses; extract function |
| Comments explaining confusing code | Rename and restructure so the comment is unnecessary |

## Doing it safely

1. Ensure tests cover the behaviour (add **characterisation tests** for legacy code — record current outputs, even if odd).
2. Take **small steps**; run tests after each.
3. Commit refactors separately from behaviour changes so reviewers can verify them.
4. Use IDE automated refactorings (rename, extract, inline) — they're safer than manual edits.

## Strangler fig for big rewrites

Instead of a big-bang rewrite, route one capability at a time to new code behind a stable interface until the old code can be deleted.

## Quality tooling

- Formatters (Prettier, Black, clang-format) end style debates.
- Linters and static analysis (ESLint, Ruff, SpotBugs, clang-tidy) catch bugs early.
- Type checkers (TypeScript strict, mypy) prevent whole bug classes.
- Run them in CI; fail the build on violations that matter.

## When not to refactor

Right before a deadline in risky code without tests, or code that's about to be deleted. Leave a note and a ticket instead.

## Recap

- Same behaviour, better structure, proven by tests.
- Learn the smell → refactoring map.
- Small steps, separate commits, automated tools.
