/**
 * Curling (`curling`, Sports group, 30 Oct 2026; docs/arcade-standard/curling.md): eight stones in 120 s, thrown down
 * the whole sheet to the far house, seen from behind the thrower. Drag the gold broom target in the house, tap In or
 * Out for the turn, swipe up the lane for the weight; rub ahead of a moving stone to sweep it.
 *
 * Deterministic (engine.ts): the seed places the opponent's stones (red handles) in the house at init and nothing
 * random happens after. Stones slide in 1/4096 cm (finer than the other Sports games' 1/256: a curl's sideways pull is
 * a few thousandths of a cm a tick) with a constant slowing, curl across their travel that grows as they slow, and
 * equal-mass collisions (a hit and roll: the thrower keeps a fifth of its speed through a full hit). Real sheet
 * proportions; a draw takes about 6 s from the near hog line to the far tee.
 *
 * Rules: a stone that stops short of the far hog line is removed; a stone touching a side board or fully past the
 * back line is out of play. Sweeping fills a meter that decays: while it is up the stone slows less and curls less.
 * Stone k "comes to rest when thrown" when everything stops after throw k; that is where it is judged.
 *
 * Rooms deal seeds from the proven bank (src/lib/duel/curlingBank.server.ts, scripts/curling-bank.ts): every opponent
 * stone there can be hit out of the house leaving the thrower on the button, so a perfect run reaches 200.
 *
 * Scoring (curlRev 1, the arcade standard; arcadeStandard.ts): Stones up to 120 (up to 15 a stone by its closeness to
 * the button where it comes to rest when thrown: a straight line from 0 at the house's edge to 15 on the button),
 * (a stone counts as on the button, in the 4-foot or in the house when any of it is over that circle, as curlers judge it),
 * Takeouts up to 30 (the opponent's stones out of the house at the end, shared evenly), Red ring up to 30 (3.75 a stone
 * finishing in the 4-foot when thrown), Holding shot 20 (your stone nearest the button at the end). Together 200; any
 * throw scores at least 1, no input 0.
 *
 * curlRev 2 (31 Oct 2026, Joe's notes; the same parts): the throw carries its start x on the near hog line (input d),
 * and a brush stroke its side (input b: −1 left of the stone, +1 right). Brushing pushes the stone across the sheet
 * towards the brushed side and eases its slowing a little (BEND_*, BRUSH_CARRY_PCT, CARRY_MAX); it no longer halves the
 * curl. With no stroke a curlRev 2 stone slides exactly as a curlRev 1 one. Rooms deal curlRev 2 sheets from their own
 * proven bank (src/lib/duel/curlingBankV2.server.ts).
 *
 * curlRev 3 (1 Nov 2026, Joe's "prepare the shot"; docs/arcade-standard/curling.md): curlRev 2's sheet, brushing and
 * controls, with the weight on a gentler line (1…1000 → CURL_VMIN_V3…CURL_VMAX_V3, so the meter's draw zone is wider)
 * and the stone's closeness core re-fitted (curlStonePointsFor). The phone shows a weight meter with the draw zone
 * (curlDrawZone: the weights that stop an unswept stone from this start, broom and turn inside the house on an empty
 * sheet) and a faint aim line (curlAimPath: the first third of the stone's path at the zone's tee weight, stepped
 * through curlMotionTick on a copy of the sheet); both are pure helpers here that only read, never the sim's state.
 * Rooms deal curlRev 3 sheets from their own proven bank (src/lib/duel/curlingBankV3.server.ts).
 *
 * curlRev 4 (3 Nov 2026, Joe's sports batch; docs/arcade-standard/curling.md "curlRev 4"): curlRev 3's sheet, weight
 * line, brushing and aids, with the weight set on the power bar and a Throw button on the phone (the same kind-1
 * throw). Every end starts with three red stones in seeded places in or around the house (curlingOpponentsV4), and
 * the core follows curling's count: a stone scores its closeness points only when it comes to rest closer to the button
 * than every red stone in the house at that moment (curlCounts). Rooms deal curlRev 4 sheets from their own proven
 * bank (src/lib/duel/curlingBankV4.server.ts).
 *
 * curlRev 5 (18 Dec 2026, the signed Sports redesign, gallery #715; docs/arcade-standard/curling.md "curlRev 5"):
 * curlRev 4's sheet, weight line, power bar and count, with two changes. Sweeping is taps on the ice ahead of the moving
 * stone (input kind 3, one a tick at most): each tap fills a carry meter that drains every tick, and while it is up the
 * stone slows less and curls less (TAP_*; the side brushing of curlRev 2–4 is gone). And the red team answers: between
 * your stones the sim throws seeded red stones of its own (curlingRedsV5: where each red is aimed and after which of
 * your stones it comes), each shown first (CURL_OPP_SHOW, its whole path drawn: the sim's own motion on the sheet as it
 * stands) and then slid through the same physics, unswept. Two parts: Stones 150 (curlRev 4's count) and Takeouts 50
 * (every red of the end out of the house at the end); the red ring and holding shot are folded into closeness. Rooms
 * deal curlRev 5 sheets from their own proven bank (src/lib/duel/curlingBankV5.server.ts).
 *
 * curlRev 6 (22 Dec 2026, the agreed gameplay, docs/gameplay/games/curling.md): curlRev 5's sheet, throw and sweep taps
 * with the same red team at every level (CURL_REDS_V6): two reds in the house at the start and one scheduled red after
 * your 2nd, 4th and 6th stones, its intended path shown while you play the pair before it (curlRedIntent). The 120 s are
 * the player's own (`clock`): they stop while a red is shown and slides. A stone already moving when they run out comes
 * to rest (its red too, if one is due) and nothing more is thrown. Two parts: Stones 120 (your best six deliveries, up
 * to 20 each by how close to the button they came to rest) and Final house 80 (20 for each of your stones in the house
 * nearer the button than the nearest red there, up to four). With no red in the house every stone of yours in it counts;
 * a red exactly as near stops yours counting. Rooms deal src/lib/duel/curlingDealV6.server.ts.
 *
 * curlRev 7 (23 Dec 2026, natural controls, docs/arcade-standard/curling.md "Natural controls"): curlRev 6's sheet, reds,
 * scoring and deal, thrown in one delivery. Pushing the stone up the ice slides the hero out with it (input kind 4, how far
 * so far; it changes no result); lifting the finger logs curlRev 6's own throw entry, and the hero slides on to the near hog
 * line (CURL_SLIDE, off the player's clock) and lets go. From there the stone runs exactly as the same throw does on
 * curlRev 6, and each brush stroke is one of curlRev 6's sweep taps.
 *
 * curlRev 8 (26 Dec 2026, Arcade B, docs/arcade-standard/curling.md "Four stones"): curlRev 7's sheet, delivery, brushing and
 * final house, played with four stones on the player's own 70 s (about 80 s with the red team's turns and the slides out). Two
 * reds start in the house and one is thrown after your first pair, as curlRev 7's are after each pair but the last. Two parts:
 * Stones 120 (every one of the four, up to 30 each on curlRev 6's line) and Final house 80, unchanged. Rooms deal
 * src/lib/duel/curlingDealV8.server.ts.
 *
 * curlRev 9 (30 Dec 2026, the sports feel pass, docs/arcade-standard/curling.md "Aim, push, sweep"): curlRev 8's sheets, reds,
 * four stones and scoring, with three changes. The player's 70 s run only while they aim (never while a stone runs, nor for
 * the first second after one stops). Each of your stones crosses bands of frost, seeded and drawn on the ice, that slow it
 * unless they are being swept. Sweeping is on or off (input kind 3, a = 1 on, 0 off) and works at once: in the frost it wipes
 * the frost away exactly, and on clean ice it carries the stone as curlRev 5's full meter does. A stone whose frost is swept
 * and nothing else runs exactly as the same throw does on curlRev 8. Rooms deal src/lib/duel/curlingDealV9.server.ts.
 *
 * curlRev 10 (2 Jan 2027, the difficulty pass, docs/arcade-standard/curling.md "Time to aim"): curlRev 9's sheets, reds, hands and
 * physics. 100 s of aiming, and three seconds to read before each; the frost grows from stone to stone; Stones 140 (35 each, and a
 * stone that misses the rings still scores by how near it came) and Final house 60 (three stones). The same proved seeds.
 */
import { clampInt, inputRange, isqrt, type ArcadeGame, type ArcadeInputEvent, type CanvasSize } from "./engine";
import { stdFinal, stdLine, stdPart, type StdPart, type StdSpec } from "./arcadeStandard";
import { collideEqual, idiv, ilen, sumInts, type SportsCheckpoint } from "./sportsKit";

/* ================================ Constants ================================ */

/**
 * The dealt stamp. curlRev 2 (31 Oct 2026, Joe's notes): the stone slides along the near hog line to its start, and a
 * brush stroke has a side (left or right of the stone) that bends the stone that way and carries it a little further.
 * curlRev 1 (every stone from the centre line; a sweep runs further and curls less) replays and scores as before.
 */
export const CURLING_REV = 8;
/** curlRev 9 (30 Dec 2026, the sports feel pass): the stamp rooms deal; frost to sweep, and a clock that runs only while you aim. */
export const CURLING_REV_V9 = 9;
/** curlRev 10 (2 Jan 2027, the difficulty pass): the stamp rooms deal; more time on every stone, a place to put it, and every stone worth something. */
export const CURLING_REV_V10 = 10;
/** curlRev 7 (23 Dec 2026, natural controls): curlRev 6 thrown in one delivery. */
export const CURLING_REV_V7 = 7;
/** curlRev 6 (22 Dec 2026, the agreed gameplay): the best six deliveries and the final house, on the player's own clock. */
export const CURLING_REV_V6 = 6;
/** curlRev 5 (18 Dec 2026, the signed Sports redesign): sweep taps and the red team's throws between yours. */
export const CURLING_REV_V5 = 5;
/** curlRev 4 (3 Nov 2026): the power bar, three reds and curling's count. */
export const CURLING_REV_V4 = 4;
/** curlRev 3 (1 Nov 2026): the weight meter's draw zone, the aim line, the gentler weight line. */
export const CURLING_REV_V3 = 3;
/** The first revision (30 Oct 2026). */
export const CURLING_REV_V1 = 1;
/** curlRev 2 (31 Oct 2026): the start along the near hog line and side brushing. */
export const CURLING_REV_V2 = 2;
export const CURLING_RUN_S = 120;
export const CURLING_RUN_TICKS = CURLING_RUN_S * 60;
/** Your stones on curlRev 1 to 7 (curlRev 8: CURL8_STONES; curlStonesFor reads the right one). */
export const CURLING_STONES = 8;

/** The world the canvas draws (the broadcast view), world px. */
export const CURLING_W = 390;
export const CURLING_H = 720;
/** curlRev 2's world (display only): the same width, shorter, so the world fills the width on a 375 × 667 phone. */
export const CURLING_H_V2 = 540;
/** The world's height for a revision (display only). */
/** curlRev 4's play view's height (3 Nov 2026, display only: the renderer's CURL_VIEW_V4; the sim never reads it). */
export const CURLING_H_V4 = 640;
/** curlRev 5's play view's height (the signed redesign, display only: the renderer's CURL_VIEW_V5; the sim never reads it). */
export const CURLING_H_V5 = 720;
export function curlingWorldHFor(rev: number | null | undefined): number {
  const r = rev ?? CURLING_REV_V1;
  return r >= 5 ? CURLING_H_V5 : r >= 4 ? CURLING_H_V4 : r >= 2 ? CURLING_H_V2 : CURLING_H;
}

/** Sheet units: 1 cm = CU. */
export const CU = 4096;
export const cm = (v: number): number => Math.round(v * CU);

/** The sheet, in cm: x across (0 on the centre line), y along it (0 on the far tee line, growing towards the thrower). */
export const SHEET_HALF_W = 237.5;
export const HOUSE_R = 183;
export const FOUR_FOOT_R = 61;
export const EIGHT_FOOT_R = 122;
export const BUTTON_R = 15;
export const STONE_R = 14.5;
export const BACK_FAR = -183;
export const HOG_FAR = 640;
/** The thrower lets go on the near hog line. */
export const HOG_NEAR = 2835;
export const TEE_NEAR = 3475;
export const BACK_NEAR = 3658;

/** Release speeds (cm a tick) at weight 1 and 1000; a draw to the button is about 15.75 (6 s). */
export const CURL_VMIN = 13;
export const CURL_VMAX = 22;
/**
 * curlRev 3's release speeds (cm a tick) at weight 0 and 1000: a gentler line over the band a game uses (a draw to the
 * tee is weight about 316, the house's depth about 200 weights wide, rev 2's heaviest witness takeout 18.9 cm a tick).
 */
export const CURL_VMIN_V3 = 14;
export const CURL_VMAX_V3 = 19.5;
/** The slowing a tick (units a tick²) and the speed below which a stone stops. */
export const CURL_DECEL = 179;
export const CURL_STOP_V = 60;
/** Curl: sideways pull CURL_A × CURL_VS ÷ (speed + CURL_VS), units a tick², across the travel. */
export const CURL_A = 48;
export const CURL_VS = 4 * CU;
/**
 * Stone on stone restitution (256ths): 0.6, so a stone struck full on takes 80 % of the speed and the thrower keeps 20 %
 * and rolls on (a hit and roll): a takeout of a stone near the button can leave the thrower on it.
 */
export const CURL_E = 154;
/** Sweeping: the meter's cap and decay a tick; at full effect the slowing falls 30 % and the curl halves. */
export const SWEEP_MAX = 600;
export const SWEEP_FULL = 240;
export const SWEEP_DECAY = 4;
/** A throw that has not settled by this many ticks is stopped where it is. */
export const CURL_TRAVEL_CAP = 900;
/** Substeps a tick (a stone moves at most about 6 cm a substep). */
const SUB = 4;

