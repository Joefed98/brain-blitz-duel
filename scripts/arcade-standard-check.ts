/**
 * arcade-standard-check (29 Oct 2026; src/lib/arcade/arcadeStandard.ts, docs/arcade-standard/README.md): the one check
 * for every arcade game on the arcade scoring standard. Each game has an entry in scripts/arcade-standard/<type>.ts
 * (`entry`, the shape in ./arcade-standard/entry.ts); STANDARD_ROSTER below lists every game the standard covers, and
 * a game whose standard revision rooms deal must have one.
 *
 * For every entry:
 *  1. the parts (core first, key "core") have positive whole maximums summing to exactly 200, unique keys, and the
 *     round maximum is 200; where the sim has a spec, it is the entry's (field, rev, parts) and sums to 200, every
 *     part states an item count when any does (each positive);
 *  2. rooms deal the standard's revision (generatePuzzle) and LIVE_BANDS lists it (with the spec where `liveSpec`);
 *     where `before` is given, the standard is the stamp one above it;
 *  3. every perfect run, through the game's real scoring path, scores exactly 200; where it is split into parts, the
 *     parts are the spec's in order, each at its maximum (NOT_200_ON_EVERY_DEAL names the one exception, Five Hands:
 *     its perfect runs score exactly their deal's best, at most 200);
 *  4. a run that played but earned nothing scores at least 1 (or exactly its `want`), a run with no input 0;
 *  5. where `help` is given, the "?" help's SCORE text ends "Total 200." and states every part's maximum and
 *     every feature's label (and the entry's own terms);
 *  6. where `core` is given, the core is a straight line: floor(max × min(v, fullAt) ÷ fullAt) for every v up to its
 *     full-at figure (and a little past), no feature points on the way (a finish part allowed from fullAt);
 *  7. where `older` is given, a state on the revision before the standard has no standard parts;
 *  8. the game's own assertions (`extra`).
 * And for the helper: stdLine and stdSpeed are straight lines (each step adds the same points, ± the floor), stdEach
 * pays so much each up to its cap, and stdFinal gives 0 with no input and at least 1 with any.
 *
 *   bun scripts/arcade-standard-check.ts [types…] [--part=k/n]   (every n-th entry from the k-th; the roster and the
 *   helper's lines are checked in every part, so the parts together are the whole check)
 */
import { readdirSync } from "node:fs";
import { STD_MAX, stdEach, stdFinal, stdLine, stdSpecMax, stdSpeed } from "../src/lib/arcade/arcadeStandard";
import { LIVE_BANDS, type LiveBand } from "../src/lib/arcade/liveBands";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { roundMaxFor } from "../src/lib/duel/roundMax";
import type { PuzzleType } from "../src/lib/duel/types";
import type { StdEntry } from "./arcade-standard/entry";

/**
 * Every game the arcade scoring standard covers, with the stamp that moves it on (batch A, B, C and Grappler's
 * swingRev 15). Once rooms deal that stamp (or later), the game must have an entry; an entry for a game not listed fails.
 */
