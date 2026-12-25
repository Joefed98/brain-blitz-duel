# The Joulz: four rough prototypes (December 2026)

Throwaway test pages for choosing the final round's game. **Not app code**: nothing here is imported by
`src/`, registered, stamped or sent to a server. Each page is one self-contained HTML file (inline JS and CSS,
no packages, no network), portrait phone first, touch controls, WebAudio beeps and vibration where the phone
has it.

Open `index.html` (or any page directly). Every round is seeded: the end screen shows the seed, **Play again**
deals a new seed and **Replay this seed** replays the same round. `?seed=123` on a page's URL picks the seed.
`?test=1` freezes the clock so the test below can step it.

## How each plays

### 1. The Storm (`1-the-storm.html`, up to 90 s)
Drag anywhere to move your spark; it moves with your finger, offset, so your thumb never covers it. The storm
throws four things, each telegraphed first: lightning columns (a gold strip flickers faster, then the bolt hits),
orange sparks fired at where you are, red shock rings that warn with a pulsing dot then expand, and walls that
sweep down with one gap. It escalates every 18 s (STORM 2, 3…): faster, denser, doubled bolts, walls from 30 s.
Three hits and you are struck down; last 90 s and you outlast it. Score = seconds × 10 + gold cells × 50 + close
calls × 10 (slipping just past a bolt, spark, ring or wall) + 250 for outlasting it.

### 2. Pulse Runner (`2-pulse-runner.html`, 75 s)
The pulse races up a track that forks at every junction. A red short circuit hops between the two branches and
then locks in (it stops jittering and brightens, with a click). Tap anywhere to flip the next junction. The pulse
only commits as it reaches the fork, so you can wait: a flip under 0.2 s before the fork is RAZOR (+60), under
0.42 s LATE (+35), under 0.8 s NICE (+15), on top of 10 × your streak multiplier. A ring closes on the junction to
help you time it. Flipping away and back late still counts, so a correct switch can be "farmed" for RAZOR. A
wrong branch shorts: −40, streak gone, the pulse slows for a second. Gold cells on the safe branch +25. The pulse
speeds up from 240 to 470 px/s.

### 3. Charge & Bank (`3-charge-and-bank.html`, 60 s)
Hammer the CHARGE pad to fill the charge meter; it leaks if you stop. While you hold unbanked charge its
multiplier climbs (up to ×6), so the value on the left meter grows the longer you dare. Surges come in cycles:
three red warning lights one by one, the edges glow and arcs crackle, then the surge wipes whatever you hold.
From 16 s some warnings fizzle after one or two lights. BANK (right) moves the value to the safe meter and seals
the pad for half a second. Banking after the third light, in the last moment, is a CLUTCH bank (+25 %). Charge
still unbanked at the buzzer is lost. Score = banked total.

### 4. Circuit Duel (`4-circuit-duel.html`, 75 s)
A 6 × 8 board of wire tiles (straights, corners, crosses). A source on the edge counts down, then a live pulse
runs through the wires. Tap a tile to turn it 90°; the tile the pulse is heading into is outlined in gold, and
the tile it is in can't be turned. Run into a dead end or off the board and it burns out (three sparks). Wire it
has used glows, fades and is replaced with a fresh tile 4 s after the pulse first ran through it (a loop
doesn't keep it alive), so the board keeps changing. The pulse speeds
up over the round; hold OVERDRIVE for 1.9× speed and double points. 10 a new tile (+50 % every 8 in a streak),
2 for a loop back over used wire (loops don't build the streak).

## What I'd change next

**The Storm**
1. A visible "who's left" strip with ghost players (recorded runs) so the last-one-standing tension of the real
   final shows up even solo.
2. One more readable threat with a different answer than "move away" (a safe zone that shrinks, so you have to
   move *into* danger), because after 40 s it becomes pure dodging.
3. Tune the close-call radius: it's generous now, and close calls are the most fun thing in it, so make them
   bigger (slow-mo flash, louder) and rarer.

**Pulse Runner**
1. The double-flip "farm" is the best bit by accident: make it a named move (FEINT) with its own sound, or remove
   it, but decide on purpose.
2. Show the lateness window on the track (a gold zone before each fork) instead of the closing ring, which is
   hard to read at top speed.
3. Add three-way forks and a few junctions whose short circuit locks *very* late, so the last 15 s feel different.

**Charge & Bank**
1. Fizzles are learnable only by luck now; give feints a tell of their own (a stutter in the hum, a cyan flicker)
   so reading them is skill.
2. Make the charge action itself richer than mashing (a rhythm, or hold-and-release), because 60 s of mashing
   tires the thumb.
3. A bigger moment for the clutch bank and for a wipe: freeze-frame, the lost number falling off the meter, so
   both meters feel physical.

**Circuit Duel**
1. Show the next two cells' route, not just the next one, at speed: at 2+ tiles a second you only ever fix the
   next tile, which reduces it to a reflex.
2. Pick tiles from a short queue instead of only turning, so routing becomes planning (and Overdrive becomes a
   real risk, not just a hold).
3. Score routes with style (a full loop, crossing your own wire, a long straight) so there's more to aim at than
   "survive".

## Testing

`node prototypes/joulz-dec-2026/test/play-test.cjs [--shots=<dir>]` plays a full round of each page in headless
Chromium at 390×844 (mouse) and 375×667 (touch through CDP), with scripted players reading each page's
`__joulz.state()` and acting only through real pointer, touch and key events. It fails on any page or console
error, a round that doesn't reach its end screen, or Play again not starting a new round. Screenshots of each
(start, mid-round, end) are in `screenshots/joulz-prototypes-dec-2026/`.
