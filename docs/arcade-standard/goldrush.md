# Gold Rush (`goldrush`, `goldrushRev` 1), a Retro game

Dig down through three seeded caves for gems, under falling rocks and patrolling beetles, by the light of a lamp that
runs down, and climb out with the pack. Built to the signed round-3 mockup (#752, `docs/mockups/new-games-dec-2026/`,
design page `games/goldrush.md`): Retro pixel art, lamp light, Prop × 2 and TNT × 1. Born on the arcade scoring
standard at revision 1, on the deterministic arcade engine (60 ticks a second, whole-cell grid moves, the seeded PRNG in
the deal only, no floats or clock in the sim).

Files: sim `src/lib/arcade/goldrush.ts`, art `src/lib/arcade/goldrush.renderer.ts`, round plumbing
`src/lib/duel/goldrush.ts` (`goldrushDealOf`, encode / decode, `replayGoldrushRun`), deal
`src/lib/duel/goldrushDeal.server.ts` (built by `scripts/goldrush-deal.ts`) and `src/lib/duel/goldrush.server.ts`
(`generateGoldrush`), stage `src/puzzles/goldrush.tsx`, oracle `scripts/goldrush-oracle.ts`, check
`scripts/goldrush-check.ts`, arcade-standard entry `scripts/arcade-standard/goldrush.ts`, levels
`src/lib/levels/goldrushLevels.data.ts` and the Games page picture `src/lib/levels/pictures/retro-action/goldrush.tsx`.

## The rules as built

- **The cave** is a grid of 10 px cells (Normal 12 × 18): dirt, rock, gem, an open tunnel, the bedrock bottom row with
  the chamber (the ladder, three open cells and the hatch; the last depth has no hatch). The digger starts in the top
  row under the shaft. Every cave is cut round a winding route from the shaft to the chamber door that holds every gem;
  rocks only sit over dirt the route never digs and beetle tunnels cross it at most once, so the route proves every gem
  can be had with no tool (the deal's oracle walks it through the real sim).
- **Moving**: up, right, down, left. Into dirt or a gem is a dig (9 ticks), into an open cell a walk (7 ticks). A held
  direction repeats; a release stops. A gem goes into the pack at its depth's value (4, 6, 9).
- **Rocks**: a rock with nothing under it shakes for 33 ticks (LOOSE), then falls a cell every 6 ticks until something
  holds it. It lands on the digger: crushed, the run ends. The digger standing under a rock holds it up.
- **Prop** (× 2 a depth): armed, it goes in as the digger steps off a cell with a rock over it, and holds the rock for
  good. **TNT** (× 1 a depth): armed, the next move blasts the 3 × 3 ahead (dirt, rocks, props, beetles; gems and the
  chamber stay) instead of moving.
- **Beetles** walk their tunnels back and forth (Expert: one walks a ring). A touch costs a life and 1.5 s of grace;
  a falling rock or a blast kills one. Three lives.
- **The chamber** opens once the depth's quota is in the pack (all its gems but one). In an open chamber: **Exit** (or
  walk onto the ladder) climbs out with the pack; **Deeper** (or walk onto the hatch) goes down with the pack kept, a
  fresh lamp and fresh tools.
- **The lamp** runs down every tick (Normal 25, 24, 23 s a depth); out, the run ends in the dark. The round's clock is
  90 s (5,400 ticks).
- A pack is only banked by climbing out: a run that ends below scores no gems.

### Input format

