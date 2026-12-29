/**
 * blueprint-checked-check (blueprintRev 2, 22 Dec 2026, docs/gameplay/games/blueprint.md): free Checks, the checked build
 * scores, par exact across every stack, 200 on every dealt deal through the room and practice, and blueprintRev 1 untouched.
 *
 *  1. Every deal: blueprintRev 2 and the level's shape; par is an independent exact minimum over all matching stacks;
 *     Hard's front and side each stand in two peaks (counted independently).
 *  2. The par stack, a cube every 1.5 s then Check: 200 as 150 + 30 + 20. Missed Checks first: still 200 (time aside).
 *  3. Cubes put on and taken off cost nothing; one spare cube at the end costs its share of the 20.
 *  4. Unfinished: 130 x the last checked build's mean view share; later unchecked cubes and unchecked rounds count for nothing.
 *  5. The lamp stays on the first view lit for the rest of the round.
 *  6. blueprintRev 1 deals and grades as before.
 */
import { blueprintShadows, encodeBlueprintLog, replayBlueprint, type BlueprintEvent, type BlueprintPuzzleData } from "../src/lib/duel/blueprint";
import { BLUEPRINT_HARD_PEAKS } from "../src/lib/duel/blueprint.server";
import { blueprintLevelOf } from "../src/lib/duel/blueprintLevels";
import { pinPrePuzzlesB } from "../src/lib/duel/puzzlesB";
import type { PuzzleData } from "../src/lib/duel/types";
import { DEC22_LEVELS, FULL, checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("blueprint-checked-check");
// This check pins the stamp before Puzzles B (blueprint-kept-check proves blueprintRev 3).
pinPrePuzzlesB(true);
const SEEDS = FULL ? 1_000 : 300;
const STEP = 1_500;

/** The fewest cubes over every stack with these shadows: row by row over the column lines already at their height. */
function fewest(p: BlueprintPuzzleData): number {
  let best = new Map<number, number>([[0, 0]]);
  for (let x = 0; x < p.n; x++) {
    const next = new Map<number, number>();
    const cell = (y: number, mask: number, row: boolean, cubes: number): void => {
      if (y === p.n) {
        if ((row || p.side[x] === 0) && cubes < (next.get(mask) ?? Infinity)) next.set(mask, cubes);
        return;
      }
      const stands = p.top ? p.top[x * p.n + y] === "1" : null;
      const cap = Math.min(p.side[x]!, p.front[y]!);
      for (let h = stands ? 1 : 0; h <= (stands === false ? 0 : cap); h++) cell(y + 1, h > 0 && h === p.front[y] ? mask | (1 << y) : mask, row || (h > 0 && h === p.side[x]), cubes + h);
    };
    for (const [mask, cubes] of best) cell(0, mask, false, cubes);
    best = next;
  }
  const all = p.front.reduce((m, h, y) => (h > 0 ? m | (1 << y) : m), 0);
  return best.get(all) ?? Infinity;
}
/** Peaks, counted after squeezing out repeats: higher than both neighbours. */
const peaks = (line: number[]) => [0, ...line, 0].filter((h, i, a) => i === 0 || h !== a[i - 1]).filter((h, i, a) => h > (a[i - 1] ?? h) && h > (a[i + 1] ?? h)).length;

function build(stack: readonly number[], from = 0): BlueprintEvent[] {
  const out: BlueprintEvent[] = [];
  stack.forEach((h, i) => {
    for (let k = 0; k < h; k++) out.push({ k: "+", c: i, t: from + (out.length + 1) * STEP });
  });
  return out;
}
const send = (p: BlueprintPuzzleData, evs: BlueprintEvent[]) => practiceGrade(p as PuzzleData, encodeBlueprintLog(evs));
/** The mean view share by plain counting. */
function share(p: BlueprintPuzzleData, heights: readonly number[]): number {
  const s = blueprintShadows(heights, p.n);
  const line = (a: readonly number[], b: readonly number[]) => Math.max(0, a.reduce((t, h, i) => t + Math.min(h, b[i]!) - Math.max(0, h - b[i]!), 0)) / b.reduce((x, y) => x + y, 0);
  const parts = [line(s.front, p.front), line(s.side, p.side)];
  if (p.top) parts.push(line([...s.top].map(Number), [...p.top].map(Number)));
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

for (const level of DEC22_LEVELS) {
  const L = blueprintLevelOf(level);
  let shape = 0, exact = 0, top = 0, missFree = 0, workFree = 0, spare = 0, spareOf = 0, part = 0, none = 0, twoPeaks = 0;
  const pars = new Set<number>();
  for (let i = 0; i < SEEDS; i++) {
    const p = roomDeal("blueprint", level, 3_001 + i * 7_001) as BlueprintPuzzleData;
    pars.add(p.par);
    if (p.blueprintRev === 2 && (p.level ?? "normal") === level && p.n === L.n && p.hm === L.hm && p.views === L.views && p.live === L.live && p.lamp === L.lamp && p.timeLimitMs === L.timeLimitMs) shape++;
    if (fewest(p) === p.par) exact++;
    if (level !== "hard" || (peaks(p.front) >= BLUEPRINT_HARD_PEAKS && peaks(p.side) >= BLUEPRINT_HARD_PEAKS)) twoPeaks++;
    const stack = p.stack!;
    const line = build(stack);
    const end = (line.length + 1) * STEP;
    const done = [...line, { k: "c" as const, t: end }];
    const answer = encodeBlueprintLog(done);
    if (is200(roomGrade(p as PuzzleData, answer, end)) && is200(practiceGrade(p as PuzzleData, answer, end))) top++;
    // Three missed Checks on the way: time only.
    const missed = [line[0]!, ...[1, 2, 3].map((k) => ({ k: "c" as const, t: STEP + k })), ...line.slice(1), { k: "c" as const, t: end }];
    const g = send(p, missed);
    if (is200(g) && g.extra?.["missed"] === 3 && g.extra?.["penalty"] === 0) missFree++;
    // A cube put on every column that has room and taken off again: only the final build counts.
    const col = stack.findIndex((h) => h < p.hm);
    if (is200(send(p, [{ k: "+", c: col, t: 1 }, { k: "-", c: col, t: 2 }, ...done]))) workFree++;
    // A spare cube that changes no shadow.
    const at = stack.findIndex((h, k) => h > 0 && h < Math.min(p.side[Math.floor(k / p.n)]!, p.front[k % p.n]!));
    if (at >= 0) {
      spareOf++;
      const extra = send(p, [...line, { k: "+", c: at, t: end }, { k: "c", t: end }]);
      if (extra.isCorrect && partsOf(extra).efficiency === Math.round(20 * (1 - 1 / p.par))) spare++;
    }
    // Short of it: the last checked build counts, not what was added after, nor a better one checked before.
    const half = line.slice(0, Math.max(1, line.length >> 1));
    const heights = new Array<number>(p.n * p.n).fill(0);
    for (const e of half) if (e.k === "+") heights[e.c]!++;
    const checked = [...half, { k: "c" as const, t: end }];
    const want = Math.round(130 * share(p, heights));
    const a = send(p, checked), b = send(p, [...checked, ...line.slice(half.length).map((e) => ({ ...e, t: end + 1 }))]);
    const first = half[0] as { c: number };
    const undone = send(p, [...checked, ...half.slice(1).reverse().map((e) => ({ k: "-" as const, c: (e as { c: number }).c, t: end + 2 })), { k: "c", t: end + 3 }]);
    const one = new Array<number>(p.n * p.n).fill(0);
    one[first.c] = 1;
    if (!a.isCorrect && a.score === want && b.score === want && undone.score === Math.round(130 * share(p, one))) part++;
    if (send(p, line).score === 0 && send(p, [{ k: "c", t: 5 }]).score === 0 && practiceGrade(p as PuzzleData, "").score === 0) none++;
  }
  c.ok(shape === SEEDS, `${level}: blueprintRev 2 and the level's base, height, views, lamp and clock (${shape} of ${SEEDS})`);
  c.ok(exact === SEEDS, `${level}: par is the exact fewest over every matching stack (${exact} of ${SEEDS}; par ${Math.min(...pars)}–${Math.max(...pars)})`);
  if (level === "hard") c.ok(twoPeaks === SEEDS, `hard: the front and the side each stand in ${BLUEPRINT_HARD_PEAKS} peaks or more (${twoPeaks} of ${SEEDS})`);
  c.ok(top === SEEDS, `${level}: the par stack and a Check are 200 through the room and practice (${top} of ${SEEDS})`);
  c.ok(missFree === SEEDS && workFree === SEEDS, `${level}: missed Checks and cubes taken off again cost no points (${missFree}, ${workFree} of ${SEEDS})`);
  c.ok(spare === spareOf, `${level}: a spare cube costs its share of the 20 (${spare} of ${spareOf})`);
  c.ok(part === SEEDS, `${level}: unfinished is 130 x the last checked build's mean view share (${part} of ${SEEDS})`);
  c.ok(none === SEEDS, `${level}: an unchecked, empty or untouched round scores 0 (${none} of ${SEEDS})`);
}
{
  const p = roomDeal("blueprint", "normal", 7) as BlueprintPuzzleData;
  const r = replayBlueprint(p, [{ k: "l", v: 1, t: 1 }, { k: "+", c: 0, t: 2 }, { k: "c", t: 3 }, { k: "-", c: 0, t: 4 }, { k: "l", v: 0, t: 5 }]);
  c.ok(r.lamp === 1, "the lamp stays on the first view lit");
  c.ok(JSON.stringify(roomDeal("blueprint", "hard", 8)) === JSON.stringify(roomDeal("blueprint", "hard", 8)), "a room seed deals the same shadows every time");
}
c.legacy("blueprint");
c.done();
