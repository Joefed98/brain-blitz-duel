# Building a game's look, finish and performance box (December 2026)

For the 21 category sessions. Read `CLAUDE.md`, `DESIGN.md` and the `AGENTS.md` files first; they override this page. Then
the "Rules for every ..." and "must not miss" sections of `puzzle-finals.md` or `arcade-finals.md`, and your games' entries.

Everything below is in the code: register `roundEnd` on a game and its finish and box play, in every mode. A game with nothing
registered ends exactly as it did before. Merge `claude/looks-foundations-dec24` again when it moves.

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
      {/* 2. the stored parts, in the order given: two to four, or five for a signed five-part box.; a line may be a sum of stored parts (`BoxPartSum`, Pinball). */}
      {box.parts.map((part) => (
        <p key={part.name}>{part.name} {part.text}</p>
      ))}
      {/* 3. one result line (empty until the verdict lands: keep its height). */}
      <p>{box.line}</p>
      {/* 4. one button, on to the answer reveal. */}
      <button type="button" onClick={box.button.onPress}>{box.button.label}</button>
    </div>
  );
}

export const tiltPuzzle: PuzzleDefinition = {
  // ... the game as it is ...
  roundEnd: arcadeRoundEnd<TiltState>({
    // The outcome the game already knows, read from the ended state. Causes: outcomes.data.ts.
    outcome: (s) => (s.cleared === s.mazes.length ? { result: "win" } : { result: "loss", cause: "clock" }),
    // 2,500 to 4,000 ms each. By cause: loss: { clock: 2600, fuel: 3200 }.
    finishMs: { win: 3400, loss: 2800 },
    Box: TiltBox,
    // marquee: true,             Retro only: RUN BANKED after the finish.
    // boxParts: ["Mazes", ...],  only to choose which stored parts show; names, never figures.
    // line: (run) => (run.extra.burns === 0 ? "All three sparks intact." : null),   the signed result line; see below.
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

**Joe's decisions, 24 Dec 2026** (nothing is open now; `OPEN_OUTCOMES` is empty):

1. **A page that names no win: 150 or more is the win**, and anything less is a loss, by the signed cause your ended state
   shows, else "clock". A crash at 150 or more is still a win. The phone knows this at the end of the run, because its own
   score there is the one the server's replay lands on:

   | Games | Use |
   | --- | --- |
   | `matchup`, `chargebank`, `divide`, `skyline`, `flip`, `goldrush`, `blockfall`, `snake`, `rally`, `beat`, `curling`, `slipstream`, `alleyroll`, `bintoss`, `bullseye`, `homerun`, `freekick`, `fivehands` | `outcome: (s) => scoreOutcome(game.score(s), cause)`, with the game's own `score` |
   | `whack`, `clayshoot` | `outcome: runScoreOutcome`, the score their run already carries |
   | `numline` | `outcome: storedScoreOutcome`: its speed part uses the server's clock, so the phone cannot know 150. The finish waits for the stored score, as the box does |

2. **A signed loss that does not end the run**: the round is lost on the clock, and the finish shown is the one for whatever
   last set the player back, or "clock" when nothing did. Read from the ended state (`src/lib/roundEnd/setbacks.ts`,
   `downhillSetback.ts`):

   | Game | Last setback | Read from |
   | --- | --- | --- |
   | `ricochet` | "blade" | `ricochetSetback`: any blade or shuriken hit (`hits`) |
   | `swing` | "grip" | `swingSetback`: any time he was put back (`restarts`) |
   | `nightshift` | "beam" | `nightshiftSetback`: any time he was seen (`seen`) |
   | `vertigo` | "edge" | `vertigoSetback`: any fall (`falls`) |
   | `racing` | "overtaken" | `racingSetback`: any grass or tyre contact (`contacts`); the sim holds no rivals, so this is the only place lost |
   | `downhill` | "penalty" or "slower" | `downhillSetback`: the last missed gate or the last split behind par, whichever is further down the hill (the gate on a tie) |
   | `puckrush` | "save" | `puckrushSetback`: any shot the keeper stopped (`saves`). "conceded" cannot happen in this game, where nothing is scored against you: draw its picture for the live match, and expect "save" or "clock" here |

   So: `outcome: (s) => (won(s) ? { result: "win" } : { result: "loss", cause: swingSetback(s) })`.
3. **A stated objective**: completed is a win.

**Signed losses that cannot happen** (`unreachable` in `outcomes.data.ts`). `circuit` and `reactor` each have a signed "time"
loss, but reaching the buzzer is the win in both, by their rules pages, their sims (`ended` 1 is the buzzer, 2 the burn-out or
meltdown) and the server's grade. Build no finish for "time" there. Their losses are "burnout" (the signed "break" and "exit"
pictures: the board shows which) and "meltdown" (the signed "heat" picture, also on the last tick).

None of this is stored, changes a score or adds a rule to a sim. Do not add one to make a cause exist.

### Rules for the finish

- On the play screen, same camera, 2.5 to 4 seconds. No other screen, scene or close-up.
- A win is the game's own pieces at full strength and ends brighter. A loss is by cause where the mockup shows causes; for
  puzzles quieter and darker; it shows what was missed.
- Never: confetti, a tick or cross, praise words, "+points", count-up rings, bars or tallies. The box does the counting.
- Reduced motion: draw the settled last frame at once (`still`). Loops go through `arenaFrame`, canvases through
  `arcadeCanvasRatio()`, and one `{ __html }` object per markup.
- No haptics outside the sites haptics-check lists. Sound only through the cue slots: `<id>.finish.win`, `<id>.finish.loss`
  and `<id>.box` in `src/lib/fx/manifest.ts` (every slot is there with `url: null` and is played for you; add no route. `docs/sound-cues/round-end.md`).
- **The timer holds** the time left as it stood when play ended, in that time's own colour, through the finish and the box, in
  Practice, rooms, the Daily and challenges. It shows 0 only when the clock ended the round. Nothing to do in a game.
- **What was missed**: `useRoundEndRevealed("wordsearch")` (a canvas: `roundEndRevealed(id)`) in `src/lib/roundEnd/moment.ts` is
  the round's puzzle with its answers, from the finish's start, in Practice, the Daily and challenges. It is null in every
  room, offline and while the round is played, so the finish must also draw well without it.
- Your registered finish replaces the shared end beats for that game (the gold beat, the "At the buzzer" tally, the default
  board finish, an old `endHoldMs`). Remove none of them for other games.

### The performance box

- Arrives after the finish, centred in the play area both ways, the SAME object for a win and a loss. A solid thing from the
  game's world, never paper. No shared template exists; do not make one.
- Fixed contents, in order: the score counting up, two to four parts (five where the signed box has five), one result line, one button. Smallest text 12 px. No "…".
- **Five parts**: name all five in `boxParts` (The Divide: its four and "Speed"). A game that names four, or none, draws exactly as before.
- Every figure comes from `usePerformanceBox()`, which carries the server's stored score and parts. Never add, scale or
  guess one. While the score has not arrived the object stands complete with `text` "Scoring…" and empty part figures, and
  the numbers fill in and count up when it lands. `line` uses the reveal's own wording ("Solved in 53.2 s", "3 of 15 pairs")
  unless the game gives its own.
- **Your signed result line**: `line: (run) => string | null` on `roundEnd`. `run` is what the server stored (`StoredRun`,
  `src/lib/roundEnd/storedRun.ts`): the score, the verdict, every stored part, `extra` (the grade's detail for your game in
  `src/lib/duel/grade.ts`) and `run.line`, the reveal's own line. You are not given the answer log: never replay a run or add
  figures up to write a line. A line with a figure the server did not store is not shown (the console says so) and the reveal's
  line stands. Return null when the stored facts do not say what the signed line says, and report it.
- **Every stored figure**: `box.stored` holds what the server stored with the result, by its stored name: your game's `extra`
  (`stored.wrong` for Snap's false taps and True Colours' wrong grabs, `stored.misses`) and the row's `correctCount`, `errors`,
  `reactionAvgMs` and `msRemaining`. `box.count("wrong")` is one of them rising with the box's count, or null when it is not
  stored. Empty until the score is in. Draw a figure as stored; never add two together. Not stored at all: report it.
- **The count is one shared length for every game** (Joe's adviser, 24 Dec): the score 700 ms, the parts just after it. A
  picture that says 1.4 s is not a difference to fix, and no game varies it.
- **The parts come through for every game**: the reveal's stored lines, or `part_<key>` for a game on the arcade standard whose
  reveal is its own picture (Storm, Charge & Bank, Circuit Duel, The Divide), or Tenfall's plain lines. Names are the stored ones.
- Offline practice has no stored score on the phone. The box shows what today's offline result shows ("Score pending", or
  its provisional figure marked as provisional). If the outcome itself needs the server, that round has no finish or box and
  goes to today's offline screen.
- Some games store fewer than two scoring parts (`alleyroll`, `bintoss`, `blockfall`, `chargebank`, `fivehands`, `goldrush`)
  and some more than four (`cross`, `divide`). The hook tops up from the stored reveal facts, or shows the first four (or your
  `boxParts`, up to five). If your signed box shows something else, report it; do not work a figure out.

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

The box leaves by a tap. In a room it also leaves by itself: after 6 s while others still play, and in the reveal phase 2.6 s
after the score lands, always with at least 3 s of the phase left for the reveal.

**The tight case:** for a puzzle's last finisher or a time-out in a room, the finish and the box come out of the 9 s reveal
phase, so "Your run" fits but "Room" is cut short or not reached on that phone. Scores and the next screen are unaffected. Joe
will judge it on his phone; room timing stays as it is, so do not change it.

## Shared placement (`src/components/frame/Placement.tsx`, `src/lib/gameFrame/placement.ts`)

- **Arcade lives** sit top left under the header: draw life `i` at `livesSlot(i, { unit })`, `unit` being world units to a CSS
  px, inside `if (livesOnCanvas(left))` (a computer lists them in its panel instead). Except lives that are an object in the
  world: `skyline`'s crane lamps, `outpost`'s hearts. **Race progress** is `RaceStrip` in the header, which rooms already draw.
- **Puzzle count** (moves, par or progress): `<PlayCount>30 moves</PlayCount>`, or a `<span>` a fact ("30 moves", "Par 64").
  Bold white, straight on the background, in its own 36 px strip above the board; `size="large"` is the Word sheet's 20 px. It
  takes the place of the frame's big figure and default figures and hides the goal line, so remove the game's own copies.
- **Art behind the count**: the checks let ground art run behind the count strip only if it has no words, takes no touches
  (`pointer-events: none`) and is marked `aria-hidden="true"`. A canvas is never let through.
- **No instructions** on a play screen: `<PlayCount>` sees to it; a game with no count puts `<NoInstructions />` in its Stage. A
  screen reader still has the goal.
- **Easy boards** keep square cells and are never stretched: `squareBoard(cols, rows, room, maxCell, gap)`, `maxCell` read off
  your signed Easy picture.
- **Bottom buttons**: `<PlayActions>` round `<PlayButton tone="violet">`s. Their own width, never the screen's; the tones are the
  signed sheets' own paints (`PlayTone`). One gold at most, on the action that plays.
  Inside a puzzle they keep their own paint: the app's rule for a puzzle's actions leaves them alone, so no `!important` is
  needed. A button marked Undo or Reset still shows the app's drawn icon; `data-puzzle-label=""` keeps the word.
- **Word games** share `WORD_MEANING` (mint solved, cyan selected, coral misplaced) and `<WordButton>`. Swapword keeps gold;
  Lookout keeps its own colours (it still takes the button).

## 3D (on for everyone since 24 Dec 2026)

`THREE_ENGINE_GAMES` in `src/config/threeConfig.ts` lists the games players see in 3D: `tilt`, `minigolf`, `pool`,
`downhill`, `freekick`, `racing`, `slipstream`. Reduced motion, Battery saver, a weak phone, no WebGL or a lost picture still
draw the 2D view, so both views need the look and the finish.

A game is on the list only when its 3D view draws the signed look, both finishes included. Not on it yet:

- **An older 3D view that would hide the signed 2D look**: `bastion`, `orbit`, `vertigo`, `curling`, `homerun`, `rally`,
  `beat`, and Pull! (`clayshoot`, a puzzle on the arcade stage).
- **An older 3D view its session has already turned off for the signed look**: `bullseye`, `bintoss`, `alleyroll`, `puckrush`,
  `swerve`, `divide`, `outpost`.
- **No 3D view**: every other arcade game. Of those only Roofbound (`flip`) is signed as 3D.

To switch yours on: bring the view to the signed look (`supports` says which stamps it draws), add the id to the list in your
own branch and to the same list in `scripts/three-tilt-check.ts` (`SIGNED_3D`), and run `bun scripts/three-switch-check.ts <id>` with your game's own `three-*-check`.

## Compare with the signed picture (the one command)

```bash
bun scripts/shots/signed-compare.ts <id>
```

It unpacks your game's signed folder to `docs/design/signed-dec-2026/<id>/` (kept out of git by `.git/info/exclude`; never
commit it), captures your build at 375x667 and 390x844 (mid-play Easy and Expert, the win, each loss, the box) and lays each
beside its signed picture in `docs/design/build-sheets-dec-2026/<id>/`, with a README to write every difference in. Handy:
`--only=win,loss-clock`, `--sizes=375x667`, `--url=<your dev server>` (much quicker the second time), `--unpack` (just the signed
pictures), `--refresh` (the pack has moved), `--3d`.

To reach your pictures by real play, add `scripts/shots/round-ends/<id>.ts` (see `recipe.ts` there): mid-play moves for "easy"
and "expert", the inputs for "win" and each "loss-<cause>". Without one, a win is played by the game's shots driver where it
has one; any other end is asked for on a half-played board as the clock runs out, and the sheet says "asked for". Such a
picture shows your drawing, not that the game can reach it.

Each game's signed folder has `look/`, `finish/`, `box/` and a `SOURCE.md`: read it, because the tool picks a picture by its
file name and some games keep their newest look in `look/full-set/`. The newest look wins over a finish or box picture, and a
build note in the finals files wins over any picture.

## Captain Joulz

There is one Captain. Don't draw another, change his suit or keep a game's old one beside him; swap him in when you build your game.

- **3D** (Roofbound, Crazy Golf, Downhill, Slipstream): `loadCaptain()` in `src/lib/three/captain3d.ts`, posed each frame with `him.pose(CAPTAIN_POSES.run, sway)`. The signed poses are in
  `captain3d.data.ts`; `mixPose(a, b, t)` goes between two; your own is a `CaptainPose`. `him.joint("handL")` says where a hand or
  foot is, for a board, a club or a rope. Pass `lite: host.software`, and call `him.dispose()` with the view.
- **2D** (Night Shift, Moon Climb, Grappler, Rainbow Bridge): `drawCaptain2D(g, run, x, groundY, { height })` in
  `src/lib/arcade/captain2d.renderer.ts`, with each pose imported from `src/lib/arcade/captain2d/`: `run` is the phone's drawing,
  `runLarge` the one for a picture over about 130 px tall. `hold: "handL"` pins a hand to a rope. Night Shift's views from
  above are `aboveWalk`, `aboveSack1` to `aboveSack3` and `aboveSpent`, drawn with `drawCaptainAbove`
  (it draws the sack too).

He only decorates: what a player hits is still the sim's own box, and his body must sit within 2 px of it (the arcade bounds rule).
His suit is near black, so on a dark scene light him from behind, as the master's phone pictures do.

## What a session reports, per game

1. The commit, and the files you own that changed.
2. The sheets, and **every** difference from the signed picture at both sizes, however small, or "none".
3. The outcome you used, and for a score or setback game the helper it came from.
4. Finish lengths (win, each loss), and what reduced motion shows.
5. The box's parts and result line, and where the signed box asks for something the server does not store.
6. Every check run, by name: pass, fail or timeout. Never the full suite. An existing check line that fails only because of
   work Joe has signed (an old stamp, words, position, count or list) may change what it expects; keep the assertion and run
   the check 10 times. A limit, a skipped assertion, an exemption or a re-recorded stamp may not change: list it, exact
   before and after, with why. Unsure means not approved. Show every line you did change.
7. Nothing about phones: Joe tests those.

Do not touch the shared files above, another category's games, or `scripts/fixtures`. If the contract does not fit your game,
say so rather than working round it.
