/**
 * Circuit Duel prototype (31 Dec 2026): the rules. A rough prototype for Joe's thumbs, not app code: nothing in the app
 * may import it. Seeded, 60 steps a second, whole numbers only, so the made-up players in bots.mjs play the same game.
 *
 * Points are kept in hundredths of the 0 to 200 the app shows.
 */
export const COLS = 6;
export const ROWS = 8;
export const CELLS = COLS * ROWS;
export const RUN = 75 * 60;
/** The frantic last stretch starts here. */
export const RUSH = 55 * 60;
export const N = 1, E = 2, S = 4, W = 8, CROSS = 15;
export const SIDES = [N, E, S, W];
export const DX = { 1: 0, 2: 1, 4: 0, 8: -1 };
export const DY = { 1: -1, 2: 0, 4: 1, 8: 0 };
export const OPP = { 1: 4, 2: 8, 4: 1, 8: 2 };
export const ONE = 65536;
const HALF = ONE / 2;
export const WIRE = 0, GOLD = 1, DEAD = 2;

/** Everything worth tuning. Speeds are thousandths of a tile a second: at the start, at 55 s, at the buzzer. */
export const LEVELS = {
  easy: { name: "Easy", v0: 800, v1: 1150, v2: 1600, first: 240, again: 150, after: 135, fade: 330, dead: 2, cross: 22, straight: 24 },
  normal: { name: "Normal", v0: 900, v1: 1400, v2: 2200, first: 210, again: 130, after: 125, fade: 270, dead: 3, cross: 19, straight: 27 },
  hard: { name: "Hard", v0: 1200, v1: 1800, v2: 2750, first: 180, again: 115, after: 115, fade: 240, dead: 4, cross: 16, straight: 32 },
  expert: { name: "Expert", v0: 1450, v1: 2150, v2: 3250, first: 150, again: 100, after: 105, fade: 210, dead: 5, cross: 14, straight: 36 },
};
/** What pays, in hundredths of a point. */
export const PAY = {
  wire: 15,
  /** Overdrive: what a tile pays (times `wire`) by how many tiles this hold has already run. */
  hold: [[0, 2], [2, 3], [5, 4]],
  gold: 300,
  goldInLoop: 600,
  ring: 60,
  inside: 240,
  /** On top, for each tile of the loop that was still wrong when the pulse split and was put right in time. */
  live: 90,
  spark: 400,
};
export const SPARKS = 3;
export const GOLDS = 3;

