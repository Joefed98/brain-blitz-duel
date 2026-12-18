# Home Run (`homerun`): first gallery

Sports. Coming back as a 3D night ballpark where the controls carry the game (Joe's decision, 18 Dec 2026). Proposed on a
new stamp (`homerunRev` 7); rev 1 to 6 rounds replay and score exactly as today (`docs/arcade-standard/homerun.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

rev 5 (rev 6 on level deals): one innings, 117 s, up to 40 seeded pitches. A swipe swings (its direction aims), leaving
a pitch takes it; balls, strikes, walks and three outs; Contact or Power locked at the release; seven fielders who shift
each pitch; singles to home runs from where the ball lands. Drawn in 2D from behind the plate (navy batter, night
ballpark). Kept: the innings and the count, the swipe to swing, Contact and Power, the shifting field, the navy batter
and the night park. New: 3D, the pitch read (seams and spin shown in a lens as it leaves the hand), lit gaps between
fielders, a shift per batter shown on a radar, and contact that places the ball.

## Rules

- One innings: three outs or 120 s. A seeded run of pitches, the same for every player in a room.
- **Read the pitch**: as the ball leaves the hand a lens beside the pitcher shows its seams turning. The seam pattern
  and spin say the kind (four-seam fastball: tight backspin, a fine blur; curveball: a red dot of topspin, tumbling;
  slider: a tilted dot; changeup: slow, open seams). Easy and Normal name it; from Hard the lens is gone and you read
  the seams on the ball itself.
- **Swing or take**: a swipe swings, its direction aims (pulled to left field, pushed to right). Leaving it alone takes
  the pitch. Ball, strike, foul and walk as today; three strikes an out, four balls a walk.
- **Contact places the ball**: the swipe's timing against the plate tick and its direction set the line; Contact gives a
  wide window and a line drive, Power a narrow window and carry to the wall. A perfect tick goes exactly where you aimed.
- **Gaps and the shift**: each batter the seven fielders shift (seeded, shown on the radar before the first pitch). The
  gaps between them are lit on the grass. A ball landing in a gap is a hit; landing in a catch area is an out.
- Runners advance by the hit's bases as today; runs score on the bases diamond in the count board.

Every rule is integer and on the sim tick (CLAUDE.md rule 1): the pitch's kind, spin and path are fixed by the plan;
the lens is drawn from the plan, never from the render.

## Controls (phone)

The controls bar holds a two-way Contact | Power switch (44 px targets) and the swipe pad beside it: "Swipe to swing".
The hint underneath reads "Swipe towards a gap to aim. Leave it alone to take." Swipe up and across the pad: its
direction is the aim, its moment the timing; no swipe is a take. Easy adds a timing ring that closes on the plate.
Computer: drag the same way; C and P switch, Space swings straight.

## Scoring (200)

| Part | Max | How it pays |
| --- | ---: | --- |
| Runs (core) | 100 | straight line, full at 10 runs |
| Home runs | 30 | 10 a home run, up to 3 |
| Gap hits | 30 | 6 a hit landing in a lit gap, up to 5 |
| Good eye | 20 | 4 a taken ball outside the zone, up to 5 |
| Perfect contact | 20 | 5 a perfect-tick hit, up to 4 |
| **Total** | **200** | |

A home run or a gap hit also counts its runs in the core, so a feature never costs core. No input scores 0. To be
proved: a flawless innings (ten runs, three home runs, five gap hits, five good takes, four perfect swings) reaches 200
on every dealt deal through the server replay (Joe's standing rule), before any build is approved.

## The signature mechanic

**Reading the spin, then placing the ball in a gap.** The lens shows the seams turning as the pitch leaves the hand;
you decide swing or take from what you see, then aim the swipe at a lit gap in this batter's shift. The count is the
pressure: two strikes and you must protect, three balls and the pitcher must come to you.

## Levels

| Level | What it adds |
| --- | --- |
| Easy | Fastballs and changeups only; the lens names every pitch; a timing ring closes on the ball; a wide perfect window |
| Normal | Curveballs join; the fielders shift for each batter (pull, straight or oppo); the lens still names the pitch |
| Hard | Sliders join and pitches tunnel (the same release, then they split); no lens: you read the seams yourself |
| Expert | A late-dropping splitter; the pitcher changes his arm slot; a deeper shift and a centre fielder who climbs the wall |

Each step adds a thing to read (a new pitch, tunnels, a changing arm slot, a deeper shift), not only a faster pitch.

## Joe's eight points

1. **Easy to learn, hard to master**: swipe or leave it; mastery is reading spin and placing a ball into a moving gap.
2. **Mechanically distinctive**: the spin lens plus gaps between shifted fielders; no other Joulz game asks you to read
   a ball's rotation.
3. **Skill not luck**: every pitch seeded and shown, every shift on the radar before the pitch; the same swipe on the
   same tick always gives the same hit.
4. **Harder levels add complexity**: new pitches, tunnels, no lens, a changing arm slot and a deeper shift.
5. **Satisfying to improve at**: laying off a slider for ball four and splitting the gap for a double feel earned.
6. **Replayable**: a new pitch run and new shifts each deal; the count makes every at-bat different.
7. **Visually distinctive yet Joulz**: a floodlit 3D park, the count board and radar in Joulz chips; gold only for the
   perfect tick, the home run and the score.
8. **Competitively engaging**: full counts, runners on, the last out; a home run with two on swings a room.

## Risks

- The swing must feel superb on a phone: the swipe-to-plate latency (6 ticks today) and the swipe's aim need Joe's
  device test before anything else.
- The lens could become a crutch that replaces watching the ball; from Hard the lens is gone, so the real ball
  stays the thing to watch.
- The ball is drawn 1.8× in the gallery to read on a phone: that breaks the bounds rule (CLAUDE.md rule 3) unless the
  sim's contact box grows with it; to be settled before a build.
- 3D on low-end phones: the 2D renderer stays as the fallback (docs/three-engine.md), with the gaps and the lens in 2D.
- Score proof: Expert's splitter, arm slot and wall-climbing fielder must still allow a 200 on every dealt deal.

## Look

Night park under four light towers, two tiers of lit fans, a padded wall marked 375, 400, 375, the "Joulz Park"
scoreboard. The batter keeps navy (#7). Gaps glow cyan on the grass; the radar shows the shift as dots in a fan. Win: a
fastball over the centre-field wall, fireworks over the stands, the scoreboard flashing gold. Loss: a called third
strike with the bases loaded, the lights dim under a red edge. The reveal is a spray chart of every ball you hit.

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.
