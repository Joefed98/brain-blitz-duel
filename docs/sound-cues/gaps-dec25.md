# Sound gaps: what is missing, what matters, what it costs (25 Dec 2026)

**Since this was written:** Joe agreed waves 1 to 6 on 25 December, with a cap of 2,500 credits. The takes are in `review-gaps/`, and the music choices in `music-shortlist-dec25.md`.

A plan only. When it was written, no sound had been generated, no credits spent and no app code changed. Nothing here has been listened to: files suggested for reuse were picked by name, length and what they were made for.

Read on `claude/gameplay-batch-dec22` with PR 892 (the finish sounds) merged on top in a scratch copy, so everything PR 892 adds counts as done.

## 1. The short answer

- **681 slots are empty** once PR 892 is in. The 1,075 figure counts `url: null` in the manifest's text; about 180 of those are filled from `newGameSounds.data.ts` when the app loads, and PR 892 fills another 216.
- **408 of the 681 need no sound.** Nothing plays them, the shared boxes or PR 892's finish already covers them, or the game is retired.
- **98 are truly silent** moments a player sees today and hears nothing. These matter most.
- **106 already make a sound**, borrowed from the shared library. Joe chose to keep 23 of them as they are, 2 sit under a sound that already plays, and the other 81 could be made special to their game.
- **69 are music slots** for live games. None of those games is silent: each shares or borrows a track.
- **Credits left: 26,827** of 30,000. They reset on 6 January 2027 (23:27 UTC).
- **Every effect worth making costs about 1,500 credits** at three takes, or about 1,900 with room for rewording. Music is what uses the budget: about 2,700 for one track at three takes.

So the effects are affordable in one go. The real choice is how many music tracks to buy.

## 2. Totals by area

| Area | Empty | Silent, needs a sound | Has a stand-in | Needs no sound |
|---|---|---|---|---|
| Games, in play (108 live games) | 521 | 63 | 106 | 352 |
| Game music | 86 | 0 | 69 | 17 |
| Rooms and lobby (the room moments) | 20 | 20 | 0 | 0 |
| Reveal and results | 5 | 5 | 0 | 0 |
| Match found and ranked results | 5 | 5 | 0 | 0 |
| Player card | 6 | 2 | 0 | 4 |
| Announcer lines | 3 | 3 | 0 | 0 |
| Retired games' effects | 35 | 0 | 0 | 35 |
| **Total** | **681** | **98** | **175** | **408** |

The 106 stand-ins include 25 that no wave below touches: the 23 Joe kept, and `clayshoot.shatter` and `bastion.weakTing`, which another sound already covers.

These areas have **no empty slot**: app and navigation, home, searching (it has no slot at all, see section 4), round intro and countdown, shop and rewards, tournaments, the opening. The TV has no slots of its own; it plays the room's and the reveal's.

## 3. The empty slots outside the games

**Rooms (20).** All silent, all played today by `src/components/moments/stage/cues.ts`:

- Every round: `room.round.colour`, `room.round.over`, `room.over.drain`, `room.over.open`
- When the leader changes: `room.lead.lamp`, `room.lead.count`, `room.lead.move`, `room.lead.take`
- Once a room: `room.start.down`, `room.start.lift`, `room.start.floor`, `room.walkon.lamp`, `room.walkon.off`, `room.prepare.tail`, `room.final.off`, `room.captain.drop`, `room.captain.land`, `room.final.face`, `room.seal.plate`, `room.seal.dim`

**Reveal (5).** `shared.tier.charged`, `shared.tier.supercharged`, `shared.tier.overload`, `shared.tier.lightning` (the score tier landing, from 150 up) and `shared.tier.reel` (the number rolling).

**Match found and ranked (5).** `rated.found.echo`, `rated.forge.crack`, `rated.promote`, `rated.promoteSweep`, `rated.demote`.

**Player card (6).** `card.open` and `card.close` are live. `card.mastery`, `card.pin`, `card.star` and `card.crown` are never played.

**Announcer (3).** `voice.cm.standingsPerfect.1`, `.2` and `.3`: the caption shows, no line is spoken.

**Music, live arcade games (9).** `music_swerve`, `music_downhill`, `music_slipstream`, `music_goldrush`, `music_storm`, `music_chargebank`, `music_circuit`, `music_divide`, `music_touchdown`. These borrow another game's track.