export function hash(...v) {
  let h = 0x811c9dc5;
  for (const x of v) {
    let k = x | 0;
    for (let i = 0; i < 4; i++) { h ^= k & 255; h = Math.imul(h, 0x01000193); k >>>= 8; }
  }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
export const at = (x, y) => y * COLS + x;
export const on = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const onRim = (x, y) => x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;
export const turn = (m) => ((m << 1) | (m >> 3)) & 15;
/** The way out of a tile, coming in by `from`. */
export const exit = (m, from) => (m === CROSS ? OPP[from] : m & ~from & 15);
const left = (d) => (d === N ? W : d >> 1);
const right = (d) => (d === W ? N : d << 1);

/**
 * Cell (x, y)'s k-th tile: the same for everyone on a deal, whatever they do. The rim and the squares round a dead one are
 * always bends, so there is always a way on: a burn-out is a turn not made in time, never a board that had you beaten.
 */
function tileFor(s, x, y, k) {
  const { seed, lv } = s;
  const h = hash(seed, 0x7117, x, y, k);
  const r = h % 100;
  let m;
  if (onRim(x, y) || byDead(s, x, y)) m = N | E;
  else m = r < lv.straight ? N | S : r < lv.straight + lv.cross ? CROSS : N | E;
  for (let i = (h >>> 12) & 3; i > 0; i--) m = turn(m);
  return m;
}
const byDead = (s, x, y) => SIDES.some((d) => on(x + DX[d], y + DY[d]) && s.kind[at(x + DX[d], y + DY[d])] === DEAD);
function sourceFor(s, k) {
  for (let t = 0; ; t++) {
    const h = hash(s.seed, 0x5eed, k, t);
    const side = SIDES[h & 3];
    const a = (h >>> 4) % (side === N || side === S ? COLS : ROWS);
    const c = side === N ? [a, 0] : side === S ? [a, ROWS - 1] : side === W ? [0, a] : [COLS - 1, a];
    if (s.kind[at(...c)] !== DEAD) return { x: c[0], y: c[1], side, k };
  }
}
/** Dead squares: never touching each other, never a corner of the board or the square beside one, so nothing is walled in. */
function dealDead(s) {
  const out = [];
  for (let t = 0; out.length < s.lv.dead && t < 400; t++) {
    const i = hash(s.seed, 0xdead, t) % CELLS;
    const x = i % COLS, y = (i - x) / COLS;
    if (Math.min(x, COLS - 1 - x) + Math.min(y, ROWS - 1 - y) <= 1) continue;
    if (out.some(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1)) continue;
    out.push([x, y]);
    s.kind[i] = DEAD;
  }
}

export function init(seed, level) {
  const lv = LEVELS[level];
  const s = {
    seed, level, lv, tick: 0,
    grid: [], kind: new Array(CELLS).fill(WIRE), spent: new Array(CELLS).fill(-1), gen: new Array(CELLS).fill(0),
    turned: new Array(CELLS).fill(-99), laid: new Array(CELLS).fill(-99),
    /** The live pulses (one, or the two of a split). They always share the same way through their tiles, `p`. */
    pulses: [], p: 0,
    /** While split: the crossing, and each half's tiles since. */
    split: null, closing: null, armed: -1,
    src: null, wait: lv.first, waitFull: lv.first, launch: null,
    sparks: SPARKS, od: 0, held: 0, odPart: 0,
    points: 0, pay: { wire: 0, fast: 0, gold: 0, loops: 0, sparks: 0 },
    tiles: 0, fastTiles: 0, golds: 0, loopGolds: 0, loops: 0, bestLoop: 0, bestLoopTiles: 0, splits: 0, broken: 0, burns: 0, turns: 0, used: 0, longHold: 0, liveTiles: 0, splitTicks: 0,
    goldK: 0, goldDue: [], ended: 0, events: [],
  };
  dealDead(s);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) s.grid.push(s.kind[at(x, y)] === DEAD ? 0 : tileFor(s, x, y, 0));
  s.src = sourceFor(s, 0);
  for (let i = 0; i < GOLDS; i++) dealGold(s);
  s.events = [];
  return s;
}

const emit = (s, e) => { s.events.push({ ...e, tick: s.tick }); };
function earn(s, key, n) { s.pay[key] += n; s.points += n; }
export const score = (s) => (s.used ? Math.max(1, Math.min(200, Math.floor(s.points / 100))) : 0);

/** The two halves of a split run faster with every tile, in percent a tile: a big loop is a race. */
export const SURGE = 6;
/** The speed at a tick: a gentle climb, then a steep one over the last twenty seconds. */
export function speedMilli(lv, tick) {
  return tick < RUSH ? lv.v0 + Math.floor(((lv.v1 - lv.v0) * tick) / RUSH) : lv.v1 + Math.floor(((lv.v2 - lv.v1) * (tick - RUSH)) / (RUN - RUSH));
}
export function speedUnits(s, od = s.od) {
  let base = Math.floor((speedMilli(s.lv, s.tick) * ONE) / 60000);
  if (s.split) base = Math.floor((base * (100 + SURGE * Math.min(s.split.a.length, 12))) / 100);
  return od ? Math.floor((base * 19) / 10) : base;
}
export const holdPay = (held) => { let m = 1; for (const [from, x] of PAY.hold) if (held >= from) m = x; return m; };

