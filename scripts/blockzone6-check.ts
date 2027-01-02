/**
 * Blockzone blockfallRev 6 (22 Dec 2026, the gameplay record; docs/arcade-standard/blockfall.md "blockfallRev 6"):
 *
 *  1. the deal: every seed of every level's list (blockfallDealV6.server.ts) scores exactly 200 through the server replay
 *     by play inside Joe's human limits (0.25 s to react, 0.15 s a gesture); rooms deal their level's list on
 *     blockfallRev 6 (four processes side by side);
 *  2. the starting boards: empty on Easy and Normal; on Hard and Expert blocks no first piece can clear a row of, more
 *     squares and covered gaps on Expert;
 *  3. the cascade: rows go together, groups by edges and not corners and across pieces, the floor's groups stay, the rest
 *     fall together and rigid, new rows go and repeat, and nothing loose is ever left (random boards against a second,
 *     independent simulation);
 *  4. the rules: Hold once a placement and in its first turn, the points, the extras' cap, a chain at the buzzer, 200 at
 *     the placement's own time, the blocked entry, nothing for a chain-long input;
 *  5. replay: a phone's random log replays to the same state, the claimed score is ignored, a changed checkpoint is
 *     caught; the levels' table is the registry's.
 *
 *   bun scripts/blockzone6-check.ts
 */
import { spawn } from "node:child_process";
import { inputAt, recordInput, rngStep, rngValue, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  BF6_CLEAR_TICKS, BF6_EXTRA_CAP, BF6_ROW_POINTS, BF6_START_SQUARE, BF_CHECKPOINT_INTERVAL, BF_H, BF_HIDDEN, BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_SOFT, BF_INPUT_TURN,
  BF_ROWS, BF_W, BF_ZONE_RUN_TICKS, bf6Drop, bf6FullRows, bf6Groups, bf6Init, bf6Resolve, bf6StartBoard, bfCells, bfCheckpoint, bfPreviewsOf, blockfallGameFor, BLOCKFALL_REV_CASCADE, type BfState,
} from "../src/lib/arcade/blockfall";
import { BLOCKFALL6_LEVELS, BLOCKFALL7_LEVELS } from "../src/lib/arcade/retroLevels";
import { generateBlockfall } from "../src/lib/duel/arcade.server";
import { encodeBlockfallRun, replayBlockfallRun } from "../src/lib/duel/blockfall";
import { BLOCKFALL6_DEALS } from "../src/lib/duel/blockfallDealV6.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { blockzone6OracleRun } from "./blockzone6-oracle";
import { GAP_TICKS, REACT_TICKS } from "./blockfall-limited-oracle";

// blockfallRev 7 (2 Jan 2027, the difficulty pass) is a later deal: this check proves blockfallRev 6.
setDealPin("arcadePreDifficulty", true);
const DEAL_SIZE = 120;
let checks = 0;
const failures: string[] = [];
function ok(cond: boolean, label: string): void {
  checks++;
  if (!cond) failures.push(label);
}

