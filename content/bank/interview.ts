import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// Interview readiness: process, communication, time management, behavioural (STAR) and
// debugging exercises. Open answers are rehearsal prompts with rubrics.
export const interviewBank: Record<string, QuizQuestion[]> = {
  "coding-rounds": [
    ord("E", "Order a strong approach to a 45-minute coding question.", ["Clarify the problem, inputs, constraints and edge cases", "Work an example and state a brute force with its complexity", "Propose an optimised approach and agree on it", "Code it cleanly while narrating", "Test with examples and edge cases; state final complexity"],
      "Interviewers grade communication and process, not just the final code."),
    mc("E", "You're stuck for two minutes. What's the best move?", ["Sit silently", "Think aloud: restate what you know, try a smaller example, consider a known pattern, ask a clarifying question", "Ask for the answer", "Start coding anything"], 1,
      "Visible reasoning lets the interviewer nudge you.", {
        notes: ["Interviewers can't help.", "Correct.", "Too early.", "Without a plan you'll thrash."],
      }),
    ms("M", "Which constraints hint at the expected complexity?", ["n ≤ 20 → exponential/backtracking is fine", "n ≤ 10⁵ → O(n log n) or better", "n ≤ 10⁹ → O(log n) or maths", "n ≤ 10⁵ → O(n²) is expected"], [0, 1, 2],
      "About 10⁸ simple operations per second is a useful rule of thumb.", {
        notes: ["Correct.", "Correct.", "Correct.", "10¹⁰ operations is too slow."],
      }),
    num("M", "With n = 10⁵, roughly how many operations does an O(n²) algorithm do? Give the power of ten.", 10,
      "(10⁵)² = 10¹⁰, far over the ~10⁸ that run in a second, so O(n²) won't pass."),
    txt("M", "What should you always state after writing a solution? Name the two complexities.", ["time and space", "time and space complexity", "space and time"],
      "Time and space complexity, and why."),
    mc("H", "Your solution passes the examples. What's the most valuable next step?", ["Say 'done'", "Dry-run edge cases: empty input, single element, duplicates, negatives, overflow, max size", "Rewrite in another language", "Optimise micro-details"], 1,
      "Edge cases are where bugs and interview points hide.", {
        notes: ["Premature.", "Correct.", "No.", "Not first."],
      }),
    open("M", "Rehearse: explain your approach to Two Sum out loud as you would in an interview (write it as you'd say it).", [
      "Clarifies: unique solution? same element twice? return indices or values?",
      "Mentions the brute force O(n²) first",
      "Explains the hash-map approach: complement lookup in one pass",
      "States O(n) time and O(n) space and the trade-off",
      "Mentions test cases (negatives, duplicates like [3,3])",
    ], "\"Let me confirm: return indices, exactly one solution, can't use the same element twice? A brute force checks all pairs: O(n²). Better: walk the array keeping a map from value to index. For each x, if target − x is in the map, return both indices; otherwise store x. That's one pass, O(n) time, O(n) extra space, trading memory for speed. I'll test with [2,7,11,15] target 9, a duplicate case [3,3] target 6, and negatives.\""),
  ],

  "dsa-mocks": [
    mc("E", "What's the best way to use a timed mock?", ["Look up the answer when stuck", "Simulate real conditions: timer, talking aloud, no hints at first; review honestly afterwards", "Only read solutions", "Skip the review"], 1,
      "The value comes from realistic pressure plus reflection.", {
        notes: ["Defeats the purpose.", "Correct.", "Passive.", "That's where learning happens."],
      }),
    mc("M", "After a failed mock, what's the most useful record to keep?", ["Just the score", "The pattern you missed, why you missed it, and a re-attempt date", "Nothing", "The interviewer's name"], 1,
      "Turning misses into patterns and spaced re-attempts drives improvement.", {
        notes: ["Not actionable.", "Correct.", "No.", "Irrelevant."],
      }),
    ms("M", "Which signals do interviewers score in coding rounds?", ["Problem solving and choice of approach", "Code quality and correctness", "Communication and collaboration", "Typing speed"], [0, 1, 2],
      "Speed matters only insofar as you finish.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not directly."],
      }),
    num("M", "A 45-minute round: 5 min intro, 5 min questions at the end. Two problems share the rest equally. How many minutes per problem?", 17.5,
      "45 − 10 = 35 minutes, split in two = 17.5 minutes each. Pace accordingly.", { tolerance: 0.1 }),
    txt("M", "What's the term for recognising which known technique a new problem maps to?", ["pattern recognition", "patterns", "pattern"],
      "Pattern recognition (two pointers, sliding window, BFS…), built by deliberate practice."),
    mc("H", "You realise mid-way that your approach is O(n²) and too slow. What now?", ["Hide it", "Say so, explain why, and propose the better approach before refactoring, managing the remaining time", "Keep going silently", "Start over without explaining"], 1,
      "Self-correction, communicated clearly, is a positive signal.", {
        notes: ["Interviewers notice.", "Correct.", "Risky.", "Confusing."],
      }),
    open("M", "Reflect on a mock: write a short post-mortem template you'll fill in after each DSA mock.", [
      "Problem, pattern and difficulty",
      "Time to first working idea and to working code",
      "Where you got stuck and why (knowledge gap vs execution)",
      "Bugs found and how (edge case or dry run)",
      "One concrete action and a re-attempt date",
    ], "Template: Problem / pattern / difficulty. Timeline: understood at mm:ss, idea at mm:ss, code at mm:ss. Stuck points: what and why (didn't recognise the pattern? off-by-one? recursion base case?). Bugs and how I found them. Communication: what I'd say differently. Action: one specific drill (e.g. 3 monotonic-stack problems) plus a re-attempt date in 3 days."),
  ],

  "sd-mocks": [
    mc("E", "In a system-design mock, what should the first 5–8 minutes cover?", ["Drawing databases", "Requirements, scale estimates and agreeing on scope with the interviewer", "Writing code", "Technology names"], 1,
      "Designing the wrong system well still fails.", {
        notes: ["Premature.", "Correct.", "No.", "No."],
      }),
    mc("M", "The interviewer asks 'why Cassandra?'. What does a strong answer include?", ["'It's popular'", "The access pattern and scale that fit it, what you give up (joins, strong consistency by default), and the alternative you considered", "'Netflix uses it'", "Its logo"], 1,
      "Every choice should map to requirements and acknowledged trade-offs.", {
        notes: ["Not a reason.", "Correct.", "Appeal to authority.", "No."],
      }),
    ms("M", "Which deep-dive topics do interviewers commonly probe?", ["Data model and partitioning", "Caching and consistency", "Failure handling and bottlenecks", "Your IDE theme"], [0, 1, 2],
      "Prepare depth in at least one area per design.", {
        notes: ["Correct.", "Correct.", "Correct.", "No."],
      }),
    num("M", "Your estimate says 50,000 reads/s and one cache node handles ~100,000 ops/s. With 2× headroom and one spare for failover, how many nodes?", 2,
      "50k × 2 headroom = 100k ops/s → 1 node, +1 spare = 2."),
    txt("M", "What's the term for saying out loud which part you're designing now and why, so the interviewer can redirect you?", ["signposting", "signpost", "narration", "thinking aloud"],
      "Signposting keeps the conversation collaborative and on track."),
    mc("H", "You're at 35 of 45 minutes and haven't discussed failures. What should you do?", ["Keep adding features", "Summarise the design briefly, then cover the top failure modes and mitigations", "Stop talking", "Restart"], 1,
      "Reliability is a core senior signal; prioritise it over extra features.", {
        notes: ["Misses depth.", "Correct.", "No.", "No."],
      }),
    open("H", "Mock prompt: design a 'typeahead / search autocomplete' service. Write your 5-minute requirements and estimates.", [
      "Functional: top-k suggestions per prefix, maybe personalised; latency < 100 ms",
      "Non-functional: high availability, eventual freshness of popularity (hours) acceptable",
      "Scale: queries per second (every keystroke), number of terms, update frequency",
      "Rough storage for the prefix structure; caching hot prefixes",
      "Questions to the interviewer about scope (languages, spelling correction)",
    ], "Functional: as the user types, return the top 5–10 completions for the prefix, ranked by popularity, optionally personalised. Non-functional: p99 < 100 ms, highly available, popularity can lag by hours. Scale: 10M DAU × 20 searches × ~6 keystrokes ≈ 1.2B suggestion requests a day ≈ 14k/s average, ~50k/s peak. ~10M distinct queries; a trie or precomputed prefix → top-k map of a few GB fits in memory per shard. Updates via a daily batch job from query logs. I'd ask about languages, spelling correction and safety filtering."),
  ],

  "machine-coding": [
    mc("E", "In a 90-minute machine-coding round, what should you aim for?", ["Every bonus feature, half-working", "Working core requirements with clean, extensible structure and a few tests", "Perfect UI", "Only a design doc"], 1,
      "Runnable, readable code beats ambitious, broken code.", {
        notes: ["Risky.", "Correct.", "Usually not graded.", "Code is expected."],
      }),
    ord("M", "Order your time in a machine-coding round.", ["Clarify requirements and list entities (5–10 min)", "Sketch classes and interfaces (10 min)", "Implement the core flow end to end", "Add remaining features and validations", "Write a few tests or a demo driver; tidy up"],
      "End-to-end first guarantees something works if time runs out."),
    ms("M", "What do evaluators look for in machine-coding code?", ["Separation of concerns (models, services, strategies)", "Extensibility for likely changes", "Handling invalid input and errors", "Clever one-liners"], [0, 1, 2],
      "Readability beats cleverness.", {
        notes: ["Correct.", "Correct.", "Correct.", "Hurts readability."],
      }),
    txt("M", "What's the name for a main() or test that exercises your classes to show the flow working?", ["driver", "demo driver", "driver program", "harness"],
      "A driver program; even a short one proves the design runs."),
    num("M", "You have 90 minutes and plan: 10 clarify, 15 design, 45 core, 15 extras. How many minutes remain for testing and clean-up?", 5,
      "90 − (10 + 15 + 45 + 15) = 5. Probably too little; trim extras."),
    mc("H", "Requirements change mid-round ('add a new vehicle type'). What shows good design?", ["Rewrite the classes", "It's a new class implementing an existing interface with no changes to core logic (Open/Closed)", "Add another if/else", "Ask to skip it"], 1,
      "That's exactly what the interviewer is testing.", {
        notes: ["Signals rigidity.", "Correct.", "Works but shows rigidity.", "No."],
      }),
    open("M", "In 10 minutes, list the classes and interfaces you'd write for a 'movie ticket booking' machine-coding round.", [
      "Entities: Movie, Theatre/Screen, Show, Seat, Booking, User",
      "Services: ShowService, BookingService (seat locking, confirm, cancel)",
      "Interfaces: PaymentProcessor, PricingStrategy, SeatLockProvider",
      "Concurrency: holding seats with expiry to prevent double booking",
      "Clear boundaries; in-memory repositories behind interfaces",
    ], "Models: Movie, Theatre → Screen → Seat(row, number, type), Show(movie, screen, startTime), Booking(user, show, seats, status, amount). Services: ShowService (list shows), BookingService (lockSeats(show, seats, user) with expiry → confirm(bookingId, payment) → cancel). Interfaces: SeatLockProvider (in-memory with TTL, swappable for Redis), PricingStrategy (seat type, weekend), PaymentProcessor. Repositories behind interfaces with in-memory implementations. Seat locking is atomic per show to prevent double booking."),
  ],

  "project-deep-dive": [
    mc("E", "The interviewer says 'tell me about a project you're proud of'. How do you start?", ["Read your resume aloud", "A 1–2 minute overview: problem, your role, architecture, impact; then let them choose where to dig", "List every technology", "Start with the hardest bug"], 1,
      "A crisp overview invites the deep dive you want.", {
        notes: ["They've read it.", "Correct.", "Context first.", "Too early."],
      }),
    mc("M", "What makes 'I improved performance' credible?", ["Saying it confidently", "Specific numbers, how you measured, what you changed and the trade-offs", "Adjectives", "Mentioning the team"], 1,
      "E.g. 'p99 from 1.2 s to 180 ms by adding a covering index and removing an N+1; measured with k6 at 2k RPS'.", {
        notes: ["Not enough.", "Correct.", "No.", "Clarify your part."],
      }),
    ms("M", "Which follow-ups should you prepare for any project?", ["Why that design over alternatives?", "What broke in production and how you handled it", "What you'd do differently now", "Your manager's salary"], [0, 1, 2],
      "Reflection signals seniority.", {
        notes: ["Correct.", "Correct.", "Correct.", "No."],
      }),
    txt("M", "Which pronoun should dominate when describing your contribution, to make your role clear?", ["I", "i"],
      "'I' for your own actions (while crediting the team), so interviewers can assess you."),
    num("M", "A metric improved from 800 ms to 200 ms. By what percentage did latency drop?", 75, "(800 − 200) / 800 = 75%."),
    mc("H", "You don't know the answer to a deep question about a library your project used. Best response?", ["Bluff", "Say what you know, what you'd check, and reason from first principles", "Change the subject", "Blame a teammate"], 1,
      "Honesty plus reasoning beats a confident wrong answer.", {
        notes: ["Easily exposed.", "Correct.", "Noticed.", "No."],
      }),
    open("M", "Write a 90-second overview of one of your projects using: problem → your role → architecture → hardest challenge → impact.", [
      "States the problem and who it served",
      "Clear personal role and scope",
      "Architecture in one or two sentences with the key components",
      "One hard technical challenge and how it was solved",
      "Quantified impact and what you learned",
    ], "Example: \"Our support team couldn't see order status across three systems (problem). I owned the backend of a unified status service (role). It consumes order events from Kafka, builds a denormalised view in Postgres, and serves it via a cached REST API (architecture). The hard part was out-of-order events, which I solved with per-order version numbers and idempotent upserts (challenge). It cut support lookup time from about 4 minutes to 10 seconds for 200 agents, and taught me to design for replay from day one (impact and learning).\""),
  ],

  resume: [
    mc("E", "Which resume bullet is strongest?", ["Worked on backend services", "Responsible for APIs", "Cut p95 checkout latency 60% (900 → 360 ms) by batching DB writes and adding Redis caching", "Used Java, Spring, Redis"], 2,
      "Action + measurable result + how.", {
        notes: ["Vague.", "Duty, not impact.", "Correct.", "A tech list."],
      }),
    mc("M", "How long should an SDE-2 resume usually be?", ["5 pages", "One page (two at most if experience is extensive)", "Half a page", "As long as possible"], 1,
      "Recruiters skim; prioritise relevant impact.", {
        notes: ["Too long.", "Correct.", "Too thin.", "No."],
      }),
    ms("M", "What helps a resume pass ATS (applicant tracking) and recruiter screens?", ["Standard section headings and simple formatting", "Keywords that genuinely match the role", "Quantified achievements", "Text inside images"], [0, 1, 2],
      "ATS can't read text in images.", {
        notes: ["Correct.", "Correct, if true.", "Correct.", "Unreadable."],
      }),
    txt("M", "Which bullet formula: 'Accomplished [X] as measured by [Y], by doing [Z]'? (Named after a company.)", ["Google XYZ", "XYZ", "XYZ formula", "google formula"],
      "Google's XYZ formula."),
    num("M", "A bullet claims 'reduced costs by $12k/month'. What is that per year in thousands of dollars?", 144, "12 × 12 = 144k."),
    mc("H", "You led a migration but the team did most of the coding. How should the bullet read?", ["Claim you built it all", "Led the migration of X to Y (team of 4): planned rollout, built the dual-write layer, cut over with zero downtime", "Leave it off", "Say 'we did stuff'"], 1,
      "Be accurate about scope and specific about your own contributions.", {
        notes: ["Dishonest; it gets exposed.", "Correct.", "Undersells.", "Vague."],
      }),
    open("M", "Rewrite this weak bullet: 'Worked on improving the search feature.'", [
      "Starts with a strong action verb",
      "States what you specifically did (technique)",
      "Quantifies the result (latency, relevance, adoption)",
      "Under ~2 lines; relevant keywords",
    ], "\"Rebuilt product search on OpenSearch with synonym and typo-tolerant analysers, raising search-to-cart conversion 18% and cutting p95 query latency from 1.1 s to 140 ms.\" Strong verb, specific technique, two quantified outcomes."),
  ],

  "behavioral-star": [
    ord("E", "Order the STAR structure.", ["Situation", "Task", "Action", "Result"], "Spend most of the time on Action (what you did) and end with a measurable Result."),
    mc("M", "In STAR, which part deserves the most time?", ["Situation", "Task", "Action: your specific decisions and steps", "Result only"], 2,
      "Interviewers assess your behaviour; keep the context brief.", {
        notes: ["Keep it short.", "Brief.", "Correct.", "Important, but brief."],
      }),
    ms("M", "Which make a behavioural answer strong?", ["Specific details and your own decisions", "Honest reflection on what you'd do differently", "A clear, ideally quantified, result", "Blaming others for the conflict"], [0, 1, 2],
      "Ownership and reflection are senior signals.", {
        notes: ["Correct.", "Correct.", "Correct.", "Red flag."],
      }),
    txt("M", "Which principle-style questions (e.g. 'Ownership', 'Disagree and commit') are Amazon interviews known for? Name the framework.", ["leadership principles", "Amazon leadership principles", "LPs"],
      "Amazon's Leadership Principles; prepare stories mapped to several of them."),
    num("M", "You prepare 8 stories, each reusable for 3 different question themes. How many theme slots do they cover?", 24, "8 × 3 = 24. Versatile stories reduce preparation."),
    open("M", "Answer with STAR: 'Tell me about a time you disagreed with a teammate on a technical decision.'", [
      "Brief situation and what was at stake",
      "Your position and how you understood theirs (data, not ego)",
      "Actions: proposed criteria, prototype or data, sought input, decided together",
      "Result: outcome, relationship preserved; disagree-and-commit if overruled",
      "Reflection: what you learned",
    ], "S: We were choosing between Kafka and SQS for a new event pipeline; a teammate preferred Kafka. T: I owned delivery and wanted the simplest thing that met requirements. A: Rather than argue, I wrote one page of requirements (throughput, ordering, ops cost), we agreed on criteria, and I prototyped both for a day. The data showed SQS FIFO met our 2k msg/s and ordering needs at a fraction of the ops cost; my teammate's replay concern was valid, so we added an S3 archive. R: We shipped two weeks earlier with no on-call burden. Learning: agree on criteria first and the decision becomes much easier."),
    open("M", "Answer with STAR: 'Tell me about a time you made a mistake in production.'", [
      "Owns the mistake clearly without excuses",
      "Immediate actions: detection, mitigation, communication",
      "Root-cause fix and prevention (tests, automation, process)",
      "Result with impact numbers",
      "Genuine learning",
    ], "S: I shipped a config change that disabled caching for product pages. T: Errors and latency jumped; I was on call. A: I rolled back within 12 minutes, posted updates in the incident channel, and verified recovery. Then I traced it to a misnamed environment variable that passed review, added config schema validation in CI and a canary stage for config deploys, and wrote the blameless postmortem. R: The impact was about 12 minutes of slower pages; since then config validation has caught two similar mistakes. Learning: make mistakes impossible to ship rather than relying on care."),
  ],

  "tradeoffs-communication": [
    mc("E", "When explaining a trade-off, what should you always include?", ["Only the benefits of your choice", "What you gain, what you give up, and when you'd choose the other option", "The most expensive option", "A technology ranking"], 1,
      "Naming the cost shows judgement.", {
        notes: ["One-sided.", "Correct.", "No.", "No."],
      }),
    mc("M", "An interviewer asks a question you don't understand. Best response?", ["Guess", "Restate it in your own words and ask a clarifying question", "Answer a different question", "Stay silent"], 1,
      "Clarifying shows care and prevents wasted time.", {
        notes: ["Risky.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which are classic engineering trade-offs?", ["Consistency vs availability", "Latency vs throughput (batching)", "Normalisation vs read performance", "Correctness vs nothing"], [0, 1, 2],
      "Being fluent in these lets you justify designs quickly.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not a trade-off."],
      }),
    txt("M", "What's the communication technique of stating your conclusion first, then the supporting details?", ["bottom line up front", "BLUF", "answer first", "pyramid principle"],
      "BLUF / the pyramid principle: lead with the answer."),
    num("M", "Batching 100 writes per request raises throughput but adds up to 50 ms waiting for a batch to fill. If each write previously took 5 ms alone, what's the worst-case added latency per write in ms?", 50,
      "A write may wait the full 50 ms for its batch: throughput up, worst-case latency up."),
    mc("H", "How do you explain a technical risk to a non-technical stakeholder?", ["Use jargon to sound expert", "Describe the user or business impact, likelihood and options with costs, in plain language", "Avoid mentioning it", "Send the code"], 1,
      "Translate the risk into impact and decisions they can make.", {
        notes: ["Alienates.", "Correct.", "Unprofessional.", "No."],
      }),
    open("M", "Explain to a product manager why you recommend a 2-week delay to add idempotency to payments.", [
      "Leads with the recommendation and the risk in business terms (double charges)",
      "Likelihood and impact (retries happen; refunds, trust, support cost)",
      "Options: ship now with a mitigation vs delay; costs of each",
      "Clear ask and what you'll deliver",
    ], "\"I recommend a 2-week delay to make payments safe to retry. Right now, if a network timeout makes the app retry, a customer can be charged twice. At our volume, about 0.1% of payments time out, so we'd expect dozens of double charges a week, each costing support time, refunds and trust. Option A: launch now with a manual refund process and accept the risk. Option B: two weeks to add idempotency keys so retries are always safe. I recommend B; if the date is fixed, A with a daily duplicate-charge report is the fallback.\""),
  ],

  "company-prep": [
    mc("E", "What's the most useful research before an interview at a company?", ["Its stock price", "Its products, engineering blog or tech stack, and the role's expectations, to tailor stories and questions", "The CEO's hobbies", "Office snacks"], 1,
      "Relevance makes your answers and questions sharper.", {
        notes: ["Rarely relevant.", "Correct.", "No.", "No."],
      }),
    mc("M", "What's a strong question to ask at the end of an interview?", ["'What does the company do?'", "'What would success look like for this role in the first 6 months?'", "'How much vacation do I get?' (first question)", "'No questions'"], 1,
      "Shows interest in impact; benefits questions are fine later with the recruiter.", {
        notes: ["Shows no research.", "Correct.", "Better with the recruiter.", "A missed chance."],
      }),
    ms("M", "Which help in planning the final 4 weeks before interviews?", ["Mixed timed practice across weak topics", "Mock interviews with feedback", "Rest and sleep before interview days", "Learning a brand-new language from scratch"], [0, 1, 2],
      "Late-stage prep is about consolidation and performance, not new foundations.", {
        notes: ["Correct.", "Correct.", "Correct.", "Too late."],
      }),
    txt("M", "What do you call practising old topics on a schedule so you don't forget them before the interview?", ["spaced repetition", "spaced review", "spaced revision"],
      "Spaced repetition: what the revision quiz does for you."),
    num("M", "Your weekly plan: 10 DSA problems × 40 min, 2 system-design sessions × 90 min, 1 mock × 60 min. How many hours a week is that?", 13,
      "400 + 180 + 60 = 640 min ≈ 10.7 h. Rounded generously with review time, plan about 13 h.", { tolerance: 3 }),
    mc("H", "You have offers from two companies. What's a sound way to compare them?", ["Base salary only", "Total compensation, role scope and growth, team, stability, and learning, weighted by your priorities", "Whichever replied first", "Office location only"], 1,
      "Decide your priorities explicitly before comparing.", {
        notes: ["Too narrow.", "Correct.", "No.", "Too narrow."],
      }),
    open("M", "Build a 2-week revision plan from your weakest three topics (use your assessment results).", [
      "Uses real data: lowest-accuracy topics and due revision questions",
      "Daily mix: one weak-topic drill, one mixed timed set, review of misses",
      "Scheduled mocks and a rest day",
      "Measurable checkpoints (target accuracy, re-test dates)",
      "Adjusts based on results",
    ], "Pull your three lowest-accuracy topics from Assessments (e.g. DP 2-D 45%, graphs 55%, caching 60%). Days 1–5: each morning a topic test on one weak topic plus 2 practice problems; evenings, the revision quiz for due misses. Day 6: mixed interview test plus one system-design mock. Day 7: rest. Week 2: repeat with harder problems and timed challenges, a DSA mock on day 10, then re-take the topic tests on day 13, targeting 75%+. If a topic is still below 60%, go back to its prerequisites."),
  ],
};
