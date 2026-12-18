# Wavefront · formation leaders (mockup, wavRev 19)

Mockups only: nothing here changes the game. Sheet: `sheet-390x844.png`; clip: `clip.mp4` (8 s); frames in `frames/`; picture checks in `checks.json`. Built by `source/games/wavefront.{node,page}.ts` from real seeded bot runs of today's sim (wavRev 18, deal seed 7), with the new layer drawn over them.

## Signature in one line

Every wave flies two squadrons, each led by a command ship: kill the leader first and its escorts drop their shields (Normal up) or stop diving (Easy).

## Today's problem

Today a wave is a wall of equal targets: you sweep left to right, grab pick-ups and dodge. The order you shoot in barely matters, so two good players differ mostly by dodging luck, and a loser can't name a decision they got wrong. The pick-ups (spread, shield, pierce) and the saucer bonus add a second way to score that isn't the wave.

## The rule, exactly (for a builder)

- **Squadrons.** At each wave's deal the server splits the formation into two halves by column (left three columns, right three). In each half the **leader** is the top-row non-armour ship nearest the half's middle; its **escorts** are the six non-armour ships of that half nearest to it. Leader and escort ids are stored in the dealt wave (not worked out live), so every device and the server replay agree.
- **Link.** While a leader flies, a beam joins it to each living escort.
- **Leader down (Normal, Hard, Expert):** all its escorts' shields drop on that tick. A shielded escort takes two single shots (the first cracks the shield, the second kills) or one heavy shot. Leaders themselves take one hit (two on Expert while their guard lives, see below).
- **Leader down (Easy):** no shields at all; instead a living leader sends one escort diving every dive period, and when the leader falls its escorts stop diving for the rest of the wave.
- **Hard:** as Normal, plus a living leader sends one shielded escort diving every dive period (today's dive path); leader down → shields drop and its dives stop.
- **Expert:** as Hard, plus one escort per squadron is a **guard**: while the guard flies the leader has a shield (two hits). Down the guard, then the leader.
- **Boss waves** (gunship, mothership) have no squadrons; boss parts score as below.
- **Heavy shot** is unchanged: hold to charge for 60 ticks (1 s), release for a piercing heavy bolt (3 damage). It is the one-shot answer to a shield.
- **Overcharge** is left exactly as it is (wavRev 17 window): not cut, not added to; decided later.

## What's telegraphed

- Leaders: magenta, 1.3× size, a pixel crown, a soft magenta glow; visible from the moment the wave forms.
- Links: dashed magenta beams leader → escorts that pulse; they snap on the leader's death.
- Shields: a ring of 12 magenta pixels around each shielded escort; a cracked shield shows gaps; a dropped shield shatters outwards.
- Divers (Easy/Hard): a red chevron above the escort for 30 ticks before it leaves the formation.
- Guard (Expert): a pixel dome over its leader linked to the guard.
- HUD: the old SHIELD chip becomes **LEADERS n/2** (leaders downed this wave).

## Controls

Unchanged: one thumb drags the ship along the bottom lane; it fires automatically; hold anywhere still (or a second thumb on the hold area) to charge a heavy shot, release to fire. All targets ≥ 44 px; no tilt.

## Joe's standard, point by point

- **Easy to learn, hard to master:** "shoot the pink one first" is one sentence. Mastery is lining up a lane to the leader through its escorts, and saving the heavy shot for it.
- **One defining mechanic:** leader-first order. Pick-ups and saucers are cut so nothing competes with it.
- **Skill not luck:** squadrons, leaders and guards are dealt from the room seed and identical for everyone; no drops or random pick-ups remain.
- **Harder levels add things:** Easy dives that stop; Normal shields; Hard shielded dives on command; Expert guards. Each is a new thing to read, not just a faster wave.
- **Satisfying to improve:** the snap of every beam and the shatter of six shields from one heavy shot is the payoff, and the score counts it.
- **Replayable:** each deal places leaders differently in the armour code, so the lane to them changes.
- **Visually distinctive yet Joulz:** same ship, sky, pixel HUD and palette; magenta is the only new colour, kept off gold (gold stays for reward).
- **Tense and competitive:** the heavy shot takes a second to charge under fire; spend it on a leader or keep it for a diver.
- **A loser can name their mistake:** "I shot the escorts first and they kept their shields", "I let the leader live and it kept sending divers", "I used the heavy shot on a crate". The loss frame spells out the first.

## Levels

| Level | Leaders | Leader down → | Escort shields | Dives | Extra | Lives |
|---|---|---|---|---|---|---|
| Easy | waves 1–5 (non-boss) | escorts stop diving | none | living leader sends 1 escort | slower fire (today's Easy) | 4 |
| Normal | waves 1–5 | shields drop | yes (2 hits) | none from squadrons | — | 3 |
| Hard | waves 1–5 | shields drop, dives stop | yes | living leader sends shielded escorts | today's Hard pace | 3 |
| Expert | waves 1–5 | shields drop, dives stop | yes | as Hard | guard shields each leader | 2 |

## 200 split (all counts the server makes from the replayed sim)

| Part | Max | The count | Full at |
|---|---|---|---|
| Hulls | 85 | enemy ships destroyed: fighters, carriers, gunship crates, divers (armour plates and boss parts excluded) | every hull the deal flies (Normal seed 7: 152); line by the standard helper's `stdLine` |
| Leaders before escorts | 45 | command ships destroyed while at least one of their escorts still flies | all leaders dealt (10 = 5 squadron waves × 2 on every level; 4.5 each) |
| Boss parts | 40 | gunship destroyed, mothership destroyed, cannons destroyed (up to 4), open cores hit (up to 2): 8 parts | 8 of 8 (5 each) |
| Lives | 30 | lives kept at the run's end | the level's lives (Easy 4, Normal 3, Hard 3, Expert 2) |
| **Total** | **200** | | |

No part is "planned" or "deliberate": each is a tally of sim events.

**How the mock's header scores are worked out.** Every new and level frame's header is this split, each part on the standard's straight line (floor of max × count ÷ full), from the counts that frame shows: hulls = the sim's `shapesDown` at that tick (+1 for each ship the scripted signature downs) of 152 (Easy's deal: 147); leaders before escorts = the count the frame implies (one per squadron in each wave already cleared on the near-perfect runs, 2 so far on the weak run); boss parts = the sim's gunship/mothership kills, cannons and cores at that tick; lives = lives in hand of the level's lives (the live form below). new-win is the perfect run its callouts state: 152/152, 10/10, 8/8, 3/3 = 200. Hard and Expert use Normal's 152 hulls as the deal's total (their bot runs end before wave 3, so the mock can't count their deal).

| Frame | Hulls | Leaders first | Boss parts | Lives | Score |
|---|---|---|---|---|---|
| new-play (wave 3) | 74/152 → 41 | 4 → 18 | 0 → 0 | 3/3 → 30 | 89 |
| new-signature (2.75 s) | 103/152 → 57 | 7 → 31 | 3 → 15 | 2/3 → 20 | 123 |
| new-win | 152/152 → 85 | 10 → 45 | 8 → 40 | 3/3 → 30 | 200 |
| new-loss (weak) | 114/152 → 63 | 2 → 9 | 2 → 10 | 0/3 → 0 | 82 |
| new-rival, you (near, wave 4) | 108/152 → 60 | 6 → 27 | 3 → 15 | 2/3 → 20 | 122 |
| new-rival, rival (weak, wave 4) | 102/152 → 57 | 2 → 9 | 2 → 10 | 1/3 → 10 | 86 |
| lv-easy | 105/147 → 60 | 7 → 31 | 3 → 15 | 4/4 → 30 | 136 |
| lv-normal | 135/152 → 75 | 9 → 40 | 3 → 15 | 2/3 → 20 | 150 |
| lv-hard | 44/152 → 24 | 2 → 9 | 0 → 0 | 3/3 → 30 | 63 |
| lv-expert | 48/152 → 26 | 2 → 9 | 0 → 0 | 1/2 → 15 | 50 |

The clip's score climbs from 119 (102 hulls, 6 leaders first, 3 boss parts, 2 lives) to 126 at its end as the leader (+1 leader first, +1 hull) and then each escort (+1 hull) go down.

## Stamp and proof

New stamp `wavRev 19` (above `WAV_REV_RETRO = 18`). Proof before it is dealt: per level, a seed is dealt only when the flawless bot held to human limits scores exactly 200 through the server replay (arcade-standard-check, the `scripts/arcade-standard/wavefront.ts` entry); the legacy replay fixtures prove every wavRev ≤ 18 round replays and scores exactly as before. Append the new self-replay entry at the end of the list.

## Multiplayer (race, ghost, live, Versus)

1. **Exact ghosts.** Squadrons, leaders, escorts and guards are fixed from the room seed when each wave is dealt and stored with it; shields, dives and drops then follow only from the sim and the player's own input log. A ghost replay of another player's run is therefore exact, frame for frame, and the server's replay scores it the same.
2. **A rival at a glance** (frame `new-rival`). Their ghost ship flies pale on your lane; their mini-view shows their wave, their leaders-first count as ten crowns (LEADERS 2/10, lit magenta), and their formation in miniature with each command ship still up or crossed out. You see at once whether they are clearing leaders first or grinding escorts.
3. **Every part ticks during play.** Hulls on each kill; leaders before escorts the moment a leader falls with an escort still flying; boss parts on each gunship, mothership, cannon and core. Lives kept is an end count, so its live form starts full (30) and drops by 30 ÷ the level's lives at each life lost; at the end it equals the end count. The race strip and the opponent's score move with every one.
4. **Versus hook (named only, not built): "Rally".** Downing a squadron leader before its escorts sends a rally to your rival, re-shielding the escorts of one of their squadrons.
5. **Pays off in the first 20 seconds.** Wave 1 already flies two squadrons: the first leader can fall within the first 10 seconds, and the first shields drop (and points tick) right then.

## Kept / cut / changed

- **Kept:** heavy shot (shown in the signature and clip); armour plates; gunship and mothership bosses; cannons and open cores (now scored inside boss parts); divers (now tied to leaders on Easy/Hard); the retro fleet layout, ship, sky, HUD and palette; Overcharge unchanged (not cut, not added to; decided later).
- **Cut:** spread pick-up; shield pick-up (the player's shield ring); pierce pick-up; the carriers' carried pick-ups and planned drops that fed them; saucers and the saucer part (30); the boss-speed part (10).
- **Changed:** core units line (130) → hulls (85); boss destroyed (20) + cannons & weak points (10) → boss parts (40); life penalty (−5 each) → lives kept (30); HUD SHIELD chip → LEADERS n/2; new: leaders, escort shields, links, guards.

## Risks

- Magenta crowns must stay clear of carrier green and fighter cyan at speed and on small phones; check on device.
- Shield rings on 30-ship waves add noise; the mock keeps them to 12 pixels, which may still be busy.
- Leaders must be stored in the dealt wave, not recomputed, or a formation change could pick a new leader (I hit exactly this while drawing).
- Hulls full at every hull needs the flawless bot to clear every ship on every seed; if a deal can't, a 3-in-4 line is the fallback.
- Expert guard plus shields may be too much for 60–120 s; tune by bot runs.

## Decisions taken

- One consequence per level: Easy = stop diving; Normal/Hard/Expert = shields drop (Hard and Expert also stop dives). Shields as the main rule because they make the order visible and countable.
- Two squadrons per wave (formation halves), leaders from wave 1 on every level.
- Leader = top-row ship nearest the half's middle; escorts = six nearest.
- Boss speed part dropped to fit Joe's four parts.
- Magenta for leaders, beams and shields.
- Overcharge left untouched.

## Joe's review (18 Dec 2026): signed off

Signed off as drawn. Answers:

- Shields from Normal up; Easy has stop-diving instead, as drawn.
- **Easy leaders from wave 1**; leaders in **magenta**; the **Expert guard kept**.
- As drawn: no boss-speed count inside boss parts; hulls full at every hull.
- Fixed after the review: the rival frame's caption on the sheet read "R / a" (the caption was a single string, so the
  sheet took its first two letters); it now reads in full, and the sheet page accepts either form.
- Versus hook names are placeholders. Overcharge is decided in the scoring pass.
- Builds come later, each proving 200 on every dealt deal through the server replay.
- Added after the review: the [375 × 667 sheet](sheet-375x667.png) (frames in `frames-375x667/`, checks in `checks-375x667.json`), the same runs laid out as the live stage lays them out on the smaller phone.

## today-play vs the real capture (`390x844-play-today`)

- Different moment: the real capture is the intro example at wave 1 with score 0; the mock is the near bot at wave 3, tick 1620, score 47.
- The mock's header (score bug and time bar) is redrawn by the kit, matching font (Archivo 800, 24 px, 120% width) and colours; the time bar length follows the run, not the capture.
- The game picture is today's renderer (`wavefrontArtGameFor(18)`) unchanged, so ship, fleet, sky and HUD chips are the same pixels.
