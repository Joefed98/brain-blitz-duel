# Building a game's look, finish and performance box (December 2026)

For the 21 category sessions. Read `CLAUDE.md`, `DESIGN.md` and the `AGENTS.md` files first; they override this page. Then
the "Rules for every ..." and "must not miss" sections of `puzzle-finals.md` or `arcade-finals.md`, and your games' entries.

**Stage 1 (this commit) is the contract**: types, the `roundEnd` field, the win and loss table and this page. Nothing a
player sees changes, and a registered finish does not play yet. **Stage 2** adds the working sequence, the box's values, the
cue slots, the placement helpers, the compare tool and the Captain, under the names below. Lines marked (stage 2) are not in
the code yet; their names are fixed, so build against them.

## The round's end

Signed order: play ends, the game's **finish** plays on the play screen, its **performance box** arrives, then today's
answer reveal, unchanged.

| What | Where |
| --- | --- |
| Types and the two builders, `arcadeRoundEnd`, `puzzleRoundEnd` | `src/lib/roundEnd/types.ts` |
| The one field a game fills in | `roundEnd` on its definition, `src/puzzles/<game>.tsx` |
| The live moment a finish draws from: `useRoundEnd(type)` (React), `roundEndNow(type)` (canvas, 3D), `roundEndProgress` | `src/lib/roundEnd/moment.ts` |
| The box's values and behaviour: `usePerformanceBox()` | `src/components/roundEnd/performanceBox.tsx` |
| Lengths | `src/lib/roundEnd/timing.ts` |
| Win and loss, game by game | `src/lib/roundEnd/outcomes.data.ts` |

The definition is already loaded in the game's own chunk (`src/lib/duel/gameModules.ts`) and spread whole by
`registerDefinition`, so there is no second registry and no bare side-effect import. Leave `roundEnd` out and the round ends
exactly as it does today.

### Worked example

```tsx
// src/puzzles/tilt.tsx (an arcade game). Everything here observes: no sim, input log, answer or score is written.
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

// The game's own object, its own layout. The host centres it in the play area; it draws no wrapper, scrim or template.
function TiltBox() {
  const box = usePerformanceBox();
  return (
    <div className="tilt-box" data-still={box.still || undefined}>
      {/* 1. the score, counting up. `text` is always right to draw: a figure, or the app's waiting words. */}
      <strong>{box.score.text}</strong>
      {/* 2. two to four stored parts, in the order given. */}
      {box.parts.map((part) => (
        <p key={part.name}>{part.name} {part.shown ?? ""}</p>
      ))}
      {/* 3. one result line (empty until the verdict lands: keep its height). */}
      <p>{box.line}</p>
      {/* 4. one button, on to the answer reveal. */}
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}

export const definition = {
  // ... the game as it is ...
  roundEnd: arcadeRoundEnd<TiltState>({
    // The outcome the game already knows, read from the ended state. Causes: outcomes.data.ts.
    outcome: (s) => (s.cleared === s.mazes.length ? { result: "win" } : { result: "loss", cause: "clock" }),
    // 2,500 to 4,000 ms each. By cause: loss: { clock: 2600, fuel: 3200 }.
    finishMs: { win: 3400, loss: 2800 },
    Box: TiltBox,
    // marquee: true,             Retro only: RUN BANKED after the finish.
    // boxParts: ["Mazes", ...],  only to choose which stored parts show; names, never figures.
  }),
};

// In the renderer, after the frame's own drawing and with the SAME camera:
const end = roundEndNow("tilt");
if (end?.phase === "finish") drawTiltFinish(ctx, state, end.outcome, roundEndProgress(end, performance.now()));
// From "marquee" or "box" on, hold the finish's last frame (progress 1). `end.still` gives 1 from the start.
```

A puzzle uses `puzzleRoundEnd` and `useRoundEnd(type)` in its Stage. Leave `outcome` out and the stored verdict decides
(`verdictOutcome`): right is a win; wrong is a loss by "clock" if time ran out, else by "answer". Give an `outcome` only to
name a further cause (strikes, moves, misses) or when the board itself shows the finish before the verdict; return null to
wait for the verdict.