/**
 * curlRev 2's brushing (a stroke on one side of the moving stone): each stroke adds 3 × its strength to the carry
 * meter (the sweep meter, capped at CARRY_MAX, draining SWEEP_DECAY a tick; at SWEEP_FULL and above the stone slows
 * BRUSH_CARRY_PCT % less; the curl is untouched) and ± 3 × its strength to the bend meter (capped at ± BEND_MAX,
 * draining BEND_DECAY a tick towards 0), which pushes the stone sideways (across the sheet, towards the brushed side)
 * by up to BEND_A units a tick² at BEND_FULL. The low caps make both fade within about a second of the last stroke.
 */
export const BRUSH_CARRY_PCT = 8;
export const CARRY_MAX = 300;
export const BEND_MAX = 260;
export const BEND_FULL = 200;
export const BEND_DECAY = 5;
export const BEND_A = 20;
/** curlRev 2: how far (cm) either side of the centre line the stone may start on the near hog line. */
export const CURL_START_MAX = 100;

/**
 * Input kind 1: a throw. a = broom x (cm), b = broom y (cm from the far tee), c = weight × 2 + turn (0 In, 1 Out);
 * curlRev 2 adds d = the start x on the near hog line (cm, ± CURL_START_MAX; curlRev 1 starts on the centre line).
 */
export const CURL_INPUT_THROW = 1;
/**
 * Input kind 2: a sweep stroke, a = its strength 1…100; curlRev 2 adds b = the side brushed (−1 left of the stone,
 * +1 right of it, as the player sees it: −1 bends it left, towards −x; 0 carries only).
 */
export const CURL_INPUT_SWEEP = 2;
export const CURL_WEIGHT_MAX = 1000;
/**
 * curlRev 5: input kind 3, a sweep tap on the ice ahead of the moving stone (no payload: a = 1). The phone sends one
 * for each tap on the sheet while your stone travels; the sim takes at most one a tick (the input log's rule).
 */
export const CURL_INPUT_TAP = 3;
/**
 * curlRev 7: input kind 4, the push-off: a = how far the hero has slid out with the stone while the finger pushes (cm), 0 when
 * it lifts without a throw; b = the start x (cm). The stone's draw and the camera read it; no result does.
 */
export const CURL_INPUT_PUSH = 4;
export const CURLING_INPUT_RANGES = [
  inputRange(CURL_INPUT_THROW, [-200, 200], [-183, 183], [2, CURL_WEIGHT_MAX * 2 + 1]),
  inputRange(CURL_INPUT_SWEEP, [1, 100]),
] as const;
/** curlRev 2's ranges: the throw's start x and the stroke's side. */
export const CURLING_INPUT_RANGES_V2 = [
  inputRange(CURL_INPUT_THROW, [-200, 200], [-183, 183], [2, CURL_WEIGHT_MAX * 2 + 1], [-CURL_START_MAX, CURL_START_MAX]),
  inputRange(CURL_INPUT_SWEEP, [1, 100], [-1, 1]),
] as const;
/** curlRev 5's ranges: the throw as curlRev 2–4, and the sweep tap (no brush strokes: a stroke is dropped and flagged). */
export const CURLING_INPUT_RANGES_V5 = [
  inputRange(CURL_INPUT_THROW, [-200, 200], [-183, 183], [2, CURL_WEIGHT_MAX * 2 + 1], [-CURL_START_MAX, CURL_START_MAX]),
  inputRange(CURL_INPUT_TAP, [1, 1]),
] as const;

/* ---------------- curlRev 7's delivery (Trial figures, docs/gameplay/games/curling.md), all here for tuning ---------------- */
/** How far behind the near hog line the stone waits (cm), and how much of that the push itself can cover. */
export const CURL7_RUNUP = 500;
export const CURL7_PUSH_MAX = 100;
/** From the finger's lift to the hog line (1 s), off the player's clock. */
export const CURL7_SLIDE_TICKS = 60;
/** The camera's swing from the aim to behind the hero as he pushes off (ticks). */
export const CURL7_SWING_TICKS = 24;
/** curlRev 7's ranges: the throw and the stroke as curlRev 6, and the push-off. */
export const CURLING_INPUT_RANGES_V7 = [...CURLING_INPUT_RANGES_V5, inputRange(CURL_INPUT_PUSH, [0, CURL7_PUSH_MAX], [-CURL_START_MAX, CURL_START_MAX])];

/** curlRev 9: how far across a throw may be aimed (cm): wide enough for either turn to reach anywhere in the house. */
export const CURL9_BROOM_MAX = 320;
/** curlRev 9's ranges: the throw, and the broom going down on the ice (1) or coming up (0). */
export const CURLING_INPUT_RANGES_V9 = [inputRange(CURL_INPUT_THROW, [-CURL9_BROOM_MAX, CURL9_BROOM_MAX], [-183, 183], [2, CURL_WEIGHT_MAX * 2 + 1], [-CURL_START_MAX, CURL_START_MAX]), inputRange(CURL_INPUT_TAP, [0, 1])] as const;

/* ---------------- curlRev 6's Trial figures (docs/gameplay/games/curling.md), all here for tuning ---------------- */
/** A delivery's points at rest on the button, and how many deliveries count. */
export const CURL6_STONE_PTS = 20;
export const CURL6_BEST = 6;
/** Where a delivery's points reach 0 (cm from the button: the edge of the 8-foot, the outer white ring). */
export const CURL6_EDGE = 120;
/** A counting stone's points in the final house, and how many count. */
export const CURL6_HOUSE_PTS = 20;
export const CURL6_HOUSE_BEST = 4;
/** The red throws come after these stones of yours. */
export const CURL6_RED_AFTER = [2, 4, 6] as const;

/* ---------------- curlRev 8's figures (Arcade B, 26 Dec 2026), all here for tuning ---------------- */
/** Your stones, and each one's points at rest on the button (the same line: 0 from CURL6_EDGE). Every one counts. */
export const CURL8_STONES = 4;
export const CURL8_STONE_PTS = 30;
/** The red throw comes after your first pair (curlRev 6's rhythm: after each pair but the last). */
export const CURL8_RED_AFTER = [2] as const;
/** The player's own clock. */
export const CURL8_CLOCK_S = 70;
export const CURL8_CLOCK_TICKS = CURL8_CLOCK_S * 60;

/* ---------------- curlRev 9's figures (30 Dec 2026), all here for tuning ---------------- */
/** From the finger's lift to the hog line: long enough for the camera to come back behind the hero without a jump. */
export const CURL9_SLIDE_TICKS = 78;
/** The clock waits this long after a stone (yours or the red's) stops, and at the start: time to read the house. */
export const CURL9_READ_TICKS = 60;
/** The longest one of your stones is let run (the slowest one, swept all the way, takes about 393). */
export const CURL9_TRAVEL_CAP = 450;
/** Where frost can lie on your stone's way (cm from the far tee), a band's length, and the clean ice kept between two. */
export const CURL9_FROST = { from: 2100, to: 760, least: 150, most: 250, gap: 60 } as const;
/** Each level's frost: how many bands a stone crosses, and how much harder an unswept one slows it (%). */
export const CURL9_FROST_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", { bands: number; pct: number }>> = {
  easy: { bands: 1, pct: 25 },
  normal: { bands: 2, pct: 30 },
  hard: { bands: 3, pct: 35 },
  expert: { bands: 3, pct: 45 },
};

/* ---------------- curlRev 10's figures (2 Jan 2027), all here for tuning ---------------- */
/** The clock stands still this long after a stone stops, and at the start: time to read what the next one is for. */
export const CURL10_READ_TICKS = 180;
/** The player's own clock: 25 s a stone (it still runs only while you aim). */
export const CURL10_CLOCK_TICKS = 100 * 60;
/** Each level's frost: the bands each of your four stones crosses in turn, and how much harder an unswept one slows it (%). */
export const CURL10_FROST_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", { bands: readonly number[]; pct: number }>> = {
  easy: { bands: [1, 1, 1, 2], pct: 20 },
  normal: { bands: [1, 2, 2, 3], pct: 28 },
  hard: { bands: [2, 2, 3, 3], pct: 34 },
  expert: { bands: [2, 3, 3, 4], pct: 40 },
};
/** A stone's points: all of them on the button, `near` at `nearCm`, and then a little less the further off it stops, to nothing at `edge` cm. */
export const CURL10_STONE_PTS = 35;
export const CURL10_STONE = { near: 12, nearCm: 100, edge: 640 };
/** The final house: each of your stones nearer than every red, up to `best`. */
export const CURL10_HOUSE_PTS = 20;
export const CURL10_HOUSE_BEST = 3;
const curl10Frost = (level: unknown) => CURL10_FROST_LEVELS[isCurlLevel(level) ? level : "normal"];

/** Your stones in a round on a revision. */
export function curlStonesFor(rev: number | null | undefined): number {
  return (rev ?? 1) >= 8 ? CURL8_STONES : CURLING_STONES;
}
/** The player's own clock on a revision (ticks). */
export function curlClockTicksFor(rev: number | null | undefined): number {
  if ((rev ?? 1) >= 10) return CURL10_CLOCK_TICKS;
  return (rev ?? 1) >= 8 ? CURL8_CLOCK_TICKS : CURLING_RUN_TICKS;
}

export const CURL_AIM = 0;
export const CURL_TRAVEL = 1;
export const CURL_DONE = 2;
/** curlRev 5: a red stone is shown (its whole path drawn) before the sim throws it. */
export const CURL_OPP_SHOW = 3;
/** curlRev 5: the red stone slides (unswept), then the sheet waits for your next stone. */
export const CURL_OPP_TRAVEL = 4;
/** curlRev 7: the hero slides on with the stone after the finger lifts, and lets go at the near hog line. */
export const CURL_SLIDE = 5;
/** curlRev 5: how long the red's path shows before it slides (1 s). */
export const CURL_OPP_SHOW_TICKS = 60;
/** curlRev 5: the red slides this many motion ticks a sim tick (about 2 s for a draw instead of 6). */
export const CURL_OPP_SPEED = 3;
/**
 * curlRev 6: the most ticks the player's clock can stand still (each red shown, then sliding to the travel cap; and a
 * last stone thrown on the buzzer running out), so the longest a run can be.
 */
export const CURL6_PAUSE_TICKS = CURL6_RED_AFTER.length * (CURL_OPP_SHOW_TICKS + CURL_TRAVEL_CAP / CURL_OPP_SPEED) + CURL_TRAVEL_CAP / CURL_OPP_SPEED;
export const CURL6_RUN_TICKS = CURLING_RUN_TICKS + CURL6_PAUSE_TICKS;
/** What the round's own time limit adds for them (ms; the puzzle's `pauseMs`). */
export const CURL6_PAUSE_MS = (CURL6_PAUSE_TICKS / 60) * 1000;
/** curlRev 7: and while the hero slides out with each stone. */
export const CURL7_PAUSE_TICKS = CURL6_PAUSE_TICKS + CURLING_STONES * CURL7_SLIDE_TICKS;
export const CURL7_RUN_TICKS = CURLING_RUN_TICKS + CURL7_PAUSE_TICKS;
export const CURL7_PAUSE_MS = (CURL7_PAUSE_TICKS / 60) * 1000;
/** curlRev 8: the same for its one red, a last stone running out and four slides. */
export const CURL8_PAUSE_TICKS = CURL8_RED_AFTER.length * (CURL_OPP_SHOW_TICKS + CURL_TRAVEL_CAP / CURL_OPP_SPEED) + CURL_TRAVEL_CAP / CURL_OPP_SPEED + CURL8_STONES * CURL7_SLIDE_TICKS;
export const CURL8_RUN_TICKS = CURL8_CLOCK_TICKS + CURL8_PAUSE_TICKS;
export const CURL8_PAUSE_MS = (CURL8_PAUSE_TICKS / 60) * 1000;
/** curlRev 9: your stones' own runs too, and the second to read the house before each and after the red. */
export const CURL9_PAUSE_TICKS =
  CURL8_RED_AFTER.length * (CURL_OPP_SHOW_TICKS + CURL_TRAVEL_CAP / CURL_OPP_SPEED + CURL9_READ_TICKS) + CURL8_STONES * (CURL9_READ_TICKS + CURL9_SLIDE_TICKS + CURL9_TRAVEL_CAP);
export const CURL9_RUN_TICKS = CURL8_CLOCK_TICKS + CURL9_PAUSE_TICKS;
export const CURL9_PAUSE_MS = (CURL9_PAUSE_TICKS / 60) * 1000;
/** curlRev 10: the same with its longer reads. */
export const CURL10_PAUSE_TICKS = CURL9_PAUSE_TICKS + (CURL8_RED_AFTER.length + CURL8_STONES) * (CURL10_READ_TICKS - CURL9_READ_TICKS);
export const CURL10_RUN_TICKS = CURL10_CLOCK_TICKS + CURL10_PAUSE_TICKS;
export const CURL10_PAUSE_MS = (CURL10_PAUSE_TICKS / 60) * 1000;
export const curlReadTicksFor = (rev: number): number => (rev >= 10 ? CURL10_READ_TICKS : CURL9_READ_TICKS);

/**
 * curlRev 5's sweep taps: each tap adds TAP_ADD to the carry meter (the state's `sweep`, capped at TAP_MAX), which loses
 * a sixteenth of itself and 1 more every tick (a leak, so the level it holds is in proportion to the tap rate: about
 * seven taps a second hold it at TAP_FULL, three a little under half, and it fades within half a second of the last
 * tap). At TAP_FULL and above the stone slows TAP_CARRY_PCT % less and curls TAP_STRAIGHT_PCT % less; below it, in
 * proportion.
 */
