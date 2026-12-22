# Touchdown (`touchdown`, `touchdownRev` 1), a Retro game

Land a small craft on a run of pads against gravity, a drifting wind and gusts, on one tank a pad. Built to the signed
round-3 mockup (#752, `docs/mockups/new-games-dec-2026/`, design page `games/touchdown.md`): Retro pixel art, a springy
tilt slider for the left thumb and a THRUST pad for the right. Born on the arcade scoring standard at revision 1, on
the deterministic arcade engine (60 ticks a second, integer 1/256 px positions and 1/4096 px a tick velocities, a
quarter-degree sine table, the seeded PRNG in the deal only, no floats or clock in the sim).

Files: sim `src/lib/arcade/touchdown.ts`, art `src/lib/arcade/touchdown.renderer.ts`, round plumbing
`src/lib/duel/touchdown.ts` (`touchdownDealOf`, encode / decode, `replayTouchdownRun`), deal
`src/lib/duel/touchdownDeal.server.ts` (built by `scripts/touchdown-deal.ts`) and `src/lib/duel/touchdown.server.ts`
(`generateTouchdown`), stage `src/puzzles/touchdown.tsx`, oracle `scripts/touchdown-oracle.ts`, check
`scripts/touchdown-check.ts`, arcade-standard entry `scripts/arcade-standard/touchdown.ts`, levels
`src/lib/levels/touchdownLevels.data.ts`, the Games page picture `src/lib/levels/pictures/retro-action/touchdown.tsx`,
sheets `scripts/shots/touchdown-shots.ts`.

## The rules as built

- **The world** is 390 × 448 px: a ground of 33 columns of 12 px, a pad, the craft dropping in at y 110 with the
  deal's sideways drift. The round is 75 s (4,500 ticks).
- **The craft** is the mockup's pixel sprite (3 px art pixels); it collides cell by cell with the ground and the pad
  as drawn (a rotated sprite's cells sample the art exactly as the renderer draws it), so what you see is what hits.
- **Gravity** pulls every tick; **THRUST** (held) pushes along the nose and burns one tick of fuel a tick.
- **The lean**: the tilt slider has 9 steps, 7.5° apart (level in the middle, 30° each side). The craft turns
  towards the step the knob is on at a fixed rate (half a degree a tick) and stays there; let go and the knob springs
  back to level and the craft turns back.
- **Wind** drags the sideways speed towards the pad's wind (drifting, its speed per the level). **Gusts** roll in from
  one side as a front at 2 px a tick, 150 px deep; inside a gust the wind is the gust's. A chip counts down to it.
- **A tank a pad**: it refills when the next pad starts. Dry: the burn stops, TANK DRY shows and the run ends where
  the craft comes down (a soft landing on that pad still counts).
- **Landing**: only the legs touch, both feet on the pad, the fall speed under the level's limit and the tilt under
  its limit. Anything else is a crash and ends the run. After a landing a 1 s hold, then the next pad. The last pad
  landed wins.
- **The score bands** on the deck are judged on the craft's centre: the gold band is the middle 12% each side; the
  green band runs out to halfway between the gold's edge and the furthest the centre can sit with both feet still on
  the deck (`touchdownCentreBands`, so every band can be landed on at every level); the amber edge beyond.
- **Hard** sets the pad on a raised ledge (terrain 1); **Expert**'s pad is a 72 px deck on a rail between two
  spires, sliding (terrain 2).

### Input format

One kind, 10 (`ARCADE_INPUT_BUTTON`): `a` = the slider's step 0 … 8 (4 level), `b` = the thrust bit. The phone sends
an event on the tick either changes (the slider, the THRUST pad, or ← → / A D and Space / ↑ / W on a keyboard); the
server replays the log through the same step. Checkpoints every 300 ticks (tick, pad, ended, checksum) catch a desync.

## Levels

| Level | Pads | Pad | Gravity | Thrust | Safe fall | Tilt limit | Wind | Gusts a pad | Tank | Par fuel a pad |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 4 | 14 columns | 11 | 34 | 2.0 | 10° | none | 0 | 480 | 150 |
| Normal | 5 | 10 columns | 18 | 41 | 1.5 | 8° | 200 … 820 | 0 … 1 | 480 | 120 |
| Hard | 6 | 7 columns, on a ledge | 18 | 43 | 1.2 | 6° | 400 … 1100 | 1 … 2 | 480 | 100 |
| Expert | 6 | a 72 px sliding deck | 25 | 52 | 1.0 | 5° | 300 … 1100 | 1 … 2 | 480 | 90 |

Gravity and thrust are 1/4096 px a tick per tick; wind 1/4096 px a tick; the tank and par fuel in ticks of burn.

## Scoring (the arcade standard: parts sum to exactly 200)

| Part | Max | Measure |
| --- | --- | --- |
| Pads landed | 120 | The pads landed on a straight line, full at the level's pads |
| Softness | 30 | Each pad's share: full at half the speed limit or slower, none at the limit |
| Centre | 30 | Each pad's share: full in the gold band, half in the green, none on the amber edge |
| Fuel | 20 | The fuel left at the landings on a straight line, full at the level's par a pad |

A run with no input scores 0; any played run at least 1.

## The deal and the proof

Each level deals from its own list of 120 seeds (`touchdownDeal.server.ts`): `generateTouchdown(roomSeed, level)`
picks one by the room seed, so every player in a room flies the same pads, wind and gusts; Normal stores no `level`.
Every listed seed was flown by the oracle (a set of pilots per pad, each landing accepted only soft, in the gold band
and on at least the par fuel) and its log replayed by `replayTouchdownRun`: **all 480 score exactly 200, unflagged**
(touchdown-check, every run). Seeds the oracle could not fly perfectly were left out while building the lists
(easy 1, normal 49, hard 307, expert 435), so the list is the deal and the proof is on every dealt seed.

## Sheets and differences from the signed mockup

The built game's frames are in `screenshots/new-games-dec-2026/touchdown/built/` beside the mockup's
(`screenshots/new-games-dec-2026/touchdown/` on #752), with side-by-side sheets `touchdown-side-by-side-375x667.png`
and `touchdown-side-by-side-390x844.png` (mockup left, built right). They are the real practice page, played through
the dev audit hook by `scripts/shots/touchdown-shots.ts` (the oracle's log for the deal the page was given), plus the
rooms' reveal map drawn by `touchdownRevealArt` in the dev page (`touchdown-reveal-map-*.png`).

Every difference, compared at both sizes:

1. **Header.** The mockup draws the shared header of #760 (big title, a ring that turns red with the last seconds:
   play B's red 7). #760 is not on `main`, so the stage has `main`'s header (small title, the round clock as a bar
   under it, the score right). The game takes the shared header when #760 lands; nothing here draws its own.
2. **Reveal.** The mockup's reveal is #745 option B (188 / 200 at the top, the info row "Pad 5 · 0.4 down · 1° · 1 px
   off" and "Soft & central", the map). On `main` practice shows its results screen (`reveal`). The map is built
   (`touchdownRevealArt`, drawn by revealRenderers for rooms): the last pad's world, the path dotted in cyan with the
   burns in amber, START, and each gust ringed with "GUST: LEANT IN" or "GUST: DRIFTED"; the info row comes with
   #760's reveal. The built map shows the whole world; the mockup's map is cropped to the card.
3. **The world's frame.** The mockup's world sits in a rounded card inset 8 px with a rim (cyan on the win, red on the
   loss). The built world runs full width with no card or rim (the loss has the red vignette, no rim).
4. **Tall screens (390 × 844).** The world is a fixed 390 × 448 fitted to full width and anchored to the controls; the
   sky runs on above it to the pills. So on 390 × 844 the craft starts lower on the screen than the mockup draws it,
   just under the start hint's lines, and there is more sky over the planet.
5. **The finish frames.** The mockup's win and loss drop the control band and run the world to the bottom; the built
   page keeps the band, dimmed, under the world.
6. **Numbers.** The built runs are the oracle's (perfect pads), so the win is 200 (mockup 188), the landing juice
   "+36 SOFT & CENTRAL" (mockup "+38"; it is that pad's real gain), and the loss 86 to 90 (mockup 64: two perfect pads
   before the crash). The loss card's line is the real one ("Too fast: 4.1 down, 30° tilt").
7. **Gauges.** The same four tiles, icons and colours; the values are the run's. The built frames often show tilt
   30° in red because the oracle leans hard and early.
8. **Play A.** The mockup's gust comes from the left on pad 2 with the chip pointing right; the built gust's side is
   the deal's (from the right at 390 × 844, pad 2; pad 1 at 375 × 667).
9. **Win.** Lamps, beams, sparks and the plaque are there; the built floodlight beams are narrower and fainter than
   the mockup's wide haze, and the juice sits higher (over the planet's line).
10. **Loss.** The fireball, ring, debris and vignette match; at the frame's moment the hull on its side is still
    under the fireball, where the mockup shows the burst fading over it.
11. **Hard.** The mockup's TANK DRY frame has the craft mid-sky and the ghost falling short of the ledge; the built
   frame holds the burn from the pad's start until dry, so the craft is near the top with the chip under it and the
   ghost running down to the ledge's foot. The THRUST pad reads EMPTY in red in both.
12. **Expert.** The spires, rail and deck match; the built frame also has a gust front passing at the right edge.
13. **Level frames** are 1.6 s into the oracle's run, so the craft is leaning and burning; the mockup draws it level
    and burning.
14. **The ghost line** is drawn in amber while the landing it predicts is not safe (most of the early fall) and green
    once it is; the mockup's level frames show it green.
15. **Pills.** The pad pill's count and the level pill are white in the shared HUD pill (`drawHudPill`); the mockup
    tints the count cyan and the level grey.
16. **The start frame**'s ghost thumbs and reach rings match the mockup's (they show until the first touch).
17. **The bottom.** The mockup's THRUST pad ends 16 px above the screen's bottom. The built page uses the Retro
    full-height pattern (`portraitFill`, as Fission, Spacewalk and Wavefront): the play column runs to the bottom
    and the control band keeps its own 16 px gap, shrunk by any home-bar inset, so THRUST ends 16 px up without a
    home bar and on the inset line (34 px) with one. arcade-play-check, bottom-clearance-check and
    arcade-device-bottom-check do not know this pattern yet and report the same column and aspect lines for
    Touchdown as for those three games.
