/**
 * Lamplighter with corner lamps (lampRev 1): the boards and their proof. A board is kept only when it has exactly one
 * answer, facings included; with the brackets read as ordinary squares it has none or several; and a person-style solver
 * finishes it inside the full-speed time. Server only.
 */
import { personEntrySeconds, PERSON_TRIAL_S, solveLikePerson } from "../logicHuman.server";
import { cornerLamp, lampCell, lampFacing, lampRays, lampShines, lightUpStatus, LAMP_CODE, LAMP_DIRS, LIGHTUP_SIZE, oppositeDir, orth, type LightUpBoard } from "../lightUp";
import { randInt, shuffled } from "../random";
import type { LightUpPuzzleData } from "../types";
import type { LogicDec22Context } from "./deal.server";
import { countAnswers } from "./search.server";
import { lampModel } from "./lampModel.server";
import BANK from "./lampBank.server.json";
import PACE_BANK from "./lampPaceBank.server.json";
import { levelPaceLive } from "../levelPace";
import { LAMP_LEVELS, LAMP_PACE_LEVELS, LAMP_REV_CORNER } from "./lampRules";
import type { LogicDec22Level } from "./live";

/** A bank entry: walls, their numbers, the brackets and the lamps (corner lamps with their facing, lightUp.ts). */
export interface LampEntry {
  w: number[];
  n: number[];
  b: number[];
  s: number[];
}
const LAMP_BANK = BANK as unknown as Record<LogicDec22Level, LampEntry[]>;
/** The level pace's own boards (scripts/logic-dec22-bank.ts lampPace); a level without any keeps the bank above. */
const PACE: Partial<Record<LogicDec22Level, LampEntry[]>> = PACE_BANK as unknown as Partial<Record<LogicDec22Level, LampEntry[]>>;
const bankOf = (level: LogicDec22Level) => (levelPaceLive() && PACE[level]?.length ? PACE[level]! : LAMP_BANK[level]);
const levels = () => (levelPaceLive() ? LAMP_PACE_LEVELS : LAMP_LEVELS);

export function lampPuzzle(level: LogicDec22Level, e: LampEntry): LightUpPuzzleData {
  const set = levels()[level];
  return {
    type: "lightup",
    lampRev: LAMP_REV_CORNER,
    size: LIGHTUP_SIZE,
    height: set.height,
    walls: [...e.w],
    wallNumbers: [...e.n],
    brackets: [...e.b],
    solution: [...e.s],
    timeLimitMs: set.timeLimitMs,
    fullByS: set.fullByS,
  };
}

export function dealLamp(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { walls: _w, wallNumbers: _n, solution: _s, height: _h, timeLimitMs: _t, ...stamps } = base;
  const pool = bankOf(context.level);
  return { ...stamps, ...lampPuzzle(context.level, pool[context.pick(pool.length)]!) };
}

/** Walls beside a square that show a number. */
export function numberedBeside(p: LightUpBoard, cell: number): number[] {
  return orth(cell, p.size, p.height ?? p.size).filter((c) => (p.wallNumbers[p.walls.indexOf(c)] ?? -1) >= 0 && p.walls.includes(c));
}

/** Whether a lamp beside a numbered wall stands in one of the corner lamp's dark directions, its light stopped by the hood. */
export function facingForced(p: LightUpBoard, lamps: readonly number[], corner: number): boolean {
  const at = new Map(lamps.map((l) => [lampCell(l), l]));
  return LAMP_DIRS.some(([dr, dc], dir) => {
    if (lampShines(lampFacing(corner), dir)) return false;
    const height = p.height ?? p.size;
    for (let r = Math.floor(lampCell(corner) / p.size) + dr, c = (lampCell(corner) % p.size) + dc; r >= 0 && c >= 0 && r < height && c < p.size; r += dr, c += dc) {
      const cell = r * p.size + c;
      if (p.walls.includes(cell)) return false;
      const lamp = at.get(cell);
      if (lamp !== undefined) return lampShines(lampFacing(lamp), oppositeDir(dir)) && numberedBeside(p, cell).length > 0;
    }
    return false;
  });
}

/** The level's own bracket rule (docs/gameplay/games/lightup.md, Levels). */
export function lampLevelHolds(level: LogicDec22Level, p: LightUpPuzzleData): boolean {
  const lamps = p.solution!;
  const corners = lamps.filter((l) => l >= LAMP_CODE);
  const set = levels()[level];
  if (p.brackets!.length !== set.brackets || corners.length !== set.brackets - set.emptyBrackets) return false;
  if (level === "easy") return p.brackets!.every((b) => !numberedBeside(p, b).length);
  if (level === "normal") return corners.every((c) => facingForced(p, lamps, c));
  if (level === "expert") return p.brackets!.some((b) => numberedBeside(p, b).length > 0);
  return true;
}