**Music, live puzzles (60).** Each category shares three tracks. `music_logic_balltrack`, `music_word_wordhunt`, `music_word_tilegrid`, `music_word_wordsearch`, `music_word_wordsmith`, `music_word_letterwheel`, `music_word_wordslide`, `music_word_strikeout`, `music_word_swapword`, `music_word_wordthief`, `music_number_numline`, `music_number_kakuro`, `music_logic_codebreaker`, `music_pattern_blueprint`, `music_pattern_untangle`, `music_number_checkout`, `music_number_balance`, `music_number_target`, `music_number_numpyramid`, `music_speed_tendrop`, `music_logic_minesweeper`, `music_logic_trail`, `music_speed_numhunt`, `music_speed_whack`, `music_speed_chain`, `music_speed_truecolours`, `music_speed_clayshoot`, `music_speed_snap`, `music_pattern_trio`, `music_speed_sprint`, `music_attention_spotdiff`, `music_attention_maze`, `music_attention_pairmatch`, `music_attention_cups`, `music_attention_landing`, `music_pattern_flow`, `music_pattern_unblock`, `music_pattern_push`, `music_pattern_laser`, `music_pattern_pipes`, `music_pattern_iceslide`, `music_pattern_blockparty`, `music_pattern_gravity`, `music_pattern_rings`, `music_attention_bomb`, `music_logic_sudoku`, `music_logic_flood`, `music_logic_tower`, `music_logic_lightup`, `music_logic_nonogram`, `music_logic_tubes`, `music_logic_safe`, `music_logic_shikaku`, `music_logic_tents`, `music_logic_fences`, `music_logic_fillomino`, `music_logic_bridges`, `music_logic_queens`, `music_attention_commonground`, `music_logic_roundtrip`.

**Music that needs nothing (17).** Retired games, and `tension_loop`, which the app refuses to start. `tension_loop`, `music_dual`, `music_hotfloor`, `music_rooftop`, `music_steady`, `music_word_codeword`, `music_word_wordfall`, `music_number_measure`, `music_number_equation`, `music_speed_stopwatch`, `music_speed_reaction`, `music_attention_symscan`, `music_attention_stroop`, `music_attention_countup`, `music_pattern_tiles`, `music_logic_lightsout`, `music_logic_dig`.

Section 11 lists every game, one row each.

## 4. Moments with no slot at all

### Built, and silent

- **Searching for a match:** no sound and no music. Needs `rated.search`, a soft ring pulse on a loop.
- **Ranked match result:** the rating count, promotion and placement have slots; winning or losing the match does not. Needs `rated.match.won`, `rated.match.lost`, `rated.match.draw`.
- **Pick, ban and wheel screens** (`src/components/duel/formats/`): no sound of their own. Needs `format.pick`, `format.ban`, `format.wheel`.
- **Knockout screens:** needs `knockout.through`, `knockout.out`.
- **Tournaments:** only entering has a sound. Needs `tournament.through`, `tournament.out`, `tournament.champion`.
- **Badge earned:** the toast has an effect and no sound. Needs `badge.earned`.
- **Games with no music slot:** The Reactor, Puck Rush, Vertigo, Outpost and Rummy Rush need one each before they can have their own track. Meteor has none either, but already plays its own older track.

### Built, and best left quiet

- **Page motion** (PR 906): the tap already sounds, and a second sound on every page would tire people.
- **The opening** (PR 954): the charge and the logo already have sounds. On a cold start a phone allows no sound before the first tap.
- **Loading:** silence. It is a wait, not an event.
- **The new results screens:** complete once the five reveal slots are filled.

### Designed, not built

Name these slots when the feature is built. Make nothing until Joe has signed the feature off.

- **TV game show (5):** `tv.climb`, `tv.block.land`, `tv.lead.new`, `tv.wind` (a dark loop for the final, in place of the final round music), `tv.home`. No crowd, by Joe's rule. The Captain's 112 lines would be a separate, large voice cost.
- **Live matches, all three games (6):** `live.serve`, `live.point.won`, `live.point.lost`, `live.matchPoint`, `live.nextGoalWins`, `live.rival.back`. A rival dropping out can reuse `room.dropout`, and the resume count can reuse `countdown_step`.
- **Live Blockzone (5):** `live.rows.sent`, `live.rows.warn`, `live.rows.land`, `live.rows.cancel`, `live.topOut`.
- **Live Puck Rush (1):** `live.puck.conceded`. Scoring reuses `puckrush.goal`.
- **Party games, shared (5):** `party.join`, `party.out`, `party.lastTwo`, `party.winner`, `party.nudge`.
- **Party games, each game:** three or four each, about 28 for the eight. For Off Balance: the plate creaking, the steel ball rolling, the fall and splash.

