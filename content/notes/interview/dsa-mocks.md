## Why can a familiar problem still take the whole round?

Recognizing a pattern feels quick. Explaining it, coding it and testing it under a timer can expose a different bottleneck.

Run one full round and record where the minutes go. Use the next practice session to target the stage that stalled.

## The basics

A **mock interview** is a practice interview run under realistic conditions: a timer, a problem you haven't seen, someone watching, talking out loud, and feedback afterwards. It trains the part of interviewing that solving problems alone at your desk doesn't: performing under observation and time pressure.

Why it's worth the awkwardness:

| Solo practice | Mock interview |
|---|---|
| unlimited time, pause any time | a clock, and someone waiting |
| silent thinking | must explain while thinking |
| you know which topic you're practising | the pattern must be recognised cold |
| you judge your own solution | an outside view of code, communication and testing |
| no nerves | real nerves, which you learn to manage |

Most candidates who "can solve it at home but freeze in interviews" have done plenty of solo practice and very few mocks. A handful of honest mocks closes that gap faster than another hundred solo problems.

## Why mocks with your partner work

Real interviews add pressure, a stranger watching, and a clock. Practising those conditions — not just problems — is what closes the gap between "I can solve it at home" and "I can solve it in the room". Studyverse's Mock Interview page picks problems you haven't solved independently, times the session, and lets your partner score you.

Being the interviewer is valuable practice too: watching someone else solve a problem shows you how communication, hints and testing look from the other side, and you'll start noticing your own habits.

## Roles

**Candidate**: treat it as real — camera on, talk aloud, no notes, follow the coding-round script.

**Interviewer**:
- Read the problem beforehand and know at least one optimal solution.
- Give the problem, answer clarifying questions, then mostly observe.
- Hints only when the candidate is stuck for a few minutes, smallest hint first ("What's the bottleneck in your brute force?").
- Take timestamped notes against the rubric.
- Stop on time.

### A session timeline (60 minutes, two problems)

```text
00:00  setup: confirm editor, timer, no notes open
00:02  problem 1 given (usually medium)
00:25  problem 1 ends, ready or not
00:27  problem 2 given (medium or a harder follow-up)
00:50  problem 2 ends
00:52  interviewer scores silently against the rubric
00:55  feedback (3 points), candidate logs the session
```

Hard stops matter: real interviews end on time whether you've finished or not, and learning to prioritise a working solution within the time is part of the skill.

### Hint ladder for interviewers

Give the smallest hint that unblocks the candidate, then wait:

1. **Restate the goal** or point at a constraint: "Remember n can be 10⁵."
2. **Ask a guiding question**: "What work does your brute force repeat?"
3. **Suggest a direction**: "Could a hash map help you look that up faster?"
4. **Name the technique**: "This is a prefix sums problem."
5. **Walk through part of the solution** (last resort; note it in the score).

Note every hint in the timestamped notes; the number and level of hints is part of the problem-solving score.

### Interviewer notes that make good feedback

```text
02:30  asked about negatives and empty input ✓
06:00  brute force stated with complexity ✓
09:40  silent for ~3 min, then jumped to coding without stating the approach ✗
14:00  hint level 2 ("what's repeated?") → found prefix sums quickly
22:00  off-by-one in loop bound; found it while tracing ✓
24:30  didn't state final space complexity ✗
```

Timestamps turn vague impressions ("communication could be better") into specific, actionable moments.

## Rubric (scored 1–4 each)

| Criterion | 1 | 4 |
|---|---|---|
| Problem solving | no viable approach | optimal approach found with sound reasoning |
| Communication | silent or unclear | clear narration, good questions, takes hints well |
| Code quality | buggy, messy | clean, idiomatic, modular |
| Testing | no testing | proactive tracing and edge cases |

DSA mocks also record how many of the two problems were solved; your score combines rubric and solved count.

What 2 and 3 look like, to keep scoring consistent:

