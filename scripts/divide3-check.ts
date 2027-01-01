/**
 * The Divide, divideRev 3 (1 Jan 2027; docs/arcade-standard/divide.md): sparks, fire and cages.
 *
 *  1. divideRev 1 and 2 as they were: the runs and pictures frozen from the code before this change replay, score and draw
 *     the same (divide-rev2-legacy.ts; divideRev 1's own runs in divide2-check too), each on the clock it had.
 *  2. The sim: whole numbers, no clock and no chance of its own, its input never written to, the same twice.
 *  3. The rules on quiet boards: a cut takes what no spark is in; a wire that reaches a block is home; a touch smoulders
 *     before it burns, home first keeps the cut, caught costs a life; a small pocket cages and charges, a bigger one stays
 *     open; lightning is one straight cut with a cage three times as big; the patrol; three quarters, three lives, 75 s.
 *  4. The thumb: a turn just after a centre, two quick swipes, never straight back; the stroke reader in the stage.
 *  5. The deal: every one of the 4,000 boards at 200 through the server's replay, never two swipes within 150 ms; no two
 *     alike; what a room is given, and what the pin before it gives.
 *  6. The computer players on the boards each level deals: Joe's bands on Normal, harder levels harder (the master least),
 *     and never caging costs a strong player dearly.
 *  7. Tampered and broken logs.
 *  8. The picture: what is drawn is what touches, nothing written to the state, every state drawn.
 *
 *   bun scripts/divide3-check.ts [--part=1/4] [--full]   # a part holds one level's deal and players; the rest is in part 1.
 *   Quick depth proves every tenth board and plays fewer rounds; --full (or CHECKS_FULL=1) proves all 4,000.
 */
import { readFileSync } from "node:fs";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  divide3Advance, divide3Ahead, divide3CellAt, divide3CutUnits, divide3Front, divide3GameFor, divide3Goal, divide3Head, divide3Init, divide3Laid, divide3Next, divide3Score, divide3StdParts, divide3Step, divide3X, divide3Y,
  DIVIDE3_BOLT_CAGE, DIVIDE3_COLS, DIVIDE3_LATE, DIVIDE3_ROWS, DIVIDE3_RUN_TICKS, DIVIDE3_SPARK_R, DIVIDE3_UNIT, DIVIDE3_WIRE_W, DIVIDE_LEVELS_V3, DIVIDE_REV_CAGE, DIVIDE_STD_SPEC_V3, type Divide3State, type DivideSpark,
} from "../src/lib/arcade/divide3";
import { DIVIDE_REV_DEALT } from "../src/lib/arcade/divide";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { divideDealOf, replayDivideRun } from "../src/lib/duel/divide";
import { DIVIDE3_DEAL_SIZE, divide3DealAt, divide3DealSeed } from "../src/lib/duel/divide3Deal.server";
import { generateDivide } from "../src/lib/duel/divide.server";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { divideLegacyFailures } from "./divide-rev2-legacy";
import { DIVIDE3_BOTS, divide3Row, playDivide3, type Divide3BotName } from "./divide3-bots";
import { divide3Raw, divide3Served, divide3Witness, unpackRun } from "./divide3-deal";
import { DIVIDE3_SWIPE_GAP } from "./divide3-oracle";
import { rev1Failures } from "./joulz-rev1-lib";

console.error = () => {};
console.warn = () => {};
const [PART, PARTS] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const mine = (i: number) => i % PARTS === PART - 1;
const FULL = process.env["CHECKS_FULL"] === "1" || process.argv.includes("--full");
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}
const [UP, RIGHT, DOWN, LEFT, TAP] = [1, 2, 3, 4, 5];
const N = DIVIDE3_COLS * DIVIDE3_ROWS;
const cellOf = (c: number, r: number) => r * DIVIDE3_COLS + c;

