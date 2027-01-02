/**
 * Regions on its agreed rules (fillominoRev 4, 22 Dec 2026; docs/gameplay/games/fillomino.md): equality links join
 * marked cells in different regions of the same size, every size used has a given, and a stroke that makes something
 * plainly wrong costs once. The grid, the pad and the answer are fillomino.ts's. Pure; shared by phone and server.
 */
import { levelPaceLive } from "../levelPace";
import { decodeFillomino, encodeFillomino, fillominoGroups, fillominoOversized } from "../fillomino";
import type { PuzzleInstructions } from "../instructions";
import { puzzleScoreList } from "../scoreList";
import type { TimedDraft } from "../standard/timeline";
import type { FillominoPuzzleData } from "../types";
import { ownChanges } from "./changes";
import { regionLinkState } from "./regionLinks";

export const FILLOMINO_REV_AGREED = 4;

export type RegionsLevel = "easy" | "normal" | "hard" | "expert";

export interface RegionsLevelRules {
  size: number;
  /** Each link's cells (2, or 3 for a three-region equality). */
  links: readonly number[];
  /** True: one end of each link is a given; false: every end is blank. Normal draws either for each link. */
  fixedEnd: boolean | "either";
  /** Numbers shown, fewest to most. */
  givens: readonly [number, number];
  /** One-step trials a person-style solver needs (logicHuman.server.ts). */
  person: readonly [number, number];
  timeLimitMs: number;
  fullByS: number;
}

/** Trial values, for Joe's tuning. The boards are built to them by scripts/regions-agreed-bank.ts. */
export const REGIONS_AGREED = {
  speed: 30,
  clean: 20,
  /** Off the clean bonus for each stroke that makes something plainly wrong. */
  perViolation: 5,
  unfinished: 130,
  levels: {
    easy: { size: 6, links: [2], fixedEnd: true, givens: [10, 16], person: [0, 8], timeLimitMs: 90_000, fullByS: 45 },
    normal: { size: 7, links: [2, 2], fixedEnd: "either", givens: [13, 20], person: [3, 30], timeLimitMs: 90_000, fullByS: 45 },
    hard: { size: 8, links: [2, 2, 2], fixedEnd: false, givens: [22, 26], person: [8, 60], timeLimitMs: 120_000, fullByS: 78 },
    expert: { size: 8, links: [3, 2, 2], fixedEnd: false, givens: [15, 21], person: [15, 72], timeLimitMs: 120_000, fullByS: 88 },
  } satisfies Record<RegionsLevel, RegionsLevelRules> as Record<RegionsLevel, RegionsLevelRules>,
} as const;

/** The level pace's boards (paceRev 1, 2 Jan 2027): Hard and Expert a size smaller or with more shown. The clocks here are only the proof's; the round's are levelPace.data.ts's. */
export const REGIONS_PACE_LEVELS: Readonly<Record<RegionsLevel, RegionsLevelRules>> = {
  ...REGIONS_AGREED.levels,
  hard: { size: 7, links: [2, 2, 2], fixedEnd: false, givens: [11, 17], person: [28, 46], timeLimitMs: 95_000, fullByS: 78 },
  expert: { size: 8, links: [3, 2, 2], fixedEnd: false, givens: [20, 27], person: [14, 28], timeLimitMs: 115_000, fullByS: 88 },
};
/** The levels new deals are built and dealt at. */
export const regionsLevels = (): Readonly<Record<RegionsLevel, RegionsLevelRules>> => (levelPaceLive() ? REGIONS_PACE_LEVELS : REGIONS_AGREED.levels);

/** The fewest numbers any banked board of a level shows, for the level pictures (regions-agreed-check). */
export const REGIONS_NUMBERS_FROM: Record<RegionsLevel, number> = { easy: 11, normal: 16, hard: 22, expert: 19 };

export function usesRegionsAgreed(p: { type?: string; fillominoRev?: number } | null | undefined): boolean {
  return p?.type === "fillomino" && (p.fillominoRev ?? 0) >= FILLOMINO_REV_AGREED;
}

