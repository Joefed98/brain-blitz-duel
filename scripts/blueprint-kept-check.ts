/**
 * blueprint-kept-check (blueprintRev 3, 26 Dec 2026, src/lib/duel/puzzlesB/blueprint.ts): a match is kept at once and
 * nothing takes it away; speed is the first match's, cubes the fewest in any match.
 *
 *  1. Every deal: the stamp and the level's shape; par is an independent exact minimum over all matching stacks; the
 *     fullest stack stands at least the level's spare over par, and most random shavings of it miss par.
 *  2. The par stack, a cube at a time: 200 (150 + 30 + 20) in a room and in practice, the round over with no Check.
 *  3. The fullest stack first, then taken down to par: 200 when the first match is inside the full-speed time.
 *  4. The rules: a match survives more cubes, a Reset and the buzzer; Done ends the round; more cubes than par cost their
 *     share of the 20; speed stops at the first match; Checks and undone cubes cost nothing.
 *  5. Unfinished: 130 x the better of the last checked build and what stands at the end; an empty round 0.
 *  6. The par stack stays on the server, and the help says the numbers the grade uses.
 */
import { blueprintShadows, blueprintTimeLimitMs, encodeBlueprintLog, replayBlueprint, type BlueprintEvent, type BlueprintPuzzleData } from "../src/lib/duel/blueprint";
import { BLUEPRINT_KEPT_LEVELS, blueprintFullest, blueprintNoCubePoints, blueprintShaved, replayBlueprintKept } from "../src/lib/duel/puzzlesB/blueprint";
import { blueprintInstructions } from "../src/lib/duel/blueprintText";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { seededRng } from "../src/lib/duel/seededRng";
import type { PuzzleData } from "../src/lib/duel/types";
import { DEC22_LEVELS, FULL, checker, is200, partsOf, practiceGrade, roomDeal, roomGrade } from "./pattern-dec22-lib";

const c = checker("blueprint-kept-check");
const SEEDS = FULL ? 1_000 : 300;
/** A strong player's pace: a look at the goals, then a cube every so often. */
const LOOK = 6_000;
const CUBE = 700;
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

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
  return best.get(p.front.reduce((m, h, y) => (h > 0 ? m | (1 << y) : m), 0)) ?? Infinity;
}
const casts = (p: BlueprintPuzzleData, H: readonly number[]) => {
  const s = blueprintShadows(H, p.n);
  return s.front.join() === p.front.join() && s.side.join() === p.side.join() && (p.top === null || s.top === p.top);
};
/** The moves from one stack to another, a cube every CUBE ms after `from`. */
function moves(a: readonly number[], b: readonly number[], from: number): BlueprintEvent[] {
  const out: BlueprintEvent[] = [];
  b.forEach((h, i) => {
    for (let k = a[i]!; k !== h; k += h > a[i]! ? 1 : -1) out.push({ k: h > a[i]! ? "+" : "-", c: i, t: from + (out.length + 1) * CUBE });
  });
  return out;
}
const end = (evs: readonly BlueprintEvent[]) => evs[evs.length - 1]?.t ?? 0;
const room = (p: BlueprintPuzzleData, evs: readonly BlueprintEvent[]) => roomGrade(p as PuzzleData, encodeBlueprintLog(evs), end(evs));
const practice = (p: BlueprintPuzzleData, evs: readonly BlueprintEvent[]) => practiceGrade(p as PuzzleData, encodeBlueprintLog(evs), end(evs));

for (const level of DEC22_LEVELS) {
  const L = BLUEPRINT_KEPT_LEVELS[level];
  let shape = 0, exact = 0, hunt = 0, par200 = 0, full200 = 0, fullOf = 0, safe = 0, priv = 0, slowest = 0;
  const boards = new Set<string>();
  const rng = seededRng(77);
  for (let i = 0; i < SEEDS; i++) {
    const p = roomDeal("blueprint", level, 4_001 + i * 7_001) as BlueprintPuzzleData;
    boards.add(`${p.front}|${p.side}|${p.top}`);
    if (p.blueprintRev === 3 && (p.level ?? "normal") === level && p.n === L.n && p.hm === L.hm && p.views === L.views && p.live === L.live && p.lamp === L.lamp && blueprintTimeLimitMs(p) === L.timeLimitMs && p.fullByMs === L.fullByMs) shape++;
    if (fewest(p) === p.par && p.par >= L.par[0] && p.par <= L.par[1] && casts(p, p.stack!) && sum(p.stack!) === p.par) exact++;
    const full = blueprintFullest(p), cells = full.flatMap((h, k) => (h > 0 ? [k] : []));
    let atPar = 0;
    for (let k = 0; k < 24; k++) if (sum(blueprintShaved(p, full, rng.shuffle(cells))) === p.par) atPar++;
    if (casts(p, full) && sum(full) - p.par >= L.spare && (level === "easy" || atPar < 24)) hunt++;
    const none = new Array<number>(p.n * p.n).fill(0);
    const line = moves(none, p.stack!, LOOK);
    slowest = Math.max(slowest, end(line));
    if (is200(room(p, line)) && is200(practice(p, line)) && replayBlueprintKept(p, line).done) par200++;
    const up = moves(none, full, LOOK);
    if (end(up) <= L.fullByMs) {
      fullOf++;
      const down = [...up, ...moves(full, p.stack!, end(up) + 2_000)];
      if (end(down) <= L.timeLimitMs && is200(room(p, down))) full200++;
    }
    // The match, then every cube off: still the finish, with the match's cubes.
    const off = [...up, ...moves(full, none, end(up))], g = practice(p, off.filter((e) => e.t <= L.timeLimitMs));
    if (g.isCorrect && g.score >= 150 && Number(g.extra?.["cubes"]) <= sum(full)) safe++;
    const { pub } = splitPuzzle(p as PuzzleData) as unknown as { pub: BlueprintPuzzleData };
    if (pub.stack === undefined && pub.par === p.par && pub.timeLimitMs === p.timeLimitMs) priv++;
  }
  c.ok(shape === SEEDS && boards.size > Math.min(150, SEEDS * 0.5), `${level}: ${shape} of ${SEEDS} deals are blueprintRev 3 on the level's shape, ${boards.size} different boards`);
  c.ok(exact === SEEDS, `${level}: ${exact} of ${SEEDS} pars are the exact fewest cubes, from ${L.par[0]} to ${L.par[1]}`);
  c.ok(hunt === SEEDS, `${level}: on ${hunt} of ${SEEDS} the fullest stack stands ${L.spare} or more over par${level === "easy" ? "" : " and shaving it at random can miss par"}`);
  c.ok(par200 === SEEDS && slowest <= L.fullByMs, `${level}: ${par200} of ${SEEDS} score 200 in a room and in practice from the par stack, over with no Check (slowest ${slowest / 1000} s, full speed by ${L.fullByMs / 1000} s)`);
  c.ok(full200 === fullOf && (fullOf > 0 || level === "expert"), `${level}: ${full200} of ${fullOf} score 200 from the fullest stack taken down to par`);
  c.ok(safe === SEEDS, `${level}: ${safe} of ${SEEDS} keep the finish with every cube taken off after the match`);
  c.ok(priv === SEEDS, `${level}: the par stack never reaches the phone (${priv} of ${SEEDS})`);
}