export const TAP_ADD = 100;
export const TAP_MAX = 240;
export const TAP_FULL = 200;
/** The meter's leak a tick: sweep >> TAP_LEAK_SHIFT, plus 1. */
export const TAP_LEAK_SHIFT = 4;
export const TAP_CARRY_PCT = 12;
export const TAP_STRAIGHT_PCT = 40;

export const TEAM_MINE = 0;
export const TEAM_THEIRS = 1;

/* ============================== The standard ============================== */

export const CURL_STONE_PTS = 15;
export const CURL_TAKEOUT_PTS = 30;
export const CURL_RED_PTS = 30;
export const CURL_HOLD_PTS = 20;

/** curlRev 1 and 2's spec (the same parts as curlRev 3's). */
export const CURLING_STD_SPEC_V2: StdSpec = {
  field: "curlRev",
  rev: CURLING_REV_V2,
  parts: [
    { key: "core", label: "Stones", max: 120, of: CURLING_STONES, item: "stone", how: `up to ${CURL_STONE_PTS} a stone by how close to the button it comes to rest` },
    { key: "takeouts", label: "Takeouts", max: CURL_TAKEOUT_PTS, of: 1, item: "takeout", how: "the opponent’s stones knocked out of the house, shared evenly" },
    { key: "redring", label: "Red ring", max: CURL_RED_PTS, of: CURLING_STONES, item: "stone", how: "3.75 a stone finishing in the 4-foot" },
    { key: "hold", label: "Holding shot", max: CURL_HOLD_PTS, of: 1, item: "shot", how: "finish with your stone nearest the button" },
  ],
};

/** curlRev 3's spec: the same parts and maximums, the core's line running out to 3.2 m from the button. */
export const CURLING_STD_SPEC_V3: StdSpec = {
  field: "curlRev",
  rev: CURLING_REV_V3,
  parts: [
    { key: "core", label: "Stones", max: 120, of: CURLING_STONES, item: "stone", how: `up to ${CURL_STONE_PTS} a stone by how close to the button it comes to rest (none from 3.2 m away)` },
    { key: "takeouts", label: "Takeouts", max: CURL_TAKEOUT_PTS, of: 1, item: "takeout", how: "the opponent’s stones knocked out of the house, shared evenly" },
    { key: "redring", label: "Red ring", max: CURL_RED_PTS, of: CURLING_STONES, item: "stone", how: "3.75 a stone finishing in the 4-foot" },
    { key: "hold", label: "Holding shot", max: CURL_HOLD_PTS, of: 1, item: "shot", how: "finish with your stone nearest the button" },
  ],
};

/**
 * curlRev 4's parts (re-fitted on the skill bands, docs/arcade-standard/curling.md "curlRev 4"): the core is the larger
 * share (the measure the count makes harder), on a straight line of closeness points full at CURL_V4_CORE_FULL (about
 * six and a third stones' worth on the button), and the three features are smaller (a weak player knocked the reds
 * about and held shot often enough that 30 / 30 / 20 left too little between the levels).
 */
export const CURL_V4_CORE_MAX = 150;
export const CURL_V4_CORE_FULL = 95;
/**
 * The levels (16 Nov 2026): Easy's core is full at fewer closeness points (its two reds far out, the whole path shown:
 * an average player's stones land a little off, and Easy is where they reach a star); Normal, Hard and Expert at 95.
 */
export const CURL_EASY_CORE_FULL = 60;
export function curlCoreFullFor(level: unknown): number {
  return level === "easy" ? CURL_EASY_CORE_FULL : CURL_V4_CORE_FULL;
}
export const CURL_V4_TAKEOUT_PTS = 20;
export const CURL_V4_RED_PTS = 20;
export const CURL_V4_HOLD_PTS = 10;

/** curlRev 4's spec: only stones nearer the button than every red in the house count towards the core. */
export const CURLING_STD_SPEC_V4: StdSpec = {
  field: "curlRev",
  rev: 4,
  parts: [
    { key: "core", label: "Stones", max: CURL_V4_CORE_MAX, of: CURLING_STONES, item: "stone", how: "a stone counts most on the button, less further out and nothing from 1.2 m, and only if it stops nearer than every red; about six on the button for all of it" },
    { key: "takeouts", label: "Takeouts", max: CURL_V4_TAKEOUT_PTS, of: 1, item: "takeout", how: "knock the red stones out of the house" },
    { key: "redring", label: "Red ring", max: CURL_V4_RED_PTS, of: CURLING_STONES, item: "stone", how: "2.5 for each stone that stops in the red ring" },
    { key: "hold", label: "Holding shot", max: CURL_V4_HOLD_PTS, of: 1, item: "shot", how: "finish with your stone nearest the button" },
  ],
};

/**
 * curlRev 5's parts (the signed Sports redesign, Dec 2026): Stones 150 (curlRev 4's count: each stone's closeness, only
 * for a stone nearer the button than every red in the house when it comes to rest, a straight line on their sum full at
 * curlCoreFullFor) and Takeouts 50 (every red of the end, the ones in the house at the start and the ones the red team
 * throws, out of the house at the end, shared evenly). The red ring and holding shot (points-only extras) are gone:
 * a stone on the button scores most closeness, and with every red out your stones hold shot anyway.
 */
export const CURL_V5_CORE_MAX = 150;
export const CURL_V5_TAKEOUT_PTS = 50;
export const CURLING_STD_SPEC_V5: StdSpec = {
  field: "curlRev",
  rev: 5,
  parts: [
    { key: "core", label: "Stones", max: CURL_V5_CORE_MAX, of: CURLING_STONES, item: "stone", how: "a stone counts most on the button, less further out and nothing from 1.2 m, and only if it stops nearer than every red; about six on the button for all of it" },
    { key: "takeouts", label: "Takeouts", max: CURL_V5_TAKEOUT_PTS, of: 1, item: "takeout", how: "every red stone out of the house at the end, the ones the red team throws too" },
  ],
};

/** curlRev 6's parts (the agreed gameplay, 22 Dec 2026): your best six deliveries, then the house as it stands at the end. */
export const CURLING_STD_SPEC_V6: StdSpec = {
  field: "curlRev",
  rev: 6,
  parts: [
    { key: "core", label: "Stones", max: CURL6_STONE_PTS * CURL6_BEST, of: CURL6_BEST, item: "stone", how: "up to 20 for each of your best six, by how close to the button it comes to rest (nothing outside the white ring)" },
    { key: "house", label: "Final house", max: CURL6_HOUSE_PTS * CURL6_HOUSE_BEST, of: CURL6_HOUSE_BEST, item: "stone", how: "20 for each of your stones in the house nearer the button than every red, up to four" },
  ],
};

/** curlRev 7's spec: curlRev 6's parts. */
export const CURLING_STD_SPEC_V7: StdSpec = { ...CURLING_STD_SPEC_V6, rev: 7 };

/** curlRev 8's parts (Arcade B, 26 Dec 2026): each of your four stones, then the house as it stands at the end. */
export const CURLING_STD_SPEC_V8: StdSpec = {
  field: "curlRev",
  rev: 8,
  parts: [
    { key: "core", label: "Stones", max: CURL8_STONE_PTS * CURL8_STONES, of: CURL8_STONES, item: "stone", how: "up to 30 for each of your four, by how close to the button it comes to rest (nothing outside the white ring)" },
    CURLING_STD_SPEC_V6.parts[1]!,
  ],
};

/** curlRev 9's spec: curlRev 8's parts. */
export const CURLING_STD_SPEC_V9: StdSpec = { ...CURLING_STD_SPEC_V8, rev: CURLING_REV_V9 };

/** curlRev 10's parts (2 Jan 2027): each of your four stones, worth something wherever it stops, then the three that hold the house. */
export const CURLING_STD_SPEC_V10: StdSpec = {
  field: "curlRev",
  rev: CURLING_REV_V10,
  parts: [
    { key: "core", label: "Stones", max: CURL10_STONE_PTS * CURL8_STONES, of: CURL8_STONES, item: "stone", how: "up to 35 for each of your four, by how close to the button it comes to rest (12 a metre away, and still a little when it stops short of the rings)" },
    { key: "house", label: "Final house", max: CURL10_HOUSE_PTS * CURL10_HOUSE_BEST, of: CURL10_HOUSE_BEST, item: "stone", how: "20 for each of your stones nearer the button than every red at the end, up to three" },
  ],
};
/** The dealt stamp's spec (curlRev 10). */
export const CURLING_STD_SPEC = CURLING_STD_SPEC_V10;

/* ================================= State ================================= */

export interface CurlingState {
  tick: number;
  rev: number;
  seed: number;
  phase: number;
  /** Stones in play order: the opponent's first (placed at init), then each thrown one. Positions in units. */
  x: number[];
  y: number[];
  vx: number[];
  vy: number[];
  team: number[];
  /** 1 while in play. */
  live: number[];
  /** The thrown stone's turn (+1 In, −1 Out); 0 for the opponent's. */
  curl: number[];
  /** How many opponent stones the seed placed. */
  theirs: number;
  /** Stones thrown so far. */
  thrown: number;
  /** The stone in travel (index), or −1. */
  active: number;
  travelTicks: number;
  sweep: number;
  /** curlRev 2: the bend meter (signed, − bends left); 0 on curlRev 1. */
  bend: number;
  /** Per throw: closeness points (0–15) and whether it came to rest in the 4-foot, when thrown. */
  pts: number[];
  four: number[];
  acted: number;
  over: number;
  /** Effects (display only): hits so far and the last hit's tick; the last throw's settle tick. */
  hits: number;
  hitTick: number;
  restTick: number;
  sweeps: number;
  /**
   * The level the sheet was dealt at (the Sports overhaul's levels, 15 Nov 2026): set only when it isn't Normal, so
   * every Normal state is exactly today's. Not in the checksum: the level's reds are (x, y).
   */
  lvl?: CurlLevel;
  /**
   * curlRev 5: the red team's throws, in order: [stone index, after your stone n, start x, broom x, broom y (cm), weight,
   * turn]. Set at init from the seed and the level (curlingRedsV5); never changed. Their stones sit at the front of the
   * arrays (so your stone k is index theirs + k on every revision), out of play and waiting until thrown.
   */
  redPlan?: readonly (readonly number[])[];
  /** curlRev 5: 1 while that red (index) waits to be thrown; 0 once thrown (or placed at the start). */
  wait?: number[];
  /** curlRev 5: the next red throw (index into redPlan) and the ticks its path has shown so far. */
  redNext?: number;
  redShow?: number;
  /** curlRev 5 (display only, not in the checksum): the carry the taps have given the stone in travel, in units. */
  gain?: number;
  gainV?: number;
  /** curlRev 6: the player's own time used (ticks; the red team's turns don't count), and 1 once it has run out. */
  clock?: number;
  late?: number;
  /** curlRev 7: how far the push has slid the stone out (cm), its pace a tick (units) and the camera's swing so far (ticks). */
  push?: number;
  pushX?: number;
  pushV?: number;
  swing?: number;
  /** curlRev 7: the throw the hero is sliding out with ([broom x, broom y, weight × 2 + turn, start x]) and his ticks so far. */
  held?: readonly number[] | null;
  slide?: number;
  /** curlRev 7: where the slide began (units from the waiting place) and where the stone is now. */
  slideFrom?: number;
  out?: number;
  /** curlRev 9: the frost on each of your stones' way ([nearer edge, further edge] cm from the far tee, first met first). Never changed. */
  frost?: readonly (readonly (readonly [number, number])[])[];
}

/** A tiny integer PRNG for the deal only (mulberry32); play never draws. */
function dealRng(seed: number): (n: number) => number {
  let a = seed >>> 0;
  return (n: number) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return n <= 1 ? 0 : ((t ^ (t >>> 14)) >>> 0) % n;
  };
}

/** The opponent's stones for a seed: 2 or 3 in the house, 25–85 cm from the button, clear of each other (cm). */
export function curlingOpponents(seed: number): { x: number; y: number }[] {
  const rnd = dealRng(seed ^ 0xc0e11e);
  const n = 2 + rnd(2);
  const out: { x: number; y: number }[] = [];
  for (let tries = 0; out.length < n && tries < 400; tries++) {
    const x = rnd(171) - 85;
    const y = rnd(171) - 85;
    const d2 = x * x + y * y;
    if (d2 < 25 * 25 || d2 > 85 * 85) continue;
    if (out.some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 40 * 40)) continue;
    out.push({ x, y });
  }
  return out;
}

/**
 * curlRev 4's opponents for a seed: exactly three red stones, their centres OPP_V4_MIN…OPP_V4_MAX cm from the button
 * (in the 4-foot and 8-foot, one of them out towards the 8-foot's edge), at least 40 cm apart: one within 70 cm and
 * one beyond it, so every sheet has a stone to beat near the button and one further out.
 */
export const OPP_V4_MIN = 35;
export const OPP_V4_MAX = 110;
export function curlingOpponentsV4(seed: number): { x: number; y: number }[] {
  const rnd = dealRng(seed ^ 0x4ed5c4);
  const out: { x: number; y: number }[] = [];
  for (let tries = 0; out.length < 3 && tries < 2000; tries++) {
    const x = rnd(2 * OPP_V4_MAX + 1) - OPP_V4_MAX;
    const y = rnd(2 * OPP_V4_MAX + 1) - OPP_V4_MAX;
    const d2 = x * x + y * y;
    if (d2 < OPP_V4_MIN * OPP_V4_MIN || d2 > OPP_V4_MAX * OPP_V4_MAX) continue;
    // The first stone close (within 70 cm), the second further out (beyond 70 cm), the third anywhere.
    if (out.length === 0 && d2 > 70 * 70) continue;
    if (out.length === 1 && d2 <= 70 * 70) continue;
    if (out.some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 40 * 40)) continue;
    out.push({ x, y });
  }
  return out;
}

