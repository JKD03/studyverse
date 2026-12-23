// Non-curriculum catalog data: characters, cosmetics, achievements, challenge templates and mock prompts.

export interface AvatarDef {
  id: string;
  name: string;
  collection: "furry" | "small" | "critter";
  tagline: string;
  personality: string;
  palette: Record<string, string>;
  attribution?: string;
}

// The Frakassets Free Pets Pack (sprite sheets in public/pets/<id>.webp), licensed CC BY 4.0:
// the credit "Frakassets" must stay visible in the app (see PetCredit).
export const avatars: AvatarDef[] = [
  { id: "cat", name: "Cat", collection: "furry", tagline: "Curious and quick", personality: "Pounces on new patterns and naps between sprints.", palette: { body: "#f0913a", accent: "#ffe2b8" } },
  { id: "puppy", name: "Puppy", collection: "furry", tagline: "Loyal study buddy", personality: "Fetches the next problem before you ask.", palette: { body: "#d9963f", accent: "#fbe7c6" } },
  { id: "fox", name: "Fox", collection: "furry", tagline: "Spots the trick", personality: "Clever and quick to find the shortcut in a question.", palette: { body: "#d9582a", accent: "#ffe0cc" } },
  { id: "bunny", name: "Bunny", collection: "small", tagline: "Soft ears, steady pace", personality: "Patient and consistent — wins by showing up every day.", palette: { body: "#f1eef6", accent: "#f7c3d4" } },
  { id: "hamster", name: "Hamster", collection: "small", tagline: "Tiny paws, big focus", personality: "Runs the focus wheel one pomodoro at a time.", palette: { body: "#e8b268", accent: "#fbeed8" } },
  { id: "hedgehog", name: "Hedgehog", collection: "small", tagline: "Sharp on edge cases", personality: "Small, prickly and never misses an off-by-one.", palette: { body: "#7d5a3c", accent: "#efd9bf" } },
  { id: "piglet", name: "Piglet", collection: "small", tagline: "Cheerful and unstoppable", personality: "Turns every hard problem into a happy little snack.", palette: { body: "#f4a9bd", accent: "#fde0e8" } },
  { id: "duckling", name: "Duckling", collection: "critter", tagline: "Ducks in a row", personality: "An early bird, first to the morning revision queue.", palette: { body: "#f6cf3a", accent: "#fff1b0" } },
  { id: "frog", name: "Frog", collection: "critter", tagline: "Leaps between topics", personality: "Hops from arrays to graphs without fear.", palette: { body: "#5fb848", accent: "#e1f4d2" } },
  { id: "turtle", name: "Turtle", collection: "critter", tagline: "Slow and steady", personality: "Never rushes, never drops a streak.", palette: { body: "#4f9d4a", accent: "#dcefc9" } },
];

export interface CosmeticDef {
  id: string;
  name: string;
  kind: "accessory" | "tint" | "decor";
  description: string;
  unlockLevel: number;
  value: string;
}

