# Room moments: build notes

Joe approved the recommended set on 24 December 2026, with Captain Joulz calling the final round in every match, and passed round 2 whole on 25 December 2026: lit cards, one shared stage, and the lit number for the round title. These notes describe the round 2 set. No app code has changed on this branch.

The round 2 clips (`c-…`) are the reference for how each moment looks and moves; [`combined.html`](combined.html) shows them all beside the first set. The scene code is the reference for every number. Each moment's choreography is in the first set's scene (its `tick`, and its `short`), and [`source/r2.tsx`](source/r2.tsx) runs that same `tick` and changes only the light and a few places. Read both. It is mockup code, so copy the numbers, not the files. Line numbers for app code are as on this branch and will move.

All times are in milliseconds from the moment's own start unless a line says otherwise.

## If you started from the first set

**No time, sound cue, server length or phase has changed.** Only the drawing has:

| Moment | What is different in round 2 |
| --- | --- |
| All | One stage behind every moment ([the stage](#the-stage)), and every player's card lit ([lit cards](#lit-cards)). No card is ever drawn dark; cards leave by fading out |
| Room starting | The lobby goes dark onto the stage, not onto black |
| Prepare to Duel | Round marks at the top, all unlit. The room code moves from the top to the foot |
| Round title | The number, lit in the category's colour. **The game's tile (`c-title2`) was not chosen: don't build it** |
| Final round | The two cards are 15% larger |
| Game to result | "Round over" on the stage at low light, not on black |
| Lead change | A margin line under the headline, round marks, both scores at full brightness |
| Hidden scores | Cards and plates fade out as the hall narrows |
| Match found, rank change | The stage and lit cards only. Division up and demotion are unchanged |

Three things in these notes are **not** in the clips, or correct what was written before:

1. **The end of the round title.** Its clip leaves faint wall panels on the last frame, and the signed intro opens on black. Fade the stage out over 2350–2950. Tried in the mockup at 390x844: the last frame then matches the first set's exactly. See [the stage](#the-stage).
2. **Placings rooms show placing points, not places.** Placings has been the default for new rooms since 24 December 2026, so this is the usual case. The first version of these notes said "the gap in places", which was wrong. See [5.4](#54-the-final-round) and [5.6](#56-a-lead-change).
3. **A margin of nothing.** The lead can change on a tie-break, or be shared. [5.6](#56-a-lead-change) says what the margin line does then.

## Contents

1. [Settled after the films](#1-settled-after-the-films)
2. [Every length on one page](#2-every-length-on-one-page)
3. [What changes on the server](#3-what-changes-on-the-server)
4. [Shared parts and shared rules](#4-shared-parts-and-shared-rules)
5. The nine moments: [room starting](#51-room-starting), [Prepare to Duel](#52-prepare-to-duel), [round title](#53-round-title), [final round](#54-the-final-round), [game to result](#55-from-the-game-to-its-result), [lead change](#56-a-lead-change), [hidden scores](#57-the-last-scores-hidden), [match found](#58-rated-match-found), [rank change](#59-rated-rank-change)
6. [The 16-player stall in Prepare to Duel](#6-the-16-player-stall-in-prepare-to-duel)
7. [When the Captain's pictures are not loaded](#7-when-the-captains-pictures-are-not-loaded)
8. [Build order, checks and proof](#8-build-order-checks-and-proof)

## 1. Settled after the films

Writing these notes against the app's code turned up seven things the films don't settle. Joe answered on 25 December 2026: yes to 4 and 5, and the defaults for the other five. Build all seven as written here. The first three change something Joe was told or shown.

| # | What | Build it this way |
| --- | --- | --- |
| 1 | **Every game now has its own finish and performance box** (`useRoundEndSequence`), which runs on into the reveal on the phone that played last. The films go straight from the board to the reveal and don't show it. | Blackout plays when that phone's box leaves, just before its reveal. A phone that has nothing running plays it as the round closes. So "Round over" can fall a few seconds apart between phones. See [5.5](#55-from-the-game-to-its-result). |
| 2 | **Match found does not fit in time the room already has.** The mockup page said it did. The room's clock starts when the match is made, and the second phone hears up to about a second later, so 1.5 s would come out of Prepare to Duel. | Start Prepare to Duel 2.5 s after the match is made (1 s for the second phone to hear, 1.5 s for the moment). A rated match gets 2.5 s longer. See [5.8](#58-rated-match-found). |
| 3 | **The "Prepare to Duel" voice line can't move to the line-up in big rooms.** The recording's last word is about 2.5 to 3.2 s in, so starting it at 3.3 or 3.5 s runs into "Round one", which cuts it off. | Keep it at 2.0 s for every room size, as today. In rooms of 8 and 16 the line-up then lands in the gap between "Prepare" and "to", or right at its end. |
| 4 | **The final round in a best of 3, 5 or 7.** It is won on games, not points, so a points gap would be wrong. The films only show a points room. | "One game each" (or "Two games each", "Three games each") with "This decides it" below. If a drawn game leaves it uneven: "Kit leads by a game". Joe approved "One game each", "This decides it" and "Level"; he has not been asked about "leads by a game" by itself. |
| 5 | **Three or more players sharing the lead.** Only one leader or two joint leaders were designed. | No lead-change moment. Standings opens as now. |
| 6 | **Prepare to Duel's short form with 3 to 16 players.** Only the 2-player form was filmed. | Everyone already standing in the line-up, lights up together, out. Times in [5.2](#52-prepare-to-duel). |
| 7 | **Exactly 200 points behind before the final.** The mockup code counts under 200 as "can still win". A player 200 behind can still draw level, and a tie goes to the tie-break. | Count 200 or less. |

## 2. Every length on one page

| Moment | Today | First form | Short form | When the short form plays | Server change |
| --- | --- | --- | --- | --- | --- |
| Room starting | none | 1,600 | 600 | Second game in the same room onwards | Yes |
| Prepare to Duel | 6,000 | 6,000 | 2,500 | Play again, or the next game of a friendly best of 3, with nobody new | Short form only |
| Round title | 3,000 | 3,000 | 1,200 | Round 2 up to the round before the final | Yes |
| Final round | 3,000 | 4,000 | none | | Yes |
| Game to result | none | 1,100 | 600 | Every round except round 1 and the final | Yes |
| Lead change | none | 2,000 | 900 | Second lead change of the match onwards | Yes |
| Hidden scores | 3,500 | 3,500 | none | | No |
| Match found | none | 1,500 | 800 | A rematch | Yes |
| Rank change | tap to close | 3,600, then waits for a tap | 1,600 | A tier already held this season | One extra field |
| Division up | a line of text | 1,300 | none | | No |
| Demotion | a note | 900 | none | | No |

Over six rounds with one lead change this is 27.5 s today and 29.5 s built. 1.6 s of that sits over the deal, which people already wait for. A rated match adds up to 2.5 s more for match found.

Rooms run from 3 to 12 rounds, so "the final" is always `round >= round_count`, never round 6. The two-round case on the mockup page can't happen (`MIN_ROUNDS` is 3), so there is nothing to build for it.

## 3. What changes on the server

**No new phases and no migration.** Every new beat sits at the front or end of a phase that exists, timed from that phase's `phase_started_at`. New phase names would mean new migrations: the puzzle-release guard lists phases by name (latest copy in `supabase/migrations/20261206120100_room_draft.sql`).

Put the lengths in one pure file that phones, the server, rated and the TV all import, say `src/lib/duel/momentLengths.ts`. Keep `DUEL_START_MS` (6,000) and `ROUND_TITLE_MS` (3,000) as the first forms.

```ts
prepareMs(room, players)          // 6000, or 2500 for a second game with nobody new
roundTitleMs(round, totalRounds)  // 4000 for the final, 3000 for round 1, else 1200
handoverMs(round, totalRounds)    // 1100 for round 1 and the final, else 600
leadChangeMs(change)              // 0, 2000 or 900
ROOM_START_MS = { first: 1600, again: 600 }
RATED_FOUND_MS = { hear: 1000, first: 1500, rematch: 800 }
```

| Phase | Length today | Length built | Where it is read |
| --- | --- | --- | --- |
| Lobby to `starting` | starts when the deal is stored | `phase_started_at` = the later of "start claimed + 1,600" and "deal stored + 300" (short form: 600 and 83) | `startRoomFor`, `duel.functions.ts` ~698 (`startedAt`) |
| `starting` | 6,000 | `prepareMs` | `duel.functions.ts` 1084–1088; `duel.$code.tsx` 828, 956, 1186, 1221; `tv.server.ts` 195 |
| `round_title` | 3,000 | `roundTitleMs` | `duel.functions.ts` 1093–1096; `duel.$code.tsx` 829, 956–958, 1223, 1229, 1692; `RoundTitle.tsx`; `roomMoments.ts` 161, 223; `tv.server.ts` 197 |
| `reveal` | 9,000, arcade 10,500 (`roomRevealMs`) | `handoverMs` + `roomRevealMs` | `duel.functions.ts` 1154–1156; `duel.$code.tsx` 776, 837, 1718; `tv.server.ts` 206 |
| `result`, last round | 3,500 (`FINAL_SCORES_IN_MS`) | the same | |
| `standings` | up to 10,000 | `leadChangeMs` + 10,000 | `betweenScreenTimerMs` and `betweenScreenDue` in `roomFlow.ts`; `duel.$code.tsx` 844, 976, 1899; `tv.server.ts` 212 |
| Rated `starting` | starts when the match is made | `phase_started_at` = match made + 1,000 + 1,500 (or 800) | `createStartedRoom` and `firstIntroAtMs`, `rated.server.ts` 527, 1562 |

- **`round_title` starts from `starting`'s own deadline.** Server and phone must both add `prepareMs`, or the title will jump.
- **Phones in the middle of a deploy are safe.** The server only moves a phase when it agrees the time is up, and it stamps the next phase from the deadline, not from when it was asked. An old phone in a new room sees some screens a little early or late, and nothing breaks. These are lengths between screens, not gameplay, so no `…Rev` stamp is needed. Round clocks, inputs and scoring don't change.
- **`phase_started_at` can now be in the future** for up to 2.5 s. Until it arrives, a phone draws the incoming moment (room starting or match found), never a negative clock.
- **Late answers.** The server takes late answers during `reveal`, so that window grows by up to 1.1 s. An answer that lands there is still graded with no time left (`roomGrade.server.ts`).
- **Loading.** The next round's game code loads during the title today, and that shrinks from 3 s to 1.2 s. Start it on the results and Standings screens instead, where the next game's type is already known. A Mystery round's type is hidden, so leave that one to load in its title. The title already holds its last frame until the puzzle arrives; keep that.
- **TV.** The TV follows the same phases, so it needs the new lengths from day one. Its own screens can stay as they are at first. It needs its own check that the prepare, title and lead-change voices still fit.

## 4. Shared parts and shared rules

### The light rig

One WebGL canvas behind the pieces: the stage, a floor line, up to ten beams and a set of coloured pools of light (`lightRig` in [`source/engine.ts`](source/engine.ts)). All nine moments use it.

- Create one per room, in the lobby, and keep it. Don't draw to it while a game is on screen: 3D games need the graphics chip, and phones limit how many WebGL canvases can be open.
- Draw it at half size. At `arcadeReducedLevel()` 1 or more, draw one still per held state.
- Drop the mockup's `preserveDrawingBuffer`; that was for filming.
- No WebGL, or the canvas is lost: use `StageBackdrop` with the same pieces, words, times and sounds.
- It ends on the same slate as Standings and the winner reveal, and on black with the category's colour at the top and bottom for the round intro.

### The stage

A curved wall of nine tall panels with thin lit edges, one soft pool of colour on it, and a polished floor that mirrors it. It is `hall()` in the shader in `source/engine.ts`, drawn when `stage` is 1. At 0 the canvas is the plain slate.

**Draw it once.** The wall and floor never move, and the colour is only ever added on top. So keep two stills, the plain hall and a white mask of the colour, and each frame only add them, tinted and dimmed. Don't run the hall's sums for every pixel on every frame. This has not been timed, on a phone or in the slowed-down test.

The haze is 0.25 in every moment. The rest, against the first set's own values:

| Moment | Hall light | Beams | Colour on the wall, and its strength |
| --- | --- | --- | --- |
| Room starting | × 2.4 | × 0.6 | Cyan, 1 |
| Prepare to Duel | × 1.62 | × 0.55 | Cyan, 1 |
| Round title | × 1.9 | This round's lamp × 1.05, in the category's colour, 112 px wide at the floor. Others × 0.3 | The category's, 0.35 rising to 1.4 over 740–1150 |
| Final round | × 1.75 | White × 0.72, the two cyan × 0.62 | Cyan, 0.5 rising to 1.2 over 1600–1720 |
| Game to result | 0 to 0.62 over 60–330 | none | The category's, 0.7, with its floor line at 0.5 from 200–360 |
| Lead change | × 1.45 | × 0.85, pools × 1.35 | The old leader's, then the new one's: 0.65 dipping to 0.1 as the light crosses (900–1100) |
| Hidden scores | × 1.65 | × 0.62 | Cyan, 1 |
| Match found | × 1.32 | as before | Cyan, 0.6; from 600 the opponent's, 0.75 settling to 0.35 |
| Rank change | × 1.35 | × 0.72 | The old tier's, 0.18 rising to 0.48 over 420–1330; then the new tier's, 0.9 |

Hall light never goes above 1.

**Joins between moments**

- **Into the round intro:** the hall must be gone. The final's already is. For the round title, take `stage` from 1 to 0 and the hall light from × 1.9 to × 1 over 2350–2950 (1027–1187 in the short form).
- **Room starting into Prepare to Duel:** the clip steps down a little in brightness here. Bring × 2.4 down to × 1.62 over 1350–1600 so it doesn't.
- **Match found into Prepare to Duel:** match found ends on black. In a rated room, bring the hall up from black over the first 200.
- **Into Standings and the winner reveal:** `stage` goes to 0 over 1650–1950 in the lead change and 2950–3400 in hidden scores, as in the clips.

**Round marks.** Prepare to Duel, the round title, the final and the lead change have one mark for each round, always in the same place: centres 5.5% of the height down, 7 px tall, slanted 18°, colour `#EEF7FF`. The mockup is spaced for six; [5.3](#53-round-title) says how to space 3 to 12. All are unlit in Prepare to Duel. In the lead change, the rounds played are lit.

**Notch and home bar.** The clips have neither. Measure the marks' 5.5%, and the room code's place at the foot, from inside the safe area.

### Lit cards

Every card in these moments has its art lifted, the dark parts most, then lit from above. It applies in these moments only: the lobby, profile and shop keep today's cards. The numbers are in `LIT` at the top of `source/r2.tsx`:

| Part | Value |
| --- | --- |
| The art | Each colour channel, 0 to 1: `1.16 × value ^ 0.54`, capped at 1, then saturation × 1.35 |
| Light from above | White at 0.3, fading to nothing, over the top 70% |
| Full card, shade behind the words | Starts 47% down; navy (`rgb(9 15 38)`) at 0.66 to 0.76 |
| Full card, small print | `#E3EBFA` |
| Line-up card, name strip | `#101B3B`, name in white |
| Wide card, shade behind the name | Navy at 0.72 on the left, clear by 84% across |
| Guests, who have no art | Their room colour, 62% at the top to 22%, mixed into navy |

- **Bake it into a picture.** The lift never changes, so apply it once when a card is painted, and light nothing while a card moves. Live cards (two-player rooms, match found, rank change) should use a lifted copy of the art picture, not a filter on the page, because an animated card would run that filter on every frame.
- **Do the sum on the pixels** when baking. Don't rely on the canvas `filter` setting: a browser that ignores it would draw the old, dark card and give no error.
- **Frames, name colours, avatars and emblems are not lifted.** They are drawn as the player bought them.
- **Steady brightness is 1.** Below 1 is the black layer and above 1 the white layer. A hit can take a card up to 1.5 for a moment. The only card below 1 while it stands is one waiting its turn in Prepare to Duel (0.62, or 0.86 in a line-up).

### Rules for every moment

- **One clock.** Draw from `serverNow() - startedAt`. A phone that arrives late or reloads joins at the right frame and never replays the start. A sound more than 400 late is skipped (`ROOM_CUE_LATE_MS`).
- **The same picture for everyone.** Seat order, names, never "You". The exceptions are rank change, which is only on your own phone, and a lead change you tapped past.
- **No answers and no new information.** Only totals already shown to the room. No game name or tile on the title. No scores in Blackout or Sealed.
- **Move pieces with transform and opacity only.** The mockups light cards with `filter: brightness`. Don't ship that: put a black and a white layer over each card and change their opacity.
- **Flashes.** One flash per hit and no flicker beyond the lamp's single strike. Keep to no more than one a second.
- **Gold.** None of these moments uses gold as an accent. It is saved for the winner. (Volt's own tier colour in rank change is the tier's.)
- **Stop drawing when the page is hidden.** No new `haptic()` calls.

### Reduce Motion and Battery saver

Both keep each moment's normal length, words and sounds, so every phone in the room stays together.

- **Reduce Motion:** only the held states, each a still picture, with a 120 cross-fade into each. Nothing moves, flashes or counts. The tables in section 5 list each held state as "from" (when it fades in) and "shows" (which frame of the clip it is).
- **Battery saver:** the lights, and the colour on the stage, sit still at each held state and cross-fade over 200. Haze, sparks, arcs, rings and flashes are off. Pieces still move.
- **Both on:** Reduce Motion wins.
- **Reduce Motion with a short form** was not filmed. Use the states given in each section.

### Sound

- Every cue in section 5 is marked **existing** or **new**. No audio has been made. Add new cues to `src/lib/fx/manifest.ts` with `url: null`, so they are silent until Joe has files, then run `bun scripts/sound-cue-sheet.ts`.
- Existing voice recordings are used unchanged.
- "Silence" means fade whatever is playing over 100 to 150, including the screen's music bed.

## 5. The nine moments

### 5.1 Room starting

**House lights down.** The lobby goes dark from the bottom up. The players' cards stay lit, a step brighter than in the list (1.3), lift out of it and sink into the floor line.

- Clips: [full](assets/clips/c-start.mp4), [short](assets/clips/c-start-short.mp4), [8 players](assets/clips/c-start-8.mp4), [16 players](assets/clips/c-start-16.mp4), [Reduce Motion](assets/clips/c-start-reduced.mp4), [Battery saver](assets/clips/c-start-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-start-390x844.webp), [375x667](assets/round-2/strip-c-start-375x667.webp) (0, 260, 520, 800, 1150, 1550)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-start.webp)
- Scenes: `startA` in `source/s-rounds.tsx`, `start` in `source/r2.tsx`

| Beat | Full | Short |
| --- | --- | --- |
| Lights go down, bottom to top | 40–520 | 23–300 |
| Cards lift, one after another (560 each; starts spread over up to 260) | from 300 | from 173 |
| Floor line runs out from the middle | 560–1100 | 311–461 |
| "Dealing six rounds" in | 640–820 | 333–383 |
| Six pips fill | 720–1300 | 356–517 |
| Words out; hall down to the level Prepare to Duel opens on | 1350–1600 | 531–600 |

**Server.** The start claim (`start_claimed_at`) already reaches every phone; the moment starts from that stamp. Set `phase_started_at` as in section 3, so Prepare to Duel never starts under it.

- **Deal takes longer than 1.3 s:** hold at 1300, on "Dealing six rounds" with the pips full and the floor line breathing. When the room moves to `starting`, play the last 300, then join Prepare to Duel at its own clock. Section 3's rule already leaves room for it. The short form holds at 517 and plays its last 83.
- **Deal fails:** cross-fade back to the lobby over 200 and show today's message.
- **The number in the words** is the room's round count, with one pip each.
- **Rated rooms** have no lobby, so they never play this.

**Sound**

| At | Cue | What it is |
| --- | --- | --- |
| 0 | `room.start.down` (new) | Hall lights thud off, low and short |
| 300 | `room.start.lift` (new) | One soft rise as the cards leave the list |
| 560 | `room.start.floor` (new) | A thin hum that holds under the wait |
| 1350 | silence | Before Prepare to Duel |

Short: down at 0, floor at 311, silence at 531. No lift.

**Reduce Motion:** the lobby; from 500 the dark hall with the words (shows 1100); from 1450 the empty hall at low light (shows 1590). Short: from 288, then from 558. **Battery saver:** the same three light states, with the cards still moving.

**Players.** 2, 8 and 16 play the same. Only rows on screen take part. Cards sink to points up to 60 px apart and close up to fit at 16.

**Skipping:** no. It covers a wait.

### 5.2 Prepare to Duel

**Walk-on.** Each player steps onto the stage and into their own light, with their full card, frame and name colour.

- Clips: [full](assets/clips/c-prepare.mp4), [short](assets/clips/c-prepare-short.mp4), [8 players](assets/clips/c-prepare-8.mp4), [16 players](assets/clips/c-prepare-16.mp4), [Reduce Motion](assets/clips/c-prepare-reduced.mp4), [Battery saver](assets/clips/c-prepare-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-prepare-390x844.webp), [375x667](assets/round-2/strip-c-prepare-375x667.webp) (450, 760, 1500, 2740, 4200, 5500)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-prepare.webp)
- Scenes: `A` in `source/s-prepare.tsx`, `prepare` in `source/r2.tsx`

**Two players**

| Beat | Full | Short |
| --- | --- | --- |
| Floor line runs out; room code in, at the foot | 60–520 | there from 0 |
| Six unlit round marks in | 100–500 | there from 0 |
| Player 1 walks on at 0.62 light, then the lamp strikes and the card is fully lit | 120–620, lamp 600 | lit from 0 |
| Player 2 the same | 620–1220, lamp 1250 | lamp 67 |
| "Prepare to Duel" in | 2000–2260 | 563–618 |
| VS lands | 2650 | 700 |
| "Six rounds. One winner." in | 2900–3200 | 935–1218 |
| Floor line drains (the time left) | 2950–5500 | 985–2127 |
| Lamps off, each card fading out with its lamp over 200 (150 short) | 5200, then 5420 | 1900, then 2065 |
| Round marks out | 5300–5600 | 1975–2200 |
| VS out; hall down to low light | 5600–6000 | 2200–2500 |

**Three to sixteen players.** The first player starts at 480. Up to 8, each gets 340 alone at full size, then joins the line-up. From 9 they come on in pairs, 360 a pair. The line-up lights together 120 after the last slot:

| Players | 3 | 4 | 5 | 6 | 7 | 8 | 9–10 | 11–12 | 13–14 | 15–16 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Line-up lights | 1620 | 1960 | 2300 | 2640 | 2980 | 3320 | 2400 | 2760 | 3120 | 3480 |

"Prepare to Duel" lands with the line-up. "Six rounds. 8 players. One winner." follows 250 later. The rows fade out from 5150, 130 apart, 180 each, and only the dim hall is left by 6000. The line-up waits at 0.86 light or more, never darker, so every card can be read before the lights come up.

**Short form, three to sixteen players** (not filmed): the line-up waiting at 0.86 light from 0; lights and title together at 500; second line 750 to 1050; rows fading out from 1900; dim hall by 2500.

**Server.** `prepareMs` is 2,500 when the room has played a game before and nobody has joined since: `tournament_history` isn't empty and every player's `joined_at` is before its last entry's `date`. Phones already have both fields, so no new column. Use every player row, including anyone who has left, so the answer can't change while the screen is up. Rated rooms have no history, so they always get 6,000.

**Sound**

| At (2 players) | Cue | What it is |
| --- | --- | --- |
| 60 | `room.prepare` (existing) | Low hall tone under everything |
| 600 | `room.walkon.lamp` (new) | Lamp strike, player 1, panned left |
| 1250 | `room.walkon.lamp` | Player 2, panned right, a third higher |
| 2000 | voice `prepareToDuel` (existing) | Unchanged, at every room size |
| 2650 | `room.prepare.flash` (existing) | VS lands: the biggest hit on this screen |
| 3000 | `room.prepare.tail` (new) | The tone narrows as the floor line drains |
| 5200 | `room.walkon.off` (new) | Lamps off, one, two, then silence |

- 3 to 16 players: one lamp strike as each player or pair comes on (480, then every 340 or 360), quieter as the room grows; `room.prepare.flash` when the line-up lights; the tail 350 after that.
- Short: lamp at 67, flash at 700 (500 for 3 or more), off at 1900. No voice, because the recording is about 3.5 s of speech and the screen is 2.5 s.
- `room.prepare` is 4.7 s long and the music bed 6.0 s. Both need a fade at 1900 in the short form.

**Reduce Motion** (2 players)

| From | Shows | State |
| --- | --- | --- |
| 0 | 480 | Dim hall, player 1 waiting |
| 620 | 1100 | Player 1 lit |
| 1250 | 1900 | Both lit |
| 2650 | 3400 | Both, VS and the words |
| 5450 | 5950 | Dim hall, empty |

For 3 to 16: the dim hall, then the full line-up lit with the title from its line-up time, then dark from 5450. No walk-ons. Short: both players lit from 0, everything from 700 (500 for 3 or more), dark from 2088.

**Battery saver:** the same rests for the lights; cards still walk on; no sparks, arcs or flash at VS.

**Players**

- **2:** two full cards, up to 174 px wide, turned slightly to face each other, VS on the floor below.
- **8:** solo cards 216 px wide (184 on a 667 px tall phone), then rows of four.
- **16:** pairs up to 166 px wide, then four rows of four, with shorter cards.
- Seat order everywhere. A guest gets the plain card in their room colour, as bright as everyone else's. A player who leaves during the screen stays in the picture.

**Skipping:** no. See [section 6](#6-the-16-player-stall-in-prepare-to-duel) for the cards.

### 5.3 Round title

**Follow spot, the lit number.** One lamp for each round. This round's lamp strikes in the category's colour and lights a giant number, and the colour floods the wall and floor.

- Clips: [full](assets/clips/c-title1.mp4), [short, round 3](assets/clips/c-title1-short.mp4), [Reduce Motion](assets/clips/c-title1-reduced.mp4), [Battery saver](assets/clips/c-title1-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-title1-390x844.webp), [375x667](assets/round-2/strip-c-title1-375x667.webp) (120, 300, 700, 1400, 2300, 2850)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-title.webp)
- Scenes: `titleA` in `source/s-rounds.tsx`, `title1` in `source/r2.tsx`
- Later rounds were filmed only in the first look: rounds [2](assets/clips/title-A-r2.mp4), [4](assets/clips/title-A-r4.mp4) and [5](assets/clips/title-A-r5.mp4). Use them for the lamps, not the light.

| Beat | Full (round 1) | Short |
| --- | --- | --- |
| Earlier rounds' lamps come up | 30–160 | there from 0 |
| This round's lamp strikes; the number shows | 260 | 36 |
| Floor line grows by one round's share | 260–900 | 36–420 |
| "Round 1 of 6" in | 420–620 | 132–252 |
| Category colour floods; category name in | 740–1150 | 324–578 |
| Colour moves to the top and bottom edges | 2350–3000 | 1027–1200 |
| Lamps and words out | 2400–2950 | 1040–1187 |
| The stage fades to black behind them ([not in the clip](#the-stage)) | 2350–2950 | 1027–1187 |

**Server.** `roundTitleMs`, as in section 3.

- **Lamps:** one per round, 3 to 12. The mockup is spaced for six. For N rounds, put centres 0.79 ÷ (N − 1) of the width apart, starting at 0.105, each two thirds of that spacing wide. The floor line grows by 1/N.
- **The number:** white to 30% down, then towards 42% of the category's colour at its foot. The category's name is 72% its colour and 28% white, so it reads on the lit wall; use that on the final too.
- **It gets brighter:** hall light 0.34 in round 1 up to 0.46 in the round before the final, spread evenly, before the stage's × 1.9.
- **The colour is the category's,** as in the signed intro. A Mystery round uses whatever colour its intro already opens with, so the title tells nobody more than the intro does.
- **Knockout rooms** show a line here ("2 players knocked out this round"), and 1.2 s is too short to read it. Those formats are switched off today. When they come back, give any title with that line the full 3.0 s.
- No game name, no tile and no gold. The intro names the game.

**Sound**

| Full | Short | Cue | What it is |
| --- | --- | --- | --- |
| 200 | 0 | voice `round1` to `round11` (existing) | Unchanged |
| 260 | 36 | `room.round.N` (existing) | Moves from 0 to the lamp. Each round adds a layer to the chord when it is next recorded |
| 740 | 324 | `room.round.colour` (new) | Soft bloom |
| 2450 | 1053 | | Tail falls away under the intro |

The spoken line lasts 1.4 to 1.7 s, so in the short form its end carries over the opening of the intro. That is fine: nothing else speaks there. The title must not stop the voice when it leaves.

**Reduce Motion:** from 0 the earlier lamps only (shows 240); from 240 the whole title (shows 1500); from 2700 black with the edge colour (shows 2990). Short: the whole title from 0, black from 1120. The black at the end has no wall panels in it. **Battery saver:** one still light picture per round.

**Players:** the same at 2, 8 and 16.

**Skipping:** no. It is short, and everyone reaches the intro together.

### 5.4 The final round

**The Captain calls it.** The lamps go out one by one. Captain Joulz drops in, lands in his knees and puts his fist up, and the hall comes back on with it. He is in every match's final and nowhere else in a match.

- Clips: [2 players](assets/clips/c-final.mp4), [8 players](assets/clips/c-final-8.mp4), [Reduce Motion](assets/clips/c-final-reduced.mp4), [Battery saver](assets/clips/c-final-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-final-390x844.webp), [375x667](assets/round-2/strip-c-final-375x667.webp) (600, 780, 900, 1500, 2700, 3700)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-final.webp)
- Scenes: `finalC` in `source/s-rounds.tsx`, `final` in `source/r2.tsx`

| At | Beat |
| --- | --- |
| 90–365 | Lamps out, 55 apart |
| 480 | Captain starts to fall |
| 820 | He lands: one white beam, ring along the floor, floor line shoots out |
| 1660 | Fist up: every lamp and both cyan beams on, "Final round" lands, one flash |
| 2010–2210 | Category name in |
| 2080–2500 | First player's card in from the left, second 120 later from the right |
| 2500–2700 | The gap and the line under it |
| 3400–4000 | Everything out, edges take the category colour |

**No short form.** It happens once.

**Server.** `roundTitleMs` returns 4,000. Everything on screen comes from totals the room has already seen.

**The cards.** Line-up cards, fully lit from the moment they come in: 129 px wide (110 on a 667 px tall phone), standing on the floor line at each side of him. Never below 1.06 brightness. Each one's centre is 0.335 of the width from the middle, less 9 px, and 9 px higher than in the first set. Paint them at this size; don't stretch a smaller picture.

**The words**

| Situation | Cards | Line 1 | Line 2 |
| --- | --- | --- | --- |
| Points room, still open | 1st left, 2nd right | "12 points in it" ("1 point in it") | "All 8 can still win", "Five can still win", or "Anyone’s" with 2 players |
| Level at the top | The top two in seat order | "Level" | As above |
| Already won, 3 or more players | 2nd and 3rd | "Kit can’t be caught" | "Second is open" |
| Already won, 2 players | Both | "Kit can’t be caught" | none |
| Placings room (the default) | 1st and 2nd | The same words, from placing points | The same words, by the sum below |
| Best of 3, 5 or 7 | Both | "One game each" and so on | "This decides it" |

**Which points.** Use the figure Standings shows (`shownTotal`): placing points in a Placings room, the score total otherwise. "Level" is when the top two show the same figure, whatever the tie-break says.

**"Can still win"** means no further behind than one round can pay. That is 200 in a total score room, and first place's points in a Placings room (`placingTable`): 1 with 2 players, 3 with 3, 5 with 4, 10 with 5 to 8, 15 with 9 to 16. So a 2-player Placings room is already won before the final whenever the gap is 2 or more. That will be common, so test it.

"Level", "One game each" and "This decides it" were not in the films; Joe approved them on 25 December 2026. Two lines he has not been asked about by themselves: "Kit can’t be caught" with nothing under it (2 players), and "Kit leads by a game" (a best-of with a drawn game).

**Sound**

| At | Cue | What it is |
| --- | --- | --- |
| 90 | `room.final.off` (new) | Lights down, quick |
| 480 | `room.captain.drop` (new) | Air, falling |
| 820 | `room.captain.land` (new) | Boots, floor boom |
| 1660 | `room.finalRound` (existing) | Moves from 0 to the fist: lights and the full hit |
| 1700 | voice `finalRound` (existing) | Moves from 200. Its speech ends by about 3950, inside the screen |
| 2080 | `room.final.face` (new) | Two low steps |

The voice cut-off for late phones (`ROUND_TITLE_VOICE_CUTOFF_MS`, 1,000 from the title's start) must count from 1700 here, or no phone will ever play it. The title's music bed starts at 1660 on this one screen, so the dark is quiet.

**Reduce Motion:** from 0 the lamps still on (shows 250); from 800 the Captain landed in one beam (shows 1100); from 1650 the full picture, fist up, words and cards (shows 3200); from 3600 black with the edge colour (shows 3990). Two still pictures of him, not forty. **Battery saver:** the lights rest at the same four states; he still lands; no ring, sparks, flash or arc.

**Players:** two cards whatever the size. 2, 8 and 16 differ only in the second line. There is no film at 16; "All 16 can still win" fits the line at 15 px.

**Skipping:** no. For the fallback, see [section 7](#7-when-the-captains-pictures-are-not-loaded).

### 5.5 From the game to its result

**Blackout.** The light drains into the clock and goes out. "Round over" on the stage at low light, with the category's floor line, then the reveal opens from the middle.

- Clips: [full](assets/clips/c-hand.mp4), [short](assets/clips/c-hand-short.mp4), [Reduce Motion](assets/clips/c-hand-reduced.mp4), [Battery saver](assets/clips/c-hand-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-hand-390x844.webp), [375x667](assets/round-2/strip-c-hand-375x667.webp) (0, 140, 300, 520, 760, 1000)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-hand.webp)
- Scenes: `handA` in `source/s-results.tsx`, `hand` in `source/r2.tsx`

| Beat | Full | Short |
| --- | --- | --- |
| Board closes into the clock | 60–360 | 36–216 |
| Stage up to its low light (0.62) behind the closing circle | 60–330 | 36–200 |
| "Round over" in | 330–390 | 200–231 |
| Reveal opens from the middle | 660–1080 | 371–590 |
| "Round over" gone | by 760 | by 423 |
| Reveal's own clock starts | 1100 | 600 |

**Server.** The `reveal` phase gets `handoverMs` longer, so the reveal keeps all of its 9 or 10.5 s. Pass `AnswerReveal` a `startedAt` that is `handoverMs` later and keep its `revealMs` as it is. Hold it on its first frame until then: no count-up, no sound.

**With the finish and performance box**

1. A phone with no finish or box running (locked in earlier, or the box has already gone) plays Blackout from the start of the `reveal` phase.
2. A phone still in its finish or box lets it end, then plays Blackout as the box leaves, then its reveal.
3. Give `useRoundEndSequence` a `revealLeftMs` with `handoverMs` taken off, so the box still leaves the reveal at least its 3 s (`ROOM_REVEAL_MIN_MS`).
4. If less than `handoverMs` + 3 s is left when the box goes, use the short form. If that doesn't fit either, cut straight to the reveal.
5. A phone that reloads into the reveal gets no Blackout.

**Drawing it.** Copy an arcade canvas to one still picture before the circle closes; never clip a live one. A puzzle's board has stopped by then, so it can be clipped as it is. Take the circle's end point from the real timer's position, not the mockup's fixed (23, 28). In the final the reveal shows only your own score, as today.

**Sound**

| Full | Short | Cue | What it is |
| --- | --- | --- | --- |
| 0 | 0 | `room.round.over` (new) | Buzzer, short and dry |
| 60 | 36 | `room.over.drain` (new) | Air sucked out, 0.3 s |
| 400 | 236 | silence | The round's music has gone |
| 660 | 371 | `room.over.open` (new) | Soft swell into the reveal's own sound |

"Time’s up" already plays when the clock runs out. If it is still speaking, leave out the buzzer.

**Reduce Motion:** the finished board; from 260 the dim stage with "Round over" (shows 520); from 700 the reveal (shows 1090). Short: from 158, then from 392. **Battery saver:** the same picture without the rings and the red dot.

**Players:** the same at 2, 8 and 16. It never says who finished.

**Skipping:** no.

### 5.6 A lead change

**The light moves.** Two blocks, two cards, one lamp. The points go on, the blocks rise, and the light leaves one player for the other.

- Clips: [full](assets/clips/c-lead.mp4), [short](assets/clips/c-lead-short.mp4), [8 players](assets/clips/c-lead-8.mp4), [Reduce Motion](assets/clips/c-lead-reduced.mp4), [Battery saver](assets/clips/c-lead-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-lead-390x844.webp), [375x667](assets/round-2/strip-c-lead-375x667.webp) (220, 640, 920, 1080, 1500, 1920)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-lead.webp)
- Scenes: `leadA` in `source/s-results.tsx`, `lead` in `source/r2.tsx`

| Beat | Full | Short |
| --- | --- | --- |
| Blocks, cards and round marks in, lamp on the old leader | 0–350, lamp 120 | there from 0 |
| Points count, blocks rise | 520–980 | 0–339 |
| Light swings across | 900–1100 | 275–432 |
| It lands | 960 | 323 |
| "Maya takes the lead" and "4 points ahead" in together | 1040–1120 | 388–445 |
| Everything out to empty slate | 1650–1950 | 742–878 |
| Standings starts | 2000 | 900 |

**Reading it at a glance.** Both cards, both blocks and both scores stay fully lit for the whole moment. Who leads is shown by the lamp, the glow and the taller block, never by dimming the other player. The scores are 32 px, both in the same ink.

**The margin line.** 22 px (20 on a 667 px tall phone), in the new leader's room colour, 34 px (30) under the headline. It uses the figure Standings shows (`shownTotal`), so placing points in a Placings room:

| Situation | Line |
| --- | --- |
| A gap | "4 points ahead", "1 point ahead" |
| Took the lead on the tie-break, level on points | "Level on 12 points", the words Standings already uses |
| Two players share the lead | The same, in the plain ink |

The last two were not drawn. They follow from the margin being on screen, and use words the app already has. Never show "0 points ahead".

**Block heights in a Placings room.** The mockup's leader stands 14 px clear only from 4 points ahead. Placing points are small, so give the player in front the full 14 px from any lead, tie-break included, and stand shared leaders level.

**Server.** The `standings` phase gets `leadChangeMs` longer, so Standings keeps its full 10 s. Work it out in one pure function from the stored results, used by the server, phones and TV:

- **Plays** when the player in first place alone wasn't in first place, alone or shared, after the round before. That is today's `isNewLeader`.
- **Also plays** when one player draws level with a sole leader: "Maya and Kit share the lead", with the light widening over both. This needs a new test beside `isNewLeader`.
- **Doesn't play** after round 1, after the final, when a shared leader pulls clear, or with three or more level.
- **Old leader:** if the lead was shared, show the one in the lowest seat.
- **Short form** if the same function finds an earlier lead change in this match.
- **Leave out** knockout Standings and the rated screens for 4 and 8 players, which have their own layouts, and best-of matches, where the lead is games won, not points.
- If a phone doesn't have the results yet, it draws nothing and opens Standings. The server still sets the pace.

Standings' Continue button and countdown start after the moment. The "takes the lead" line at the bottom of Standings goes when the moment has played.

**Sound**

| Full | Short | Cue | What it is |
| --- | --- | --- | --- |
| 120 | none | `room.lead.lamp` (new) | Lamp on the leader |
| 520 | 0 | `room.lead.count` (new) | Points counting, both at once |
| 960 | 323 | `room.lead.move` (new) | Lamp swings, a rising two-note |
| 1040 | 388 | `room.lead.take` (new) | Lands on the new leader |

The "new leader" voice (`voice.newLeader`) plays 600 into Standings today. Move it to 1040 (388 in the short form) so it lands with the light. Do the same on the TV.

**Reduce Motion:** the old leader lit (shows 500); from 980 the lamp on the new leader, final totals, headline and margin (shows 1500); from 1840 empty slate (shows 1995). Short: the new leader from 0, slate from 828. **Battery saver:** the same three light states; the numbers still count; no ring or sparks.

**Players:** always two cards, up to 150 px wide, so 2, 8 and 16 look the same. There is no film at 16.

**Skipping:** a tap goes to Standings on that phone only. The room's timer doesn't change.

### 5.7 The last scores, hidden

**Sealed.** A steel plate slams across each player's card, then the hall goes down to one light where the trophy will stand.

- Clips: [2 players](assets/clips/c-seal.mp4), [8 players](assets/clips/c-seal-8.mp4), [16 players](assets/clips/c-seal-16.mp4), [Reduce Motion](assets/clips/c-seal-reduced.mp4), [Battery saver](assets/clips/c-seal-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-seal-390x844.webp), [375x667](assets/round-2/strip-c-seal-375x667.webp) (250, 700, 1150, 1900, 2800, 3400)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-seal.webp)
- Scenes: `sealA` in `source/s-results.tsx`, `seal` in `source/r2.tsx`

| Beat | 2 players | 8 players | 16 players |
| --- | --- | --- | --- |
| Cards up in the hall | 0–420 | 0–420 | 0–420 |
| First plate lands | 520 | 520 | 520 |
| Then one every | 260 | 90 | 46 |
| Last plate lands | 780 | 1150 | 1210 |
| "Scores are in" | 840 | 1210 | 1270 |
| "Sealed until the winner" | 1100 | 1470 | 1530 |
| Hall down to one light | 2300–3000 | the same | the same |
| Cards and plates fade out together, lit until they go | 2300–2900 | the same | the same |
| Cross-fade to the winner reveal | 2950–3400 | the same | the same |

**No short form.** It happens once.

**Server:** nothing. It fills the last round's existing 3,500. Matches that end early (a best of 3 won 2–0) go from an ordinary result to the winner, as today, and don't play this.

**The rules**

- Every plate is identical and lands in seat order, whatever the result and whoever finished first. Never order them by anything else.
- Your own score is not shown here. It was on the reveal just before.
- A player who left has the same plate and card as everyone else, with today's "Left" tag.
- It ends on the first frame of the signed winner reveal, so that screen must be mounted and still by 2950.

**Sound**

| At | Cue | What it is |
| --- | --- | --- |
| 520, then one per plate | `room.seal.plate` (new) | Metal on metal, softer and closer in big rooms. From 9 players, one sound for every two plates |
| With "Scores are in" | `moment.room.scoresAreIn` (existing) | Moves from 0 to 840, 1210 or 1270 |
| 2300 | `room.seal.dim` (new) | Hall lights down in three steps |
| 3000 | (no cue) | The end of that sound holds one note into the winner |

**Reduce Motion:** the cards; from 1100 all sealed with the words (shows 2000); from 3300 the winner's first frame (shows 3495). At 8 and 16 players the sealed state starts at 1530 so it matches the sound. **Battery saver:** the same light states; plates still land; no sparks. Above 8 players there are no sparks for anyone.

**Players:** 2 get full cards with a 62 px plate. 3 to 16 use Prepare to Duel's line-up and its pictures, with a 26 px plate.

**Skipping:** no. Everyone reaches the winner together.

### 5.8 Rated: match found

**Found you.** The search rings go out. One comes back in the other player's colour and lands as their card.

- Clips: [full](assets/clips/c-found.mp4), [short](assets/clips/c-found-short.mp4), [Reduce Motion](assets/clips/c-found-reduced.mp4), [Battery saver](assets/clips/c-found-battery.mp4)
- Key frames: [390x844](assets/round-2/strip-c-found-390x844.webp), [375x667](assets/round-2/strip-c-found-375x667.webp) (120, 420, 600, 820, 1150, 1440)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-found.webp)
- Scenes: `foundA` in `source/s-rated.tsx`, `found` in `source/r2.tsx`

| Beat | Full | Short |
| --- | --- | --- |
| Ring starts back | 260 | already on its way |
| It lands: their card tips up, yours moves up | 600–920 | 133–370 |
| "Opponent found" in | 660–780 | 178–267 |
| Ranks and ratings in | 860–1020 | 326–444 |
| Out to dark | 1240–1480 | 607–785 |

**Server.** Today the room's clock starts when the match is made, and each phone finds out on its next poll, about once a second. So:

1. Start `starting` 2,500 after the match is made: 1,000 for the second phone to hear, then 1,500 for the moment. For a rematch (`rematch_of` is set), 1,800.
2. The moment's clock is the room's `phase_started_at` minus 1,500 (or 800). The phone that hears first keeps its search rings going until then, so both phones see the opponent land together. The search answer must carry that stamp.
3. `firstIntroAtMs` must add the same amount, or the "left before the first game" rule closes early (`introAtOf`, `setupStepAt`).
4. Only rated 1v1 matches wait. Tournament duels use the same room maker (`createDealtMatchRoom`), so pass the wait in and leave theirs at 0.
5. Load the room during the moment and move to it in the last 100, while it is dark, so no loading screen shows between this and Prepare to Duel. This happens in `enterRoom` in `src/routes/rated.tsx`.
6. A phone that hears too late for the full form joins at the current frame.

The short form is now for rematches only. "The next search in a row" is different for each of the two players, and they share one clock.

**The words:** both ranks and ratings, as Prepare to Duel shows them. In placement, "Placement match 3 of 5". A recorded opponent keeps today's label. No VS here; that belongs to Prepare to Duel.

**Sound**

| Full | Short | Cue | What it is |
| --- | --- | --- | --- |
| 260 | none | `rated.found.echo` (new) | The search ping, returning |
| 600 | 133 | `shared.celebrate.vs` (existing) | Lock |
| 1240 | 607 | silence | Before Prepare to Duel |

**Reduce Motion:** the search as it is (shows 200); from 620 both cards and the words (shows 1150); from 1420 dark (shows 1495). Short: from 148, then from 741. **Battery saver:** no rings, sparks or flash; the card still lands.

**Players:** 1v1 only. Rated matches of 4 and 8 go straight to Prepare to Duel, as today. There is no rated 16.

**Skipping:** no. It covers joining the room.

### 5.9 Rated: rank change

**The forge.** Light opens along cracks in the old emblem until it bursts. The new one is standing there and the hall takes its colour.

- Clips: [full](assets/clips/c-rank.mp4), [short](assets/clips/c-rank-short.mp4), [Reduce Motion](assets/clips/c-rank-reduced.mp4), [Battery saver](assets/clips/c-rank-battery.mp4), [division up](assets/clips/rank-up.mp4), [demotion](assets/clips/rank-down.mp4)
- Key frames: [390x844](assets/round-2/strip-c-rank-390x844.webp), [375x667](assets/round-2/strip-c-rank-375x667.webp) (300, 900, 1280, 1400, 2100, 3400)
- Compare sheet: [first set, Codex, round 2](assets/round-2/sheet-rank.webp)
- Scenes: `forge` and `small` in `source/s-rated.tsx`, `rank` in `source/r2.tsx`

| Beat | Full | Short |
| --- | --- | --- |
| Old emblem in | 0–300 | there from 0 |
| Seven cracks open, 110 apart | 420–1330 | already open, burst building |
| Burst: new emblem, your card changes | 1330 | 450 |
| Beams open in the tier's colour | 1370–1770 | 482–798 |
| The tier's name | 1450–1530 | 545–608 |
| "Promoted" | 1530–1710 | 608–750 |
| New rank and rating | 1750–1930 | 782–912 |
| Still, waits for Continue or a tap | 3600 | 1600 |

**Two small ones**

| | Length | Beats |
| --- | --- | --- |
| Division up | 1,300 | Emblem in 0–200; the third bar fills 300–500; lands at 500; "Up to Volt I" 560–700 |
| Demotion | 900 | Emblem in 0–200; "You’re in Volt I" and how far back it is, 180–380. No light, no show |

Both sit at the top of the result page, not over it.

**Server.** Room timings: nothing. This is after the match, on your own phone. The short form needs to know if the tier was already held this season. The rating profile's own `peak_tier` looks like an all-time peak (nothing in the seasons migration resets it), so use `season_standing` instead (`20261115400000_seasons.sql`: the best tier held this season). Read it before `noteTierInSeason` records the new tier, and add one yes-or-no field to the settled result. If the season's peak can't be read, play the full form.

**Where it goes.** It replaces the picture inside `TierMoment`. Keep that component's rules: only for a new tier, once per match on a device, Continue takes focus, a tap anywhere closes it. The first tap before the end jumps to the end; the next one closes.

**Sound**

| Full | Short | Cue | What it is |
| --- | --- | --- | --- |
| 420, then six more, closer together | none | `rated.forge.crack` (new) | Glass and metal |
| 1330 | 450 | `rated.promote` (existing name, no file yet) | Burst |
| 1450 | 545 | `rated.promoteSweep` (existing name, no file yet) | Beams open |
| 1800 | 821 | | Warm tail; music comes back |

Division up: `rated.divisionUp` (existing) at 500. Demotion: silent.

**Reduce Motion:** the old emblem (shows 350); from 1330 the finished picture (shows 3500). Short: from 450. The two small ones show their last frame. **Battery saver:** old to new with a cross-fade; no cracks, sparks or flash. On a phone marked slow, halve the sparks.

**Players:** no difference. Only you see it.

## 6. The 16-player stall in Prepare to Duel

**What happens.** With 16 players and the processor slowed six times, the middle frame took 18.5 ms of script and layout, and the slowest one in twenty took 131 ms. With 2 players those are 6.5 and 25. That matches the browser building each full card (art, frame, name, emblem and badges are all separate pieces) at the moment it walks on. It is worst when a pair arrive, because their line-up cards are built too. The measurement leaves out the graphics chip, and no phone has been tried.

**The fix: make every card a picture in the lobby, so the moment only moves pictures.**

1. **When.** As each player joins the lobby, or changes their card, frame, name colour, avatar or room colour, queue their card. Paint one card per idle slot, never two in a row, and never while the player is typing or scrolling. Key each picture by everything that shows on it, so a change repaints only that card. Rated rooms have no lobby, so paint during match found.
2. **What.** Three or more players need two pictures each: the full card and the small line-up card. Two players keep the real, live cards, with the lifted copy of their art. Two are cheap, and that is where people look longest. The final and the lead change use bigger line-up cards, but only two at a time: paint those on the result screen before.
3. **How.** `paintCard` (`src/design/identity/card/paintCard.ts`) already paints the full card for share images. It needs three additions: the lift ([lit cards](#lit-cards)), as an option that is off for share images; a painter for the line-up's `StepCard`, and name colours that use a picture fill (it only draws gradients now, and the name colour is part of what the shop sells). Animated frames and names become one still. Extend `card-art-fit-check` to compare painted and live cards.
4. **Size.** Paint at the size shown, at no more than 2x. Full cards: 432×648 for 3 to 8 players, 332×498 for 9 to 16. Line-up cards: about 170×176. The two for the final: 258×290. The two for the lead change: 272×284. That is about 13 MB for a room of 16, with the graphics copy on top.
5. **Hand over early.** Put all the pictures on the page, invisible, during room starting. Then the first draw happens there and not on the first walk-on.
6. **Light them with layers,** not `filter: brightness` (section 4). Sixteen filters changing at once is a cost of its own. Round 2's lift is in the picture already, so it adds nothing while cards move.
7. **The light rig** at half size, and stills at `arcadeReducedLevel()` 1 or more.
8. **Never wait.** If a picture isn't ready when its player is due, that player walks on as the plain card in their room colour with their name, and keeps it for the whole screen. Every time stays the same.
9. **Let go.** Drop the full cards when the round title starts. Keep the line-up pictures for Sealed.

**Proof before anything else in Prepare to Duel is built**

- The figures above are from the first set. Round 2's stage and lift have not been measured, so measure again before and after.
- Run `source/cost.ts` with the pictures in place. Target for 16 players: one in twenty no slower than 25 ms, which is the 2-player figure, and no frame over 50 ms.
- Then a test build with 16 made-up players, for Joe to try on a cheap Android. If it still stalls, use pairs of line-up cards with no full-size cards for 9 to 16. That changes the approved picture, so ask Joe first.

## 7. When the Captain's pictures are not loaded

Round 2 leaves the Captain, his timing and his pictures as they were. Only the stage and the two cards beside him changed.

**What ships.** His landing is 40 pictures at 30 a second (`source/captain/land-00.webp` to `land-39.webp`), rendered from the model the app already has, plus one still for the reflection. No 3D runs in the match.

- Most of each 800×800 picture is empty. Unpacked whole, the 40 come to about 102 MB; cropped to the part that is drawn they come to about 16 MB. So crop them and pack them into one sheet with a small list of positions, using a builder with `--check` like the other art. Draw them on one canvas, not as 40 page elements.
- As separate files they are about 1.0 MB. The 0.7 MB on the mockup page was low; measure the packed sheet.

**Loading**

| When | What |
| --- | --- |
| The round before the final, once its game is running | Download at low priority. Don't unpack it during play. |
| That round's reveal and result | Unpack it |
| The final's title, at 0 | Ready: he appears. Not ready: he doesn't |
| The final's intro | Let it go |

With Reduce Motion, load only the two stills. In a final you joined late or reloaded into, he will usually not be ready, and that is fine.

**The fallback**

- Decide once, at 0. If the sheet isn't unpacked by then, this phone uses the fallback for the whole 4 s. He never pops in halfway and nothing waits for him.
- **The same:** the 4,000 length, every time in 5.4, the words, both players' cards, the lights and every sound, including the drop and the landing. Other phones are not affected.
- **Different:** no Captain and no reflection. The beam strikes an empty floor at 820. The two cards move in to fill the space, using the positions and sizes from "Lights out" (0.27 of the width each side of the middle), and the same 15% larger as the final's own cards: 145 px wide, 120 on a 667 px tall phone.
- Closest film: [Lights out](assets/clips/final-A.mp4), with [8 players](assets/clips/final-A-8.mp4). It shows where the cards stand, but in the first set's dark look and with its own times: use 5.4's times, the round 2 stage and lit cards. The exact fallback has not been filmed.
- If the download fails, don't retry in that match. Record it as a missed load so we can see how often it happens, through `recordEvents` like other analytics.

## 8. Build order, checks and proof

**Order**

1. `momentLengths.ts`, the server and the TV, with today's screens still drawing and the values still at today's lengths. Then change the lengths with the screen that needs them.
2. The light rig with the stage as stills, the lifted card art, then the round title, final round and Blackout.
3. The card pictures, proved on a cheap Android (section 6), then Prepare to Duel and room starting.
4. Sealed and the lead change.
5. Match found and rank change.

**Checks that pin today's lengths.** Each of these needs Joe's yes on the exact old and new lines before it is changed:

- `duel-start-check` (6,000 and 3,000, and the room page's own source lines)
- `room-moments-check` (6,000 and 3,000; the final's parts end inside the title)
- `show-kit-check` (6,000, the voice at 2.0 s, the last result's 3,500, and source lines in the room page)
- `rooms-tv-fixes-check` (the TV's due time for each phase)
- `room-veto-check` (steps through both lengths), `room-continue-check` (Standings' timer) and `round-end-check` (the reveal's length)
- `moments-group1-check` and `moments-group2-check` (cue names in source files)
- `rated-server-check` and `reliability-rated-check` (when the first intro is due)

**New checks worth having**

- One table test for `momentLengths.ts`: every round of 3 to 12, first and short forms, and server, phone and TV giving the same answer.
- The lead-change function: sole, shared, three level, a shared leader pulling clear, placings, and a second change.
- The margin and gap words: total score and Placings rooms, one point, level, tie-break, shared, and a 2-player Placings room already won.
- The round title's last frame has no wall left in it.
- Sealed draws the same picture whatever the scores.
- Every short form ends exactly at its phase's end.

**Also run:** `theme-check`, `no-wrap-check`, `design-lint-check`, `battery-check`, `haptics-check`, `room-start-check`, `tv-check` and `rated-screens-check`. New screens go in their own `scripts/screens/` file. Compare each built screen with its round 2 strip at 375x667 and 390x844 and list every difference, as with any signed mockup.

**Not known yet:** nothing here has run on a phone, and no graphics time has been measured, for either set. Joe does the phone testing.
