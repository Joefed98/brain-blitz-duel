# Recording a staged intro demo

The plan for each game is `docs/build-dec-2026/intro-guide/<id>.md`, section 2: the stages, their captions and the total
time (14 to 24 s). The format is `src/lib/demo/staged.ts`, the player `src/components/duel/StagedDemo.tsx`.

    bun scripts/pattern-demos-serve.ts 5397            the dev server on a throwaway database (one for everybody)
    bun scripts/staged-demos-record.ts <id> --look --shots=<dir>   a screenshot, what there is to touch, the state, the puzzle with its answers
    bun scripts/staged-demos-record.ts <id> --verbose  plays scripts/staged-demos/games/<id>.ts, writes scripts/fixtures/staged-demos/<id>.json
    bun scripts/staged-demos-watch.ts <id> --out=<dir> plays it in the real intro, writes a contact strip <dir>/<id>.jpg

A game's script is `scripts/staged-demos/games/<id>.ts`, `export default (async (d) => { … }) satisfies Play`. `d` is the
`Driver` in `lib.ts`: `clip(caption, play, { place })`, `tap`, `press` / `move` / `glide` / `release`, `drag`, `wait`,
`light`, `text`, `world` (an arcade game's own units to the page), `step`, `tick`, `state`, `skipTo`, `follow`, `open`
(a fresh round), `puzzle` (the example with its answers), `pub`. Read numhunt.ts, sudoku.ts and rally.ts first.

- **What happens outside a clip is played but never shown.** The next clip is then a cut. Two clips with nothing between
  them follow straight on, on the same board.
- **Arcade (canvas) games** run on a stopped clock, a sim tick at a time: read the sim (`await d.state()`) and act on it.
  The demo replays the recorded inputs through the real sim. Where a proof's planner or bot exists
  (`scripts/*-player.ts`, `*-plan*.ts`, `*-oracle.ts`, `arcade-skill-bands/`, the game's own check), let it plan the run and
  follow it with the finger (`d.follow`), as rally.ts does. A clip may come from another round (`await d.open()`), and be
  shown out of the order it was played (`{ place }`).
- **Puzzles** run on the real clock. A cut puts back the inputs the stage keeps; a stage that keeps none (the recorder says
  so) has its earlier touches played again at once, which is right for a board that waits for you and wrong for one that
  runs on time: those are played straight through.
- **The finger is what teaches.** It rests about half a second before the first touch of a clip, a tap is followed by at
  least 0.6 s to see what it did, a drag is slow enough to follow (0.5 s or more for a hand's width). The mark should be on
  the thing it acts on; for a game steered by a held thumb keep the thumb just clear of what it steers.
- **Lights** (`d.light`: ring, pulse, glow, dim, lean) only where the plan asks for one; they are drawn over the demo, never
  in the game.
- **Watch every strip**, enlarged at each stage change: the thumb is on what it touches, the caption is whole and true of
  what the clip shows, the stage is not over before it can be understood, a cut lands on a sensible board. Then do it again
  until it is right.
