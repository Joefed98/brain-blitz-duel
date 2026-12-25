# Puck Rush (Sports, `puckrush`, was "Air Strike")

**Goal:** score a target number of goals at air hockey past a keeper bot that guards the goal.

## Round 3: premium pass

**Clip (8 s, Blender frames):** [puckrush.gif](../../../../screenshots/new-games-dec-2026/clips/puckrush.gif) · [puckrush.mp4](../../../../screenshots/new-games-dec-2026/clips/puckrush.mp4). The puck slides to the spot. The thumb pulls down below it, then flicks right as it lets go. The aim curls round the keeper, who chases the straight line to the right. The puck bends into the left corner, the goal light flashes gold and the rails turn gold ("Curled past +4"). Then the next serve: a straight one-timer, saved, and the rebound comes back down.
Contact sheet (round 2 beside round 3): [puckrush-sheet.png](../../../../screenshots/new-games-dec-2026/puckrush-sheet.png). Round 2 clip: [round-2/puckrush.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/puckrush.gif).

**Look: real 3D, an arena table.** The table is built in Blender (`src/3d/puckrush.py`) and rendered with Cycles. The stills and clip frames stand for what the app's 3D engine would draw live with three.js, from the same Blender models (`docs/three-engine.md`).
- **Camera.** Low and behind your end, looking down the table to the keeper's goal. Your gold mallet is big and close; the keeper is small and far, under the goal light.
- **Surface.** Deep-blue glossy top with a clear coat and a grid of air holes. The two strip lights over the table reflect as long streaks down it, and the rails, puck and mallets reflect in it.
- **Rails.** Dark metal with a neon strip on the inner edge: green in play, gold on a goal and on the win, red on the loss. The table's apron glows the same colour onto the arena floor.
- **Puck and mallets.** The puck is red rubber with a chrome rim and a white ring. Your mallet has a brushed-gold rim, a felt top and a heavy knob. The keeper is gunmetal with a cyan rim light and a lit eye, which goes red when it is beaten. All three sit on the table with real contact shadows.
- **Arena.** Dark stands behind the goal and down both sides, with a scatter of crowd lights. A row of floodlights runs along the top, and two light shafts fall onto the far end of the table.
- **Goal light.** A beacon behind the goal. A goal (in the clip, and on the win) flashes it gold, washes gold light down the table, turns the rails gold, lights the net and throws confetti. On the loss it burns red and the arena dims.
- **Overlay on the same camera.** The keeper's reach ring, the gold open lip, the aim line, the keeper's read, the puck trail and the touch rings are drawn in HTML/SVG over the render. They are projected through the same camera numbers, so they sit on the table. Those numbers are written once, in the page's `SCENE` block; the Blender script runs that block in node, so the two can't drift apart.

**Mechanic: spin shots (verdict: keep).** As you let go, a sideways flick puts spin on the puck: the shot leaves on one line and curls off it.
- **Why keep it:**
  - The keeper reads the puck's current line, never your finger. A curl beats that read the same way a bank does, by changing the line after the keeper has committed, but without needing a rail.
  - It is a readable skill: the aim line draws the curl before you let go, and the keeper's read (cyan) shows the line it will chase.
  - With a straight shot, a bank and a curl, every serve now asks a real question: which of the three beats this keeper from here?
- **What stops it becoming the one trick:**
  - Spin comes in three fixed steps (small, medium, big), set by how far the flick travels. That keeps it whole-number on the 60-tick sim and makes it learnable.
  - A curled shot travels about a quarter slower, so a keeper that isn't fooled has time to recover. Straight one-timers off a save and fast banks still matter.
  - The scoring part "Wrong-foots" becomes **"Beat the read"**: a goal scored with the keeper moving the wrong way, from a bank or a curl. The parts still add up to 200.
- **The risk** is the same as for banks: one curl that always scores. The stop rule below covers it.

**Controls.** Controlled by: one thumb, touching anywhere in the lit zone below the puck. Pull down to aim and set power, let go to shoot, and flick sideways as you let go for spin.
- **Nothing under the thumb that you need to see.** The drag starts below the puck, not on it, and the aim is drawn from the puck, not from the finger. The thumb sits at the bottom of the screen while the puck, keeper and goal stay in clear view above it. The readouts (goals, level) are at the top of the field and the score is in the header.
- **One-handed.** Yes: everything happens in the bottom third, in reach of the right or the left thumb.
- **Target sizes (390 × 844):**
  - drag zone: about 346 × 210 px (the whole table below the puck; 331 × 140 px at 375 × 667);
  - touch ring: 56 px;
  - band hint: 52 px tall;
  - header menu: 44 px.
- **Drawn.** The start shows a ghost thumb and the touch ring at the bottom right, inside the dashed drag zone. Play 1 and the clip show where the drag began, the pull down and the sideways flick arrow.

