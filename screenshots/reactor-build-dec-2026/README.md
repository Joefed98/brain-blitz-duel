# The Reactor (reactorRev 1): the built game beside signed option A

Sheets: `reactor-built-vs-option-a-375x667.png` and `reactor-built-vs-option-a-390x844.png`. In each pair, option A
(round 4, signed 19 Dec 2026) is on the left and the built game on the right, for start, play 1, play 2, win, loss,
reveal and the four levels.

How the built frames were made: play 1, play 2, the reveal and the four levels come from the real app (practice,
`scripts/shots/capture.ts reactor --reduced-motion --dpr=2`, play at `--level=…`; the reveal is the `full` phase, the
witness's 200 run on the example deal). Start (tick 0), win and loss are the game's own renderer at the stage's real
slot size (375×615, 390×792) under the app's header strip, which is cropped from the play-1 frame (so their header
shows that frame's score). In play frames the capture driver holds Rods, then Rods and Coolant, so gauge readings,
alarms and lit keys are a different moment from the mockup's, not a design difference.

## Every difference

1. **Header.** The built game uses main's current game header (a small mark, the name at 13 px, the score on the right,
   the progress line under it). Option A shows #760's Hybrid A header (a big ring countdown, the name at 26 px, the
   kebab). #760 is still open; the Reactor uses the shared header, so it gets Hybrid A when #760 lands.
2. **The world's frame.** Option A sits the control room in a rounded card inset about 8 px, with a gold-brown surround
   that runs to the screen's edges and behind the keys. The built world card runs edge to edge (rounded corners only)
   and the key band sits on the app's black. In option A, the win and loss also outline that card in gold or red; the
   built card has no outline (the loss tints everything red instead).
3. **The pills.** Option A: "Alarm 1/5", "Output 0%" in mixed case. Built: the shared Action HUD pills in small caps
   ("ALARM 1/5", "OUTPUT 0%"); same places, values and colours.
4. **Win.** Option A shows a slim banner over the gauges ("Reactor held / All six systems stable, no meltdown" with the
   score), with the gauges and the "Cleared 9/9" strip left readable. Built: the shared finish plaque, a large centred
   plate ("REACTOR HELD / SIX SYSTEMS STABLE" with Output % and Alarms-clean chips), which covers the gauges. It shows no
   score: the phone never shows a score it worked out itself, and the header's score bug carries the live score. Before it
   comes the effects layer's "REACTOR HELD!" banner. The core still turns gold, and the keys still dim.
5. **Loss.** Option A's banner names the cause chain ("Reserve ran dry, heat hit the top at 0:31"). The built plaque
   says "MELTDOWN / HEAT HIT THE TOP AT m:ss" with Output % and Alarms-clean chips and names no earlier cause. The Coolant
   key's "Empty" tag (reserve dry) is built, but this loss frame's reserve is not dry, so the tag doesn't show here.
6. **Reveal.** The built reveal is main's current shared reveal: the score dial with the tier word, the parts line with
   "See breakdown", and Back and Play again. Option A shows #745 B's score strip ("181 / 200 Held No meltdown",
   Breakdown) with a Challenge button. The Reactor's own part matches: the "In band 98% · ×2 for 57 s … Alarms 5/5"
   strip over the trace panel, which has one lane per system, the bands, out-of-band red, the turbine's dashed demand,
   the reserve's low line and refills, alarm ticks along the top and 0/30/60 s marks. Two small differences in that
   panel: a lane that never left its band reads "Heat held in band" (option A gives no callout there), and the alarms
   figure is white, not gold. The built reveal is Normal (4 lanes) and option A's is Hard (5 lanes).
7. **Start.** These match: "Hold a key to move a system / Keep all four in band · first alarm in 6 s" and the two
   thumb ghosts on Rods and Vent. The header score is the play frame's (see above).
8. **The keys' foot.** Option A leaves about 8 px of the gold surround under the bottom keys. The built keys end about
   6 px above the slot's foot, on black.
9. **The round intro (not on the sheet).** Option A has no intro frame. The built intro card draws the level being
   dealt, under the short lines "Keep every system in its band." and "Hold a key to move a system."

Everything else matches option A at both sizes: the core and conduits, the turbine (Normal on), the reserve (Hard on)
and the backup with its sweep window (Expert), the three tubes with their bands, chevrons, ×2 stripe and value chips,
the alarm strip with its steps (hidden after the first on Expert), the top rank of keys (Steam, Refill, Start) above the
fixed Rods, Coolant and Vent, the key glyph rows, and the levels' system counts (3, 4, 5, 6).
