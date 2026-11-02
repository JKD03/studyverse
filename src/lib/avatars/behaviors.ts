import type { BehaviorConfig } from "./types";

// Per-character personality. Clip ids refer to CLIPS in actions.ts; sequences are joined with ">".
const shared = {
  sounds: false as const,
  studyPool: ["read", "nodStudy", "stretchSmall", "read"],
};

export const BEHAVIORS: Record<string, BehaviorConfig> = {
  bunny: {
    ...shared, id: "bunny", personality: "Patient and consistent — wins by showing up every day.",
    moveStyle: "hop", speed: 1.4, idleInterval: [4, 9],
    idlePool: ["earTwitch", "noseWiggle", "hop", "groomPaws", "read", "write", "walkSnack>carrotSnack", "walkDesk>write", "walkRest>napBall", "walkDesk>pickBook>read>putBook"],
    studyPool: ["read", "write", "nodStudy", "stretchSmall"],
    celebrate: "doubleHop", levelUp: "levelUp",
    reactions: { click: ["earsPerk", "hop", "noseWiggle"], hover: "earTwitch", xp: "doubleHop", streak: "doubleHop", inactive: "sleep", studyEnd: "doubleHop" },
    lines: {
      click: ["Hop to it!", "One more carrot — I mean, problem.", "Ears up, let's learn."],
      xp: ["Ooh, XP!", "That's the spirit!"], streak: ["Look at that streak!"], study: ["I'll keep you company."],
      studyEnd: ["Session done! Stretch those legs."], levelUp: ["Level up! *happy hops*"], welcome: ["Welcome back!"],
    },
  },
  cat: {
    ...shared, id: "cat", personality: "Curious and quick; pounces on patterns, naps between sprints.",
    moveStyle: "pad", speed: 1.1, idleInterval: [5, 10],
    idlePool: ["tailSway", "earRotate", "blinkSlow", "groomPaw", "catStretch", "pawTap", "walkDesk>catLoaf", "walkRest>napBall"],
    studyPool: ["catLoaf", "read", "blinkSlow", "tailSway"],
    celebrate: "tailFlick", levelUp: "levelUp",
    reactions: { click: ["blinkSlow", "pawTap", "purr", "unimpressed"], hover: "earRotate", xp: "purr", streak: "tailFlick", inactive: "sleep", studyEnd: "catStretch" },
    lines: {
      click: ["One more problem. Then a nap.", "Purr-fectly reasonable.", "I see you. *slow blink*"],
      xp: ["*purrs*", "Acceptable work."], streak: ["Impressive. For a human."], study: ["I'll guard the keyboard."],
      studyEnd: ["Now we nap?"], levelUp: ["Nine lives, one more level."], welcome: ["Oh, it's you. Good."],
    },
  },
  elephant: {
    ...shared, id: "elephant", personality: "Never forgets a pattern; loves spaced repetition.",
    moveStyle: "lumber", speed: 0.8, idleInterval: [5, 11],
    idlePool: ["trunkCurl", "earFlap", "sway", "lookAround", "trunkRead", "walkCenter>stomp", "walkRest>elephantBreak", "walkDesk>pickBook>read>putBook"],
    studyPool: ["trunkRead", "sway", "nodStudy", "trunkRead"],
    celebrate: "trunkUp", levelUp: "levelUp",
    reactions: { click: ["trunkCurl", "earFlap", "stomp"], hover: "earFlap", xp: "trunkCurl", streak: "trunkUp", inactive: "sleep", studyEnd: "stomp" },
    lines: {
      click: ["Big problems, one step at a time.", "I'll remember this one for you.", "Trunk-ful of ideas!"],
      xp: ["Remembered!", "Into the long-term memory."], streak: ["An elephant never forgets a streak."], study: ["Quiet focus time."],
      studyEnd: ["Stomp-worthy session!"], levelUp: ["Toot toot! Level up!"], welcome: ["Good to see you again."],
    },
  },
  pig: {
    ...shared, id: "pig", personality: "Cheerful and unstoppable; every hard problem is a snack.",
    moveStyle: "trot", speed: 1.2, idleInterval: [4, 9],
    idlePool: ["snoutWiggle", "sniffGround", "tailCurl", "trot", "read", "walkSnack>sniffGround>nibbleSnack", "walkRest>napBall", "walkDesk>pickBook>read>putBook"],
    celebrate: "piggyWiggle", levelUp: "levelUp",
    reactions: { click: ["snoutWiggle", "happyBounce", "tailCurl"], hover: "snoutWiggle", xp: "piggyWiggle", streak: "tinyHop", inactive: "sleep", studyEnd: "piggyWiggle" },
    lines: {
      click: ["Oink! Another one done!", "Snout's up, let's go!", "Is that a snack or a problem?"],
      xp: ["Oink oink!", "Tasty XP."], streak: ["Look at us go!"], study: ["Snout down, focus on."],
      studyEnd: ["Happy wiggle time!"], levelUp: ["Level up! *wiggle wiggle*"], welcome: ["Oink! Hi!"],
    },
  },
  hamster_white: {
    ...shared, id: "hamster_white", personality: "Tiny paws, big focus — runs the focus wheel one session at a time.",
    moveStyle: "scurry", speed: 1.8, idleInterval: [3.5, 8],
    idlePool: ["sniffAir", "cheekPuff", "standLook", "washFace", "scurry", "read", "walkSnack>nibbleSeed>storeSeed", "walkRest>napBall"],
    studyPool: ["read", "nodStudy", "sniffAir", "read"],
    celebrate: "tinyScurry", levelUp: "levelUp",
    reactions: { click: ["cheekPuff", "standLook", "sniffAir", "nibbleSeed"], hover: "sniffAir", xp: "excitedWiggle", streak: "tinyScurry", inactive: "sleep", studyEnd: "excitedWiggle" },
    lines: {
      click: ["Tiny steps, big progress!", "*sniff sniff* Smells like learning.", "My cheeks are full of ideas."],
      xp: ["Squeak!", "Into the cheek pouch it goes!"], streak: ["Wheel's still spinning!"], study: ["Focus wheel: on."],
      studyEnd: ["Squeak! Well done!"], levelUp: ["Level up! *tiny scurry*"], welcome: ["*sniff* You're back!"],
    },
  },
  hamster_brown: {
    ...shared, id: "hamster_brown", personality: "Stores knowledge in its cheeks; hoards notes, shares the good ones.",
    moveStyle: "scurry", speed: 1.7, idleInterval: [3.5, 8],
    idlePool: ["nibbleSeed>storeSeed", "peek", "scurry", "washFace", "headTilt", "walkSnack>nibbleSeed>storeSeed", "walkDesk>typeLaptop", "walkRest>napBall"],
    studyPool: ["typeLaptop", "read", "nibbleSeed", "typeLaptop"],
    celebrate: "playfulSpin", levelUp: "levelUp",
    reactions: { click: ["headTilt", "cheekPuff", "peek"], hover: "sniffAir", xp: "excitedWiggle", streak: "playfulSpin", inactive: "sleep", studyEnd: "playfulSpin" },
    lines: {
      click: ["Did someone say snacks?", "Saving this one for later.", "Cheeks: full. Brain: fuller."],
      xp: ["Stashed it!", "Munch munch, XP!"], streak: ["Streak snacks for everyone!"], study: ["Nibble, read, repeat."],
      studyEnd: ["Spin time!"], levelUp: ["Level up! *spins*"], welcome: ["Oh! Snack time? No, study time."],
    },
  },
  gojo: {
    ...shared, id: "gojo", personality: "Unbothered confidence; treats limits as suggestions.",
    moveStyle: "glide", speed: 1, idleInterval: [5, 10],
    idlePool: ["adjustBlindfold", "confidentTilt", "orbHint", "crossArms", "confidentRead", "walkCenter>crossArms"],
    studyPool: ["confidentRead", "read", "crossArms", "confidentRead"],
    celebrate: "hollowPurple", levelUp: "hollowPurple",
    reactions: { click: ["smirk", "confidentTilt", "adjustBlindfold"], hover: "smirk", xp: "smirk", streak: "hollowPurple", inactive: "sitRest", studyEnd: "orbHint" },
    lines: {
      click: ["That was easy.", "Relax. You've got this.", "Throughout heaven and earth, you study."],
      xp: ["Obviously.", "Nice. Not that I doubted it."], streak: ["Strongest streak, huh?"], study: ["Infinity mode: focus."],
      studyEnd: ["Told you it was easy."], levelUp: ["Now we're talking."], welcome: ["Yo."],
    },
  },
  yuji: {
    ...shared, id: "yuji", personality: "Big heart, bigger stamina — never skips graph day.",
    moveStyle: "bounce", speed: 1.4, idleInterval: [4, 8],
    idlePool: ["bounceFeet", "shadowbox", "armStretch", "lookAround", "read", "walkCenter>shadowbox", "walkDesk>write", "walkDesk>pickBook>read>putBook"],
    celebrate: "fistPump", levelUp: "levelUp",
    reactions: { click: ["wave", "bounceFeet", "fistPump"], hover: "wave", xp: "fistPump", streak: "fistPump", inactive: "sitRest", studyEnd: "armStretch" },
    lines: {
      click: ["Let's keep going!", "One more rep!", "We got this!"],
      xp: ["Yeah! Nice one!", "That's how it's done!"], streak: ["Streak's on fire!"], study: ["Focus mode, let's go!"],
      studyEnd: ["Great session! High five!"], levelUp: ["LEVEL UP! Let's go!"], welcome: ["Hey! Ready?"],
    },
  },
  ichigo: {
    ...shared, id: "ichigo", personality: "Protective and stubborn; fights every bug to the end.",
    moveStyle: "stride", speed: 1.2, idleInterval: [5, 10],
    idlePool: ["stanceShift", "adjustRobe", "lookHorizon", "swordPose", "write", "walkCenter>stanceShift"],
    studyPool: ["write", "read", "nodStudy", "write"],
    celebrate: "swordFlourish", levelUp: "swordFlourish",
    reactions: { click: ["lookAtUser", "stanceShift", "swordPose"], hover: "lookAtUser", xp: "swordPose", streak: "swordFlourish", inactive: "sitRest", studyEnd: "swordPose" },
    lines: {
      click: ["Stay focused.", "Don't hold back.", "I'll protect this streak."],
      xp: ["Good.", "That's one down."], streak: ["Not stopping now."], study: ["Focus. Bankai later."],
      studyEnd: ["Solid work."], levelUp: ["Getting stronger."], welcome: ["You're late. Let's go."],
    },
  },
  helly: {
    ...shared, id: "helly", personality: "Questions every assumption — especially the requirements.",
    moveStyle: "stride", speed: 1, idleInterval: [5, 11],
    idlePool: ["suspicious", "fidget", "adjustClothes", "glance", "read", "walkDesk>typeLaptop", "walkDesk>pickBook>read>putBook"],
    studyPool: ["typeLaptop", "read", "glance", "typeLaptop"],
    celebrate: "restrainedCheer", levelUp: "restrainedCheer",
    reactions: { click: ["glance", "suspicious", "fidget"], hover: "glance", xp: "restrainedCheer", streak: "restrainedCheer", inactive: "confused", studyEnd: "restrainedCheer" },
    lines: {
      click: ["What exactly are we studying again?", "This data feels… scary.", "Is this work, or is this me?"],
      xp: ["…Okay. That was good.", "A small victory."], streak: ["Consistency. Noted."], study: ["The work is mysterious and important."],
      studyEnd: ["Done. I think?"], levelUp: ["Is this what a bonus feels like?"], welcome: ["You're back. Good."],
    },
  },
};

export const behaviorFor = (id: string | null | undefined): BehaviorConfig => BEHAVIORS[id ?? ""] ?? BEHAVIORS.bunny;