**Does it look premium now? Nearly.**
- It now reads as a lit 3D arena table, with a weighty mallet and puck, real reflections and a proper goal light. That is a clear step up from the flat top-down drawing of round 2.
- **What is still missing:**
  - The crowd is just points of light; it needs simple seated figures or a jumbotron.
  - The light shafts are faint grey wedges; they would need real volumetric haze, which is too slow here.
  - The keeper is small at the far end of this camera, so its reach ring has to do the work.
  - The confetti is flat squares.
  - The machine was heavily shared, so I cut the render settings:
    - the stills are 28 samples at 2x (denoised), except the 390 × 844 start, which is 48;
    - the clip is 80 Blender frames, 10 a second, at 1x and 8 samples; the recorder shows each frame twice.
    So the clip is softer and steppier than the stills. Re-run `src/3d/puckrush.py --clip` on a quiet machine for 20 fps at 1.5x.
- In the app, three.js with bloom and live reflections would close most of this gap.

## Round 2 (kept, shortened)

The rename (Air Strike to Puck Rush) and the move away from Rally came in round 2:
- **The keeper.** Every shot has to beat a keeper bot that patrols the goal on a short track, with its reach and its read of the puck drawn.
- **Banks.** Bank shots off the side rails wrong-foot the keeper.
- **The save.** A save sends the rebound back down the table for a one-timer.
- **Finishes and levels.** The win and loss are drawn in the world, and the levels narrow the goal and widen the keeper's reach.

Round 3 keeps all of that and adds spin.

## How it's played

An air hockey table in an arena, seen from behind your end.
- **The shot.** The puck is served to a spot in your half. Touch anywhere below it, pull down to wind up and let go to shoot; flick sideways as you let go to curl it. Your gold mallet swings through.
- **The keeper.** At the far end a keeper bot slides along its track to meet the shot. It reads the puck's current line (never your finger), moves at a fixed speed and can only reach so far.
- **After a shot.** Goals re-serve the puck. Saves send it back down the table, where you can let it settle or one-time it while the keeper recovers.
- **The target.** Reach the level's target before the clock runs out (60 s).

**Why it's skilful.** Each shot is a small duel. Read where the keeper is and how far it reaches, pick the side it can't get to, and send it the wrong way first, off a rail (bank) or with spin (curl). The one-timer off a save is the risk-reward reflex: faster, harder to aim, but the keeper is out of position.

## How it reaches 200 (arcade standard, `puckRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Goals (core) | 120 | a straight line over the goals, full at the level's target |
| Beat the read | 40 | goals scored with the keeper moving the wrong way when the puck crossed its read line (from a bank or a curl) |
| Speed | 25 | time left when the target is reached |
| Accuracy | 15 | share of shots that score |

The run ends when the target is reached (win) or the clock runs out (loss: goals and "beat the read" still count; speed is 0).

## Fairness

- **The deal.** Serve spots, the keeper's speed, reach and reaction delay, and the blocker beats are dealt from the seed, identical for every player.
- **The keeper.** It is a fixed rule: follow the puck's line at a capped speed after a set delay. So it is fully deterministic on the 60-tick integer sim, and the server replays the mallet's path. It never reads the touch, only the puck.
- **Spin.** It is three whole-number steps applied as a fixed sideways acceleration per tick, so a curl replays exactly.
- **The proof.** Every deal must be proved to reach 200 by the oracle: a bot that finds a read-beating bank or curl for every serve.

## Levels

| Level | Goal width | Keeper | Blockers | Target |
| --- | --- | --- | --- | --- |
| Easy | wide | slow, short reach | none | 8 |
| Normal | medium | a bit wider reach | none | 10 |
| Hard | narrower | quicker | a pillar in front of the goal | 10 |
| Expert | narrow | quick, long reach | two pillars and a sliding bar | 12 |

## How close to a game we have (honest verdict)

**Against Rally.** Rally is about defence: a paddle keeping a ball alive. Puck Rush is about attack: you never guard a line, and every point is won by beating a defender that reacts to you.

**What round 3 changed.** The 3D camera behind your end makes it read as air hockey in an arena, not a paddle game. Spin gives the thumb a second, expressive move (the flick), so the wind-up feels like a shot, which was round 2's worry.

**Nearest neighbours.** Cue Ball and Crazy Golf (bank a shot round obstacles). The moving keeper and the one-timer keep Puck Rush apart from them, because both are real time.

**Verdict: keep, for a test.** Is it fun? Likely: the flick-and-curl past a lunging keeper, then the goal light, is a strong moment many times a round. Is it skilful? Yes, if the keeper's reaction rules are tuned so no single shot always wins.

## The one question and a stop rule

**The one question.** Does beating the keeper still feel like a fresh duel on the 20th shot, or does it turn into the same bank or the same curl every time?

**Stop if:**
- the bots find one bank, one curl or one serve-spot pattern that scores on more than about 80% of shots at every level; or
- players in the first test describe it as "Rally with a goalie".

## Found while drawing

1. **Camera and reach.** From a low camera the keeper is small at the far end, so the reach ring and the open lip have to be drawn over it. In the app, keep them as part of the table (decals), not the HUD.
2. **The drag zone.** It has to stop short of the puck, so a touch never lands on the puck itself. In the app, put the zone's top edge about 0.3 table units below the serve spot.
3. **The reveal.** It uses a higher camera (the whole table in view) so every shot fits. It is the same table and models with a different camera, still projected for the overlay.
4. **The rebound.** It slows to a stop in your half (no back-line loss), so the defending from Rally does not come back.
