# New game ideas: solo mockup galleries (Dec 2026, round 2)

Mockups only. No game code, no registry change, no stamp, nothing under `src/` or `supabase/`.
Round 2 redraws the nine ideas from Master Plan V2.1 section 8 to Joe's notes and adds six new games (Landing Lights, Untangle, Round Trip, Touchdown, The Haul, True Colours). Every game is drawn as a **solo, identical-deal** game.

**Every page now uses:**
- the signed shared header (#739 Hybrid A: the 46 px ring at the left, with the game's motif inside and red digits for the last 10 s);
- the answer reveal (#745 option B, score at the top);
- the board or world centred between the header and the controls, with the category or group colour gradient behind it;
- win and loss finishes drawn in the world itself, plus a small plaque.

Each game has:
- 20 pictures: start, play 1, play 2, win, loss, reveal, easy, normal, hard and expert, at 375×667 and 390×844;
- a contact sheet;
- an 8 s clip of play, as `clips/<id>.mp4` (sharp) and `clips/<id>.gif` (plays on GitHub);
- a design page with a "Round 2: what changed" section (new games: what was asked and what is drawn), an honest note, and one question with a stop rule.

| Game | Kind / group | Sheet | Clip | Design page |
| - | - | - | - | - |
| The Divide | Arcade · Joulz, lead game | [sheet](../../../screenshots/new-games-dec-2026/divide-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/divide.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/divide.mp4) | [page](games/divide.md) |
| Gold Rush | Arcade · Retro | [sheet](../../../screenshots/new-games-dec-2026/goldrush-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/goldrush.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/goldrush.mp4) | [page](games/goldrush.md) |
| Codebreaker | Puzzle · Logic | [sheet](../../../screenshots/new-games-dec-2026/codebreaker-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/codebreaker.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/codebreaker.mp4) | [page](games/codebreaker.md) |
| Blueprint | Puzzle · Pattern | [sheet](../../../screenshots/new-games-dec-2026/blueprint-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/blueprint.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/blueprint.mp4) | [page](games/blueprint.md) |
| The Reactor | Arcade · Joulz | [sheet](../../../screenshots/new-games-dec-2026/reactor-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/reactor.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/reactor.mp4) | [page](games/reactor.md) |
| Outpost | Arcade · Strategy (new id) | [sheet](../../../screenshots/new-games-dec-2026/outpost-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/outpost.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/outpost.mp4) | [page](games/outpost.md) |
| Vertigo | Arcade · Action | [sheet](../../../screenshots/new-games-dec-2026/vertigo-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/vertigo.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/vertigo.mp4) | [page](games/vertigo.md) |
| Puck Rush (was Air Strike) | Arcade · Sports | [sheet](../../../screenshots/new-games-dec-2026/puckrush-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/puckrush.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/puckrush.mp4) | [page](games/puckrush.md) |
| The Vault | Puzzle · Attention (now really Logic) | [sheet](../../../screenshots/new-games-dec-2026/vault-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/vault.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/vault.mp4) | [page](games/vault.md) |
| Landing Lights (new) | Attention · real time, 75 s | [sheet](../../../screenshots/new-games-dec-2026/landing-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/landing.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/landing.mp4) | [page](games/landing.md) · [drawing test](landing-test.html) |
| Untangle (new) | Puzzle · Pattern | [sheet](../../../screenshots/new-games-dec-2026/untangle-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/untangle.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/untangle.mp4) | [page](games/untangle.md) |
| Round Trip (new) | Puzzle · Logic | [sheet](../../../screenshots/new-games-dec-2026/roundtrip-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/roundtrip.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/roundtrip.mp4) | [page](games/roundtrip.md) |
| Touchdown (new) | Arcade · Retro | [sheet](../../../screenshots/new-games-dec-2026/touchdown-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/touchdown.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/touchdown.mp4) | [page](games/touchdown.md) |
| The Haul (new) | Puzzle · Number | [sheet](../../../screenshots/new-games-dec-2026/haul-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/haul.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/haul.mp4) | [page](games/haul.md) |
| True Colours (new) | Puzzle · Speed | [sheet](../../../screenshots/new-games-dec-2026/truecolours-sheet.png) | [gif](../../../screenshots/new-games-dec-2026/clips/truecolours.gif) · [mp4](../../../screenshots/new-games-dec-2026/clips/truecolours.mp4) | [page](games/truecolours.md) |

`index.html` lists every picture and clip. Open a game's `<id>.html` with `?s=<state>` to see one state live; `?s=clip&t=<seconds>` shows one frame of the clip.

## Round 2 changes to the nine

- **The Divide:** everything kept.
  - Claimed land fills with lit gold circuitry that sweeps out from the point where the loop closed.
  - The trail shows what a cut would cost ("−n% if cut", the land at risk hatched). On a cut, the wire shatters and a cracked life appears.
  - The clip's peak is the "Close!" near miss.
- **Gold Rush:**
  - At the exit, two big signs in the cave and two tinted keys make the choice: Exit (bank N gems) or Deeper (×1.5 gems, more rocks).
  - A rock wobbles for one beat before it drops, with shake marks, grit and a dashed landing line.
  - The d-pad moved into the control band.
- **Codebreaker:**
  - All marks are one gold, told apart by shape: solid dot (right place), hollow ring (wrong place), dash (nothing).
  - Expert pegs are 29 px at 375 wide (were 22).
  - The Cryptogrid challenge also called "Codebreaker" is noted as a later rename, suggested "Cipher Breaker". `src` is untouched.
- **Blueprint:**
  - From Normal up, your shadows update only when you press Check. After a move they go stale, and a missed Check costs 5. Easy stays live.
  - The build view is larger and the goal shadows smaller: Expert cubes are 37 px at 375 wide (were 26).
- **The Reactor:**
  - Three pads at every level. Harder levels come from narrower bands, faster drift and longer alarms, with later steps hidden on Expert.
  - One alarm at a time, gauges about twice the height, far fewer labels. The spark lines no longer cross POWER.
- **Outpost:**
  - Redrawn dark and lit like Gemstone and Coral Pop: crystal towers, glass orbs, a glowing road.
  - New real-time skill: tap a tower to fire its special (Chain, Freeze, Barrage), with a cooldown ring on each tower.
- **Vertigo:** auto-forward run with a chase camera behind the ball; steer and hop only. There are gaps, glass bridges, tiles that wobble then drop, and sliding platforms.
- **Puck Rush** (renamed from Air Strike):
  - A keeper bot mallet guards the goal, so every shot must beat it. Its reach ring and its read of the shot are drawn.
  - The aim line shows rail bounces, and a goal that wrong-foots the keeper scores a bonus.
- **The Vault:** the mini-games are gone. Each vault is one Tumblers lock solved by deduction: a click count of right pins plus one binding pin with a higher or lower arrow. Bank or risk sits only between vaults.

## Honest keep-or-drop: the three that had to prove they are not other games

| Game | Against | Verdict |
| - | - | - |
| Vertigo | Tilt | **Keep for one playable test, not a commitment.** It no longer plays like Tilt (no maze, no tilting world; you read the line at speed). But a still still reads as "a ball rolling on a track". Its nearest relatives are now the retired Rooftop Run and Swerve, and the auto-runner genre is crowded. Swapping the ball for a spark or a craft would fix the look. |
| Puck Rush | Rally | **Keep, for a test.** With a keeper it is about attack (beating a defender), where Rally is about defence. It reads as air hockey against a goalie. Risk: the hand movement is still Rally's drag-a-mallet, and one bank shot might always beat the keeper. |
| The Vault | Charge & Bank | **Drop.** It is no longer Charge & Bank, but "how many pins are right, not which" is Codebreaker's core, and it would sit beside Safe Cracker as a second lock puzzle. The bank choice only matters on Hard and Expert. The binding-pin arrow is worth keeping as a later Codebreaker or Safe Cracker rule. |

## The six new games: is it fun and skilful?

- **Landing Lights** (Attention, real time):
  - Very likely fun. Drawing a path and watching the plane follow it is satisfying, and the warning ring, redraw and clear give a peak many times a round. The skill is real: triage, and keeping paths apart in time as well as space.
  - Risks: tidy wide loops might flatten the top on Easy and Normal, and path-drawing air traffic is a known mobile genre. Ours has its own name, look, rules and levels; the adviser should check it anyway.
  - **`landing-test.html` is a real drawing test page to open on a phone.** It passed a synthetic-drag test: a plane followed the drawn path to within 8 px and landed, and a head-on touch ended the run.
- **Untangle** (Pattern, calm puzzle):
  - A proven calming puzzle, and the last crossing clearing is a good moment. Deals are real and solvable in par; every crossing count on screen is computed.
  - The skill is real but narrow, and Easy and Normal can be fiddled through, which only the moves par punishes. Expert is busy on a phone.
  - Distinct from Chroma Lines, Pipeline and Island Link (no grid; you move points).
- **Round Trip** (Logic):
  - Logic, not Strategy: one provably best answer, found by thinking, scored against it like the Logic puzzles. Strategy is an arcade group.
  - The best loop is exact. Held–Karp gives 431.150, 442.069, 482.055 and 465.943 km for the four maps, and a full brute force of every loop matches on all four (`src/roundtrip-solve.mjs --all`).
  - Skilful but with a short ladder: people are good at short loops by eye, so the length score spans only 0 to 10% over. Calm rather than exciting, and the Expert river is its best idea. A solid shelf puzzle, not a lead game.
  - Towns are at least 39 px apart at 375×667. The real phone problem is the finger hiding the next town.
- **Touchdown** (Retro):
  - Yes, if the controls feel right. A soft central landing is a strong "nailed it" moment, and a gust on short final is real tension. Fuel planning carries across pads.
  - Risks: three buttons on glass, and it is slower than most Retro games.
  - It shares the "push up against gravity" move and gold-saucer colours with Hover, but is otherwise different: no scrolling, plus turning, a fuel budget and landing. Keep the craft's outline unlike Hover's disc.
  - The empty-tank loss is described but not drawn (the crash is drawn).
- **The Haul** (Number):
  - Skilful (read the gap, start big, spot pairs), but only moderately fun: quiet arithmetic between taps.
  - Not luck: all bars are visible, every target is a hidden subset of the shown bars, and a subset-sum count proves 1 to 3 exact answers per haul. Every deal is listed on the design page.
  - Close cousin of Checkout. Ranked below Untangle and Round Trip.
- **True Colours** (Speed; a name and objects of our own):
  - The most immediately fun of the new ones: a one-line rule, a tiny puzzle on every card, and decoys that cause funny wrong grabs. Skill is real on Hard and Expert (trick cards); on Easy and Normal it turns into tap speed once the odd-one-out shortcut is learnt.
  - Every dealt card has exactly one right answer, which the deal asserts.
  - Speed over Attention: it is scored on reaction time to a fresh card, and Speed is the app's reaction-time category. Reaction is only 40 of the 200 because phone touch timing wobbles by 2 to 5%.
  - The rule itself is that tabletop game's mechanic. The name, objects and art are ours, but the adviser should look before any build.

## Things Joe should know

- **Codebreaker name clash:** a later rename of the Cryptogrid (`codeword`) challenge title (suggested "Cipher Breaker"); the id never changes. Not done here.
- **Air Strike is now Puck Rush:**
  - id `puckrush`;
  - the old `airstrike` page, pictures and sheet are removed;
  - proposed stamp `puckRev` 1 on its design page.
- **Proposed scoring and stamps** on the design pages are proposals only, nothing is built.
- **Gold Rush loss** still scores dig points only; a carried-gem credit is still an open proposal.
- **Soft spots left** (not check failures):
  - The Reactor's Expert step tiles are about 46 px wide, with 10 px names.
  - Vertigo's ball is small in the win and loss pictures.
  - True Colours' Expert card word is 11 to 13 px.
  - Outpost's reveal tags are tight at 375×667.
- **Reveal titles** are kept short ("Won", "Held") because the strip beside a three-digit score is about 98 px wide at 375 px.

## Checks run (picture run, this round)

All run locally from the repo root on the final kit:
- **`build.mjs`** for all 15 pages: pass.
- **`shoot.mjs`**, 300 pictures (15 games × 10 states × 2 sizes): **pass**. No console errors, no network requests, no text under 10 px, no "…" cut text, nothing past the screen's edge.
- **`sheet.mjs`**, 15 contact sheets: pass.
- **`clip.mjs`**, 15 clips of 160 frames (8 s at 20 fps): **pass** in each game's run. Each run checks for console errors, network requests, text under 10 px and "…" every whole second.
- **`roundtrip-solve.mjs --all`:** pass. The Held–Karp tours match a full brute force on all four maps.
- **The Haul's deal check:** pass. The subset-sum count agrees with checking every subset on all 20 hauls.
- **True Colours' deal check:** pass. Exactly one answer per card on every level.
- **Landing Lights drawing test** (Playwright, synthetic pointer drags): pass.

No app checks were run, because no app file changed. Nothing has been tried on a phone; Joe does device testing.

## Rebuild

```bash
node docs/mockups/new-games-dec-2026/src/build.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/shoot.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/sheet.mjs <id>
CHROMIUM_PATH=/opt/pw-browsers/chromium node docs/mockups/new-games-dec-2026/src/clip.mjs <id>
node docs/mockups/new-games-dec-2026/src/index.mjs
```

`<id>` is one of `codebreaker blueprint vault vertigo puckrush goldrush reactor divide outpost landing untangle roundtrip touchdown haul truecolours`.
The kit is in `src/kit.css` and `src/kit.js`. The fonts are Archivo and Press Start 2P (OFL licences in `assets/`).
