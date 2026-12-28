# Sound gaps: takes to pick from

Waves 1 to 6 of `../gaps-dec25.md`, agreed by Joe on 25 Dec 2026: three takes a sound, at most 2,500 credits for all six, one
wave at a time with a stop for his picks after each. Nothing is wired and no slot has changed. Music is left out
(`../music-shortlist-dec25.md`).

- **Page:** `index.html` here, and a private copy at https://claude.ai/artifact/EWDhniSYCZzbMaa8Gfy6nb.
- **ElevenLabs flow:** `EyvUv9WIPySsYWnTNxN9`. Originals are not kept in the repo; `scripts/sound-gaps-dec25/generations.json` has each take's id.
- **How they are made:** prompts in `scripts/sound-gaps-dec25/waves.py`, levelled by `process.py` (the house pipeline), page by `page.py`.
- `sound-manifest-check` refuses audio outside `public/`, so it fails on this branch while the takes are here, as on PR 892.

- **Picks:** `picks.md` has what Joe chose, with the notes word for word.

## Credits

By listed prices. The account meter agrees: it moved from 3,173 to 4,184 over the same work.

| Made | Takes | Credits |
|---|---|---|
| Wave 1 | 78 | 106.5 |
| Wave 1 again: seven sounds from Joe's notes | 21 | 30 |
| Wave 2 | 108 | 112.5 |
| Trio's card pick, made new | 3 | 3 |
| Wave 3 | 39 | 82 |
| Wave 4 | 135 | 151.5 |
| Promotion, tier by tier | 24 | 86.5 |
| Promotion again: four tiers from Joe's notes | 24 | 102 |
| Wave 4 again: eight sounds from Joe's notes | 27 | 32 |
| Wave 5 | 135 | 169 |
| Promotion a third time: three tiers, all electricity | 9 | 54.5 |
| Wave 5 again: seven sounds from Joe's notes | 21 | 28 |
| Wave 6 | 45 | 42.5 |
| Wave 6 again: Moon Climb's fall | 6 | 9 |
| **So far, of the 2,500 allowed** | **675** | **1,009** |

ElevenLabs' own estimate before a run reads three times too high.

## Wave 1: every round, every room

Picked on 25 December: 18 of the 25 settled, seven sent back.

- **Again, from the notes:** the four score tiers now charge, rev and climb in power, ending in a golden lightning strike. The lamp on the
  old leader is bolder and warmer. The tier word gets a charged click. The leader's total gets a whole climbing run, because
  that slot plays once and lasts half a second, so a single tick could never suit it.
- The four tiers keep the first pick on the page as "Old", to compare.

## Wave 2: the 11 silent December puzzles

35 sounds with three takes each, and 15 slots that could reuse a sound the app has. They are measured, not listened to.

- **Reworded:** Trio's match chime came back out of key three times, so three new takes replaced it.
- **Marked on the page:** 17 takes in the two sets measure quiet, low or cut off. Every sound has at least one take without a mark.

Picked on 25 December: 49 of the 50 settled. Trio's card pick was "not a nice sound", so it is made new.

## Wave 3: ranked, start to finish

11 sounds with three takes each. They are measured, not listened to, and none is marked.

- **Four have no slot in the app yet:** `rated.search`, `rated.match.won`, `rated.match.lost` and `rated.match.draw`. They need a little code when they are wired.
- **The searching sound** is one ring, 2.4 s long, made to loop. That is the length of the rings on the search screen, so the two stay in step if they start together.
- **Reworded:** the search loop (its rings came unevenly) and dropping a tier (all bass and out of key).

Picked on 25 December: all 11, and Trio's card pick. Joe also asked whether each tier should have its own promotion sound (`picks.md`).
He then said yes to six, within the same cap: see "Promotion, tier by tier".

## Promotion, tier by tier

Six sounds with three takes each (`wave3b`), one for each tier a player climbs into: Charge, Volt, Surge, Storm, Lightning, Top 500. Joe
asked for each to be a step grander than the one below, with the top tier the biggest moment in the app. They are measured, not listened to.

- **The climb:** lengths rise at every step, from about 0.7 s (Charge) to about 3 s (Top 500). Total sound energy rises too, but it depends on the
  takes: Surge take 3 measures smaller than every Volt take, and only Lightning take 1 measures bigger than every Storm take.
- **A set that climbs at every step, by measurement:** Charge 3, Volt 3, Surge 1, Storm 1, Lightning 1, Top 500 1.
- **Reworded:** Lightning, twice. The first two wordings came out no bigger than Storm, or out of key.
- **Marked on the page:** Charge take 2 measures out of key.
- **Wiring:** the app has one slot, `rated.promote`. Six need new slots and a little code. The new emblem lands 1.33 s into a 3.6 s moment, so the
  longest ones ring on past its end. If all six are picked they replace Joe's wave 3 pick for `rated.promote`.

Picked on 25 December: Charge and Surge settled, the other four sent back for more electricity.

- **Again (`wave3c`):** Volt, Storm, Lightning and Top 500. The first wordings of the last three were all crackle and no music, so they were
  reworded; Lightning took two goes to come out bigger than Storm.
- **The climb, by measured energy:** Charge 2, any Volt, Surge 1, any Storm, Lightning 1 or 2, Top 500 1 or 3 rises at every step. Lightning take 3
  measures smaller than Storm, and Top 500 take 2 about level with Lightning take 2.
