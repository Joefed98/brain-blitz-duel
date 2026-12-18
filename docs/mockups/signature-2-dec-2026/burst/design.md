# Fission · directional splits (mockup, burstRev 18)

Mockups only: nothing here changes the game. Sheet: `sheet-390x844.png`; clip: `clip.mp4` (8 s); frames in `frames/` (13, the last the rival mini-view); picture checks in `checks.json`. Built by `source/games/burst.{node,page}.ts` from real seeded bot runs of today's sim (burstRev 17, the directional retro reactor; one stored deal per level, see "Anything off"), drawn by today's own renderer (`burstArtGameFor(17).draw`) with the new layer drawn over it.

## Signature in one line

Where your beam meets an atom steers the split: left third, both halves fly right; right third, both fly left; centre, both go straight up.

## Today's problem

Today every split is the same: two halves fly out at ±x with the same kick, whatever you did. Where the halves land is the deal's doing, so a run is mostly "shoot whatever is over you and dodge what comes back". Two good players differ by luck of the bounce, and a loser can't name a decision, only "it came down on me". Today's extras make it worse: DOUBLE, BURST and FREEZE ride on seeded atoms and help whoever happens to hit them, and golden atoms are a second score (25) for being in the right place.

## The rule, exactly (for a builder)

Units are the sim's: 1/256 px (`FP = 256`), 60 ticks a second. `SPEED_X = [410, 495, 580, 666]`, `KICK = 768` (3 px/tick), `GRAVITY = 32`, sizes L, M, S, XS = 0–3, radii `BURST_RADIUS_SMALL = [35, 24, 15, 9]` px (Easy × 1.25).