/* ================================ Levels ================================ */

/**
 * Curl Champ's levels beyond Normal (the Sports overhaul, phase 2 step 4; Joe's agreed numbers): how many red stones
 * the end starts with and how far their centres lie from the button (cm). Normal is curlRev 4's three reds 35–110 cm
 * (curlingOpponentsV4), exactly. The level registry (src/lib/levels/gameLevels.ts) mirrors this table for the selectors
 * (curling-levels-check proves they agree). Play only on curlRev 4 (the stamp rooms deal); every older stamp is Normal.
 */
export type CurlLevel = "easy" | "hard" | "expert";
export const CURL_LEVEL_REDS: Readonly<Record<CurlLevel, { reds: number; minCm: number; maxCm: number }>> = {
  easy: { reds: 2, minCm: 60, maxCm: 130 },
  hard: { reds: 4, minCm: 30, maxCm: 90 },
  expert: { reds: 5, minCm: 20, maxCm: 70 },
};
const LEVEL_SALT: Readonly<Record<CurlLevel, number>> = { easy: 0x1e1ea5, hard: 0x2a7d03, expert: 0x3e9b11 };

/**
 * Each level's aids (display only; the stage reads them from the dealt puzzle's level): the power bar's gold HOUSE zone
 * and how much of the aim path shows (`part` for curlAimPath: 1 the whole path, 3 its first third, 0 none). Normal is
 * today's: the zone and the first third.
 */
export interface CurlAids {
  houseZone: boolean;
  aimPart: 0 | 1 | 3;
}
export const CURL_NORMAL_AIDS: CurlAids = { houseZone: true, aimPart: 3 };
export const CURL_LEVEL_AIDS: Readonly<Record<CurlLevel, CurlAids>> = {
  easy: { houseZone: true, aimPart: 1 },
  hard: { houseZone: true, aimPart: 3 },
  expert: { houseZone: false, aimPart: 0 },
};
export function curlAidsFor(level: unknown): CurlAids {
  return isCurlLevel(level) ? CURL_LEVEL_AIDS[level] : CURL_NORMAL_AIDS;
}

export function isCurlLevel(v: unknown): v is CurlLevel {
  return v === "easy" || v === "hard" || v === "expert";
}

/**
 * A level's red stones for a seed: exactly the level's count, centres within its range of the button, at least 40 cm
 * apart; the first in the nearer half of the range and the second in the further half, so each sheet has a stone to
 * beat near the button and one further out. No level (Normal): curlRev 4's three reds, exactly.
 */
export function curlingOpponentsAt(seed: number, level?: CurlLevel | null): { x: number; y: number }[] {
  if (!level) return curlingOpponentsV4(seed);
  const { reds, minCm, maxCm } = CURL_LEVEL_REDS[level];
  const mid = (minCm + maxCm) >> 1;
  const rnd = dealRng(seed ^ 0x4ed5c4 ^ LEVEL_SALT[level]);
  const out: { x: number; y: number }[] = [];
  for (let tries = 0; out.length < reds && tries < 4000; tries++) {
    const x = rnd(2 * maxCm + 1) - maxCm;
    const y = rnd(2 * maxCm + 1) - maxCm;
    const d2 = x * x + y * y;
    if (d2 < minCm * minCm || d2 > maxCm * maxCm) continue;
    if (out.length === 0 && d2 > mid * mid) continue;
    if (out.length === 1 && d2 <= mid * mid) continue;
    if (out.some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 40 * 40)) continue;
    out.push({ x, y });
  }
  return out;
}

/**
 * curlRev 5's red team, per level (the signed Sports redesign, Dec 2026): how many reds sit in the house when the end
 * starts (`placed`), after which of your stones the red team throws one of its own (`after`: 1 is after your first),
 * and the band of distances from the button (cm) every red is placed in or aimed at. Normal keeps curlRev 4's band.
 */
export interface CurlRedsSpec {
  placed: number;
  after: readonly number[];
  minCm: number;
  maxCm: number;
}
export const CURL_REDS_V5: Readonly<Record<CurlLevel | "normal", CurlRedsSpec>> = {
  easy: { placed: 1, after: [2, 4], minCm: 60, maxCm: 130 },
  normal: { placed: 1, after: [1, 3, 5], minCm: 35, maxCm: 110 },
  hard: { placed: 2, after: [1, 3, 5], minCm: 30, maxCm: 90 },
  expert: { placed: 2, after: [1, 3, 5, 6], minCm: 20, maxCm: 70 },
};
const V5_SALT: Readonly<Record<CurlLevel | "normal", number>> = { normal: 0x5c0e15, easy: 0x5e1ea5, hard: 0x5a7d03, expert: 0x5e9b11 };

/**
 * curlRev 6's red team (the agreed gameplay): the same schedule at every level, two in the house and one after your 2nd,
 * 4th and 6th stones; a level only tightens where they sit and are aimed (curlRev 5's bands).
 */
export const CURL_REDS_V6: Readonly<Record<CurlLevel | "normal", CurlRedsSpec>> = {
  easy: { placed: 2, after: CURL6_RED_AFTER, minCm: 60, maxCm: 130 },
  normal: { placed: 2, after: CURL6_RED_AFTER, minCm: 35, maxCm: 110 },
  hard: { placed: 2, after: CURL6_RED_AFTER, minCm: 30, maxCm: 90 },
  expert: { placed: 2, after: CURL6_RED_AFTER, minCm: 20, maxCm: 70 },
};
/** curlRev 8's red team: curlRev 6's two in the house and its bands, with its one throw after your 2nd stone. */
export const CURL_REDS_V8: Readonly<Record<CurlLevel | "normal", CurlRedsSpec>> = {
  easy: { ...CURL_REDS_V6.easy, after: CURL8_RED_AFTER },
  normal: { ...CURL_REDS_V6.normal, after: CURL8_RED_AFTER },
  hard: { ...CURL_REDS_V6.hard, after: CURL8_RED_AFTER },
  expert: { ...CURL_REDS_V6.expert, after: CURL8_RED_AFTER },
};

/** Where an unswept stone thrown on an empty sheet comes to rest (units), and whether it is still in play. */
export function curlRestAt(startX: number, broomX: number, broomY: number, weight: number, turn: number, rev = CURLING_REV): { x: number; y: number; live: boolean } {
  const v = curlRelease(broomX, broomY, weight, startX, rev);
  const s = { x: [startX * CU], y: [HOG_NEAR * CU], vx: [v.vx], vy: [v.vy], live: [1], curl: [turn === 0 ? 1 : -1] };
  for (let t = 0; t < CURL_TRAVEL_CAP; t++) {
    if (!curlMotionTick(s, 0).moving || !s.live[0]) break;
  }
  return { x: s.x[0]!, y: s.y[0]!, live: s.live[0] === 1 };
}

/**
 * The red throw (start x, broom x, broom y, weight; cm and 1…1000) that brings an unswept stone with this turn to rest
 * at (tx, ty) cm on an empty sheet, found through the sim's own motion: the weight by bisection on the depth, the broom
 * moved across by the miss, four times. Integer only, so every phone and the server find the same throw.
 */
