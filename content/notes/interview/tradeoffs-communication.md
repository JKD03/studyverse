## Is a cache worth adding?

A cache can make a product page fast but show an old stock count. Two engineers can disagree because each cares about a different failure.

Name the requirement first. Compare latency, freshness and complexity under the same workload, then explain when you would change your decision.

## The basics

Almost every engineering decision is a **trade-off**: you gain something and give something up. A cache makes reads faster and data staler; microservices let teams deploy independently and add network failures; a quick manual fix ships today and costs effort every week after. There is rarely a choice with no downside.

Interviewers care about trade-offs because they're the clearest evidence of **engineering judgement**. A junior answer names a technology ("I'd use Kafka"). A senior answer names the problem, the options, what each costs, which one fits *these* constraints, and when that would change.

Communication is how that judgement becomes visible. Two candidates with the same knowledge can score very differently depending on whether their reasoning is structured and easy to follow. This topic covers both: a repeatable way to reason about trade-offs, and habits that make your explanations clear.

## A template for any trade-off

**Options → criteria → choice → cost → when I'd revisit**

> "For storing sessions we could use signed JWTs or server-side sessions in Redis. The criteria were revocation, latency and operational complexity. I chose Redis sessions because we needed instant revocation for compromised accounts; the cost is an extra network hop and a dependency to run. If we went multi-region, I'd revisit this because cross-region session lookups get expensive."

That answer shows you know alternatives, evaluate them deliberately, and understand consequences.

Each part matters:

| Part | Shows | Without it |
|---|---|---|
| Options | you know more than one way | sounds like the only tool you know |
| Criteria | you decide by requirements, not taste | sounds arbitrary |
| Choice | you can commit | sounds indecisive |
| Cost | you understand consequences | sounds naive |
| Revisit | you know the decision depends on context | sounds dogmatic |

### Another worked example

> "For the feed, the options are computing it at read time or precomputing it at write time. The criteria are read latency, write cost and freshness. Reads outnumber writes 100 to 1 and the feed must load in under 200 ms, so I'd precompute: each post is pushed into followers' cached feeds. The cost is write amplification, which becomes extreme for accounts with millions of followers, so for those I'd switch to pulling their posts at read time. If most users followed thousands of accounts, I'd revisit, because merging at read time would get expensive too."

## Common trade-off axes

| Axis | Example |
|---|---|
| Consistency vs. availability/latency | strong reads from the leader vs. stale reads from replicas |
| Simplicity vs. flexibility | one service vs. microservices |
| Performance vs. cost | more cache memory vs. more DB load |
| Time-to-market vs. robustness | ship with a manual step vs. automate first |
| Read cost vs. write cost | denormalised feeds vs. computing at read time |
| Build vs. buy | self-hosted queue vs. managed service |

More that come up often:

| Axis | Example |
|---|---|
| Space vs. time | precomputed lookup tables vs. computing on demand |
| Generality vs. specificity | a configurable rules engine vs. three hard-coded rules |
| Coupling vs. duplication | a shared library vs. copying a small helper into two services |
| Synchronous vs. asynchronous | immediate response with the result vs. 202 + background job |
| Accuracy vs. cost | exact counts vs. approximate (HyperLogLog) |
| Security vs. convenience | short session lifetimes vs. fewer logins |

Noticing which axis a question sits on gives you the criteria to discuss.

### Criteria worth naming

Latency, throughput, cost (money and engineering time), operational burden (on-call, upgrades), correctness and consistency, security, team familiarity, time to deliver, reversibility, and how it evolves. **Reversibility** is underrated: a choice that's easy to undo (a library) deserves less deliberation than one that isn't (a database, a public API shape).

## Explaining at the right depth

Practise each core concept at two levels:

- **Two-minute version**: the problem it solves, the key idea, one example.
- **Ten-minute version**: the mechanism, edge cases, failure modes, alternatives.

Start with the short version and let the interviewer pull you deeper. Watch their reactions; if they look lost, pause and use an example.

Example, "consistent hashing":

```text
two-minute: "When we shard data across N servers with hash % N, adding a server moves almost every key.
Consistent hashing puts servers and keys on a ring; each key goes to the next server clockwise, so adding
a server only moves the keys in its arc, about 1/N. Cache clusters and Cassandra use it."

ten-minute: + virtual nodes for even load, what happens on node failure and replication to the next
nodes on the ring, hot keys, the comparison with fixed logical partitions, and rebalancing in practice.
```