## 5. Slots that need no sound

- **Old solved flourish, 108 live slots ending `.signature`.** The round-end sound replaces it in 104 games. The other four (Top Bins, Apex, Downhill, Slipstream) are arcade games, where it never plays.
- **Old finish, 95 live slots ending `.finish`.** PR 892's `.finish.win` and `.finish.loss` replaced them.
- **Results box, 108 slots ending `.box`.** PR 892's shared box sounds cover every game.
- **Other end-of-round cues, 34.** They still fire, at the same moment as the finish, and PR 892 holds other sounds back while it plays. Examples: `cups.win`, `storm.struck`, `outpost.fall`, `bomb.blast`.
- **Never played, 11.** `card.mastery`, `card.pin`, `card.star`, `card.crown`, `numline.line`, `burst.gameOver`, `pinball.gameOver`, `cross.traffic`, `curling.clack` (Joe took it out), `sprint.gun`, `sprint.photo`.
- **Retired games, 35 effects and 16 music slots,** plus `tension_loop`.

They could be removed from the manifest in a tidy-up. That is code work, so it is not proposed here.

## 6. What a player hears most

There is no record in the repo, notes or past sessions of which games Joe plays most, so this ranking does not guess. `docs/analytics.md` has a "Most played games this week" query; its answer should reorder waves 2, 4 and 5.

"The 34 games added in December" is read as the 27 new games since 1 December plus seven comebacks (Turntable, Swerve, Swish, Flightpath, Ringer, Home Run, Ball Tracker). They carry a ★ in section 11.

1. **Every round, every game:** the round title's colour, the round ending, the opening onto the result, the number rolling, the score tier.
2. **Every room:** start, walk-ons, the final round, sealed scores, a new leader.
3. **Every tap in a December puzzle:** 11 puzzles have no in-play sound at all: Three Cups, Snap, Trio, Word Thief, Codebreaker, Blueprint, Untangle, True Colours, Crowns, Common Ground and Round Trip.
4. **Every ranked match:** searching, match found, won or lost.
5. **Every run of a December arcade game:** it sounds today, but like the shared library, not like itself.
6. **Rare or small:** leftover touches in older games.

## 7. Gaps filled for free

**18 effects need only a file that is already in the app:**

- Crowns: undo ← `bridges.undo`, reset ← `bridges.reset`, cross ← `nonogram.mark`, clear ← `sudoku.clear`, clash ← `sudoku.clash`
- Round Trip: undo ← `fences.undo`, clear ← `fences.clear`
- Blueprint: lift ← `blockparty.pickup`, drop ← `blockparty.place`
- Codebreaker: lift ← `tilegrid.pick`, place ← `tilegrid.place`, mark ← `countup.mark`
- Snap deal ← `cards_deal`; Trio pick ← `cards_pick`; Word Thief letter ← `wordsmith.letter`
- Tenfall refused ← `trail.refused`
- The number rolling, and the new leader's total ← `shared.celebrate.countTick`

**Music:** Ball Tracker has a track, `music_balltrack.mp3`, that no longer plays: as a Logic game it now gets the shared Logic track. Pointing its Logic slot at the file gives it its own music for nothing.

**Shared across a group:** one track per family of games instead of one per game (section 9). The 60 puzzles are fine on their category tracks and should stay there.

**Variations:** the same file at a slightly different pitch covers repeats, such as each letter in Word Thief or each lamp in the walk-ons. That needs no new recording.

## 8. What things cost

PR 892 spent **3,250.5 credits on 1,149 takes: 2.83 a take, so 8.5 for a sound at three takes.** The price follows length: about 1.67 credits a second.

| Kind | At three takes | Basis |
|---|---|---|
| Short effect | 8.5 | PR 892's average |
| Reward sound | 8.5, but allow 20.5 | PR 892's eight reward sounds needed about 11 takes each |
| Loop of about 5 seconds | 25 | length × price |
| Announcer line | about 108 | about 36 a take, from the last voice batch |
| 60-second music track | about 2,700 | about 900 a take, from the 5 December music notes |

