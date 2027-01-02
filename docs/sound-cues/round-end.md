# Round-end sound cues (December 2026 looks build)

A finish, a sting and a box slot a game, in `src/lib/fx/manifest.ts` with `url: null` until a file exists. The shared round end
(`src/lib/roundEnd/run.ts`) dispatches them as the finish and the performance box begin, only for a game that has
registered its own; `docs/build-dec-2026/README.md` is the guide. Presentation only.

## The finish (25 Dec 2026)

Joe's picks, wired by `scripts/sound-finish-dec24/wire.py` (`review-dec24/picks-2026-12-25.txt`, `picks-round4.txt`, kept with every trial take on `claude/finish-sounds-dec24`, PR 892). `src/lib/roundEnd/finishSounds.ts`
announces them; `scripts/box-sounds-check.tsx` plays every game's finish at its own lengths.

- **The game's own sound** starts with its finish.
- **Its category's sting** follows as that sound dies away (`afterMs`: 26 dB under its loudest), and only if it can be heard
  whole before the box. Each category's takes are shared evenly over its games, Joe's favourite first; Action's third win is
  kept for the most intense games (Iron Wall, Swerve and Roofbound). Three wins have no room for one: Vertigo, Codebreaker
  and Loopline.
- **One voice**, shared with the box: the box's arrival takes over from whatever is left, so reduced motion's 1.2 s frame
  plays the start of the game's own sound and no sting. Leaving the screen stops it.
- **Four games register no finish yet** (Top Bins, Apex, Downhill and Slipstream), so nothing here plays in them; their files
  are in place for when they do.
- **One sound a finish.** While it plays, the game's other effects and the shared solve sounds are left out, and a long one
  already playing gives way. A game whose finish has no file keeps the sounds it had.

## The performance box, the same in every game (24 Dec 2026)

Joe's round 2 picks, with the takes he asked for on 25 Dec. The box's own hook (`src/components/roundEnd/useBoxSounds.ts`, its timings in
`src/lib/roundEnd/boxSounds.ts`) announces each moment as the box draws it; nothing waits for a sound. The rules, proved by
`scripts/box-sounds-check.tsx`:

- **One voice.** Each sound takes over from the last in 40 ms, so two are never heard at once. All stop when the box leaves;
  only Continue, the player's own press, finishes over the reveal.
- **The landing is the drawn figure.** Rounding shows the final score before the 700 ms are up (1 at 144 ms, 200 at
  605 ms), so the landing fires in the frame that first draws it, and the count-up plays only its last whole ticks, to end there.
- **Parts and the line follow the landing**, because the parts finish counting while the score is still climbing. A part
  that paid nothing is silent.
- **Reduced motion** draws the score at once, so the arrival is the landing (a 200 plays its own).
- A game that gets its own `<id>.box` file plays that in place of the shared arrival.
- The numbered takes play in turn, Joe's favourite first (win take 2, count take 1). A Retro game always plays count take 3 and
  200 take 2. All are in C major.

| Cue | Trigger | Length |
| --- | --- | --- |
| `shared.box.win1` | The performance box arrives after a win, first take | 1.3 s |
| `shared.box.win2` | The performance box arrives after a win, second take | 1.3 s |
| `shared.box.win3` | The performance box arrives after a win, third take | 1.4 s |
| `shared.box.loss1` | The performance box arrives after a loss, first take | 1 s |
| `shared.box.loss2` | The performance box arrives after a loss, second take | 0.97 s |
| `shared.box.count1` | The score counts up, first take | 0.74 s |
| `shared.box.count2` | The score counts up, second take | 0.65 s |
| `shared.box.count3` | The score counts up, third take | 0.7 s |
| `shared.box.land1` | The score lands on its final figure, 0 to 199, first take | 0.73 s |
| `shared.box.land2` | The score lands on its final figure, 0 to 199, second take | 0.49 s |
| `shared.box.land3` | The score lands on its final figure, 0 to 199, third take | 0.56 s |
| `shared.box.perfect1` | The score lands on 200, in place of the usual landing, first take | 1.4 s |
| `shared.box.perfect2` | The score lands on 200, in place of the usual landing, second take | 1.2 s |
| `shared.box.perfect3` | The score lands on 200, in place of the usual landing, third take | 1.4 s |
| `shared.box.part1` | A scoring part that paid, just after the landing, first take | 0.39 s |
| `shared.box.part2` | A scoring part that paid, just after the landing, second take | 0.39 s |
| `shared.box.part3` | A scoring part that paid, just after the landing, third take | 0.39 s |
| `shared.box.line1` | The result line, after the last part, first take | 0.56 s |
| `shared.box.line2` | The result line, after the last part, second take | 0.56 s |
| `shared.box.line3` | The result line, after the last part, third take | 0.57 s |
| `shared.box.continue` | Continue is pressed | 0.14 s |