/** The cell a pulse is about to enter, or the waiting start's own. */
export function heads(s) {
  if (s.pulses.length) return s.pulses.map((q) => ({ x: q.x + DX[q.to], y: q.y + DY[q.to], from: OPP[q.to] }));
  if (s.launch) return [{ x: s.launch.x + DX[s.launch.dir], y: s.launch.y + DY[s.launch.dir], from: OPP[s.launch.dir] }];
  if (s.src && s.wait > 0) return [{ x: s.src.x, y: s.src.y, from: s.src.side }];
  return [];
}
/** The wire already built ahead of a head: its tiles in order, and why it stops (null: it runs round on itself). */
export function follow(s, head, cap = 24) {
  const cells = [];
  let { x, y, from } = head;
  const seen = new Set();
  for (;;) {
    if (!on(x, y)) return { cells, end: { kind: "edge", x: x - DX[OPP[from]], y: y - DY[OPP[from]], side: OPP[from] } };
    const i = at(x, y), m = s.grid[i];
    if (s.kind[i] === DEAD || !(m & from)) return { cells, end: { kind: "dead", x, y, side: from } };
    const key = i * 16 + from;
    if (seen.has(key) || cells.length >= cap) return { cells, end: null };
    seen.add(key);
    const to = exit(m, from);
    cells.push({ x, y, i, from, to });
    x += DX[to]; y += DY[to]; from = OPP[to];
  }
}
/** Which crossing can be tapped to split now: the next tile, one very close behind it, or the one being crossed. */
export function splitCells(s) {
  if (s.split || s.closing || (s.pulses.length !== 1 && !(s.launch && s.wait < 60))) return [];
  const out = [];
  const q = s.pulses[0];
  if (q && s.p < HALF && s.grid[at(q.x, q.y)] === CROSS && q.from) out.push(at(q.x, q.y));
  const v = speedUnits(s);
  follow(s, heads(s)[0], 4).cells.forEach((c, k) => {
    const ticks = ((q ? ONE - s.p : 0) + k * ONE + HALF) / v;
    if (s.grid[c.i] === CROSS && (k === 0 || ticks < 66)) out.push(c.i);
  });
  return out;
}

/** What splitting at a crossing would do on the board as it stands: both arms, and the loop if they already meet. */
export function lookLoop(s, x, y, from) {
  const dir = OPP[from];
  const mk = (to) => ({ x: x + DX[to], y: y + DY[to], from: OPP[to] });
  return runArms(s, at(x, y), mk(left(dir)), mk(right(dir)), [], []);
}
/** The same for two halves already running. */
export function lookTwins(s) {
  if (!s.split || s.closing || s.pulses.length !== 2) return null;
  const [ha, hb] = heads(s);
  return runArms(s, s.split.c, ha, hb, [...s.split.a], [...s.split.b]);
}
function runArms(s, c, ha, hb, A, B) {
  const a = follow(s, ha, 30), b = follow(s, hb, 30);
  for (let k = 0; k < 30; k++) {
    const ia = on(ha.x, ha.y) ? at(ha.x, ha.y) : -1, ib = on(hb.x, hb.y) ? at(hb.x, hb.y) : -1;
    const hit = meet(s, c, A, B, ia, ib);
    if (hit) return { a, b, loop: { ...hit, ...worthOf(s, hit) } };
    if (k >= a.cells.length || k >= b.cells.length) return { a, b, loop: null };
    A.push(ia); B.push(ib);
    const step = (q) => ({ x: q.x + DX[q.to], y: q.y + DY[q.to], from: OPP[q.to] });
    ha = step(a.cells[k]); hb = step(b.cells[k]);
  }
  return { a, b, loop: null };
}

/**
 * Do the halves come together as they step into `ia` and `ib`? They do when both step into one tile, when they swap tiles,
 * and when either runs into the other's lit wire or back into the crossing. A and B are their tiles so far.
 */
