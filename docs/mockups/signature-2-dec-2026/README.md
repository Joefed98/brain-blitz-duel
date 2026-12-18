# Signature mechanics, gallery 2 (18 Dec 2026)

Mockups only: docs and pictures. No app code, no stamps, nothing registered, nothing under `src/`. Every proposed score
split still needs its 200-on-every-deal proof through the server replay before a build is approved.

Six games, each given one defining mechanic on **today's live look (main)**: same world, palette, character and HUD,
upgraded, not replaced. For each game:

- **a sheet at 390 × 844 and one at 375 × 667**: today (live on main) beside the new version, frame for frame: mid-play,
  the signature moment (today's closest moment beside it), win, loss; then the four levels, Easy, Normal, Hard and Expert,
  showing what each adds; then the rival view;
- **an 8 s clip** of the signature (390 × 844, 30 fps);
- **a design page**: the rule exactly, what's telegraphed, controls, Joe's standard point by point, the levels, a 200
  split where every part is a count the server makes from the replay, the stamp and proof, risks, decisions and Joe's choices.

**Trimmed and layered (Joe's add-on, 18 Dec 2026).** An extra stays only if it gives the player something to do; pure
collectables and second ways to score go. Each game shows its trimmed set, and its design page lists what is kept, cut and
changed. Everything is on the game's new stamp. Overcharge is left exactly as it is (to be decided later): nothing here
cuts it or adds to it. Joe set each game's 200 split; every part is a count the server makes from the sim.

**Multiplayer (Joe's second add-on, 18 Dec 2026).** Every design must also work in race, ghost, live and Versus play. Each
design page has a "Multiplayer" section covering five points:
1. Every new mechanic comes from the seed and the player's own inputs, so a ghost replay of a run is exact.
2. A rival's ghost or mini-view shows their progress in the mechanic at a glance.
3. Every score part ticks up live.
4. Each game names one Versus attack hook (named only, not built).
5. The mechanic pays off within the first 20 s.

Each sheet's fourth row ("Rival", frame `new-rival`) draws point 2.

| Game | Stamp (proposed) | The signature | 200 | Versus hook | Sheets | Clip | Design |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Five Hands** (`fivehands`) | fiveHandsRev 5 | Visible drafting with free placement: each turn take one of two face-up cards into any open slot of the 5 × 5 table, the other goes face up to the passed line | rows 130 · chosen column 50 · rows two pair or better 20 | Burn | [390](fivehands/sheet-390x844.png) · [375](fivehands/sheet-375x667.png) | [8 s](fivehands/clip.mp4) | [page](fivehands/design.md) |
| **Summit** (`tripeaks`) | tripeaksRev 8 | Every covered card's rank shows faintly, plus one reserve slot that parks a free card to play later; pars from the solver | cards 110 · stock under par 55 · longest run 35 | Fog | [390](tripeaks/sheet-390x844.png) · [375](tripeaks/sheet-375x667.png) | [8 s](tripeaks/clip.mp4) | [page](tripeaks/design.md) |
| **Gemstone** (`matchup`) | matchupRev 16 | A chute above the board shows the next 3 gems entering each column (2 on Hard and Expert); specials gone, so a chosen cascade is the big moment | colour goals 65 · chests home 65 · gems cleared 40 · chute gems 30 | Spike | [390](matchup/sheet-390x844.png) · [375](matchup/sheet-375x667.png) | [8 s](matchup/clip.mp4) | [page](matchup/design.md) |
| **Wavefront** (`wavefront`) | wavRev 19 | Two squadrons a wave, each led by a crowned command ship; while it lives its escorts carry shields (Easy: they dive); down it first and the shields drop | hulls 85 · leaders before escorts 45 · boss parts 40 · lives 30 | Rally | [390](wavefront/sheet-390x844.png) · [375](wavefront/sheet-375x667.png) | [8 s](wavefront/clip.mp4) | [page](wavefront/design.md) |
| **Meteor** (`snake`) | snakeRev 18 | Steer the comet round a ring of small stars and close the loop (a one-square gap counts) to take them all at once | stars 75 · clusters looped 65 · extra stars per loop 35 · clean sectors 25 | Snare | [390](snake/sheet-390x844.png) · [375](snake/sheet-375x667.png) | [8 s](snake/clip.mp4) | [page](snake/design.md) |
| **Fission** (`burst`) | burstRev 18 | Hit an atom's left, centre or right third to steer both halves; zone bands and ghost arcs show the split first | atoms 90 · controlled splits 50 · clean waves 35 · beam accuracy 25 | Charge | [390](burst/sheet-390x844.png) · [375](burst/sheet-375x667.png) | [8 s](burst/clip.mp4) | [page](burst/design.md) |

## How the pictures are made

Every "today" frame is the game's **own renderer** (`src/lib/arcade/…`) drawing a **real state**: a real deal from the
server's generator (`generatePuzzle`, every draw fixed by the app's own `withSeededRandom`, so a re-run deals the same) played by the game's skill-band bot
(`scripts/arcade-skill-bands/`). The header is main's, cropped from a real capture of the live game screen
(`scripts/shots/capture.ts`), with the score bug and time bar drawn over it exactly as the app styles them (Archivo 800 at
120 % width, the 58 px gold line filling towards 200, the 4 px time bar). The "new" frames are the same renderer on edited
real states (cells moved, cards dealt, atoms placed) with only the new pieces painted on top in the game's own style.

```bash
bun docs/mockups/signature-2-dec-2026/source/capture.ts              # all six: runs, frames, clips, sheets, checks
bun docs/mockups/signature-2-dec-2026/source/capture.ts --size=375x667   # the 375 × 667 frames and sheets (no clip)
bun docs/mockups/signature-2-dec-2026/source/capture.ts burst --frames=new-signature --no-clip --reuse-runs
```

`source/` holds the kit (`kit.ts`, `kit.css`, `page.html`, `main.ts`), the Node runner (`runs.ts`), the capture tool
(`capture.ts`, its own Vite server from `vite.config.mjs` on port 5193 serving the repo root), the sheet page
(`sheet.html`) and one pair of modules per game: `games/<id>.node.ts` (the bot runs) and `games/<id>.page.ts` (the frames
and the clip). Run data goes to `source/.runs/` (git-ignored). Every deal is pinned, so a re-run draws the same
pictures: Summit, Gemstone, Fission, Wavefront and Meteor by their puzzles in `games/<id>.node.ts`, and Five Hands by its
recorded run data in `source/pinned/fivehands.json` (8 KB). A full re-run on 18 Dec drew identical frames, except
Meteor's today frames, which differ by 0.4 % of pixels (its renderer's twinkle). Frames are kept as 2× WebP in `<id>/frames/` (390 × 844) and `<id>/frames-375x667/`.

**The 375 × 667 sheets** use the same runs and the same page modules at the smaller phone. The world is laid out as the
live stage lays it out at that size: the game's renderer at the real play-area size (Summit's table fitted by height and
centred on the wood, as main's `fitWorld` does; Gemstone's board, goals and chute fitted into the shorter canvas). Overlays
keep their distance from the screen's foot. Where a label would shrink under 10 px with the world, it is held at 10 px.