/** An empty board: no blocks, no sparks, the patrol far off, the beacons where asked. You stand at (11, 35). */
function quiet(sparks: Partial<DivideSpark>[] = [], blocks: Divide3State["plan"]["blocks"] = [], beacons: number[] = [cellOf(20, 2), cellOf(19, 2), cellOf(18, 2)]): Divide3State {
  const s = divide3Init(7, "normal");
  const blk = new Array<number>(N).fill(0);
  blocks.forEach((b, k) => {
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) blk[cellOf(b.c + x, b.r + y)] = k + 1;
  });
  const start = cellOf(11, DIVIDE3_ROWS - 1);
  return {
    ...s, cell: start, px: divide3X(start), py: divide3Y(start), to: -1, prog: 0, dir: 0, field: 680 - blocks.reduce((n, b) => n + b.w * b.h, 0),
    plan: { ...s.plan, blocks, blk, beacons },
    sparks: sparks.map((p) => ({ k: 0, x: divide3X(cellOf(3, 3)), y: divide3Y(cellOf(3, 3)), vx: 0, vy: 0, f: 0, out: 0, awake: 0, ...p })),
    // On the top rail, held there by a slide that never ends.
    patrol: { o: cellOf(1, 1), d: UP, sense: 1, p: 0, x: divide3X(cellOf(1, 0)), y: divide3Y(cellOf(1, 0)), glide: 1e6, gx: divide3X(cellOf(1, 0)), gy: divide3Y(cellOf(1, 0)) },
  };
}
const spark = (c: number, r: number, over: Partial<DivideSpark> = {}): Partial<DivideSpark> => ({ x: divide3X(cellOf(c, r)), y: divide3Y(cellOf(c, r)), ...over });
const press = (a: number, t: number): ArcadeInputEvent => ({ t, k: 11, a, b: 0, c: 0, d: 0 });
/** Turns by the cell they are made on, each asked for on the way to it (too late to count for the cell before). */
function drive(from: Divide3State, turns: readonly (readonly [cell: number, dir: number])[], until: (s: Divide3State) => boolean, max = 2400): Divide3State {
  let s = from;
  const todo = [...turns];
  for (let i = 0; i < max && !s.ended && !until(s); i++) {
    let a = 0;
    if (todo.length && (s.to < 0 ? s.cell === todo[0]![0] : s.to === todo[0]![0] && s.prog > DIVIDE3_LATE)) a = todo.shift()![1];
    s = divide3Step(s, a ? press(a, s.tick + 1) : null);
  }
  return s;
}
const closed = (n: number) => (s: Divide3State) => s.loops.length >= n;
/** A box up from (11, 35): `h` high, `w` to the right. */
const box = (w: number, h: number) => [[cellOf(11, 35), UP], [cellOf(11, 35 - h), RIGHT], [cellOf(11 + w, 35 - h), DOWN]] as const;