function meet(s, c, A, B, ia, ib) {
  if (ia < 0 && ib < 0) return null;
  if (ia >= 0 && ia === ib && s.kind[ia] !== DEAD) return { how: "meet", cell: ia, ring: [c, ...A, ia, ...B] };
  const touch = (i, own, twin, who) => {
    if (i < 0) return null;
    if (i === c && own.length > 1) return { how: "touch", who, cell: i, ring: [c, ...own] };
    const j = twin.indexOf(i);
    return j < 0 ? null : { how: "touch", who, cell: i, ring: [c, ...own, ...twin.slice(0, j + 1)] };
  };
  return touch(ia, A, B, 0) ?? touch(ib, B, A, 1);
}
/** A loop's worth with what was wired live. The tile they meet on and the crossing never count as live. */
function worthOf(s, hit) {
  const got = enclose(hit.ring, s);
  const live = s.split ? [...new Set(hit.ring)].filter((i) => i !== hit.cell && i !== s.split.c && s.split.was[i] !== s.grid[i]).length : 0;
  return { ...got, live, worth: got.worth + live * PAY.live };
}
/** The squares a ring of tiles shuts in, and what the lot is worth. */
export function enclose(ring, s) {
  const wall = new Set(ring);
  const out = new Set();
  const q = [];
  const push = (x, y) => { if (x < -1 || y < -1 || x > COLS || y > ROWS) return; const k = (y + 1) * 10 + x + 1; if (out.has(k) || (on(x, y) && wall.has(at(x, y)))) return; out.add(k); q.push([x, y]); };
  push(-1, -1);
  while (q.length) { const [x, y] = q.pop(); push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  const inside = [];
  for (let i = 0; i < CELLS; i++) { const x = i % COLS, y = (i - x) / COLS; if (!wall.has(i) && !out.has((y + 1) * 10 + x + 1)) inside.push(i); }
  const golds = inside.filter((i) => s.kind[i] === GOLD).length;
  const tiles = wall.size + inside.length;
  return { inside, golds, tiles, worth: wall.size * PAY.ring + inside.length * PAY.inside + golds * PAY.goldInLoop };
}

/* ------------------------------ Taps ------------------------------ */

/** The wire of a loop being made: it can't be turned, and it stays until the loop is closed or lost. */
export const lit = (s, i) => !!s.split && (s.split.c === i || s.split.a.includes(i) || s.split.b.includes(i));

/** A tap on a tile. Says what it did: "turn", "arm", "aim", "early" (a crossing too far off) or "locked". */
export function tap(s, x, y) {
  if (s.ended || !on(x, y)) return "locked";
  s.used = 1;
  const i = at(x, y);
  if (s.launch && s.launch.x === x && s.launch.y === y) { s.launch.dir = nextWay(s, x, y, s.launch.dir); s.turned[i] = s.tick; return "aim"; }
  if (s.kind[i] === DEAD || lit(s, i) || s.laid[i] > s.tick) return "locked";
  if (s.grid[i] === CROSS) {
    if (s.split || s.armed === i) return "locked";
    if (!splitCells(s).includes(i)) return "early";
    s.armed = i;
    return "arm";
  }
  if (s.pulses.some((q) => q.x === x && q.y === y)) return "locked";
  s.grid[i] = turn(s.grid[i]);
  s.turned[i] = s.tick;
  s.turns++;
  return "turn";
}
export function overdrive(s, held) {
  if (held) s.used = 1;
  if (!held) s.held = 0;
  s.od = held ? 1 : 0;
}
function nextWay(s, x, y, dir) {
  for (let k = 0; k < 4; k++) {
    dir = turn(dir);
    const nx = x + DX[dir], ny = y + DY[dir];
    if (on(nx, ny) && s.kind[at(nx, ny)] !== DEAD) return dir;
  }
  return dir;
}

/* ------------------------------ The run ------------------------------ */

function lay(s, i, delay = 0) {
  const x = i % COLS, y = (i - x) / COLS;
  s.gen[i]++;
  s.kind[i] = WIRE;
  s.grid[i] = tileFor(s, x, y, s.gen[i]);
  s.spent[i] = -1;
  s.laid[i] = s.tick + delay;
}
/** The next terminal: an inside square, clear of the pulse, the built route and the other terminals. */
function dealGold(s) {
  const busy = new Set();
  const hs = heads(s);
  for (const h of hs) for (const c of follow(s, h, 6).cells) busy.add(c.i);
  if (s.split) for (const i of [...s.split.a, ...s.split.b, s.split.c]) busy.add(i);
  const k = s.goldK++;
  for (let pass = 0; pass < 3; pass++)
    for (let t = 0; t < 40; t++) {
      const h = hash(s.seed, 0x601d, k, t);
      const x = 1 + (h % (COLS - 2)), y = 1 + ((h >>> 8) % (ROWS - 2)), i = at(x, y);
      if (s.kind[i] !== WIRE || s.spent[i] >= 0 || busy.has(i) || byDead(s, x, y)) continue;
      if (s.launch && s.launch.x === x && s.launch.y === y) continue;
      if (hs.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 3 - pass)) continue;
      if (s.kind.some((g, j) => g === GOLD && Math.abs((j % COLS) - x) + Math.abs(Math.floor(j / COLS) - y) < 3 - pass)) continue;
      s.kind[i] = GOLD;
      s.grid[i] = CROSS;
      s.laid[i] = s.tick;
      emit(s, { t: "gold-new", i });
      return;
    }
  s.goldDue.push(s.tick + 30);
}