/** What is plainly wrong on a board: cells in a region past its number, and links that no longer hold. */
export function regionViolations(p: Pick<FillominoPuzzleData, "size" | "links">, values: readonly number[]): { over: Set<number>; links: Set<number> } {
  const { group } = fillominoGroups(p.size, values);
  const links = new Set<number>();
  (p.links ?? []).forEach((l, i) => {
    if (regionLinkState(l, values, group) === "broken") links.add(i);
  });
  return { over: fillominoOversized(p.size, values), links };
}

/** Regions of the right size that hold a number of the player's own; right size only, right place or not. */
export function regionsFinished(p: Pick<FillominoPuzzleData, "size" | "givens">, answer: string): number {
  const values = decodeFillomino(answer, p);
  return fillominoGroups(p.size, values).cells.filter((m) => m.length === values[m[0]!] && m.some((c) => !p.givens[c])).length;
}

/** Strokes that made something plainly wrong that was not wrong before: one charge a stroke; erasing and Undo are free. */
export function regionViolationStrokes(p: Pick<FillominoPuzzleData, "size" | "givens" | "links">, drafts: readonly TimedDraft[]): number {
  const read = (d: string) => decodeFillomino(d, p);
  let n = 0;
  for (const ch of ownChanges(drafts, (d) => encodeFillomino(read(d)))) {
    const before = read(ch.from);
    const after = read(ch.to);
    if (!after.some((v, c) => v && v !== before[c])) continue;
    const was = regionViolations(p, before);
    const now = regionViolations(p, after);
    if ([...now.over].some((c) => !was.over.has(c)) || [...now.links].some((l) => !was.links.has(l))) n++;
  }
  return n;
}

export const REGIONS_AGREED_INTRO = "Fill every region; bonuses for speed and no broken rules. Up to 200.";

export function regionsAgreedInstructions(): PuzzleInstructions {
  const { easy, normal, hard, expert } = regionsLevels();
  const s = (ms: number) => `${ms / 1000} seconds`;
  return {
    goal: "Fill the grid so each number is the size of its region.",
    how: [
      { action: "Pick a number,", detail: "then tap or drag through squares." },
      { action: "Squares with the same badge", detail: "hold the same number, in different regions." },
      { action: "Two regions of the same size", detail: "never share an edge. Touching at a corner is fine." },
      { action: "A gold line", detail: "means a region is the right size, not that it is in the right place.", helpOnly: true },
      { action: "Red", detail: `means a region is too big, or two linked squares differ or have joined up. A stroke that causes it costs ${REGIONS_AGREED.perViolation}, once.`, helpOnly: true },
      { action: "Starting numbers", detail: "show every size on the board at least once.", helpOnly: true },
      { action: "Erase, Undo and Reset", detail: "are free, but the clock runs on and a stroke already charged still counts.", helpOnly: true },
      { action: "Levels:", detail: `Easy is ${easy.size} × ${easy.size} with one link, ${s(easy.timeLimitMs)}; Normal ${normal.size} × ${normal.size} with two, ${s(normal.timeLimitMs)}; Hard ${hard.size} × ${hard.size} with three, ${s(hard.timeLimitMs)}; Expert ${expert.size} × ${expert.size} with fewer numbers and three links, one of them across three regions, ${s(expert.timeLimitMs)}.`, helpOnly: true },
    ],
    score: puzzleScoreList({
      finish: "fill every region correctly",
      speed: { max: REGIONS_AGREED.speed, fullByS: normal.fullByS, note: `Hard ${hard.fullByS} s, Expert ${expert.fullByS} s` },
      bonuses: [{ label: "Clean fill", how: `no stroke that turns anything red, ${REGIONS_AGREED.perViolation} less for each`, max: REGIONS_AGREED.clean }],
      unfinished: "the share of blank squares numbered right, less those numbered wrong",
      total: 200,
    }),
  };
}