const STANDARD_ROSTER: readonly { type: string; field: string; rev: number; batch: string }[] = [
  // sliceRev 12 (3 Nov 2026, the Action polish): bigger food, the core from half the food (slice-food-check).
  // sliceRev 13 (Nov 2026, the scoring audit): sliceRev 12's food and play; core and combo on straight lines from 0.
  { type: "slice", field: "sliceRev", rev: 13, batch: "A" },
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): brkRev 12, the clearable wall.
  // brkRev 16 (22 Dec 2026, the gameplay record): charged returns and stored powers (180 / 10 / 10).
  { type: "breaker", field: "brkRev", rev: 18, batch: "A" }, // The difficulty pass, 2 Jan 2027 (was rev: 17); The last launch, 26 Dec 2026 (was rev: 16); Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
  // tiltRev 11 (3 Nov 2026): tiltRev 10's mazes with no gold stars, scored on par times and a clean run (tilt-rev11-check).
  // tiltRev 12 (3 Nov 2026): tiltRev 11's parts with bigger marbles and keys, from its proved deal (tilt-rev12-check).
  // Changed with Joe's approval, 23 Nov 2026 (D6): tiltRev 13, Normal on three mazes.
  // Changed with Joe's approval, 19 Dec 2026 (the Strategy redesign build): tiltRev 14, the pad leans the disc.
  // Changed 22 Dec 2026 (routine consequence of tiltRev 15): 14 → 15, pressure plates.
  { type: "tilt", field: "tiltRev", rev: 16, batch: "A" },
  // burstRev 11 (Nov 2026, the scoring audit): burstRev 10's play and parts; the last life free, wasted beams cost.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): burstRev 12, kinder wave clears;
  // then burstRev 13, bigger atoms.
  // burstRev 14 (22 Nov 2026, D5): burstRev 13 with the middle atoms. Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's burstRev 14).
  { type: "burst", field: "burstRev", rev: 19, batch: "A" }, // 18 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (splits and fusions; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  // Gemstone deals matchupRev 12 since Nov 2026 (six goals shown at once, six treasures; the same five parts re-weighted).
  // matchupRev 13 (15 Nov 2026, the Strategy overhaul stage 3): two-hit ice and levels, the same five parts.
  // Changed with Joe's approval, 27 Nov 2026 (D6): matchupRev 14, the same five parts on Normal's own full-at figures.
  { type: "matchup", field: "matchupRev", rev: 17, batch: "A" }, // The difficulty pass, 2 Jan 2027 (was rev: 16); Changed 22 Dec 2026 (routine consequence of matchupRev 16) // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's matchupRev 15)
  // snakeRev 12 (1 Nov 2026): snakeRev 11's parts, the core counting a gold star as 2 and full at 28 (snake-rev12-check).
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): snakeRev 13, wrap-around edges;
  // then snakeRev 14, rocks in three sizes.
  // then snakeRev 15 (stage 3, 16 Nov 2026), the first crash forgiven. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  { type: "snake", field: "snakeRev", rev: 19, batch: "A" }, // snakeRev 19 (31 Dec 2026, the rush); Changed with Joe's approval, 26 Nov 2026 (D5's snakeRev 16); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  // hoverRev 11 (16 Nov 2026, the Retro overhaul stage 3): hoverRev 10 starting shielded. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  // hoverRev 16 (22 Dec 2026, the gameplay record): the flight race (distance 150, speed 50). 15 is an undealt prototype.
  { type: "hover", field: "hoverRev", rev: 18, batch: "A" }, // Changed 2 Jan 2027 (routine consequence of hoverRev 18, the levels made real); was 17 // Changed 31 Dec 2026 (routine consequence of hoverRev 17, the agreed race) // Changed with Joe's approval, 26 Nov 2026 (D5's hoverRev 12); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  // skylineRev 10 (Nov 2026, the scoring audit): skylineRev 9's play; perfect drops counted, so more floors never score less.
  // skylineRev 11 (15 Nov 2026, the Action overhaul): lives and the wide-block rescue; the same parts.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul).
  // skylineRev 12 (22 Nov 2026, D5): skylineRev 11's play, floors full at 45, perfect drops at 30. Changed with Joe's approval, 23 Nov 2026 (routine
  // consequence of D5's skylineRev 12).
  // skylineRev 15 (22 Dec 2026): the planned pairs, five points a floor.
  // skylineRev 16 (1 Jan 2027): the thrown floor, height 160 and level floors 40 (was rev: 15).
  { type: "skyline", field: "skylineRev", rev: 16, batch: "B" }, // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's skylineRev 13)
  { type: "bintoss", field: "binRev", rev: 12, batch: "B" }, // The flick (binRev 12, 23 Dec 2026; the agreed gameplay, binRev 11, 22 Dec 2026; the comeback, binRev 10, 18 Dec 2026; was rev 9)
  { type: "bullseye", field: "bullRev", rev: 13, batch: "B" }, // 12 before the difficulty pass (2 Jan 2027). The agreed gameplay (bullRev 11, 22 Dec 2026; was the comeback, bullRev 10)
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): pinRev 7, one J-O-U-L-Z set.
  // pinRev 8 (16 Nov 2026, the Retro overhaul stage 3): pinRev 7's play with the outlane saves counted. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  { type: "pinball", field: "pinRev", rev: 14, batch: "B" }, // pinRev 14 since 2 Jan 2027 (the build; was rev: 13); pinRev 13 since 23 Dec 2026 (the plunger; was rev: 12); Changed with Joe's approval, 27 Nov 2026 (D5's pinRev 9); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): rallyRev 13, two lives and spin
  // shots.
  { type: "rally", field: "rallyRev", rev: 18, batch: "B" }, // 17 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (setups and finishes; was rev: 16); Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16) (was rev: 15); Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
  { type: "bubble", field: "bubbleRev", rev: 17, batch: "B" }, // Changed 2 Jan 2027 (routine consequence of bubbleRev 17); Changed 22 Dec 2026 (routine consequence of bubbleRev 16); // bubbleRev 12 since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bubbleRev 13
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): beatRev 12, beatRev 11 with a
  // missed note scoring 0.
  { type: "beat", field: "beatRev", rev: 17, batch: "B" }, // 16 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (was rev: 15); // Changed with Joe's approval, 18 Dec 2026 (the Tempo redesign's beatRev 15) (was rev: 14); Changed with Joe's approval, 26 Nov 2026 (D5's beatRev 13); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
  // crossRev 11 (3 Nov 2026): no coins, the no-stop streak, a hit costs 15 (cross-rev11-check).
  // crossRev 12 (Nov 2026, the scoring audit): crossRev 11's play and parts; the hit that ends the run is free.
  // crossRev 13 (16 Nov 2026, the Retro overhaul stage 3): crossRev 12's rules on lighter traffic. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  { type: "cross", field: "crossRev", rev: 20, batch: "C" }, // A swipe kept as a wait ends, 2 Jan 2027 (was rev: 19); The timetable, 26 Dec 2026 (was rev: 18); The gameplay build, 22 Dec 2026 (the cargo run; was rev: 17); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O2's Overcharge stamps)
  // wavRev 13 (Nov 2026, the scoring audit): wavRev 12's play and parts; the life that ends the run is free.
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): wavRev 14, the charged shot.
  // wavRev 15 (16 Nov 2026, the Retro overhaul stage 3): larger hit cells. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul).
  // wavRev 16 (22 Nov 2026, D5): wavRev 15 with the wider formation. Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's wavRev 16).
  { type: "wavefront", field: "wavRev", rev: 20, batch: "C" }, // 19 before the difficulty pass (2 Jan 2027). The gameplay build, 22 Dec 2026 (linked leaders; was rev: 18); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  // flipRev 11 (3 Nov 2026): no star pickups; clean time 100, perfect landings 60, double flips 20, flow streak 20 (flip-rev11-check).
  // flipRev 12 (3 Nov 2026): flipRev 11's game dealt only on its proved courses (flip-deal-check).
  // flipRev 13 (15 Nov 2026, the Action overhaul): grace, the retuned parts, its own proved deal (flip-overhaul-check).
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the roster line follows the stamp.
  { type: "flip", field: "flipRev", rev: 19, batch: "C" }, // The lava sprint, 1 Jan 2027: Distance 150, Time 50 (was rev: 18)
  // Rainbow Bridge deals inkRev 14 since 3 Nov 2026 (inkRev 13's clovers, ink par and parts with a bigger coin, clovers and
  // birds, from a proved deal; ink-v14-check).
  { type: "inkbridge", field: "inkRev", rev: 22, batch: "C" }, // Changed 1 Jan 2027 (routine consequence of inkRev 22): 21 → 22. Changed 26 Dec 2026 (routine consequence of inkRev 20): 19 → 20. Changed 22 Dec 2026 (routine consequence of inkRev 19): 18 → 19. Changed with Joe's approval, 27 Nov 2026 (D6): inkRev 16, inkRev 15's world on each level's own figures; inkRev 15 before it, since the Strategy overhaul (15 Nov 2026), Joe's approval (routine consequence)
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): Orbit deals orbitRev 15 (grace:
  // a slip respawns at the last planet caught after a 3 s hold; orbitRev 14's courses and parts; orbit-overhaul-check).
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): Orbit deals orbitRev 16 (bigger
  // planets on orbitRev 15's play, courses and parts; orbit-overhaul-check section 9).
  // orbitRev 17 (22 Nov 2026, D5): the lost flight on orbitRev 16's courses and parts. Changed with Joe's approval, 23 Nov 2026 (routine consequence of
  // D5's orbitRev 17).
  { type: "orbit", field: "orbitRev", rev: 22, batch: "C" }, // 21 before the difficulty pass (2 Jan 2027). // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps) // Changed with Joe's approval, 19 Dec 2026 (routine consequence of the Action build's orbitRev 19)
  { type: "balltrack", field: "btRev", rev: 10, batch: "C" }, // Changed with Joe's approval, 27 Nov 2026 (D6): btRev 9, btRev 8's play and deal on Normal's own figures; Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): btRev 10
  // Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Action overhaul): the live stamp is 18.
  // Changed with Joe's approval, 26 Nov 2026 (routine consequence of D5's swingRev 19): the live stamp is 19 (the ladder).
  // swingRev 24 (2 Jan 2027, the race through the forest): Course 150, Time 50. Was rev: 23.
  { type: "swing", field: "swingRev", rev: 24, batch: "D" }, // swingRev 21 (22 Dec 2026): the race through the jungle; swingRev 19 (23 Nov 2026): the ladder; swingRev 18 (15 Nov 2026): rev 17 on a 14 px body; swingRev 17 (3 Nov 2026): sliding hooks and the clean-swing streak; course 110 + pars 40 + gates 10 + streak 40
  // Cards & Board (30 Oct 2026): born on the standard (their first revision).
  // Changed with Joe's approval, 13 Nov 2026: Minefield deals minesRev 2 (a Logic game with 20 mines).
  // Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Hard): the live stamp is minesRev 3.
  // 22 Dec 2026 (docs/gameplay/games/minesweeper.md): the accuracy score, minesRev 9 at Normal.
  // 2 Jan 2027: the blast, minesRev 13 at Normal (a mine locks the board for 3 s and costs 15).
  { type: "minesweeper", field: "minesRev", rev: 13, batch: "Cards & Board" },
  { type: "mahjong", field: "mahjongRev", rev: 8, batch: "Cards & Board" }, // Changed 26 Dec 2026 (routine consequence of mahjongRev 7): 6 → 7. Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): mahjongRev 4
  // The Sports group (30 Oct 2026): new games born on the standard (rev 1).
  // Home Run deals homerunRev 4 since 3 Nov 2026 (pick your spot: a spot, a tap, fielders; four parts).
  // Since 15 Nov 2026 (routine consequence of the Home Run and Top Bins overhaul): homerunRev 5 (the innings) and
  // freekickRev 5 (the layered kick), each on four parts summing to 200.
  // Changed with Joe's approval, 16 Nov 2026 (Top Bins Normal eased): Top Bins deals freekickRev 6 (rev 5's parts).
  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Home Run returns on homerunRev 7 (five parts summing to 200).
  // 22 Dec 2026 (the agreed gameplay decisions): homerunRev 8, runs 150 and hits or walks 50.
  // 26 Dec 2026 (the outside review): homerunRev 10, runs 110, hits and walks 45, outs left 45.
  { type: "homerun", field: "homerunRev", rev: 10, batch: "Sports" },
  // Comebacks build 2 (18 Dec 2026, for Joe's yes): Top Bins returns on freekickRev 8 (five parts summing to 200).
  { type: "freekick", field: "freekickRev", rev: 11, batch: "Sports" },
  // Apex (racing) deals racingRev 4 since 15 Nov 2026 (three named circuits; racingRev 3 from 3 Nov, 2 from 31 Oct 2026).
  // Changed 15 Nov 2026 (routine consequence of the Sports overhaul): the roster follows the dealt stamp.
  // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): racingRev 5, freecellRev 6, tripeaksRev 4.
  // racingRev 6 since 22 Dec 2026 (the agreed gameplay decisions: the race 150, its finish time 50).
  { type: "racing", field: "racingRev", rev: 7, batch: "Sports" }, // 6 before the difficulty pass (2 Jan 2027)
  // Cards & Board (30 Oct 2026): born on the standard at revision 1.
  // Free Cell's rev 2 (Undo and Reset) and Full House's rev 2 (full at the elite median), 31 Oct 2026: still on the standard.
  // Free Cell freecellRev 4 and Summit tripeaksRev 2 (3 Nov 2026, the Cards & Board batch): the 40-card deal; the stock par.
  // Free Cell freecellRev 5, Summit tripeaksRev 3 and Thirteen pyramidRev 2 (7 Nov 2026): partial clears earn in proportion.
  // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): racingRev 5, freecellRev 6, tripeaksRev 4.
  { type: "freecell", field: "freecellRev", rev: 9, batch: "Cards" },
  // tripeaksRev 9 (2 Jan 2027, the difficulty pass): rev 8's play and deals, cards 112, longest run 40, the stock target 48.
  { type: "tripeaks", field: "tripeaksRev", rev: 9, batch: "Cards" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): tripeaksRev 5
  { type: "pokersquares", field: "pokerSquaresRev", rev: 2, batch: "Cards" },
  // Five Hands (31 Oct 2026): born on the standard; fiveHandsRev 3 (3 Nov 2026) is NOT_200_ON_EVERY_DEAL's one exception.
  // Changed with Joe's approval, 23 Nov 2026 (D6): fiveHandsRev 4, 200 at 128 hand points.
  { type: "fivehands", field: "fiveHandsRev", rev: 6, batch: "Cards" },
  // Iron Wall (id bastion): the tank-defence shooter, born on the standard at bastionRev 2 (1 Nov 2026; the original was
  // unstamped); bastionRev 3 (3 Nov 2026) adds the drones and eases waves 4–5.
  // bastionRev 4 (15 Nov 2026, the levels): a gentler game at Easy, Normal and Hard; bastionRev 3 is Expert.
  // Changed with Joe's approval, 15 Nov 2026 (too-hard games: today's becomes Expert): the roster line follows the stamp.
  { type: "bastion", field: "bastionRev", rev: 10, batch: "Action" }, // Changed with Joe's approval, 26 Nov 2026 (D5's bastionRev 5); Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps): bastionRev 6 // Changed with Joe's approval, 19 Dec 2026 (bastionRev 7, the far tanks larger)
  // Pyramid, Golf Solitaire and Muggins (1 Nov 2026): born on the standard.
  // Thirteen pyramidRev 3 (15 Nov 2026): a dead end waits for Undo (rev 2's deals and parts). Changed with Joe's approval,
  // 15 Nov 2026 (routine consequence of pyramidRev 3).
  // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: Thirteen pyramidRev 4, speed full by 22 s).
  { type: "pyramid", field: "pyramidRev", rev: 5, batch: "Cards" }, // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): pyramidRev 5
  { type: "golfsol", field: "golfSolRev", rev: 1, batch: "Cards" },
  { type: "muggins", field: "mugginsRev", rev: 1, batch: "Cards" },
  // Rummy Rush (Dec 2026): born on the standard.
  { type: "rummy", field: "rummyRev", rev: 2, batch: "Cards" },
  // Night Shift (Action, Dec 2026): born on the standard at shiftRev 1; the bank heist, shiftRev 2, since 22 Dec 2026.
  { type: "nightshift", field: "shiftRev", rev: 3, batch: "Action" },
  // The Sports group (30 Oct 2026): on the standard from their first stamp.
  // golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026; golfRev 1 and 2 were on the standard too). Changed with Joe's
  // approval, 15 Nov 2026 (routine consequence of the Crazy Golf overhaul).
  // golfRev 6 since 22 Dec 2026 (the agreed gameplay decisions: 24 a hole and 16 for its target).
  { type: "minigolf", field: "golfRev", rev: 8, batch: "Sports" },
  // Changed with Joe's approval, 23 Nov 2026 (D6): poolRev 5, Speed from the fifth pot.
  { type: "pool", field: "poolRev", rev: 10, batch: "Sports" }, // poolRev 10 since 2 Jan 2027 (balls 22 each, lighter fouls); poolRev 9 since 23 Dec 2026 (the one cue action); poolRev 8 since 22 Dec 2026 (the agreed gameplay decisions); poolRev 7 since 19 Dec 2026 (poolRev 6, the signed Sports redesign, with the gallery's bigger ball)
  // Curling deals curlRev 2 since 31 Oct 2026 (the start along the hog line, side brushing; the same parts) and
  // curlRev 3 since 1 Nov 2026 (the weight meter's draw zone, the aim line, a gentler weight line, the core re-fitted).
  // curlRev 4 since 3 Nov 2026 (the power bar, three reds a sheet, only stones nearer than every red in the house count).
  // curlRev 5 since Dec 2026 (the signed Sports redesign: the red team's throws, taps to sweep; Stones 150 + Takeouts 50).
  { type: "curling", field: "curlRev", rev: 10, batch: "Sports" }, // 9 before the difficulty pass (2 Jan 2027)
  // Blockfall (Retro) and Alley Roll (Sports), 1 Nov 2026: born on the standard (rev 1); Blockzone (Blockfall's id)
  // deals blockfallRev 2 since 3 Nov 2026 (90 s, no hold, four parts re-fitted).
  // blockfallRev 6 (22 Dec 2026, the gameplay record): cascades and Hold, one part (200).
  { type: "blockfall", field: "blockfallRev", rev: 7, batch: "Retro" }, // 6 before the difficulty pass (2 Jan 2027). Changed with Joe's approval, 4 Dec 2026 (routine consequence of O1's Overcharge stamps)
  // Downhill (Sports, Dec 2026): born on the standard at downhillRev 1 (gates 130, gold flags 30, speed 40).
  // downhillRev 5 since 31 Dec 2026 (the race: course 150, time 50).
  { type: "downhill", field: "downhillRev", rev: 6, batch: "Sports" }, // 5 before its levels were made real (2 Jan 2027)
  // Slipstream (Sports, Dec 2026): born on the standard at slipstreamRev 1 (rivals beaten 100, slipstream 40, slingshots 30, speed 30).
  // slipstreamRev 2 since 22 Dec 2026 (the agreed gameplay decisions: the race 150, its finish time 50).
  { type: "slipstream", field: "slipstreamRev", rev: 4, batch: "Sports" }, // 3 before the difficulty pass (2 Jan 2027)
  // Stampede (Action, 27 Dec 2026): born on the standard at stampedeRev 1 (gates 100, walls 50, clean passes 30, men picked up 20).
  { type: "stampede", field: "stampedeRev", rev: 2, batch: "Action" },
  // Puck Rush (Dec 2026): born on the standard at puckRev 1, four parts at every level.
  // puckRev 2 since 22 Dec 2026 (the agreed gameplay decisions: goals 150, accuracy by progress 30, speed 20).
  { type: "puckrush", field: "puckRev", rev: 4, batch: "Sports" },
  // Vertigo (Dec 2026): born on the standard at vertigoRev 1; vertigoRev 2 (22 Dec 2026) is the race, two parts at every level; vertigoRev 3 (23 Dec 2026) its drag from anywhere; vertigoRev 4 (31 Dec 2026) the rolling race, two parts at every level.
  { type: "vertigo", field: "vertigoRev", rev: 5, batch: "Action" }, // Changed 2 Jan 2027 (routine consequence of vertigoRev 5, the levels made real); was 4
  // Ringer (alleyRollRev 4, 22 Dec 2026, the agreed gameplay; rev 3 the comeback, 18 Dec 2026): the balls' values summed.
  { type: "alleyroll", field: "alleyRollRev", rev: 5, batch: "Sports" },
  // Gold Rush (Retro, Dec 2026): born on the standard at goldrushRev 1 (gems out 120, escape 40, lives 25, depth 15).
  // goldrushRev 2 (22 Dec 2026, the gameplay record): the surface depot, banked value only (200).
  // goldrushRev 3 (23 Dec 2026, the deep dig): the same one part on 60 to 100 rows; goldrushRev 2 stays as the archive entry.
  // goldrushRev 4 (2 Jan 2027, the signed size and the difficulty pass): the same one part on its own gem values.
  { type: "goldrush", field: "goldrushRev", rev: 4, batch: "Retro" },
  // Touchdown (Retro, Dec 2026): born on the standard at touchdownRev 1 (pads landed 120, soft 30, centre 30, fuel 20).
  // touchdownRev 2 (22 Dec 2026, the gameplay record): one tank for five pads, graded landings (100 / 60 / 20 / 20).
  { type: "touchdown", field: "touchdownRev", rev: 2, batch: "Retro" },
  // Past Lives and Return to Sender (Action, 27 Dec 2026): born on the standard at revision 1. senderRev 3 (1 Jan 2027, one at a time):
  // to sender 100, ships 60, full houses 20, city 20.
  { type: "pastlives", field: "pastRev", rev: 3, batch: "Action" },
  { type: "sender", field: "senderRev", rev: 3, batch: "Action" },
  // Swallow the Sun and Flail (Retro, 27 Dec 2026): born on the standard at swallowRev 1 (worlds 80, skims 40, the sun 50, speed 30)
  // and flailRev 1 (wrecked 130, big swings 30, shields 20, speed 20).
  { type: "swallow", field: "swallowRev", rev: 2, batch: "Retro" },
  // flailRev 3 (1 Jan 2027): the ball is thrown and called home (wrecked 30, big cuts 40, few throws 50, speed 60, shields 20).
  { type: "flail", field: "flailRev", rev: 3, batch: "Retro" },
  // Ringer (Alley Roll alleyRollRev 2, 3 Nov 2026): the cup stack and the gold cup; four parts.
  { type: "alleyroll", field: "alleyRollRev", rev: 2, batch: "Sports" },
  // Outpost (Dec 2026): born on the standard at outpostRev 1, four parts at every level.
  // Changed 22 Dec 2026 (routine consequence of outpostRev 2): 1 → 2, The Crossing, three parts.
  // Changed 2 Jan 2027 (routine consequence of outpostRev 3): 2 → 3, the forked valleys, four parts.
  { type: "outpost", field: "outpostRev", rev: 3, batch: "Strategy" },
  // Ricochet (1 Nov 2026): the ninja wall-climb, back from retirement and born on the standard at ricoRev 2; Moon Climb
  // (Ricochet's id) deals ricoRev 3 since 3 Nov 2026 (sky lanterns, mid-ledges, flow; no coins or gold lanterns).
  // ricoRev 4 (15 Nov 2026, the bigger ninja; rev 3's parts). Changed with Joe's approval, 15 Nov 2026 (routine
  // consequence of the Action overhaul).
  // ricoRev 5 (22 Nov 2026, D5): the 30 × 60 ninja. Changed with Joe's approval, 23 Nov 2026 (routine consequence of D5's ricoRev 5).
  { type: "ricochet", field: "ricoRev", rev: 12, batch: "Action" }, // 11 before the difficulty pass (2 Jan 2027). // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O3's Overcharge stamps)
  // The Storm (Joulz, 18 Dec 2026): born on the standard at stormRev 1 (pre-approved: follows from adding the game).
  // stormRev 2 (22 Dec 2026, the agreed gameplay changes: survival 140, no close-call points).
  // stormRev 3 (26 Dec 2026, the next gameplay batch: three storms, survived 90, gold cells 90): was rev: 2.
  { type: "storm", field: "stormRev", rev: 4, batch: "Joulz" },
  // Charge & Bank (Joulz, 18 Dec 2026): born on the standard at bankRev 1 (pre-approved: follows from adding the game).
  { type: "chargebank", field: "bankRev", rev: 4, batch: "Joulz" },
  // Circuit Duel (Joulz, 18 Dec 2026): born on the standard at circuitRev 1 (pre-approved: follows from adding the game).
  { type: "circuit", field: "circuitRev", rev: 3, batch: "Joulz" },
  // Landing Lights (Dec 2026, a new Attention game on the arcade engine): born on the standard at landingRev 1; landingRev 2 (22 Dec 2026). landingRev 4 and fragileRev 4 since 2 Jan 2027 (the level pace, second lap).
  { type: "landing", field: "landingRev", rev: 4, batch: "Attention" },
  // Fragile (Speed) and Bring It Down (Strategy), 27 Dec 2026: born on the standard at revision 1.
  { type: "fragile", field: "fragileRev", rev: 4, batch: "Speed" },
  { type: "bringdown", field: "bringdownRev", rev: 2, batch: "Strategy" },
  // One Match and Tight Fit (27 Dec 2026, two new puzzle-category games on the arcade engine): born on the standard.
  { type: "onematch", field: "oneMatchRev", rev: 3, batch: "Logic" },
  { type: "tightfit", field: "tightFitRev", rev: 3, batch: "Pattern" },
  // Swerve's comeback (swerveRev 2, 18 Dec 2026): the rock field, born on the standard; four parts.
  // swerveRev 3 (19 Dec 2026, Joe's review of PR 765, the busy field; rev 2's parts). Changed with Joe's approval, 19 Dec 2026.
  // swerveRev 4 (22 Dec 2026, the agreed gameplay changes, docs/gameplay/games/swerve.md): the same parts on new targets.
  // swerveRev 5 (26 Dec 2026, the gun fires by itself): Shards 80, Near misses 50, Lance breaks 50, Untouched 20.
  // swerveRev 6 (31 Dec 2026, the space race): Course 150, Time 50. Was rev: 5.
  // swerveRev 7 (2 Jan 2027, the race made readable and tuned again): the same parts. Was rev: 6.
  // swerveRev 8 (2 Jan 2027, levels that really differ): the same parts. Was rev: 7.
  { type: "swerve", field: "swerveRev", rev: 8, batch: "Action" },
  // The Divide (Joulz, 19 Dec 2026): born on the standard at divideRev 1 (Land 100, Beacons 40, Clean 25, Chain 20, Speed 15).
  // divideRev 3 (1 Jan 2027, sparks, fire and cages): Cuts 110, Cages 30, Gold beacons 30, Time 20, Lives left 10.
  { type: "divide", field: "divideRev", rev: 3, batch: "Joulz" },
  // One Bolt and Hit Me (27 Dec 2026): born on the standard (Robots 130, First bolt 40, Speed 30; Ships 90, Twenty-ones 90, Unhurt 20).
  { type: "onebolt", field: "boltRev", rev: 3, batch: "Action" },
  { type: "hitme", field: "hitRev", rev: 3, batch: "Cards & Board" },
  { type: "allrounder", field: "rounderRev", rev: 1, batch: "Sports" },
  // The Reactor (19 Dec 2026): born on the standard at reactorRev 1 (Output 100 + Systems 60 + Alarms 25 + No meltdown 15).
  { type: "reactor", field: "reactorRev", rev: 3, batch: "Action" }, // The gold stripe as a bet, 26 Dec 2026 (was rev: 2)
];

