## How can a reviewer tell what you contributed?

A bullet saying worked on search leaves the reader guessing about your role and the result.

Describe the user problem, your specific change and the evidence it helped. If you measured the result, include the original value and the new one.

## The basics

Your **resume** (CV) has one job: get you an interview. It's read in two very different ways:

1. **A quick scan**, often under a minute, by a recruiter or hiring manager deciding whether to talk to you. They look at titles, companies, the first line of each bullet, and anything that stands out (numbers, recognisable technologies, impact).
2. **A detailed read** by your interviewers, who use it to choose questions. Anything on the page may be asked about in depth.

So a resume must be **skimmable** (the strongest points visible at a glance) and **defensible** (every claim backed by a story you can tell in detail).

It also often passes through an **applicant tracking system (ATS)** first, software that parses resumes into fields and lets recruiters search them. Plain, consistent formatting parses well; complex columns, tables, images and text in headers often don't.

## What an SDE-2 resume must show

Scope (systems and teams you influenced), ownership (things you drove end to end), impact (measured outcomes), and technical depth (stack you can defend in detail).

For earlier-career candidates (students, SDE-1), the same principles apply with different evidence: internships, substantial projects (deployed, with users or measured performance), open-source contributions, competitive programming results, and relevant coursework only if it's distinctive.

## Layout (one page)

```text
Name · email · LinkedIn · GitHub/portfolio · location/work authorisation if relevant
Experience (reverse chronological, 3–5 bullets per recent role)
Projects (only if they add something experience doesn't)
Skills (grouped: languages · backend · data · cloud/tools)
Education
```

No photos, objective statements, or long skill clouds. Consistent formatting; readable as plain text for applicant tracking systems.

One page is the norm up to roughly ten years of experience. If you have more, two pages are acceptable, but the first page must carry the most important content.

### Section order by career stage

| Stage | Order |
|---|---|
| Student / new graduate | Education → Experience (internships) → Projects → Skills |
| 1–3 years | Experience → Projects (if strong) → Skills → Education |
| 3+ years | Experience → Skills → Education (projects only if exceptional) |

## Bullet formula

**Action verb + what you built/changed + scope + measurable result (+ how)**

- ✗ "Responsible for backend services."
- ✓ "Designed and shipped an idempotent payment-retry service handling 2 M transactions/month, eliminating duplicate charges (−98%) and cutting support tickets by 30%."
- ✓ "Led migration of reporting queries to read replicas and materialised views, reducing primary DB CPU from 85% to 40% at peak."

Strong verbs: designed, built, led, migrated, reduced, scaled, automated, mentored, owned.

### Rewriting weak bullets

| Before | After |
|---|---|
| Worked on the checkout page. | Rebuilt the checkout flow in React with server-side validation, cutting payment errors by 40% and lifting completed checkouts 6% (A/B test, 200k sessions). |
| Wrote unit tests. | Raised test coverage of the pricing engine from 35% to 85% and added property-based tests that caught 3 rounding bugs before release. |
| Used Kafka and Redis. | Built an event pipeline (Kafka, Redis) that fans out 50k order events/min to 4 downstream services with at-least-once delivery and idempotent consumers. |
| Helped new team members. | Onboarded and mentored 3 engineers; wrote the service runbook that cut new on-call engineers' time-to-first-fix from days to hours. |
| Personal project: habit tracker. | Pulse — habit-tracking API (FastAPI, PostgreSQL) with row-level authorisation and idempotent check-ins; p95 95 ms at 200 RPS (k6); CI/CD with automated migrations. |

Notice the pattern: each "after" says what was built, with what, at what scale, and what changed because of it.

**When you don't have numbers**: use scope (users, requests, data size, number of teams), before/after states ("replaced a manual weekly process with an automated daily job"), or qualitative but specific outcomes ("adopted by 4 teams"). Approximate honestly ("~30%") if you measured roughly; never invent.

## Projects section

Include a project if it shows something your experience doesn't: a technology the role needs, end-to-end ownership, or deployment and operation. For each: one line on what it is, the stack, and the most impressive engineering or result, plus a link to the code or a live demo. A deployed project with a clear README is worth far more than five tutorial clones.

## Skills section

Group skills and list only what you could discuss for five minutes:

```text
Languages:  Java, Python, TypeScript, SQL
Backend:    Spring Boot, FastAPI, REST, gRPC
Data:       PostgreSQL, Redis, Kafka, Elasticsearch
Cloud/Ops:  AWS (ECS, RDS, S3), Docker, Terraform, GitHub Actions, Prometheus/Grafana
```

Avoid rating bars ("Python ★★★★☆") and long lists of every tool you've touched once.

## Tailoring

Mirror the job description's priorities: if it emphasises distributed systems, lead with those bullets; if it emphasises product ownership, highlight end-to-end features. Keep a master resume and derive tailored versions.

A practical way to tailor in 15 minutes:

1. Highlight the top five requirements and repeated keywords in the job description.
2. Reorder bullets so those appear first under each role.
3. Swap in bullets from your master resume that match better.
4. Use the job's vocabulary where it's accurate ("event-driven architecture" if that's what you built and what they call it); ATS searches use those words.

## Everything is fair game

Anything on the page may be asked about in depth. Remove technologies you can't discuss for five minutes. Make sure each bullet maps to a story in your STAR bank.

Before an interview, reread your resume and, for each bullet, rehearse: the context, what *you* did, how you did it technically, the result and how it was measured, and what you'd do differently. Those are the follow-ups.

## Formatting that survives ATS and humans

- A single-column layout with standard section headings ("Experience", "Education").
- Real text, not images; standard fonts; no text in headers/footers.
- Consistent dates (`Jan 2024 – Present`) and alignment.
- Bold sparingly, for titles or a key number, not whole sentences.
- Export to PDF, named like `Firstname-Lastname-Resume.pdf`.

## Review checklist

- Every bullet has a result or clear scope.
- No unexplained acronyms or internal project names.
- Dates and titles consistent; no typos (ask your partner to read it aloud).
- Exported as PDF with a sensible filename.

More:

- Most important information in the top third of the page.
- Each bullet one to two lines; no paragraphs.
- Links work (GitHub, portfolio, live demo).
- Gaps or short stints don't need hiding; be ready to explain them briefly and positively.
- Have two people review it: one technical (are the claims credible?) and one non-technical (is it clear?).

## Beyond the resume

- **LinkedIn** should match the resume (titles and dates), with a headline that says what you do.
- **GitHub**: pin your best two or three repositories with good READMEs; recruiters do click.
- **Referrals** dramatically increase the chance a resume gets read; ask people who know your work, and give them a short summary to forward.

## In depth: writing bullets that get interviews

### The formula

**Action verb + what you built or changed + how (technologies, approach) + measurable result.**

| Weak | Strong |
| --- | --- |
| Worked on the backend of an e-commerce site | Built order and payment APIs in Node.js and Postgres handling 3 k orders/day, with idempotent retries that eliminated duplicate charges |
| Responsible for improving performance | Cut p95 search latency from 1.2 s to 140 ms by adding trigram indexes and Redis caching |
| Helped with testing | Added integration tests with Testcontainers raising coverage from 35% to 80% and catching 4 regressions before release |
| Made a chat app | Designed a WebSocket chat service supporting 2 k concurrent users with message ordering and offline sync |

If you lack production numbers, use honest proxies: load-test results, test coverage, users of a student project, time saved for a team.

### Layout

One page early in your career, single column, standard headings (Experience, Projects, Skills, Education), consistent dates, PDF, readable font. ATS parsers struggle with tables, columns, images and icons.

### Tailoring

For each application, reorder bullets and projects to match the job description, and use its terminology where it's truthful. Keep a master resume with every bullet and assemble versions from it.

### Skills section

Group by category (Languages, Backend, Data, Cloud/DevOps), list only what you can discuss in an interview, and put the strongest first. Link GitHub (with pinned, documented repositories) and LinkedIn.

### Final checks

Spelling and grammar, consistent tense (past for previous roles), no first-person pronouns, no photos or personal details beyond what's standard where you're applying, and a filename like `firstname-lastname-resume.pdf`.

## Common mistakes

- Duties ("responsible for…") instead of achievements.
- Technologies listed that you can't discuss.
- Two-column templates that ATS parses into nonsense.
- The same resume sent for every role.
- Spelling mistakes in technology names (Javascript, Postgress, Kubernetis).

## Recap

- One page; impact-first bullets with scope and numbers.
- Skimmable for the 30-second scan, defensible for the deep interview.
- Tailor per role; keep a master copy.
- Only list what you can defend in depth.
