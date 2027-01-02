/**
 * Common Ground `commonGroundRev 2` (docs/gameplay/games/commonground.md): find the one picture on both cards, up to
 * the level's goal of pairs, which ends the run. The pictures' places and sizes vary far more than before, each may also
 * be mirrored, and Expert's cards follow each other so that pictures with nearly the same outline face each other. A
 * finish is 150 + speed + 20 less 4 a wrong pick. The deck, the tap log and its replay are commonGround.ts's own.
 * Shared by phone and server, pure.
 */
import type { Level } from "@/lib/levels/levels";
import {
  COMMON_GROUND_LOCK_MS,
  COMMON_GROUND_TIME_MS,
  type CommonGroundPlace,
  type CommonGroundPuzzleData,
  type CommonGroundReplay,
} from "../commonGround";
import { levelPace2Live, levelPaceLive } from "../levelPace";
import { saltSeed, seededRng } from "../seededRng";
import { puzzleScoreList } from "../scoreList";
import { cleanPoints, speedPoints, standardFinish, standardUnfinished } from "../standard/shape";

export const COMMON_GROUND_REV_PLAY = 2;

/** What a stored round is played, drawn and graded on (the goal is the puzzle's own `fullAt`). */
export interface CommonGroundPlayRules {
  /** Speed is full when the goal is reached by this second. */
  fullByS: number;
  /** The least and the most a picture is drawn at, as a share of its card. */
  sizes: readonly [number, number];
}

export interface CommonGroundPlayLevel extends CommonGroundPlayRules {
  /** The deck's order: one more picture than this on a card. */
  order: 5 | 7 | 8 | 9;
  goal: number;
  /** Look-alike pictures wanted across the two cards of every comparison (commonGroundLookalikes.data.ts); 0 leaves it to chance. */
  lookalikes: number;
}

/** All Trial: the pictures a card and the goals are the page's; the full-speed times, sizes and look-alikes this build's. */
export const COMMON_GROUND_PLAY_LEVELS: Readonly<Record<Level, CommonGroundPlayLevel>> = {
  easy: { order: 5, goal: 24, fullByS: 34, sizes: [0.19, 0.27], lookalikes: 0 },
  normal: { order: 7, goal: 22, fullByS: 36, sizes: [0.16, 0.24], lookalikes: 0 },
  hard: { order: 8, goal: 20, fullByS: 38, sizes: [0.15, 0.25], lookalikes: 0 },
  expert: { order: 9, goal: 18, fullByS: 40, sizes: [0.15, 0.2], lookalikes: 4 },
};

/** The level pace's goals (levelPace.ts, `paceRev` 1, 2 Jan 2027): fewer pairs on Easy, more above, so each level asks more than the one below. */
export const COMMON_GROUND_PACE_LEVELS: Readonly<Record<Level, CommonGroundPlayLevel>> = {
  easy: { ...COMMON_GROUND_PLAY_LEVELS.easy, goal: 18, fullByS: 26 },
  normal: { ...COMMON_GROUND_PLAY_LEVELS.normal, goal: 24, fullByS: 39 },
  hard: { ...COMMON_GROUND_PLAY_LEVELS.hard, goal: 26, fullByS: 45, lookalikes: 2 },
  expert: { ...COMMON_GROUND_PLAY_LEVELS.expert, goal: 23, fullByS: 46 },
};

/** The second lap (paceRev 2): Easy's full speed is a master's, so a good player's finish no longer earns all of it. */
export const COMMON_GROUND_PACE2_LEVELS: Readonly<Record<Level, CommonGroundPlayLevel>> = {
  ...COMMON_GROUND_PACE_LEVELS,
  easy: { ...COMMON_GROUND_PACE_LEVELS.easy, fullByS: 20 },
};

/** The goals dealt now. */
export const commonGroundPlayLevels = (): Readonly<Record<Level, CommonGroundPlayLevel>> => (levelPace2Live() ? COMMON_GROUND_PACE2_LEVELS : levelPaceLive() ? COMMON_GROUND_PACE_LEVELS : COMMON_GROUND_PLAY_LEVELS);

export const COMMON_GROUND_PLAY_STD = {
  speed: 30,
  accuracy: 20,
  /** Off the accuracy points for each wrong pick. */
  perWrong: 4,
  /** Unfinished: this many points times (pairs − wrong picks) ÷ goal. */
  share: 130,
} as const;

/** Trial: the least distance between two pictures' centres, in card radii, so neighbouring taps stay apart on a small phone. */
export const COMMON_GROUND_TAP_GAP = 0.4;
/** Trial: clear card between two pictures' circles, and inside the card's edge. */
const CLEAR = 0.05;
const EDGE = 0.92;
/** How long the found picture stays outlined on the card that remains (display only). */
export const COMMON_GROUND_HIT_MS = 300;

/** The stored rules of a commonGroundRev 2 round, or null for the older stamp. */
export function commonGroundPlay(p: unknown): CommonGroundPlayRules | null {
  const s = p as Partial<CommonGroundPuzzleData> | null | undefined;
  return s && s.type === "commonground" && (s.commonGroundRev ?? 0) >= COMMON_GROUND_REV_PLAY && s.play ? s.play : null;
}

