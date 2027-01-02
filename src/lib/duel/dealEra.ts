/**
 * The deal's eras in one place (B4, docs/audit-nov-2026/architecture.md). What a game deals today is the newest stamp
 * of every layer (generate.server.ts `generatePuzzle`, the arcade generators). Checks written for an older stamp ask
 * for the deal before a change; every such switch lives here, instead of a module-level `let` in each layer.
 *
 * The old `pinX(on)` functions stay as thin wrappers (same arguments, same return value, same text rebuild), so every
 * check keeps its effect. New code passes `DealOptions` instead (`withDealOptions`, or `generatePuzzle`'s third
 * argument), which sets the eras for one call and always restores them. `activeDealPins()` says whether anything is
 * pinned: with nothing pinned, the deal is the live one, and its stamps are `dealtSignature` (dealSignature.ts).
 *
 * Never set by app code, but for a room stored before an era, dealt inside `beforeEra`. Pure state; shared by phone and server.
 */
import { setCheckOverride } from "@/lib/checkOverride";
import { rebuildLiveRecords } from "./roundMax";

/**
 * Each era switch: on = deal as rooms did before that change. `texts`: the help and intro texts follow it, so a
 * change rebuilds them (roundMax.ts `rebuildLiveRecords`), as the old pin functions did.
 */
