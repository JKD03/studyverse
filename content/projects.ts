import { yt, type TrackDef } from "./types";

const project = { notes: true, quizPct: 65, checklist: true } as const;
const projectMastery = { quizPct: 80, revisionsPassed: 1 } as const;

export const projectsTrack: TrackDef = {
  id: "projects",
  code: "G",
  title: "Projects & Production Engineering",
  summary: "Build, ship and operate a real service end to end, then practise production debugging and incident analysis.",
  overview: `Project deep dives are where SDE-2 candidates differentiate themselves: interviewers want ownership, trade-offs, and
evidence that you've operated software in production. This track guides you through one end-to-end service ("Pulse",
a small habit/progress tracking API — or substitute your own idea) and then through debugging and incident exercises.

Every topic has a checklist of concrete deliverables. Keep a short engineering log as you go; it becomes your interview story.`,
  objectives: [
    "Define requirements and record architecture decisions",
    "Build a tested, authenticated, validated API with a real database",
    "Deploy with logging, monitoring and documentation",
    "Investigate production issues and write blameless postmortems",
  ],
  completionCriteria: "Complete every project checklist and pass each assessment.",
  color: "#d7f4a7",
  icon: "rocket",
  topics: [
    {
      id: "project-planning", title: "Requirements & Architecture Decisions", hours: 4, completion: project, mastery: projectMastery,
      summary: "Write a one-page spec, choose a stack and data model, and record decisions as ADRs.",
      objectives: ["Write a concise product/tech spec", "Record decisions with context and consequences", "Scope an MVP ruthlessly"],
      checklist: [
        "Write a one-page spec: problem, users, MVP features, non-goals",
        "List non-functional requirements (latency, availability, data retention, security)",
        "Design the data model and core API endpoints",
        "Write at least two Architecture Decision Records (e.g., database choice, auth approach)",
      ],
      quiz: [
        { q: "An Architecture Decision Record captures…", options: ["Meeting notes", "A decision, its context, options considered and consequences", "Code style", "Sprint velocity"], answer: 1, why: "It explains *why* to future readers.", kind: "concept" },
        { q: "Non-goals in a spec are useful because…", options: ["They pad the document", "They prevent scope creep and align expectations", "They're required by Git", "They speed up CI"], answer: 1, why: "Explicitly saying no is a senior skill.", kind: "explain" },
        { q: "For an MVP, the best database choice is usually…", options: ["The newest NoSQL system", "A boring, well-understood relational database unless needs dictate otherwise", "Multiple databases", "A spreadsheet"], answer: 1, why: "Optimise for velocity and correctness first.", kind: "scenario" },
      ],
      resources: [yt("i7twT3x5yv8", "System Design Interview: A Step-By-Step Guide", "ByteByteGo", "Requirements-first thinking applies to projects too.", { language: "English", primary: true })],
    },
    {
      id: "project-build", title: "Build: API, Auth, Validation & Tests", hours: 12, prereqs: ["project-planning"], completion: project, mastery: projectMastery,
      summary: "Implement the service with migrations, authentication, authorization, validation, error handling and automated tests.",
      objectives: ["Implement a layered API with migrations", "Add authentication and per-resource authorization", "Reach meaningful test coverage of business logic"],
      checklist: [
        "Create the schema with versioned migrations and seed data",
        "Implement CRUD endpoints with input validation and consistent error responses",
        "Add authentication and enforce that users can only access their own resources",
        "Write unit tests for business logic and integration tests for at least two endpoints",
        "Set up linting/formatting and run tests in CI on every push",
      ],
      quiz: [
        { q: "Enforcing 'users only access their own records' must happen…", options: ["In the UI", "On the server for every request (and ideally in the database too)", "In CSS", "In logs"], answer: 1, why: "Never trust the client.", kind: "concept" },
        { q: "Versioned migrations are preferable to editing the schema by hand because…", options: ["They're faster", "They're reproducible, reviewable and apply identically in every environment", "They avoid SQL", "They're optional"], answer: 1, why: "Environments stay in sync.", kind: "concept" },
        { q: "Which deserves the most unit tests?", options: ["Framework boilerplate", "Business rules and edge cases", "Getters", "Third-party libraries"], answer: 1, why: "Test what can break and matters.", kind: "scenario" },
      ],
      resources: [yt("-MTSQjw5DrM", "RESTful APIs in 100 Seconds // Build an API from Scratch with Node.js Express", "Fireship", "Quick API build walkthrough.", { language: "English", primary: true })],
    },
    {
      id: "project-deploy", title: "Deploy, Logging & Monitoring", hours: 6, prereqs: ["project-build"], completion: project, mastery: projectMastery,
      summary: "Containerise or deploy to a platform, manage configuration and secrets, add structured logs, metrics and alerts.",
      objectives: ["Deploy reproducibly with environment-based config", "Add structured logs and request IDs", "Define an SLO and an alert"],
      checklist: [
        "Deploy the service to a cloud platform with environment variables for config and secrets",
        "Add structured logging with request/correlation IDs",
        "Expose health checks and basic metrics (request rate, errors, latency)",
        "Define one SLO and configure an alert for it",
        "Practise a rollback of a bad deploy",
      ],
      quiz: [
        { q: "Configuration that differs between environments should live…", options: ["Hard-coded in source", "In environment variables / config services", "In comments", "In the README only"], answer: 1, why: "The twelve-factor app principle.", kind: "concept" },
        { q: "A readiness probe failing means…", options: ["Restart the container immediately", "Stop sending traffic to this instance until it's ready", "Delete the database", "Nothing"], answer: 1, why: "Liveness restarts; readiness gates traffic.", kind: "concept" },
        { q: "Good alerts fire on…", options: ["Every CPU spike", "User-impacting symptoms like SLO burn rate", "Log volume", "Deploys"], answer: 1, why: "Avoid alert fatigue.", kind: "scenario" },
      ],
      resources: [yt("AWVTKBUnoIg", "Top 5 Most-Used Deployment Strategies", "ByteByteGo", "Deployment strategies.", { language: "English", primary: true })],
    },
    {
      id: "project-docs", title: "Documentation & Performance", hours: 4, prereqs: ["project-deploy"], completion: project, mastery: projectMastery,
      summary: "README, API docs, runbooks, a load test, and one evidence-based performance improvement.",
      objectives: ["Write docs a new teammate can follow", "Load-test a key endpoint", "Make and measure one optimisation"],
      checklist: [
        "Write a README covering setup, architecture and decisions",
        "Publish API documentation (e.g., OpenAPI)",
        "Write a runbook for one likely incident",
        "Load-test a key endpoint and record p50/p95/p99 latency",
        "Make one performance improvement and record before/after numbers",
      ],
      quiz: [
        { q: "A runbook is…", options: ["A fitness plan", "Step-by-step instructions to diagnose and mitigate a known operational issue", "A sprint plan", "A test suite"], answer: 1, why: "It speeds up incident response.", kind: "concept" },
        { q: "Why report p95/p99 rather than just averages?", options: ["They're smaller", "Tail latency reflects the worst user experiences that averages hide", "Tools require it", "No reason"], answer: 1, why: "Averages mask outliers.", kind: "explain" },
        { q: "A credible performance claim includes…", options: ["'It feels faster'", "Before/after measurements under the same conditions", "A screenshot of code", "More servers"], answer: 1, why: "Evidence, not vibes.", kind: "scenario" },
      ],
      resources: [yt("7A70hBrPL4I", "Record and analyze a performance trace #DevToolsTips", "Chrome for Developers", "Measuring performance.", { language: "English", primary: true })],
    },
    {
      id: "prod-debugging", title: "Production Debugging Exercises", hours: 4, prereqs: ["project-deploy"], completion: project, mastery: projectMastery,
      summary: "Scenario drills: latency spikes, memory leaks, error bursts after deploys, and data inconsistencies.",
      objectives: ["Form and test hypotheses from telemetry", "Mitigate before root-causing when users are impacted", "Communicate status during an incident"],
      checklist: [
        "Work through the four scenarios in the notes and write your investigation steps for each",
        "Inject a fault into your own project (slow query, exception) and find it using only logs/metrics",
        "Practise a 'mitigate first' decision: roll back or feature-flag off, then investigate",
      ],
      quiz: [
        { q: "Errors spike right after a deploy. The first action is usually…", options: ["Deep-dive the code for an hour", "Roll back (mitigate), then investigate", "Ignore it", "Scale the database"], answer: 1, why: "Restore service first.", kind: "scenario" },
        { q: "Memory grows steadily until the process restarts every few hours. Likely…", options: ["A memory leak / unbounded cache", "DNS issue", "A slow disk", "TLS expiry"], answer: 0, why: "Take heap snapshots to compare.", kind: "scenario" },
        { q: "p99 latency rose but p50 didn't. A good hypothesis is…", options: ["Everything is slower", "A subset of requests hits a slow path or dependency (or GC pauses)", "DNS for all users", "The CDN is down"], answer: 1, why: "Segment by endpoint, tenant, host.", kind: "scenario" },
      ],
      resources: [yt("XYvQHjWJJTE", "Distributed Tracing in Microservices | System Design", "ByteMonk", "Tracing to locate slow hops.", { language: "English", primary: true })],
    },
    {
      id: "incident-analysis", title: "Incident Analysis & Root-Cause Investigation", hours: 3, prereqs: ["prod-debugging"], completion: project, mastery: projectMastery,
      summary: "Timelines, contributing factors, five whys, blameless postmortems and follow-up actions that stick.",
      objectives: ["Build an incident timeline", "Find contributing factors beyond the trigger", "Write actionable, owned follow-ups"],
      checklist: [
        "Write a blameless postmortem for one of the debugging scenarios (timeline, impact, root cause, contributing factors)",
        "Apply 'five whys' and identify at least one systemic contributing factor",
        "List three follow-up actions with owners and a verification plan",
      ],
      quiz: [
        { q: "A blameless postmortem focuses on…", options: ["Who made the mistake", "Systems and processes that allowed the failure", "Punishment", "Hiding the incident"], answer: 1, why: "People act reasonably given their context.", kind: "concept" },
        { q: "'The engineer ran the wrong command' is better reframed as…", options: ["Engineer error", "Why the tooling allowed a destructive command without safeguards", "Bad luck", "Final root cause"], answer: 1, why: "Look for system fixes.", kind: "explain" },
        { q: "Good follow-up actions are…", options: ["'Be more careful'", "Specific, owned, prioritised and verifiable", "Vague", "Optional"], answer: 1, why: "Otherwise incidents repeat.", kind: "concept" },
      ],
      resources: [yt("ytx6jr2TyxI", "Observability vs Monitoring - Whats the difference?", "Better Stack", "Signals that support incident analysis.", { language: "English", primary: true })],
    },
  ],
};
