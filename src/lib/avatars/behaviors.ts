// Each pet's personality and what it says in its speech bubbles. What it *does* comes only from its
// sprite sheet (idle, walk, happy, sleep); see src/components/characters/pet-routine.ts.

export interface PetVoice {
  id: string;
  personality: string;
  lines: { click: string[]; xp: string[]; streak: string[]; study: string[]; studyEnd: string[]; levelUp: string[]; welcome: string[] };
}

const v = (id: string, personality: string, click: string[], extra: Partial<PetVoice["lines"]> = {}): PetVoice => ({
  id, personality,
  lines: {
    click, xp: ["Ooh, XP!", "That's the spirit!"], streak: ["Look at that streak!"], study: ["I'll keep you company."],
    studyEnd: ["Session done! Nice focus."], levelUp: ["Level up!"], welcome: ["Welcome back!"], ...extra,
  },
});

export const BEHAVIORS: Record<string, PetVoice> = {
  cat: v("cat", "Curious and quick; pounces on patterns and naps between sprints.", ["Mrrp?", "I was napping. Fine, one problem.", "Pounce on that bug."], { xp: ["Purr-fect.", "Ooh, XP!"] }),
  puppy: v("puppy", "Loyal and eager; fetches the next problem before you ask.", ["Woof! Another one?", "Good human!", "Let's fetch some XP."], { xp: ["Best human ever!", "XP! XP!"] }),
  fox: v("fox", "Clever and quick to spot the trick in a question.", ["There's always a trick.", "Two pointers, I bet.", "Sly move!"], { xp: ["Clever!", "Ooh, XP!"] }),
  bunny: v("bunny", "Patient and consistent — wins by showing up every day.", ["Hop to it!", "One more carrot — I mean, problem.", "Ears up, let's learn."], { levelUp: ["Level up! *happy hops*"] }),
  hamster: v("hamster", "Runs the focus wheel one pomodoro at a time.", ["Squeak!", "Stuffing my cheeks with knowledge.", "One more lap on the wheel."]),
  hedgehog: v("hedgehog", "Small and prickly about edge cases.", ["Mind the edge cases.", "Curl up after this one?", "Sharp thinking!"]),
  piglet: v("piglet", "Cheerful and unstoppable; turns hard problems into snacks.", ["Oink!", "Snack after this problem?", "Happy oinks for progress."]),
  duckling: v("duckling", "An early bird, first to the morning revision queue.", ["Quack!", "Ducks in a row, problems in a queue.", "Tiny steps, every day."], { xp: ["Quack! XP!", "That's the spirit!"] }),
  frog: v("frog", "Leaps between topics without fear.", ["Ribbit!", "Leap to the next one!", "Hop, hop, solved."]),
  turtle: v("turtle", "Slow and steady; never drops a streak.", ["Slow and steady.", "Shell yeah, progress.", "One step at a time."], { streak: ["Slow and steady wins the streak!"] }),
};

export const behaviorFor = (id: string | null | undefined): PetVoice => BEHAVIORS[id ?? ""] ?? BEHAVIORS.bunny;