"Allow" in the waves below is three takes plus a quarter for rewording, with reward sounds at 20.5. Music is the least certain figure, so read the balance after the first track. ElevenLabs also has a daily limit, which stopped PR 892's last batches early.

## 9. The waves

Each is a separate yes. Every wave ends with Joe picking takes before anything goes in.

| Wave | Sounds | Free | To make | Three takes | Allow |
|---|---|---|---|---|---|
| 1. Every round, every room | 25 | 2 | 23 | 196 | 295 |
| 2. The 11 silent December puzzles | 50 | 15 | 35 | 298 | 370 |
| 3. Ranked, start to finish | 11 | 0 | 11 | 110 | 160 |
| 4. The five Joulz games | 38 | 0 | 38 | 340 | 425 |
| 5. Five more new or returning games | 37 | 0 | 37 | 348 | 435 |
| 6. Loose ends | 19 | 1 | 18 | 170 | 210 |
| **Waves 1 to 6** | **180** | **18** | **162** | **1,462** | **1,895** |
| 7. Announcer, perfect round | 3 | 0 | 3 | 324 | 405 |
| 8. Formats, tournaments, badges | 9 | 0 | 9 | 77 | 125 |

**Wave 1: every round, every room.** The 20 room moments and the 5 reveal slots. *The player notices:* the round ends with a proper blackout, the result opens with a sound, and a big score lands like a prize. This is the biggest change for the least money.

**Wave 2: the 11 silent December puzzles.** *The player notices:* every tap, right answer and mistake in these games now makes a sound. Today they are quiet until the finish.

**Wave 3: ranked, start to finish.** The 5 ranked slots, opening and closing a player card, and 4 new slots (searching, won, lost, drawn). *The player notices:* searching feels alive, match found hits harder, and promotion is a real moment. The four new slots need a little code first.

**Wave 4: the five Joulz games.** The Storm 9, Charge & Bank 7, Circuit Duel 6, The Divide 9, The Reactor 7. *The player notices:* the games stop sharing the library's zaps and thuds and get one electric family of their own.

**Wave 5: Swerve, Puck Rush, Vertigo, Outpost, Landing Lights.** Outpost 12, Swerve 7, Vertigo 7, Puck Rush 6, Landing Lights 5. *The player notices:* pucks, towers and jumps that sound like what they are.

**Wave 6: loose ends.** Moon Climb 5, Swish 4, Flightpath 2, Labyrinth 2, and one each in Roofbound, Lightbender, Tenfall, Pipeline, Matchmaker and Bomb Defusal. *The player notices:* very little; it is polish. (Three of these, Moon Climb's scrollTally and flowBreak and Swish's hoopGlow, turned out to play only in replays of older rounds, so none was made.)

**Wave 7: announcer.** Three lines for a perfect round. Dear for what it is; it can wait for a bigger voice session.

**Wave 8: formats, tournaments, badges.** The nine new slots from section 4 outside ranked. Code first.

### Music, one track at a time

About 2,700 each at three takes, 1,800 at two. In this order:

- **A. Joulz**, one tense electric track for all five games. Today they borrow Iron Wall's and Blockzone's.
- **B. Flight**, for Swerve, Touchdown and Vertigo. Today: Orbit's.
- **C. Speed race**, for Downhill and Slipstream. Today: a retired game's track.
- **D. Gold Rush.** Today: Blockzone's.
- **E. Puck Rush.** Today: Spacewalk's.
- **F. Outpost.** Today: Rainbow Bridge's.
- **G. Night Shift.** Today: Moon Climb's.

Rummy Rush sits well on the calm card track it shares with Gemstone, so it is left out. The Reactor, Vertigo, Puck Rush and Outpost need a music slot added first.

### Later, once built

| Feature | Sounds | Three takes |
|---|---|---|
| TV game show | 5 | about 60 |
| Live matches | 12 | about 100 |
| Party games | about 33 | about 280 |

### What fits before the reset

- Waves 1 to 6, allowing for rewording: about 1,895. That leaves about 24,900.
- Add music A, B and C: about 8,100. That leaves about 16,800.
- All seven tracks: about 18,900. Waves 1 to 6 and all the music come to about 20,800, leaving about 6,000.

Whether unused credits carry past 6 January was not checked.

**Recommendation:** say yes to waves 1, 2 and 3 first (about 604 credits at three takes, 825 allowed), then music A.

