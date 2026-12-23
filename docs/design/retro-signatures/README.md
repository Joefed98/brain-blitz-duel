# Signature mechanics for Joe's next gallery: Rally set-up shots, Tempo rhythm variations (18 Dec 2026)

Drawn only: **no code, no stamp, no build change**. Pictures: `screenshots/rally-tempo-redesign/signature-rally-setup.png`
and `screenshots/rally-tempo-redesign/signature-tempo-variations.png` (each three 390 × 844 frames; drawn by
`scripts/shots/rally-tempo-signature-sheet.py`, a tool). Every score part below is a count the server makes from the
replayed input log, on the room's own seed; nothing is sent by the phone.

## Rally: set-up shots

**The idea:** a return that strikes the cyan **set-up pad** on the far wall lights a **scoring angle** for the next
return: a glowing wedge from the paddle to one far corner and the gold target inside it. Put the next return into the
lit wedge and it scores as a **set-up shot**; miss it and the angle goes out. The set-up pad moves to a new spot each
time it is struck (its spots dealt from the room seed, the same for every player, like today's pink pads).

- **Frame 1 (the set-up):** the cyan SET pad on the far wall; the return heading for it.
- **Frame 2 (the angle lit):** the pad struck; the wedge lit to the far left corner with its gold target, "ANGLE LIT"
  over it, a countdown ring on the target (the angle lasts until the next return lands, or 3 s).
- **Frame 3 (the payoff):** the next return lands in the lit corner on the target: "SET-UP +8", the corner and target
  flare; the STREAK chip ticks up.

**Score (200, all server counts):**

| Part | Max | What the server counts |
|---|---|---|
| Points | 120 | every return placed, as rallyRev 16: a far corner 3, a pink pad 2, anywhere else 1 |
| Set-up shots | 30 | returns that land in a lit angle (the angle lit by the return before it striking the set-up pad); full at a level's own line |
| Best streak | 50 | the most returns in a row without a miss (rallyRev 16's) |

A gold target scores **only inside a lit angle** (Joe's "cut target hits not set up"): it is the set-up shot's own
target, so the separate +5 goes. The angle, its corner and its target are fixed by the set-up pad's seeded spot and the
tick it was struck, so the replay rebuilds them exactly.

## Tempo: rhythm variations

**The idea:** some phrases are **marked** (a gold bracket across the highway and a fork in the lanes). Both versions of
the phrase are authored ahead in the chart: the **plain** version and a **harder** one (more notes, an off-beat or a
cross-lane run, the same length and the same downbeat). The player chooses by the phrase's **first note**: it comes in two
lanes, the plain head (white ring) and the hard head (gold ring); whichever head is struck first chooses the version, and
the other version's notes fade from the highway.

- **Frame 1 (the fork):** the gold bracket "PHRASE 3: PLAIN / HARD", the two heads side by side, the two versions shown
  faintly behind them.
- **Frame 2 (hard chosen):** the gold head struck: the hard version lights in gold, the plain one fades; "HARD" chip.
- **Frame 3 (cleared):** the phrase ends with every hard note at least a Good: "HARD PHRASE CLEARED", the HARD PHRASES
  count goes to 3/6.

**Score (200, all server counts):**

| Part | Max | What the server counts |
|---|---|---|
| Accuracy | 125 | every note of the version played, by its timing (Perfect best, then Good, then OK; a miss nothing), over the plain chart's quarters (so a hard phrase never costs accuracy for the extra notes it adds) |
| Hard phrases | 50 | marked phrases played on the hard version with every note at least a Good; full at a level's own line (for example 5 of 6 at Normal) |
| Perfect streak | 25 | the longest run of Perfects (beatRev 15's, full at 70 % of the song's notes) |

Which version was chosen is the first of the two heads judged in the input log, so the server rebuilds the choice and
both versions from the seed: nothing is chosen per device.

## Joe's add-on: every extra, keep / cut / change

The rule: **an extra stays only if it gives the player something to do.** Overcharge is left alone everywhere. Each
game's parts are the dealt stamp's, read from `LIVE_BANDS` and the game's page in `docs/arcade-standard/` on 18 Dec 2026.

### Rally (rallyRev 16, mine)

| Extra | Verdict | Why |
|---|---|---|
| Corner pads (+3) | **Keep** | the aim: bending a return into a far corner is the game's main decision |
| Pink pads (+2) | **Keep** | a second, moving aim point; the pads move when struck |
| Plain return (+1) | **Keep** | the floor of Points: every return counts something |
| Gold targets (+5) | **Change** | pay only when set up (the set-up shot above); a target hit by chance gives the player nothing to do |
| Spin points | **Cut** (done on rallyRev 16) | the curl stays as a way to reach a corner; it no longer scores on its own |
| Gold balls (no part of their own) | **Keep** | more balls to place at once; scored by where they land |
| Best streak | **Keep** | rewards keeping every ball alive while placing them |
| Bumpers | **Keep** | they change the angles to aim through |

### Tempo (beatRev 15, mine)

| Extra | Verdict | Why |
|---|---|---|
| Fever points (25) | **Cut** | the part pays for each fever started; when to start it is a small choice, but the points only repeat Accuracy. Fever can stay as a look, or go with the part |
| Golden notes (15) | **Cut** | "hit dead on" is Accuracy again; nothing new to do |
| Double taps (15) | **Change** | fold into Accuracy: a double is two notes, already judged |
| Perfect streak (25) | **Keep** | the agreed 25; rewards an unbroken run |
| Hard phrases (new) | **Add** | the signature mechanic above: a real choice each marked phrase |

### The others Joe named

| Game (stamp) | Suggestion | Verdict | Why |
|---|---|---|---|
| Apex (racingRev 5) | cut the separate finish part | **Already done** | racingRev 5 has two parts, Pace 160 and Clean sectors 40; the Finish 10 and Speed 20 parts were racingRev 1 and 2's, gone since racingRev 3 (the pace is the speed). Keep Clean sectors: a line choice against pace |
| Crazy Golf (golfRev 4) | cut redundant obstacles and speed points | **Agree** | cut Speed (20, "hole all five within 55 s": rushing, not playing); cut any obstacle the par line never meets (keep those that force a bank or a choice of line; to be measured from the witness runs per hole). Holes 120 and Par 40 keep; fold Under par (20) into Par as strokes saved |
| Curl Champ (curlRev 4) | fold ring and holding-shot parts into closeness | **Agree** | Red ring (20) and Holding shot (10) both re-pay how close a stone stops, which Stones already counts: fold both into Stones (180). Keep Takeouts (20): a different shot to choose |
| Cue Ball (poolRev 5) | cut the fifth-ball speed part | **Agree** | Speed (20, "5 of your 7 within 60 s") rewards haste, not shot choice: cut, its 20 to Your balls (160). Keep Pots in a row (positional play) and Black (the finishing decision) |
| Orbit (orbitRev 18) | cut stardust and first-lap bonus | **Agree on stardust; no first-lap part exists** | Stardust (15) motes lie along the routes you fly anyway: cut, its 15 to Planets. orbitRev 18 has no first-lap part (its parts: Planets 130, Speed 20, Stardust 15, Slingshots 12, Asteroid fields 12, Perfect orbits 11); the checkpoint button is already gone. Keep slingshots and asteroid fields (routes to choose) |
| Iron Wall (bastionRev 6) | cut drones and reload jams | **Agree** | Drones (30) pull the aim off the tanks for a separate target: cut, its 30 to Armour and Weak spots. Reload jams are a penalty, not an action: cut the jam, keep Fast reloads (20, a timed tap). Change Base intact (10): an outcome of the armour shot, fold into Armour |
| Tilt (tiltRev 13) | fold finish bonuses into cups | **Agree** | Par (24), Clean run (12) and Speed (24) all pay for finishing a maze well: fold them into each cup (a maze's cup pays more the sooner and cleaner it is sunk), one Cups part of 200 counted per maze from the replay |
| Overcharge (every game) | | **Left alone** | as asked |
