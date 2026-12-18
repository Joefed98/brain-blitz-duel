# Landing Lights (Attention, real time, 75 s, `landing`, new)

**Goal:** keep the airfield moving for 75 s. Draw each arriving plane a path to the runway of its colour, and never let two planes touch.

**Pictures:** [contact sheet](../../../../screenshots/new-games-dec-2026/landing-sheet.png) · [8 s clip (gif)](../../../../screenshots/new-games-dec-2026/clips/landing.gif) · [clip (mp4)](../../../../screenshots/new-games-dec-2026/clips/landing.mp4) · pictures in `screenshots/new-games-dec-2026/landing/`.

**Try it on a phone:** open [`landing-test.html`](../landing-test.html) (one standalone file, nothing loaded from the network). It is a rough feel test, not the game: a few slow planes drift in, touch one and drag to draw its path, end the path on the lit end of the runway of its colour and it lands. A red ring shows when two get close; two touching ends the run, with a Play again button. Touch and mouse both work, and the page does not scroll.

## First drawing: what is in it

- **The world.** A night airfield from above, filling the space between the header and the foot, on the Attention pink gradient. Lit runways in up to four colours (orange, cyan, lime, violet). Each colour also has its own shape (circle, triangle, square, diamond), shown on the runway's end and on the plane's back, so colour is never the only cue. There is a lit apron with parked planes and a tower whose beacon turns.
- **Planes** are clear coloured silhouettes with a ground shadow and red and green wingtip lights. A coloured half-disc tab at the screen's edge warns of a plane about to arrive. Paths are dotted lines in the plane's colour. A path that ends on its runway shows a small ring there, and that runway's approach chevrons light up.
- **Too close.** Two planes inside the warning distance each get a red dashed ring, joined by a dotted line, with a "Too close" label (Play 2 and the clip).
- **Landing.** The plane touches down at the lit end and rolls along the runway with a light trail behind it, and +1 shows (Play 1 and the clip).
- **Win, in the world.** At 75 s the sky is clear: the last planes roll out, every runway's lights brighten with a light sweep, and the apron fills. A small "Clear skies" plaque shows the score.
- **Loss, in the world.** Two planes touch: a white-red flash where they meet, solid red rings, both planes halted in red, the airfield tinted red, and a "Planes touched" plaque.
- **Reveal** (#745 option B). The whole run's traffic map: every landing path drawn faintly in its colour, the two close calls marked where they happened, and the landings counted at each runway ("10 down", "9 down").
- **Header** (#739 Hybrid A). The ring is the share of the 75 s left, with a plane-and-path motif, and red digits for the last 10 s (Play 2). The gold number is planes landed. The pills show the level, the goal and the close calls.
- **Clip** (8 s, Normal). An orange plane flies its drawn path in. A cyan plane arrives at the top and a path is drawn for it. A lime plane comes in from the right on a line that meets cyan's path, and the red ring warns. The player redraws lime round the back, the ring clears and the close-call count ticks up. Then orange touches down: light trail, +1.

## How it reaches 200 (proposed, arcade standard, `landingRev` 1)

| Part | Max | How |
| --- | --- | --- |
| Landings (core) | 120 | a straight line over planes landed, full at the level's goal |
| Survive | 50 | share of the 75 s flown without a touch |
| Clean | 30 | less 5 for each close call that lasts over 1 s |

So the win drawn here is 120 + 50 + 20 = 190, and the loss (a touch at 48 s, 15 landed, one close call) is 69 + 32 + 25 = 126.

**Fairness.** The arrival schedule (time, edge, colour, kind and speed of every plane) is dealt once from the room seed and stored, identical for every player. Paths are inputs: the phone logs each drawn point on the sim tick it was taken, and the server replays the log on the fixed 60-tick integer sim, so paths, landings, warnings and touches are all decided by the server's replay. Planes and touch circles are drawn within 2 px of the sim's bounds. An oracle that draws paths for the dealt schedule would prove every deal can reach 200.

## Levels

| Level | Runways | Planes in the air at once | Goal | Extras |
| --- | --- | --- | --- | --- |
| Easy | 2 | up to 4, slow | 18 | none |
| Normal | 3 | up to 6 | 26 | none |
| Hard | 3 | up to 8 | 32 | fast jets mixed in (drawn with streaks) |
| Expert | 4 | up to 10 | 38 | jets, and helicopters that land on the helipad from any side |

## Is it fun and skilful? (honest note)

**Fun: yes, very likely.** Drawing a path and watching a plane follow it is satisfying on a phone, and the rising traffic gives a natural "one more go". The near miss (ring, redraw, ring clears) is the peak moment, and it happens many times a round.

**Skilful: yes, but with a ceiling to watch.** The skill is triage: which plane is in most danger, drawing paths that keep out of each other's way in time as well as in space, and spotting crossings before they meet. Expert, with fast jets and helicopters, rewards planning several moves ahead. The risk is that a strong player draws wide, tidy loops, and the 75 s round ends before the traffic gets hard enough to separate the best players. The goal counts and arrival rate must be tuned so that Hard and Expert are near-impossible to finish clean.

**The genre risk.** Path-drawing traffic control is a well-known mobile genre with famous games in it. To keep ours original: our own name and look (the night airfield, lit runways with colour-plus-shape ends, the Joulz header and reveal), our own rules (a fixed 75 s round on a seeded identical deal, close calls cost points, scoring out of 200), and our own levels. We copy no existing game's name, art, sounds, maps or level layouts. Joe's adviser should still look at the name and the idea before any build (not legal advice).

**Kit notes for the lead.** At 375 px the reveal's title slot (between the big score and Breakdown) holds about 70 px, so the title here is the short "All safe". No other kit change was needed.

## The one question and a stop rule

**The one question.** In a seeded 75 s round, does skill separate players? Do strong players land clearly more planes, with fewer close calls, than average ones on the same deal? **Stop if** the bots show a simple "draw a wide loop to every runway" habit scores within 10 % of the oracle on Hard, or if most touches in playtests come from paths that could not be seen or reached in time (bad luck, not bad play).