export function curlRedThrow(tx: number, ty: number, turn: number, startX = 0): [number, number, number, number] {
  const weightFor = (bx: number): number => {
    let lo = 1;
    let hi = CURL_WEIGHT_MAX;
    // The least weight that reaches past ty (y falls as the weight grows).
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      const r = curlRestAt(startX, bx, 0, mid, turn, 5);
      if (!r.live || r.y <= ty * CU) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  let bx = tx;
  let w = weightFor(bx);
  for (let it = 0; it < 4; it++) {
    const r = curlRestAt(startX, bx, 0, w, turn, 5);
    const miss = Math.round((tx * CU - r.x) / CU);
    if (miss === 0) break;
    bx = clampInt(bx + miss, -200, 200);
    w = weightFor(bx);
  }
  return [startX, bx, 0, w];
}

/**
 * curlRev 5's reds for a seed and level: the reds in the house at the start (cm, as curlingOpponentsAt places them: the
 * first in the nearer half of the band, the second in the further half, the rest anywhere, 40 cm apart) and the red
 * team's throws, each aimed at its own seeded spot in the band with a seeded turn, after the level's stones.
 */
export function curlingRedsV5(seed: number, level?: CurlLevel | null, reds: Readonly<Record<CurlLevel | "normal", CurlRedsSpec>> = CURL_REDS_V5): { placed: { x: number; y: number }[]; thrown: { after: number; x: number; y: number; turn: number; throw: [number, number, number, number] }[] } {
  const spec = reds[level ?? "normal"];
  const { minCm, maxCm } = spec;
  const mid = (minCm + maxCm) >> 1;
  const rnd = dealRng(seed ^ V5_SALT[level ?? "normal"]);
  const pick = (k: number, apart: readonly { x: number; y: number }[]): { x: number; y: number } => {
    for (let tries = 0; tries < 4000; tries++) {
      const x = rnd(2 * maxCm + 1) - maxCm;
      const y = rnd(2 * maxCm + 1) - maxCm;
      const d2 = x * x + y * y;
      if (d2 < minCm * minCm || d2 > maxCm * maxCm) continue;
      if (k === 0 && d2 > mid * mid) continue;
      if (k === 1 && d2 <= mid * mid) continue;
      if (apart.some((o) => (o.x - x) * (o.x - x) + (o.y - y) * (o.y - y) < 40 * 40)) continue;
      return { x, y };
    }
    return { x: 0, y: -mid };
  };
  const placed: { x: number; y: number }[] = [];
  for (let k = 0; k < spec.placed; k++) placed.push(pick(k, placed));
  const aims: { x: number; y: number }[] = [];
  const thrown = spec.after.map((after, j) => {
    const at = pick(spec.placed + j, [...placed, ...aims]);
    aims.push(at);
    const turn = rnd(2);
    return { after, x: at.x, y: at.y, turn, throw: curlRedThrow(at.x, at.y, turn) };
  });
  return { placed, thrown };
}

/**
 * curlRev 9's frost for a seed and level: for each of your stones, its bands along the sheet, one in each equal stretch of
 * CURL9_FROST so there is always clean ice between them. The same for everyone.
 */
export function curlFrost(seed: number, level?: CurlLevel | null, rev = CURLING_REV_V9): [number, number][][] {
  const { from, to, least, most, gap } = CURL9_FROST;
  const rnd = dealRng(seed ^ 0xf0057);
  return Array.from({ length: CURL8_STONES }, (_, stone) => {
    const bands = rev >= 10 ? curl10Frost(level).bands[stone]! : CURL9_FROST_LEVELS[level ?? "normal"].bands;
    const span = idiv(from - to, bands);
    return Array.from({ length: bands }, (_, k): [number, number] => {
      const long = least + rnd(most - least + 1);
      const start = from - span * k - rnd(span - long - gap + 1);
      return [start, start - long];
    });
  });
}
/** Whether your stone `k` (from 0) is on frost with its centre at `y` (units). */
export function curlOnFrost(s: Pick<CurlingState, "frost">, k: number, y: number): boolean {
  const way = s.frost?.[k];
  return way !== undefined && way.some(([a, b]) => y <= a * CU && y >= b * CU);
}
/** curlRev 9: what the ice does to your stone in travel this tick, swept or not (curlMotionTick's brush). */
export function curlIceUnder(s: Pick<CurlingState, "frost" | "lvl" | "theirs" | "rev">, i: number, y: number, swept: boolean): CurlBrush {
  const frosted = curlOnFrost(s, i - s.theirs, y);
  return { i, carry: 0, bend: 0, tap: swept && !frosted ? TAP_FULL : 0, frost: frosted && !swept ? (s.rev >= 10 ? curl10Frost(s.lvl) : CURL9_FROST_LEVELS[s.lvl ?? "normal"]).pct : 0 };
}

function initState(seed: number, rev: number, level?: CurlLevel | null): CurlingState {
  const lvl = rev >= 4 && level ? level : null;
  if (rev >= 5) return initStateV5(seed, lvl, rev);
  const opp = rev >= 4 ? curlingOpponentsAt(seed, lvl) : curlingOpponents(seed);
  return {
    tick: 0,
    rev,
    seed,
    phase: CURL_AIM,
    x: opp.map((o) => o.x * CU),
    y: opp.map((o) => o.y * CU),
    vx: opp.map(() => 0),
    vy: opp.map(() => 0),
    team: opp.map(() => TEAM_THEIRS),
    live: opp.map(() => 1),
    curl: opp.map(() => 0),
    theirs: opp.length,
    thrown: 0,
    active: -1,
    travelTicks: 0,
    sweep: 0,
    bend: 0,
    pts: [],
    four: [],
    acted: 0,
    over: 0,
    hits: 0,
    hitTick: 0,
    restTick: 0,
    sweeps: 0,
    ...(lvl ? { lvl } : {}),
  };
}

/** curlRev 5's start: the placed reds in play, the red team's stones waiting (out of play) behind them, then yours. */
function initStateV5(seed: number, lvl: CurlLevel | null, rev: number): CurlingState {
  const reds = curlingRedsV5(seed, lvl, rev >= 8 ? CURL_REDS_V8 : rev >= 6 ? CURL_REDS_V6 : CURL_REDS_V5);
  const n = reds.placed.length + reds.thrown.length;
  const at = [...reds.placed, ...reds.thrown.map(() => ({ x: 0, y: HOG_NEAR }))];
  return {
    tick: 0,
    rev,
    seed,
    phase: CURL_AIM,
    x: at.map((o) => o.x * CU),
    y: at.map((o) => o.y * CU),
    vx: at.map(() => 0),
    vy: at.map(() => 0),
    team: at.map(() => TEAM_THEIRS),
    live: at.map((_, i) => (i < reds.placed.length ? 1 : 0)),
    curl: at.map(() => 0),
    theirs: n,
    thrown: 0,
    active: -1,
    travelTicks: 0,
    sweep: 0,
    bend: 0,
    pts: [],
    four: [],
    acted: 0,
    over: 0,
    hits: 0,
    hitTick: 0,
    restTick: 0,
    sweeps: 0,
    ...(lvl ? { lvl } : {}),
    redPlan: reds.thrown.map((r, j) => [reds.placed.length + j, r.after, ...r.throw, r.turn]),
    wait: at.map((_, i) => (i < reds.placed.length ? 0 : 1)),
    redNext: 0,
    redShow: 0,
    gain: 0,
    gainV: 0,
    ...(rev >= 6 ? { clock: 0, late: 0 } : {}),
    ...(rev >= 7 ? { push: 0, pushX: 0, pushV: 0, swing: 0, held: null, slide: 0, slideFrom: 0, out: 0 } : {}),
    ...(rev >= 9 ? { frost: curlFrost(seed, lvl, rev) } : {}),
  };
}

/**
 * A throw's release velocity (units a tick) towards the broom (cm) at a weight 1…1000, from `startX` cm across on the
 * near hog line (curlRev 2; 0, the centre line, on curlRev 1).
 */
export function curlRelease(broomX: number, broomY: number, weight: number, startX = 0, rev = CURLING_REV_V1): { vx: number; vy: number } {
  const w = clampInt(Math.trunc(weight), 1, CURL_WEIGHT_MAX);
  const speed = rev >= 3 ? cm(CURL_VMIN_V3) + idiv(cm(CURL_VMAX_V3 - CURL_VMIN_V3) * w, CURL_WEIGHT_MAX) : CURL_VMIN * CU + idiv((CURL_VMAX - CURL_VMIN) * CU * w, CURL_WEIGHT_MAX);
  const dx = (broomX - startX) * CU;
  const dy = (broomY - HOG_NEAR) * CU;
  const l = ilen(dx, dy);
  return { vx: idiv(dx * speed, l), vy: idiv(dy * speed, l) };
}

/** A stone centre's distance from the button (units). */
export function curlDist(x: number, y: number): number {
  return isqrt(x * x + y * y);
}

/**
 * A stone is judged as curlers see it, by the circles it touches: "on the button" when any of it is over the button,
 * "in the 4-foot" or "in the house" likewise (its centre within the circle's radius plus its own).
 */
export const ON_BUTTON = BUTTON_R + STONE_R;
export const IN_FOUR_FOOT = FOUR_FOOT_R + STONE_R;
export const IN_HOUSE = HOUSE_R + STONE_R;

/** Closeness points for a stone resting at (x, y): 15 on the button, falling evenly to 0 where it leaves the house. */
export function curlStonePoints(x: number, y: number): number {
  const d = curlDist(x, y);
  return stdLine(CURL_STONE_PTS, Math.max(0, cm(IN_HOUSE) - d), cm(IN_HOUSE - ON_BUTTON));
}

/**
 * curlRev 3's core line (re-fitted, 1 Nov 2026): full CURL_STONE_PTS while the stone touches the button (as before),
 * falling evenly to 0 at CORE_EDGE_V3 cm from the button (3.2 m: about 1.2 m past the house, where curlRev 1 and 2 hit
 * 0 at its edge), so a near miss scores a little. Fitted on the skill bands (docs/arcade-standard/curling.md).
 */
export const CORE_FULL_V3 = ON_BUTTON;
export const CORE_EDGE_V3 = 320;

/** Closeness points on a revision's line (curlRev 1 and 2: curlStonePoints; curlRev 3: the re-fitted line). */
export function curlStonePointsFor(rev: number, x: number, y: number): number {
  if (rev < 3) return curlStonePoints(x, y);
  if (rev >= 10) {
    const far = curlDist(x, y);
    const { near, nearCm, edge } = CURL10_STONE;
    return far <= cm(nearCm)
      ? near + stdLine(CURL10_STONE_PTS - near, Math.max(0, cm(nearCm) - far), cm(nearCm - CORE_FULL_V3))
      : stdLine(near, Math.max(0, cm(edge) - far), cm(edge - nearCm));
  }
  if (rev >= 6) return stdLine(curlStoneMax(rev), Math.max(0, cm(CURL6_EDGE) - curlDist(x, y)), cm(CURL6_EDGE - CORE_FULL_V3));
  const edge = rev >= 4 ? CORE_EDGE_V4 : CORE_EDGE_V3;
  const d = curlDist(x, y);
  return stdLine(CURL_STONE_PTS, Math.max(0, cm(edge) - d), cm(edge - CORE_FULL_V3));
}

/** A delivery's most points on a revision (a stone on the button). */
export function curlStoneMax(rev: number): number {
  return rev >= 10 ? CURL10_STONE_PTS : rev >= 8 ? CURL8_STONE_PTS : rev >= 6 ? CURL6_STONE_PTS : CURL_STONE_PTS;
}

/** curlRev 4's core line: full on the button, 0 at CORE_EDGE_V4 cm from it (1.2 m, about the 8-foot's edge: fitted on the skill bands). */
export const CORE_EDGE_V4 = 120;

/**
 * curlRev 4's count (curling's rule): stone i, at rest, counts when it is nearer the button than every opponent stone
 * in the house (touching counts as in). With no red in the house every stone counts.
 */
export function curlCounts(s: Pick<CurlingState, "x" | "y" | "live" | "team">, i: number): boolean {
  const d = curlDist(s.x[i]!, s.y[i]!);
  for (let j = 0; j < s.x.length; j++) {
    if (j === i || s.team[j] !== TEAM_THEIRS || !s.live[j] || !curlInHouse(s.x[j]!, s.y[j]!)) continue;
    if (curlDist(s.x[j]!, s.y[j]!) <= d) return false;
  }
  return true;
}

/** True when a stone at (x, y) is in the house (touching it counts). */
export function curlInHouse(x: number, y: number): boolean {
  return curlDist(x, y) <= cm(IN_HOUSE);
}

/**
 * The sheet's motion for one tick (mutates the stone arrays): substeps of travel and collisions, then each moving
 * stone's curl, slowing, stop and out-of-play checks. The sim and every script that searches throws
 * (scripts/curling-oracle.ts) move stones through this one function. Returns hits this tick and whether anything moves.
 */
/**
 * curlRev 2's brushing for one stone (index i): the carry meter (0…CARRY_MAX) and the bend meter (± BEND_MAX). Without
 * it (curlRev 1, or nobody brushing) the motion is curlRev 1's exactly.
 */
export interface CurlBrush {
  i: number;
  carry: number;
  bend: number;
  /** curlRev 5: the tap meter (0…TAP_MAX); when set, the taps' carry and straightening replace curlRev 2's brushing. */
  tap?: number;
  /** curlRev 9: frost under the stone slows it this much harder (%). */
  frost?: number;
}

export function curlMotionTick(s: Pick<CurlingState, "x" | "y" | "vx" | "vy" | "live" | "curl">, sweep: number, brush?: CurlBrush | null): { hits: number; moving: boolean } {
  const n = s.x.length;
  const reach = cm(STONE_R * 2);
  let hits = 0;
  const a = { x: 0, y: 0, vx: 0, vy: 0 };
  const b = { x: 0, y: 0, vx: 0, vy: 0 };
  for (let sub = 0; sub < SUB; sub++) {
    for (let i = 0; i < n; i++) {
      if (!s.live[i] || (s.vx[i] === 0 && s.vy[i] === 0)) continue;
      s.x[i] = s.x[i]! + idiv(s.vx[i]!, SUB);
      s.y[i] = s.y[i]! + idiv(s.vy[i]!, SUB);
    }
    for (let i = 0; i < n; i++) {
      if (!s.live[i]) continue;
      for (let j = i + 1; j < n; j++) {
        if (!s.live[j]) continue;
        if (s.vx[i] === 0 && s.vy[i] === 0 && s.vx[j] === 0 && s.vy[j] === 0) continue;
        const dx = s.x[j]! - s.x[i]!;
        const dy = s.y[j]! - s.y[i]!;
        if (dx > reach || dx < -reach || dy > reach || dy < -reach) continue;
        a.x = s.x[i]!; a.y = s.y[i]!; a.vx = s.vx[i]!; a.vy = s.vy[i]!;
        b.x = s.x[j]!; b.y = s.y[j]!; b.vx = s.vx[j]!; b.vy = s.vy[j]!;
        if (collideEqual(a, b, reach, CURL_E)) {
          if (a.vx !== s.vx[i] || a.vy !== s.vy[i]) hits++;
          s.x[i] = a.x; s.y[i] = a.y; s.vx[i] = a.vx; s.vy[i] = a.vy;
          s.x[j] = b.x; s.y[j] = b.y; s.vx[j] = b.vx; s.vy[j] = b.vy;
        }
      }
    }
  }
  const eff = Math.min(sweep, SWEEP_FULL);
  const decel = CURL_DECEL - idiv(CURL_DECEL * 3 * eff, SWEEP_FULL * 10);
  let moving = false;
  const edge = cm(SHEET_HALF_W - STONE_R);
  const back = cm(BACK_FAR - STONE_R);
  for (let i = 0; i < n; i++) {
    if (!s.live[i]) continue;
    let vx = s.vx[i]!;
    let vy = s.vy[i]!;
    if (vx === 0 && vy === 0) continue;
    const sp = ilen(vx, vy);
    const tapEff = brush && brush.i === i && brush.tap !== undefined ? Math.min(Math.max(0, brush.tap), TAP_FULL) : -1;
    if (s.curl[i]) {
      // Across the travel (right of it for an in-turn), stronger as the stone slows; sweeping halves it at full effect.
      let pull = idiv(CURL_A * CURL_VS, sp + CURL_VS);
      pull -= idiv(pull * eff, SWEEP_FULL * 2);
      // curlRev 5: taps straighten it (TAP_STRAIGHT_PCT % less at the full meter).
      if (tapEff > 0) pull -= idiv(pull * TAP_STRAIGHT_PCT * tapEff, TAP_FULL * 100);
      const ox = vx;
      vx += idiv(-vy * pull * s.curl[i]!, sp);
      vy += idiv(ox * pull * s.curl[i]!, sp);
    }
    let slow = decel;
    if (tapEff >= 0) {
      // curlRev 5: the taps' carry eases the slowing (TAP_CARRY_PCT % at the full meter).
      slow = CURL_DECEL - idiv(CURL_DECEL * TAP_CARRY_PCT * tapEff, TAP_FULL * 100);
      if (brush!.frost) slow += idiv(CURL_DECEL * brush!.frost, 100);
    } else if (brush && brush.i === i) {
      // curlRev 2: the brushed side pulls the stone across the sheet; the carry eases the slowing a little.
      const bend = clampInt(brush.bend, -BEND_FULL, BEND_FULL);
      vx += idiv(bend * BEND_A, BEND_FULL);
      slow = CURL_DECEL - idiv(CURL_DECEL * BRUSH_CARRY_PCT * Math.min(Math.max(0, brush.carry), SWEEP_FULL), SWEEP_FULL * 100);
    }
    const sp2 = ilen(vx, vy);
    const ns = sp2 - slow;
    if (ns <= CURL_STOP_V) {
      vx = 0;
      vy = 0;
    } else {
      vx = idiv(vx * ns, sp2);
      vy = idiv(vy * ns, sp2);
      moving = true;
    }
    s.vx[i] = vx;
    s.vy[i] = vy;
    if (s.x[i]! > edge || s.x[i]! < -edge || s.y[i]! < back) {
      s.live[i] = 0;
      s.vx[i] = 0;
      s.vy[i] = 0;
    }
  }
  return { hits, moving };
}

/** Judges the stone just thrown once everything has stopped (the hog line first). */
function settle(s: CurlingState): void {
  const i = s.active;
  if (s.live[i] && s.y[i]! > cm(HOG_FAR)) s.live[i] = 0;
  const inPlay = s.live[i] === 1;
  // A stone at rest has stopped turning: if it is struck later it slides straight.
  s.curl[i] = 0;
  // curlRev 4: only a stone nearer the button than every red in the house scores its closeness.
  // curlRev 6: every delivery scores where it comes to rest; the reds matter to the final house alone.
  s.pts.push(inPlay && (s.rev < 4 || s.rev >= 6 || curlCounts(s, i)) ? curlStonePointsFor(s.rev, s.x[i]!, s.y[i]!) : 0);
  s.four.push(inPlay && curlDist(s.x[i]!, s.y[i]!) <= cm(IN_FOUR_FOOT) ? 1 : 0);
  s.active = -1;
  s.sweep = 0;
  s.bend = 0;
  s.restTick = s.tick;
  if (s.thrown >= curlStonesFor(s.rev)) {
    s.over = 1;
    s.phase = CURL_DONE;
  } else if (s.rev >= 5 && s.redPlan && (s.redNext ?? 0) < s.redPlan.length && s.redPlan[s.redNext ?? 0]![1] === s.thrown) {
    // curlRev 5: the red team throws now; its path shows first.
    s.phase = CURL_OPP_SHOW;
    s.redShow = 0;
  } else s.phase = CURL_AIM;
  endIfFull(s);
}

/** curlRev 6: with no red still to come and every part full, the 200 is sure and the end is over. */
function endIfFull(s: CurlingState): void {
  if (s.rev < 6 || s.over || (s.redNext ?? 0) < (s.redPlan?.length ?? 0)) return;
  if (!curlingStdParts(s)!.every((p) => p.points === p.max)) return;
  s.over = 1;
  s.phase = CURL_DONE;
}

/** curlRev 5: the red team's stone, once it stops (the hog rule; it stops turning), then your next stone. */
function settleRed(s: CurlingState): void {
  const i = s.active;
  if (s.live[i] && s.y[i]! > cm(HOG_FAR)) s.live[i] = 0;
  s.curl[i] = 0;
  s.active = -1;
  s.restTick = s.tick;
  s.phase = CURL_AIM;
  endIfFull(s);
}

/** curlRev 5: the red team's next throw as the sim releases it: [stone index, start x, broom x, broom y, weight, turn]. */
export function curlNextRed(s: Pick<CurlingState, "redPlan" | "redNext">): { i: number; sx: number; bx: number; by: number; w: number; turn: number } | null {
  const r = s.redPlan?.[s.redNext ?? 0];
  return r ? { i: r[0]!, sx: r[2]!, bx: r[3]!, by: r[4]!, w: r[5]!, turn: r[6]! } : null;
}

function copy(p: CurlingState): CurlingState {
  const c: CurlingState = { ...p, x: p.x.slice(), y: p.y.slice(), vx: p.vx.slice(), vy: p.vy.slice(), live: p.live.slice(), team: p.team, curl: p.curl.slice(), pts: p.pts.slice(), four: p.four.slice() };
  if (p.wait) c.wait = p.wait.slice();
  return c;
}

/** The stone leaves the hand at the near hog line. */
function release(s: CurlingState, broomX: number, broomY: number, c: number, d: number): void {
  const weight = c >> 1;
  const turn = c & 1;
  const startX = s.rev >= 2 ? clampInt(Math.trunc(d), -CURL_START_MAX, CURL_START_MAX) : 0;
  const v = curlRelease(broomX, broomY, weight, startX, s.rev);
  s.x.push(startX * CU);
  s.y.push(HOG_NEAR * CU);
  s.vx.push(v.vx);
  s.vy.push(v.vy);
  s.team = [...s.team, TEAM_MINE];
  s.live.push(1);
  s.curl.push(turn === 0 ? 1 : -1);
  s.active = s.x.length - 1;
  s.thrown += 1;
  s.travelTicks = 0;
  s.sweep = 0;
  s.bend = 0;
  if (s.rev >= 5) {
    s.gain = 0;
    s.gainV = 0;
  }
  s.phase = CURL_TRAVEL;
  s.acted = 1;
}

/** From the finger's lift to the hog line on a revision (ticks). */
export function curlSlideTicksFor(rev: number | null | undefined): number {
  return (rev ?? 1) >= 9 ? CURL9_SLIDE_TICKS : CURL7_SLIDE_TICKS;
}

/** curlRev 9's stone in travel: one tick on ice swept or not, frost and all. */
function stepSwept(s: CurlingState, input: ArcadeInputEvent | null): void {
  if (input && input.k === CURL_INPUT_TAP) s.sweep = input.a && s.live[s.active] ? 100 : 0;
  s.travelTicks += 1;
  const swept = s.sweep > 0;
  // A count for the brooms' sound and the brush's stroke.
  if (swept && s.travelTicks % 10 === 0) s.sweeps += 1;
  const r = curlMotionTick(s, 0, curlIceUnder(s, s.active, s.y[s.active]!, swept));
  if (r.hits > 0) {
    s.hits += r.hits;
    s.hitTick = s.tick;
  }
  if (r.moving && s.travelTicks < CURL9_TRAVEL_CAP) return;
  for (let i = 0; i < s.x.length; i++) {
    s.vx[i] = 0;
    s.vy[i] = 0;
  }
  settle(s);
}

/** curlRev 7, before the lift: the stone goes out under the finger's push, and the lift starts the slide. */
function stepPush(s: CurlingState, input: ArcadeInputEvent | null): void {
  const was = s.out ?? 0;
  if (input && input.k === CURL_INPUT_PUSH) {
    s.push = clampInt(Math.trunc(input.a), 0, CURL7_PUSH_MAX);
    s.pushX = clampInt(Math.trunc(input.b), -CURL_START_MAX, CURL_START_MAX);
  }
  // He follows the finger: a third of the way there each tick, back to his place when it lets go.
  const to = (s.push ?? 0) * CU;
  const step = idiv(to - was, 3);
  s.out = step === 0 ? to : was + step;
  s.pushV = s.out - was;
  s.swing = clampInt((s.swing ?? 0) + (to > 0 ? 1 : -1), 0, CURL7_SWING_TICKS);
  if (input && input.k === CURL_INPUT_THROW) {
    s.held = [input.a, input.b, input.c, input.d];
    s.pushX = clampInt(Math.trunc(input.d), -CURL_START_MAX, CURL_START_MAX);
    s.slide = 0;
    s.slideFrom = s.out;
    s.swing = Math.max(1, s.swing);
    s.phase = CURL_SLIDE;
  }
}

/**
 * curlRev 7: where the stone is `slide` ticks after the lift (units from its waiting place): a smooth run from the push's own
 * place and pace to the hog line, reaching it at the throw's release speed. Whole numbers only.
 */
function slideOut(s: CurlingState): number {
  const T = curlSlideTicksFor(s.rev);
  const t = s.slide ?? 0;
  const [a, b, c, d] = s.held as readonly [number, number, number, number];
  const v = curlRelease(a, b, c >> 1, d, s.rev);
  const pace = ilen(v.vx, v.vy);
  const from = s.slideFrom ?? 0;
  const run = CURL7_RUNUP * CU - from;
  const v0 = clampInt(s.pushV ?? 0, 0, pace);
  return from + idiv(run * t * t * (3 * T - 2 * t), T * T * T) + idiv(v0 * t * (T - t) * (T - t), T * T) - idiv(pace * t * t * (T - t), T * T);
}

/** curlRev 7: the stone in the hero's hands (cm on the sheet): behind the start, on the line it will be thrown along. */
export function curlHeldAt(s: Pick<CurlingState, "out" | "held">, aim: { startX?: number; broomX: number; broomY: number }): { x: number; y: number } {
  const [bx, by, , sx] = s.held ?? [aim.broomX, aim.broomY, 0, aim.startX ?? 0];
  const back = CURL7_RUNUP - (s.out ?? 0) / CU;
  return { x: sx! - ((bx! - sx!) * back) / (HOG_NEAR - by!), y: HOG_NEAR + back };
}

function stepState(prev: CurlingState, input: ArcadeInputEvent | null): CurlingState {
  if (prev.over) return prev;
  const s = copy(prev);
  s.tick += 1;
  // curlRev 6: the player's own time runs while they aim and while their stone travels, never in the red team's turn.
  // curlRev 9: only while they aim, from a second after the last stone stopped.
  if (s.rev >= 9 ? s.phase === CURL_AIM && s.tick - s.restTick > curlReadTicksFor(s.rev) : s.rev >= 6 && (s.phase === CURL_AIM || s.phase === CURL_TRAVEL) && !s.late) s.clock = (s.clock ?? 0) + 1;
  if (s.phase === CURL_AIM) {
    if (s.rev >= 7) stepPush(s, s.rev >= 9 && input?.k !== CURL_INPUT_THROW ? null : input);
    else if (input && input.k === CURL_INPUT_THROW) release(s, input.a, input.b, input.c, input.d);
  } else if (s.phase === CURL_SLIDE) {
    s.swing = Math.min(CURL7_SWING_TICKS, (s.swing ?? 0) + 1);
    s.slide = (s.slide ?? 0) + 1;
    s.out = slideOut(s);
    if (s.slide >= curlSlideTicksFor(s.rev)) {
      const [a, b, c, d] = s.held as readonly [number, number, number, number];
      s.held = null;
      s.push = s.pushV = s.slide = s.slideFrom = s.out = s.swing = 0;
      release(s, a, b, c, d);
    }
  } else if (s.rev >= 9 && s.phase === CURL_TRAVEL) stepSwept(s, input);
  else if (s.rev >= 5 && s.phase === CURL_TRAVEL) {
    // curlRev 5: sweep taps on the ice ahead of the stone fill the carry meter.
    if (input && input.k === CURL_INPUT_TAP && s.live[s.active] && !s.late) {
      s.sweep = Math.min(TAP_MAX, s.sweep + TAP_ADD);
      s.sweeps += 1;
    }
    // curlRev 6: once the player's time is out, a stone already thrown runs on at the red team's speed, unswept.
    for (let k = s.late ? CURL_OPP_SPEED : 1; k > 0 && s.phase === CURL_TRAVEL; k--) {
      s.travelTicks += 1;
      const tap = s.sweep;
      const r = curlMotionTick(s, 0, { i: s.active, carry: 0, bend: 0, tap });
      // The carry chip's figure (display only): the speed the taps have saved, summed into distance.
      s.gainV = (s.gainV ?? 0) + idiv(CURL_DECEL * TAP_CARRY_PCT * Math.min(tap, TAP_FULL), TAP_FULL * 100);
      if (s.vx[s.active] !== 0 || s.vy[s.active] !== 0) s.gain = (s.gain ?? 0) + s.gainV;
      s.sweep = Math.max(0, s.sweep - (s.sweep >> TAP_LEAK_SHIFT) - 1);
      if (r.hits > 0) {
        s.hits += r.hits;
        s.hitTick = s.tick;
      }
      if (!r.moving || s.travelTicks >= CURL_TRAVEL_CAP) {
        for (let i = 0; i < s.x.length; i++) {
          s.vx[i] = 0;
          s.vy[i] = 0;
        }
        settle(s);
      }
    }
  } else if (s.phase === CURL_OPP_SHOW) {
    s.redShow = (s.redShow ?? 0) + 1;
    const red = curlNextRed(s);
    if (red && s.redShow >= CURL_OPP_SHOW_TICKS) {
      const v = curlRelease(red.bx, red.by, red.w, red.sx, s.rev);
      s.x[red.i] = red.sx * CU;
      s.y[red.i] = HOG_NEAR * CU;
      s.vx[red.i] = v.vx;
      s.vy[red.i] = v.vy;
      s.live[red.i] = 1;
      s.curl[red.i] = red.turn === 0 ? 1 : -1;
      s.wait![red.i] = 0;
      s.redNext = (s.redNext ?? 0) + 1;
      s.active = red.i;
      s.travelTicks = 0;
      s.phase = CURL_OPP_TRAVEL;
    } else if (!red) s.phase = CURL_AIM;
  } else if (s.phase === CURL_OPP_TRAVEL) {
    // The red slides at CURL_OPP_SPEED motion ticks a sim tick (the broadcast's fast-forward), so the red team's turn
    // costs a couple of seconds of the run; where it stops is exactly where one motion tick a sim tick would leave it.
    for (let k = 0; k < CURL_OPP_SPEED && s.phase === CURL_OPP_TRAVEL; k++) {
      s.travelTicks += 1;
      const r = curlMotionTick(s, 0);
      if (r.hits > 0) {
        s.hits += r.hits;
        s.hitTick = s.tick;
      }
      if (!r.moving || s.travelTicks >= CURL_TRAVEL_CAP) {
        for (let i = 0; i < s.x.length; i++) {
          s.vx[i] = 0;
          s.vy[i] = 0;
        }
        settleRed(s);
      }
    }
  } else if (s.phase === CURL_TRAVEL) {
    if (input && input.k === CURL_INPUT_SWEEP && s.live[s.active]) {
      const add = clampInt(input.a, 1, 100) * 3;
      s.sweep = Math.min(s.rev >= 2 ? CARRY_MAX : SWEEP_MAX, s.sweep + add);
      if (s.rev >= 2) s.bend = clampInt(s.bend + Math.sign(Math.trunc(input.b)) * add, -BEND_MAX, BEND_MAX);
      s.sweeps += 1;
    }
    s.travelTicks += 1;
    const r = s.rev >= 2 ? curlMotionTick(s, 0, { i: s.active, carry: s.sweep, bend: s.bend }) : curlMotionTick(s, s.sweep);
    s.sweep = Math.max(0, s.sweep - SWEEP_DECAY);
    if (s.bend > 0) s.bend = Math.max(0, s.bend - BEND_DECAY);
    else if (s.bend < 0) s.bend = Math.min(0, s.bend + BEND_DECAY);
    if (r.hits > 0) {
      s.hits += r.hits;
      s.hitTick = s.tick;
    }
    if (!r.moving || s.travelTicks >= CURL_TRAVEL_CAP) {
      for (let i = 0; i < s.x.length; i++) {
        s.vx[i] = 0;
        s.vy[i] = 0;
      }
      settle(s);
    }
  }
  if (s.rev >= 6) {
    // curlRev 6's time: nothing more is thrown once the player's own time is used (curlClockTicksFor); a stone on its way (and the red due after
    // it) still comes to rest, and the house is judged settled.
    if (!s.over && (s.clock ?? 0) >= curlClockTicksFor(s.rev)) {
      s.late = 1;
      if (s.phase === CURL_AIM) {
        s.over = 1;
        s.phase = CURL_DONE;
      }
    }
    return s;
  }
  if (!s.over && s.tick >= CURLING_RUN_TICKS) {
    // The buzzer: a stone still sliding is judged where it is (curlRev 5: a red still sliding stays where it is).
    if (s.phase === CURL_TRAVEL) settle(s);
    s.over = 1;
    s.phase = CURL_DONE;
  }
  return s;
}

/* ================================= Score ================================= */

/** The opponent's stones out of the house now. */
export function curlTakeouts(s: CurlingState): number {
  let out = 0;
  // curlRev 5: a red the red team has not thrown yet is not out (it never reached the sheet).
  for (let i = 0; i < s.theirs; i++) if (!s.wait?.[i] && (!s.live[i] || !curlInHouse(s.x[i]!, s.y[i]!))) out++;
  return out;
}

/**
 * Effects only: curlTakeouts, leaving out the red in its own throw (curlRev 5: a red the red team throws starts off the
 * house, so it would read as out until it stops). Older revisions: curlTakeouts.
 */
export function curlTakeoutsShown(s: CurlingState): number {
  const out = curlTakeouts(s);
  if (s.rev < 5 || s.phase !== CURL_OPP_TRAVEL || s.active < 0 || s.active >= s.theirs) return out;
  const i = s.active;
  return out - (!s.live[i] || !curlInHouse(s.x[i]!, s.y[i]!) ? 1 : 0);
}

/** Reds that were in play in the house in `prev` and are not now (sounds and effects only: a red knocked out of the house). */
export function curlRedsLeftHouse(prev: Pick<CurlingState, "theirs" | "live" | "x" | "y">, s: Pick<CurlingState, "theirs" | "live" | "x" | "y">): number {
  let n = 0;
  for (let i = 0; i < s.theirs; i++) if (prev.live[i] && curlInHouse(prev.x[i]!, prev.y[i]!) && !(s.live[i] && curlInHouse(s.x[i]!, s.y[i]!))) n++;
  return n;
}

/**
 * curlRev 6's final house: your stones in the house nearer the button than the nearest red in it (their indexes). With no
 * red in the house every stone of yours in it counts; one exactly as far out as a red does not (curlCounts).
 */
export function curlHouseStones(s: Pick<CurlingState, "x" | "y" | "live" | "team" | "theirs">): number[] {
  const out: number[] = [];
  for (let i = s.theirs; i < s.x.length; i++) if (s.live[i] && curlInHouse(s.x[i]!, s.y[i]!) && curlCounts(s, i)) out.push(i);
  return out;
}

/** The team holding shot (the in-house stone nearest the button), or −1 with the house empty. */
export function curlShotTeam(s: CurlingState): number {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < s.x.length; i++) {
    if (!s.live[i] || !curlInHouse(s.x[i]!, s.y[i]!)) continue;
    const d = curlDist(s.x[i]!, s.y[i]!);
    if (d < bestD) {
      bestD = d;
      best = s.team[i]!;
    }
  }
  return best;
}