- **In that set, Top 500 is 1.5 LU louder than the house level,** so it lands above Lightning (`LOUDER` in `process.py`).

Picked on 25 December: Volt settled. Lightning take 2 is the fallback, but without the fanfare; Storm and Top 500 sent back as "all choir sounds".

- **Again (`wave3d`):** Storm, Lightning and Top 500 as pure sound design, with no notes, horns, choir or orchestra. The fallback is on the page as "Old".
- **Take 4 of each** is a first take from `wave3c` that was held back then for having no music in it. It is what the notes now ask for, and cost nothing more.
- **The climb:** lengths and measured energy rise from Storm to Lightning to Top 500, except that Lightning take 1 measures smaller than Storm.
  Lightning is set 1.5 LU over the house level and Top 500 2.5 (`LOUDER` in `process.py`), since the storm is dense and the lightning is sharp.

Picked on 26 December: all three. Storm 1, Lightning 3, Top 500 4.

## Wave 4: the five Joulz games

38 sounds with three takes each: The Storm 9, Charge & Bank 7, Circuit Duel 6, The Divide 9, The Reactor 7. They are measured, not listened to.

- **Overdrive** in Circuit Duel is a two-second loop. The page plays it round and round.
- **Reworded:** six sounds whose first three takes all measured badly (the Storm's warning and hit, Charge & Bank's two banks, Circuit
  Duel's refused tile, The Divide's leaving your land). The Storm's warning took two goes.
- **Longer than the slot says:** the Storm's warning runs up to 500 ms, not 300. The warnings themselves last about 0.7 s or more.
  A few others run 20 to 100 ms over. The slot lengths are set when they are wired.
- **Marked on the page:** 22 of the 114 takes measure quiet, off key or cut off. Every sound has at least one take without a mark.
- **"Cut off"** no longer counts a sound that stops crisply with silence after it. Wave 4 is measured this way; earlier waves are as they were.

Picked on 25 December: 30 of the 38 settled, eight sent back, nearly all for more electricity (`picks.md`).

- **Again (`wave4b`):** the Storm's bolt and lanes, Charge & Bank's bank and warning light, Circuit Duel's fresh tile, and The Divide's claim, cut
  and target. The bolt was reworded once more because its first takes were all bass.
- **Crackle:** a sound made of electric crackle has no clear note, so "off key" says nothing about it. From here the csv calls it `crackle`, and the
  page does not mark it. `process.py` measures this as the share of the sound that stands clear of the noise around it.

## Wave 5: five more games

37 sounds with three takes each: Outpost 12, Swerve 7, Vertigo 7, Puck Rush 6, Landing Lights 5. They are measured, not listened to.

- **Two loops,** two seconds each: Puck Rush's glide and Vertigo's Dart flying. The page plays them round and round.
- **Reworded:** eight sounds whose first takes all or nearly all measured badly (Puck Rush's glide, goal and beating the read; Vertigo's cell, fall and hop; Outpost's
  mortar; Landing Lights' planes touching).
- **Marked on the page:** 16 of the 111 takes measure low, off key, cut off, quiet or very short. Every sound has at least one take without a mark.
- **Longer than the slot says:** Vertigo's hop, Charge & Bank's warning light and Circuit Duel's fresh tile were allowed up to 450 ms.

Picked on 25 December: 30 of the 37 settled, seven sent back (`picks.md`). Wave 4's eight remakes are all settled.

- **Again (`wave5b`):** Puck Rush's shot and goal, Vertigo's roll, hop and landing, Outpost's upgrade and heart lost.
- **Vertigo's hero is a steel ball** on a stone road since 23 December, and wave 5 was written for the old Dart. Its gem, power cell, boost and
  fall were written for the Dart too, but Joe picked them, so they stand.

## Wave 6: loose ends

15 sounds with three takes each, and one slot that could reuse a sound the app has. They are measured, not listened to. The prompts follow
each game's look on `claude/gameplay-batch-dec22`: Flightpath is archery, Swish a paper ball and an office bin, Labyrinth a hedge garden with iron gates.

- **Three of the planned 18 are left out:** `ricochet.scrollTally`, `ricochet.flowBreak` and `bintoss.hoopGlow`. Rounds dealt today have no
  scrolls, flow streaks or hoops, so those cues can only play in replays of older rounds.
- **One loop,** two seconds: Moon Climb's sliding.
- **Lightbender's gem** already plays an older sound directly (`pz_laser_gem` in `laser.tsx`). Filling the slot would play both, so the wiring has to choose one.
- **Marked on the page:** two takes, one quiet and one out of key.
- **Longer than the slot says:** Swish's three, Flightpath's arrow and Labyrinth's gates run up to 350 ms. The slot lengths are set when they are wired.

Picked on 26 December: all but one of wave 6, and all seven of wave 5's remakes.

- **Again (`wave6b`):** Moon Climb's fall, as a light breath of wind. It is set 4 LU under the house level, because it plays under the hit.
  Reworded once: the first takes were nearly all low rumble.
- **Before wiring:** draft PRs 989, 990 and 991 change the rules of The Storm, The Reactor, Swerve, Three Cups, Codebreaker, Blueprint, Pipeline and Roofbound for the next batch.
  Check that each cue still marks the same moment there.

Picked on 26 December: the fall, take 2. Waves 1 to 6 are finished. Nothing is wired.