/* 1. The deal, one process a level. */
interface Proof {
  seed: number;
  score: number;
  flagged: boolean;
  end: number;
  gap: number;
}
const one = process.argv.find((a) => a.startsWith("--prove="))?.slice(8) as Level | undefined;
if (one) {
  const out: Proof[] = BLOCKFALL6_DEALS[one].map((seed) => {
    const { events, result: r } = blockzone6OracleRun(seed, one);
    let gap = events[0]!.t >= REACT_TICKS ? Infinity : 0;
    for (let i = 1; i < events.length; i++) gap = Math.min(gap, events[i]!.t - events[i - 1]!.t);
    return { seed, score: r.score, flagged: r.flagged, end: r.state.endTick, gap };
  });
  console.log(JSON.stringify(out));
  process.exit(0);
}
const proofs = await Promise.all(
  LEVELS.map(
    (level) =>
      new Promise<Proof[]>((done, fail) => {
        const p = spawn("bun", [import.meta.path, `--prove=${level}`], { stdio: ["ignore", "pipe", "inherit"] });
        let out = "";
        p.stdout.on("data", (b: Buffer) => (out += b.toString()));
        p.on("close", (code) => (code === 0 ? done(JSON.parse(out)) : fail(new Error(`${level}: exit ${code}`))));
      }),
  ),
);
LEVELS.forEach((level, i) => {
  const list = BLOCKFALL6_DEALS[level];
  ok(list.length === DEAL_SIZE && new Set(list).size === list.length, `${level}: ${DEAL_SIZE} distinct deal seeds (${list.length})`);
  for (const p of proofs[i]!) ok(p.score === 200 && !p.flagged && p.gap >= GAP_TICKS, `${level} deal seed ${p.seed}: the oracle's run scores ${p.score} through the server replay (least gap ${p.gap} ticks)`);
  console.log(`  ${level}: ${list.length} deal seeds, every one 200 through the server replay, the slowest at ${(Math.max(...proofs[i]!.map((p) => p.end)) / 60).toFixed(1)} s`);
  for (let k = 0; k < 4; k++) {
    const d = generateBlockfall(level);
    ok(d.blockfallRev === 6 && list.includes(d.seed), `${level}: rooms deal one of the level's proved seeds on blockfallRev 6`);
  }
});

/* 2. The starting boards. */
{
  const squares: Record<string, number> = {};
  for (const level of LEVELS) {
    const lv = BLOCKFALL6_LEVELS[level];
    ok(bfPreviewsOf(bf6Init(1, level)) === 3 && lv.previews === 3, `${level}: three previews`);
    let total = 0;
    let gaps = 0;
    for (const seed of BLOCKFALL6_DEALS[level]) {
      const s = bf6Init(seed, level);
      const b = s.board;
      ok(JSON.stringify(b) === JSON.stringify(bf6StartBoard(seed, lv)), `${level} seed ${seed}: the same board every time`);
      ok(JSON.stringify([s.piece.shape, ...s.queue]) === JSON.stringify([bf6Init(seed).piece.shape, ...bf6Init(seed).queue]), `${level} seed ${seed}: the bags are the seed's at every level`);
      let most = 0;
      for (let y = 0; y < BF_ROWS; y++) {
        const row = b.slice(y * BF_W, y * BF_W + BF_W).filter(Boolean).length;
        most = Math.max(most, row);
        total += row;
        ok(row === 0 || y >= BF_ROWS - lv.startMax, `${level} seed ${seed}: the board starts in the bottom ${lv.startMax} rows`);
      }
      ok(most <= BF_W - 5, `${level} seed ${seed}: no first piece can clear a row (${most} squares at most)`);
      ok(b.every((v) => v === 0 || v === BF6_START_SQUARE) && bf6Groups(b).every((g) => g === 0), `${level} seed ${seed}: every starting block stands on the floor or on one that does`);
      for (let c = 0; c < b.length - BF_W; c++) if (b[c] && !b[c + BF_W]) gaps++;
    }
    squares[level] = total;
    ok(level === "easy" || level === "normal" ? total === 0 : total > 0, `${level}: ${total ? "starts with blocks" : "starts empty"}`);
    ok(level === "expert" ? gaps > 0 : gaps === 0, `${level}: ${gaps} covered gaps over the list`);
  }
  ok(squares["expert"]! > squares["hard"]!, "Expert starts with more to dig out than Hard");
  const g = LEVELS.map((l) => BLOCKFALL6_LEVELS[l].gravityPct);
  const lock = LEVELS.map((l) => BLOCKFALL6_LEVELS[l].lockDelay);
  ok(g.every((v, i) => i === 0 || v < g[i - 1]!) && lock.every((v, i) => i === 0 || v < lock[i - 1]!), "each level falls faster and locks sooner than the one before");
}