/**
 * The standard's named exceptions to "a perfect run scores 200 on every deal" (Joe's decisions; every other game keeps
 * the strict rule). An exempt game's perfect runs are each deal's best play: each must score exactly its `want` (the
 * deal's own ceiling, at most 200), not necessarily 200.
 */
const NOT_200_ON_EVERY_DEAL: ReadonlyMap<string, string> = new Map([
  // fiveHandsRev 3 (3 Nov 2026): the flat hand table summed and capped at 200 with no scaling; the deck is the seed's
  // first shuffle, so a deck's best can fall short of 200 (everyone in a room has the same deck, so rooms stay fair).
  ["fivehands", "Five Hands scores its hands' points summed and capped at 200: some decks can't reach 200 even placed perfectly (Joe, 3 Nov 2026)"],
]);

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
if (!(Number.isInteger(part) && Number.isInteger(parts) && part >= 1 && part <= parts)) {
  console.log("FAIL arcade-standard-check: bad --part (expected k/n with 1 <= k <= n)");
  process.exit(1);
}
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* The helper's lines. */
for (const [max, of] of [[150, 90], [140, 10], [130, 7], [30, 20], [20, 6], [15, 4], [10, 8], [8, 16]] as const) {
  ok(stdLine(max, 0, of) === 0 && stdLine(max, of, of) === max && stdLine(max, of + 5, of) === max, `stdLine(${max}, ·, ${of}): 0 at 0, ${max} at ${of} and beyond`);
  for (let g = 1; g <= of; g++) {
    const step = stdLine(max, g, of) - stdLine(max, g - 1, of);
    ok(Math.abs(step - max / of) < 1, `stdLine(${max}, ${g}, ${of}): each step adds about ${(max / of).toFixed(2)} (${step})`);
  }
}
ok(stdLine(50, 3, 0) === 0 && stdLine(50, -2, 10) === 0, "stdLine: 0 with no items and for a negative count");
ok(stdSpeed(10, 20, 20, 40) === 10 && stdSpeed(10, 40, 20, 40) === 0 && stdSpeed(10, 30, 20, 40) === 5 && stdSpeed(10, 10, 20, 40) === 10, "stdSpeed: full at the full mark, 0 at the zero mark, even between (time taken)");
ok(stdSpeed(20, 45, 45, 0) === 20 && stdSpeed(20, 0, 45, 0) === 0 && stdSpeed(20, 30, 45, 0) === 13, "stdSpeed: time left");
ok(stdEach(0, 6, 36) === 0 && stdEach(4, 6, 36) === 24 && stdEach(9, 6, 36) === 36 && stdEach(-1, 6, 36) === 0, "stdEach: so much each, up to the cap");
ok(stdFinal(0, false) === 0 && stdFinal(150, false) === 0 && stdFinal(0, true) === 1 && stdFinal(-8, true) === 1 && stdFinal(137, true) === 137 && stdFinal(230, true) === STD_MAX, "stdFinal: 0 with no input, else 1…200");