/**
 * Where card `index` draws its pictures: each one's size from the stored range and its place thrown at random, biggest
 * first, until none touches another, the edge or another's tap circle. The same on every phone (from `look`). If a
 * thousand boards never fit (they do within a few), the smallest size on one ring.
 */
export function commonGroundPlayLayout(puzzle: Pick<CommonGroundPuzzleData, "cards" | "look">, rules: CommonGroundPlayRules, index: number): CommonGroundPlace[] {
  const card = puzzle.cards[index] ?? [];
  const rng = seededRng(saltSeed(puzzle.look, `play:${index}`));
  const [lo, hi] = rules.sizes;
  for (let board = 0; board < 1_000; board++) {
    const sized = card.map((s) => ({ s, size: lo + (hi - lo) * rng.next() })).sort((a, b) => b.size - a.size);
    const placed: CommonGroundPlace[] = [];
    for (const { s, size } of sized) {
      for (let go = 0; go < 60; go++) {
        const a = rng.next() * 2 * Math.PI;
        const d = (EDGE - size) * Math.sqrt(rng.next());
        const x = d * Math.cos(a);
        const y = d * Math.sin(a);
        if (placed.some((q) => Math.hypot(q.x - x, q.y - y) < Math.max(COMMON_GROUND_TAP_GAP, q.size + size + CLEAR))) continue;
        placed.push({ s, x, y, size, turn: Math.round(rng.next() * 360), ...(rng.next() < 0.5 ? { flip: true } : {}) });
        break;
      }
    }
    if (placed.length === card.length) return card.map((s) => placed.find((q) => q.s === s)!);
  }
  return card.map((s, i) => {
    const a = (i * 2 * Math.PI) / card.length;
    return { s, x: 0.72 * Math.cos(a), y: 0.72 * Math.sin(a), size: lo, turn: 0 };
  });
}

/** The grade of a replayed run: the goal reached at `clearedAt`'s last entry, or the net share of it. */
export function scoreCommonGroundPlay(puzzle: CommonGroundPuzzleData, rules: CommonGroundPlayRules, r: CommonGroundReplay) {
  const std = COMMON_GROUND_PLAY_STD;
  const doneAt = r.right >= puzzle.fullAt ? r.clearedAt[puzzle.fullAt - 1]! : null;
  const msLeft = doneAt === null ? 0 : Math.max(0, puzzle.timeLimitMs - doneAt);
  const s =
    doneAt === null
      ? standardUnfinished((std.share * Math.max(0, r.right - r.wrong)) / puzzle.fullAt)
      : standardFinish({
          speed: speedPoints(std.speed, msLeft, puzzle.timeLimitMs, rules.fullByS * 1000),
          bonus: cleanPoints(std.accuracy, std.perWrong, r.wrong),
          measure: "accuracy",
        });
  return { ...s, msLeft };
}

/** The pair that took longest to find: its place in the sequence and its time. Null before any pair is cleared. */
export function commonGroundSlowest(r: Pick<CommonGroundReplay, "clearedAt">): { pair: number; ms: number } | null {
  let out: { pair: number; ms: number } | null = null;
  r.clearedAt.forEach((t, pair) => {
    const ms = t - (r.clearedAt[pair - 1] ?? 0);
    if (!out || ms > out.ms) out = { pair, ms };
  });
  return out;
}

const lv = (l: Level) => `${COMMON_GROUND_PACE_LEVELS[l].order + 1} pictures, ${COMMON_GROUND_PACE_LEVELS[l].goal} pairs`;

/** The help at a level; `total` is the caller's (the shared texts fill their own mark in). */
export function commonGroundPlayHelp(level: Level, total: number, levelsLine: boolean) {
  const row = COMMON_GROUND_PACE_LEVELS[level];
  const std = COMMON_GROUND_PLAY_STD;
  return {
    goal: `Find the one picture both cards share, ${row.goal} times.`,
    how: [
      { action: "Tap the picture", detail: "that is on both cards." },
      { action: "The second card stays", detail: "and a new one comes in straight away." },
      { action: "A wrong tap", detail: `locks the cards for ${COMMON_GROUND_LOCK_MS / 1000} s.` },
      { action: "Either card counts:", detail: "tap the picture on whichever you like.", helpOnly: true },
      { action: "The match", detail: "may be a different size, turned or facing the other way. It is always the same picture.", helpOnly: true },
      ...(levelsLine ? [{ action: "Levels:", detail: `Easy ${lv("easy")}; Hard ${lv("hard")}, more varied in size; Expert ${lv("expert")}, many alike in outline.`, helpOnly: true }] : []),
    ],
    score: puzzleScoreList({
      finish: `clear ${row.goal} pairs`,
      speed: { max: std.speed, fullByS: row.fullByS },
      bonuses: [{ label: "Accuracy", how: `less ${std.perWrong} for each wrong tap`, max: std.accuracy }],
      unfinished: "pairs less wrong taps, as a share of the goal",
      total,
    }),
  };
}

export const COMMON_GROUND_PLAY_INTRO = "Reach the pair goal; bonuses for speed and no wrong taps. Up to {max}.";