- **Zone.** On the tick a beam meets an atom of radius r, take dx = beam x − atom x (both in 1/256 px). **Centre** if 3·|dx| ≤ r·256 (the middle third of the atom's width); otherwise **left** (dx < 0) or **right** (dx > 0). Integer test, no floats.
- **Side split** (left or right). The halves (size n = size + 1) fly away from the side you hit: d = +1 for a left hit, −1 for a right hit.
  - inner half: vx = d · SPEED_X[n], vy = −2 · KICK (−1536)
  - outer half: vx = d · ⌊3 · SPEED_X[n] ÷ 2⌋, vy = −KICK (−768)
  So both go the same way, one higher and nearer, one lower and further. Nothing else about flight changes (gravity, walls, floor bounce `burstBounceOf`, ceiling).
- **Centre split.** vx = ±⌊SPEED_X[n] ÷ 4⌋, vy = −⌊5 · KICK ÷ 2⌋ (−1920): both rise high and close together, to be swept as a pair.
- **XS** (size 3) pops as today.
- **Hard: iron atoms.** One atom in each Hard and Expert wave (the seed picks which, stored in the dealt wave) is iron: only a centre hit splits it (as a centre split). A side hit doesn't split it: it is pushed away from the hit, vx = d · SPEED_X[size], the beam is spent (it is not a wasted beam), nothing else counts.
- **Expert: charged atoms.** One atom in each Expert wave (seeded, stored) is charged: its side splits go the other way (d reversed: left hit, both left). Its halves are not charged. Centre is unchanged.
- **Overcharge** is left exactly as it is (burstRev 15 window; atoms in it count twice towards the atoms part, capped): not cut, not added to; decided later.

## What's telegraphed

- **Zone bands:** three pixel bars (6 px tall) under the atom the cannon is under; the band the beam will meet is lit neon (#58ffad, glow), the other two dim. Chevrons in the lit band say the way: `>>`, `<<`, `^^`.
- **Ghost arcs:** dotted arcs (a dot every 5 ticks, about 1 s ahead) of both halves for the lit zone, from the same integer integrator as the sim (gravity, walls, floor).
- **Iron:** grey steel shell; its side bands are grey, only the centre band lights green.
- **Charged:** magenta dashed ring with + / − marks; its ghosts and chevrons are magenta and point the reversed way.
- All of it is drawn from state; nothing is hidden or random on the phone.

## Controls

Today's, unchanged: hold the left or right half of the 44 px row (or the hold zone above it) to move, tap to fire. Aiming a zone is moving the cannon a few pixels under the atom: the lit band follows the cannon live, so the player sees which zone they are on before tapping. One thumb works; two is easier. Targets: both halves 195 × 44 px.

## Joe's standard, point by point

- **Easy to learn:** "hit the side you want it to go away from" is one sentence, and the bands plus ghost arcs show it before the first tap.
- **Hard to master:** small atoms (S r = 15, XS r = 9) leave a 10 px or 6 px centre; reading the bands while moving and choosing which lane each split clears is the skill ceiling.
- **One defining mechanic:** the split direction. Power-ups and golden atoms are cut.
- **Skill not luck:** where the halves go is your choice, not the deal's. The deal still sets where atoms are; the player sets what they become.
- **Harder levels add things:** Easy ghosts on every atom; Normal ghosts only for the atom over you; Hard adds iron (a centre-only target); Expert adds charged atoms (read the colour, steer the opposite way) and two lives.
- **Satisfying to improve:** a split sent into the far corner and a centre split swept as a pair are clean, earned moves; the controlled-split count makes the improvement visible.
- **Replayable:** every seed's wave mix and spawn sides differ, and two players on the same seed steer differently.
- **Visually distinctive yet Joulz:** today's reactor, cannon, pixel HUD and palette; neon green bands match the controls' green; magenta only for charged.
- **Tense and competitive:** the right zone needs you under the atom's edge, close to where it falls; centre splits are greedy (both halves stay high and close) and fast.
- **A loser can name their mistake:** "I hit it centre and the pair came down on me", "I hit the left side so both went right, where I was going". The loss frame traces the atom that ended the run back along its path.

## Levels

| Level | Atoms (every split piece) | Lives | Atom size | Telegraph | Adds |
|---|---|---|---|---|---|
| Easy | 42 | 4 | 125 % | bands + ghosts on every atom | — |
| Normal | 87 | 3 | 100 % | bands + ghosts for the atom over the cannon | — |
| Hard | 103 | 3 | 100 % | as Normal | iron atoms (one a wave) |
| Expert | 125 | 2 | 100 % | as Normal | iron + charged atoms (one each a wave) |

Waves (L, M, S) are today's per level (`BURST_LEVELS_SMALL`): Easy S; M; M; M S; L · Normal M; L; M M; L S S; L L · Hard M M; L; L M; L M; L L · Expert M M M; L M; L M; L L; L L. Splits per run: Easy 18, Normal 39, Hard 47, Expert 57.

## 200 split (all counts the server makes from the replayed sim)

| Part | Max | Count | Full at |
|---|---|---|---|
| Atoms | 90 | atoms popped (every split piece once; Overcharge's double count as today), ⌊90 × popped ÷ full⌋ | Easy 42, Normal 87, Hard 98, Expert 105 |
| Controlled splits | 50 | splits whose two halves are both popped, or have both first touched the floor, without either half coming within 48 px horizontally of the cannon while in the lowest 140 px of the arena; ⌊50 × count ÷ full⌋ | Easy 11, Normal 24, Hard 28, Expert 34 (about 60 % of each level's splits) |
| Clean waves | 35 | waves cleared with no life lost during that wave, 7 each | 5 waves |
| Beam accuracy | 25 | 25 − wasted beams beyond the free allowance (1 each), floor 0; a wasted beam reaches the ceiling without meeting an atom | at or under the free allowance: one per atom popped, at least 20 (Easy 60), as today |
| **Total** | **200** | | |

The controlled-split test is a tally the sim keeps per split: each half's id already carries its parent's (`burstAtomId`: path·2 + side), and a half gets a "came near" flag on any tick it is within 48 px of the cannon's x and below floor − 140 px; the split counts once both halves are gone or have first touched the floor with the flag clear. No part is "planned" or "deliberate": each is a count of sim events.

**The headers in the new frames follow this split**, counted off the real runs tick by tick (`splitOf` in `burst.node.ts`, today's flight read by the new rule): mid-play 144 (atoms 69, controlled 11 → 22, clean 4 → 28, accuracy 25); the flawless bot's finish **200** (87 atoms 90, 26 controlled splits 50, 5 clean waves 35, accuracy 25); the weak run's loss 61; the rival 136; Easy 64, Hard 83, Expert 63 at their frames' ticks. The flawless bot reaches 200 here even on today's ±x splits; on rev 18 it must be re-proved with a bot that aims zones.

## Multiplayer (race, ghost, live, Versus)

1. **Exact ghosts.** The zone is decided by integer positions on the hit tick (beam x and atom x in 1/256 px, the 3·|dx| ≤ r test); the split velocities are integer constants; iron and charged atoms are picked from the seed and stored in the dealt wave. Nothing comes from the device, the clock or another player, so a ghost replay of anyone's input log steers every split exactly as it did for them, and the server replays it to the same score.
2. **A rival at a glance** (frame `new-rival`). The race strip under the header (the app's: a dot a racer, yours larger and gold-ringed) moves on score; the rival card shows their own reactor drawn small by the same renderer, with "Wave 4 of 5 · 4 atoms left", "Controlled splits 13" and "Clean waves 3 of 5". Wave and atoms left say how far they are; controlled splits say how well. A compact mini-view (no reactor) would keep the three lines only.
3. **Every part ticks up live.** Atoms tick on each pop; a controlled split counts the moment its second half pops or lands clear; a clean wave the moment the wave clears with no life lost. Beam accuracy is shown as a live count too: it starts at 25 and only moves once a player's wasted beams pass the free allowance, which itself grows by one with each atom popped, so the live strip shows it as "25 − beams over the allowance" and an opponent's spray of misses costs them points as it happens. The header and the race strip move with each.
4. **Versus hook (named only, not built): "Charge".** Flip the steering of the rival's next atom (it is drawn charged for them, magenta ring, for that one atom).
5. **Pays off from the first 20 seconds.** Wave 1 holds an M (Normal; an S on Easy, two atoms on Hard, three on Expert): its first split, inside the opening seconds, is already a choice of lane, and it counts as a controlled split (⌊50 ÷ 24⌋ = 2 points on Normal) the moment both halves pop clear; the bands and ghosts are there from that first atom.

## Stamp and proof

New stamp `burstRev 18` (above `BURST_REV_DIRECTIONAL = 17`), on Normal and every level. Proof before it is dealt: per level, a seed goes on the deal list only when the flawless bot (human level "perfect", held to human limits) scores exactly 200 through the server replay (arcade-standard-check, the `scripts/arcade-standard/burst.ts` entry; `src/lib/duel/burstLevelDeals.server.ts` rebuilt for rev 18 only). The legacy replay fixtures (`d5-levels-legacy`, `burst-small-legacy`, `burst-ladder-legacy`, the Overcharge fixtures) prove every burstRev ≤ 17 round replays and scores exactly as before. The new self-replay entry goes at the end of the list.

## Kept / cut / changed

- **Kept:** atoms and their sizes, waves (today's per level), lives, the cannon, beam and controls, the wasted-beam rule and its free allowance (now its own part), the reactor look, HUD and palette; Overcharge unchanged (not cut, not added to; decided later).
- **Cut:** DOUBLE, BURST and FREEZE power-ups (and the carriers' "+" drops that bring them); golden atoms and their part (25), judged a pure collectable: they drift by, you shoot them, nothing else changes; the wave-clear time part (35 by clear time).
- **Changed:** the split (one fixed ±x split → three zones, side or centre); core 140 → atoms 90; wave clears by time → clean waves (35, no life lost in the wave); lives −5 each → folded into clean waves; wasted beams −2 each → beam accuracy 25 (−1 each); new: controlled splits 50, zone bands, ghost arcs, iron (Hard), charged (Expert).
- **Fusion (two halves steered into each other merge): not drawn.** Judged honestly: it undoes a split you just earned, and two atoms merging mid-air reads like a collision bug on a phone; it would also be a second goal competing with the one mechanic.

## Risks

- The XS centre third is 6 px wide (S: 10 px): fair for a held cannon that moves 5 px a tick, but it must be tried on device; fallback is a wider centre (2 / 5 of the width).
- Ghost arcs on every atom may make Easy trivial; Normal shows them only for the atom over you.
- Controlled splits full at ~60 % is a first figure; the bots need a zone-aiming model before it can be tuned (today's ±x splits already give the flawless bot 26 of 39 on Normal).
- The deal lists must be re-proved for rev 18 on every level; Expert (105 atoms full, 2 lives, charged) is the likeliest to lose seeds.
- Centre splits keep two halves high and close: they may stack on Hard and Expert waves; check the ceiling (`burstCeilingOf`) keeps them fair.
- The win and loss marquees are today's renderer ("ATOMS 86 / WAVES 4", counted its own way); the new counts are drawn under it.

## Decisions taken

- Zones are thirds of the atom's width (integer test 3·|dx| ≤ r).
- Side split sends both halves the same way, one high-near, one low-far; centre sends both up.
- Golden atoms cut (pure collectable); carriers cut with the power-ups they carried.
- Iron (Hard) and charged (Expert) kept: each gives the player something to do (go centre; read the colour and reverse).
- Fusion not drawn (reasons above).
- Controlled split = neither half within 48 px of the cannon in the lowest 140 px; full figures about 60 % of splits.
- Beam accuracy costs 1 a wasted beam (25 to fill), keeping today's free allowance.
- Versus hook named "Charge" (re-uses Expert's charged atom).
- Rival frame: the full mini-view (their reactor drawn small) plus the app's race strip; the rival is a Good bot on the same deal at the same tick.
- The clip is a scripted scene on a real mid-play state (two S atoms): a left-third hit, both XS right, both swept (CONTROLLED SPLIT +1), then a centre hit, both up, both swept. It runs on the mock's own integrator with the new split velocities, not today's sim. Its last ~2.5 s are the empty chamber.

## Joe's review (18 Dec 2026): signed off

Signed off as drawn. Answers:

- Zones are **thirds**.
- On Normal the ghost arcs show for **the atom directly above you only**.
- **Golden atoms cut.** **Fusion later**, not in this version.
- As drawn: the controlled-split test (48 px, lowest 140 px) and its full figures; the full rival mini-view.
- Versus hook names are placeholders. Overcharge is decided in the scoring pass.
- Builds come later, each proving 200 on every dealt deal through the server replay.
- Added after the review: the [375 × 667 sheet](sheet-375x667.png) (frames in `frames-375x667/`, checks in `checks-375x667.json`), the same runs laid out as the live stage lays them out on the smaller phone.

## today-play vs the real capture (`390x844-play-today`)

- Different deal and moment: the real capture is a fresh round's first tick (wave 1, score 0, 7 atoms left, a golden atom on screen); the mock is a near-perfect bot's run in wave 5 (score 165 on today's scorer, 28 left).
- The progress bar under the header is at the round's clock (the real one full, the mock partway).
- The control row is a DOM replica of `src/puzzles/burst.tsx`: same font, colours, dashed borders, hold-zone line and tag; the ◀ / ▶ glyphs render a pixel or two larger in the mock.
- Arena, cannon, reactor glow, HUD line and atoms are today's renderer itself, so they match.

## Anything off (kit)

- `generatePuzzle`'s seed doesn't come from `runs.ts`'s seeded `Math.random`: three calls with the same deal seed dealt three different seeds. Worked around by storing the four puzzles (seeds 855957879, 1194025825, 1552559434, 292333300) in `burst.node.ts`.
- `import.meta.glob` in `main.ts` was cached before `burst.page.ts` existed ("no page module for burst"); touching `main.ts` (mtime only) fixed it.
- `capture.ts burst` printed "runs in 2.9 s" after `burst.node.ts` changed, yet the new runs (with `split` and `rival`) were used, so the run cache does see node changes.