## 10. Prompt direction, for every wave

- **Reward sounds start from the feeling:** bright, golden, a prize arriving. Never a literal description of an object. This covers the score tiers, a new leader, promotion, a match won, a champion, a badge.
- **Specific beats generic.** Name the game's own material: cups on felt, pencil on squared paper, a puck on ice. Each December puzzle gets a small matching set, not single sounds.
- **Home and Lobby music stay close to today's, with more lift.** Heavy pulse belongs only in tense moments: the Joulz games, the final round, the TV's dark final.
- **Reference games are described in words.** Never named, never imitated.
- **No crowd** in the TV show.
- **Lengths follow the pages** in this folder. The room moments run 0.3 to 2.5 seconds, so a late tail would run into the next one.
- **Losing and demotion are soft,** never a buzzer.

## 11. Every live game

"Stand-in" means the shared library plays something today. ★ marks the 34 December games. A slot is written without its game's id: Three Cups "lift" is `cups.lift`.

### Arcade

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Apex | 2 | – | – | signature, box | Yes |
| Blockzone | 3 | – | – | signature, finish, box | Yes |
| Breaker | 6 | – | ballLost, brickHit, paddle | signature, finish, box | Yes |
| Charge & Bank ★ | 11 | – | charge, bank, clutch, light, fizzle, surge, wipe | buzzer, signature, finish, box | No: borrows `music_blockfall` |
| Circuit Duel ★ | 11 | overdrive | turn, refused, fresh, burn, launch | dead, stillLive, signature, finish, box | No: borrows `music_blockfall` |
| Coral Pop | 5 | – | load, pop | signature, finish, box | Yes |
| Crazy Golf | 3 | – | – | signature, finish, box | Yes |
| Cue Ball | 3 | – | – | signature, finish, box | Yes |
| Curl Champ | 5 | – | countTick | clack, signature, finish, box | Yes |
| Downhill ★ | 2 | – | – | signature, box | No: borrows `music_junction` |
| Fission | 5 | – | lifeLost | gameOver, signature, finish, box | Yes |
| Five Hands | 3 | – | – | signature, finish, box | Yes |
| Flightpath ★ | 6 | – | thud, bull | perfect, signature, finish, box | Yes |
| Free Cell | 3 | – | – | signature, finish, box | Yes |
| Gemstone | 4 | – | chestHome | signature, finish, box | Yes |
| Gold Rush ★ | 3 | – | – | signature, finish, box | No: borrows `music_blockfall` |
| Grappler | 6 | – | crash, grapple, rockShake, rockLand | signature, box | Yes |
| High Rise | 4 | – | drop | signature, finish, box | Yes |
| Home Run ★ | 3 | – | – | signature, finish, box | Yes |
| Hover | 3 | – | – | signature, finish, box | Yes |
| Iron Wall | 4 | – | weakTing | signature, finish, box | Yes |
| Mahjong Solitaire | 3 | – | – | signature, finish, box | Yes |
| Meteor | 3 | – | – | signature, finish, box | Yes |
| Moon Climb | 8 | fallWhistle, flowBreak, scuff, scrollTally, lanternSway | – | signature, finish, box | Yes |
| Night Shift ★ | 3 | – | – | signature, finish, box | No: borrows `music_ricochet` |
| Orbit | 5 | – | launch, crash | signature, finish, box | Yes |
| Outpost ★ | 16 | – | build, upgrade, bolt, mortar, pop, chain, freeze, barrage, ready, wave, send, heart | fall, finish, signature, box | No: borrows `music_inkbridge` |
| Pinball | 4 | – | – | gameOver, signature, finish, box | Yes |
| Puck Rush ★ | 10 | glide | shot, rail, save, goal, beat | buzzer, finish, signature, box | No: borrows `music_cross` |
| Rainbow Bridge | 5 | – | pot, bump | signature, finish, box | Yes |
| Rally | 3 | – | – | signature, finish, box | Yes |
| Ringer ★ | 3 | – | – | signature, finish, box | Yes |
| Roofbound | 7 | sweetGold | crash, flipUp, flipDown | signature, finish, box | Yes |
| Rummy Rush ★ | 3 | – | – | signature, finish, box | No: borrows `music_matchup` |
| Slipstream ★ | 2 | – | – | signature, box | No: borrows `music_junction` |
| Spacewalk | 4 | – | – | traffic, signature, finish, box | Yes |
| Summit | 3 | – | – | signature, finish, box | Yes |
| Swerve ★ | 12 | – | fire, break, split, shards, nearMiss, lanceFire, shieldHit | hullBreached, cleanRun, signature, finish, box | No: borrows `music_orbit` |
| Swish ★ | 9 | hoopGlow | basket, missBounce, wobble | allBaskets, perfect, signature, finish, box | Yes |
| Tempo | 3 | – | – | signature, finish, box | Yes (its chart) |
| The Divide ★ | 14 | – | turn, leave, claim, chain, beacon, close, cut, target, patrol | won, lost, signature, finish, box | No: borrows `music_bastion` |
| The Reactor ★ | 12 | – | alarm, step, slip, cleared, missed, trip, restart | meltdown, held, signature, finish, box | No: borrows `music_bastion` |
| The Storm ★ | 14 | – | warn, bolt, lanes, closingRing, sweep, close, hit, cell, rise | struck, outlasted, signature, finish, box | No: borrows `music_bastion` |
| Tilt | 5 | – | cup, gate | signature, finish, box | Yes |
| Top Bins | 3 | – | – | signature, finish, box | Yes |
| Touchdown ★ | 3 | – | – | signature, finish, box | No: borrows `music_orbit` |
| Vertigo ★ | 10 | hum | hop, land, gem, cell, boost, fall | finish, signature, box | No: borrows `music_orbit` |
| Wavefront | 3 | – | – | signature, finish, box | Yes |