/* 3. The cascade. */
/** A board from rows of text, bottom row last: a letter is a square, a dot is empty. */
function board(...rows: string[]): number[] {
  const out = new Array<number>(BF_ROWS * BF_W).fill(0);
  rows.forEach((r, i) => {
    for (let x = 0; x < BF_W; x++) if (r[x] !== ".") out[(BF_ROWS - rows.length + i) * BF_W + x] = r.charCodeAt(x) - 96;
  });
  return out;
}
const text = (b: readonly number[], n: number) =>
  Array.from({ length: n }, (_, i) => b.slice((BF_ROWS - n + i) * BF_W, (BF_ROWS - n + i + 1) * BF_W).map((v) => (v ? String.fromCharCode(96 + v) : ".")).join(""));
/** A state whose falling piece is a bar standing in column `x`, dropped onto `b`. */
function dropBar(b: number[], x: number, o: Partial<BfState> = {}): BfState {
  const s: BfState = { ...bf6Init(5), tick: 100, board: b, piece: { shape: 0, turn: 1, x: x - bfCells(0, 1)[0]![0], y: 0 }, ...o };
  return game.step(s, ev(s.tick + 1, BF_INPUT_DROP));
}
const ev = (t: number, k: number, a = 0): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
const game = blockfallGameFor(BLOCKFALL_REV_CASCADE);
/** Plays a state on, with no input, until its chain is over. */
function settle(s0: BfState): BfState {
  let s = s0;
  while (s.chain && !s.ended) s = game.step(s, null);
  return s;
}
{
  // Four at once: 18, all the rows together, nothing left.
  const quad = dropBar(board(...Array.from({ length: 4 }, () => "aaaaaaaaa.")), 9);
  ok(quad.chain?.phase === 1 && quad.chain.rows.length === 4 && quad.pts === 18 && quad.quads === 1, `four rows at once pay 18 (${quad.pts})`);
  const after = settle(quad);
  ok(after.board.every((v) => v === 0) && after.lines === 4 && after.chained === 0 && after.pieces === quad.pieces, "the rows go together and the well is empty");
  for (let n = 1; n <= 3; n++) ok(dropBar(board(...Array.from({ length: n }, () => "aaaaaaaaa.")), 9).pts === BF6_ROW_POINTS[n], `${n} rows pay ${BF6_ROW_POINTS[n]}`);
  const b = board(
    "..b.......",
    "aa.aaaaaa.", // row 1: open at 2 and 9
  );
  // The bar in column 9 leaves row 1 open at column 2: nothing clears, nothing falls (no gravity without a clear).
  const still = dropBar(b, 9);
  ok(still.chain === null && still.pts === 0 && still.board[(BF_ROWS - 2) * BF_W + 2] === 2, "with no row cleared, nothing falls, even over a gap");
  // Row 2 clears; the single block above it falls two rows into row 1's gap and completes it.
  const two = dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9);
  ok(two.pts === 3 && two.chain?.rows.length === 1, `the placement's own row pays 3 (${two.pts})`);
  const done = settle(two);
  ok(done.pts === 7 && done.lines === 2 && done.chained === 1, `the row the falling block completes pays 4 (${done.pts}, ${done.chained})`);
  // Corners do not join, edges do, across pieces: b and c touch at a corner only, d and e along an edge.
  const g = bf6Groups(board("b.........", ".c...de...", ".......e..", "..........", "....a....."));
  const at = (row: number, x: number) => g[(BF_ROWS - 5 + row) * BF_W + x]!;
  ok(at(0, 0) > 0 && at(1, 1) > 0 && at(0, 0) !== at(1, 1), "a corner does not join two groups");
  ok(at(1, 5) === at(1, 6) && at(1, 6) !== at(2, 7), "an edge joins squares of different pieces");
  ok(at(4, 4) === 0, "a group on the floor stays");
  // Rigid and together: an overhang keeps its shape and stops on the first thing under any part of it.
  const drop = (rows: string[], n: number) => {
    let bd = board(...rows);
    let gr = bf6Groups(bd);
    for (let d = bf6Drop(bd, gr); d; d = bf6Drop(bd, gr)) {
      bd = d.board;
      gr = d.groups;
    }
    return text(bd, n);
  };
  const rigid = drop(["bbbb......", "...b......", "..........", "..........", "c........."], 5);
  ok(rigid[3] === "bbbb......" && rigid[4] === "c..b......", `an overhang falls as one piece until a part of it rests (${rigid.join("/")})`);
  const stacked = drop(["d.........", "..........", "b.........", "..........", ".........."], 3);
  ok(stacked.join("/") === "........../d........./b.........", `loose groups fall together and stack in order (${stacked.join("/")})`);
  // A second simulation, written apart: groups as sets of squares, dropped by searching the rows each may fall.
  let rng = 77;
  let chains = 0;
  let deep = 0;
  for (let i = 0; i < 1500; i++) {
    const bd = new Array<number>(BF_ROWS * BF_W).fill(0);
    for (let y = BF_ROWS - 9; y < BF_ROWS; y++) {
      rng = rngStep(rng);
      const full = rngValue(rng) % 4 === 0;
      for (let x = 0; x < BF_W; x++) {
        rng = rngStep(rng);
        if (full || rngValue(rng) % 100 < 62) bd[y * BF_W + x] = 1 + (x % 7);
      }
    }
    const rows = bf6FullRows(bd);
    if (!rows.length || rows.length > 4) continue;
    chains++;
    const s = bf6Resolve({ ...bf6Init(9), board: bd, chain: { phase: 1, wait: 0, rows, link: 0, groups: [], placed: 1 } });
    const other = apart(bd);
    if (other.links > 0) deep++;
    ok(JSON.stringify(s.board.map((v) => (v ? 1 : 0))) === JSON.stringify(other.board) && (s.chained ?? 0) === other.rows, `random board ${i}: the second simulation agrees (${s.chained} and ${other.rows} cascade rows)`);
    ok(bf6FullRows(s.board).length === 0 && bf6Groups(s.board).every((v) => v === 0), `random board ${i}: no full row and nothing loose is left`);
  }
  ok(chains > 300 && deep > 10, `random boards that clear (${chains}), some more than once by falling (${deep})`);
}