## Picture checks

Run by `capture.ts` on every frame (results in `<id>/checks.json`, and `<id>/checks-375x667.json` for the small sheet):

| Check | What it proves |
| --- | --- |
| frame-size | the phone measures the sheet's size (390 × 844 or 375 × 667) and its world canvas is that wide at 2× (measured; before 18 Dec it only reported the size) |
| text-10px-floor | no text on screen under 10 px, canvas text included (font size × the canvas transform's scale) |
| no-ellipsis | no "…" or "..." anywhere |
| no-cut-text | no text overflowing its box, and no label or control laid out past the phone's edge |
| targets-44px | every control marked as a target is at least 44 × 44 |
| world-drawn | the world canvas is really drawn (colour variety) |
| page-errors | no page or console errors while drawing |
| clip-8s-390x844 | the clip is 8.0 s at 390 × 844 |

Results (run locally, 18 Dec 2026, `capture.ts` on all six; 13 frames each):

| Check | Five Hands | Summit | Gemstone | Wavefront | Meteor | Fission |
| --- | --- | --- | --- | --- | --- | --- |
| frame-size | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| text-10px-floor | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| no-ellipsis | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| no-cut-text | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| targets-44px | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| world-drawn | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| page-errors | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| clip-8s-390x844 | PASS | PASS | PASS | PASS | PASS | PASS |

Re-run after Joe's review (18 Dec 2026), both sizes, all six, with the stricter frame-size and no-cut-text: every check
above PASS on all 13 frames of every game at 390 × 844, and the clip check PASS for all six. Results at 375 × 667 (no clip
at this size):

| Check | Five Hands | Summit | Gemstone | Wavefront | Meteor | Fission |
| --- | --- | --- | --- | --- | --- | --- |
| frame-size | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| text-10px-floor | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| no-ellipsis | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| no-cut-text | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| targets-44px | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| world-drawn | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |
| page-errors | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) | PASS (13/13) |