### Logic

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Ball Tracker ★ | 4 | – | marbleHome | signature, finish, box | No: shared `music_logic_1` |
| Box Six | 3 | – | – | signature, finish, box | No: shared `music_logic_1` |
| Codebreaker ★ | 10 | place, lift, check, mark, note | – | unlock, locked, signature, finish, box | No: shared `music_logic_1` |
| Colour Flood | 3 | – | – | signature, finish, box | No: shared `music_logic_2` |
| Crowns ★ | 11 | crown, cross, clear, clash, undo, reset | – | win, loss, signature, finish, box | No: shared `music_logic_1` |
| Hanoi | 3 | – | – | signature, finish, box | No: shared `music_logic_3` |
| Island Link | 3 | – | – | signature, finish, box | No: shared `music_logic_3` |
| Lamplighter | 3 | – | – | signature, finish, box | No: shared `music_logic_1` |
| Loopline | 3 | – | – | signature, finish, box | No: shared `music_logic_2` |
| Minefield | 3 | – | – | signature, finish, box | Yes |
| Mosaic | 3 | – | – | signature, finish, box | No: shared `music_logic_1` |
| Polypotions | 3 | – | – | signature, finish, box | No: shared `music_logic_3` |
| Regions | 3 | – | – | signature, finish, box | No: shared `music_logic_1` |
| Round Trip ★ | 9 | join, close, undo, clear | – | win, loss, signature, finish, box | No: shared `music_logic_1` |
| Safe Cracker | 3 | – | – | signature, finish, box | No: shared `music_logic_2` |
| Shikaku | 3 | – | – | signature, finish, box | No: shared `music_logic_1` |
| Tents and Trees | 3 | – | – | signature, finish, box | No: shared `music_logic_1` |
| Trail | 3 | – | – | signature, finish, box | No: shared `music_logic_3` |

### Pattern

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Blueprint ★ | 9 | drop, lift, check, miss, lamp, match | – | signature, finish, box | No: shared `music_pattern_1` |
| Chroma Lines | 3 | – | – | signature, finish, box | No: shared `music_logic_2` |
| Gridlock | 3 | – | – | signature, finish, box | No: shared `music_pattern_2` |
| Heave | 3 | – | – | signature, finish, box | No: shared `music_logic_3` |
| Lightbender | 4 | gem | – | signature, finish, box | No: shared `music_pattern_3` |
| Pipeline | 4 | valve | – | signature, finish, box | No: shared `music_logic_2` |
| Skid | 3 | – | – | signature, finish, box | No: shared `music_pattern_2` |
| Tessellate | 3 | – | – | signature, finish, box | No: shared `music_pattern_1` |
| Topsy-Turvy | 3 | – | – | signature, finish, box | No: shared `music_pattern_3` |
| Trio ★ | 8 | pick, found, wrong, goal | – | finish, fail, signature, box | No: shared `music_pattern_1` |
| Turntable ★ | 3 | – | – | signature, finish, box | No: shared `music_pattern_1` |
| Untangle ★ | 8 | lift, drop, clear, pinned | – | untangled, signature, finish, box | No: shared `music_pattern_1` |