/** The cascade worked out another way: rows and groups as sets of "x,y", each round's groups lowered together a row at a time. */
function apart(from: readonly number[]): { board: number[]; rows: number; links: number } {
  let cells = new Set<number>();
  from.forEach((v, i) => v && cells.add(i));
  let rows = 0;
  let links = 0;
  for (let round = 0; ; round++) {
    const full: number[] = [];
    for (let y = 0; y < BF_ROWS; y++) if (Array.from({ length: BF_W }, (_, x) => cells.has(y * BF_W + x)).every(Boolean)) full.push(y);
    if (!full.length) break;
    if (round > 0) {
      rows += full.length;
      links++;
    }
    cells = new Set([...cells].filter((c) => !full.includes(Math.floor(c / BF_W))));
    const left = new Set(cells);
    const groups: Set<number>[] = [];
    while (left.size) {
      const g = new Set<number>();
      const open = [left.values().next().value as number];
      left.delete(open[0]!);
      while (open.length) {
        const c = open.shift()!;
        g.add(c);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const [x, y] = [(c % BF_W) + dx, Math.floor(c / BF_W) + dy];
          const n = y * BF_W + x;
          if (x >= 0 && x < BF_W && left.has(n)) {
            left.delete(n);
            open.push(n);
          }
        }
      }
      groups.push(g);
    }
    let moving = groups;
    for (;;) {
      // Drop from the moving list any group standing on the floor or on a group no longer moving, until none is.
      for (let again = true; again; ) {
        again = false;
        for (const g of moving) {
          const under = [...g].map((c) => c + BF_W).filter((c) => !g.has(c));
          if (under.some((c) => c >= BF_ROWS * BF_W || groups.some((o) => !moving.includes(o) && o.has(c)))) {
            moving = moving.filter((o) => o !== g);
            again = true;
            break;
          }
        }
      }
      if (!moving.length) break;
      for (const g of [...moving]) {
        const down = new Set([...g].map((c) => c + BF_W));
        groups[groups.indexOf(g)] = down;
        moving = moving.map((o) => (o === g ? down : o));
      }
    }
    cells = new Set(groups.flatMap((g) => [...g]));
  }
  return { board: from.map((_, i) => (cells.has(i) ? 1 : 0)), rows, links };
}