export const cosmetics: CosmeticDef[] = [
  { id: "bow", name: "Ribbon bow", kind: "accessory", description: "A little bow for a fresh start.", unlockLevel: 1, value: "bow" },
  { id: "flower", name: "Daisy", kind: "accessory", description: "A daisy tucked behind the ear.", unlockLevel: 2, value: "flower" },
  { id: "scarf", name: "Cosy scarf", kind: "accessory", description: "For long revision evenings.", unlockLevel: 3, value: "scarf" },
  { id: "glasses", name: "Study glasses", kind: "accessory", description: "Round glasses for serious reading.", unlockLevel: 4, value: "glasses" },
  { id: "headphones", name: "Focus headphones", kind: "accessory", description: "Lo-fi beats not included.", unlockLevel: 5, value: "headphones" },
  { id: "party", name: "Party hat", kind: "accessory", description: "Celebrate a milestone.", unlockLevel: 7, value: "party" },
  { id: "crown", name: "Tiny crown", kind: "accessory", description: "For topic royalty.", unlockLevel: 10, value: "crown" },
  { id: "halo", name: "Starry halo", kind: "accessory", description: "Reserved for the truly dedicated.", unlockLevel: 15, value: "halo" },
  { id: "tint-blush", name: "Blush", kind: "tint", description: "A warm pink glow.", unlockLevel: 1, value: "#f7b6cb" },
  { id: "tint-mint", name: "Mint", kind: "tint", description: "Fresh mint backdrop.", unlockLevel: 3, value: "#bfe8d6" },
  { id: "tint-lavender", name: "Lavender", kind: "tint", description: "Calm lavender backdrop.", unlockLevel: 5, value: "#d9cff7" },
  { id: "tint-sky", name: "Sky", kind: "tint", description: "Clear-sky blue backdrop.", unlockLevel: 6, value: "#c4def7" },
  { id: "tint-gold", name: "Gold", kind: "tint", description: "A golden aura.", unlockLevel: 12, value: "#f6dd9a" },
  // Study-corner decor (rendered by src/components/avatars/scene.tsx).
  { id: "decor-plant", name: "Leafy monstera", kind: "decor", description: "A fuller plant in a cream pot.", unlockLevel: 1, value: "plant" },
  { id: "decor-mug", name: "Cocoa mug", kind: "decor", description: "A warm mug on the desk.", unlockLevel: 2, value: "mug" },
  { id: "decor-books", name: "Book stack", kind: "decor", description: "Well-thumbed books by the wall.", unlockLevel: 2, value: "books" },
  { id: "decor-rug", name: "Pink rug", kind: "decor", description: "Swap the lavender rug for pink.", unlockLevel: 3, value: "rug" },
  { id: "decor-cactus", name: "Desk cactus", kind: "decor", description: "Low maintenance, like a good habit.", unlockLevel: 3, value: "cactus" },
  { id: "decor-wall-lavender", name: "Lavender wallpaper", kind: "decor", description: "A calm lavender wall.", unlockLevel: 4, value: "wall" },
  { id: "decor-lights", name: "Fairy lights", kind: "decor", description: "A string of tiny lights.", unlockLevel: 5, value: "lights" },
  { id: "decor-poster", name: "Star chart", kind: "decor", description: "A night-sky poster above the desk.", unlockLevel: 6, value: "poster" },
  { id: "decor-wall-mint", name: "Mint wallpaper", kind: "decor", description: "A fresh mint wall.", unlockLevel: 8, value: "wall" },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: "practice" | "mastery" | "consistency" | "revision" | "focus" | "interview" | "together";
  xpReward: number;
}

// IDs must match private.check_achievements() in the functions migration.
export const achievements: AchievementDef[] = [
  { id: "first_solve", title: "First steps", description: "Solve your first problem.", icon: "sprout", category: "practice", xpReward: 5 },
  { id: "first_independent", title: "On my own", description: "Solve a problem without hints or solutions.", icon: "star", category: "practice", xpReward: 10 },
  { id: "first_hard", title: "Hard mode", description: "Solve a hard problem independently.", icon: "flame", category: "practice", xpReward: 25 },
  { id: "solves_10", title: "Ten down", description: "Solve 10 different problems.", icon: "check", category: "practice", xpReward: 15 },
  { id: "solves_50", title: "Fifty strong", description: "Solve 50 different problems.", icon: "medal", category: "practice", xpReward: 40 },
  { id: "solves_100", title: "Century", description: "Solve 100 different problems.", icon: "trophy", category: "practice", xpReward: 80 },
  { id: "solves_200", title: "Double century", description: "Solve 200 different problems.", icon: "crown", category: "practice", xpReward: 150 },
  { id: "topic_first_complete", title: "Topic cleared", description: "Complete your first topic.", icon: "flag", category: "mastery", xpReward: 15 },
  { id: "topics_10_complete", title: "Well-rounded", description: "Complete 10 topics.", icon: "map", category: "mastery", xpReward: 60 },
  { id: "topic_first_mastery", title: "Mastery unlocked", description: "Master your first topic.", icon: "gem", category: "mastery", xpReward: 30 },
  { id: "topics_5_mastered", title: "Five-star scholar", description: "Master 5 topics.", icon: "sparkles", category: "mastery", xpReward: 80 },
  { id: "streak_3", title: "Warming up", description: "Reach a 3-day study streak.", icon: "sun", category: "consistency", xpReward: 10 },
  { id: "streak_7", title: "One full week", description: "Reach a 7-day study streak.", icon: "calendar", category: "consistency", xpReward: 30 },
  { id: "streak_30", title: "Habit formed", description: "Reach a 30-day study streak.", icon: "mountain", category: "consistency", xpReward: 120 },
  { id: "revisions_10", title: "Remember me", description: "Complete 10 successful revisions.", icon: "refresh", category: "revision", xpReward: 20 },
  { id: "revisions_50", title: "Long-term memory", description: "Complete 50 successful revisions.", icon: "brain", category: "revision", xpReward: 70 },
  { id: "quiz_perfect", title: "Perfect score", description: "Score 100% on a topic assessment.", icon: "target", category: "mastery", xpReward: 10 },
  { id: "focus_5", title: "In the zone", description: "Complete 5 focus sessions.", icon: "timer", category: "focus", xpReward: 15 },
  { id: "focus_600", title: "Ten focused hours", description: "Log 600 minutes of completed focus sessions.", icon: "hourglass", category: "focus", xpReward: 50 },
  { id: "mock_first", title: "First mock", description: "Complete a mock interview.", icon: "mic", category: "interview", xpReward: 15 },
  { id: "mock_5", title: "Mock regular", description: "Complete 5 mock interviews.", icon: "users", category: "interview", xpReward: 50 },
  { id: "mock_strong", title: "Interview ready-ish", description: "Score 80%+ on a mock (partner score counts first).", icon: "rocket", category: "interview", xpReward: 40 },
  { id: "duo_first", title: "Study buddies", description: "Both of you complete the same topic.", icon: "heart", category: "together", xpReward: 20 },
  { id: "challenge_first", title: "Challenge accepted", description: "Claim a weekly challenge.", icon: "swords", category: "together", xpReward: 15 },
];

