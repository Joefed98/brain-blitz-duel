# Shared sound cues

Cues for moments every game shares. Convention: [README.md](README.md). No audio is attached yet.

| Cue | Trigger | Length |
|---|---|---|
| `shared.signature.solve` | The signature beat starts: 1.0 s after a puzzle's solve moment (verdict solved); after a non-arcade game with no finish state ends its run on 120 or more; 1.0 s after an arcade finish game reaches its finish; 1.0 s after an open arcade game ends a run of 120 or more on the phone's sim. | 0.6 s |
| `shared.signature.fast` | As `shared.signature.solve`, for a solve or finish with at least half the time left (the full speed part); the beat is a little bigger. Replaces the solve cue (one or the other, never both). | 0.6 s |
| `shared.perfect` | The reveal shows a stored score of 150: a short gold burst on the score (puzzle and arcade reveals). | 0.5 s |
| `shared.wordDrop` | A Word game's round end (stage 2, 15 Nov 2026): each found word drops into the reveal's list, one every 90 ms (up to 12); the shared tick until Joe's recording. | 0.06 s |
| `shared.wordLongest` | A Word game's round end: the longest word lands on its gold chip; the shared tick until Joe's recording. | 0.3 s |
| `shared.roundResults` | The room's Round results screen appears (`RoundResult`, `RoundResultsTable`, once on mount): every player but the round's top scorer, who hears `round_won` instead (never both). In a two-player room the loser's "round lost" or the tie's "tie" voice line follows it. Sound batch 4 (`room.roundResults.mp3`). | 0.9 s |
| `shared.help.open` | An in-game "?" help sheet opens. | instant |
| `shared.help.close` | An in-game "?" help sheet closes (close button, tap outside or Escape). | instant |

Where they fire: `src/lib/fx/signature.ts` (beat and perfect burst), `src/lib/fx/useSignature.ts` (the rooms and practice verdict point), `src/lib/fx/arcade.ts` (the arcade run-end point), `src/components/duel/PuzzleInstructions.tsx` (help sheet).

## Celebrations (Prompt S, 24 Oct 2026)

The celebrations' recorded set (Joe's ElevenLabs `sfx_*.mp3` files, in `public/sounds/`) replaces #134's three
synthesised placeholders. Each plays through `celebrationSound()` (`src/lib/fx/celebrations.ts`, slot table
`CELEBRATION_SOUND_SLOTS`) and `playCueSlot`, on the effects channel, only while `FX_CELEBRATIONS` is on; a file not
yet decoded is skipped, never waited for. Processing: leading silence off (each begins within 5 ms), cut to the
target length with a 15 ms fade, mono 44.1 kHz 112 kbps, levelled to sfx_joulz_zap's -17 LUFS momentary peak (about
2 dB under the library's median, -15.4), peaks under -0.5 dBFS.