/* 4. The rules. */
{
  // Hold.
  let s = bf6Init(5);
  const [first, second, third] = [s.piece.shape, s.queue[0]!, s.queue[1]!];
  s = game.step(s, ev(1, BF_INPUT_TURN, 1));
  s = game.step(s, ev(2, BF_INPUT_HOLD));
  ok(s.hold === first && s.piece.shape === second && s.held === 1, "Hold keeps the piece and brings the next");
  const twice = game.step(s, ev(3, BF_INPUT_HOLD));
  ok(twice.piece.shape === second && twice.hold === first && twice.rejects === s.rejects + 1, "a second Hold on the same placement does nothing");
  s = game.step(s, ev(3, BF_INPUT_DROP));
  ok(s.held === 0 && s.piece.shape === third, "a placement gives Hold back");
  s = game.step(s, ev(4, BF_INPUT_TURN, 1));
  s = game.step(s, ev(5, BF_INPUT_HOLD));
  ok(s.piece.shape === first && s.piece.turn === 0 && s.hold === third, "the held piece comes back in its first turn");
  // The extras.
  const link = (chained: number) => settle(dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9, { chained })).pts;
  ok(link(0) === 7 && link(BF6_EXTRA_CAP - 1) === 7 && link(BF6_EXTRA_CAP) === 6, `the extra point stops after ${BF6_EXTRA_CAP} rows (${link(BF6_EXTRA_CAP)})`);
  // The first cascade can be seen: the rows show, then fall a row at a time.
  const shown = dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9);
  let ticks = 0;
  for (let c = shown; c.chain; c = game.step(c, null)) ticks++;
  ok(ticks >= 2 * BF6_CLEAR_TICKS, `a cascade takes long enough to see (${ticks} ticks)`);
  // The buzzer: a placement made before it resolves in full.
  const late = dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9, { tick: BF_ZONE_RUN_TICKS - 2 });
  const end = game.step(late, null);
  ok(late.tick === BF_ZONE_RUN_TICKS - 1 && late.chain !== null && end.ended === 1 && end.pts === 7 && end.endTick === BF_ZONE_RUN_TICKS, `a cascade begun before the buzzer pays in full (${end.pts})`);
  const last = dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9, { tick: BF_ZONE_RUN_TICKS - 1 });
  ok(last.ended === 1 && last.pts === 7, "so does one on the buzzer's own tick");
  const air = game.step({ ...bf6Init(5), tick: BF_ZONE_RUN_TICKS - 1, acted: 1 }, null);
  ok(air.ended === 1 && air.pts === 0 && air.pieces === 0, "a piece still in the air places nothing");
  // 200 ends the run, at the placement's own time.
  const win = dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9, { pts: 194 });
  const over = settle(win);
  ok(over.ended === 1 && over.pts === 201 && game.score(over) === 200 && over.endTick === win.tick && over.lines === 2, `200 ends the run once the cascade is done, at the placement's time (${over.endTick} and ${win.tick})`);
  const atBell = game.step(dropBar(board("..b.......", "aaaaaaaaa.", "cc.cccccc."), 9, { pts: 194, tick: BF_ZONE_RUN_TICKS - 2 }), null);
  ok(atBell.ended === 1 && game.score(atBell) === 200 && atBell.endTick === BF_ZONE_RUN_TICKS - 1, "at the buzzer too");
  // The blocked entry.
  const tower = new Array<number>(BF_ROWS * BF_W).fill(0);
  for (let y = BF_HIDDEN; y < BF_ROWS; y++) for (let x = 2; x < 8; x++) tower[y * BF_W + x] = 1;
  const top = game.step({ ...bf6Init(5), board: tower, pts: 30, acted: 1, piece: { shape: 1, turn: 0, x: 8, y: 0 } }, ev(1, BF_INPUT_DROP));
  ok(top.ended === 2 && game.score(top) === 30, `a blocked entry ends the run with its points (${top.ended}, ${game.score(top)})`);
  // Inputs while the cascade plays.
  const busy = game.step(shown, ev(shown.tick + 1, BF_INPUT_MOVE, -3));
  ok(busy.chain !== null && busy.rejects === shown.rejects && JSON.stringify(busy.board) === JSON.stringify(shown.board), "a gesture while the well resolves does nothing");
  ok(game.step(shown, ev(shown.tick + 1, BF_INPUT_SOFT, 1)).soft === 1, "a soft drop held through it is kept");
  // Gravity and the soft drop.
  const fallen = (o: Partial<BfState>, n: number) => {
    let f: BfState = { ...bf6Init(5), ...o };
    const y = f.piece.y;
    for (let i = 0; i < n; i++) f = game.step(f, null);
    return f.piece.y - y;
  };
  ok(fallen({}, 48) === 1 && fallen({}, 96) === 2 && fallen({ soft: 1 }, 20) === 10, "a row every 48 ticks at first, every 2 in a soft drop");
  ok(BF_H === 20 && BF_W === 10, "a 10 by 20 well");
}

