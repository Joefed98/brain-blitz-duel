# Puzzle twists · rounds 1 and 2 (18 Dec 2026)

## Joe's review of round 1 (18 Dec 2026)

- **Rules signed off:** Checkout, Heave, Counterweight, Topsy-Turvy, Kakuro, Trail, Colour Flood, Tents and Trees, Lamplighter.
- **Double Take:** keep today's game; only the hidden difference is cut.
- **The look is not signed.** Round 1's boards are a flat new style, not today's live look (Colour Flood's jelly pieces, Topsy-Turvy's 3D board, Trail's tiles, Heave's worker, Double Take's market scene). **Every build puts its twist on today's look, upgraded, not replaced.** No redraw of round 1 is needed now.
- **Decisions: yes to all twelve as recommended** (listed at the end of round 1 below). Checkout: no treble finishes on Normal, dart limits shown. Heave: the push is refused while the shutter is blocked. Lamplighter: the six-step tap cycle. Counterweight: a move to the other scale counts as a hang. Topsy-Turvy: the wall waits until clear. Colour Flood: colour-match join on Expert only. New stamp keys `tentsRev`, `lampRev`, `trailRev`. The 30 + 20 split on every game, including Colour Flood's par 40 → 20. Gold win edge, red loss edge; DESIGN.md section 9 is updated with the first build. **Tents: build the twist.**
- **Lamplighter against Lightbender:** see [round 2's Lightbender page](laser/README.md#against-lamplighter).

**Round 2** is in [ROUND-2.md](ROUND-2.md), drawn on today's live boards.

# Round 1

This gallery proposes one planning twist for each of ten live puzzles, and cuts their points-only extras. **It is pictures and words only: nothing is built.** There are no changes under `src/` or `supabase/`, and `bun.lock` is unchanged.

**Joe's test:**
- Every extra must change what the player does or decides. If it only adds points, it goes.
- A good twist makes a perfectly valid move possibly the wrong move, like Nucleus's letter charges.

**What each game's page holds:**
- today's game beside the upgrade, with the look and identity kept;
- six frames at 375 × 667 and 390 × 844: the twist in play, a great move, an average move, a win, a loss, and the answer reveal;
- the levels;
- the scoring on the puzzle standard;
- how the solver proves one answer or a par with the twist;
- a multiplayer note.

## The ten

| Game | Twist | Verdict | Cut (points only) | Page |
| --- | --- | --- | --- | --- |
| Checkout | Shared dartboard: the double that finishes a target closes its wedge for later targets, all visible | **Strong** | Big finishes (10) | [checkout](checkout/README.md) |
| Heave | The gold crate presses a plate that holds a shutter open | **Strong** | Gold crate on its gold mark (10) | [push](push/README.md) |
| Counterweight | Two scales in view share one tray; every weight must hang | **Strong** | None (par hangs becomes a real choice) | [balance](balance/README.md) |
| Topsy-Turvy | Filling the switch hole turns a marked wall | **Strong** | None (stars already gone) | [gravity](gravity/README.md) |
| Kakuro | A few digits have a whole-grid supply (only those show counters) | **Strong** | None | [kakuro](kakuro/README.md) |
| Tents and Trees | Every tent needs open ground to the campsite gate | OK | None | [tents](tents/README.md) |
| Lamplighter | Corner lamps on bracket squares light two neighbouring sides; tap to turn | OK | None | [lightup](lightup/README.md) |
| Trail | Regions with exact crossing counts | OK | None | [trail](trail/README.md) |
| Colour Flood | Two fronts from opposite corners; a front can't take the other's colour | OK | None | [flood](flood/README.md) |
| Double Take | Linked differences, tapped one after the other | Weak | Hidden bonus difference (20) | [spotdiff](spotdiff/README.md) |

**Where no twist beats today's game:** Double Take. **Keep today's game**, cut the hidden difference, and use the 30 + 20 split below. Linked pairs could be a Hard and Expert extra later, at most.

**Contact sheets:** each game folder has `sheet-375x667.png` and `sheet-390x844.png` (today, then the six frames, with captions). The single frames are in `<game>/375x667/` and `<game>/390x844/`.

## Shared rules used in every frame

- **Header:** Joe's pick on #739, option B (Hybrid A).
  - 52 px dark header with the 46 px whole-round ring round the game's 28 px motif.
  - Red digits replace the motif in the last ten seconds.
  - Gold score and a 44 px menu.
  - In a room, the race strip under the name (frame 2 of every game).
- **Answer reveal:** Joe's pick on #745, option B.
  - The score strip at the top (number, "/ 200", tier and the parts), with a Breakdown button.
  - Then the progress line, Compare / Yours / Solution tabs, a summary row, the board, a legend and the footer.
- **Puzzle frame (DESIGN.md section 9):** one big figure under the goal line, the board centred, the category gradient to the foot, and the finish on the board's edge.
  - The edge is **gold for a win and red for a loss**, as signed off for the retired eight on 18 Dec (decision 9).
- **Checks run by the kit on every frame:** they found no text under 10 px, no "…", no tap target under 44 × 44 px, and nothing off the screen. Two frames failed while drawing (8.6 px "Gate" on Tents' reveal, 9.5 px "1 of 2" on Double Take) and were enlarged.

## Scoring: today's split and the proposed one

The puzzle standard's finish is 150 + speed + bonus. Joe's brief sets speed up to 30 and bonus up to 20; unfinished is at most 130. Every bonus below is a count the server takes from the moves: a par, mistakes, or a target met.

| Game | Today (speed + bonus) | Proposed | New stamp |
| --- | --- | --- | --- |
| Checkout | 30 + (fewest darts 10 + big finishes 10) | 30 + fewest darts 15 + no bust 5 | `checkoutRev 5` |
| Heave | 25 + (gold crate 10 + par pushes 15) | 30 + par moves 20 | `pushRev 5` |
| Counterweight | 35 + par hangs 15 | 30 + par hangs 20 | `balanceRev 6` |
| Tents and Trees | 40 + clean camp 10 | 30 + clean camp 20 | `tentsRev 1` (new key) |
| Topsy-Turvy | 30 + par tilts 20 | unchanged | `gravityRev 10` |
| Lamplighter | 40 + clean 10 | 30 + clean 20 | `lampRev 1` (new key) |
| Kakuro | 40 + clean grid 10 | 30 + clean grid 20 | `kakuroRev 4` |
| Trail | 40 + clean path 10 | 30 + clean path 20 | `trailRev 1` (new key) |
| Double Take | 20 + (hidden 20 + clean taps 10) | 30 + clean taps 20 | `spotRev 6` |
| Colour Flood | 10 + par moves 40 | 30 + par moves 20 | `floodWideRev 2` |

- **Older stamps** replay and score exactly as today (rule 2). Each build proves that with the game's legacy check.
- **The 200 proof:** each build shows the server replay reaching 200 on every dealt deal (Joe's standing rule). No proof has been run here: nothing is built.

## How the examples were made

| Game | How the example was made | Proved to have one answer? |
| --- | --- | --- |
| Counterweight | Exhaustive search, `source/search-counterweight.mjs 5`. The pair has exactly one way to hang all five weights, plus the 3-and-5 dead end. | Yes |
| Kakuro | Search, `source/search-kakuro.mjs 3`. 12 answers with today's rules; exactly one with "no 2s, one 6". | Yes |
| Colour Flood | Every frame simulated on one seeded board with the two-front rule. The seed was picked for a tempting wrong tap. The par shown is the gallery's look-ahead line, not a proven minimum. | No |
| Lamplighter | Light and clashes worked out from the lamps drawn. The answer was built greedily and the wall numbers derived from it: all lit, no clash. | No |
| Trail | Answer path checked by the kit (king moves, 36 squares once); badges worked out from it. | No |
| Tents and Trees | Built by hand; tents checked for no touching; counts and lanterns worked out from the board. | No |
| Checkout | Worked by hand: each finish checked against the closed wedges. | No |
| Heave, Topsy-Turvy, Double Take | Drawn by hand to show the idea. Double Take's scene is a flat stand-in for the painted harbour. | No |

**Today's frames:**
- Captured from the live app with `scripts/shots/capture.ts` (practice, the fixed intro example).
- Checkout, Counterweight and Double Take would not open their play screen in the capture tool, so their "today" is the round's intro screen. It still shows each game's scoring parts.

**To redraw:**

```bash
TODAY_DIR=<capture folder> node docs/mockups/puzzle-twists-dec-2026/source/capture.mjs
```

```bash
node docs/mockups/puzzle-twists-dec-2026/source/pages.mjs
```

The kit uses Playwright and the pre-installed Chromium, and Archivo from `public/fonts`.

## Decisions for Joe

1. **Checkout finishes.** Drop treble finishes on Normal and keep the bull (it closes too)? Recommended: yes.
2. **Checkout dart limits.** Should Normal show a dart limit of 1 to 3 per target? This is what creates the traps. Recommended: yes.
3. **Heave shutter.** Should pushing the gold crate off the plate be refused while anything stands in the shutter? Recommended: yes; the alternative, crushing, is worse.
4. **Lamplighter turning.** A six-step tap cycle on brackets (four facings, then dot, then empty), or tap to place and long-press to turn? Recommended: the tap cycle, because long-press is used nowhere else in puzzles.
5. **Double Take.** Keep today's game with only the hidden difference cut (recommended), or build linked pairs on Normal as drawn?
6. **Counterweight.** Should moving a weight to the other scale count as a hang? Recommended: yes; it is what gives par hangs a decision.
7. **The 30 + 20 split everywhere.** Colour Flood's par bonus halves (40 to 20). Lamplighter, Kakuro, Trail and Tents lose 10 speed for 10 more clean bonus. Confirm per game.
8. **New stamp keys.** `tentsRev`, `lampRev` and `trailRev` are new keys. The alternative is bumping each game's `depthRev`. New keys keep the depth stamps' meaning clean.
9. **Win edge.** Gold for every win and red for every loss, as signed for the retired eight. DESIGN.md section 9 still says the category colour, so section 9 needs updating when the first of these is built.
10. **Topsy-Turvy wall.** If a ball blocks the wall's swing, the turn waits until the space is clear (recommended), or the switch can't be filled while blocked?
11. **Tents.** The twist is OK, not strong. Build it, or keep today's game with the 30 + 20 re-split only?
12. **Colour Flood.** Should Expert's "join only on a colour match" replace the automatic join? Recommended only for Expert.

Round 2 (the rest of the list) waits for Joe's sign-off on this round.