### Word

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Forage | 2 | – | – | signature, box | No: shared `music_word_2` |
| Interlock | 2 | – | – | signature, box | No: shared `music_word_3` |
| Lookout | 2 | – | – | signature, box | No: shared `music_word_2` |
| Nucleus | 2 | – | – | signature, box | No: shared `music_word_1` |
| Roundabout | 2 | – | – | signature, box | No: shared `music_word_1` |
| Slider | 2 | – | – | signature, box | No: shared `music_word_3` |
| Strikeout | 2 | – | – | signature, box | No: shared `music_word_1` |
| Swapword | 2 | – | – | signature, box | No: shared `music_word_3` |
| Word Thief ★ | 8 | letter, bank, grow, refused, goal | – | finish, signature, box | No: shared `music_word_2` |

### Speed

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Ascend | 3 | – | – | signature, finish, box | No: shared `music_speed_2` |
| Bonk | 3 | – | – | signature, finish, box | No: shared `music_speed_3` |
| Don’t Break the Chain | 3 | – | – | signature, finish, box | No: shared `music_speed_2` |
| Hundred Metres ★ | 4 | – | – | signature, gun, photo, box | No: shared `music_speed_2` |
| Pull! | 5 | – | shatter | goldSparkle, signature, finish, box | No: shared `music_speed_3` |
| Snap ★ | 9 | hit, wrong, miss, rule, deal | – | finish, fail, signature, box | No: shared `music_speed_2` |
| Tenfall | 4 | refused | – | signature, finish, box | No: shared `music_number_3` |
| True Colours ★ | 9 | right, streak, wrong, timeout | – | win, loss, signature, finish, box | No: shared `music_speed_1` |

### Attention

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Bomb Defusal | 6 | – | clueDone | caseSafe, blast, signature, finish, box | No: shared `music_logic_3` |
| Common Ground ★ | 7 | pair, wrong | – | win, loss, signature, finish, box | No: shared `music_attention_1` |
| Double Take | 3 | – | – | signature, finish, box | No: shared `music_attention_1` |
| Labyrinth | 5 | – | gateShut, gatePass | signature, finish, box | No: shared `music_attention_3` |
| Landing Lights ★ | 8 | – | land, priority, warn, divert, contact | signature, finish, box | No: shared `music_attention_1` |
| Matchmaker | 4 | – | turnOver | signature, finish, box | No: shared `music_attention_2` |
| Three Cups ★ | 10 | lift, swap, pick, right, wrong | – | win, loss, signature, finish, box | No: shared `music_attention_1` |

### Number

| Game | Empty | Silent today | Stand-in today | Needs no sound | Own music |
|---|---|---|---|---|---|
| Ballpark | 4 | – | – | line, signature, finish, box | No: shared `music_number_3` |
| Checkout | 3 | – | – | signature, finish, box | No: shared `music_number_2` |
| Counterweight | 3 | – | – | signature, finish, box | No: shared `music_number_2` |
| Exact | 3 | – | – | signature, finish, box | No: shared `music_number_1` |
| Integer Pyramid | 3 | – | – | signature, finish, box | No: shared `music_number_2` |
| Kakuro | 3 | – | – | signature, finish, box | No: shared `music_number_2` |

### Retired games (nothing needed)

- Operator: advance, signature, finish
- Mixed Signals: gatePulse, lane, right, wrong
- Gradient: slide
- Blackout: toggle
- Junction: horn, siren, newRoad, busCleared, crash, complete
- Scrumper: cut, springBounce, hook, basket, miss
- Slice: cut, bomb, bombBell, comboUp
- Cryptogrid: signature
- Tally: signature, finish
- Brimful: signature, finish
- Thirteen: signature, finish
- Flash: signature, finish
- Eagle Eye: signature, finish

## 12. How this was checked

The manifest was loaded with PR 892 and the batch merged, and every slot without a file was listed. Each was then searched for in the code to see whether anything plays it and whether it falls back to a library sound. Slots chosen at run time were traced by hand. The counts come from that list and add up to 681. Credits were read with the account usage tool on 25 December 2026.