if (PART === 1) {
  /* 1. The stamps before. */
  {
    const old = divideLegacyFailures();
    ok(old.runs >= 28 && old.pictures >= 82, `before: ${old.runs} frozen runs and ${old.pictures} frozen pictures`);
    for (const f of old.failures) failures.push(f);
    ok(old.failures.length === 0, "before: divideRev 1 and 2 replay, score and draw as they did");
    const one = rev1Failures("divide", (run) => replayDivideRun(run.seed, run.raw, run.level));
    for (const f of one.failures) failures.push(f);
    ok(one.runs >= 16 && one.failures.length === 0, "before: divideRev 1's own frozen runs replay as they did");
    const clock = (divideRev: 1 | 2 | 3) => puzzleTimeLimitMs({ type: "divide", seed: 1, divideRev });
    ok(clock(1) === 63_000 && clock(2) === 63_000 && clock(3) === 78_000, "before: a stored round keeps its 60 s; divideRev 3 has 75 s");
  }

  /* 2. The sim. */
  {
    const src = readFileSync(new URL("../src/lib/arcade/divide3.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    for (const bad of ["Math.random", "Date.", "performance.", "Math.sin", "Math.cos", "Math.sqrt", "Math.hypot", "Math.atan", "Math.pow"]) ok(!src.includes(bad), `sim: no ${bad}`);
    ok(!/[^\w.]\d+\.\d/.test(src), "sim: no number with a point in it");
    const freeze = (v: unknown): void => {
      if (!v || typeof v !== "object" || Object.isFrozen(v)) return;
      Object.freeze(v);
      for (const w of Object.values(v)) freeze(w);
    };
    const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isSafeInteger(v) : !v || typeof v !== "object" || Object.values(v).every(whole));
    for (const level of LEVELS) {
      const seed = divide3DealAt(5, level);
      const { events, state } = playDivide3(seed, level, DIVIDE3_BOTS.good);
      const by = new Map(events.map((e) => [e.t, e]));
      let s = divide3Init(seed, level);
      let ints = true;
      while (!s.ended) {
        freeze(s);
        s = divide3Step(s, by.get(s.tick + 1) ?? null);
        if (s.tick % 50 === 0 && !whole(s)) ints = false;
      }
      ok(ints && whole(s), `sim (${level}): every number in the state is whole, all run long`);
      ok(JSON.stringify(s) === JSON.stringify(state), `sim (${level}): stepped on frozen states or in place, the run is the same`);
      ok(divide3Step(s, press(UP, s.tick + 1)) === s, `sim (${level}): a finished run stays as it is`);
    }
  }

  /* 3. The rules. */
  {
    // A cut, and the pocket a spark keeps open.
    let s = drive(quiet([spark(3, 3)]), box(5, 4), closed(1));
    ok(s.loops[0]?.n === 24 && s.land === 24 && s.lives === 3 && !s.trail.length, `cut: a box of 6 by 4 is yours, the wire and all (${s.loops[0]?.n})`);
    ok(s.units === divide3CutUnits(24, 680) && divide3CutUnits(340, 680) === 2500, "cut: worth its percent squared");
    s = drive(quiet([spark(3, 3), spark(14, 33)]), box(9, 7), closed(1));
    ok(s.loops[0]?.n === 22 && s.cages === 0 && s.sparks.every((p) => !p.out), `cut: a pocket too big to cage its spark stays open; the wire is yours (${s.loops[0]?.n})`);
    // The same flood worked out here.
    let same = 0;
    let wrong = 0;
    for (const level of LEVELS) {
      const seed = divide3DealAt(9, level);
      const by = new Map(playDivide3(seed, level, DIVIDE3_BOTS.master).events.map((e) => [e.t, e]));
      let q = divide3Init(seed, level);
      while (!q.ended) {
        const was = q;
        q = divide3Step(q, by.get(q.tick + 1) ?? null);
        if (q.loops.length === was.loops.length) {
          if (q.land !== was.land) wrong++;
          continue;
        }
        same++;
        const before = (i: number) => was.owned[i]! || was.plan.blk[i]!;
        let gained = 0;
        for (let i = 0; i < N; i++) if (q.owned[i] && !before(i)) gained++;
        if (gained !== q.loops.at(-1)!.n || q.land !== was.land + gained) wrong++;
        for (const p of q.sparks) if (!p.out && (q.owned[divide3CellAt(p.x, p.y)] || q.plan.blk[divide3CellAt(p.x, p.y)])) wrong++;
      }
      if (q.lives !== 3 - q.cuts) wrong++;
    }
    ok(same > 16 && wrong === 0, `cut: in ${same} cuts of real runs the land is what was gained, and no live spark is ever left inside it`);

    // A block is home.
    const wall = [{ c: 10, r: 24, w: 4, h: 3 }];
    s = drive(quiet([spark(3, 3)], wall), [[cellOf(11, 35), UP]], closed(1));
    ok(s.loops.length === 1 && s.loops[0]!.n === 8 && s.cell === cellOf(11, 26), `block: a wire that reaches one is home (${s.loops[0]?.n} cells)`);
    ok(s.owned[cellOf(13, 24)] === 1 && s.land === 8, "block: one your land touches is yours, and counts for no land");

    // Fire. A spark flies along row 30 into a wire standing at column 11.
    const lit = (c: number, blocks: Divide3State["plan"]["blocks"] = []) => quiet([spark(3, 3), spark(c, 30, { vx: DIVIDE3_UNIT, f: 100 })], blocks);
    s = drive(lit(6), [[cellOf(11, 35), UP]], (q) => q.fires.length > 0);
    ok(s.fires.length === 1 && s.fires[0]!.hold === DIVIDE_LEVELS_V3.normal.smoulder - 1 && s.lives === 3, "fire: a touch lights the wire, and it smoulders first");
    const spotAt = s.fires[0]!.at;
    let q = s;
    for (let i = 1; i < DIVIDE_LEVELS_V3.normal.smoulder; i++) q = divide3Step(q, null);
    ok(q.fires[0]!.at === spotAt && q.fires[0]!.hold === 0, "fire: while it smoulders it goes nowhere");
    q = divide3Step(q, null);
    ok(q.fires[0]!.at === spotAt + DIVIDE_LEVELS_V3.normal.fire && divide3Front(q) < divide3Head(q), "fire: then it runs along the wire, at the level's pace");
    const home = drive(lit(6, wall), [[cellOf(11, 35), UP]], closed(1));
    ok(home.loops[0]?.saved === 1 && home.saves === 1 && home.lives === 3 && home.fires.length === 0, "fire: home ahead of it, the cut is yours and the fire is out");
    const lost = drive(s, [], (x) => x.lives < 3);
    ok(lost.lives === 2 && lost.cell === cellOf(11, 35) && !lost.trail.length && lost.land === 0 && lost.shield > 0, "fire: caught, a life goes and you are back where you left your land, safe for a moment");
    ok(LEVELS.every((l) => DIVIDE_LEVELS_V3[l].smoulder >= 15), "fire: never less than a quarter of a second's warning");

    // Cages. A still spark shut in a pocket: 4 wide inside a box, 34 cells at most on Normal.
    s = drive(quiet([spark(3, 3), spark(13, 33)]), box(5, 6), closed(1));
    ok(s.cages === 1 && s.sparks[1]!.out > 0 && s.charge === 1 && s.loops[0]!.caged === 1 && s.loops[0]!.n === 36, `cage: a spark shut in 20 cells goes out, the pocket is yours and you are charged (${s.loops[0]?.n})`);
    const edge = (w: number, h: number) => drive(quiet([spark(3, 3), spark(13, 33)]), box(w, h), closed(1)).cages;
    ok(DIVIDE_LEVELS_V3.normal.cage === 34 && edge(5, 9) === 1 && edge(6, 8) === 0, "cage: 32 cells is a cage on Normal, 35 is not");

    // Lightning: straight across, instantly, through a block, and never charged by its own cage.
    const ready = { ...quiet([spark(3, 3), spark(18, 20)], [{ c: 11, r: 10, w: 2, h: 2 }]), charge: 1, cell: cellOf(16, 35), px: divide3X(cellOf(16, 35)), py: divide3Y(cellOf(16, 35)) };
    const bolt = divide3Step(ready, press(UP, ready.tick + 1));
    ok(bolt.loops.length === 1 && bolt.loops[0]!.bolt === 1 && bolt.cell === cellOf(16, 0) && bolt.charge === 0 && bolt.shield > 0, "lightning: one swipe, one cut, and you are on the far side");
    ok(bolt.cages === 0 && bolt.loops[0]!.n === 34, "lightning: 136 cells is too big a pocket even for it");
    const right = { ...ready, cell: cellOf(18, 35), px: divide3X(cellOf(18, 35)), sparks: [ready.sparks[0]!, { ...ready.sparks[1]!, x: divide3X(cellOf(19, 20)) }] };
    const big = divide3Step(right, press(UP, right.tick + 1));
    ok(DIVIDE3_BOLT_CAGE === 3 && big.cages === 1 && big.charge === 0 && big.loops[0]!.n === 34 * 3, "lightning: 68 cells, twice a wire's cage, is one of its, and it never charges itself");
    const across = { ...ready, cell: cellOf(11, 35), px: divide3X(cellOf(11, 35)) };
    ok(divide3Step(across, press(UP, across.tick + 1)).cell === cellOf(11, 0), "lightning: through a block to your land on the far side");

    // The patrol.
    const meet = { ...quiet([spark(3, 3)]), patrol: { o: cellOf(11, 34), d: DOWN, sense: 1, p: 3072, x: divide3X(cellOf(11, 34)), y: divide3Y(cellOf(11, 35)), glide: 0, gx: 0, gy: 0 } };
    const met = divide3Step(meet, null);
    ok(met.lives === 2 && met.hit?.why === 2, "patrol: it costs a life on your land's edge");
    ok(divide3Step({ ...meet, shield: 30 }, null).lives === 3, "patrol: not while you are safe");

    // The end.
    const nearly = { ...quiet([spark(3, 3)]), land: 500 };
    const won = drive(nearly, box(5, 4), closed(1));
    ok(divide3Goal(nearly) === 510 && won.ended === 1 && won.targetTick === won.tick, "end: three quarters of the open field wins there and then");
    const idle = divide3Step({ ...quiet([spark(3, 3)]), tick: DIVIDE3_RUN_TICKS - 1, acted: 1 }, null);
    ok(idle.ended === 3 && idle.tick === 4500 && divide3Score(idle) === 1, "end: the buzzer at 75 s");
    const dead = divide3Step({ ...meet, lives: 1, cuts: 2 }, null);
    ok(dead.ended === 2 && dead.lives === 0, "end: the third life");
    ok(DIVIDE_STD_SPEC_V3.parts.reduce((n, p) => n + p.max, 0) === 200 && DIVIDE_STD_SPEC_V3.parts.map((p) => `${p.label} ${p.max}`).join(", ") === "Cuts 110, Cages 30, Gold beacons 30, Time 20, Lives left 10", "score: the parts, 200 in all");
  }

  /* 4. The thumb. */
  {
    const turned = (lateBy: number) => {
      let s = drive(quiet([spark(3, 3)]), [[cellOf(11, 35), UP]], (q) => q.cell === cellOf(11, 30));
      for (let i = 1; i < lateBy; i++) s = divide3Step(s, null);
      s = divide3Step(s, press(RIGHT, s.tick + 1));
      for (let i = 0; i < 20 && s.dir !== RIGHT; i++) s = divide3Step(s, null);
      return Math.floor(s.cell / DIVIDE3_COLS);
    };
    ok(turned(1) === 30 && turned(3) === 30, "thumb: a turn a moment after the corner is still that corner's");
    ok(turned(6) === 29, "thumb: later than that it is the next one's");
    let s = drive(quiet([spark(3, 3)]), [[cellOf(11, 35), UP]], (q) => q.to === cellOf(11, 30) && q.prog > DIVIDE3_LATE);
    const dirs: number[] = [s.dir];
    s = divide3Step(s, press(RIGHT, s.tick + 1));
    s = divide3Step(s, press(DOWN, s.tick + 1));
    for (let i = 0; i < 24; i++) {
      s = divide3Step(s, null);
      if (dirs.at(-1) !== s.dir) dirs.push(s.dir);
    }
    ok(dirs.join() === "1,2,3", `thumb: two quick swipes make two turns, one after the other (${dirs.join()})`);
    s = drive(quiet([spark(3, 3)]), [[cellOf(11, 35), UP]], (q) => q.cell === cellOf(11, 30));
    for (let i = 0; i < 12; i++) s = divide3Step(s, i ? null : press(DOWN, s.tick + 1));
    ok(s.dir === UP && s.lives === 3, "thumb: straight back along the wire is never taken");
    s = drive(quiet([spark(3, 3)]), [[cellOf(11, 35), LEFT]], (q) => q.cell === cellOf(9, 35));
    s = divide3Step(s, press(TAP, s.tick + 1));
    for (let i = 0; i < 12; i++) s = divide3Step(s, null);
    ok(s.to < 0 && s.dir === 0, "thumb: a tap stops you on your own land");

    const { divideThumb } = await import("../src/puzzles/divide");
    const read = (pts: [number, number][], ms = 120) => {
      const t = divideThumb();
      t.down(...pts[0]!, 0);
      const out = pts.slice(1, -1).map((p) => t.move(...p));
      return [...out, t.up(...pts.at(-1)!, ms)].filter(Boolean).join();
    };
    ok(read([[0, 0], [8, 1], [17, 2], [17, 2]]) === "2" && read([[0, 0], [14, 0], [14, 0]], 500) === "", "stroke: 16 world px is a swipe, less is not");
    ok(read([[0, 0], [20, 0], [40, 1], [60, 2], [60, 2]]) === "2", "stroke: on and on the same way asks once");
    ok(read([[0, 0], [20, 0], [60, 0], [100, 0], [101, 10], [102, 20], [102, 20]]) === "2,3", "stroke: a corner in a long stroke is felt from where it turned");
    ok(read([[0, 0], [14, 13], [18, 17], [22, 17], [30, 18], [30, 18]]) === "2", "stroke: near a diagonal it waits until one way leads");
    ok(read([[0, 0], [2, 1], [2, 1]], 120) === "5" && read([[0, 0], [2, 1], [2, 1]], 600) === "", "stroke: a quick touch is a tap, a resting thumb is not");
  }

  /* 7. Tampered and broken logs. */
  {
    const seed = divide3DealAt(3, "hard");
    const run = playDivide3(seed, "hard", DIVIDE3_BOTS.good);
    const raw = divide3Raw(seed, "hard", run.events);
    const real = divide3Score(run.state);
    const r = replayDivideRun(seed, raw, "hard", undefined, DIVIDE_REV_CAGE);
    ok(!r.flagged && r.score === real && r.desyncTick === null, "server: an honest run replays to its own score, unflagged");
    const lie = raw.replace(`|${real}|`, "|200|");
    const l = replayDivideRun(seed, lie, "hard", undefined, DIVIDE_REV_CAGE);
    ok(lie !== raw && l.flagged && l.score === real, "server: a wrong claimed score is flagged and the server keeps its own");
    const g = gradeAnswer({ type: "divide", seed, divideRev: 3, level: "hard" }, raw, 0);
    const extra = g.extra as Record<string, unknown>;
    ok(g.score === real && g.isCorrect === (run.state.ended === 1) && extra["won"] === (run.state.ended === 1) && extra["cages"] === run.state.cages && DIVIDE_STD_SPEC_V3.parts.every((p) => typeof extra[`part_${p.key}`] === "number"), "server: the grade stores the score, the win, the cages and every part");
    let fell = 0;
    for (const bad of ["", "{", "null", "1|2|3", raw.slice(0, 40), raw.replace(/\d/g, "9")]) {
      try {
        if (typeof replayDivideRun(seed, bad, "hard", undefined, DIVIDE_REV_CAGE).score !== "number") fell++;
      } catch {
        fell++;
      }
    }
    ok(fell === 0, "server: a broken log never breaks the replay");
    ok(divideDealOf({ type: "divide", seed: 5, divideRev: 3 }) !== null && divideDealOf({ type: "divide", seed: 5, divideRev: 4 }) === null, "server: a divideRev 3 puzzle reads, an unknown one does not");
  }

  /* 8. The picture. */
  {
    const { createCanvas } = await import("@napi-rs/canvas");
    const { divideArtGame, divideCellRect, divideLayout, divideToScreen, drawDivide } = await import("../src/lib/arcade/divide.renderer");
    for (const [w, h] of [[375, 615], [390, 654], [430, 721]] as const) {
      const L = divideLayout({ width: w, height: h }, 3);
      let off = 0;
      for (let c = 0; c < N; c++) {
        const b = divideCellRect(L, c);
        const [x, y] = divideToScreen(L, divide3X(c), divide3Y(c));
        off = Math.max(off, Math.abs(b.x + b.w / 2 - x), Math.abs(b.y + b.h / 2 - y));
      }
      ok(off < 0.01, `picture ${w} x ${h}: every cell, and so every block and wire, is drawn where the sim has it`);
      // The hot white core of a spark alone on the board, and the bright wire, measured in pixels against what touches.
      const k = Math.min(L.cw, L.ch) / 24;
      const s = quiet([spark(8, 20)]);
      const look = (q: Divide3State) => {
        const cv = createCanvas(w, h);
        drawDivide(cv.getContext("2d") as unknown as CanvasRenderingContext2D, q as never, { width: w, height: h } as never);
        return cv.getContext("2d");
      };
      const [x, y] = divideToScreen(L, s.sparks[0]!.x, s.sparks[0]!.y);
      const px = look(s).getImageData(0, Math.round(y), w, 1).data;
      let core = 0;
      for (let i = Math.round(x) - 14; i <= Math.round(x) + 14; i++) if (px[i * 4]! > 235 && px[i * 4 + 1]! > 200 && px[i * 4 + 2]! > 200) core++;
      ok(Math.abs(core / 2 - DIVIDE3_SPARK_R * k) <= 2, `picture ${w} x ${h}: a spark's core is within 2 px of what touches (${(core / 2).toFixed(1)} for ${(DIVIDE3_SPARK_R * k).toFixed(1)})`);
      const out = drive(s, [[cellOf(11, 35), UP]], (q) => q.cell === cellOf(11, 25));
      const [wx, wy] = divideToScreen(L, divide3X(cellOf(11, 30)), divide3Y(cellOf(11, 30)));
      const row = look(out).getImageData(0, Math.round(wy), w, 1).data;
      let wire = 0;
      for (let i = Math.round(wx) - 14; i <= Math.round(wx) + 14; i++) if (row[i * 4 + 1]! > 170 && row[i * 4 + 2]! > 200) wire++;
      ok(Math.abs(wire / 2 - DIVIDE3_WIRE_W * k) <= 2, `picture ${w} x ${h}: the bright wire is within 2 px of what touches (${(wire / 2).toFixed(1)} for ${(DIVIDE3_WIRE_W * k).toFixed(1)})`);
    }
    // Every kind of moment drawn from a frozen state, at the smallest screen; what is said fits it, in whole words.
    const art = divideArtGame("normal", 3);
    const size = { width: 375, height: 615 } as never;
    const seen = new Set<string>();
    const text: string[] = [];
    let cut = 0;
    let small = 99;
    for (const who of ["beginner", "master"] as const) for (let i = 0; i < 3; i++) {
      const seed = divide3DealAt(i, "normal");
      const by = new Map(playDivide3(seed, "normal", DIVIDE3_BOTS[who]).events.map((e) => [e.t, e]));
      let s = art.init(seed) as unknown as Divide3State;
      while (!s.ended) {
        s = divide3Step(s, by.get(s.tick + 1) ?? null);
        if (s.fires.some((f) => f.hold)) seen.add("smoulder");
        if (s.fires.some((f) => !f.hold)) seen.add("burning");
        if (s.charge) seen.add("charged");
        if (s.bolt && s.bolt.t === s.tick) seen.add("lightning");
        if (s.hit) seen.add("lost a life");
        if (s.tick % 19 && !s.ended) continue;
        const before = JSON.stringify(s);
        const ctx = createCanvas(375, 615).getContext("2d");
        const fill = ctx.fillText.bind(ctx);
        ctx.fillText = ((t: string, x: number, y: number) => {
          text.push(t);
          const half = ctx.measureText(t).width;
          const left = ctx.textAlign === "center" ? x - half / 2 : ctx.textAlign === "right" ? x - half : x;
          if (left < 0 || left + half > 375) cut++;
          small = Math.min(small, Number(/([\d.]+)px/.exec(ctx.font)![1]));
          fill(t, x, y);
        }) as typeof ctx.fillText;
        art.draw(ctx as unknown as CanvasRenderingContext2D, s as never, size);
        if (JSON.stringify(s) !== before) seen.add("WROTE TO THE STATE");
      }
      seen.add(`end ${s.ended}`);
    }
    ok(!seen.has("WROTE TO THE STATE"), "picture: drawing never writes to the sim");
    ok(["smoulder", "burning", "charged", "lightning", "lost a life", "end 1", "end 2"].every((k) => seen.has(k)), `picture: every moment drawn (${[...seen].join(", ")})`);
    ok(cut === 0 && small >= 10 && !text.some((t) => t.includes("…")), `picture: every word whole, on the board and 10 px or more (least ${small})`);
    // The path drawn ahead of a spark is the one it takes.
    let s = divide3Init(divide3DealAt(1, "normal"), "normal");
    for (let i = 0; i < 200; i++) s = divide3Step(s, null);
    const told = s.sparks.map((p) => divide3Ahead(s, p, 30, 3).at(-1)!);
    let then = s;
    for (let i = 0; i < 30; i++) then = divide3Step(then, null);
    ok(then.sparks.every((p, i) => Math.hypot(p.x - told[i]!.x, p.y - told[i]!.y) <= 3 * 256), "picture: a spark flies the line drawn ahead of it");
  }
}

/* 5. The deal, a level a part. */
const witness = divide3Witness();
LEVELS.forEach((level, k) => {
  if (!mine(k)) return;
  const runs = witness[level].runs;
  const seeds = runs.map((_, i) => divide3DealAt(i, level));
  ok(DIVIDE3_DEAL_SIZE === 1000 && runs.length === DIVIDE3_DEAL_SIZE && new Set(seeds).size === seeds.length, `deal (${level}): 1,000 boards, each its own seed`);
  const boards = new Set<string>();
  const short: number[] = [];
  const close: number[] = [];
  let proved = 0;
  seeds.forEach((seed, i) => {
    const { plan } = divide3Init(seed, level);
    boards.add(JSON.stringify([plan.blocks, plan.beacons]));
    if (!FULL && i % 10) return;
    proved++;
    const events = unpackRun(runs[i]!);
    const r = divide3Served(seed, level, events);
    if (r.flagged || r.score !== 200 || !r.won) short.push(i);
    if (events.some((e, n) => n > 0 && e.t - events[n - 1]!.t < DIVIDE3_SWIPE_GAP)) close.push(i);
  });
  ok(short.length === 0, `deal (${level}): ${proved} boards' runs are 200 through the server's replay (not: ${short.slice(0, 8).join(", ")})`);
  ok(close.length === 0, `deal (${level}): no proving run swipes twice within 150 ms (${close.slice(0, 8).join(", ")})`);
  ok(boards.size === seeds.length, `deal (${level}): no two boards have their blocks and beacons in the same places (${boards.size})`);
  const lv = DIVIDE_LEVELS_V3[level];
  ok(seeds.slice(0, 200).every((seed) => {
    const s = divide3Init(seed, level);
    return s.sparks.filter((p) => !p.k).length === lv.bouncers && s.sparks.filter((p) => p.k).length === lv.hunters && s.plan.blocks.length >= 3 && s.plan.blocks.length <= lv.blocks && s.plan.beacons.length === 3 && s.plan.beacons.every((b) => !s.owned[b] && !s.plan.blk[b]);
  }), `deal (${level}): ${lv.bouncers} bouncers, ${lv.hunters} hunters, three beacons in the open and ${lv.blocks} blocks at most`);
  const p = generateDivide(12_345, level);
  ok(p.divideRev === DIVIDE_REV_DEALT && p.divideRev === 3 && p.seed === divide3DealSeed(12_345, level) && seeds.includes(p.seed) && (level === "normal" ? !("level" in p) : p.level === level) && JSON.stringify(divideDealOf(p)) === JSON.stringify(p), `deal (${level}): what a room stores, and the stage reads it`);
  ok(JSON.stringify(generateDivide(12_345, level)) === JSON.stringify(p), `deal (${level}): the same for everyone in the room`);
  ok(withDealOptions({ pins: ["dividePreCage"] }, () => generateDivide(12_345, level)).divideRev === 2 && withDealOptions({ pins: ["joulzPreDec22"] }, () => generateDivide(12_345, level)).divideRev === 1, `deal (${level}): the pins before it deal divideRev 2 and 1`);
});

/* 6. The computer players, on the first boards each level deals: single runs swing widely, so the two quick ones play 120. */
{
  const ROUNDS: Record<Divide3BotName, number> = FULL ? { beginner: 120, good: 120, master: 40, uncaged: 24, shaver: 24 } : { beginner: 120, good: 120, master: 20, uncaged: 12, shaver: 6 };
  const mean: Partial<Record<Level, Record<Divide3BotName, number>>> = {};
  LEVELS.forEach((level, k) => {
    if (!mine(k)) return;
    const who = Object.keys(DIVIDE3_BOTS) as Divide3BotName[];
    const row = {} as Record<Divide3BotName, number>;
    for (const name of who) {
      let sum = 0;
      for (let i = 0; i < ROUNDS[name]; i++) sum += divide3Row(level, name, divide3DealAt(i, level), DIVIDE3_BOTS[name]).score;
      row[name] = sum / ROUNDS[name];
    }
    mean[level] = row;
    console.log(`  ${level}: ${who.map((n) => `${n} ${row[n].toFixed(0)}`).join(", ")}`);
    const { beginner, good, master, uncaged, shaver } = row;
    // What each level is meant to ask of each (docs/arcade-standard/divide.md has the table these bands stand round).
    const want: Record<Level, [number, number][]> = {
      easy: [[110, 155], [155, 195], [180, 200]],
      normal: [[60, 100], [130, 165], [185, 200]],
      hard: [[35, 65], [105, 140], [160, 190]],
      expert: [[15, 50], [80, 115], [140, 180]],
    };
    [beginner, good, master].forEach((v, i) => ok(v >= want[level][i]![0] && v <= want[level][i]![1], `players (${level}): ${["a beginner", "a good player", "a master"][i]} ${want[level][i]!.join(" to ")} (${v.toFixed(0)})`));
    ok(uncaged <= master - (level === "easy" ? 15 : 40), `players (${level}): a master who never cages falls far short of one who does (${uncaged.toFixed(0)} to ${master.toFixed(0)})`);
    ok(shaver < master * 0.6, `players (${level}): shaving thin slices all round pays badly (${shaver.toFixed(0)})`);
  });
}

if (failures.length) {
  for (const f of failures) console.log(`  - ${f}`);
  console.log(`FAIL divide3-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS divide3-check: ${checks} checks (part ${PART}/${PARTS})`);
