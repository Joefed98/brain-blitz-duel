# Intro guides

What a player sees before a game: a short guide, one thing at a time, on the real game. It replaced the intro film (2 Jan 2027;
Joe chose treatment A of `docs/design/intro-guides-jan2/`). Five steps, each one idea:

1. **The goal**: what you are trying to do.
2. **The controls**: what your thumb does.
3. **First skill**: the first thing that makes you better.
4. **The score**: where the 200 points are (drawn by the app from the game's own score row).
5. **Master's skill**: what separates a master from a good player. Always last.

A game with very little to it may have four (no "first skill"). Nobody needs sound to follow it.

## Where it shows

`RoundIntro.tsx`. A guide shows when the game has one **on the stamp that is dealt** (`src/lib/guides/index.ts`); otherwise the
older intro is there as it was, so a game re-tuned on another branch never shows a guide of its old rules.

- **A room**: the intro's own 33 s, on the server's clock. Every phone works out its step from that clock, so a late joiner sees
  the same step as everyone else. Taps do nothing. The round's own time is not touched.
- **Alone**: it plays itself. Tap the right or left of the picture, or the arrows, to move; hold to stop it. Ready is always there.
- **Again**: the game's page, How to play, "Show me how".
- **Reduce motion**: one still picture a step, moved by taps.

A board that runs on the real clock (cards, bombs, a race) would run on while the score step is up. Give the last step's first clip
`fresh: true`: it opens again as the score goes, at its recorded moment, whether the player waited or tapped past the score.

Files: `src/lib/guides/` (types, index, the clock), `src/components/guide/` (the view, the film, the change between steps),
`public/guides/<type>.json` (built, fetched when needed), `src/lib/guides/index.data.ts` (built).

A game that is slow to draw its first board opens on a picture of it (`public/guides/<type>.webp`): every 3D game, and any other
whose spec says `poster: true` (only where its first part stands still at its start: a board on the real clock has moved on).

## Redo a game when its stamp changes

A level's pace stamp alone (`paceRev`: its clock and full-speed time) does not put a guide out of date, as with the demos
(`playStamps`, `src/lib/duel/dealSignature.ts`). Rebuild it anyway to show the new clock. When the demo's board has changed, the
game's play stops with what no longer holds ("the 2 has a side to spare"): choose the same lesson's place on the new board.

    bun scripts/guides.ts --stale            which guides are behind
    bun scripts/staged-demos.ts <type>       re-record the demo it is cut from (if that has not been done)
    bun scripts/guides.ts --record <type>    only for a game with its own play in scripts/guides/plays/
    bun scripts/guides.ts <type>             build it again; clips named by caption come along by themselves
    bun scripts/guides/shots.ts <type>       look at it

Ticks, boxes and holds in the spec are about one recording: check each on the new sheet.

## Write one

1. **Read the game.** `bun scripts/guides/brief.ts <type>` prints its recorded clips, its score's parts, its rules and its words.
   Then the review's page, `git show origin/claude/ranked-review-jan2:docs/ranked-review-jan2/games/<type>.md` (ranked games: the
   signature, and what a master does), and the sim or grader for anything you are going to claim.
2. **See the clips.** `bun scripts/guides/look.ts <type> --n=6` films every clip with a ruler in px of the play region.
3. **Write** `scripts/guides/games/<type>.ts` (`scripts/guides/lib.ts` has every field; `breaker`, `curling`, `wavefront`,
   `shikaku`, `swapword` are good ones to copy).
4. **Build** `bun scripts/guides.ts <type>`, then **film** `bun scripts/guides/shots.ts <type>` and look at every frame.

### What makes a good one

- One idea a step. If the words need "and also", it is two ideas: keep the better one.
- The title says what to do, in the fewest words ("Hold, then lift"). The line under it says why or how.
- The words are true of what is on the screen at that moment, and true at every level: no number, time limit or piece that
  changes with the level. Use the game's own names for things.
- The moment the step is about is **big and in the middle of the picture**. Move the camera in (`cam`), stop the picture on it
  (`holds`, 0.9 to 1.9 s) and point at it (`marks`: `ring`, `area`, `say`) when it would be missed in passing. Not every step
  needs a label: a label that says the title again is noise.
- The goal step shows the goal being reached, not the start of a round.
- The master's skill is the move itself, never "be quicker" or "practise". Something a good player doesn't know yet. The bar
  named by `master` is the part of the score it wins.
- It ends where the next begins: take clips in the order they were played where you can, so that the run is carried on
  ("run", "on" in the builder's line) and the picture never leaves the game. Two changes of place in a row feel like a slide show.
- About 19 to 26 s in all. A step is 3.2 to 6 s.

### The limits (the builder refuses what breaks them)

Title 26 characters. Line 76. A score part's words 62. Whole guide 28.5 s. No "…", no dashes as punctuation, curly apostrophes, sentence
case, no exclamation marks. A puzzle's Finish and Speed have their words already.

### The camera

A box `[x, y, w, h]` in px of the play region (the ruler's numbers). On a 375x667 phone the picture is about 335 by 375, so
`[0, y, 390, 430]` fills it at full width. A smaller box goes closer. Keep to one or two moves a step, 400 ms or longer.

### When no clip shows the moment

First look at the whole run: `ticks: [from, to]` plays any stretch of an arcade recording (`look.ts <type> t600-900`), not only
its clips. If it is not there, record it: a play in `scripts/guides/plays/<type>.ts` (six to copy), on the same example as the
demo, then `--record`. It can note boxes by name for the camera and the marks.

## Checks

`scripts/guides-check.ts`: every guide against its spec, its stamp, its length and its words; then the guides on the real intro.