| Cue | Trigger | Length |
|---|---|---|
| `shared.celebrate.zap` | Create a room (the Play tab's button) and GO (`goStrike`, with the thunder). `sfx_joulz_zap.mp3`. | 0.38 s |
| `shared.celebrate.chime` | A spark burst: practice's New best!, the podium's "You win!" on the winner's phone, the lobby meter filling up. `sfx_spark_chime.mp3`. | 0.6 s |
| `shared.celebrate.crackle1` | A lobby join (the charge meter rising): the three crackles rotate 1, 2, 3, so the same one never plays twice in a row. `sfx_meter_crackle_1.mp3`. | 0.45 s |
| `shared.celebrate.crackle2` | As crackle1, the second in turn. `sfx_meter_crackle_2.mp3`. | 0.38 s |
| `shared.celebrate.crackle3` | As crackle1, the third in turn. `sfx_meter_crackle_3.mp3`. | 0.45 s |
| `shared.celebrate.victory` | The podium hero takes his pose beside the winner's step, on every phone. `sfx_victory_sting.mp3`. | 1.76 s |
| `shared.celebrate.heroRun` | The hero's run after a round of 150+ (rooms, practice, daily), as it starts; none under reduced motion (no run). `sfx_hero_whoosh.mp3`. | 1.5 s |
| `shared.celebrate.overtake` | A player moved up a place: once as the standings, podium or two-player final rows finish sliding. `sfx_overtake_zap.mp3`. | 0.28 s |
| `shared.celebrate.countTick` | The results count-up's number changes: at most 12 ticks a second across every counting row. `sfx_count_tick.mp3`. | 0.06 s |
| `shared.celebrate.countDing` | A count-up lands on its final score (or a tap skips to it); rows landing together share one ding. `sfx_count_ding.mp3`. | 0.49 s |
| `shared.celebrate.thunder` | GO's lightning strike (`RoundIntro`); with reduced motion the sound still plays. `sfx_thunder_crack.mp3`. | 0.75 s |
| `shared.celebrate.prepareThunder` | Each Prepare to Duel strike as it lands, at half GO's level; never while the "Prepare to Duel" voice line plays: a strike sounds only if its crack ends 400 ms before the line starts or it lands 400 ms after the line ends (the decoded file's real length, `voiceDurationMs`; the manifest's 2,837 ms until it decodes). Strikes in between are drawn silently (`strikeSounds` in `prepareLightning.ts`). Shares `sfx_thunder_crack.mp3`. | 0.75 s |
| `shared.celebrate.streak` | The daily results' 3- and 7-day streak banners. `sfx_streak_flourish.mp3`. | 1.2 s |
| `shared.celebrate.streakBig` | The 30-day streak banner. `sfx_streak_flourish_big.mp3`. | 2.0 s |
| `shared.celebrate.logoCharge` | The app header's logo charges in, only if sound is already unlocked (an iPhone blocks sound before the first tap: the app's first charge-in is silent); none under reduced motion. `sfx_logo_charge.mp3`. | 0.69 s |
| `shared.celebrate.heroDance` | The hero's dance on a reveal of 190–199 (rooms, practice, daily), as it comes on; with reduced motion it plays with the still hero. Shares `sfx_streak_flourish.mp3`. | 1.2 s |
| `shared.celebrate.heroGrand` | The hero's lap of the screen on a reveal of 200, with `heroRun`'s whoosh as it starts (no whoosh under reduced motion, where the hero stands still). Its own file, `shared.celebrate.heroGrand.mp3` (Joe's pick N013, 5 Dec 2026). | 2.3 s |
| `shared.celebrate.firework` | Unused since 1 Dec 2026 (the 200 lap's fireworks dropped, Joe: no sparkles); was each firework as it burst. Shares `sfx_meter_crackle_1.mp3`, at 0.6. | 0.45 s |

## Reveal tiers (stage 4 PR 4.3, 1 Dec 2026)

A sting as each win tier arrives on the reveal's arc (`src/lib/results/timings.ts`, played by `useRevealSequence` and,
for the top tier only, the puzzle reveal's opening beat). Joe's sounds since 27 Dec 2026.

| Cue | Trigger | Length |
|---|---|---|
| `shared.tier.charged` | The arc passes 150: Charged lands (arcade reveals; on a puzzle reveal only when it is the top tier, as the word lands). | 0.6 s |
| `shared.tier.supercharged` | The arc passes 175: Supercharged lands, a step up from Charged. | 0.7 s |
| `shared.tier.overload` | The arc passes 190: Overload lands, under the held gold edge. | 0.9 s |
| `shared.tier.lightning` | The arc reaches 200: Lightning lands with the Surge, the sonic logo's family. | 1.2 s |
| `shared.tier.reel` | The tier word's reel: a soft tick as each word rolls in while the arc counts up ("Warming up", "Nearly there", then the tiers). | 0.12 s |

## Rating tier moments (Stage 7 PR 3, 4 Dec 2026)

The rated result's tier moments (`src/components/rated/TierMoment.tsx`, `RatedMatchScreens.tsx`), from W3a's tier
before and after the match, and the search and result around them. Joe's picks (26 Dec 2026), but for a division up,
which plays the moment card's file.

| Cue | Trigger | Length | Until recorded |
|---|---|---|---|
| `rated.promote` | On the burst itself, only when the tier's own sound wasn't heard. | about 1.2 s | its own file |
| `rated.promote.charge` | Promoted to Charge. Each tier's sound starts early, so its hit is on the forge's burst (1.33 s in, 2.05 s for Top 500; `components/moments/stage/promotion.ts`). The first of six, each a step grander. | 0.8 s | `rated.promote` |
| `rated.promote.volt` | Promoted to Volt, at the same moment. | 1.3 s | `rated.promote` |
| `rated.promote.surge` | Promoted to Surge. | 1.4 s | `rated.promote` |
| `rated.promote.storm` | Promoted to Storm: electric, stormy. | 1.8 s | `rated.promote` |
| `rated.promote.lightning` | Promoted to Lightning: one great electric strike. | 2.4 s | `rated.promote` |
| `rated.promote.top500` | Promoted to Top 500: the biggest moment in the app. | 2.9 s | `rated.promote` |
| `rated.search` | Searching for a ranked 1v1: one ring of the radar, quietly on repeat until a match is made or Cancel. | 2.4 s, looped | its own file |
| `rated.match.won` | The ranked result opens on a win (not over a new tier, which has its own). | 1.2 s | its own file |
| `rated.match.lost` | The ranked result opens on a loss (not with a tier down, which has its own soft sound). | 0.8 s | its own file |
| `rated.match.draw` | The ranked result opens on a draw. | 0.9 s | its own file |
| `rated.promoteSweep` | The light opens round the new emblem, 1.45 s in (0.55 s for a tier already held this season). | about 0.9 s | its own file |
| `rated.forge.crack` | The old emblem cracks, seven times from 0.42 s, 0.11 s apart (not for a tier already held this season). | 0.16 s | its own file |
| `rated.found.echo` | A rated 1v1 is found: the search's last ring comes back, 0.26 s in (not in a rematch). | 0.4 s | its own file |
| `rated.divisionUp` | A division up within a tier: the quiet "Up from …" line on the result. | about 0.5 s | `shared.momentcard.mp3` |
| `rated.demote` | The kind demotion line on the result. Soft, low and short; never a fail sound. | about 0.7 s | its own file |

## Race lanes (stage 4 PR 4.8, 3 Dec 2026)

The reveal's race lanes (`src/components/results/RaceLanes.tsx`, rooms of 3 or more): the dots run in together and
settle, mine last. Silent until Joe's recording (`url: null`).

| Cue | Trigger | Length |
|---|---|---|
| `shared.lanes.land` | My dot lands on the race lanes, last of everyone's (1.15 s after the lanes open); a soft, short tick, never on reduced motion. | 0.4 s |

## The Daily grid (stage 8 PR 11, 4 Dec 2026)

The Daily's results grid (`src/components/async/DailyGrid.tsx`): each tile's bar charges to its score in turn. Silent
until Joe's recording (`url: null`).

| Cue | Trigger | Length |
|---|---|---|
| `show.daily.star` | A star tile's bar (175 and over) finishes charging, once per star tile, in turn (620 ms + 80 ms a tile + 600 ms after the results open); never on reduced motion. | 0.5 s |

## The player card (stage 6 PR 8, 5 Dec 2026)

The full card opening from a row, a chip or a podium card (`OpenedCard` in `src/design/identity/card/PlayerPlate.tsx`),
and the card's moments that stage 6 PRs 5 and 6 bring. Joe's sounds since 27 Dec 2026.

| Cue | Trigger | Length |
|---|---|---|
| `card.open` | A player's full card opens (a sheet, a friend's profile): a soft card-on-felt slide with a faint metal tick. | 0.45 s |
| `card.close` | The card's sheet closes. | 0.3 s |
| `card.mastery` | A new mastery title writes in on the card (PR 5): a low two-note bell. | 0.9 s |
| `card.pin` | A pin drops into the showcase (PR 6): an enamel pin click. | 0.25 s |
| `card.star` | A star lights on the card's constellation (PR 5): one soft chime. | 0.5 s |
| `card.crown` | The Expert crown is set (PR 5): a brass chord. | 0.8 s |