export interface ChallengeTemplateDef {
  id: string;
  title: string;
  description: string;
  metric: "solves" | "hard_solves" | "independent_solves" | "revisions" | "focus_minutes" | "quiz_passes" | "active_days";
  target: number;
  scope: "individual" | "shared";
  xpReward: number;
}

export const challengeTemplates: ChallengeTemplateDef[] = [
  { id: "duo-solves", title: "Duo dozen", description: "Solve 12 different problems between the two of you this week.", metric: "solves", target: 12, scope: "shared", xpReward: 60 },
  { id: "duo-focus", title: "Five focused hours together", description: "Log 300 combined minutes of completed focus sessions.", metric: "focus_minutes", target: 300, scope: "shared", xpReward: 60 },
  { id: "duo-quizzes", title: "Assessment pair", description: "Pass 3 topic assessments between you.", metric: "quiz_passes", target: 3, scope: "shared", xpReward: 40 },
  { id: "solo-independent", title: "No peeking", description: "Solve 5 problems independently (no hints, no solutions).", metric: "independent_solves", target: 5, scope: "individual", xpReward: 40 },
  { id: "solo-hard", title: "One hard thing", description: "Solve one hard problem independently.", metric: "hard_solves", target: 1, scope: "individual", xpReward: 50 },
  { id: "solo-revisions", title: "Memory lane", description: "Complete 6 successful revisions.", metric: "revisions", target: 6, scope: "individual", xpReward: 40 },
  { id: "solo-days", title: "Five-day week", description: "Study on 5 different days.", metric: "active_days", target: 5, scope: "individual", xpReward: 30 },
];

export const mockPrompts = {
  system_design: [
    "Design a URL shortener with click analytics.",
    "Design a chat application supporting 1:1 and group messages.",
    "Design a notification service for push, email and SMS.",
    "Design a social media news feed.",
    "Design a file storage and sync service.",
    "Design a distributed rate limiter for a public API.",
    "Design a ride-booking platform.",
    "Design a web crawler that indexes 1 billion pages per month.",
    "Design a leaderboard for a game with 10 million daily players.",
    "Design an online ticket booking system for concerts.",
    "Design a metrics and monitoring system.",
    "Design a collaborative document editor (focus on sync and conflicts).",
  ],
  lld: [
    "Design a parking lot system with pluggable pricing.",
    "Design an elevator system for a 20-floor building with 4 elevators.",
    "Design an expense-sharing app with equal, exact and percentage splits.",
    "Design a notification dispatcher with retries and user preferences.",
    "Design an in-memory rate limiter library.",
    "Design a library management system with holds and fines.",
    "Design a snake-and-ladder game for N players.",
    "Design an in-memory key-value store with TTL and transactions.",
    "Design a vending machine using the State pattern.",
    "Design a movie ticket booking system with seat locking.",
  ],
  behavioral: [
    "Tell me about a time you disagreed with a teammate. What happened?",
    "Describe a project you owned end to end.",
    "Tell me about a mistake you made and how you handled it.",
    "Tell me about a time you had to make a decision with incomplete information.",
    "Describe a time you had to deliver under a tight deadline. What did you cut?",
    "Tell me about a time you influenced a decision without formal authority.",
    "Describe a time you helped a colleague grow.",
    "Tell me about the hardest technical problem you've solved.",
    "Tell me about a time you received critical feedback.",
    "Describe a time you went beyond your assigned work for a user or customer.",
    "Tell me about a production incident you were involved in.",
    "Tell me about a time you simplified a complex system or process.",
    "Describe a situation where priorities changed suddenly.",
    "Tell me about a time you pushed back on a requirement.",
    "What's a technical decision you'd make differently today, and why?",
  ],
};