## Each game's own

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `alleyroll.finish.win` | Ringer: its win finish begins | its own file | 2.3 s |
| `alleyroll.sting.win` | Ringer: its win finish sound dies away, before the box | the Sports win sting, take 3 | 1.2 s |
| `alleyroll.finish.loss` | Ringer: its loss finish begins | its own file | 1.0 s |
| `alleyroll.sting.loss` | Ringer: its loss finish sound dies away, before the box | the Sports loss sting, take 3 | 1.2 s |
| `alleyroll.box` | Ringer: its performance box arrives | silent until recorded | 0.6 s |
| `balance.finish.win` | Counterweight: its win finish begins | its own file | 2.0 s |
| `balance.sting.win` | Counterweight: its win finish sound dies away, before the box | the Number win sting, take 1 | 1.2 s |
| `balance.finish.loss` | Counterweight: its loss finish begins | its own file | 1.1 s |
| `balance.sting.loss` | Counterweight: its loss finish sound dies away, before the box | the Number loss sting, take 1 | 0.8 s |
| `balance.box` | Counterweight: its performance box arrives | silent until recorded | 0.6 s |
| `balltrack.finish.win` | Ball Tracker: its win finish begins | its own file | 1.4 s |
| `balltrack.sting.win` | Ball Tracker: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `balltrack.finish.loss` | Ball Tracker: its loss finish begins | its own file | 0.8 s |
| `balltrack.sting.loss` | Ball Tracker: its loss finish sound dies away, before the box | the Logic loss sting, take 1 | 1.2 s |
| `balltrack.box` | Ball Tracker: its performance box arrives | silent until recorded | 0.6 s |
| `bastion.finish.win` | Iron Wall: its win finish begins | its own file | 2.0 s |
| `bastion.sting.win` | Iron Wall: its win finish sound dies away, before the box | the Action win sting, take 3 | 1.4 s |
| `bastion.finish.loss` | Iron Wall: its loss finish begins | its own file | 1.0 s |
| `bastion.sting.loss` | Iron Wall: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `bastion.box` | Iron Wall: its performance box arrives | silent until recorded | 0.6 s |
| `beat.finish.win` | Tempo: its win finish begins | its own file | 1.7 s |
| `beat.sting.win` | Tempo: its win finish sound dies away, before the box | the Retro win sting, take 1 | 1.3 s |
| `beat.finish.loss` | Tempo: its loss finish begins | its own file | 1.1 s |
| `beat.sting.loss` | Tempo: its loss finish sound dies away, before the box | the Retro loss sting, take 1 | 1.0 s |
| `beat.box` | Tempo: its performance box arrives | silent until recorded | 0.6 s |
| `bintoss.finish.win` | Swish: its win finish begins | its own file | 1.4 s |
| `bintoss.sting.win` | Swish: its win finish sound dies away, before the box | the Sports win sting, take 2 | 1.5 s |
| `bintoss.finish.loss` | Swish: its loss finish begins | its own file | 1.1 s |
| `bintoss.sting.loss` | Swish: its loss finish sound dies away, before the box | the Sports loss sting, take 2 | 1.0 s |
| `bintoss.box` | Swish: its performance box arrives | silent until recorded | 0.6 s |
| `blockfall.finish.win` | Blockzone: its win finish begins | its own file | 2.2 s |
| `blockfall.sting.win` | Blockzone: its win finish sound dies away, before the box | the Retro win sting, take 1 | 1.3 s |
| `blockfall.finish.loss` | Blockzone: its loss finish begins | its own file | 0.5 s |
| `blockfall.sting.loss` | Blockzone: its loss finish sound dies away, before the box | the Retro loss sting, take 1 | 1.0 s |
| `blockfall.box` | Blockzone: its performance box arrives | silent until recorded | 0.6 s |
| `blockparty.finish.win` | Tessellate: its win finish begins | its own file | 0.8 s |
| `blockparty.sting.win` | Tessellate: its win finish sound dies away, before the box | the Pattern win sting, take 3 | 1.3 s |
| `blockparty.finish.loss` | Tessellate: its loss finish begins | its own file | 1.0 s |
| `blockparty.sting.loss` | Tessellate: its loss finish sound dies away, before the box | the Pattern loss sting, take 1 | 1.0 s |
| `blockparty.box` | Tessellate: its performance box arrives | silent until recorded | 0.6 s |
| `blueprint.finish.win` | Blueprint: its win finish begins | its own file | 2.2 s |
| `blueprint.sting.win` | Blueprint: its win finish sound dies away, before the box | the Pattern win sting, take 1 | 1.2 s |
| `blueprint.finish.loss` | Blueprint: its loss finish begins | its own file | 1.0 s |
| `blueprint.sting.loss` | Blueprint: its loss finish sound dies away, before the box | the Pattern loss sting, take 2 | 0.9 s |
| `blueprint.box` | Blueprint: its performance box arrives | silent until recorded | 0.6 s |
| `bomb.finish.win` | Bomb Defusal: its win finish begins | its own file | 2.2 s |
| `bomb.sting.win` | Bomb Defusal: its win finish sound dies away, before the box | the Attention win sting, take 1 | 1.0 s |
| `bomb.finish.loss` | Bomb Defusal: its loss finish begins | its own file | 1.2 s |
| `bomb.sting.loss` | Bomb Defusal: its loss finish sound dies away, before the box | the Attention loss sting, take 1 | 0.8 s |
| `bomb.box` | Bomb Defusal: its performance box arrives | silent until recorded | 0.6 s |
| `breaker.finish.win` | Breaker: its win finish begins | its own file | 2.1 s |
| `breaker.sting.win` | Breaker: its win finish sound dies away, before the box | the Retro win sting, take 2 | 1.3 s |
| `breaker.finish.loss` | Breaker: its loss finish begins | its own file, two takes mixed | 0.8 s |
| `breaker.sting.loss` | Breaker: its loss finish sound dies away, before the box | the Retro loss sting, take 2 | 1.2 s |
| `breaker.box` | Breaker: its performance box arrives | silent until recorded | 0.6 s |
| `bridges.finish.win` | Island Link: its win finish begins | its own file | 1.3 s |
| `bridges.sting.win` | Island Link: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `bridges.finish.loss` | Island Link: its loss finish begins | its own file | 1.0 s |
| `bridges.sting.loss` | Island Link: its loss finish sound dies away, before the box | the Logic loss sting, take 2 | 1.1 s |
| `bridges.box` | Island Link: its performance box arrives | silent until recorded | 0.6 s |
| `bubble.finish.win` | Coral Pop: its win finish begins | its own file | 0.9 s |
| `bubble.sting.win` | Coral Pop: its win finish sound dies away, before the box | the Strategy win sting, take 1 | 1.4 s |
| `bubble.finish.loss` | Coral Pop: its loss finish begins | its own file | 1.0 s |
| `bubble.sting.loss` | Coral Pop: its loss finish sound dies away, before the box | the Strategy loss sting, take 2 | 1.2 s |
| `bubble.box` | Coral Pop: its performance box arrives | silent until recorded | 0.6 s |
| `bullseye.finish.win` | Flightpath: its win finish begins | its own file | 1.8 s |
| `bullseye.sting.win` | Flightpath: its win finish sound dies away, before the box | the Sports win sting, take 1 | 1.3 s |
| `bullseye.finish.loss` | Flightpath: its loss finish begins | its own file | 0.5 s |
| `bullseye.sting.loss` | Flightpath: its loss finish sound dies away, before the box | the Sports loss sting, take 1 | 1.0 s |
| `bullseye.box` | Flightpath: its performance box arrives | silent until recorded | 0.6 s |
| `burst.finish.win` | Fission: its win finish begins | its own file | 2.1 s |
| `burst.sting.win` | Fission: its win finish sound dies away, before the box | the Retro win sting, take 2 | 1.3 s |
| `burst.finish.loss` | Fission: its loss finish begins | its own file | 1.0 s |
| `burst.sting.loss` | Fission: its loss finish sound dies away, before the box | the Retro loss sting, take 2 | 1.2 s |
| `burst.box` | Fission: its performance box arrives | silent until recorded | 0.6 s |
| `chain.finish.win` | Don’t Break the Chain: its win finish begins | its own file | 1.3 s |
| `chain.sting.win` | Don’t Break the Chain: its win finish sound dies away, before the box | the Speed win sting, take 3 | 0.9 s |
| `chain.finish.loss` | Don’t Break the Chain: its loss finish begins | its own file | 0.7 s |
| `chain.sting.loss` | Don’t Break the Chain: its loss finish sound dies away, before the box | the Speed loss sting, take 1 | 1.1 s |
| `chain.box` | Don’t Break the Chain: its performance box arrives | silent until recorded | 0.6 s |
| `chargebank.finish.win` | Charge & Bank: its win finish begins | its own file, two takes mixed | 1.6 s |
| `chargebank.sting.win` | Charge & Bank: its win finish sound dies away, before the box | the Joulz win sting, take 2 | 1.5 s |
| `chargebank.finish.loss` | Charge & Bank: its loss finish begins | its own file | 1.3 s |
| `chargebank.sting.loss` | Charge & Bank: its loss finish sound dies away, before the box | the Joulz loss sting, take 2 | 1.1 s |
| `chargebank.box` | Charge & Bank: its performance box arrives | silent until recorded | 0.6 s |
| `checkout.finish.win` | Checkout: its win finish begins | its own file | 1.1 s |
| `checkout.sting.win` | Checkout: its win finish sound dies away, before the box | the Number win sting, take 2 | 1.1 s |
| `checkout.finish.loss` | Checkout: its loss finish begins | its own file | 0.4 s |
| `checkout.sting.loss` | Checkout: its loss finish sound dies away, before the box | the Number loss sting, take 2 | 0.8 s |
| `checkout.box` | Checkout: its performance box arrives | silent until recorded | 0.6 s |
| `circuit.finish.win` | Circuit Duel: its win finish begins | its own file | 2.1 s |
| `circuit.sting.win` | Circuit Duel: its win finish sound dies away, before the box | the Joulz win sting, take 3 | 1.6 s |
| `circuit.finish.loss` | Circuit Duel: its loss finish begins | its own file | 1.1 s |
| `circuit.sting.loss` | Circuit Duel: its loss finish sound dies away, before the box | the Joulz loss sting, take 3 | 1.0 s |
| `circuit.box` | Circuit Duel: its performance box arrives | silent until recorded | 0.6 s |
| `clayshoot.finish.win` | Pull!: its win finish begins | its own file | 1.7 s |
| `clayshoot.sting.win` | Pull!: its win finish sound dies away, before the box | the Speed win sting, take 1 | 1.2 s |
| `clayshoot.finish.loss` | Pull!: its loss finish begins | its own file | 0.8 s |
| `clayshoot.sting.loss` | Pull!: its loss finish sound dies away, before the box | the Speed loss sting, take 2 | 0.9 s |
| `clayshoot.box` | Pull!: its performance box arrives | silent until recorded | 0.6 s |
| `codebreaker.finish.win` | Codebreaker: its win finish begins | its own file | 2.4 s |
| `codebreaker.finish.loss` | Codebreaker: its loss finish begins | its own file | 0.9 s |
| `codebreaker.sting.loss` | Codebreaker: its loss finish sound dies away, before the box | the Logic loss sting, take 3 | 1.1 s |
| `codebreaker.box` | Codebreaker: its performance box arrives | silent until recorded | 0.6 s |
| `commonground.finish.win` | Common Ground: its win finish begins | its own file | 1.2 s |
| `commonground.sting.win` | Common Ground: its win finish sound dies away, before the box | the Attention win sting, take 3 | 0.9 s |
| `commonground.finish.loss` | Common Ground: its loss finish begins | its own file | 0.9 s |
| `commonground.sting.loss` | Common Ground: its loss finish sound dies away, before the box | the Attention loss sting, take 3 | 0.8 s |
| `commonground.box` | Common Ground: its performance box arrives | silent until recorded | 0.6 s |
| `cross.finish.win` | Spacewalk: its win finish begins | its own file | 1.3 s |
| `cross.sting.win` | Spacewalk: its win finish sound dies away, before the box | the Retro win sting, take 3 | 1.1 s |
| `cross.finish.loss` | Spacewalk: its loss finish begins | its own file | 0.9 s |
| `cross.sting.loss` | Spacewalk: its loss finish sound dies away, before the box | the Retro loss sting, take 3 | 0.9 s |
| `cross.box` | Spacewalk: its performance box arrives | silent until recorded | 0.6 s |
| `cups.finish.win` | Three Cups: its win finish begins | its own file | 1.3 s |
| `cups.sting.win` | Three Cups: its win finish sound dies away, before the box | the Attention win sting, take 1 | 1.0 s |
| `cups.finish.loss` | Three Cups: its loss finish begins | its own file | 0.5 s |
| `cups.sting.loss` | Three Cups: its loss finish sound dies away, before the box | the Attention loss sting, take 1 | 0.8 s |
| `cups.box` | Three Cups: its performance box arrives | silent until recorded | 0.6 s |
| `curling.finish.win` | Curl Champ: its win finish begins | its own file | 1.4 s |
| `curling.sting.win` | Curl Champ: its win finish sound dies away, before the box | the Sports win sting, take 2 | 1.5 s |
| `curling.finish.loss` | Curl Champ: its loss finish begins | its own file | 1.0 s |
| `curling.sting.loss` | Curl Champ: its loss finish sound dies away, before the box | the Sports loss sting, take 2 | 1.0 s |
| `curling.box` | Curl Champ: its performance box arrives | silent until recorded | 0.6 s |
| `divide.finish.win` | The Divide: its win finish begins | its own file | 2.1 s |
| `divide.sting.win` | The Divide: its win finish sound dies away, before the box | the Joulz win sting, take 1 | 1.6 s |
| `divide.finish.loss` | The Divide: its loss finish begins | its own file | 1.1 s |
| `divide.sting.loss` | The Divide: its loss finish sound dies away, before the box | the Joulz loss sting, take 1 | 1.1 s |
| `divide.box` | The Divide: its performance box arrives | silent until recorded | 0.6 s |
| `onebolt.finish.win` | One Bolt: its win finish begins | silent until recorded | 3 s |
| `onebolt.finish.loss` | One Bolt: its loss finish begins | silent until recorded | 3 s |
| `onebolt.box` | One Bolt: its performance box arrives | silent until recorded | 0.6 s |
| `hitme.finish.win` | Hit Me: its win finish begins | silent until recorded | 3 s |
| `hitme.finish.loss` | Hit Me: its loss finish begins | silent until recorded | 3 s |
| `hitme.box` | Hit Me: its performance box arrives | silent until recorded | 0.6 s |
| `allrounder.finish.win` | All-Rounder: its win finish begins | silent until recorded | 3 s |
| `allrounder.finish.loss` | All-Rounder: its loss finish begins | silent until recorded | 3 s |
| `allrounder.box` | All-Rounder: its performance box arrives | silent until recorded | 0.6 s |
| `downhill.finish.win` | Downhill: its win finish begins | its own file | 2.4 s |
| `downhill.sting.win` | Downhill: its win finish sound dies away, before the box | the Sports win sting, take 1 | 1.3 s |
| `downhill.finish.loss` | Downhill: its loss finish begins | its own file | 1.1 s |
| `downhill.sting.loss` | Downhill: its loss finish sound dies away, before the box | the Sports loss sting, take 1 | 1.0 s |
| `downhill.box` | Downhill: its performance box arrives | silent until recorded | 0.6 s |
| `fences.finish.win` | Loopline: its win finish begins | its own file | 2.5 s |
| `fences.finish.loss` | Loopline: its loss finish begins | its own file | 1.3 s |
| `fences.sting.loss` | Loopline: its loss finish sound dies away, before the box | the Logic loss sting, take 1 | 1.2 s |
| `fences.box` | Loopline: its performance box arrives | silent until recorded | 0.6 s |
| `fillomino.finish.win` | Regions: its win finish begins | its own file | 1.3 s |
| `fillomino.sting.win` | Regions: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `fillomino.finish.loss` | Regions: its loss finish begins | its own file | 0.9 s |
| `fillomino.sting.loss` | Regions: its loss finish sound dies away, before the box | the Logic loss sting, take 2 | 1.1 s |
| `fillomino.box` | Regions: its performance box arrives | silent until recorded | 0.6 s |
| `fivehands.finish.win` | Five Hands: its win finish begins | its own file | 2.4 s |
| `fivehands.sting.win` | Five Hands: its win finish sound dies away, before the box | the Cards & Board win sting, take 1 | 1.3 s |
| `fivehands.finish.loss` | Five Hands: its loss finish begins | its own file | 0.9 s |
| `fivehands.sting.loss` | Five Hands: its loss finish sound dies away, before the box | the Cards & Board loss sting, take 1 | 1.0 s |
| `fivehands.box` | Five Hands: its performance box arrives | silent until recorded | 0.6 s |
| `flip.finish.win` | Roofbound: its win finish begins | its own file | 1.3 s |
| `flip.sting.win` | Roofbound: its win finish sound dies away, before the box | the Action win sting, take 3 | 1.4 s |
| `flip.finish.loss` | Roofbound: its loss finish begins | its own file | 0.9 s |
| `flip.sting.loss` | Roofbound: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `flip.box` | Roofbound: its performance box arrives | silent until recorded | 0.6 s |
| `flood.finish.win` | Colour Flood: its win finish begins | its own file | 2.4 s |
| `flood.sting.win` | Colour Flood: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `flood.finish.loss` | Colour Flood: its loss finish begins | its own file | 0.9 s |
| `flood.sting.loss` | Colour Flood: its loss finish sound dies away, before the box | the Logic loss sting, take 3 | 1.1 s |
| `flood.box` | Colour Flood: its performance box arrives | silent until recorded | 0.6 s |
| `flow.finish.win` | Chroma Lines: its win finish begins | its own file | 2.4 s |
| `flow.sting.win` | Chroma Lines: its win finish sound dies away, before the box | the Pattern win sting, take 2 | 1.2 s |
| `flow.finish.loss` | Chroma Lines: its loss finish begins | its own file | 0.7 s |
| `flow.sting.loss` | Chroma Lines: its loss finish sound dies away, before the box | the Pattern loss sting, take 3 | 0.9 s |
| `flow.box` | Chroma Lines: its performance box arrives | silent until recorded | 0.6 s |
| `freecell.finish.win` | Free Cell: its win finish begins | its own file | 2.4 s |
| `freecell.sting.win` | Free Cell: its win finish sound dies away, before the box | the Cards & Board win sting, take 3 | 1.1 s |
| `freecell.finish.loss` | Free Cell: its loss finish begins | its own file | 0.8 s |
| `freecell.sting.loss` | Free Cell: its loss finish sound dies away, before the box | the Cards & Board loss sting, take 1 | 1.0 s |
| `freecell.box` | Free Cell: its performance box arrives | silent until recorded | 0.6 s |
| `freekick.finish.win` | Top Bins: its win finish begins | its own file | 1.2 s |
| `freekick.sting.win` | Top Bins: its win finish sound dies away, before the box | the Sports win sting, take 1 | 1.3 s |
| `freekick.finish.loss` | Top Bins: its loss finish begins | its own file | 0.8 s |
| `freekick.sting.loss` | Top Bins: its loss finish sound dies away, before the box | the Sports loss sting, take 1 | 1.0 s |
| `freekick.box` | Top Bins: its performance box arrives | silent until recorded | 0.6 s |
| `goldrush.finish.win` | Gold Rush: its win finish begins | its own file | 1.3 s |
| `goldrush.sting.win` | Gold Rush: its win finish sound dies away, before the box | the Retro win sting, take 2 | 1.3 s |
| `goldrush.finish.loss` | Gold Rush: its loss finish begins | its own file | 1.3 s |
| `goldrush.sting.loss` | Gold Rush: its loss finish sound dies away, before the box | the Retro loss sting, take 2 | 1.2 s |
| `goldrush.box` | Gold Rush: its performance box arrives | silent until recorded | 0.6 s |
| `gravity.finish.win` | Topsy-Turvy: its win finish begins | its own file | 2.2 s |
| `gravity.sting.win` | Topsy-Turvy: its win finish sound dies away, before the box | the Pattern win sting, take 3 | 1.3 s |
| `gravity.finish.loss` | Topsy-Turvy: its loss finish begins | its own file | 0.7 s |
| `gravity.sting.loss` | Topsy-Turvy: its loss finish sound dies away, before the box | the Pattern loss sting, take 1 | 1.0 s |
| `gravity.box` | Topsy-Turvy: its performance box arrives | silent until recorded | 0.6 s |
| `homerun.finish.win` | Home Run: its win finish begins | its own file | 2.0 s |
| `homerun.sting.win` | Home Run: its win finish sound dies away, before the box | the Sports win sting, take 3 | 1.2 s |
| `homerun.finish.loss` | Home Run: its loss finish begins | its own file | 0.5 s |
| `homerun.sting.loss` | Home Run: its loss finish sound dies away, before the box | the Sports loss sting, take 3 | 1.2 s |
| `homerun.box` | Home Run: its performance box arrives | silent until recorded | 0.6 s |
| `hover.finish.win` | Hover: its win finish begins | its own file | 2.3 s |
| `hover.sting.win` | Hover: its win finish sound dies away, before the box | the Retro win sting, take 1 | 1.3 s |
| `hover.finish.loss` | Hover: its loss finish begins | its own file | 1.2 s |
| `hover.sting.loss` | Hover: its loss finish sound dies away, before the box | the Retro loss sting, take 1 | 1.0 s |
| `hover.box` | Hover: its performance box arrives | silent until recorded | 0.6 s |
| `iceslide.finish.win` | Skid: its win finish begins | its own file | 1.4 s |
| `iceslide.sting.win` | Skid: its win finish sound dies away, before the box | the Pattern win sting, take 1 | 1.2 s |
| `iceslide.finish.loss` | Skid: its loss finish begins | its own file | 1.2 s |
| `iceslide.sting.loss` | Skid: its loss finish sound dies away, before the box | the Pattern loss sting, take 2 | 0.9 s |
| `iceslide.box` | Skid: its performance box arrives | silent until recorded | 0.6 s |
| `inkbridge.finish.win` | Rainbow Bridge: its win finish begins | its own file | 1.5 s |
| `inkbridge.sting.win` | Rainbow Bridge: its win finish sound dies away, before the box | the Strategy win sting, take 1 | 1.4 s |
| `inkbridge.finish.loss` | Rainbow Bridge: its loss finish begins | its own file | 1.1 s |
| `inkbridge.sting.loss` | Rainbow Bridge: its loss finish sound dies away, before the box | the Strategy loss sting, take 3 | 1.2 s |
| `inkbridge.box` | Rainbow Bridge: its performance box arrives | silent until recorded | 0.6 s |
| `kakuro.finish.win` | Kakuro: its win finish begins | its own file | 1.8 s |
| `kakuro.sting.win` | Kakuro: its win finish sound dies away, before the box | the Number win sting, take 3 | 1.1 s |
| `kakuro.finish.loss` | Kakuro: its loss finish begins | its own file | 1.0 s |
| `kakuro.sting.loss` | Kakuro: its loss finish sound dies away, before the box | the Number loss sting, take 3 | 0.7 s |
| `kakuro.box` | Kakuro: its performance box arrives | silent until recorded | 0.6 s |
| `landing.finish.win` | Landing Lights: its win finish begins | its own file | 2.4 s |
| `landing.sting.win` | Landing Lights: its win finish sound dies away, before the box | the Attention win sting, take 2 | 0.9 s |
| `landing.finish.loss` | Landing Lights: its loss finish begins | its own file | 1.1 s |
| `landing.sting.loss` | Landing Lights: its loss finish sound dies away, before the box | the Attention loss sting, take 2 | 0.8 s |
| `landing.box` | Landing Lights: its performance box arrives | silent until recorded | 0.6 s |
| `onematch.finish.win` | One Match: its win finish begins | silent until recorded | 3 s |
| `onematch.finish.loss` | One Match: its loss finish begins | silent until recorded | 3 s |
| `onematch.box` | One Match: its performance box arrives | silent until recorded | 0.6 s |
| `tightfit.finish.win` | Tight Fit: its win finish begins | silent until recorded | 3 s |
| `tightfit.finish.loss` | Tight Fit: its loss finish begins | silent until recorded | 3 s |
| `tightfit.box` | Tight Fit: its performance box arrives | silent until recorded | 0.6 s |
| `laser.finish.win` | Lightbender: its win finish begins | its own file | 2.0 s |
| `laser.sting.win` | Lightbender: its win finish sound dies away, before the box | the Pattern win sting, take 2 | 1.2 s |
| `laser.finish.loss` | Lightbender: its loss finish begins | its own file | 1.0 s |
| `laser.sting.loss` | Lightbender: its loss finish sound dies away, before the box | the Pattern loss sting, take 3 | 0.9 s |
| `laser.box` | Lightbender: its performance box arrives | silent until recorded | 0.6 s |
| `letterwheel.finish.win` | Roundabout: its win finish begins | its own file | 2.3 s |
| `letterwheel.sting.win` | Roundabout: its win finish sound dies away, before the box | the Word win sting, take 2 | 1.4 s |
| `letterwheel.finish.loss` | Roundabout: its loss finish begins | its own file | 0.8 s |
| `letterwheel.sting.loss` | Roundabout: its loss finish sound dies away, before the box | the Word loss sting, take 1 | 1.1 s |
| `letterwheel.box` | Roundabout: its performance box arrives | silent until recorded | 0.6 s |
| `lightup.finish.win` | Lamplighter: its win finish begins | its own file | 2.3 s |
| `lightup.sting.win` | Lamplighter: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `lightup.finish.loss` | Lamplighter: its loss finish begins | its own file | 1.1 s |
| `lightup.sting.loss` | Lamplighter: its loss finish sound dies away, before the box | the Logic loss sting, take 1 | 1.2 s |
| `lightup.box` | Lamplighter: its performance box arrives | silent until recorded | 0.6 s |
| `mahjong.finish.win` | Mahjong Solitaire: its win finish begins | its own file | 2.3 s |
| `mahjong.sting.win` | Mahjong Solitaire: its win finish sound dies away, before the box | the Cards & Board win sting, take 1 | 1.3 s |
| `mahjong.finish.loss` | Mahjong Solitaire: its loss finish begins | its own file | 1.0 s |
| `mahjong.sting.loss` | Mahjong Solitaire: its loss finish sound dies away, before the box | the Cards & Board loss sting, take 2 | 1.0 s |
| `mahjong.box` | Mahjong Solitaire: its performance box arrives | silent until recorded | 0.6 s |
| `matchup.finish.win` | Gemstone: its win finish begins | its own file | 1.3 s |
| `matchup.sting.win` | Gemstone: its win finish sound dies away, before the box | the Strategy win sting, take 1 | 1.4 s |
| `matchup.finish.loss` | Gemstone: its loss finish begins | its own file | 0.9 s |
| `matchup.sting.loss` | Gemstone: its loss finish sound dies away, before the box | the Strategy loss sting, take 1 | 1.2 s |
| `matchup.box` | Gemstone: its performance box arrives | silent until recorded | 0.6 s |
| `maze.finish.win` | Labyrinth: its win finish begins | its own file | 1.1 s |
| `maze.sting.win` | Labyrinth: its win finish sound dies away, before the box | the Attention win sting, take 3 | 0.9 s |
| `maze.finish.loss` | Labyrinth: its loss finish begins | its own file | 0.9 s |
| `maze.sting.loss` | Labyrinth: its loss finish sound dies away, before the box | the Attention loss sting, take 3 | 0.8 s |
| `maze.box` | Labyrinth: its performance box arrives | silent until recorded | 0.6 s |
| `minesweeper.finish.win` | Minefield: its win finish begins | its own file | 1.2 s |
| `minesweeper.sting.win` | Minefield: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `minesweeper.finish.loss` | Minefield: its loss finish begins | its own file | 0.9 s |
| `minesweeper.sting.loss` | Minefield: its loss finish sound dies away, before the box | the Logic loss sting, take 2 | 1.1 s |
| `minesweeper.box` | Minefield: its performance box arrives | silent until recorded | 0.6 s |
| `minigolf.finish.win` | Crazy Golf: its win finish begins | its own file | 1.7 s |
| `minigolf.sting.win` | Crazy Golf: its win finish sound dies away, before the box | the Sports win sting, take 3 | 1.2 s |
| `minigolf.finish.loss` | Crazy Golf: its loss finish begins | its own file | 1.0 s |
| `minigolf.sting.loss` | Crazy Golf: its loss finish sound dies away, before the box | the Sports loss sting, take 3 | 1.2 s |
| `minigolf.box` | Crazy Golf: its performance box arrives | silent until recorded | 0.6 s |
| `nightshift.finish.win` | Night Shift: its win finish begins | its own file | 2.2 s |
| `nightshift.sting.win` | Night Shift: its win finish sound dies away, before the box | the Action win sting, take 1 | 1.3 s |
| `nightshift.finish.loss` | Night Shift: its loss finish begins | its own file | 0.9 s |
| `nightshift.sting.loss` | Night Shift: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `nightshift.box` | Night Shift: its performance box arrives | silent until recorded | 0.6 s |
| `nonogram.finish.win` | Mosaic: its win finish begins | its own file | 0.8 s |
| `nonogram.sting.win` | Mosaic: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `nonogram.finish.loss` | Mosaic: its loss finish begins | its own file | 0.9 s |
| `nonogram.sting.loss` | Mosaic: its loss finish sound dies away, before the box | the Logic loss sting, take 3 | 1.1 s |
| `nonogram.box` | Mosaic: its performance box arrives | silent until recorded | 0.6 s |
| `numhunt.finish.win` | Ascend: its win finish begins | its own file | 1.0 s |
| `numhunt.sting.win` | Ascend: its win finish sound dies away, before the box | the Speed win sting, take 2 | 1.1 s |
| `numhunt.finish.loss` | Ascend: its loss finish begins | its own file | 1.0 s |
| `numhunt.sting.loss` | Ascend: its loss finish sound dies away, before the box | the Speed loss sting, take 2 | 0.9 s |
| `numhunt.box` | Ascend: its performance box arrives | silent until recorded | 0.6 s |
| `numline.finish.win` | Ballpark: its win finish begins | its own file | 1.1 s |
| `numline.sting.win` | Ballpark: its win finish sound dies away, before the box | the Number win sting, take 1 | 1.2 s |
| `numline.finish.loss` | Ballpark: its loss finish begins | its own file | 0.9 s |
| `numline.sting.loss` | Ballpark: its loss finish sound dies away, before the box | the Number loss sting, take 1 | 0.8 s |
| `numline.box` | Ballpark: its performance box arrives | silent until recorded | 0.6 s |
| `numpyramid.finish.win` | Integer Pyramid: its win finish begins | its own file | 0.9 s |
| `numpyramid.sting.win` | Integer Pyramid: its win finish sound dies away, before the box | the Number win sting, take 2 | 1.1 s |
| `numpyramid.finish.loss` | Integer Pyramid: its loss finish begins | its own file | 0.6 s |
| `numpyramid.sting.loss` | Integer Pyramid: its loss finish sound dies away, before the box | the Number loss sting, take 2 | 0.8 s |
| `numpyramid.box` | Integer Pyramid: its performance box arrives | silent until recorded | 0.6 s |
| `orbit.finish.win` | Orbit: its win finish begins | its own file | 2.3 s |
| `orbit.sting.win` | Orbit: its win finish sound dies away, before the box | the Action win sting, take 1 | 1.3 s |
| `orbit.finish.loss` | Orbit: its loss finish begins | its own file | 0.8 s |
| `orbit.sting.loss` | Orbit: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `orbit.box` | Orbit: its performance box arrives | silent until recorded | 0.6 s |
| `outpost.finish.win` | Outpost: its win finish begins | its own file | 2.3 s |
| `outpost.sting.win` | Outpost: its win finish sound dies away, before the box | the Strategy win sting, take 1 | 1.4 s |
| `outpost.finish.loss` | Outpost: its loss finish begins | its own file | 0.9 s |
| `outpost.sting.loss` | Outpost: its loss finish sound dies away, before the box | the Strategy loss sting, take 1 | 1.2 s |
| `outpost.box` | Outpost: its performance box arrives | silent until recorded | 0.6 s |
| `pairmatch.finish.win` | Matchmaker: its win finish begins | its own file | 1.2 s |
| `pairmatch.sting.win` | Matchmaker: its win finish sound dies away, before the box | the Attention win sting, take 2 | 0.9 s |
| `pairmatch.finish.loss` | Matchmaker: its loss finish begins | its own file | 0.7 s |
| `pairmatch.sting.loss` | Matchmaker: its loss finish sound dies away, before the box | the Attention loss sting, take 2 | 0.8 s |
| `pairmatch.box` | Matchmaker: its performance box arrives | silent until recorded | 0.6 s |
| `pinball.finish.win` | Pinball: its win finish begins | its own file | 1.4 s |
| `pinball.sting.win` | Pinball: its win finish sound dies away, before the box | the Retro win sting, take 3 | 1.1 s |
| `pinball.finish.loss` | Pinball: its loss finish begins | its own file | 1.4 s |
| `pinball.sting.loss` | Pinball: its loss finish sound dies away, before the box | the Retro loss sting, take 3 | 0.9 s |
| `pinball.box` | Pinball: its performance box arrives | silent until recorded | 0.6 s |
| `pipes.finish.win` | Pipeline: its win finish begins | its own file | 2.4 s |
| `pipes.sting.win` | Pipeline: its win finish sound dies away, before the box | the Pattern win sting, take 3 | 1.3 s |
| `pipes.finish.loss` | Pipeline: its loss finish begins | its own file | 0.9 s |
| `pipes.sting.loss` | Pipeline: its loss finish sound dies away, before the box | the Pattern loss sting, take 1 | 1.0 s |
| `pipes.box` | Pipeline: its performance box arrives | silent until recorded | 0.6 s |
| `pool.finish.win` | Cue Ball: its win finish begins | its own file | 2.0 s |
| `pool.sting.win` | Cue Ball: its win finish sound dies away, before the box | the Sports win sting, take 1 | 1.3 s |
| `pool.finish.loss` | Cue Ball: its loss finish begins | its own file | 0.8 s |
| `pool.sting.loss` | Cue Ball: its loss finish sound dies away, before the box | the Sports loss sting, take 1 | 1.0 s |
| `pool.box` | Cue Ball: its performance box arrives | silent until recorded | 0.6 s |
| `puckrush.finish.win` | Puck Rush: its win finish begins | its own file | 1.4 s |
| `puckrush.sting.win` | Puck Rush: its win finish sound dies away, before the box | the Sports win sting, take 3 | 1.2 s |
| `puckrush.finish.loss` | Puck Rush: its loss finish begins | its own file | 1.1 s |
| `puckrush.sting.loss` | Puck Rush: its loss finish sound dies away, before the box | the Sports loss sting, take 3 | 1.2 s |
| `puckrush.box` | Puck Rush: its performance box arrives | silent until recorded | 0.6 s |
| `push.finish.win` | Heave: its win finish begins | its own file | 0.9 s |
| `push.sting.win` | Heave: its win finish sound dies away, before the box | the Pattern win sting, take 1 | 1.2 s |
| `push.finish.loss` | Heave: its loss finish begins | its own file | 1.0 s |
| `push.sting.loss` | Heave: its loss finish sound dies away, before the box | the Pattern loss sting, take 2 | 0.9 s |
| `push.box` | Heave: its performance box arrives | silent until recorded | 0.6 s |
| `queens.finish.win` | Crowns: its win finish begins | its own file | 1.3 s |
| `queens.sting.win` | Crowns: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `queens.finish.loss` | Crowns: its loss finish begins | its own file | 1.0 s |
| `queens.sting.loss` | Crowns: its loss finish sound dies away, before the box | the Logic loss sting, take 1 | 1.2 s |
| `queens.box` | Crowns: its performance box arrives | silent until recorded | 0.6 s |
| `racing.finish.win` | Apex: its win finish begins | its own file | 2.4 s |
| `racing.sting.win` | Apex: its win finish sound dies away, before the box | the Sports win sting, take 2, its tail faded sooner to end before the box | 1.4 s |
| `racing.finish.loss` | Apex: its loss finish begins | its own file | 1.2 s |
| `racing.sting.loss` | Apex: its loss finish sound dies away, before the box | the Sports loss sting, take 2 | 1.0 s |
| `racing.box` | Apex: its performance box arrives | silent until recorded | 0.6 s |
| `rally.finish.win` | Rally: its win finish begins | its own file | 1.9 s |
| `rally.sting.win` | Rally: its win finish sound dies away, before the box | the Retro win sting, take 1 | 1.3 s |
| `rally.finish.loss` | Rally: its loss finish begins | its own file | 1.2 s |
| `rally.sting.loss` | Rally: its loss finish sound dies away, before the box | the Retro loss sting, take 1 | 1.0 s |
| `rally.box` | Rally: its performance box arrives | silent until recorded | 0.6 s |
| `reactor.finish.win` | The Reactor: its win finish begins | its own file | 2.4 s |
| `reactor.sting.win` | The Reactor: its win finish sound dies away, before the box | the Joulz win sting, take 2 | 1.5 s |
| `reactor.finish.loss` | The Reactor: its loss finish begins | its own file | 1.2 s |
| `reactor.sting.loss` | The Reactor: its loss finish sound dies away, before the box | the Joulz loss sting, take 2 | 1.1 s |
| `reactor.box` | The Reactor: its performance box arrives | silent until recorded | 0.6 s |
| `ricochet.finish.win` | Moon Climb: its win finish begins | its own file | 1.2 s |
| `ricochet.sting.win` | Moon Climb: its win finish sound dies away, before the box | the Action win sting, take 2 | 1.3 s |
| `ricochet.finish.loss` | Moon Climb: its loss finish begins | its own file | 1.2 s |
| `ricochet.sting.loss` | Moon Climb: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `ricochet.box` | Moon Climb: its performance box arrives | silent until recorded | 0.6 s |
| `rings.finish.win` | Turntable: its win finish begins | its own file | 2.2 s |
| `rings.sting.win` | Turntable: its win finish sound dies away, before the box | the Pattern win sting, take 2 | 1.2 s |
| `rings.finish.loss` | Turntable: its loss finish begins | its own file | 0.9 s |
| `rings.sting.loss` | Turntable: its loss finish sound dies away, before the box | the Pattern loss sting, take 3 | 0.9 s |
| `rings.box` | Turntable: its performance box arrives | silent until recorded | 0.6 s |
| `roundtrip.finish.win` | Round Trip: its win finish begins | its own file | 1.7 s |
| `roundtrip.sting.win` | Round Trip: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `roundtrip.finish.loss` | Round Trip: its loss finish begins | its own file | 1.0 s |
| `roundtrip.sting.loss` | Round Trip: its loss finish sound dies away, before the box | the Logic loss sting, take 2 | 1.1 s |
| `roundtrip.box` | Round Trip: its performance box arrives | silent until recorded | 0.6 s |
| `rummy.finish.win` | Rummy Rush: its win finish begins | its own file | 2.3 s |
| `rummy.sting.win` | Rummy Rush: its win finish sound dies away, before the box | the Cards & Board win sting, take 2 | 1.3 s |
| `rummy.finish.loss` | Rummy Rush: its loss finish begins | its own file | 0.9 s |
| `rummy.sting.loss` | Rummy Rush: its loss finish sound dies away, before the box | the Cards & Board loss sting, take 2 | 1.0 s |
| `rummy.box` | Rummy Rush: its performance box arrives | silent until recorded | 0.6 s |
| `safe.finish.win` | Safe Cracker: its win finish begins | its own file | 0.9 s |
| `safe.sting.win` | Safe Cracker: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `safe.finish.loss` | Safe Cracker: its loss finish begins | its own file | 0.9 s |
| `safe.sting.loss` | Safe Cracker: its loss finish sound dies away, before the box | the Logic loss sting, take 3 | 1.1 s |
| `safe.box` | Safe Cracker: its performance box arrives | silent until recorded | 0.6 s |
| `shikaku.finish.win` | Shikaku: its win finish begins | its own file | 1.2 s |
| `shikaku.sting.win` | Shikaku: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `shikaku.finish.loss` | Shikaku: its loss finish begins | its own file | 1.2 s |
| `shikaku.sting.loss` | Shikaku: its loss finish sound dies away, before the box | the Logic loss sting, take 1 | 1.2 s |
| `shikaku.box` | Shikaku: its performance box arrives | silent until recorded | 0.6 s |
| `skyline.finish.win` | High Rise: its win finish begins | its own file | 2.2 s |
| `skyline.sting.win` | High Rise: its win finish sound dies away, before the box | the Action win sting, take 2 | 1.3 s |
| `skyline.finish.loss` | High Rise: its loss finish begins | its own file | 1.0 s |
| `skyline.sting.loss` | High Rise: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `skyline.box` | High Rise: its performance box arrives | silent until recorded | 0.6 s |
| `slipstream.finish.win` | Slipstream: its win finish begins | its own file | 2.2 s |
| `slipstream.sting.win` | Slipstream: its win finish sound dies away, before the box | the Sports win sting, take 2 | 1.5 s |
| `slipstream.finish.loss` | Slipstream: its loss finish begins | its own file | 0.7 s |
| `slipstream.sting.loss` | Slipstream: its loss finish sound dies away, before the box | the Sports loss sting, take 2 | 1.0 s |
| `slipstream.box` | Slipstream: its performance box arrives | silent until recorded | 0.6 s |
| `snake.finish.win` | Meteor: its win finish begins | its own file | 1.1 s |
| `snake.sting.win` | Meteor: its win finish sound dies away, before the box | the Retro win sting, take 3 | 1.1 s |
| `snake.finish.loss` | Meteor: its loss finish begins | its own file | 1.0 s |
| `snake.sting.loss` | Meteor: its loss finish sound dies away, before the box | the Retro loss sting, take 3 | 0.9 s |
| `snake.box` | Meteor: its performance box arrives | silent until recorded | 0.6 s |
| `snap.finish.win` | Snap: its win finish begins | its own file | 0.8 s |
| `snap.sting.win` | Snap: its win finish sound dies away, before the box | the Speed win sting, take 3 | 0.9 s |
| `snap.finish.loss` | Snap: its loss finish begins | its own file | 1.0 s |
| `snap.sting.loss` | Snap: its loss finish sound dies away, before the box | the Speed loss sting, take 2 | 0.9 s |
| `snap.box` | Snap: its performance box arrives | silent until recorded | 0.6 s |
| `spotdiff.finish.win` | Double Take: its win finish begins | its own file | 1.2 s |
| `spotdiff.sting.win` | Double Take: its win finish sound dies away, before the box | the Attention win sting, take 1 | 1.0 s |
| `spotdiff.finish.loss` | Double Take: its loss finish begins | its own file | 1.2 s |
| `spotdiff.sting.loss` | Double Take: its loss finish sound dies away, before the box | the Attention loss sting, take 1 | 0.8 s |
| `spotdiff.box` | Double Take: its performance box arrives | silent until recorded | 0.6 s |
| `sprint.finish.win` | Hundred Metres: its win finish begins | its own file | 2.1 s |
| `sprint.sting.win` | Hundred Metres: its win finish sound dies away, before the box | the Speed win sting, take 1 | 1.2 s |
| `sprint.finish.loss` | Hundred Metres: its loss finish begins | its own file | 1.0 s |
| `sprint.sting.loss` | Hundred Metres: its loss finish sound dies away, before the box | the Speed loss sting, take 1 | 1.1 s |
| `sprint.box` | Hundred Metres: its performance box arrives | silent until recorded | 0.6 s |
| `storm.finish.win` | The Storm: its win finish begins | its own file | 2.3 s |
| `storm.sting.win` | The Storm: its win finish sound dies away, before the box | the Joulz win sting, take 1 | 1.6 s |
| `storm.finish.loss` | The Storm: its loss finish begins | its own file | 0.9 s |
| `storm.sting.loss` | The Storm: its loss finish sound dies away, before the box | the Joulz loss sting, take 1 | 1.1 s |
| `storm.box` | The Storm: its performance box arrives | silent until recorded | 0.6 s |
| `strikeout.finish.win` | Strikeout: its win finish begins | its own file | 2.0 s |
| `strikeout.sting.win` | Strikeout: its win finish sound dies away, before the box | the Word win sting, take 1 | 1.2 s |
| `strikeout.finish.loss` | Strikeout: its loss finish begins | its own file | 1.0 s |
| `strikeout.sting.loss` | Strikeout: its loss finish sound dies away, before the box | the Word loss sting, take 2 | 1.0 s |
| `strikeout.box` | Strikeout: its performance box arrives | silent until recorded | 0.6 s |
| `sudoku.finish.win` | Box Six: its win finish begins | its own file | 1.0 s |
| `sudoku.sting.win` | Box Six: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `sudoku.finish.loss` | Box Six: its loss finish begins | its own file | 1.1 s |
| `sudoku.sting.loss` | Box Six: its loss finish sound dies away, before the box | the Logic loss sting, take 2 | 1.1 s |
| `sudoku.box` | Box Six: its performance box arrives | silent until recorded | 0.6 s |
| `swapword.finish.win` | Swapword: its win finish begins | its own file | 0.9 s |
| `swapword.sting.win` | Swapword: its win finish sound dies away, before the box | the Word win sting, take 3 | 1.3 s |
| `swapword.finish.loss` | Swapword: its loss finish begins | its own file | 0.9 s |
| `swapword.sting.loss` | Swapword: its loss finish sound dies away, before the box | the Word loss sting, take 3 | 1.0 s |
| `swapword.box` | Swapword: its performance box arrives | silent until recorded | 0.6 s |
| `swerve.finish.win` | Swerve: its win finish begins | its own file | 1.2 s |
| `swerve.sting.win` | Swerve: its win finish sound dies away, before the box | the Action win sting, take 3 | 1.4 s |
| `swerve.finish.loss` | Swerve: its loss finish begins | its own file | 1.0 s |
| `swerve.sting.loss` | Swerve: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `swerve.box` | Swerve: its performance box arrives | silent until recorded | 0.6 s |
| `swing.finish.win` | Grappler: its win finish begins | its own file | 2.2 s |
| `swing.sting.win` | Grappler: its win finish sound dies away, before the box | the Action win sting, take 1 | 1.3 s |
| `swing.finish.loss` | Grappler: its loss finish begins | its own file | 0.8 s |
| `swing.sting.loss` | Grappler: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `swing.box` | Grappler: its performance box arrives | silent until recorded | 0.6 s |
| `target.finish.win` | Exact: its win finish begins | its own file | 1.1 s |
| `target.sting.win` | Exact: its win finish sound dies away, before the box | the Number win sting, take 3 | 1.1 s |
| `target.finish.loss` | Exact: its loss finish begins | its own file | 1.2 s |
| `target.sting.loss` | Exact: its loss finish sound dies away, before the box | the Number loss sting, take 3 | 0.7 s |
| `target.box` | Exact: its performance box arrives | silent until recorded | 0.6 s |
| `tendrop.finish.win` | Tenfall: its win finish begins | its own file | 1.8 s |
| `tendrop.sting.win` | Tenfall: its win finish sound dies away, before the box | the Speed win sting, take 2 | 1.1 s |
| `tendrop.finish.loss` | Tenfall: its loss finish begins | its own file | 0.6 s |
| `tendrop.sting.loss` | Tenfall: its loss finish sound dies away, before the box | the Speed loss sting, take 1 | 1.1 s |
| `tendrop.box` | Tenfall: its performance box arrives | silent until recorded | 0.6 s |
| `tents.finish.win` | Tents and Trees: its win finish begins | its own file | 1.4 s |
| `tents.sting.win` | Tents and Trees: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `tents.finish.loss` | Tents and Trees: its loss finish begins | its own file | 0.8 s |
| `tents.sting.loss` | Tents and Trees: its loss finish sound dies away, before the box | the Logic loss sting, take 3 | 1.1 s |
| `tents.box` | Tents and Trees: its performance box arrives | silent until recorded | 0.6 s |
| `tilegrid.finish.win` | Interlock: its win finish begins | its own file | 1.5 s |
| `tilegrid.sting.win` | Interlock: its win finish sound dies away, before the box | the Word win sting, take 2 | 1.4 s |
| `tilegrid.finish.loss` | Interlock: its loss finish begins | its own file | 1.0 s |
| `tilegrid.sting.loss` | Interlock: its loss finish sound dies away, before the box | the Word loss sting, take 1 | 1.1 s |
| `tilegrid.box` | Interlock: its performance box arrives | silent until recorded | 0.6 s |
| `tilt.finish.win` | Tilt: its win finish begins | its own file | 2.1 s |
| `tilt.sting.win` | Tilt: its win finish sound dies away, before the box | the Strategy win sting, take 1 | 1.4 s |
| `tilt.finish.loss` | Tilt: its loss finish begins | its own file | 0.8 s |
| `tilt.sting.loss` | Tilt: its loss finish sound dies away, before the box | the Strategy loss sting, take 2 | 1.2 s |
| `tilt.box` | Tilt: its performance box arrives | silent until recorded | 0.6 s |
| `touchdown.finish.win` | Touchdown: its win finish begins | its own file | 2.2 s |
| `touchdown.sting.win` | Touchdown: its win finish sound dies away, before the box | the Retro win sting, take 3 | 1.1 s |
| `touchdown.finish.loss` | Touchdown: its loss finish begins | its own file | 1.2 s |
| `touchdown.sting.loss` | Touchdown: its loss finish sound dies away, before the box | the Retro loss sting, take 3 | 0.9 s |
| `touchdown.box` | Touchdown: its performance box arrives | silent until recorded | 0.6 s |
| `fragile.finish.win` | Fragile: its win finish begins | silent until recorded | 3 s |
| `fragile.finish.loss` | Fragile: its loss finish begins | silent until recorded | 3 s |
| `fragile.box` | Fragile: its performance box arrives | silent until recorded | 0.6 s |
| `bringdown.finish.win` | Bring It Down: its win finish begins | silent until recorded | 3 s |
| `bringdown.finish.loss` | Bring It Down: its loss finish begins | silent until recorded | 3 s |
| `bringdown.box` | Bring It Down: its performance box arrives | silent until recorded | 0.6 s |
| `swallow.finish.win` | Swallow the Sun: its win finish begins | silent until recorded | 3.6 s |
| `swallow.finish.loss` | Swallow the Sun: its loss finish begins | silent until recorded | 2.8 s |
| `swallow.box` | Swallow the Sun: its performance box arrives | silent until recorded | 0.6 s |
| `flail.finish.win` | Flail: its win finish begins | silent until recorded | 3.4 s |
| `flail.finish.loss` | Flail: its loss finish begins | silent until recorded | 2.8 s |
| `flail.box` | Flail: its performance box arrives | silent until recorded | 0.6 s |
| `tower.finish.win` | Hanoi: its win finish begins | its own file | 2.3 s |
| `tower.sting.win` | Hanoi: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `tower.finish.loss` | Hanoi: its loss finish begins | its own file | 0.9 s |
| `tower.sting.loss` | Hanoi: its loss finish sound dies away, before the box | the Logic loss sting, take 1 | 1.2 s |
| `tower.box` | Hanoi: its performance box arrives | silent until recorded | 0.6 s |
| `trail.finish.win` | Trail: its win finish begins | its own file | 1.2 s |
| `trail.sting.win` | Trail: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `trail.finish.loss` | Trail: its loss finish begins | its own file | 0.9 s |
| `trail.sting.loss` | Trail: its loss finish sound dies away, before the box | the Logic loss sting, take 2 | 1.1 s |
| `trail.box` | Trail: its performance box arrives | silent until recorded | 0.6 s |
| `trio.finish.win` | Trio: its win finish begins | its own file | 1.2 s |
| `trio.sting.win` | Trio: its win finish sound dies away, before the box | the Pattern win sting, take 3 | 1.3 s |
| `trio.finish.loss` | Trio: its loss finish begins | its own file | 0.8 s |
| `trio.sting.loss` | Trio: its loss finish sound dies away, before the box | the Pattern loss sting, take 1 | 1.0 s |
| `trio.box` | Trio: its performance box arrives | silent until recorded | 0.6 s |
| `tripeaks.finish.win` | Summit: its win finish begins | its own file | 1.4 s |
| `tripeaks.sting.win` | Summit: its win finish sound dies away, before the box | the Cards & Board win sting, take 2 | 1.3 s |
| `tripeaks.finish.loss` | Summit: its loss finish begins | its own file | 1.1 s |
| `tripeaks.sting.loss` | Summit: its loss finish sound dies away, before the box | the Cards & Board loss sting, take 3 | 0.9 s |
| `tripeaks.box` | Summit: its performance box arrives | silent until recorded | 0.6 s |
| `truecolours.finish.win` | True Colours: its win finish begins | its own file | 1.2 s |
| `truecolours.sting.win` | True Colours: its win finish sound dies away, before the box | the Speed win sting, take 2 | 1.1 s |
| `truecolours.finish.loss` | True Colours: its loss finish begins | its own file | 1.1 s |
| `truecolours.sting.loss` | True Colours: its loss finish sound dies away, before the box | the Speed loss sting, take 2 | 0.9 s |
| `truecolours.box` | True Colours: its performance box arrives | silent until recorded | 0.6 s |
| `tubes.finish.win` | Polypotions: its win finish begins | its own file | 1.2 s |
| `tubes.sting.win` | Polypotions: its win finish sound dies away, before the box | the Logic win sting, take 2 | 1.6 s |
| `tubes.finish.loss` | Polypotions: its loss finish begins | its own file | 1.0 s |
| `tubes.sting.loss` | Polypotions: its loss finish sound dies away, before the box | the Logic loss sting, take 3 | 1.1 s |
| `tubes.box` | Polypotions: its performance box arrives | silent until recorded | 0.6 s |
| `unblock.finish.win` | Gridlock: its win finish begins | its own file | 2.3 s |
| `unblock.sting.win` | Gridlock: its win finish sound dies away, before the box | the Pattern win sting, take 1 | 1.2 s |
| `unblock.finish.loss` | Gridlock: its loss finish begins | its own file | 0.9 s |
| `unblock.sting.loss` | Gridlock: its loss finish sound dies away, before the box | the Pattern loss sting, take 2 | 0.9 s |
| `unblock.box` | Gridlock: its performance box arrives | silent until recorded | 0.6 s |
| `untangle.finish.win` | Untangle: its win finish begins | its own file | 2.4 s |
| `untangle.sting.win` | Untangle: its win finish sound dies away, before the box | the Pattern win sting, take 2 | 1.2 s |
| `untangle.finish.loss` | Untangle: its loss finish begins | its own file | 1.0 s |
| `untangle.sting.loss` | Untangle: its loss finish sound dies away, before the box | the Pattern loss sting, take 3 | 0.9 s |
| `untangle.box` | Untangle: its performance box arrives | silent until recorded | 0.6 s |
| `vertigo.finish.win` | Vertigo: its win finish begins | its own file | 2.4 s |
| `vertigo.finish.loss` | Vertigo: its loss finish begins | its own file | 1.1 s |
| `vertigo.sting.loss` | Vertigo: its loss finish sound dies away, before the box | the Action loss sting, take 1 | 1.0 s |
| `vertigo.box` | Vertigo: its performance box arrives | silent until recorded | 0.6 s |
| `wavefront.finish.win` | Wavefront: its win finish begins | its own file | 2.4 s |
| `wavefront.sting.win` | Wavefront: its win finish sound dies away, before the box | the Retro win sting, take 2 | 1.3 s |
| `wavefront.finish.loss` | Wavefront: its loss finish begins | its own file | 1.1 s |
| `wavefront.sting.loss` | Wavefront: its loss finish sound dies away, before the box | the Retro loss sting, take 2 | 1.2 s |
| `wavefront.box` | Wavefront: its performance box arrives | silent until recorded | 0.6 s |
| `whack.finish.win` | Bonk: its win finish begins | its own file | 0.8 s |
| `whack.sting.win` | Bonk: its win finish sound dies away, before the box | the Speed win sting, take 1 | 1.2 s |
| `whack.finish.loss` | Bonk: its loss finish begins | its own file | 1.1 s |
| `whack.sting.loss` | Bonk: its loss finish sound dies away, before the box | the Speed loss sting, take 1 | 1.1 s |
| `whack.box` | Bonk: its performance box arrives | silent until recorded | 0.6 s |
| `wordhunt.finish.win` | Forage: its win finish begins | its own file | 1.3 s |
| `wordhunt.sting.win` | Forage: its win finish sound dies away, before the box | the Word win sting, take 1 | 1.2 s |
| `wordhunt.finish.loss` | Forage: its loss finish begins | its own file | 1.2 s |
| `wordhunt.sting.loss` | Forage: its loss finish sound dies away, before the box | the Word loss sting, take 2 | 1.0 s |
| `wordhunt.box` | Forage: its performance box arrives | silent until recorded | 0.6 s |
| `wordsearch.finish.win` | Lookout: its win finish begins | its own file | 1.3 s |
| `wordsearch.sting.win` | Lookout: its win finish sound dies away, before the box | the Word win sting, take 3 | 1.3 s |
| `wordsearch.finish.loss` | Lookout: its loss finish begins | its own file | 1.2 s |
| `wordsearch.sting.loss` | Lookout: its loss finish sound dies away, before the box | the Word loss sting, take 3 | 1.0 s |
| `wordsearch.box` | Lookout: its performance box arrives | silent until recorded | 0.6 s |
| `wordslide.finish.win` | Slider: its win finish begins | its own file | 1.9 s |
| `wordslide.sting.win` | Slider: its win finish sound dies away, before the box | the Word win sting, take 2 | 1.4 s |
| `wordslide.finish.loss` | Slider: its loss finish begins | its own file | 0.9 s |
| `wordslide.sting.loss` | Slider: its loss finish sound dies away, before the box | the Word loss sting, take 1 | 1.1 s |
| `wordslide.box` | Slider: its performance box arrives | silent until recorded | 0.6 s |
| `wordsmith.finish.win` | Nucleus: its win finish begins | its own file | 1.3 s |
| `wordsmith.sting.win` | Nucleus: its win finish sound dies away, before the box | the Word win sting, take 1 | 1.2 s |
| `wordsmith.finish.loss` | Nucleus: its loss finish begins | its own file | 1.1 s |
| `wordsmith.sting.loss` | Nucleus: its loss finish sound dies away, before the box | the Word loss sting, take 2 | 1.0 s |
| `wordsmith.box` | Nucleus: its performance box arrives | silent until recorded | 0.6 s |
| `wordthief.finish.win` | Word Thief: its win finish begins | its own file | 1.1 s |
| `wordthief.sting.win` | Word Thief: its win finish sound dies away, before the box | the Word win sting, take 3 | 1.3 s |
| `wordthief.finish.loss` | Word Thief: its loss finish begins | its own file | 0.9 s |
| `wordthief.sting.loss` | Word Thief: its loss finish sound dies away, before the box | the Word loss sting, take 3 | 1.0 s |
| `wordthief.box` | Word Thief: its performance box arrives | silent until recorded | 0.6 s |
| `pastlives.finish.win` | Past Lives: its win finish begins | silent until recorded | 3 s |
| `pastlives.finish.loss` | Past Lives: its loss finish begins | silent until recorded | 3 s |
| `pastlives.box` | Past Lives: its performance box arrives | silent until recorded | 0.6 s |
| `sender.finish.win` | Return to Sender: its win finish begins | silent until recorded | 3 s |
| `sender.finish.loss` | Return to Sender: its loss finish begins | silent until recorded | 3 s |
| `sender.box` | Return to Sender: its performance box arrives | silent until recorded | 0.6 s |
