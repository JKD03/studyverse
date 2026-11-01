import { yt, ytList, type TrackDef } from "./types";

const practice = { notes: true, quizPct: 65, checklist: true } as const;
const practiceMastery = { quizPct: 80, revisionsPassed: 1 } as const;

export const interviewTrack: TrackDef = {
  id: "interview",
  code: "H",
  title: "Interview Readiness",
  summary: "Timed rounds, mocks, machine coding, project deep dives, resume, behavioural STAR stories and company prep.",
  overview: `Knowing the material is necessary but not sufficient. This track turns knowledge into interview performance:
timed practice, mock interviews with your partner (use the Mock Interview page — your partner can score you),
crisp project stories, and behavioural answers with evidence.

Your readiness report weighs demonstrated performance here — timed mocks and partner reviews — more heavily than course completion.
It is a self-assessment tool, not a prediction of any hiring outcome.`,
  objectives: [
    "Perform consistently in timed coding and design rounds",
    "Tell structured, evidence-based behavioural stories",
    "Present your projects with ownership and trade-offs",
    "Prepare efficiently for specific companies",
  ],
  completionCriteria: "Complete every checklist (including completed mock interviews) and pass each assessment.",
  color: "#f4a7e4",
  icon: "mic",
  topics: [
    {
      id: "coding-rounds", title: "Timed Coding Rounds", hours: 4, completion: practice, mastery: practiceMastery,
      summary: "A repeatable 45-minute approach: clarify, examples, brute force, optimise, code, test, analyse.",
      objectives: ["Follow a consistent problem-solving script", "Communicate while coding", "Test your own code before the interviewer does"],
      checklist: [
        "Solve three medium problems under a 30-minute timer, talking aloud",
        "Record yourself once and note where you went silent or skipped testing",
        "Complete one DSA mock interview on the Mock Interview page",
      ],
      quiz: [
        { q: "Before coding, you should…", options: ["Start typing immediately", "Clarify constraints, walk through examples and agree on an approach", "Ask for the answer", "Optimise prematurely"], answer: 1, why: "Alignment prevents solving the wrong problem.", kind: "concept" },
        { q: "If you're stuck, the best move is…", options: ["Stay silent", "Think aloud, try small examples, and consider a brute force first", "Give up", "Change languages"], answer: 1, why: "Interviewers can help only if they follow your thinking.", kind: "scenario" },
        { q: "After coding, you should…", options: ["Say 'done'", "Trace a test case, check edge cases and state complexity", "Delete comments", "Ask for feedback only"], answer: 1, why: "Self-testing is a strong signal.", kind: "concept" },
      ],
      resources: [
        yt("Ti5vfu9arXQ", "How to solve a Google coding interview question", "Life at Google", "Google's own walkthrough of a coding interview.", { language: "English", primary: true }),
        yt("1t1_a1BZ04o", "How to NOT Fail a Technical Interview", "Fireship", "Common pitfalls.", { language: "English" }),
      ],
    },
    {
      id: "dsa-mocks", title: "DSA Mock Interviews", hours: 4, prereqs: ["coding-rounds"], completion: practice, mastery: practiceMastery,
      summary: "How to run mocks with your partner: roles, timing, rubrics and useful feedback.",
      objectives: ["Run a realistic mock as interviewer and candidate", "Score with a consistent rubric", "Turn feedback into a practice plan"],
      checklist: [
        "Complete two DSA mocks as the candidate",
        "Act as interviewer once and submit a partner review",
        "Write down one improvement from each mock and practise it",
      ],
      quiz: [
        { q: "As the mock interviewer you should…", options: ["Give the solution after 5 minutes", "Stay mostly quiet, give small hints only when stuck, and take notes against the rubric", "Interrupt constantly", "Skip feedback"], answer: 1, why: "Simulate the real thing.", kind: "scenario" },
        { q: "Useful mock feedback is…", options: ["'Good job'", "Specific moments, what to do differently, rated on the rubric", "Only the final score", "About the language choice"], answer: 1, why: "Actionable and concrete.", kind: "concept" },
        { q: "Why record mock scores over time?", options: ["Vanity", "To see trends and target weak areas with evidence", "It's required", "To compare with strangers"], answer: 1, why: "Readiness is measured by trends.", kind: "explain" },
      ],
      resources: [yt("46dZH7LDbf8", "Mock Google Coding Interview with a Meta Intern", "NeetCode", "Example of a full mock.", { language: "English", primary: true })],
    },
    {
      id: "sd-mocks", title: "System Design Mock Interviews", hours: 4, prereqs: ["dsa-mocks"], completion: practice, mastery: practiceMastery,
      summary: "Running 45-minute design mocks, interviewer prompts, and evaluating depth and trade-offs.",
      objectives: ["Drive a full design mock", "Handle interviewer pushback", "Evaluate a design against a rubric"],
      checklist: [
        "Complete two system design mocks on the Mock Interview page",
        "Review one of your partner's design mocks",
        "Redo the weakest part of a mock (e.g., estimation or a deep dive) on paper",
      ],
      quiz: [
        { q: "When the interviewer challenges your choice, you should…", options: ["Abandon it immediately", "Discuss the trade-off, consider their point, and adapt if justified", "Argue indefinitely", "Change the topic"], answer: 1, why: "They're probing judgment.", kind: "scenario" },
        { q: "A strong design mock spends most time on…", options: ["Estimation decimals", "Architecture, deep dives and trade-offs", "Drawing icons", "Naming services"], answer: 1, why: "Depth and judgment carry the round.", kind: "concept" },
        { q: "If you run out of time before covering failures…", options: ["Say nothing", "Briefly list the main failure modes and mitigations", "Ask for 30 more minutes", "Skip it"], answer: 1, why: "Show awareness even briefly.", kind: "scenario" },
      ],
      resources: [
        yt("QBHTbtWSECg", "System Design Mock Interview: Design Leetcode ft. Ex Google Engineer", "Anubhav Sethi", "Full design mock example.", { primary: true }),
        yt("07BVxmVFDGY", "System Design Interview: TikTok architecture with @sudocode", "Gaurav Sen", "Design mock example.", { language: "English" }),
      ],
    },
    {
      id: "machine-coding", title: "Machine-Coding Rounds", hours: 4, prereqs: ["coding-rounds"], completion: practice, mastery: practiceMastery,
      summary: "Delivering working, extensible code in 60–90 minutes: scoping, structure, time-boxing and demoing.",
      objectives: ["Scope to a demoable core quickly", "Structure code for extensibility", "Demo and explain extension points"],
      checklist: [
        "Complete two LLD exercises from Track C within 90 minutes each",
        "Complete one LLD mock interview on the Mock Interview page",
        "Prepare a reusable project skeleton (models, services, tests) in your language",
      ],
      quiz: [
        { q: "With 15 minutes left and features remaining, you should…", options: ["Start a new feature", "Make the core flow run end to end and demo it", "Refactor everything", "Write documentation"], answer: 1, why: "Working code beats half-built features.", kind: "scenario" },
        { q: "Machine-coding interviewers mainly look for…", options: ["Clever one-liners", "Working, readable, extensible code with sensible structure", "Maximum classes", "Framework knowledge"], answer: 1, why: "Production-like code under time pressure.", kind: "concept" },
        { q: "In-memory storage in a machine-coding round is…", options: ["Unacceptable", "Usually fine, behind a repository interface you can swap later", "Required to be a database", "Discouraged"], answer: 1, why: "Show the seam, keep it simple.", kind: "concept" },
      ],
      resources: [ytList("PL6W8uoQQ2c61X_9e6Net0WdYZidm7zooW", "Low Level Design from Basics to Advanced", "Concept && Coding - by Shrayansh", "LLD and machine-coding practice.", { language: "Hindi", primary: true })],
    },
    {
      id: "project-deep-dive", title: "Project Deep Dives", hours: 3, completion: practice, mastery: practiceMastery,
      summary: "Presenting a project: context, your role, architecture, hard problems, trade-offs, results and lessons.",
      objectives: ["Tell a project story in 5 minutes and go deep for 20", "Quantify impact honestly", "Handle 'what would you change?'"],
      checklist: [
        "Write a one-page brief for your strongest project (problem, role, architecture, impact)",
        "Draw its architecture from memory in under 5 minutes",
        "Prepare answers for: hardest bug, biggest trade-off, what you'd change, how it failed",
        "Present it to your partner and ask them to probe for 20 minutes",
      ],
      quiz: [
        { q: "In a deep dive, interviewers most want to hear…", options: ["The team's work as 'we' throughout", "Your specific decisions, trade-offs and ownership", "Only the tech stack", "The company's revenue"], answer: 1, why: "Say 'I' for what you did.", kind: "concept" },
        { q: "If you don't know a detail they ask about…", options: ["Invent a number", "Say so honestly and explain how you'd find out", "Change the subject", "Blame a teammate"], answer: 1, why: "Credibility matters more than completeness.", kind: "scenario" },
        { q: "Impact is most convincing when…", options: ["Vague ('made it better')", "Quantified with the metric, baseline and result", "Exaggerated", "Omitted"], answer: 1, why: "E.g., p99 1.2 s → 300 ms.", kind: "concept" },
      ],
      resources: [yt("_higfXfhjdo", "Everything You NEED to KNOW About Web Applications", "ByteByteGo", "Vocabulary for describing architectures.", { language: "English", primary: true })],
    },
    {
      id: "resume", title: "Resume Preparation", hours: 2, completion: practice, mastery: practiceMastery,
      summary: "A one-page SDE-2 resume: impact bullets, ownership, scope, and tailoring per role.",
      objectives: ["Write impact-first bullets", "Show scope and ownership appropriate to SDE-2", "Tailor to a job description"],
      checklist: [
        "Rewrite every bullet as action + scope + measurable result",
        "Ask your partner to review it and mark anything vague",
        "Tailor one version to a specific job description",
      ],
      quiz: [
        { q: "Which bullet is strongest?", options: ["Worked on the payments service", "Responsible for APIs", "Led migration of payments to idempotent APIs, cutting duplicate charges by 98% across 2M monthly transactions", "Used Java and Spring"], answer: 2, why: "Action, scope and measurable result.", kind: "scenario" },
        { q: "For an experienced engineer, a resume should usually be…", options: ["5 pages", "1 page (2 at most for long careers), most relevant first", "Only a skills list", "A cover letter"], answer: 1, why: "Recruiters skim quickly.", kind: "concept" },
        { q: "Listing every technology you've touched…", options: ["Shows breadth", "Dilutes signal; list what you can discuss in depth", "Is required", "Helps ATS always"], answer: 1, why: "Anything listed is fair game in interviews.", kind: "explain" },
      ],
      resources: [yt("fD0E57QYSPk", "How to make a Dev resume that actually gets you hired", "Anthony Sistilli", "Developer resume guidance.", { language: "English", primary: true })],
    },
    {
      id: "behavioral-star", title: "Behavioural Interviews & STAR", hours: 4, completion: practice, mastery: practiceMastery,
      summary: "Building a story bank and answering with Situation, Task, Action, Result (+ Learnings).",
      objectives: ["Prepare 8–10 reusable stories", "Answer in STAR within two minutes", "Map stories to common competencies"],
      checklist: [
        "Write eight STAR stories (conflict, failure, leadership, ambiguity, deadline, mentoring, disagreement with a manager, proudest work)",
        "Practise each aloud under two minutes",
        "Complete one behavioural mock on the Mock Interview page",
      ],
      quiz: [
        { q: "The 'A' in STAR should focus on…", options: ["What the team did", "The specific actions you took and why", "The situation again", "The result only"], answer: 1, why: "Interviewers evaluate your behaviour.", kind: "concept" },
        { q: "Asked about a failure, the best answer…", options: ["Claims you've never failed", "Owns a real failure, explains actions and what you learned/changed", "Blames others", "Picks a fake weakness"], answer: 1, why: "Self-awareness and growth.", kind: "scenario" },
        { q: "A good behavioural answer typically lasts…", options: ["10 seconds", "About 1.5–3 minutes, leaving room for follow-ups", "15 minutes", "As long as possible"], answer: 1, why: "Concise and structured.", kind: "concept" },
      ],
      resources: [
        yt("A0tG3dfF1Dg", "STAR Method - The 4 Components of Your Actions", "Jeff H Sipe - Practice Interviews", "Strengthening the Action part of STAR.", { language: "English", primary: true }),
        yt("CVeFeY3jYNo", "How to Use STAR Method - Add Learnings for Greater Success!", "Jeff H Sipe - Practice Interviews", "Adding learnings to STAR.", { language: "English" }),
        ytList("PLePbzYpjlB26uX9QFkjXmrKJ1legeHqQg", "Behavioral Job Interview Questions", "Jeff H Sipe - Practice Interviews", "Common behavioural questions.", { language: "English" }),
      ],
    },
    {
      id: "tradeoffs-communication", title: "Explaining Trade-offs & Communication", hours: 2, completion: practice, mastery: practiceMastery,
      summary: "Structuring technical explanations, comparing options, and adapting to the listener.",
      objectives: ["Compare options with explicit criteria", "Explain a concept at two levels of depth", "Signal structure while talking"],
      checklist: [
        "Explain three trade-offs from your projects using 'options → criteria → choice → cost'",
        "Explain one concept (e.g., consistent hashing) to your partner in 2 minutes, then in 10",
      ],
      quiz: [
        { q: "A clear trade-off explanation includes…", options: ["Only the chosen option", "Options, criteria, the choice, and what you gave up", "Buzzwords", "Vendor names"], answer: 1, why: "Show judgment, not just preference.", kind: "concept" },
        { q: "Signposting ('three reasons: first…') helps because…", options: ["It sounds formal", "Listeners can follow and track your structure", "It's longer", "It avoids questions"], answer: 1, why: "Structure aids comprehension.", kind: "explain" },
        { q: "When an interviewer looks confused, you should…", options: ["Speak faster", "Pause, check understanding and re-explain with an example", "Ignore it", "Move on"], answer: 1, why: "Communication is two-way.", kind: "scenario" },
      ],
      resources: [yt("xbgzl2maQUU", "Algorithms You Should Know Before System Design Interviews", "ByteByteGo", "Material to practise explaining.", { language: "English", primary: true })],
    },
    {
      id: "company-prep", title: "Company-Specific Preparation", hours: 3, prereqs: ["behavioral-star"], completion: practice, mastery: practiceMastery,
      summary: "Researching loops, values (e.g., Amazon Leadership Principles), and building a targeted two-week plan.",
      objectives: ["Research a company's interview loop and values", "Map stories to its values", "Plan focused final preparation"],
      checklist: [
        "Research one target company's interview loop from official sources",
        "Map your STAR stories to its stated values or principles",
        "Write a two-week plan using your weakest topics from the analytics page",
      ],
      quiz: [
        { q: "The most reliable source for a company's interview process is…", options: ["Random forum rumours", "The company's official careers/interview guidance and your recruiter", "Social media memes", "Guessing"], answer: 1, why: "Recruiters often share the loop structure.", kind: "scenario" },
        { q: "For a values-heavy behavioural loop, you should…", options: ["Memorise the values list only", "Prepare multiple stories that demonstrate each value with evidence", "Ignore values", "Use the same story for everything"], answer: 1, why: "Evidence per value.", kind: "concept" },
        { q: "In the final two weeks, prioritise…", options: ["Brand-new hard topics", "Weak-but-common topics, mocks and revision", "Only easy problems", "Nothing"], answer: 1, why: "Highest expected return.", kind: "scenario" },
      ],
      resources: [
        yt("My-2-MyxamQ", "The Leadership Principles Explained by Amazon CEO Andy Jassy | Full Length Video", "Inside Amazon", "Amazon's principles from Amazon itself.", { language: "English", primary: true }),
        yt("6p1m2nCE7jE", "Amazon Behavioral Interview Questions | Leadership Principles Explained", "Aced (formerly Exponent)", "Principles applied to interview answers.", { language: "English" }),
      ],
    },
  ],
};