import { currentEntry, historicalEntries } from "./release-standard";
import { setDealPin } from "../src/lib/duel/dealEra";
// Comebacks build 2 (18 Dec 2026, for Joe's yes): rooms deal Ball Tracker as a Logic puzzle (btRev 11); its arcade
// standard entry is the marble run, dealt as rooms did before.
setDealPin("balltrackPreLogic", true);
const dir = new URL("./arcade-standard/", import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith(".ts") && f !== "entry.ts").sort();
const entries: StdEntry[] = [];
for (const f of files) {
  const { entry: e, earlier, earlierToo } = (await import(new URL(f, dir).href)) as { entry?: StdEntry; earlier?: StdEntry; earlierToo?: StdEntry | StdEntry[] };
  ok(!!e && f === `${e.type}.ts`, `${f}: exports \`entry\` for its own game`);
  if (e) entries.push(currentEntry(e));
  // A re-stamped game keeps the proofs of the revision before (its own `earlier` entry), as an archive.
  // Swerve keeps two (swerveRev 6, 31 Dec 2026: rev 5's and rev 4's), and Roofbound too (1 Jan 2027: flipRev 18 and 16). Was: if (earlier) historicalEntries.push(currentEntry(earlier));
  for (const e2 of earlier ? [earlier].flat() : []) historicalEntries.push(currentEntry(e2));
  // (Hover keeps three: hoverRev 13, 16 and, since 2 Jan 2027, 17.) Was: if (earlierToo) historicalEntries.push(currentEntry(earlierToo));
  for (const e2 of earlierToo ? [earlierToo].flat() : []) historicalEntries.push(currentEntry(e2));
}