### Win or loss

A win is the game's objective completed, as its page in `docs/gameplay/games/<id>.md` states it; a loss is anything else, with
a cause. For a puzzle that is the stored completion (`is_correct`), the same fact the 150 finish pays on. For an arcade game it
is read from the sim's ended state. It is never a new rule, is never stored and never changes a score. All 108 are written
down in `src/lib/roundEnd/outcomes.data.ts`; `clock` is time running out and the other causes are the signed pictures' names.

**Open, for Joe** (`OPEN_OUTCOMES`, each with the reading to build on until he answers):

- The page names no win: `numline`, `whack`, `clayshoot`, `matchup`, `chargebank`, `divide`, `skyline`, `flip`, `goldrush`,
  `blockfall`, `snake`, `rally`, `beat`, `curling`, `slipstream`, `alleyroll`, `bintoss`, `bullseye`, `homerun`, `freekick`,
  `fivehands`.
- The win is clear but a signed loss is something the page says does not end the run, or happens after a finish: `ricochet`
  (blade), `swing` (grip), `vertigo` (edge), `nightshift` (beam), `racing` (overtaken), `downhill` (penalty, slower),
  `puckrush` (conceded, save).

If your game is on the list, build the finish pictures, use the reading, and say so in your report. Do not add a rule to the
sim to make a cause exist.

### Rules for the finish

- On the play screen, same camera, 2.5 to 4 seconds. No other screen, scene or close-up.
- A win is the game's own pieces at full strength and ends brighter. A loss is by cause where the mockup shows causes; for
  puzzles quieter and darker; it shows what was missed.
- Never: confetti, a tick or cross, praise words, "+points", count-up rings, bars or tallies. The box does the counting.
- Reduced motion: draw the settled last frame at once (`still`). Loops go through `arenaFrame`, canvases through
  `arcadeCanvasRatio()`, and one `{ __html }` object per markup.
- No haptics outside the sites haptics-check lists. Sound only through the cue slots: `<id>.finish.win`, `<id>.finish.loss`
  and `<id>.box` in `src/lib/fx/manifest.ts` (stage 2 adds every slot with `url: null` and plays them; you add no route).
- Your registered finish replaces the shared end beats for that game (the gold beat, the "At the buzzer" tally, the default
  board finish, an old `endHoldMs`). Remove none of them for other games.

### The performance box

- Arrives after the finish, centred in the play area both ways, the SAME object for a win and a loss. A solid thing from the
  game's world, never paper. No shared template exists; do not make one.
- Fixed contents, in order: the score counting up, two to four parts, one result line, one button. Smallest text 12 px. No "…".
- Every figure comes from `usePerformanceBox()`, which carries the server's stored score and parts. Never add, scale or
  guess one. While the score has not arrived the object stands complete with `text` "Scoring…" and empty part figures, and
  the numbers fill in and count up when it lands. `line` uses the reveal's own wording ("Solved in 53.2 s", "3 of 15 pairs").
- Offline practice has no stored score on the phone. The box shows what today's offline result shows ("Score pending", or
  its provisional figure marked as provisional). If the outcome itself needs the server, that round has no finish or box and
  goes to today's offline screen.
- Some games store fewer than two scoring parts (`alleyroll`, `bintoss`, `blockfall`, `chargebank`, `fivehands`, `goldrush`)
  and some more than four (`cross`, `divide`). The hook tops up from the stored reveal facts, or shows the first four (or your
  `boxParts`). If your signed box shows something else, report it; do not work a figure out.

## How it fits the time

Nothing about a room's phases, clocks, stored data or deal changes, and nothing needs a stamp.