/** The standard's parts on curlRev 1, 2 and 3 (the same parts and maximums); null for any other revision. */
export function curlingStdParts(s: CurlingState): StdPart[] | null {
  if (s.rev !== CURLING_REV_V1 && s.rev !== CURLING_REV_V2 && s.rev !== CURLING_REV_V3 && s.rev !== CURLING_REV_V4 && s.rev !== CURLING_REV_V5 && s.rev !== CURLING_REV_V6 && s.rev !== CURLING_REV_V7 && s.rev !== CURLING_REV && s.rev !== CURLING_REV_V9 && s.rev !== CURLING_REV_V10) return null;
  if (s.rev >= 6) return curlingPartsV6(s);
  const core = s.pts.reduce((a, p) => a + p, 0);
  const onButton = s.pts.filter((p) => p === CURL_STONE_PTS).length;
  const out = curlTakeouts(s);
  const red = s.four.reduce((a, p) => a + p, 0);
  const holding = s.acted === 1 && curlShotTeam(s) === TEAM_MINE;
  const spec = s.rev >= 4 ? CURLING_STD_SPEC_V4 : s.rev >= 3 ? CURLING_STD_SPEC_V3 : CURLING_STD_SPEC_V2;
  const counted = s.pts.filter((p) => p > 0).length;
  if (s.rev >= 5)
    return [
      stdPart(CURLING_STD_SPEC_V5, "core", stdLine(CURL_V5_CORE_MAX, core, curlCoreFullFor(s.lvl)), `${s.pts.length} thrown, ${counted} counting, ${onButton} on the button`),
      stdPart(CURLING_STD_SPEC_V5, "takeouts", stdLine(CURL_V5_TAKEOUT_PTS, out, Math.max(1, s.theirs)), `${out} of ${s.theirs} reds out of the house`),
    ];
  if (s.rev >= 4)
    return [
      stdPart(spec, "core", stdLine(CURL_V4_CORE_MAX, core, curlCoreFullFor(s.lvl)), `${s.pts.length} thrown, ${counted} counting, ${onButton} on the button`),
      stdPart(spec, "takeouts", stdLine(CURL_V4_TAKEOUT_PTS, out, Math.max(1, s.theirs)), `${out} of ${s.theirs} out of the house`),
      stdPart(spec, "redring", stdLine(CURL_V4_RED_PTS, red, CURLING_STONES), `${red} in the red ring`),
      stdPart(spec, "hold", holding ? CURL_V4_HOLD_PTS : 0, holding ? "yours is nearest the button" : "not nearest the button"),
    ];
  return [
    stdPart(spec, "core", core, `${s.pts.length} thrown, ${onButton} on the button`),
    stdPart(spec, "takeouts", stdLine(CURL_TAKEOUT_PTS, out, Math.max(1, s.theirs)), `${out} of ${s.theirs} out of the house`),
    stdPart(spec, "redring", stdLine(CURL_RED_PTS, red, CURLING_STONES), `${red} in the 4-foot`),
    stdPart(spec, "hold", holding ? CURL_HOLD_PTS : 0, holding ? "yours is shot stone" : "not holding shot"),
  ];
}