function restart(s, wait) { s.pulses = []; s.split = null; s.closing = null; s.armed = -1; s.p = 0; s.wait = s.waitFull = wait; s.held = 0; }
function burn(s, dead) {
  s.burns++;
  s.sparks--;
  s.held = 0;
  const twins = s.pulses.length === 2;
  emit(s, { t: "burn", at: dead.map((d) => ({ ...d })), split: twins, left: s.sparks, trail: dead.flatMap((d) => s.pulses[d.k].trail) });
  if (twins) { s.broken++; freeSplit(s); }
  s.pulses = s.pulses.filter((_, k) => !dead.some((d) => d.k === k));
  if (s.sparks <= 0) { s.pulses = []; finish(s, 2); return; }
  if (!s.pulses.length) { restart(s, s.lv.again); s.launch = null; s.src = sourceFor(s, s.src.k + 1); }
}
/** The loop is off: its lit wire starts to fade like any other. */
function freeSplit(s) {
  const all = [s.split.c, ...s.split.a, ...s.split.b];
  all.forEach((i, k) => { if (s.spent[i] >= 0) s.spent[i] = Math.max(s.spent[i], s.tick - Math.floor(s.lv.fade * 0.75) + (k % 6) * 6); });
  s.split = null;
}
function finish(s, how) {
  s.ended = how;
  if (how === 1) earn(s, "sparks", s.used ? s.sparks * PAY.spark : 0);
  emit(s, { t: "end", how });
}

/** A tile run through: it pays once, more if it was run at overdrive. */
function count(s, i) {
  if (s.spent[i] >= 0) return;
  s.spent[i] = s.tick;
  s.tiles++;
  const m = holdPay(s.held);
  const extra = Math.floor((PAY.wire * (m - 1) * s.odPart) / ONE);
  earn(s, "wire", PAY.wire);
  if (extra) earn(s, "fast", extra);
  const fast = s.odPart > ONE * 0.6;
  if (fast) { s.fastTiles++; s.held++; s.longHold = Math.max(s.longHold, s.held); }
  emit(s, { t: "tile", i, fast, m: fast ? m : 1 });
}
function takeGold(s, i) {
  if (s.kind[i] !== GOLD || s.spent[i] >= 0) return;
  s.kind[i] = WIRE;
  s.golds++;
  earn(s, "gold", PAY.gold);
  s.goldDue.push(s.tick + 45);
  emit(s, { t: "gold", i, pay: PAY.gold });
}