/* The roster: every game dealt on its standard revision has an entry; every entry is on the roster. */
const have = new Set(entries.map((e) => e.type));
let onStandard = 0;
for (const r of STANDARD_ROSTER) {
  const dealt = (generatePuzzle(r.type as PuzzleType) as unknown as Record<string, unknown>)[r.field];
  const live = typeof dealt === "number" && dealt >= r.rev;
  if (live) onStandard++;
  ok(!live || have.has(r.type), `${r.type} (batch ${r.batch}): rooms deal ${r.field} ${String(dealt)}, so it needs an entry in scripts/arcade-standard/`);
  ok(!have.has(r.type) || live, `${r.type} (batch ${r.batch}): has an entry but rooms deal ${r.field} ${String(dealt)}, not the standard's ${r.rev}`);
}
for (const e of entries) {
  const r = STANDARD_ROSTER.find((x) => x.type === e.type);
  ok(!!r, `${e.type}: on STANDARD_ROSTER`);
  ok(!r || (r.field === e.field && r.rev === e.rev), `${e.type}: the roster's ${r?.field} ${r?.rev} is the entry's ${e.field} ${e.rev}`);
}

const summary: string[] = [];
for (const e of [...entries, ...historicalEntries].filter((_, i) => i % parts === part - 1)) {
  const archived = historicalEntries.includes(e);
  if (only.length && !only.includes(e.type)) continue;
  const t = e.type;
  const t0 = Date.now();

  /* 1. The parts. */
  const sum = stdSpecMax(e.parts);
  ok(sum === STD_MAX, `${t}: the parts' maximums sum to ${STD_MAX} (${sum})`);
  ok(e.parts[0]?.key === "core", `${t}: the first part is the core (key "core", got ${e.parts[0]?.key})`);
  ok(e.parts.every((p) => Number.isInteger(p.max) && p.max > 0), `${t}: every part's maximum is a positive whole number`);
  ok(new Set(e.parts.map((p) => p.key)).size === e.parts.length, `${t}: part keys are unique`);
  ok(roundMaxFor(t as PuzzleType) === STD_MAX, `${t}: the round maximum is ${STD_MAX}`);
  if (e.parts.some((p) => p.of !== undefined)) {
    ok(e.parts.every((p) => p.of !== undefined && p.of > 0), `${t}: every part has a positive item count`);
  }
  if (e.spec) {
    ok(stdSpecMax(e.spec) === STD_MAX, `${t}: the sim's spec sums to ${STD_MAX} (${stdSpecMax(e.spec)})`);
    ok(e.spec.field === e.field && e.spec.rev === e.rev, `${t}: the sim's spec is ${e.spec.field} ${e.spec.rev}, the entry ${e.field} ${e.rev}`);
    ok(JSON.stringify(e.spec.parts.map((p) => [p.key, p.max])) === JSON.stringify(e.parts.map((p) => [p.key, p.max])), `${t}: the entry's parts are the sim's spec`);
  }

  /* 2. The stamp. */
  if (!archived) {
    const dealt = (generatePuzzle(t as PuzzleType) as unknown as Record<string, unknown>)[e.field];
    ok(dealt === e.rev, `${t}: rooms deal ${e.field} ${e.rev} (got ${String(dealt)})`);
    const live = (LIVE_BANDS as Record<string, LiveBand>)[t];
    ok(live?.field === e.field && live.rev === e.rev, `${t}: LIVE_BANDS lists ${e.field} ${e.rev} (has ${live?.field} ${live?.rev})`);
    if (e.liveSpec) ok((live as { std?: unknown } | undefined)?.std === e.spec, `${t}: LIVE_BANDS carries the standard spec`);
  }
  if (e.before !== undefined) ok(e.rev === e.before + 1, `${t}: ${e.field} ${e.rev} is one above the stamp dealt before it (${e.before})`);

  /* 3. Perfect runs. */
  const perfect = await e.perfect();
  ok(perfect.length > 0, `${t}: at least one perfect run`);
  const exempt = NOT_200_ON_EVERY_DEAL.get(t);
  for (const r of perfect) {
    if (exempt) {
      // The named exception: the deal's best play scores exactly its own ceiling (`want`, at most 200).
      ok(r.want !== undefined && r.want <= STD_MAX && r.score === r.want, `${t}: perfect run (${r.label}) scores its deal's best, ${r.want} (got ${r.score}); exempt from 200 on every deal: ${exempt}`);
      if (r.partMaxes) for (const p of e.parts) ok(r.partMaxes[p.key] === p.max, `${t}: perfect run (${r.label})'s ${p.key} states the maximum ${p.max} (${r.partMaxes[p.key]})`);
      continue;
    }
    ok(r.score === STD_MAX, `${t}: perfect run (${r.label}) scores ${STD_MAX} (got ${r.score})`);
    if (r.parts) {
      ok(JSON.stringify(Object.keys(r.parts)) === JSON.stringify(e.parts.map((p) => p.key)), `${t}: perfect run (${r.label})'s parts are the spec's, in order (${Object.keys(r.parts).join(", ")})`);
      for (const p of e.parts) ok(r.parts[p.key] === p.max, `${t}: perfect run (${r.label})'s ${p.key} is its maximum ${p.max} (got ${r.parts[p.key]})`);
    }
    if (r.partMaxes) for (const p of e.parts) ok(r.partMaxes[p.key] === p.max, `${t}: perfect run (${r.label})'s ${p.key} states the maximum ${p.max} (${r.partMaxes[p.key]})`);
  }

  /* 4. Played and idle runs. */
  if (e.played) {
    const played = await e.played();
    ok(played.length > 0, `${t}: at least one played run that earned nothing`);
    for (const r of played) {
      if (r.want !== undefined) ok(r.score === r.want, `${t}: ${r.label} scores ${r.want} (got ${r.score})`);
      else ok(r.score >= 1, `${t}: ${r.label} played and scores at least 1 (got ${r.score})`);
    }
  }
  if (e.idle) {
    const idle = await e.idle();
    ok(idle.length > 0, `${t}: at least one run with no input`);
    for (const r of idle) ok(r.score === 0, `${t}: ${r.label} had no input and scores 0 (got ${r.score})`);
  }

  /* 5. The help. */
  if (e.help && !archived) {
    const help = PUZZLE_INSTRUCTIONS[t as PuzzleType]?.score ?? "";
    // Text pass (4 Nov 2026): the help is a list ending "Total 200." (it said "the parts total 200" / "Together 200 points.").
    ok(help.endsWith(`Total ${STD_MAX}.`), `${t}: the help says the parts total ${STD_MAX}: ${help}`);
    for (const p of e.parts) ok(help.includes(String(p.max)), `${t}: the help states ${p.label}'s maximum ${p.max}`);
    for (const p of e.parts.slice(1)) ok(help.includes(p.label), `${t}: the help names ${p.label}`);
    for (const term of e.help.terms ?? []) ok(help.includes(term), `${t}: the help says "${term}"`);
  }

  /* 6. The core's straight line. */
  if (e.core) {
    const coreMax = e.parts[0]!.max;
    const { fullAt, at, parts: partsOf } = e.core;
    const finish = new Set(e.core.finishParts ?? []);
    let lineOk = true;
    for (let v = 0; v <= fullAt + 3; v++) {
      const parts = partsOf(at(v));
      const core = parts?.find((p) => p.key === "core");
      const want = Math.floor((coreMax * Math.min(v, fullAt)) / fullAt);
      if (!core || core.points !== want) {
        lineOk = false;
        failures.push(`${t}: core at ${v} is ${core?.points ?? "missing"}, the straight line gives ${want}`);
        break;
      }
      const features = parts!.filter((p) => p.key !== "core" && (v < fullAt || !finish.has(p.key))).reduce((a, p) => a + p.points, 0);
      if (features !== 0) {
        lineOk = false;
        failures.push(`${t}: a core-only state at ${v} earned ${features} feature points`);
        break;
      }
    }
    ok(lineOk, `${t}: the core is a straight line to ${coreMax} at ${fullAt}`);
  }

  /* 7. Older revisions. */
  if (e.older) ok(e.older(), `${t}: a state on the revision before the standard has no standard parts`);

  /* 8. The game's own. */
  await e.extra?.(ok);

  if (!archived) summary.push(`${t} ${e.field} ${e.rev}: ${e.parts.map((p) => `${p.key} ${p.max}`).join(" + ")} = ${sum}`);
  console.log(`  ${t} ${e.field} ${e.rev}: ${e.parts.map((p) => `${p.label} ${p.max}`).join(" + ")} = ${sum}; ${perfect.length} perfect run(s) (${Date.now() - t0} ms)`);
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL arcade-standard-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(
  `PASS arcade-standard-check: ${checks} checks — ${summary.length} of ${STANDARD_ROSTER.length} rostered games on the standard (${onStandard} dealt on it), each core + features = ${STD_MAX} and a perfect run 200 (${[...NOT_200_ON_EVERY_DEAL.keys()].join(", ")}: its deal's best, the named exception); the helper's lines straight`,
);