/** The board's lamps over these walls: the given corner lamps, then a bulb on each square still dark, at random. */
function fillLamps(board: LightUpBoard, corners: readonly number[]): number[] | null {
  if (lightUpStatus(board, corners).clashing.size) return null;
  const lamps = [...corners];
  const lit = new Set([...corners.map(lampCell), ...lampRays(board, corners).flatMap((r) => r.cells)]);
  const closed = new Set([...board.walls, ...board.brackets!]);
  const total = board.size * board.height!;
  // A square no lamp lights can't shine on one either, so a bulb there never clashes.
  for (const cell of shuffled([...Array(total).keys()])) {
    if (closed.has(cell) || lit.has(cell)) continue;
    lamps.push(cell);
    for (const ray of lampRays(board, lamps)) if (ray.lamp === cell) for (const c of ray.cells) lit.add(c);
  }
  return lit.size === total - board.walls.length ? lamps : null;
}

/** Times a board with several answers has a wall moved to a square they disagree on before it is given up. */
const REPAIRS = 60;

/** One try at a level's board under the caller's seeded randomness. */
export function tryLamp(name: LogicDec22Level): LampEntry | null {
  const level = levels()[name];
  const size = LIGHTUP_SIZE;
  const { height } = level;
  const cells = shuffled([...Array(size * height).keys()]);
  const wallCount = randInt(level.walls[0], level.walls[1]);
  let walls = cells.slice(0, wallCount).sort((a, b) => a - b);
  const brackets = cells.slice(wallCount, wallCount + level.brackets).sort((a, b) => a - b);
  const empty = new Set(shuffled(brackets).slice(0, level.emptyBrackets));
  const corners = brackets.filter((b) => !empty.has(b)).map((b) => cornerLamp(b, randInt(0, 3)));
  const boardOf = (wallNumbers: number[]): LightUpBoard => ({ size, height, walls, wallNumbers, brackets });
  let lamps: number[] = [];
  let numbers: number[] = [];
  let proved = false;
  for (let k = 0; k < REPAIRS && !proved; k++) {
    const made = fillLamps(boardOf(walls.map(() => -1)), corners);
    if (!made) return null;
    lamps = made;
    const stand = new Set(lamps.map(lampCell));
    numbers = walls.map((wall) => orth(wall, size, height).filter((c) => stand.has(c)).length);
    // Easy's bracket has no numbered wall beside it.
    if (name === "easy") walls.forEach((wall, i) => orth(wall, size, height).some((c) => brackets.includes(c)) && (numbers[i] = -1));
    const answers: number[][] = [];
    const model = lampModel(boardOf(numbers));
    const count = countAnswers(model, 2, (s) => answers.push(model.lamps(s)), 3000);
    if (count === null) return null;
    if (count === 1) {
      proved = true;
      break;
    }
    const [a, b] = answers.map((x) => new Set(x));
    const differ = [...a!, ...b!].filter((l) => l < LAMP_CODE && a!.has(l) !== b!.has(l));
    // Two answers that differ only in a facing can't be told apart by moving a wall onto a bulb.
    if (!differ.length) return null;
    const at = differ[randInt(0, differ.length - 1)]!;
    const gone = randInt(0, walls.length - 1);
    walls = [...walls.filter((_, i) => i !== gone), at].sort((x, y) => x - y);
  }
  if (!proved || lamps.length > (level.mostLamps ?? Infinity)) return null;
  const target = Math.round(walls.length * level.numbered);
  for (const i of shuffled([...walls.keys()])) {
    if (numbers.filter((n) => n >= 0).length <= target) break;
    const keep = numbers[i]!;
    numbers[i] = -1;
    if (keep >= 0 && countAnswers(lampModel(boardOf(numbers)), 2, undefined, 3000) !== 1) numbers[i] = keep;
  }
  if (numbers.filter((n) => n >= 0).length > target) return null;
  const entry: LampEntry = { w: walls, n: numbers, b: brackets, s: [...lamps].sort((a, b) => lampCell(a) - lampCell(b)) };
  const p = lampPuzzle(name, entry);
  if (!lampLevelHolds(name, p)) return null;
  const { brackets: _b, ...plain } = p;
  if (countAnswers(lampModel(plain), 2) === 1) return null;
  const person = solveLikePerson(p);
  if (!person.solved || person.eliminations < level.person[0] || person.eliminations > level.person[1]) return null;
  if (personEntrySeconds(p) + person.eliminations * PERSON_TRIAL_S > level.fullByS) return null;
  return entry;
}
