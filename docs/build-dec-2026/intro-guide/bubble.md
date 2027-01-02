# Coral Pop (`bubble`)

> **2 Jan 2027, `bubbleRev` 17 (the earned shots and swinging clusters):** the help and the demo now follow
> `src/lib/duel/instructions.ts` and `scripts/staged-demos/games/bubble.ts`. The demo is 20.6 s in four stages: "Drag to aim, let go to shoot";
> "Big drops and chests fill a seat" (one shot drops 15 and two chests and fills two seats); "Tap a full seat to load its shot" (the
> Torpedo); "Cut one root and the rest swings" (the Mine, then three meet and pop). The swap keeps its line in the help. The rest of this page
> is the 24 December plan, for `bubbleRev` 16. Its two notes for Joe are closed: the seats fill, and the roots swing.

Strategy · 90 s clock · Easy, Normal, Hard, Expert · written for `bubbleRev` 16 and the signed December look

## 1. How to play

**Goal:** Cut the coral roots to free the treasure.

**Intro line:** Drag to aim, let go to shoot.

**Controls**
- Drag up the way you want to shoot, then let go. Drag further for a faster shot on the same path.
- Three of a colour pop when they touch. Pop the bubble on a root and all it holds falls.
- Tap the next bubble to swap it with the one you are about to shoot.

**Score well**
- Aim for the bubbles on the roots. One good shot drops a whole section.
- While you aim, the bubbles that would go light up: warm white pops, pale blue falls.
- Free the chests by cutting what holds them up. Nothing matches a chest.
- The reef comes down as you shoot. Do not let it reach the red rope.

**Scoring:** Bubbles up to 120 for the reef's own bubbles. Treasure 60, 10 for each chest that falls. Shots up to 20 for clearing the reef in few shots. If the run ends early you keep the bubbles and chests.

**Levels**
- Easy: 3 colours, a root for each section, a long aim line, the reef drops every 10 shots.
- Normal: 5 colours, the reef drops every 8 shots.
- Hard: 5 colours, sections that hold each other up, a shorter aim line, every 7 shots.
- Expert: 6 colours, a section with no root of its own, a short aim line, every 7 shots.

**On a computer:** aim with the mouse, or with the arrows or WASD. Space or Enter shoots, X swaps.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: the lights while you aim have new colours.
   - Old: "While you aim, white rings show the bubbles your shot would pop and gold rings what would fall with them."
   - New: "While you aim, the bubbles your shot would pop light up warm white, and those that would fall with them light up pale blue."
2. Out of date: the sixth bubble is a white one with a seahorse.
   - Old: "Expert six colours (the orange seahorse is the sixth)"
   - New: "Expert six colours (the pearl white seahorse is the sixth)"
3. Out of date: the line is a red rope now.
   - Old: "If it reaches the red line the run ends, and you keep the bubbles and chests you have cleared."
   - New: "If it reaches the red rope the run ends, and you keep the bubbles and chests you have cleared."
4. Out of date: the score text gives Normal's shots at every level.
   - Old: "Shots: clear the reef in 20 shots for all of it, falling to 0 at 45, up to 20."
   - New: "Shots: clear the reef in few shots, up to 20. All of it in 16 shots on Easy, 20 Normal, 24 Hard, 26 Expert, falling to 0 at 40, 45, 48 and 48."
5. How line 1: says how to shoot.
   - Old: "Drag to aim; drag further for a faster shot."
   - New: "Drag to aim, further for speed; lift to shoot."

**Checked against:** `src/lib/arcade/bubble.ts`, `src/puzzles/bubble.tsx`; the look branch's `bubbleReef.renderer.ts`. The game deals the rules page's Stage 1 today: no swinging sections and no earned special shots.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Shoot | A thumb drags up towards two bubbles of the loaded colour and the dotted line follows it. It lets go and three pop | Drag to aim, let go to shoot | 5 |
| 2. Swap | The loaded bubble is the wrong colour. The next one is tapped and they change places | Tap the next one to swap | 3 |
| 3. Cut a root | The aim rests on a root's bubbles. They light warm white and the section under them pale blue. The shot goes, and the section falls | Pop a root and its section falls | 5 |
| 4. Treasure | Another root is cut and a chest falls with the section on to the sand | Drop the chests to win them | 4 |

Hard and Expert add: sections that hold each other up. They need no stage of their own.

**Needs:** a new recording on `bubbleRev` 16, in clips. The demo in the app today is on `bubbleRev` 15: the old reef and look, with no roots. Show a thumb mark and its trail, because nothing on the screen says how to aim.

## 3. Rules page lines (`docs/gameplay/games/bubble.md`)

1. Levels: how often the reef drops today, in place of the old figures.
   - Old: "**Trial** · The old starting counts of 75, 86, 110 and 110 reef objects and descent intervals of 10, 8, 5 and 7 shots respectively are comparison values only. Retune the layouts and descent pressure for the new support system."
   - New: "**Trial** · The reef comes down every 10, 8, 7 and 7 shots on Easy, Normal, Hard and Expert. Full shot efficiency takes 16, 20, 24 and 26 shots."
2. At time or failure: the last shot is settled.
   - Old: "**Agreed** · Clear the reef to finish early. Stop on the danger line or expiry. Keep original bubble and rescue credit. Efficiency requires a full clear. Confirm the exact in-flight boundary."
   - New: "**Agreed** · Clear the reef to finish early. Stop on the danger line or expiry. Keep original bubble and rescue credit. Efficiency requires a full clear. A shot in the air at expiry still counts."

## For Joe

1. Three dim seats by the launcher (crown, mine, torpedo) never fill, because the special shots are not built. Recommend hiding them until they are.
2. The rules page gives Normal double roots and swinging sections; the game has neither yet. Recommend keeping the rule for Stage 2 and leaving both out of the game's text until then.
