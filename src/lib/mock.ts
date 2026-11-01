export type MockKind = "dsa" | "system_design" | "lld" | "behavioral";

export const MOCK_KINDS: { kind: MockKind; title: string; minutes: number; description: string }[] = [
  { kind: "dsa", title: "DSA coding round", minutes: 45, description: "Two problems you haven't solved independently yet. Talk aloud, code, test." },
  { kind: "system_design", title: "System design", minutes: 45, description: "One open-ended design prompt. Drive requirements → architecture → deep dive → trade-offs." },
  { kind: "lld", title: "Machine coding / LLD", minutes: 60, description: "Design and implement a small system with clean, extensible code." },
  { kind: "behavioral", title: "Behavioural", minutes: 30, description: "Three questions answered with STAR stories." },
];

export const RUBRICS: Record<MockKind, { key: string; label: string; anchor: string }[]> = {
  dsa: [
    { key: "problemSolving", label: "Problem solving", anchor: "1 no viable approach · 4 optimal with sound reasoning" },
    { key: "communication", label: "Communication", anchor: "1 silent/unclear · 4 clear narration, good questions" },
    { key: "codeQuality", label: "Code quality", anchor: "1 buggy/messy · 4 clean and idiomatic" },
    { key: "testing", label: "Testing", anchor: "1 none · 4 proactive tracing and edge cases" },
  ],
  system_design: [
    { key: "requirements", label: "Requirements & scope", anchor: "1 jumped in · 4 crisp functional/non-functional + non-goals" },
    { key: "architecture", label: "Architecture", anchor: "1 vague boxes · 4 coherent with a full request walk-through" },
    { key: "depth", label: "Depth", anchor: "1 surface level · 4 real mechanisms in a deep dive" },
    { key: "tradeoffs", label: "Trade-offs & failure", anchor: "1 none · 4 explicit alternatives, costs and failure modes" },
    { key: "communication", label: "Communication", anchor: "1 passive · 4 drives, checks in, adapts" },
  ],
  lld: [
    { key: "modeling", label: "Modelling", anchor: "1 god classes · 4 cohesive entities and clear responsibilities" },
    { key: "extensibility", label: "Extensibility", anchor: "1 rigid · 4 strategies/interfaces at real axes of change" },
    { key: "codeQuality", label: "Code quality", anchor: "1 messy · 4 readable, validated, tested" },
    { key: "working", label: "Working solution", anchor: "1 doesn't run · 4 core flow demoed end to end" },
  ],
  behavioral: [
    { key: "structure", label: "Structure (STAR)", anchor: "1 rambling · 4 clear situation → action → result" },
    { key: "ownership", label: "Ownership", anchor: "1 'we' only · 4 specific personal actions" },
    { key: "impact", label: "Impact", anchor: "1 vague · 4 measurable outcomes" },
    { key: "reflection", label: "Reflection", anchor: "1 none · 4 honest learnings and changes" },
  ],
};

export const MOCK_TITLE: Record<MockKind, string> = Object.fromEntries(MOCK_KINDS.map((k) => [k.kind, k.title])) as Record<MockKind, string>;