/** Half way through a tile: terminals pay, an armed crossing splits, and halves that ran together close their loop. */
function middle(s) {
  if (s.closing) { close(s); return; }
  for (const q of s.pulses) takeGold(s, at(q.x, q.y));
  if (s.pulses.length === 1) {
    const q = s.pulses[0], c = at(q.x, q.y);
    if (s.armed === c && s.grid[c] === CROSS && q.from) {
      const dir = OPP[q.from];
      count(s, c);
      s.split = { c, x: q.x, y: q.y, from: q.from, a: [], b: [], pre: q.trail, was: s.grid.slice() };
      s.pulses = [left(dir), right(dir)].map((to) => ({ x: q.x, y: q.y, from: q.from, to, trail: [{ i: c, x: q.x, y: q.y, from: 0, to }] }));
      s.splits++;
      s.armed = -1;
      emit(s, { t: "split", i: c });
    }
  }
}
/** The end of a tile: count it and step on. */
function onward(s) {
  s.p -= ONE;
  for (const q of s.pulses) if (q.from) count(s, at(q.x, q.y)); else s.spent[at(q.x, q.y)] = s.tick - s.lv.fade + 24;
  s.odPart = 0;
  const next = s.pulses.map((q) => ({ x: q.x + DX[q.to], y: q.y + DY[q.to], from: OPP[q.to] }));
  const idx = next.map((h) => (on(h.x, h.y) ? at(h.x, h.y) : -1));
  if (s.split) {
    const { c, a, b } = s.split;
    const hit = meet(s, c, a, b, idx[0], idx[1]);
    if (hit) {
      s.closing = hit;
      s.pulses = s.pulses.map((q, k) => {
        if (hit.how === "touch" && hit.who !== k) return { ...q, stay: true };
        return { ...next[k], to: 0, trail: [...q.trail, { i: hit.cell, ...next[k], to: 0 }] };
      });
      emit(s, { t: "meet", i: hit.cell });
      return;
    }
  }
  const dead = [];
  s.pulses = s.pulses.map((q, k) => {
    const h = next[k], i = idx[k];
    if (i < 0) { dead.push({ k, x: q.x, y: q.y, side: q.to, why: "edge" }); return q; }
    if (s.kind[i] === DEAD || !(s.grid[i] & h.from)) { dead.push({ k, x: h.x, y: h.y, side: h.from, why: s.kind[i] === DEAD ? "square" : "break" }); return q; }
    if (s.split) (k ? s.split.b : s.split.a).push(i);
    const to = exit(s.grid[i], h.from);
    return { ...h, to, trail: [...q.trail.slice(-40), { i, ...h, to }] };
  });
  if (s.armed >= 0 && s.pulses.length === 1 && at(s.pulses[0].x, s.pulses[0].y) !== s.armed && !splitCells(s).includes(s.armed)) s.armed = -1;
  if (dead.length) burn(s, dead);
}
/** The loop closes: everything on it and in it is banked and laid afresh, and the pulse waits where the halves met. */
function close(s) {
  const { ring, cell } = s.closing;
  const uniq = [...new Set(ring)];
  // The tile they met on is new wire too.
  if (s.spent[cell] < 0) { takeGold(s, cell); count(s, cell); }
  const got = worthOf(s, s.closing);
  s.liveTiles += got.live;
  earn(s, "loops", got.worth);
  s.loops++;
  s.loopGolds += got.golds;
  s.golds += got.golds;
  if (got.worth > s.bestLoop) { s.bestLoop = got.worth; s.bestLoopTiles = got.tiles; }
  for (let i = 0; i < got.golds; i++) s.goldDue.push(s.tick + 60 + i * 20);
  const x = cell % COLS, y = (cell - x) / COLS;
  const mx = x, my = y;
  const goldIn = got.inside.filter((i) => s.kind[i] === GOLD);
  const tails = [...s.split.a, ...s.split.b].filter((i) => !uniq.includes(i));
  emit(s, { t: "loop", ring: uniq, inside: got.inside, golds: goldIn, tiles: got.tiles, live: got.live, pay: got.worth, cell });
  const far = (i) => Math.abs((i % COLS) - mx) + Math.abs(Math.floor(i / COLS) - my);
  restart(s, s.lv.after);
  for (const i of [...uniq, ...got.inside]) if (s.kind[i] !== DEAD) lay(s, i, 28 + far(i) * 2);
  for (const i of tails) if (s.spent[i] >= 0) s.spent[i] = Math.max(s.spent[i], s.tick - Math.floor(s.lv.fade * 0.6));
  s.src = { ...s.src };
  s.launch = { x, y, dir: 0 };
  // It first points at the nearest terminal.
  let best = 1e9;
  for (const d of SIDES) {
    const nx = x + DX[d], ny = y + DY[d];
    if (!on(nx, ny) || s.kind[at(nx, ny)] === DEAD) continue;
    let far2 = 99;
    s.kind.forEach((g, j) => { if (g === GOLD) far2 = Math.min(far2, Math.abs((j % COLS) - nx) + Math.abs(Math.floor(j / COLS) - ny)); });
    const v = far2 * 4 + (onRim(nx, ny) ? 3 : 0) + (s.spent[at(nx, ny)] >= 0 ? 20 : 0);
    if (v < best) { best = v; s.launch.dir = d; }
  }
  s.grid[cell] = 0;
  s.laid[cell] = -99;
}
function release(s) {
  if (s.launch) {
    const { x, y, dir } = s.launch;
    s.pulses = [{ x, y, from: 0, to: dir, trail: [{ i: at(x, y), x, y, from: 0, to: dir }] }];
    s.p = HALF;
    s.launch = null;
    emit(s, { t: "go", i: at(x, y) });
    return;
  }
  const { x, y, side } = s.src, m = s.grid[at(x, y)];
  if (!(m & side)) { s.pulses = [{ x, y, from: side, to: 0, trail: [] }]; burn(s, [{ k: 0, x, y, side, why: "break" }]); return; }
  s.pulses = [{ x, y, from: side, to: exit(m, side), trail: [{ i: at(x, y), x, y, from: side, to: exit(m, side) }] }];
  s.p = 0;
  emit(s, { t: "go", i: at(x, y) });
}