## Signposting and structure

- "There are three reasons — first… second… third…"
- "Let me first give the high-level picture, then go into the storage layer."
- "To summarise: …"

Structure makes you sound organised and makes it easy for the interviewer to take notes.

More techniques:

- **Answer first, then explain** (the "pyramid principle"): "I'd use Postgres. Three reasons: …" rather than building up to the conclusion.
- **Use concrete examples and numbers**: "a user with 10 000 followers" is easier to follow than "a large fan-out case".
- **Draw** whenever structure is involved: a box diagram, a timeline, a table of options vs criteria.
- **Check in** at natural boundaries: "Does that level of detail work, or should I go deeper on X?"
- **Summarise** before moving on, especially after a long explanation.

## Listening and adapting

Communication is two-way. Interviewers give signals: a follow-up question shows what they care about; a hint shows where they want you to go; silence after an answer can mean "go on" or "I'm not convinced", so ask. If they interrupt to redirect, follow the redirect rather than finishing your planned speech. Treat the interviewer as a collaborator designing the system with you, not an examiner to perform at.

## Handling pushback and disagreement

When an interviewer (or colleague) challenges a choice:

1. **Acknowledge** the point genuinely.
2. **Compare** the options on the criteria that matter here.
3. **Decide**: keep your choice with the deciding reason, or change it and say why.

"Good point: replicas would reduce load on the primary. The deciding factor for me is read-your-writes for the user's own profile; replicas lag. I'd route those reads to the primary and everything else to replicas." Changing your mind for a good reason is a strength; changing it without a reason, or never changing it, isn't.

## Handling not knowing

"I haven't used Cassandra in production. From what I understand it partitions by key and favours availability; I'd verify consistency settings before relying on it." Honest + reasoned beats bluffing every time.

Phrases that keep things moving: "I'm not sure, but here's how I'd reason about it…", "I'd want to measure that before deciding; my hypothesis is…", "I don't remember the exact API, but the idea is…".

## Writing it down

Much engineering communication is written: design docs, ADRs, pull request descriptions, incident updates. The same principles apply: lead with the conclusion, state options and criteria, show the costs, keep it short, and use tables and diagrams. A one-page design doc that a colleague can review in ten minutes is more useful than a perfect twenty-page one nobody reads.

## In depth: explaining decisions clearly

### A sentence pattern that works

"Given **[requirement/constraint]**, I'd choose **[option]** because **[benefit]**. The cost is **[downside]**, which is acceptable because **[reason]**. If **[condition changes]**, I'd switch to **[alternative]**."

Example: "Given that feeds can be a few seconds stale but reads must be under 100 ms, I'd precompute feeds with fan-out on write. The cost is heavy writes for accounts with many followers, so above 100 k followers I'd switch those accounts to fan-out on read."

### Trade-off pairs to have ready

Consistency vs availability, latency vs throughput, latency vs cost, simplicity vs flexibility, build vs buy, normalisation vs read speed, synchronous vs asynchronous, monolith vs microservices, SQL vs NoSQL, push vs pull, accuracy vs speed (approximate algorithms), and strong typing vs iteration speed.

### Structuring explanations

Lead with the conclusion, then the reasons, then the details (the pyramid principle). Use a diagram or example. Check understanding ("does that match what you had in mind?") and adjust depth to the listener: an interviewer from infrastructure will want different detail than a product engineer.

### Handling pushback

Listen fully, restate their concern, acknowledge what's valid, and either explain the constraint that led to your choice or adapt the design. Changing your mind for a good reason is a strength; defending a weak choice rigidly is a red flag.

### Uncertainty

Say what you know, what you'd assume, and how you'd validate ("I'd load-test this path at 2× expected peak before committing"). Estimates with ranges are more credible than false precision.

## Common mistakes

- Presenting one option as if no alternatives exist.
- Listing pros and cons without ever deciding.
- Long monologues without checking whether the interviewer is following.
- Jargon without explanation, or explanation pitched far below the audience.
- Bluffing when you don't know.

## Recap

- Options → criteria → choice → cost → revisit.
- Name the axis, then the criteria that decide it here.
- Two depths for every concept; answer first, then explain.
- Signpost, summarise, listen, and be honest about gaps.