One kind, 10 (`ARCADE_INPUT_BUTTON`), `a` = 0 release, 1 up, 2 right, 3 down, 4 left, 5 arm / disarm the prop, 6 arm /
disarm the TNT, 7 take the exit, 8 take the hatch. The phone sends an event on the tick it changes (swipe on the cave,
the d-pad's held key, the tool cards, the Exit / Deeper cards, or arrows / WASD, P, T, E, R on a keyboard); the server
replays the log through the same step. Checkpoints every 300 ticks (tick, pack, ended, checksum) catch a desync.

## Levels

| Level | Cave | Gems a depth | Rocks | Beetles | Lamp a depth (s) | Escape par lamp |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 10 × 14 | 6 | 8 | 0 | 22, 21, 20 | 5 s |
| Normal | 12 × 18 | 8 | 14 | 2 | 25, 24, 23 | 6 s |
| Hard | 12 × 22 | 10 | 22 | 3 | 27, 26, 25 | 6 s |
| Expert | 12 × 26 | 12 | 30 | 4 (one on a ring) | 30, 28, 26 | 6 s |

## Scoring (the arcade standard: parts sum to exactly 200)

| Part | Max | Measure |
| --- | --- | --- |
| Gems out | 120 | Banked gem value on a straight line, full at every gem of all three depths |
| Escape | 40 | Out by the ladder: the lamp left, full at the level's par lamp (`stdSpeedInt`) |
| Lives | 25 | Lives left past the first, on a straight line (3 lives: full) |
| Depth | 15 | Depths reached, on a straight line (all three: full) |

A run with no input scores 0; any played run at least 1. The pack counts only once out (a crushed or dark run scores
its depth and nothing for the gems).

## The deal and the proof

Each level deals from its own list of 120 seeds (`goldrushDeal.server.ts`): `generateGoldrush(roomSeed, level)` picks
one by the room seed, so every player in a room digs the same caves; Normal stores no `level`. Every listed seed was
played by the oracle (the witness route, every gem, holding where a beetle walks, Exit at the last chamber) and its log
replayed by `replayGoldrushRun`: **all 480 score exactly 200, unflagged** (goldrush-check, every run).

## Sheets and differences from the signed mockup

The built game's frames are in `screenshots/new-games-dec-2026/goldrush/built/` beside the mockup's
(`screenshots/new-games-dec-2026/goldrush/` on #752), at 375 × 667 and 390 × 844, named as the mockup's (start,
play-a, play-b, win, loss, reveal, easy … expert) plus `breakdown`. They are the real practice page, played through the
dev audit hook by `scripts/shots/goldrush-shots.ts` (the oracle's log for the deal the page was given).

Every difference, compared at both sizes:

1. **Header.** The mockup draws the shared header of #760 (its ring is the lamp, red in the last 10 s). #760 is not on
   `main`, so the stage has `main`'s header (the round clock as a bar under it, the score right). The lamp is therefore
   drawn in the world: an 8-segment meter and its seconds beside the hearts, under the pills.
2. **Reveal.** The mockup's reveal is #760's option B (score top, an info row, the whole cave lit with the route in
   gold). On `main` practice shows its results screen and breakdown (`reveal`, `breakdown`); the lit map with the gold
   route and ringed props is built (`goldrushRevealArt`, drawn by revealRenderers for rooms) and comes into the reveal
   when #760 lands.
3. **The world's frame and height.** The mockup's cave sits in a rounded card inset 8 px with a rim (cyan on the
   win). The built world runs full width with no card or rim, at a fixed 390 × 448 world (the arcade play-screen rule
   in `src/lib/arcade/AGENTS.md`: the world at its own aspect, the largest fit, top-anchored, the controls 16 px above
   the bottom). That is full width from 375 × 667 up; on a taller screen (390 × 844) the live cave ends about 150 px
   above the controls and the game's bedrock scene (`goldrushScene`, the cave's own blocky pixels, darkening) runs on
   to them, where the mockup draws live cave to the controls.
4. **Finish cards.** The mockup's win and loss cards are app-type cards (a tick or cross, two lines, the score). The
   built cards are in the world's pixel type: gold "OUT WITH n GEMS" with the depths and lives, red "CRUSHED" (or
   LAMP OUT, OUT OF LIVES, TIME) with the pack lost. The score is in the header, not on the card.
5. **Nuggets.** The mockup scatters many more nuggets than the rules deal (20 or so in view at Normal); the built caves
   hold exactly the level's gems a depth (8 at Normal), so far fewer nuggets show.
6. **The chamber.** The mockup's exit and hatch sit in a side room above the bottom; the built chamber is the bottom
   row (ladder, three open cells, hatch), and the Exit / Deeper bubbles are short EXIT / DEEPER signs with an OR. The
   mockup's "OUT" tag over the digger on the win is a pillar of light up the ladder with sparks.
7. **Gems pill.** The same (this depth's gems over its total, gold once the quota opens the chamber). The mockup's
   hearts sit in their own pill; the built pill also holds the lamp meter (item 1).
8. **The loss frame** at 375 × 667 is a crush at depth 2 (as the mockup) and at 390 × 844 one at depth 1 (the shot script walks the digger under the first rock
   it can on the deal the page was given). The drawing (rock on the flattened digger,
   grey spilt pack, red vignette, ring) is the same idea.
9. **Play A** shows the prop armed (card lit, hint "Prop armed: it goes in as you step off a rock's cell") but not
   under a shaking rock, and **Hard** shows a plain Hard cave a few seconds in, not a TNT blast: the oracle's runs use
   no tools.
10. **The start frame** has no ghost thumb and reach ring (they are the mockup's annotation, not the game's).