function curlingPartsV6(s: CurlingState): StdPart[] {
  const spec = s.rev >= 10 ? CURLING_STD_SPEC_V10 : s.rev >= 9 ? CURLING_STD_SPEC_V9 : s.rev >= 8 ? CURLING_STD_SPEC_V8 : s.rev >= 7 ? CURLING_STD_SPEC_V7 : CURLING_STD_SPEC_V6;
  // curlRev 8 throws four, and all of them count.
  const best = s.pts.slice().sort((a, b) => b - a).slice(0, CURL6_BEST);
  const onButton = s.pts.filter((p) => p === curlStoneMax(s.rev)).length;
  // A stone still moving is not in the house yet.
  const house = curlHouseStones(s).filter((i) => i !== s.active).length;
  return [
    stdPart(spec, "core", best.reduce((a, p) => a + p, 0), `${s.pts.length} thrown, ${onButton} on the button`),
    stdPart(spec, "house", s.rev >= 10 ? CURL10_HOUSE_PTS * Math.min(CURL10_HOUSE_BEST, house) : CURL6_HOUSE_PTS * Math.min(CURL6_HOUSE_BEST, house), `${house} nearer than every red at the end`),
  ];
}

export function curlingScore(s: CurlingState): number {
  const parts = curlingStdParts(s);
  if (!parts) return 0;
  return stdFinal(parts.reduce((a, p) => a + p.points, 0), s.acted === 1);
}

export function curlingCheckpoint(s: CurlingState): SportsCheckpoint & { thrown: number } {
  return {
    tick: s.tick,
    thrown: s.thrown,
    // curlRev 2 adds the bend meter (curlRev 1's checksum is unchanged).
    checksum: sumInts(s.rev >= 5 ? [s.tick, s.phase, s.thrown, s.active, s.sweep, ...s.x, ...s.y, ...s.vx, ...s.vy, ...s.live, ...s.pts, ...s.four, s.redNext ?? 0, s.redShow ?? 0, ...(s.wait ?? []), ...(s.rev >= 6 ? [s.clock ?? 0, s.late ?? 0] : []), ...(s.rev >= 7 ? [s.push ?? 0, s.slide ?? 0, s.out ?? 0] : [])] : s.rev >= 2 ? [s.tick, s.phase, s.thrown, s.active, s.sweep, ...s.x, ...s.y, ...s.vx, ...s.vy, ...s.live, ...s.pts, ...s.four, s.bend] : [s.tick, s.phase, s.thrown, s.active, s.sweep, ...s.x, ...s.y, ...s.vx, ...s.vy, ...s.live, ...s.pts, ...s.four]),
  };
}

const noDraw = (_ctx: CanvasRenderingContext2D, _s: CurlingState, _size: CanvasSize) => {};

/**
 * The game for a stored curlRev (1–10; anything else plays curlRev 1; the default is curlRev 8, Live's game) and level (the
 * dealt puzzle's `level`, read with puzzleLevel; anything but Easy, Hard or Expert, and every stamp before curlRev 4,
 * plays Normal).
 */
export function curlingGameFor(rev: number | null | undefined = CURLING_REV, level?: unknown): ArcadeGame<CurlingState, ArcadeInputEvent | null> {
  const r = rev === CURLING_REV_V10 || rev === CURLING_REV_V9 || rev === CURLING_REV || rev === CURLING_REV_V7 || rev === CURLING_REV_V6 || rev === CURLING_REV_V5 || rev === CURLING_REV_V4 || rev === CURLING_REV_V3 || rev === CURLING_REV_V2 ? rev : CURLING_REV_V1;
  const lvl = isCurlLevel(level) ? level : null;
  return {
    key: "curling",
    runTicks: r >= 10 ? CURL10_RUN_TICKS : r >= 9 ? CURL9_RUN_TICKS : r >= 8 ? CURL8_RUN_TICKS : r >= 7 ? CURL7_RUN_TICKS : r >= 6 ? CURL6_RUN_TICKS : CURLING_RUN_TICKS,
    init: (seed: number) => initState(seed, r, lvl),
    step: stepState,
    isOver: (s) => s.over === 1,
    score: curlingScore,
    draw: noDraw,
    inputRanges: r >= 9 ? CURLING_INPUT_RANGES_V9 : r >= 7 ? CURLING_INPUT_RANGES_V7 : r >= 5 ? CURLING_INPUT_RANGES_V5 : r >= 2 ? CURLING_INPUT_RANGES_V2 : CURLING_INPUT_RANGES,
  };
}

/* ======================= curlRev 3's preparation aids ======================= */
/*
 * Pure helpers the stage draws from (and the skill-band bot reads); they copy what they need and never write to a
 * state. Both slide the stone through curlMotionTick with no brushing, exactly as the sim moves an unswept stone.
 */

/**
 * Where an unswept stone thrown on an empty sheet comes to rest: its y (units; past the back line, where it left play).
 * A stone lost to a side board never reaches the house: Number.MAX_SAFE_INTEGER.
 */
export function curlRestY(startX: number, broomX: number, broomY: number, weight: number, turn: number, rev = CURLING_REV): number {
  const v = curlRelease(broomX, broomY, weight, startX, rev);
  const s = { x: [startX * CU], y: [HOG_NEAR * CU], vx: [v.vx], vy: [v.vy], live: [1], curl: [turn === 0 ? 1 : -1] };
  for (let t = 0; t < CURL_TRAVEL_CAP; t++) {
    if (!curlMotionTick(s, 0).moving || !s.live[0]) break;
  }
  if (!s.live[0] && s.y[0]! >= cm(BACK_FAR - STONE_R)) return Number.MAX_SAFE_INTEGER;
  return s.y[0]!;
}

/**
 * The weight meter's draw zone for a throw (curlRev 3, display only): the weights (1…1000) that bring an unswept stone
 * from this start, broom and turn to rest inside the house's depth (between its front and back edges, touching
 * counting) on an empty sheet, and the weight that stops it nearest the tee line. Null when no weight does.
 */