| Criterion | 2 | 3 |
|---|---|---|
| Problem solving | working but suboptimal, or needed strong hints | optimal with light hints, or near-optimal unaided |
| Communication | explains when asked; long silences | mostly clear; occasional gaps |
| Code quality | works with some mess or duplicated logic | clean with minor issues |
| Testing | tested only when prompted | traced one example unprompted; missed some edge cases |

Score what you saw, not what you think the candidate could do; inflated scores make the readiness report meaningless.

## Feedback format

1. One thing that went well, with the moment it happened.
2. The most important thing to change, with the moment it happened.
3. A specific practice task ("Do three sliding-window problems talking aloud before the next mock").

Keep it to these three. Long lists don't get acted on.

Good feedback is **specific** (a moment, not a trait), **behavioural** (what was done, not what kind of person), and **actionable** (something to practise). "At 09:40 you started coding before saying the approach; next time, say the approach and its complexity and ask if it sounds good" is useful. "Communicate more" is not.

Receiving feedback: listen, take notes, ask clarifying questions, and don't argue the score. Pick the single most important change for the next mock.

## Choosing problems

- Mostly **medium** difficulty, since that's the bulk of real interviews; occasional easy warm-ups and hard stretch problems.
- Problems the candidate **hasn't solved** before (the Mock Interview page filters these).
- A **mix of patterns** across mocks, weighted towards the candidate's weak areas from their practice log.
- For later mocks, include **follow-ups**: "now the input is a stream", "now do it in O(1) space".

## Cadence

One mock per person per week early on; two per week in the final month. Track scores over time — the readiness report weighs partner-reviewed mock scores heavily because they are the closest evidence to a real interview.

What progress looks like: fewer and lower-level hints, earlier pattern recognition, testing without prompting, and steady 3s and 4s on communication. If one criterion stays low for three mocks in a row, make it the explicit focus of the next week's practice.

## Managing nerves

- Use the same routine every time (clarify, examples, brute force…). A script gives your brain something to do when anxiety spikes.
- Breathe and slow down when you notice yourself rushing; a 10-second pause looks thoughtful, not lost.
- If you blank, go back to an example and solve it by hand.
- Remember the interviewer wants you to succeed and is usually more interested in your reasoning than your speed.

## In depth: getting the most out of mock interviews

### A good mock setup

A 45–60 minute slot, an unseen problem chosen by the interviewer (not by you), a shared editor without autocomplete, and camera on. The interviewer stays mostly silent, gives hints only when you're stuck for a few minutes, and takes notes against a rubric.

### Rubric

| Area | Strong signal |
| --- | --- |
| Understanding | clarifies constraints and edge cases before coding |
| Approach | considers multiple ideas, justifies complexity, picks well |
| Coding | correct, readable, modular, few false starts |
| Testing | dry-runs, finds own bugs, covers edge cases |
| Communication | explains reasoning continuously, takes hints well |

Score each 1–4 and write two specific improvements per mock.

### Debrief properly

Within the hour: what slowed you down, which hint unlocked it, which pattern you should have recognised, and one thing to change next time. Re-solve the problem from scratch two days later, then again after a week.

### Progression

Start with topic-labelled practice to learn patterns, then switch to randomised problems so recognising the pattern becomes part of the exercise. Increase difficulty when you solve mediums within 25 minutes consistently. Do two or three mocks a week in the final month, including at least one with a stranger (Pramp, interviewing.io) for realistic pressure.

### Being the interviewer

Interviewing a peer shows you what clear communication looks like from the other side and how quickly unclear explanations lose the listener. Alternate roles.

## Common mistakes

- Treating mocks casually (pausing, looking things up), which removes the pressure they exist to train.
- Interviewers giving big hints too early, or none at all.
- Feedback that's a long list of everything.
- Not logging scores, so improvement (or the lack of it) is invisible.

## Recap

- Simulate the room: clock, talking aloud, no notes.
- Interviewers hint minimally (smallest hint first) and score against a fixed rubric with timestamped notes.
- Three-point, specific feedback, tracked over time.
- Mocks train the performance; solo practice trains the patterns.
