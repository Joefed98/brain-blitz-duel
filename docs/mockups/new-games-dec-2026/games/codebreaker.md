# Codebreaker (Logic, `codebreaker`)

**Goal:** crack the hidden colour code in as few tries as you can.

## Round 3: premium pass

**Signed off by Joe (18 Dec 2026), with one fix for the build:** tone the brass hot spot down so empty rows and the lit row number stay readable (in the clip's first 3 s the lit "4" nearly vanishes on the brightest brass). The live three.js board should use a broader, dimmer key light on the plate, or a darker brushed finish under the ledger, not this render's tight highlight.

**Clip:** [codebreaker.gif](../../../../screenshots/new-games-dec-2026/clips/codebreaker.gif) · [codebreaker.mp4](../../../../screenshots/new-games-dec-2026/clips/codebreaker.mp4). Normal, 8 s, Blender frames: a long-press strikes a colour out of the tray, try 4 is set peg by peg and checked (gold beads and rings pop in one at a time), try 5 cracks it, the padlock springs and the lid swings up.

**Look: glass pegs on a brass board (Blender, Cycles).** The ledger is now a render.
- **Brushed brass in a walnut case.** The board is a brushed-brass plate (fine streaks in its colour and roughness, a pool of warm light falling off to the corners) set in a lacquered walnut case with a raised rim. Row numbers and the lines between rows are engraved; the row you are filling has a lit teal inlay round it, the winning row a gold one.
- **Refractive coloured glass.** Each peg is a domed glass bead that refracts the light; under a peg the hole has a pale seat, so the colour glows through it and throws a coloured glint on the brass. Empty holes are small drilled wells with a polished lip.
- **The shapes are etched into the glass.** Every peg keeps its round-2 shape (circle, square, triangle, diamond, star, plus, hexagon, cross) as a frosted etching on its top, so colour is never the only cue (the tray keys are renders of the same pegs).
- **Marks you could pick up.** All marks are one gold, told apart by shape: a **gold bead** (right colour, right place), a **gold ring** (right colour, wrong place) and an **engraved dash** (nothing). They sit on black ebony inlays so gold never sits on brass; the key at the foot shows the same three on an ebony strip.
- **The lock.** The code sits under a hinged bronze lid with a "?" over each hole and a padlock at its left. Win: the padlock's shackle springs out and swings aside, the lid swings up on its hinges, the winning row's inlay lights gold and a warm light comes up. Loss: the padlock stays shut and glows red, the lid is forced to show the code, and a red light rakes the board. Reveal: pegs not in the code turn to smoky glass; every other peg gets a bead or ring beside it.
- Camera numbers are written once: the page lays the board out on the brass and writes `window.__spec3d`; `src/3d/codebreaker.py` renders it from an orthographic camera tilted 15° from straight down (the page's `TILT`), so the key's words and the plaque line up. The stills stand for what the app would draw live with three.js (`docs/three-engine.md`).

**Mechanic.**
- **The suggested time-pressure bonus: dropped.** Codebreaker already has a quiet speed part (25 of 200, full by 40 s). A visible bonus that drains while you think rewards firing off guesses, and a guess you have not reasoned is exactly the "lazy row" the game is built to punish; it would turn a calm deduction puzzle into a coin flip against the clock, and in a room it would favour fast tappers over good reasoners. Worse game, so not drawn.
- **Instead: tray notes. Verdict: keep.** Long-press a colour in the tray to strike it out (a red stroke, the peg dims) or long-press again to tick it as in the code (a gold tick). It is the paper-and-pencil part of the game done on the phone, so the depth stays in your head rather than in remembering. Play 2 shows the notes after five rows (three struck out, three ticked, exactly what those rows prove), and the clip shows the long-press. Honest judgement: this is depth of play-feel rather than new rules; it does not change the scoring or the deal. Notes are the player's own (the game never fills them in), so they cannot give anything away.
- **A noted later idea, not drawn and not proposed for now: the binding-pin arrow** (from the dropped The Vault). After a Check, one wrong peg is lit with an up or down arrow showing which way its true colour lies in the tray's order. It would be a possible Hard or Expert rule that rewards a second kind of reasoning (order, not only membership). It is only a noted idea: it needs its own test that it does not make Expert easier than Hard.

**Controls.** Controlled by: one thumb on the tray (tap a colour to set the next hole, long-press for a note), Check at the bottom right.
- **Targets.** Tray keys are 50 px tall at every level and at least 44 px wide: Easy 78, Normal 53, Hard 45, Expert 63 px wide at 375 × 667. Expert's eight colours take two rows of four, with Clear and Check at the right end of each row (73 × 50 px), instead of one row of 38 px keys. Clear and Check elsewhere are 50 px tall.
- **Nothing under the thumb.** Pegs land in the lit row on the board, above the tray, never under the thumb; the marks come back at the row's right end, away from a right thumb. Tap a placed peg on the board to lift it out (or Clear).
- **One-handed.** Everything you press is in the dock; the start picture shows the ghost thumb and a 44 px ring on a tray key.
- **Sizes.** Pegs are 30 px across at Normal and 27 px at Expert on 375 × 667 (46 and 37 px at 390 × 844), with marks 13 px across.

**Does it look premium now?** Yes. Brass, walnut, glass and gold read as a real object, the lid and padlock give the win a physical moment, and the shapes survive the change of material. What is still missing: the light on the brass is the same in every state (a slow moving glint would sell the metal in the app), and at 375 × 667 the padlock is small (about 24 px).

**Round 2: what changed** (kept short). One gold for every mark, told apart by shape (dot, ring, dash), with a key at the foot; the ledger filling the stage; one-row tray; the brass lid and padlock as in-world finishes; the #739 header and #745 B reveal; the name-clash note below. Round 2 clip: [codebreaker.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/codebreaker.gif).

- **Name clash, a later change (not done now; nothing under `src/` was touched).** `docs/challenges/catalogue.md` and `src/lib/duel/practiceChallenges.data.ts` already call a Cryptogrid (`codeword`, `codeword.speed`) practice challenge "Codebreaker". Cryptogrid is retired, so that challenge should be renamed in a later change to free the name; suggested title **"Cipher Breaker"** (or "Letter Breaker"). Only its display title changes, never its id.

**How it's played.** A lidded row hides the code. You fill a row from the colour tray and press Check. Each try comes back with a gold bead for every peg that is the right colour in the right place and a gold ring for every peg that is the right colour in the wrong place, both in the same gold so the shape alone tells them apart. It never says which pegs. Old rows stay on the board as the evidence. Crack it before the tries run out.

**Why it's skilful.** Every try is a question. A good guess (section 8: position and membership clues, reward efficiency and speed) splits the remaining codes as evenly as it can; a lazy one wastes a row. The skill is picking the guess that tells you most, then reading two kinds of mark together.

**How it reaches 200** (puzzle standard, `codebreakerRev` 1):

| Part | Points | How |
| --- | --- | --- |
| Cracked | 150 | the code is solved inside the tries |
| Tries | 25 | full at par, shrinking to 0 at the try limit (par is what the oracle needs from the standard opening) |
| Speed | 25 | full by 40 s, shrinking to 0 at the buzzer |

Not cracked: up to 120 for the best row's marks (bead 1, ring 0.5, over the pegs), plus up to 10 for how early. Capped at 130.

**Fairness.** The code is dealt once from the room seed on the server, the same for every player. The phone never holds the code; the server scores every try and sends back only the dots. Every deal is proved crackable within par by the oracle, so 200 is always reachable.

**Levels** (the pictures show each).

| Level | Pegs | Colours | Repeats | Tries |
| --- | --- | --- | --- | --- |
| Easy | 3 | 4 | no | 7 |
| Normal | 4 | 6 | yes | 8 |
| Hard | 5 | 7 | yes | 9 |
| Expert | 6 | 8 | yes | 9 |

**How close to a game we have: Safe Cracker.** Both are "find the code", so a player could call them cousins. The difference is where the clues come from. Safe Cracker hands you every clue up front and you deduce the dials on paper; a wrong try costs a life and tells you nothing. Codebreaker gives you nothing up front and you earn each clue by guessing. One is deduction, the other is probing. They feel different in the hand, so I'd keep it.

**The one question.** Does reading two kinds of mark (right place, right colour only) produce real deduction, or do people guess until the dots run out? **Stop if** the oracle's best opening shows a typical player's 4th try is already forced (the game is solved by try 4 at Normal), or the standard opening cracks Expert in 5 tries or fewer, because then the tries limit is decoration.

**Two things to settle first.** (1) The name clash with the retired Cryptogrid challenge (see above): rename that challenge to "Cipher Breaker" in a later change before this game ships. (2) Colour is never the only signal: each peg carries a small shape, etched into the glass, and the marks differ by shape (bead, ring, dash) in one colour, so the game works for colour-blind players (drawn in the pictures).