| Mode | How a round ends today | Where the finish and box go |
| --- | --- | --- |
| Arcade, every mode | `ArcadeCanvasStage` ends the sim, keeps drawing for the game's `endHoldMs`, then sends the run. A room, the Daily and a challenge already wait 3 s of slack plus 5 s for a late run. | The finish, then Retro's 1.6 s marquee, in that same hold (5.6 s at most). The box as the run is sent. |
| Puzzle, Practice | `practice.tsx` grades, holds for the board's finish beat, then shows `AnswerReveal`. No countdown. | Finish on the verdict or the buzzer, box until tapped, reveal. |
| Daily, challenges, async rooms | `AsyncRun` shows the reveal as the answer is sent and fills it in; the next round waits for the player. | Before the reveal is shown; its own countdown starts after the box. |
| Rooms and rated, finished early | The board is held for its beat, then live standings cover it until the phase ends. | Finish and box in that wait, then live standings. |
| Rooms and rated, last to finish or at the buzzer | The server moves to the reveal phase almost at once: 9 s for a puzzle, 10.5 s for an arcade game. "Your run" shows for 3 s after the score lands, then "Room". | The phone keeps the play screen up at the start of that phase, then shows the reveal in what is left. |
| TV | `TvScreen` shows the round and "At the buzzer", then standings. It never shows a player's own reveal. | Unchanged. |
| Offline practice | The run is queued and `OfflineRunResult` says the score is pending. | As above, then that screen. |

**The tight case, reported to Joe:** for a puzzle's last finisher or a time-out in a room, a 2.5 to 4 s finish and the box use
about 5.5 s of the 9 s, so the reveal's "Your run" fits (about 3.5 s) but its "Room" view is cut short or not reached on that
phone before the phase ends. The scores and next screen are unaffected. Lengthening the reveal phase would fix it, and is
Joe's decision; do not change it.

## Shared placement (stage 2: `src/components/frame/Placement.tsx`, `src/lib/gameFrame/placement.ts`)

- **Arcade lives** sit top left under the header (`livesSlot`), except lives that are an object in the world: `skyline`'s crane
  lamps, `outpost`'s hearts. **Race progress** is `RaceStrip` in the header.
- **Puzzle count** (moves, par or progress): `<PlayCount>`, bold white text straight on the background above the board. No
  pill, no box.
- **Easy boards** keep square cells on a proper game background and are never stretched to fill the screen (`squareBoard`).
- **Bottom buttons** (`<PlayActions>`, `<PlayButton>`) are never full width and take a colour that suits the game. **No
  instructions** on a play screen.
- **Word games** share meanings (`WORD_MEANING`): mint solved, cyan selected, coral misplaced, and one clean button
  (`<WordButton>`). Swapword keeps gold; Lookout keeps its own colours.

## Compare with the signed picture (stage 2: the one command)

```bash
bun scripts/shots/signed-compare.ts <id>
```

It unpacks the signed pack if it is not there, captures your build at 375x667 and 390x844 (mid-play Easy and Expert, the win,
each loss, the box) and lays each beside its signed picture in `docs/design/build-sheets-dec-2026/<id>/`. Until then, unpack
the pack by hand (it is ignored, and must never be committed):

```bash
grep -qxF docs/design/signed-dec-2026/ .git/info/exclude || echo docs/design/signed-dec-2026/ >> .git/info/exclude; git fetch --depth=1 origin +refs/heads/claude/signed-pack-dec24:refs/remotes/origin/claude/signed-pack-dec24 && git archive origin/claude/signed-pack-dec24 docs/design/signed-dec-2026 | tar -x
```

Each game's folder has `look/`, `finish/`, `box/` and a `SOURCE.md`. The newest look wins over a finish or box picture, and a
build note in the finals files wins over any picture.

## What a session reports, per game

1. The commit, and the files you own that changed.
2. The sheets, and **every** difference from the signed picture at both sizes, however small, or "none".
3. The outcome you used, and whether it is on the open list.
4. Finish lengths (win, each loss), and what reduced motion shows.
5. The box's parts and result line, and where the signed box asks for something the server does not store.
6. Every check run, by name: pass, fail or timeout. Never the full suite. Any existing check line that must change, exact
   before and after, and wait for Joe unless it only adds a game.
7. Nothing about phones: Joe tests those.

Do not touch the shared files above, another category's games, or `scripts/fixtures`. If the contract does not fit your game,
say so rather than working round it.