export const DEAL_PINS = {
  /** wordPlay/stamps.ts: the Word games before the gameplay build (22 Dec 2026). */
  preWordPlay: { texts: true },
  /** The first draft, bubbleRev 14 and inkRev 17. */
  strategyPreVisual: { texts: false },
  /** Coral Pop 13 and Rainbow Bridge 16, before the Strategy redesign. */
  strategyPreRedesign: { texts: false },
  /** standard/stamps.ts: the stamps before the puzzle scoring standard (27 Oct 2026). */
  preStandard: { texts: true },
  /** depthTopup.ts: the stamps before the puzzle top-up (26 Oct 2026). */
  preTopup: { texts: false },
  /** wordDepth.ts: the Word games before word depth (25 Oct 2026). */
  preDepth: { texts: false },
  /** tapLog.ts: Flash, Bang On and Ascend's tapRev before the depth stamps. */
  preDepthTapRev: { texts: false },
  /** numberDepth.ts: Number puzzles before depthRev 1 (puzzleScoreRev 3's 150 shape). */
  numberDepthOff: { texts: false },
  /** depth4/deal.server.ts: the Pattern / Logic games before depth batch 4. */
  depth4Off: { texts: false },
  /** d5Remodels.ts: Topsy-Turvy's bank and Jumbled tilesRev 2, before the D5 remodels. */
  d5LegacyDeal: { texts: false },
  /** phoneNotes.ts: the stamps before Joe's phone notes (27 Oct 2026). */
  prePhoneNotes: { texts: false },
  /** puzzleNotes.ts: Slider and Tally before Joe's puzzle notes (28 Oct 2026). */
  prePuzzleNotes: { texts: true },
  /** speedPipesNov7.ts: Flash, Bang On and Pipeline before the 7 Nov 2026 fix. */
  preNov7: { texts: true },
  /** parMoves.ts: Labyrinth, Topsy-Turvy and Skid before the puzzle batch (3 Nov 2026). */
  preParMoves: { texts: true },
  /** parMoves.ts: the puzzle batch's stamps, before the puzzle polish's stored par. */
  preParStrict: { texts: true },
  /** operatorGaps.ts: Operator's signs-only stamp, before gapsRev 1. */
  preOperatorGaps: { texts: true },
  /** partialCredit.ts: the stamps before the partial-credit fixes (7 Nov 2026). */
  prePartialCredit: { texts: true },
  /** wordNov7.ts: Interlock, Slider and Lookout before the Word scoring fix (7 Nov 2026). */
  preWordNov7: { texts: true },
  /** logicOverhaul2.ts: Trail depthRev 2 and Regions fillominoRev 1, before the Logic overhaul (15 Nov 2026). */
  preLogic2: { texts: true },
  /** arcade.server.ts: Free Cell 4, Summit 2, Thirteen 1, before the card games' share fix. */
  cardsPreShare: { texts: false },
  /** arcade.server.ts: Rainbow Bridge inkRev 12. */
  inkPreClover: { texts: false },
  /** arcade.server.ts: Rainbow Bridge inkRev 13 on any seed. */
  inkPreBig: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 13, before the fuel meter. */
  orbitPreFuel: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 14, before grace (the Action overhaul, 15 Nov 2026). */
  orbitPreGrace: { texts: false },
  /** arcade.server.ts: High Rise skylineRev 10, before lives (the Action overhaul, 15 Nov 2026). */
  skylinePreLives: { texts: false },
  /** arcade.server.ts: Grappler's bank courses, before the assault course. */
  swingPreAssault: { texts: false },
  /** arcade.server.ts: Grappler swingRev 14. */
  swingPreRework: { texts: false },
  /** arcade.server.ts: Grappler swingRev 15. */
  swingPreDark: { texts: false },
  /** arcade.server.ts: Grappler swingRev 16. */
  swingPreSlide: { texts: false },
  /** arcade.server.ts: Grappler swingRev 17, before the bigger hero (the Action overhaul's stage 2, 15 Nov 2026). */
  swingPreBig: { texts: false },
  /** arcade.server.ts: Minefield minesRev 1 (25 mines), before it moved to Logic (13 Nov 2026). */
  minesPreLogic: { texts: false },
  /** notesFree.ts: Mosaic, Tents, Lamplighter, Loopline and Island Link before notes stopped counting (15 Nov 2026). */
  preNotesFree: { texts: false },
  /** gameReviewNov15.ts: Brimful measureRev 3, before the game review fixes (15 Nov 2026). */
  preGameReviewNov15: { texts: false },
  /** logicOverhaul1.ts: Polypotions tubesRev 2, before the Logic overhaul's refunding Undo (15 Nov 2026). */
  preLogicOverhaul1: { texts: true },
  /** numberOverhaul.ts: Counterweight balanceRev 3, Operator gapsRev 1, Checkout checkoutRev 2 and Kakuro kakuroRev 1,
   * before the Number overhaul (15 Nov 2026). */
  preNumberOverhaul: { texts: true },
  /** balanceLevels.ts: Counterweight's Normal as today's game (balanceRev 4), before its levels (15 Nov 2026). */
  preBalanceLevels: { texts: false },
  /** measureLevels.ts: Brimful's Normal as today's game (measureRev 4), before its levels (15 Nov 2026). */
  preMeasureLevels: { texts: false },
  /** numberLevels.ts: Checkout's Normal as today's game (checkoutRev 3), before its levels (15 Nov 2026). */
  preCheckoutLevels: { texts: false },
  /** numberLevels.ts: Kakuro's Normal as today's game (kakuroRev 2), before its levels (15 Nov 2026). */
  preKakuroLevels: { texts: false },
  /** patternNov15.ts: the eight Pattern games before the Pattern overhaul (15 Nov 2026). */
  prePatternNov15: { texts: true },
  /** wordOverhaul.ts: Nucleus, Slider, Lookout, Roundabout and Cryptogrid before the Word overhaul (15 Nov 2026). */
  preWordOverhaul: { texts: true },
  /** attentionOverhaul.ts: Double Take spotRev 3, Tally countRev 6, Matchmaker pairRev 3, before the Attention overhaul. */
  preAttentionOverhaul: { texts: true },
  /** speedOverhaul.ts: Tenfall tenRev 5 and Pull! clayRev 9, before the Speed overhaul (15 Nov 2026). */
  preSpeedOverhaul: { texts: true },
  /** arcade.server.ts: the Retro games' stamps before the Retro overhaul (15 Nov 2026): Tempo beatRev 11, Rally rallyRev 12, Fission burstRev 11, Pinball pinRev 6, Meteor snakeRev 12, Breaker brkRev 11, Wavefront wavRev 13. */
  preRetro: { texts: false },
  /** arcade.server.ts: Roofbound flipRev 12, before the Action overhaul's grace (15 Nov 2026). */
  flipPreGrace: { texts: false },
  /** arcade.server.ts: Moon Climb ricoRev 8 and before, before the race to the summit (ricoRev 9, 22 Dec 2026). */
  ricoPreRace: { texts: false },
  /** arcade.server.ts: Moon Climb ricoRev 3, before the bigger ninja (the Action overhaul's stage 2, 15 Nov 2026). */
  ricoPreBig: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 15, before the bigger planets (the Action overhaul's stage 3, 15 Nov 2026). */
  orbitPreBig: { texts: false },
  /** arcade.server.ts: Iron Wall bastionRev 3, before the levels (the Action overhaul, 15 Nov 2026). */
  bastionPreLevels: { texts: false },
  /** arcade.server.ts: Coral Pop bubbleRev 11, before the Strategy overhaul's fast shot (15 Nov 2026). */
  bubblePreFast: { texts: false },
  /** arcade.server.ts: Rainbow Bridge inkRev 14 from its deal, before the Strategy overhaul's pot placements (15 Nov 2026). */
  inkPreHills: { texts: false },
  /** arcade.server.ts: Gemstone matchupRev 12, before two-hit ice and the levels (15 Nov 2026). */
  matchupPreIce2: { texts: false },
  /** sports.server.ts: Crazy Golf golfRev 2's bank courses, before the overhaul's hole bank (15 Nov 2026). */
  minigolfPreCourse: { texts: false },
  /** sports.server.ts: Home Run homerunRev 4 and Top Bins freekickRev 4, before their overhaul (15 Nov 2026). */
  sportsPreOverhaul: { texts: false },
  /** sports.server.ts: Apex racingRev 3 (one circuit), before the Sports overhaul's three circuits (15 Nov 2026). */
  racingPreCircuits: { texts: false },
  /** pyramidPartial.ts: Integer Pyramid depthRev 2, before its stone-by-stone unfinished credit (D2, 22 Nov 2026). */
  prePyramidPartial: { texts: true },
  /** ballparkBullseyes.ts: Ballpark depthRev 2, before a bullseye was worth 3 (D2, 22 Nov 2026). */
  preBallparkBullseyes: { texts: true },
  /** topsyLine.ts: Topsy-Turvy gravityRev 8 on Normal (full speed by 32 s), before the D4 Normal stamp (22 Nov 2026). */
  preTopsyLine: { texts: true },
  /** d3Normal.ts: Flash tapRev 7, Bonk whackRev 4, Pull! clayRev 10, the Chain's and Tenfall's stamps before D3's
   * Normal scoring stamps (22 Nov 2026). */
  preD3Speed: { texts: true },
  /** d3Attention.ts: Labyrinth mazeRev 5, before D3's Normal scoring stamp (speed full by 34 s; 22 Nov 2026). */
  preD3Maze: { texts: true },
  /** numberGameplay.ts: Exact, Counterweight, Integer Pyramid, Checkout, Ballpark and Kakuro before the agreed gameplay
   * (22 Dec 2026, docs/gameplay/). */
  preNumberDec22: { texts: true },
  /** wordStar.ts: Nucleus wordsmithRev 5, Forage wordHuntRev 4 and Roundabout wheelRev 5, before the D1 refit (21 Nov 2026). */
  preWordStar: { texts: true },
  /** arcade.server.ts: Moon Climb ricoRev 4 (the 34 × 68 ninja), before the 30 × 60 one (D5, 22 Nov 2026). */
  ricoPreMid: { texts: false },
  /** arcade.server.ts: Fission burstRev 13 (bigger atoms), before burstRev 14's middle atoms (D5, 22 Nov 2026). */
  burstPreSmall: { texts: false },
  /** arcade.server.ts: Wavefront wavRev 15 from its own deal, before the wider formation (D5, 22 Nov 2026). */
  wavPreWide: { texts: false },
  /** arcade.server.ts: High Rise skylineRev 11, before skylineRev 12's lower full lines (D5 item I5, 22 Nov 2026). */
  skylinePreCount: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 16 at every level, before the lost flight (D5 item H4, 22 Nov 2026). */
  orbitPreLost: { texts: false },
  /** arcade.server.ts: Iron Wall bastionRev 4 (Easy, Normal, Hard) and 3 (Expert), before the ladder (D5, 23 Nov 2026). */
  bastionPreLadder: { texts: false },
  /** arcade.server.ts: Tempo beatRev 12 (any seed, every level), before beatRev 13's lanes and lower full lines (D5's ladder, 23 Nov 2026). */
  beatPreLanes: { texts: false },
  /** arcade.server.ts: Blockzone's levels on blockfallRev 2 from Normal's deal, before blockfallRev 3's level deals (D5's ladder, 23 Nov 2026). */
  blockfallPreLevels: { texts: false },
  /** hover.server.ts: Hover hoverRev 11 (a random seed), before hoverRev 12's fitted lines and gap ladder (D5, 23 Nov 2026). */
  hoverPreFit: { texts: false },
  /** arcade.server.ts: Grappler swingRev 18 at every level, before the ladder (swingRev 19, D5, 23 Nov 2026). */
  swingPreLadder: { texts: false },
  /** arcade.server.ts: Meteor snakeRev 15 at every level, before D5's ladder (snakeRev 16's lines and rocks, 23 Nov 2026). */
  snakePreLadder: { texts: false },
  /** arcade.server.ts: Rally rallyRev 13 at every level, before D5's ladder (rallyRev 14's paddles and lines, 23 Nov 2026). */
  rallyPreLadder: { texts: false },
  /** arcade.server.ts: Breaker brkRev 12 at every level, before brkRev 13's ladder (D5, 23 Nov 2026). */
  breakerPreLadder: { texts: false },
  /** arcade.server.ts: Breaker brkRev 13 at every level, before brkRev 14's Overcharge (lane C, 29 Nov 2026). */
  breakerPreOvercharge: { texts: false },
  /** arcade.server.ts: Gemstone matchupRev 14 at every level, before matchupRev 15's Overcharge (lane C, 29 Nov 2026). */
  matchupPreOvercharge: { texts: false },
  /** arcade.server.ts: Gemstone matchupRev 15 (any seed) at every level, before matchupRev 16's planned refills (22 Dec 2026). */
  matchupPreRefill: { texts: false },
  /** arcade.server.ts: Coral Pop bubbleRev 15 at every level, before bubbleRev 16's coral roots (22 Dec 2026). */
  bubblePreRoots: { texts: false },
  /** arcade.server.ts: Coral Pop bubbleRev 16 at every level, before bubbleRev 17's earned shots and swinging roots (2 Jan 2027). */
  bubblePreShots: { texts: false },
  /** arcade.server.ts: Rainbow Bridge inkRev 18 at every level, before inkRev 19's flexible ink (22 Dec 2026). */
  inkPreFlex: { texts: false },
  outpostPreCrossing: { texts: false },
  /** arcade.server.ts: Outpost outpostRev 2 (The Crossing) at every level, before outpostRev 3's forked valleys (2 Jan 2027). */
  outpostPreValleys: { texts: false },
  /** arcade.server.ts: High Rise skylineRev 12 at every level, before skylineRev 13's Overcharge (lane C, 29 Nov 2026). */
  skylinePreOvercharge: { texts: false },
  /** sports.server.ts: Ringer alleyRollRev 2 (any seed, Normal only), before the comeback's alleyRollRev 3 (18 Dec 2026). */
  alleyRollPreComeback: { texts: false },
  /** sports.server.ts and the other Sports deals: the 12 Arcade · Sports games' stamps before the agreed gameplay (22 Dec 2026, docs/gameplay/README.md). */
  sportsPreGameplay: { texts: false },
  /** downhill.server.ts and the other Sports deals: Downhill, Swish, Top Bins and Curl Champ before the natural controls (23 Dec 2026). */
  sportsPreControls: { texts: false },
  /** arcade.server.ts: Swish binRev 9 (any seed, Normal only), before the comeback's binRev 10 (18 Dec 2026). */
  binTossPreComeback: { texts: false },
  /** arcade.server.ts: Flightpath bullRev 9 (the darts stall), before the comeback's bullRev 10 (archery, 18 Dec 2026). */
  bullseyePreComeback: { texts: false },
  /** arcade.server.ts: Swerve unstamped (the five-lane runner), before the comeback's swerveRev 2 (the rock field, 18 Dec 2026). */
  swervePreComeback: { texts: false },
  /** arcade.server.ts: Swerve on swerveRev 3 (the busy field), before the Lance's own input and the final storm (swerveRev 4, 22 Dec 2026). */
  swervePreLance: { texts: false },
  /** arcade.server.ts: Swerve on swerveRev 4 (its own Fire button), before the gun that fires by itself (swerveRev 5, 26 Dec 2026). */
  swervePreAuto: { texts: false },
  /** arcade.server.ts: Swerve on swerveRev 5 (the rock field and the gun), before the space race (swerveRev 6, 31 Dec 2026). */
  swervePreRace: { texts: false },
  /** arcade.server.ts: Swerve on swerveRev 6 (the space race as first built), before it could be read and was tuned again (swerveRev 7, 2 Jan 2027). */
  swervePreSight: { texts: false },
  /** arcade.server.ts: Swerve on swerveRev 7 (the race made readable), before its levels really differed (swerveRev 8, 2 Jan 2027). */
  swervePreLevels: { texts: false },
  /** arcade.server.ts: Vertigo on vertigoRev 1, before the race (split routes, recovery, finish and speed; vertigoRev 2, 22 Dec 2026). */
  vertigoPreRace: { texts: false },
  /** arcade.server.ts: Vertigo on vertigoRev 2, before drag from anywhere (vertigoRev 3, 23 Dec 2026). */
  vertigoPreDrag: { texts: false },
  /** arcade.server.ts: Vertigo on vertigoRev 3, before the rolling race (vertigoRev 4, 31 Dec 2026). */
  vertigoPreRoll: { texts: false },
  /** arcade.server.ts: Vertigo vertigoRev 4, before its levels really differed (vertigoRev 5, 2 Jan 2027). */
  vertigoPreLevels: { texts: false },
  /** arcade.server.ts: High Rise on skylineRev 14, before the planned pairs (skylineRev 15, 22 Dec 2026). */
  skylinePrePairs: { texts: false },
  /** arcade.server.ts: High Rise on skylineRev 15 (the planned pairs), before the thrown floor (skylineRev 16, 1 Jan 2027). */
  skylinePreThrow: { texts: false },
  /** arcade.server.ts: Iron Wall on bastionRev 7, before River Valley (bastionRev 8, 22 Dec 2026). */
  bastionPreValley: { texts: false },
  /** arcade.server.ts: Night Shift on shiftRev 1, before the bank heist (22 Dec 2026). */
  shiftPreHeist: { texts: false },
  /** arcade.server.ts: Meteor snakeRev 16 at every level, before snakeRev 17's Overcharge (stage 12 O1, 3 Dec 2026). */
  snakePreOvercharge: { texts: false },
  /** arcade.server.ts: Blockzone blockfallRev 2 (Normal) and 3 (levels), before blockfallRev 4's Overcharge (stage 12 O1). */
  blockfallPreOvercharge: { texts: false },
  /** hover.server.ts: Hover hoverRev 12, before hoverRev 13's Overcharge (stage 12 O1). */
  hoverPreOvercharge: { texts: false },
  /** Restore the burstRev 15 deal and seed selection before the gallery redesign. */
  burstPreRedesign: { texts: false },
  /** Restore the original snap-compatible Fission input contract. */
  burstPreDirectional: { texts: false },
  /** arcade.server.ts: Fission burstRev 17 at every level, before burstRev 18's fusions (the gameplay build, 22 Dec 2026). */
  burstPreFusion: { texts: false },
  /** arcade.server.ts: Fission burstRev 14, before burstRev 15's Overcharge (stage 12 O1). */
  burstPreOvercharge: { texts: false },
  /** Restore the wavRev 17 deal and seed selection before the gallery redesign. */
  wavPreRedesign: { texts: false },
  /** arcade.server.ts: Rally rallyRev 16 at every level, before rallyRev 17's setups and finishes (the gameplay build, 22 Dec 2026). */
  rallyPreAttack: { texts: false },
  /** arcade.server.ts: Wavefront wavRev 18 at every level, before wavRev 19's linked leaders (the gameplay build, 22 Dec 2026). */
  wavPreFleet: { texts: false },
  /** arcade.server.ts: Wavefront wavRev 16, before wavRev 17's Overcharge (stage 12 O1). */
  wavPreOvercharge: { texts: false },
  /** arcade.server.ts: Pinball pinRev 11 at every level, before pinRev 12's taller table (22 Dec 2026). */
  pinballPreTall: { texts: false },
  /** arcade.server.ts: Pinball pinRev 12 at every level, before pinRev 13's plunger (23 Dec 2026). */
  pinballPrePlunger: { texts: false },
  /** arcade.server.ts: Pinball pinRev 10 at every level, before pinRev 11's calls (the gameplay build, 22 Dec 2026). */
  pinballPreCalls: { texts: false },
  /** arcade.server.ts: Pinball pinRev 9 at every level, before pinRev 10's Overcharge (stage 12 O2, 4 Dec 2026). */
  pinballPreOvercharge: { texts: false },
  /** arcade.server.ts: Rally rallyRev 14 at every level, before rallyRev 15's Overcharge (stage 12 O2, 4 Dec 2026). */
  rallyPreOvercharge: { texts: false },
  /** arcade.server.ts: Tempo beatRev 13 at every level, before beatRev 14's Overcharge (stage 12 O2, 4 Dec 2026). */
  beatPreOvercharge: { texts: false },
  /** arcade.server.ts: Rally rallyRev 15 at every level, before rallyRev 16's placement scoring (the Retro redesign, 18 Dec 2026). */
  rallyPreRedesign: { texts: false },
  /** arcade.server.ts: Tempo beatRev 14 at every level, before beatRev 15's Perfect streak worth 25 (the Retro redesign, 18 Dec 2026). */
  beatPreRedesign: { texts: false },
  /** arcade.server.ts: Tempo beatRev 15 at every level, before beatRev 16's tracks and choices (the gameplay build, 22 Dec 2026). */
  beatPreSong: { texts: false },
  /** arcade.server.ts: Spacewalk crossRev 17 at every level, before crossRev 18's cargo run (the gameplay build, 22 Dec 2026). */
  crossPreCargo: { texts: false },
  /** arcade.server.ts: Spacewalk crossRev 18, the 90 s cargo run, before crossRev 19's timetable (26 Dec 2026). */
  crossPreTimetable: { texts: false },
  /** Restore the original Fast awards on the same revision 16 deal bank. */
  crossPreFast: { texts: false },
  /** Restore the crossRev 15 deal and seed selection before the gallery redesign. */
  crossPreRedesign: { texts: false },
  /** arcade.server.ts: Spacewalk crossRev 13 (Normal) and 14 (levels), before crossRev 15's Overcharge (stage 12 O2, 4 Dec 2026). */
  crossPreOvercharge: { texts: false },
  /** arcade.server.ts: Moon Climb ricoRev 5 at every level, before ricoRev 6's Overcharge (stage 12 O3, 4 Dec 2026). */
  ricoPreOvercharge: { texts: false },
  /** arcade.server.ts: Iron Wall bastionRev 5 at every level, before bastionRev 6's Overcharge (stage 12 O3, 4 Dec 2026). */
  bastionPreOvercharge: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 17 at every level, before orbitRev 18's Overcharge (stage 12 O3, 4 Dec 2026). */
  orbitPreOvercharge: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 18 at every level, before orbitRev 19 took SET CHECKPOINT away (the Action redesign build, 18 Dec 2026). */
  orbitPreChase: { texts: false },
  /** arcade.server.ts: Tilt tiltRev 13 at every level, before tiltRev 14 leaned the disc (the Strategy redesign build, 18 Dec 2026). */
  tiltPreLean: { texts: false },
  /** arcade.server.ts: Tilt tiltRev 14 at every level, before tiltRev 15's pressure plates (22 Dec 2026). */
  tiltPrePlates: { texts: false },
  /** arcade.server.ts: Iron Wall bastionRev 6 at every level, before bastionRev 7's larger far tanks (the Action redesign review, 18 Dec 2026). */
  bastionPreBig: { texts: false },
  /** arcade.server.ts: Coral Pop bubbleRev 12 at every level, before bubbleRev 13's Overcharge (stage 12 O3, 4 Dec 2026). */
  bubblePreOvercharge: { texts: false },
  /** arcade.server.ts: Ball Tracker btRev 9 at every level, before btRev 10's Overcharge (stage 12 O3, 4 Dec 2026). */
  balltrackPreOvercharge: { texts: false },
  /** arcade.server.ts: Mahjong mahjongRev 2 (Normal) and 3 (levels), before mahjongRev 4's Overcharge (stage 12 O4, 4 Dec 2026). */
  mahjongPreOvercharge: { texts: false },
  /** arcade.server.ts: Summit tripeaksRev 4 at every level, before tripeaksRev 5's Overcharge (stage 12 O4, 4 Dec 2026). */
  tripeaksPreOvercharge: { texts: false },
  /** arcade.server.ts: Thirteen pyramidRev 4 at every level, before pyramidRev 5's Overcharge (stage 12 O4, 4 Dec 2026). */
  pyramidPreOvercharge: { texts: false },
  /** Pull! clayRev 11 at every level, before clayRev 12's Overcharge (stage 12 O4, 4 Dec 2026). */
  clayPreOvercharge: { texts: false },
  /** Bonk whackRev 5 at every level, before whackRev 6's Overcharge (stage 12 O4, 4 Dec 2026). */
  whackPreOvercharge: { texts: false },
  /** arcade.server.ts: Pinball pinRev 8 at every level, before pinRev 9's ladder (D5, 23 Nov 2026). */
  pinballPreLadder: { texts: false },
  /** arcade.server.ts: Roofbound flipRev 13 at Easy, Hard and Expert, before the running-speed ladder (D5, 23 Nov 2026). */
  flipPreLadder: { texts: false },
  /** arcade.server.ts: Five Hands fiveHandsRev 3, before D6's Normal scoring stamp (200 at 128 hand points, 22 Nov 2026). */
  fivehandsPre128: { texts: true },
  /** sports.server.ts: Cue Ball poolRev 4, before D6's Normal scoring stamp (Speed from the fifth pot, 22 Nov 2026). */
  poolPreFifth: { texts: false },
  /** arcade.server.ts: Tilt tiltRev 12 (four mazes), before D6's Normal scoring stamp (three mazes, 22 Nov 2026). */
  tiltPreThree: { texts: true },
  /** arcade.server.ts: Free Cell freecellRev 5, before D6's Normal scoring stamp (par full within an eighth over par). */
  freecellPrePar98: { texts: true },
  /** arcade.server.ts: Summit tripeaksRev 3, before D6's Normal scoring stamp (run, stock par and speed within reach). */
  tripeaksPreEase: { texts: true },
  /** sports.server.ts: Apex racingRev 4, before D6's Normal scoring stamp (pace and clean sectors within reach). */
  racingPreFive: { texts: true },
  /** arcade.server.ts: Thirteen pyramidRev 3, before D6's Normal scoring stamp (Speed full by 22 s, 23 Nov 2026). */
  pyramidPreSpeed22: { texts: false },
  /** arcade.server.ts: Gemstone matchupRev 13, before D6's matchupRev 14 (Normal's parts, the colours lever, 23 Nov 2026). */
  matchupPreD6: { texts: false },
  /** ballTrack.server.ts: Ball Tracker btRev 8, before D6's btRev 9 (each part full where the realistic elite fills it, 27 Nov 2026). */
  balltrackPreD6: { texts: true },
  /** arcade.server.ts: Rainbow Bridge inkRev 15, before D6's inkRev 16 (each part full where the realistic elite fills it, 27 Nov 2026). */
  inkPreD6: { texts: true },
  /** sports.server.ts: Crazy Golf golfRev 3, before D6's golfRev 4 (each part full where the realistic elite fills it, 27 Nov 2026). */
  minigolfPreD6: { texts: true },
  /** sports.server.ts: Crazy Golf golfRev 4, before golfRev 5 (the signed Sports redesign: elite pars, landing pads, Dec 2026). */
  minigolfPreSig: { texts: true },
  /**
   * sports.server.ts: Crazy Golf on golfRev 5 (four parts, golfRev 5's hole bank), before golfRev 6 (22 Dec 2026, the
   * agreed gameplay decisions: 24 a hole and 16 for its target). Checks written for golfRev 5 pin it.
   */
  minigolfPreAgreed: { texts: true },
  /**
   * sports.server.ts generateMinigolf: Crazy Golf golfRev 6 (the ball leaves as the stroke is let go), before golfRev 7
   * (23 Dec 2026, a club strikes it 0.1 s later). Checks written for golfRev 6 pin it; every earlier golf pin wins over it.
   */
  minigolfPreClub: { texts: true },
  /**
   * sports.server.ts generatePuckRush: Puck Rush puckRev 1, before puckRev 2 (22 Dec 2026, the agreed gameplay decisions:
   * goals 150, accuracy by progress 30, speed 20; the pillar and the bar taught apart on Normal). puckrush-check pins it.
   */
  puckrushPreAgreed: { texts: true },
  /**
   * sports.server.ts generatePuckRush: Puck Rush puckRev 2 (pull back and let go), before puckRev 3 (23 Dec 2026, the stick
   * that follows the thumb). Checks written for puckRev 2 pin it; puckrushPreAgreed (puckRev 1) wins over it.
   */
  puckrushPreStick: { texts: true },
  /**
   * sports.server.ts generateRacing: Apex racingRev 5, before racingRev 6 (22 Dec 2026, the agreed gameplay decisions: ranked
   * by finish time, push-to-pass, a lane on each circuit). Checks written for racingRev 5 pin it.
   */
  racingPreAgreed: { texts: true },
  /** sports.server.ts: Cue Ball poolRev 5, before poolRev 6 (the signed Sports redesign: fouls −5, position zones, Dec 2026). */
  poolPreZones: { texts: true },
  /** sports.server.ts: Cue Ball poolRev 6, before poolRev 7 (the gallery's bigger ball, Joe's round-2 review, 19 Dec 2026). */
  poolPreBigBall: { texts: false },
  /**
   * slipstream.server.ts: Slipstream slipstreamRev 1, before slipstreamRev 2 (22 Dec 2026, the agreed gameplay decisions:
   * ranked by finish time, Normal's energy on Hard and Expert). Checks written for slipstreamRev 1 pin it.
   */
  slipstreamPreAgreed: { texts: true },
  /** Slipstream rev 2 and its timed exit instructions, before the full-height dive. */
  slipstreamPreDive: { texts: true },
  /**
   * sports.server.ts: Cue Ball poolRev 7, before poolRev 8 (22 Dec 2026, the agreed gameplay decisions: position by the next
   * clear pot, no zones, no run of pots, a bank a level). Checks written for poolRev 7 pin it; poolPreBigBall implies it.
   */
  poolPreAgreed: { texts: true },
  /**
   * sports.server.ts: Cue Ball poolRev 8, before poolRev 9 (23 Dec 2026, the one cue action; the table, its physics and its
   * layouts are poolRev 8's). Checks written for poolRev 8 pin it; the older pool pins win over it.
   */
  poolPreCue: { texts: true },
  /** sports.server.ts: Curl Champ curlRev 4's banks (Normal curlingBankV4, the levels curlingLevelBanks), before curlRev 5 (the signed Sports redesign, Dec 2026). */
  curlingPreRedesign: { texts: false },
  /**
   * D6's sixteen games' level deals (23 Nov 2026): every level deal as on main 7e25a4d0, before D6's levels (Five Hands
   * fiveHandsRev 3's levels on any seed, …). Checks written for the levels before pin it.
   */
  d6PreLevels: { texts: false },
  freecellPreTable: { texts: true },
  tripeaksPreTable: { texts: true },
  tripeaksPreStock: { texts: true },
  /** arcade.server.ts: Summit tripeaksRev 7, before tripeaksRev 8 (the park, 22 Dec 2026, docs/gameplay/games/tripeaks.md). */
  tripeaksPrePark: { texts: true },
  mahjongPreTurtle: { texts: true },
  /** arcade.server.ts: Mahjong mahjongRev 5, before mahjongRev 6 (keystones and bridges, 22 Dec 2026, docs/gameplay/games/mahjong.md). */
  mahjongPreBridges: { texts: true },
  /** attentionRedesign.ts: the Attention games before the redesign (14 Dec 2026): Matchmaker pairRev 4, … */
  preAttentionRedesign: { texts: true },
  /** attentionPlay/: the seven Attention games before the agreed gameplay build (22 Dec 2026): Double Take spotRev 5, … */
  preAttentionPlay: { texts: true },
  swingPreLight: { texts: false },
  ricoPreVines: { texts: false },
  /** The original vine controls and atomic tower proofs (ricoRev 7). */
  ricoPreGestures: { texts: false },
  skylinePreGold: { texts: false },
  flipPreCorridor: { texts: false },
  /** arcade.server.ts: Roofbound flipRev 15 and before, before the cave of forty gates (flipRev 16, 22 Dec 2026). */
  flipPreCave: { texts: false },
  /** arcade.server.ts: Roofbound flipRev 16, before the paired gates (flipRev 17, 26 Dec 2026). */
  flipPrePairs: { texts: false },
  /** arcade.server.ts: Roofbound flipRev 18 (the cave of gates that stands still), before the lava sprint (flipRev 19, 1 Jan 2027). */
  flipPreRace: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 19 and before, before the race to the sun (orbitRev 20, 22 Dec 2026). */
  orbitPreRace: { texts: false },
  /** arcade.server.ts: Orbit orbitRev 20, before the bigger craft (orbitRev 21, 24 Dec 2026). */
  orbitPreCraft: { texts: false },
  /** arcade.server.ts: Grappler swingRev 20 and before, before the race through the jungle (swingRev 21, 22 Dec 2026). */
  swingPreRace: { texts: false },
  /** arcade.server.ts: Grappler swingRev 23 and before (the jungle), before the race through the forest (swingRev 24, 2 Jan 2027). */
  swingPreForest: { texts: false },
  /** arcade.server.ts: Grappler swingRev 21, before the bigger Captain (swingRev 22, 24 Dec 2026). */
  swingPreHero: { texts: false },
  /** arcade.server.ts: Moon Climb ricoRev 9, before the bigger Captain (ricoRev 10, 24 Dec 2026). */
  ricoPreHero: { texts: false },
  hoverPreZoom: { texts: false },
  breakerPreSmooth: { texts: false },
  blockfallPreChain: { texts: false },
  /** patternDec14.ts: the Pattern games before the Pattern redesign (14 Dec 2026, gallery #720). */
  prePatternDec14: { texts: true },
  /** patternDec22.ts: the twelve Pattern games before the agreed gameplay of 22 Dec 2026 (docs/gameplay/). */
  prePatternDec22: { texts: true },
  /** numberRedesign.ts: the Number games before the redesign (14 Dec 2026): Exact without its par stamp, and so on. */
  preNumberRedesign: { texts: true },
  /**
   * speedRedesign.ts: the Speed games' stamps before the Speed redesign (14 Dec 2026, Joe's gallery #718): Flash
   * tapRev 8 and the others' stamps before it. Checks written for the stamps before pin it.
   */
  speedPreRedesign: { texts: true },
  /**
   * speedGameplay.ts: the Speed games' stamps before the agreed gameplay changes of 22 Dec 2026 (docs/gameplay/). Checks
   * written for the stamps before pin it.
   */
  speedPreAgreed: { texts: true },
  /** clayDeal.server.ts: Pull! clayRev 14 at every level, before clayRev 15's bigger clays and gulls (24 Dec 2026). */
  clayPreBody: { texts: false },
  /** wordRedesign.ts: the Word games before Joe's redesign of 14 Dec 2026 (Strikeout strikeoutRev 7, …). */
  preWordRedesign: { texts: true },
  /** regionsSizes.ts: Regions fillominoRev 2, before every region size was given (the Logic redesign, 14 Dec 2026). */
  preRegionsGiven: { texts: true },
  /** towerScatter.ts: Hanoi before towerRev 2's scattered start on four posts (the Logic redesign, 14 Dec 2026). */
  preTowerScatter: { texts: true },
  /** floodWide.ts: Colour Flood's boards before the redesign's 10-wide boards (floodWideRev 1, 14 Dec 2026). */
  floodPreWide: { texts: true },
  /** Colour Flood and Mosaic before the full-duration input window. */
  preLogicDeadline: { texts: false },
  /** killerSudoku.ts: Box Six sudokuRev 1, before it became Killer Sudoku (the Logic redesign, 14 Dec 2026). */
  preKiller: { texts: true },
  /**
   * ballTrack.server.ts: Ball Tracker as the arcade marble run (btRev 10 and before), before it came back as a Logic
   * puzzle on btRev 11 (comebacks build 2, 18 Dec 2026). Checks written for the arcade stamps pin it.
   */
  balltrackPreLogic: { texts: true },
  /**
   * ringsGear.server.ts: Turntable as five concentric rings and a link legend (ringsRev 4 and before), before it came
   * back as a gear train on ringsRev 5 (comebacks build 2, 18 Dec 2026). Checks written for the older stamps pin it.
   */
  ringsPreGears: { texts: true },
  /**
   * sports.server.ts: Top Bins on freekickRev 6 / 7 (the layered free kick and its levels), before it came back on
   * freekickRev 8 (comebacks build 2, 18 Dec 2026: the drawn path, the reading keeper, the short pass). Checks written
   * for the older stamps pin it.
   */
  freekickPreV8: { texts: true },
  /**
   * sports.server.ts: Home Run on homerunRev 5 / 6 (the innings and D6's levels), before it came back on homerunRev 7
   * (comebacks build 2, 18 Dec 2026: the grown ball, the shifts and lit gaps, five parts). Checks written for the older
   * stamps pin it.
   */
  homerunPreV7: { texts: true },
  /**
   * logicDec22/ (docs/gameplay "Puzzles · Logic", 22 Dec 2026): the Logic games before their agreed gameplay changes.
   * Any other pinned era deals the older game too, so checks written for the stamps before are unchanged by it.
   */
  preLogicDec22: { texts: true },
  /**
   * The agreed gameplay build, second half of Logic (22 Dec 2026; agreed/deals.ts): one pin a game, each the deal and
   * the words before that game's agreed stamp. Crowns queensRev 1.
   */
  queensPreAgreed: { texts: true },
  /** Round Trip roundTripRev 1. */
  roundtripPreAgreed: { texts: true },
  /** Codebreaker codebreakerRev 1. */
  codebreakerPreAgreed: { texts: true },
  /** Hanoi towerRev 2. */
  towerPreAgreed: { texts: true },
  /** Regions fillominoRev 3. */
  fillominoPreAgreed: { texts: true },
  /** Loopline fencesRev 1. */
  fencesPreAgreed: { texts: true },
  /** Polypotions tubesRev 3. */
  tubesPreAgreed: { texts: true },
  /** Colour Flood floodRev 3. */
  floodPreAgreed: { texts: true },
  /** Ball Tracker btRev 11. */
  balltrackPreAgreed: { texts: true },
  /** arcade.server.ts: Free Cell freecellRev 7, before cards home, efficiency and speed on one set of costs (freecellRev 8, 22 Dec 2026). */
  freecellPreCosts: { texts: true },
  /** arcade.server.ts: Five Hands fiveHandsRev 4, before the draft (fiveHandsRev 5, 22 Dec 2026). */
  fivehandsPreDraft: { texts: true },
  /** rummy.ts: Rummy Rush rummyRev 1, before the deal's turn par (rummyRev 2, 22 Dec 2026). */
  rummyPrePar: { texts: true },
  /** goldrush.server.ts: Gold Rush goldrushRev 1 (three depths and a lamp), before goldrushRev 2 (the surface depot, 22 Dec 2026). */
  goldrushPreDepot: { texts: false },
  /** touchdown.server.ts: Touchdown touchdownRev 1 (a tank a pad), before touchdownRev 2 (one tank for the run, 22 Dec 2026). */
  touchdownPreOneTank: { texts: false },
  /** arcade.server.ts: Blockzone blockfallRev 5 (and older, by their own pins), before blockfallRev 6's cascades (22 Dec 2026). */
  blockfallPreCascade: { texts: false },
  /** arcade.server.ts: Breaker brkRev 15 (and older, by their own pins), before brkRev 16's charged returns (22 Dec 2026). */
  breakerPreCharge: { texts: false },
  /** arcade.server.ts: Breaker brkRev 16, before the paid charge and the last launch (brkRev 17, 26 Dec 2026). */
  breakerPreLaunch: { texts: false },
  /** hover.server.ts: Hover hoverRev 14 (and older, by their own pins), before hoverRev 16's flight race (22 Dec 2026). */
  hoverPreRace: { texts: false },
  /** hover.server.ts: Hover hoverRev 16 (and older, by their own pins), before hoverRev 17's skimming race (31 Dec 2026). */
  hoverPreSkim: { texts: false },
  /** hover.server.ts: Hover hoverRev 17, before its levels really differed (hoverRev 18, 2 Jan 2027). */
  hoverPreLevels: { texts: false },
  /**
   * sports.server.ts: Home Run on homerunRev 7 (its five parts and level kinds), before homerunRev 8 (22 Dec 2026, the
   * agreed gameplay decisions: runs, hits and walks alone score). Checks written for homerunRev 7 pin it.
   */
  homerunPreV8: { texts: true },
  /**
   * sports.server.ts generateHomerun: Home Run homerunRev 8 (Contact and Power picked by a button), before homerunRev 9
   * (23 Dec 2026, the swipe is the swing). Checks written for homerunRev 8 pin it; homerunPreV7 and homerunPreV8 win over it.
   */
  homerunPreSwipe: { texts: true },
  /** Charge Bank bankRev 1, Circuit Duel circuitRev 1, Reactor reactorRev 1, Storm stormRev 1 and Divide divideRev 1: the deals before 22 Dec 2026. Added at the batch merge. */
  joulzPreDec22: { texts: false },
  /** arcade.server.ts: Meteor snakeRev 17 (and older, by their own pins), before snakeRev 18's bright tail and loops (22 Dec 2026). */
  snakePreLoops: { texts: false },
  /**
   * "Action feel" (30 Dec 2026): Swallow the Sun swallowRev 1, One Bolt boltRev 1, Charge & Bank bankRev 2, Moon Climb, Iron
   * Wall, Grappler, Roofbound and Rainbow Bridge on the stamps before that batch. Checks written for those stamps pin it.
   */
  actionPreFeel: { texts: false },
  /**
   * generate.server.ts: Charge & Bank bankRev 3 (and older, by their own pins), before bankRev 4's beat and catch (1 Jan 2027).
   * Checks written for bankRev 3 pin it.
   */
  chargebankPreCatch: { texts: false },
  /** goldrush.server.ts: Gold Rush goldrushRev 2 (the surface depot), before goldrushRev 3 (the deep dig, 23 Dec 2026). */
  goldrushPreDeep: { texts: false },
  /**
   * "Game changes, Arcade B" (26 Dec 2026, the outside review): Curl Champ curlRev 7, Downhill downhillRev 3, Home Run
   * homerunRev 9, Rainbow Bridge inkRev 19 and Mahjong Solitaire mahjongRev 6, before curlRev 8, downhillRev 4, homerunRev 10,
   * inkRev 20 and mahjongRev 7. Checks written for those stamps pin it.
   */
  arcadePreB: { texts: true },
  /** roomDeal.ts: rooms before the Joulz final round (25 Dec 2026), the Joulz games in Action's and Strategy's rounds. */
  roomPreJoulzFinal: { texts: false },
  /** puzzlesA.ts: Ballpark, Integer Pyramid, Ascend, Lookout and Three Cups before "Game changes, Puzzles A" (26 Dec 2026). */
  prePuzzlesA: { texts: true },
  /** puzzlesB.ts: Blueprint, Heave, Pipeline, Turntable, Codebreaker and Trail before the roster review's changes (26 Dec 2026). */
  prePuzzlesB: { texts: true },
  /** storm.server.ts: The Storm stormRev 2 (one storm of 90 s), before stormRev 3's three storms (26 Dec 2026). */
  stormPreThree: { texts: false },
  /** arcade.server.ts: The Reactor reactorRev 2 (Peak Demand alone paid the gold stripe), before reactorRev 3's bet and calm start (26 Dec 2026). */
  reactorPreBet: { texts: false },
  /**
   * "Sports feel" (30 Dec 2026, Joe's phone notes): Flightpath bullRev 11, Top Bins freekickRev 10, Curl Champ curlRev 8 and
   * Ringer alleyRollRev 4, before bullRev 12, freekickRev 11, curlRev 9 and alleyRollRev 5. Checks written for those stamps pin it.
   */
  sportsPreFeel: { texts: true },
  /** Every arcade game's stamp before the difficulty pass (2 Jan 2027; docs/arcade-difficulty-jan2027.md). */
  arcadePreDifficulty: { texts: true },
  /**
   * The ten new games' polish (30 Dec 2026): Hit Me, Flail, Return to Sender, Past Lives, One Match, Tight Fit, Fragile, Bring It
   * Down, Stampede and Who Blows First on stamp 1, before stamp 2. Checks written for that stamp pin it.
   */
  newGamesPrePolish: { texts: false },
  /** downhill.server.ts: Downhill downhillRev 4 (the clean run), before downhillRev 5 (the race, 31 Dec 2026). Checks written for downhillRev 4 pin it. */
  downhillPreRace: { texts: true },
  /** downhill.server.ts: Downhill downhillRev 5 (the race as first built), before its levels really differed (downhillRev 6, 2 Jan 2027). */
  downhillPreLevels: { texts: false },
  /** arcade.server.ts: Meteor snakeRev 18 (the bright tail and its loops), before snakeRev 19's rush (31 Dec 2026). snakePreLoops wins over it. */
  snakePreRush: { texts: false },
  /** divide.server.ts: The Divide divideRev 2 (deep loops and chains), before divideRev 3's sparks, fire and cages (1 Jan 2027). */
  dividePreCage: { texts: false },
  /** circuit.server.ts: Circuit Duel circuitRev 2, before the gold terminals, the dead squares and the split (circuitRev 3, 1 Jan 2027). */
  circuitPreSplit: { texts: false },
  /** arcade.server.ts: Rainbow Bridge inkRev 21 (flexible ink), before inkRev 22 (firm ink and the pluck, 1 Jan 2027). Checks written for it pin it. */
  inkPrePluck: { texts: true },
  /** Return to Sender on senderRev 2 and its own deal, before one at a time (senderRev 3, 1 Jan 2027). */
  senderPreVolley: { texts: true },
  /** flail.server.ts: Flail flailRev 2 (the ball swung on its chain), before flailRev 3's throw and call (1 Jan 2027). Checks written for that stamp pin it. */
  flailPreThrow: { texts: false },
  /**
   * dealtNow.ts: the games new rounds were dealt from before Return to Sender, Flail, Past Lives and Hit Me left
   * Practice only (2 Jan 2027). A room saved before then deals under it (roomSettings.ts `GAMES_TOKEN`).
   */
  roomPreJan2Games: { texts: false },
  /**
   * roomFormats/deal.ts: rooms before bans and picks (2 Jan 2027). A draft room deals the 1v1 draft's pool of six, and only a room of
   * two drafts. A room with no draft deals the same on either side of it.
   */
  roomPreDraft: { texts: false },
  /** levelPace.ts: every live puzzle's clock, full-speed time and level boards before the level pace (2 Jan 2027). Checks written for the stamps before pin it. */
  preLevelPace: { texts: true },
  /** levelPace.ts: the level pace's first lap (paceRev 1), before the second retuned some games (paceRev 2, 2 Jan 2027). */
  preLevelPace2: { texts: true },
} as const satisfies Record<string, { texts: boolean }>;

export type DealPin = keyof typeof DEAL_PINS;
export const DEAL_PIN_NAMES = Object.keys(DEAL_PINS) as DealPin[];

const pinned = new Set<DealPin>();
let scoreRevPin: number | null = null;

/** True while a check has this era pinned. */
export function dealPinned(pin: DealPin): boolean {
  return pinned.has(pin);
}

/** Pins (on) or unpins one era; returns the previous setting. */
export function setDealPin(pin: DealPin, on: boolean): boolean {
  const prev = pinned.has(pin);
  if (on) pinned.add(pin);
  else pinned.delete(pin);
  // Minefield's rev-1 deal is check-only (Joe, 13 Nov 2026): the deal reads it through checkOverride, which a
  // production build turns off, so the live app can never deal minesRev 1 whatever this set holds.
  if (pin === "minesPreLogic") setCheckOverride("__DUELZ_MINES_PRE_LOGIC__", on ? true : undefined);
  // Apex's rev-3 deal is check-only the same way (the Sports overhaul, 15 Nov 2026).
  if (pin === "racingPreCircuits") setCheckOverride("__DUELZ_RACING_PRE_CIRCUITS__", on ? true : undefined);
  if (prev !== on && DEAL_PINS[pin].texts) rebuildLiveRecords();
  return prev;
}

/** Runs `fn` (never async) as before one era, whatever else is pinned, then puts it back, even on a throw. */
export function beforeEra<T>(pin: DealPin, fn: () => T): T {
  const prev = setDealPin(pin, true);
  try {
    return fn();
  } finally {
    setDealPin(pin, prev);
  }
}

/** The puzzleScoreRev a check pinned new puzzles to (puzzleScoreRev.ts), or null for the live one. */
export function pinnedPuzzleScoreRev(): number | null {
  return scoreRevPin;
}

export function setPinnedPuzzleScoreRev(rev: number | null): void {
  scoreRevPin = rev;
}

/** What is pinned now; empty means the live deal. */
export function activeDealPins(): string[] {
  const out: string[] = DEAL_PIN_NAMES.filter((p) => pinned.has(p));
  if (scoreRevPin !== null) out.push(`puzzleScoreRev=${scoreRevPin}`);
  return out;
}

/** An explicit era for one deal (checks and tools): the eras to deal before, and a puzzleScoreRev to stamp. */
export interface DealOptions {
  pins?: readonly DealPin[];
  puzzleScoreRev?: number | null;
}

/**
 * Runs `fn` with exactly these eras pinned (everything else live), then restores what was set before, even on a throw.
 * No options, or empty ones, run `fn` as it is.
 */
export function withDealOptions<T>(options: DealOptions | undefined, fn: () => T): T {
  if (!options || (!options.pins?.length && options.puzzleScoreRev === undefined)) return fn();
  const before = new Set(pinned);
  const beforeRev = scoreRevPin;
  const want = new Set(options.pins ?? []);
  for (const pin of DEAL_PIN_NAMES) setDealPin(pin, want.has(pin));
  if (options.puzzleScoreRev !== undefined) scoreRevPin = options.puzzleScoreRev;
  try {
    return fn();
  } finally {
    for (const pin of DEAL_PIN_NAMES) setDealPin(pin, before.has(pin));
    scoreRevPin = beforeRev;
  }
}