export function step(s) {
  if (s.ended) return;
  s.tick++;
  // Used wire is swapped for new once its time is up, never under a pulse, just ahead of one, or in a loop being made.
  const keep = new Set(heads(s).filter((h) => on(h.x, h.y)).map((h) => at(h.x, h.y)));
  for (const q of s.pulses) keep.add(at(q.x, q.y));
  if (s.split) for (const i of [s.split.c, ...s.split.a, ...s.split.b]) keep.add(i);
  if (s.closing) for (const i of s.closing.ring) keep.add(i);
  for (let i = 0; i < CELLS; i++) if (s.spent[i] >= 0 && s.tick - s.spent[i] >= s.lv.fade && !keep.has(i)) lay(s, i);
  for (let k = s.goldDue.length - 1; k >= 0; k--) if (s.tick >= s.goldDue[k]) { s.goldDue.splice(k, 1); dealGold(s); }
  if (!s.pulses.length) { if (--s.wait <= 0) { s.wait = 0; release(s); } }
  else {
    const v = speedUnits(s), was = s.p;
    if (s.split) s.splitTicks++;
    s.p += v;
    if (s.od) s.odPart += v;
    if (was < HALF && s.p >= HALF) middle(s);
    if (s.p >= ONE && s.pulses.length) onward(s);
  }
  if (!s.ended && s.tick >= RUN) finish(s, 1);
}