The first 375 run, with the old checks, passed everything while every frame was a 390 phone cut to 375; the measured
checks then failed Fission (its controls off the phone), Five Hands and Summit (labels at 9.3–9.6 px) until fixed.
At 390 × 844 the re-run drew the same frames as before the review, except Summit's new frames (the scores above) and
Meteor's today frames (its renderer's twinkle, under 0.7 % of pixels).

No repo checks were run: nothing outside this folder changed.

## Honest view

- **Strongest:** Summit (the faint ranks and the reserve make it a puzzle you read), Gemstone (the queue already exists
  and is fixed per seed, so showing it costs the sim nothing and kills the luck), Meteor (loops look new and the clip sells
  them).
- **Clear but needs a feel test:** Wavefront (magenta leaders and beams read at once; whether shields make Normal too
  slow is a device question), Fission (zone bands read on a big atom, tight on an XS one).
- **Five Hands** is the biggest change to the game: drafting plus free placement fixes the luck, but the hands now take
  two decisions a turn, so the clocks rise (75 s on Normal).
- **Not proved yet, any game:** every split here is drawn on real runs of today's bots and counted on the new split, but
  no new stamp exists, so none is proved to 200 on every deal. Each design page says what the proof needs. Gemstone,
  Summit and Fission need a bot that reads the new information. Five Hands' rough drafting bot reached 200 on 45 of 60
  decks.

## Decisions taken (Joe was travelling)

1. **Pictures on the live look:** every "today" frame is main's own renderer on a real run. Every "new" frame is the
   same renderer on edited real states, with only the new pieces painted on. The new frames' header scores are counted on
   the new split, so each new win reads 200. Wavefront's and Meteor's level and rival scores rest partly on assumed counts
   (said on their pages).
2. **Five Hands:** pick one of two, put it in any open slot, and the other goes to a face-up "passed" line. The dealt
   five stay in column 1. One hand table at every level. Clocks 90 / 75 / 60 / 50 s. Levels add: Easy the next pair
   dimmed and draws named; Hard only the last 6 passed cards face up; Expert the last 3 and one slot locked until turn 11.
   The column scores live as the best column standing, and at the buzzer that best column counts (before: 0).
3. **Summit:** ranks only (no suit). Any free face-up card can be parked, by drag or tap-tap, and never goes back. The
   speed part is cut. The next stock card shows only on Easy (the next 3). Hard and Expert lose the Ace–King wrap and see
   ranks one layer deep. Expert parks once per stock card. Stock under par lands only on a clear (Joe's answer; at first
   it showed a provisional figure during play).
4. **Gemstone:** chute depth 3 / 3 / 2 / 2. Directional gravity gems tried and dropped: they need a side queue, clutter
   the gems and make cascades harder to read (`matchup/frames/gravity-try.webp`). Ice stays as a scoreless obstacle.
   Stones on Hard and Expert. Chute gems = gems that fell in from the queue during a swap and were cleared by a later step
   of that swap.