export function curlDrawZone(startX: number, broomX: number, broomY: number, turn: number, rev = CURLING_REV): { lo: number; hi: number; tee: number } | null {
  const y = (w: number) => curlRestY(startX, broomX, broomY, w, turn, rev);
  // The least weight whose stone comes to rest at or beyond `edge` (y falls as the weight grows).
  const least = (edge: number): number => {
    let lo = 1;
    let hi = CURL_WEIGHT_MAX;
    if (y(hi) > edge) return CURL_WEIGHT_MAX + 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (y(mid) <= edge) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
  const lo = least(cm(IN_HOUSE));
  const past = least(-cm(IN_HOUSE) - 1);
  if (lo > CURL_WEIGHT_MAX) return null;
  const hi = Math.min(CURL_WEIGHT_MAX, past - 1);
  if (hi < lo || Math.abs(y(lo)) > cm(IN_HOUSE) || Math.abs(y(hi)) > cm(IN_HOUSE)) return null;
  const t0 = Math.min(hi, Math.max(lo, least(0)));
  // The nearer of the two weights either side of the tee line.
  const tee = t0 > lo && Math.abs(y(t0 - 1)) < Math.abs(y(t0)) ? t0 - 1 : t0;
  return { lo, hi, tee };
}

/**
 * The aim line (curlRev 3, display only): the first third (by distance) of the path a throw at `weight` would slide,
 * stepped through curlMotionTick on a copy of the sheet's stones with no brushing; points in cm, from the near hog line.
 */
export function curlAimPath(s: Pick<CurlingState, "x" | "y" | "live" | "rev">, startX: number, broomX: number, broomY: number, weight: number, turn: number, part = 3): { x: number; y: number }[] {
  const v = curlRelease(broomX, broomY, weight, startX, s.rev);
  const n = s.x.length;
  const sheet = {
    x: [...s.x, startX * CU],
    y: [...s.y, HOG_NEAR * CU],
    vx: [...s.x.map(() => 0), v.vx],
    vy: [...s.x.map(() => 0), v.vy],
    live: [...s.live, 1],
    curl: [...s.x.map(() => 0), turn === 0 ? 1 : -1],
  };
  // In sheet units (integers) until the very end; the points come back in cm for drawing.
  const path: { x: number; y: number }[] = [{ x: startX * CU, y: HOG_NEAR * CU }];
  for (let t = 0; t < CURL_TRAVEL_CAP; t++) {
    const r = curlMotionTick(sheet, 0);
    if (!sheet.live[n]) break;
    path.push({ x: sheet.x[n]!, y: sheet.y[n]! });
    if (!r.moving || (sheet.vx[n] === 0 && sheet.vy[n] === 0)) break;
  }
  let total = 0;
  for (let k = 1; k < path.length; k++) total += ilen(path[k]!.x - path[k - 1]!.x, path[k]!.y - path[k - 1]!.y);
  const out = [path[0]!];
  let run = 0;
  for (let k = 1; k < path.length && run * part < total; k++) {
    run += ilen(path[k]!.x - path[k - 1]!.x, path[k]!.y - path[k - 1]!.y);
    out.push(path[k]!);
  }
  return out.map((p) => ({ x: p.x / CU, y: p.y / CU }));
}

/**
 * curlRev 5 (display only): the whole path the red team's next stone will slide, from its start on the near hog line to
 * where it would stop on the sheet as it stands (no brushing; the red team never sweeps), in cm. Null with no red to come.
 */
export function curlRedPath(s: Pick<CurlingState, "x" | "y" | "live" | "rev" | "redPlan" | "redNext">): { x: number; y: number }[] | null {
  const red = curlNextRed(s);
  return red ? curlAimPath(s, red.sx, red.bx, red.by, red.w, red.turn, 1) : null;
}

/**
 * curlRev 6 (display only): the next scheduled red's intended path, shown while you play the pair of stones before it:
 * its throw on an empty sheet (cm). What is on the sheet when it comes may change where it ends (curlRedPath shows that,
 * just before it slides). Null with no red to come.
 */
const intents = new WeakMap<object, { x: number; y: number }[][]>();
export function curlRedIntent(s: Pick<CurlingState, "rev" | "redPlan" | "redNext">): { x: number; y: number }[] | null {
  const red = s.rev >= 6 ? curlNextRed(s) : null;
  if (!red) return null;
  let known = intents.get(s.redPlan!);
  if (!known) intents.set(s.redPlan!, (known = []));
  return (known[s.redNext ?? 0] ??= curlAimPath({ x: [], y: [], live: [], rev: s.rev }, red.sx, red.bx, red.by, red.w, red.turn, 1));
}

/**
 * The phone's swipe → weight line (input only, never the sim's): a swipe up the lane at `pxPerMs` world px a ms gives
 * weight 1…1000 on a straight line from CURL_SWIPE_V0 (weight 0) to CURL_SWIPE_V0 + CURL_SWIPE_SPAN (1000). Every
 * revision uses it; on curlRev 3 the weight → speed line is gentler, so the same swipe error moves the stone less
 * (a draw to the tee is about 0.96 px a ms, the house's depth about ± 0.22 of it).
 */
export const CURL_SWIPE_V0 = 0.25;
export const CURL_SWIPE_SPAN = 2.25;
export function curlWeightFromSwipeV3(pxPerMs: number): number {
  return Math.max(1, Math.min(CURL_WEIGHT_MAX, Math.round(((pxPerMs - CURL_SWIPE_V0) / CURL_SWIPE_SPAN) * CURL_WEIGHT_MAX)));
}
/**
 * curlRev 7's push → weight line (input only, never the sim's): the finger's speed as it leaves the stone, world px a second.
 * A draw to the tee is CURL7_PUSH_DRAW; the stone's own speed goes with the fourth root of the push's, so a push 10% faster
 * throws about 2.5% faster (Trial). A push slower than CURL7_PUSH_MIN throws nothing.
 */
export const CURL7_PUSH_DRAW = 1000;
export const CURL7_PUSH_MIN = 350;
const PUSH_DRAW_V = 15.73;
export function curlPushWeight(pxPerS: number): number {
  const v = PUSH_DRAW_V * Math.pow(Math.max(1, pxPerS) / CURL7_PUSH_DRAW, 0.25);
  return Math.max(1, Math.min(CURL_WEIGHT_MAX, Math.round(((v - CURL_VMIN_V3) / (CURL_VMAX_V3 - CURL_VMIN_V3)) * CURL_WEIGHT_MAX)));
}
/** The push (world px a second) that gives a weight (the inverse of curlPushWeight). */
export function pushForWeight(weight: number): number {
  return CURL7_PUSH_DRAW * Math.pow((CURL_VMIN_V3 + (weight / CURL_WEIGHT_MAX) * (CURL_VMAX_V3 - CURL_VMIN_V3)) / PUSH_DRAW_V, 4);
}

/** The swipe speed (world px a ms) that gives a weight (the inverse of curlWeightFromSwipeV3). */
export function swipeForWeightV3(weight: number): number {
  return CURL_SWIPE_V0 + (weight / CURL_WEIGHT_MAX) * CURL_SWIPE_SPAN;
}

/* ======================= curlRev 9's aids (display only) ======================= */

/** What a throw or a stone on its way would do if the ice ahead were left as it is asked: where everything ends. */
export interface CurlOutlook {
  /** Your stone's way (cm), first point first. */
  path: { x: number; y: number }[];
  /** Where your stone stops (cm), and whether it stays in play. */
  x: number;
  y: number;
  live: boolean;
  /** The first stone it touches, or -1, and where yours is then. */
  hit: number;
  hitAt: { x: number; y: number } | null;
  /** The other stones it moves: where each ends (cm), and whether it stays in play. */
  moved: { i: number; x: number; y: number; live: boolean }[];
}

type Sheet = Pick<CurlingState, "x" | "y" | "vx" | "vy" | "live" | "curl">;
function lookAhead(s: Sheet, n: number, ice: (y: number) => CurlBrush | null, cap: number): CurlOutlook {
  const x0 = s.x.slice();
  const y0 = s.y.slice();
  const path = [{ x: s.x[n]! / CU, y: s.y[n]! / CU }];
  let hit = -1;
  let hitAt: CurlOutlook["hitAt"] = null;
  for (let t = 0; t < cap; t++) {
    const r = curlMotionTick(s, 0, ice(s.y[n]!));
    if (r.hits > 0 && hit < 0) {
      for (let i = 0; i < s.x.length && hit < 0; i++) if (i !== n && (s.vx[i] !== 0 || s.vy[i] !== 0 || s.x[i] !== x0[i] || s.y[i] !== y0[i])) hit = i;
      hitAt = { x: s.x[n]! / CU, y: s.y[n]! / CU };
    }
    if (s.live[n] && t % 4 === 0) path.push({ x: s.x[n]! / CU, y: s.y[n]! / CU });
    if (!r.moving) break;
  }
  path.push({ x: s.x[n]! / CU, y: s.y[n]! / CU });
  const moved: CurlOutlook["moved"] = [];
  for (let i = 0; i < s.x.length; i++) if (i !== n && (s.x[i] !== x0[i] || s.y[i] !== y0[i])) moved.push({ i, x: s.x[i]! / CU, y: s.y[i]! / CU, live: s.live[i] === 1 });
  return { path, x: s.x[n]! / CU, y: s.y[n]! / CU, live: s.live[n] === 1 && s.y[n]! <= cm(HOG_FAR), hit, hitAt, moved };
}

/** A throw on the sheet as it stands, its frost swept clean and nothing else: what the aim shows. */
export function curlThrowOutlook(s: Pick<CurlingState, "x" | "y" | "live">, startX: number, broomX: number, broomY: number, weight: number, turn: number): CurlOutlook {
  const v = curlRelease(broomX, broomY, weight, startX, CURLING_REV_V9);
  const still = s.x.map(() => 0);
  return lookAhead({ x: [...s.x, startX * CU], y: [...s.y, HOG_NEAR * CU], vx: [...still, v.vx], vy: [...still, v.vy], live: [...s.live, 1], curl: [...still, turn === 0 ? 1 : -1] }, s.x.length, () => null, CURL9_TRAVEL_CAP);
}

/** Your stone in travel from here on, its broom kept up: what the ring on the ice shows. */
export function curlRunOutlook(s: CurlingState): CurlOutlook {
  const n = s.active;
  return lookAhead({ x: s.x.slice(), y: s.y.slice(), vx: s.vx.slice(), vy: s.vy.slice(), live: s.live.slice(), curl: s.curl.slice() }, n, (y) => curlIceUnder(s, n, y, false), CURL9_TRAVEL_CAP - s.travelTicks);
}

/** How far a stone goes along its line and to its curling side (cm), every CALL_STEP weights: worked out once. */
const CALL_STEP = 20;
let reach: { l: number; d: number }[] | null = null;
function reachAt(w: number): { l: number; d: number } {
  reach ??= Array.from({ length: CURL_WEIGHT_MAX / CALL_STEP + 1 }, (_, k) => {
    // On ice with no sides, so the heavy ones are measured too.
    const v = curlRelease(0, 0, Math.max(1, k * CALL_STEP), 0, CURLING_REV_V9);
    const s = { x: [0], y: [HOG_NEAR * CU], vx: [v.vx], vy: [v.vy], live: [1], curl: [1] };
    let far = 0;
    for (let t = 0; t < CURL_TRAVEL_CAP; t++) {
      const y = s.y[0]!;
      s.y[0] = HOG_NEAR * CU;
      const moving = curlMotionTick(s, 0).moving;
      far += s.y[0]! - HOG_NEAR * CU;
      s.y[0] = y;
      if (!moving) break;
    }
    return { l: -far / CU, d: s.x[0]! / CU };
  });
  const k = Math.max(0, Math.min(reach.length - 2, Math.floor(w / CALL_STEP)));
  const t = w / CALL_STEP - k;
  const a = reach[k]!;
  const b = reach[k + 1]!;
  return { l: a.l + (b.l - a.l) * t, d: a.d + (b.d - a.d) * t };
}

/** The broom and weight that stop a stone at (x, y) cm on a clear sheet: what aiming at a place calls for. */
export function curlCall(startX: number, x: number, y: number, turn: number): { broomX: number; weight: number } {
  const dx = x - startX;
  const dy = HOG_NEAR - y;
  const far = Math.hypot(dx, dy);
  let lo = 1;
  let hi = CURL_WEIGHT_MAX;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const r = reachAt(mid);
    if (Math.hypot(r.l, r.d) >= far) hi = mid;
    else lo = mid + 1;
  }
  const r = reachAt(lo);
  const side = turn === 0 ? 1 : -1;
  const line = Math.atan2(dx, dy) - Math.atan2(r.d * side, r.l);
  const call = { broomX: clampInt(Math.round(startX + Math.tan(line) * HOG_NEAR), -CURL9_BROOM_MAX, CURL9_BROOM_MAX), weight: lo };
  // Then twice through the real motion, by its miss (a weight is about 2 cm of ice near the house).
  for (let k = 0; k < 2; k++) {
    const at = curlRestAt(startX, call.broomX, 0, call.weight, turn, CURLING_REV_V9);
    if (!at.live) break;
    call.broomX = clampInt(Math.round(call.broomX + x - at.x / CU), -CURL9_BROOM_MAX, CURL9_BROOM_MAX);
    call.weight = clampInt(Math.round(call.weight + (at.y / CU - y) / 2), 1, CURL_WEIGHT_MAX);
  }
  return call;
}

/**
 * What the next stone is for, in the sheet's own terms: stop nearer the button than the nearest red in the house (`red`, its
 * index; -1 with none there), or, only when that red sits on the button itself so there is no room inside it, knock it away.
 * Simulated hands do worse for knocking a red that is further out than this (docs/arcade-standard/curling.md).
 */
export const CURL9_CROWD_CM = 24;
export function curlGoal(s: Pick<CurlingState, "x" | "y" | "live" | "team" | "theirs">): { kind: "draw" | "hit"; red: number } {
  let red = -1;
  let best = cm(IN_HOUSE);
  for (let i = 0; i < s.theirs; i++) {
    if (!s.live[i]) continue;
    const d = curlDist(s.x[i]!, s.y[i]!);
    if (d < best) {
      best = d;
      red = i;
    }
  }
  return { kind: red >= 0 && best < cm(CURL9_CROWD_CM) ? "hit" : "draw", red };
}

/**
 * curlRev 10: where the gold stone waits before the player moves it (cm): always out to one side and short, never on a mark
 * worth throwing at, so a line has to be chosen for every stone. Seeded, so it is the same for everyone. Older: the button.
 */
export const CURL10_GHOST: Readonly<Record<"easy" | "normal" | "hard" | "expert", { side: number; short: number }>> = {
  easy: { side: 110, short: 50 },
  normal: { side: 130, short: 60 },
  hard: { side: 130, short: 60 },
  expert: { side: 130, short: 60 },
};
export function curlGhostStart(s: Pick<CurlingState, "rev" | "seed" | "thrown" | "lvl">): { x: number; y: number } {
  if (s.rev < 10) return { x: 0, y: 0 };
  const at = CURL10_GHOST[isCurlLevel(s.lvl) ? s.lvl : "normal"];
  const turn = Math.imul((s.seed >>> 0) ^ Math.imul(s.thrown + 1, 0x9e3779b1), 0x85ebca6b) >>> 0;
  return { x: turn & 0x10000 ? at.side : -at.side, y: at.short };
}

/**
 * curlRev 10: where the next stone is best put, in the sheet's own terms (cm): the free place nearest the button whose way in
 * is clear of the stones in front of it. What the stage marks on the ice; the aim stays the player's.
 */
export function curlSpot(s: Pick<CurlingState, "x" | "y" | "live">): { x: number; y: number } {
  const apart = STONE_R * 2 + 1;
  const free = (x: number, y: number) =>
    s.x.every((_, i) => {
      if (!s.live[i]) return true;
      const dx = s.x[i]! / CU - x;
      const dy = s.y[i]! / CU - y;
      return dx * dx + dy * dy > apart * apart && !(dy > 0 && dy < 190 && Math.abs(dx) < apart - 3);
    });
  if (free(0, 0)) return { x: 0, y: 0 };
  for (let r = 12; r <= 96; r += 7)
    for (let k = 0; k < 16; k++) {
      // the middle first, then out to either side
      const a = ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI) / 8;
      const [x, y] = [Math.round(Math.sin(a) * r), Math.round(Math.cos(a) * r)];
      if (free(x, y)) return { x, y };
    }
  return { x: 0, y: 0 };
}