/* 5. Replay and the registry. */
for (const level of ["normal", "expert"] as const) {
  const g = blockfallGameFor(BLOCKFALL_REV_CASCADE, level);
  for (const seed of BLOCKFALL6_DEALS[level].slice(0, 3)) {
    let s = g.init(seed);
    const events: ArcadeInputEvent[] = [];
    const checkpoints = [];
    let rng = seed | 1;
    for (let t = 1; t <= 5400 && !g.isOver(s); t++) {
      rng = rngStep(rng);
      const v = rngValue(rng);
      if (v % 14 === 0) {
        const k = [1, 1, 2, 3, 4, 5, 6][(v >> 6) % 7]!;
        recordInput(events, ev(t, k, k === 1 ? ((v >> 10) % 19) - 9 : k === 2 ? ((v >> 10) % 2 ? 1 : -1) : k === 6 ? (v >> 10) % 2 : 0), g.inputRanges);
      }
      s = g.step(s, inputAt(events, t));
      if (s.tick % BF_CHECKPOINT_INTERVAL === 0) checkpoints.push(bfCheckpoint(s));
    }
    const raw = (claimed: number, list = checkpoints) => encodeBlockfallRun({ seed, claimedScore: claimed, events, endTick: s.tick, checkpoints: list });
    const r = replayBlockfallRun(seed, raw(g.score(s)), 6, level);
    ok(bfCheckpoint(r.state).checksum === bfCheckpoint(s).checksum && r.score === g.score(s) && !r.flagged, `${level} seed ${seed}: the server's replay ends in the phone's state, score ${r.score}`);
    ok(replayBlockfallRun(seed, raw(200), 6, level).score === r.score, `${level} seed ${seed}: the claimed score is ignored`);
    ok(replayBlockfallRun(seed, raw(0, checkpoints.map((c, i) => (i ? c : { ...c, checksum: c.checksum ^ 1 }))), 6, level).flagged, `${level} seed ${seed}: a changed checkpoint is flagged`);
  }
}
for (const level of ["easy", "hard", "expert"] as const)
  ok(JSON.stringify(GAME_LEVELS.blockfall!.levels[level]!.settings) === JSON.stringify(BLOCKFALL7_LEVELS[level]), `${level}: the registry's row is the sim's`);

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL blockzone6-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS blockzone6-check: ${checks} checks`);