5. **Wavefront:** two squadrons a wave, leaders from wave 1, the leader and its six escorts stored at deal. Easy: a live
   leader sends escorts diving. Normal: escorts shielded (two hits or one heavy shot) until the leader falls. Hard: shields
   and dives. Expert: plus a guard. Leaders are magenta (not gold). Boss speed dropped to fit Joe's four parts.
6. **Meteor:** a loop closes when the head touches its own body four or more segments back, or comes within one empty
   square of it in a straight line. A flood fill from the edge decides what is enclosed. Only a loop takes a cluster
   star; running over one pushes it aside (Joe's answer; at first it knocked it out). Clusters at 6, 20, 34, 48 s, growing
   2 × 2 to 4 × 4, each staying until the next appears (Joe's answer); Expert keeps its 8 s fuse. The comet starts 8
   squares long. Clean sectors: a 2 × 3 grid, banked live.
7. **Fission:** zones are thirds. A side hit sends one half high and near, the other low and far. Controlled split = no
   half comes within 48 px of the cannon in the lowest 140 px. Golden atoms cut as a pure collectable. Fusion left out
   (it undoes the split and would look like a collision bug). Iron atoms on Hard and charged atoms on Expert kept: each
   gives a thing to do.
8. **Overcharge** is untouched in all six, as asked.
9. **The rival frame** draws each game's ghost or mini-view in the app's panel style. Gemstone's uses main's header race
   strip.

## Joe's review (18 Dec 2026): all six signed off as drawn

| Game | Answers |
| --- | --- |
| Five Hands | Keep the "not 200 on every deal" exemption (Five Hands stays the one named exception). |
| Summit | As drawn: Hard has no Ace–King wrap; Expert one park per stock card; Easy the 3-card peek. **Stock under par shows only after a clear.** |
| Gemstone | Easy 3 ahead plus the hint; stones on Hard and Expert; no 4-line reward. |
| Wavefront | As drawn: leaders from wave 1 on Easy, magenta, the Expert guard kept. |
| Meteor | **The head pushes a cluster star aside** (not out); **a cluster lasts until the next appears**; sectors 2 × 3. |
| Fission | Thirds; on Normal ghost arcs for the atom above you only; golden atoms cut; fusion later. |
| All six | Versus hook names are placeholders. Overcharge is decided in the scoring pass. Builds come later, each proving 200 on every dealt deal through the server replay. |

Each design page now has a "Joe's review" section in place of its choices. Where Joe didn't answer a choice, it is
recorded as drawn.

### Changed after the review

- **Wavefront's rival caption** read "R / a" on the sheet: its caption was a single string, so the sheet took its first
  two letters. It now reads in full, and `sheet.html` accepts either form.
- **Summit's scores** no longer include stock points before a clear: mid-play 57 (was 78), the signature 87 (was 120),
  the levels 101 / 37 / 78 / 40 (were 134 / 50 / 101 / 51), the rival 57 against their 56 (was 78); the win stays 200, the
  stuck loss 92. The clip's header follows. Its design page's score and Multiplayer point 3 say so.
- **Meteor's rules text:** the push aside (where the star goes), the cluster staying until the next, and clean sectors no
  longer mention knocked-out stars. No frame showed a knocked-out star or a cluster clock below Expert, so no frame changed.
- **375 × 667 sheets** for all six (above), and two kit fixes that the small sheet exposed: the phone takes its size from
  the sheet (before, every page drew a 390 phone cropped to 375), and frame-size and no-cut-text now measure it.

### Decisions taken after the review

- Meteor's Expert keeps its 8 s fuse: Joe's "until the next appears" answered the Normal timing question, and Expert's
  fuse is the new thing that level adds, signed off as drawn. Joe can still drop it.
- Meteor's push: one square on in the head's direction, else to its left, then its right; if none is free the star stays
  under the head, uncollected.