/* The rules on one Normal board. */
{
  const p = roomDeal("blueprint", "normal", 4_001) as BlueprintPuzzleData, limit = blueprintTimeLimitMs(p);
  const none = new Array<number>(16).fill(0), full = blueprintFullest(p);
  const spare = p.stack!.slice();
  // One more cube than par that no shadow shows.
  const at = spare.findIndex((h, k) => h > 0 && h < full[k]!);
  spare[at]!++;
  const up = moves(none, spare, LOOK), first = replayBlueprintKept(p, up);
  c.ok(first.kept !== null && !first.done && first.kept.cubes === p.par + 1, "a match over par is kept and the round goes on");
  const over = practice(p, up);
  c.ok(over.isCorrect && over.score === 180 + Math.round(20 * (1 - 1 / (blueprintNoCubePoints(p) - p.par))) && over.score <= 197, `at the buzzer one cube over par costs its share of the 20 (${over.score})`);
  // Filled column by column, it matches a little before the fullest stack stands; what is kept then is what scores.
  const filled = practice(p, moves(none, full, LOOK)), was = Number(filled.extra?.["cubes"]), zero = blueprintNoCubePoints(p);
  c.ok(zero === sum(full) && filled.score === 180 + Math.round((20 * (zero - was)) / (zero - p.par)) && filled.score < 195, `filling every column scores ${filled.score}: ${was} cubes against par ${p.par}, nothing of the 20 at ${zero}`);
  const later = [...up, { k: "-" as const, c: at, t: limit - 1_000 }];
  c.ok(is200(practice(p, later)), "the last spare cube taken off a second from the buzzer still earns all 200: speed stopped at the first match");
  const done = [...up, { k: "c" as const, t: end(up) + 500 }, { k: "-" as const, c: at, t: end(up) + 900 }];
  c.ok(replayBlueprintKept(p, done).done && practice(p, done).score === over.score, "Done ends the round: a cube taken off after it counts for nothing");
  const slow = moves(none, p.stack!, L_slow(limit, p.par));
  const s = partsOf(practice(p, slow));
  c.ok(s.speed === 0 && s.efficiency === 20, `a first match at the buzzer earns no speed and all the cubes part (${JSON.stringify(s)})`);
  const missed = [{ k: "c" as const, t: 100 }, ...moves(none, p.stack!, LOOK).flatMap((e, i) => (i % 3 ? [e] : [e, { k: "c" as const, t: e.t }]))].filter((e, i, all) => !(e.k === "c" && i > all.length - 2));
  c.ok(is200(practice(p, missed)), "Checks before the match cost nothing");
  const wander: BlueprintEvent[] = [{ k: "+", c: 0, t: 1 }, { k: "-", c: 0, t: 2 }, ...moves(none, p.stack!, LOOK)];
  c.ok(is200(practice(p, wander)), "a cube put on and taken off costs nothing");
  c.ok(practice(p, []).score === 0, "an untouched round scores 0");
  const part = moves(none, p.stack!, LOOK).slice(0, -1), g = practice(p, part);
  c.ok(!g.isCorrect && g.score > 60 && g.score <= 130, `one cube short is unfinished, at most 130 (${g.score}), with no Check needed`);
  const checkedThenOff = [...part, { k: "c" as const, t: end(part) }, ...moves(replayBlueprint(p, part).heights, none, end(part))];
  c.ok(practice(p, checkedThenOff).score === g.score, "a checked build is not lost by clearing the platform after it");
  const words = JSON.stringify(blueprintInstructions());
  c.ok(Object.values(BLUEPRINT_KEPT_LEVELS).every((l) => words.includes(`${l.fullByMs / 1000} s`)) && words.includes("kept"), "the help gives every level's full-speed time and says a match is kept");
  c.ok(DEC22_LEVELS.every((l) => BLUEPRINT_KEPT_LEVELS[l].timeLimitMs <= 120_000), "no clock is over 120 s");
}
/** When to start so the last cube of `par` lands on the buzzer. */
function L_slow(limit: number, par: number): number {
  return limit - par * CUBE;
}
c.done();
