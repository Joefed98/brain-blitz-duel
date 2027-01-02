/* Made-up players for The Divide prototype. They play the same rules as the page (sim.js), choosing a route the way a person
 * does: look at the board, picture a loop, guess where the sparks will be, go. What separates them is how fast they decide,
 * how well they guess, how many routes they consider, how exactly they turn and how much they dare.
 *   node docs/prototypes/divide-dec31/players.js [rounds=24] [levels] [players]
 * They are computer players: they say how the rules pay, not how it feels under a thumb. */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { fileURLToPath, pathToFileURL } from "node:url";
import "./sim.js";
const D = globalThis.Divide;

/** think: ticks between getting home and going again. off: how wrong the guess of a spark's heading is, radians.
 * tries: routes pictured. rolls: times each is played through in the head. slip: chance a turn is a cell late.
 * deep: the furthest out they go, cells. fear: what a life is worth to them, points. cage: whether they go for cages. */
export const PLAYERS = {
  beginner: { think: 75, off: 0.8, tries: 5, rolls: 1, slip: 0.35, deep: 7, fear: 14, cage: 0, watch: 0, wait: 0 },
  middling: { think: 45, off: 0.4, tries: 14, rolls: 2, slip: 0.15, deep: 12, fear: 14, cage: 0.6, watch: 45, wait: 60 },
  strong: { think: 24, off: 0.18, tries: 36, rolls: 3, slip: 0.04, deep: 20, fear: 16, cage: 1, watch: 24, wait: 150 },
  /** The strong player with no eye for a cage: is caging worth learning? */
  uncaged: { think: 24, off: 0.18, tries: 36, rolls: 3, slip: 0.04, deep: 20, fear: 16, cage: 0, watch: 24, wait: 0, nocage: 1 },
  /** As sharp as the strong player, but only ever shaves strips: does the safe way pay? */
  shaver: { think: 24, off: 0.18, tries: 36, rolls: 3, slip: 0.04, deep: 2, fear: 16, cage: 0, watch: 24, wait: 0, strips: 1, nocage: 1 },
};

const { DX, DY, COLS } = D;
function rng(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const step1 = (c, d) => D.move(c, d);

/** A plan is a list of turns: at this cell, go this way. */
function steer(s, plan) {
  if (!plan.length) return undefined;
  const t = plan[0], here = s.to >= 0 ? s.to : s.cell;
  if (here === t.cell && s.want !== t.dir) { plan.shift(); return t.dir; }
  return undefined;
}

/** A loop pictured from where they stand: walk a little, go out, turn, come home. */
function route(s, P, r) {
  const plan = [];
  let c = s.cell;
  const wired = D.out(s);
  if (!wired && r() < 0.75) { // along their own land first
    const d = (r() * 4) | 0, n = 1 + ((r() * (P.strips ? 8 : 14)) | 0);
    let m = c, k = 0;
    while (k < n) { const x = step1(m, d); if (x < 0 || !s.own[x]) break; m = x; k++; }
    if (k) { plan.push({ cell: c, dir: d }); c = m; }
  }
  const outs = [0, 1, 2, 3].filter((d) => { const m = step1(c, d); return m >= 0 && !s.own[m] && (!wired || D.canGo(s, c, d)); });
  if (!outs.length) return null;
  let d = outs[(r() * outs.length) | 0];
  plan.push({ cell: c, dir: d });
  if (s.charge && !wired) return plan;
  const used = new Set(s.trail);
  used.add(c);
  const legs = wired ? 1 + ((r() * 2) | 0) : 3;
  for (let l = 0; l < legs; l++) {
    const cap = l === 0 || P.strips ? (l === 1 ? 14 : P.deep) : P.deep * 1.3;
    const n = l === legs - 1 && l ? 99 : 1 + ((r() * cap) | 0);
    let k = 0, home = false;
    while (k < n) {
      const m = step1(c, d);
      if (m < 0 || used.has(m)) return null;
      c = m; k++;
      if (D.solid(s, m)) { home = true; break; }
      used.add(m);
    }
    if (home) return plan;
    if (l === legs - 1) return null;
    const side = r() < 0.5 ? 1 : 3;
    d = l === 1 && !wired && (P.strips || r() < 0.85) ? (plan[plan.length - 2].dir + 2) % 4 : (d + side) % 4;
    plan.push({ cell: c, dir: d });
  }
  // Straight on until home.
  for (let k = 0; k < 40; k++) { const m = step1(c, d); if (m < 0 || used.has(m)) return null; if (D.solid(s, m)) return plan; used.add(m); c = m; }
  return null;
}

/** Plays a plan through in the head, with the sparks not quite where they will really be. */
function picture(s, plan, P, r) {
  const q = D.clone(s);
  for (const p of q.sparks) { const a = Math.atan2(p.vy, p.vx) + (r() + r() - 1) * P.off * 1.6; p.vx = Math.cos(a); p.vy = Math.sin(a); }
  const todo = plan.map((t) => ({ ...t }));
  const was = D.score(q), lives = q.lives, land = D.pct(q), cages = q.cages, cuts = q.cuts.length;
  let n = 0;
  for (; n < 420 && !q.ended && q.cuts.length === cuts && q.lives === lives; n++) D.step(q, steer(q, todo));
  const now = D.score(q), got = D.pct(q) - land;
  const pts = P.strips ? 0 : now.cuts - was.cuts;
  let v = pts + (now.beacons - was.beacons) + got * 60 - (n / 60) * 1.2;
  if (P.strips && got > 0.08) v -= 25; // a true strip, never a lucky big one
  if (P.nocage) v -= (now.cages - was.cages) + (q.cages > cages ? 12 : 0);
  if (P.cage) v += P.cage * ((now.cages - was.cages) + (q.cages > cages ? 9 : 0));
  if (q.ended === "won") v += now.time + now.lives + 5;
  if (q.lives < lives) v -= P.fear * (q.lives === 0 ? 2 : 1);
  if (q.cuts.length === cuts && q.lives === lives) v -= 4;
  return { v, got };
}

function pick(s, P, r, tries) {
  let best = null, bv = -1e9, bg = 0;
  for (let i = 0; i < tries; i++) {
    let plan = null;
    for (let k = 0; k < 12 && !plan; k++) plan = route(s, P, r);
    if (!plan) continue;
    let v = 0, g = 0;
    for (let k = 0; k < P.rolls; k++) { const x = picture(s, plan, P, r); v += x.v / P.rolls; g += x.got / P.rolls; if (x.v < -8) break; }
    if (v > bv) { bv = v; best = plan; bg = g; }
  }
  return { plan: best, v: bv, got: bg };
}

export function play(seed, level, P, each) {
  const s = D.deal(seed, level), r = rng(seed * 977 + 13);
  let plan = [], next = 30, waited = 0, log = { waits: 0, out: [0, 0, 0], hit: [0, 0, 0] };
  while (!s.ended) {
    const wired = D.out(s);
    if (!wired && s.to < 0 && !plan.length && s.dir < 0 && s.tick >= next) {
      const q = pick(s, P, r, P.tries);
      const poor = s.charge && q.got < 0.16 && q.v < 24 && waited < P.wait;
      if (q.plan && (q.v > (P.strips ? -3 : 0) || waited > 200) && !poor) { plan = q.plan; waited = 0; slip(s, plan, P, r); }
      else {
        // Nothing looks good: step out of the patrol's way and look again.
        waited += 12; log.waits += 12; next = s.tick + 12;
        const p = s.patrol;
        if (Math.hypot(p.x - s.px, p.y - s.py) < 5) {
          let bd = -1, bdir = -1;
          for (let d = 0; d < 4; d++) { const m = step1(s.cell, d); if (m >= 0 && s.own[m]) { const k = Math.hypot(D.CX[m] - p.x, D.CY[m] - p.y); if (k > bd) { bd = k; bdir = d; } } }
          if (bdir >= 0) { let m = s.cell; for (let k = 0; k < 4; k++) { const x = step1(m, bdir); if (x >= 0 && s.own[x]) m = x; } plan = [{ cell: s.cell, dir: bdir }, { cell: m, dir: 4 }]; }
        }
      }
    } else if (wired) {
      const lit = s.fire >= 0 && (log.lit !== s.anchor + ":" + s.wireT);
      if ((lit && s.tick >= (log.litAt || 0)) || (P.watch && s.tick % P.watch === 0)) {
        if (lit && log.seen !== s.wireT) { log.seen = s.wireT; log.litAt = s.tick + Math.max(10, P.think * 0.45); }
        else {
          if (lit) log.lit = s.anchor + ":" + s.wireT;
          // Is there a better way home than the one they are on?
          const from = D.clone(s);
          if (from.to >= 0) while (from.to >= 0 && !from.ended && D.out(from) && from.prog > 0) D.step(from, undefined);
          const keep = picture(s, plan, P, r);
          if (!from.ended && D.out(from) && keep.v < 6) {
            const q = pick(from, P, r, Math.max(6, P.tries >> 1));
            if (q.plan && q.v > keep.v + 1) plan = q.plan;
          }
        }
      }
    }
    if (wired) { const z = Math.min(2, Math.floor(D.pct(s) / 0.25)); log.out[z]++; }
    const was = s.cuts.length + s.hits.length, hz = Math.min(2, Math.floor(D.pct(s) / 0.25)), hl = s.hits.length;
    let input = steer(s, plan);
    D.step(s, input);
    if (each) each(s, input);
    if (s.hits.length > hl) log.hit[hz]++;
    if (s.cuts.length + s.hits.length !== was) { plan = []; next = s.tick + P.think; }
    if (!D.out(s) && s.dir < 0 && s.to < 0 && plan.length && s.tick > next + 200) { plan = []; next = s.tick + 1; }
  }
  s.log = log;
  return s;
}
function slip(s, plan, P, r) {
  for (let i = 1; i < plan.length; i++) if (r() < P.slip) {
    const d = plan[i - 1].dir, m = step1(plan[i].cell, d);
    if (m >= 0) { plan[i].cell = m; if (plan[i + 1]) { const k = step1(plan[i + 1].cell, d); if (k >= 0) plan[i + 1].cell = k; } }
  }
}

/* ---------- the table ---------- */
if (!isMainThread) {
  const { jobs } = workerData;
  parentPort.postMessage(jobs.map(([seed, level, who]) => {
    const s = play(seed, level, PLAYERS[who]);
    const sc = D.score(s);
    return { level, who, seed, ...sc, how: s.ended, t: s.endTick / 60, pct: D.pct(s), n: s.cuts.length, best: s.best, cages: s.cages, bolts: s.cuts.filter((c) => c.bolt).map((c) => c.p), saves: s.saves, fire: s.hits.filter((h) => h.why === "fire").length, patrol: s.hits.filter((h) => h.why === "patrol").length, all: s.sparks.every((p) => p.out), log: s.log };
  }));
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rounds = Number(process.argv[2] || 24), levels = (process.argv[3] || "easy,normal,hard,expert").split(","), who = (process.argv[4] || Object.keys(PLAYERS).join()).split(",");
  const jobs = [];
  for (const l of levels) for (const w of who) for (let i = 0; i < rounds; i++) jobs.push([1000 + i, l, w]);
  const K = 4, parts = Array.from({ length: K }, (_, k) => jobs.filter((_, i) => i % K === k));
  const t0 = Date.now();
  const rows = (await Promise.all(parts.map((p) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { jobs: p } }); w.on("message", ok); w.on("error", no); })))).flat();
  const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0), f = (x, n = 0) => x.toFixed(n).padStart(6);
  const mid = (a, q) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];
  console.log("level   player     score  (10%  median  90%) finish  time  land%  cuts  best%  cages bolt% saves fire patrol allout | cutpts beac cage time");
  for (const l of levels) for (const w of who) {
    const g = rows.filter((x) => x.level === l && x.who === w), T = g.map((x) => x.total);
    console.log(l.padEnd(8) + w.padEnd(9) + f(avg(T)) + f(mid(T, 0.1)) + f(mid(T, 0.5)) + f(mid(T, 0.9)) + f((100 * g.filter((x) => x.how === "won").length) / g.length) + "%" + f(avg(g.map((x) => x.t))) + f(100 * avg(g.map((x) => x.pct))) + f(avg(g.map((x) => x.n)), 1) + f(100 * avg(g.map((x) => x.best))) + f(avg(g.map((x) => x.cages)), 1) + f(100 * avg(g.flatMap((x) => x.bolts))) + f(avg(g.map((x) => x.saves)), 1) + f(avg(g.map((x) => x.fire)), 1) + f(avg(g.map((x) => x.patrol)), 1) + f((100 * g.filter((x) => x.all).length) / g.length) + "% |" + f(avg(g.map((x) => x.cuts))) + f(avg(g.map((x) => x.beacons))) + f(avg(g.map((x) => x.cages)), 1) + f(avg(g.map((x) => x.time))) + " | lives lost per 10 s out, by thirds of the job: " + [0, 1, 2].map((z) => { const o = g.reduce((a, x) => a + x.log.out[z], 0); return o ? ((600 * g.reduce((a, x) => a + x.log.hit[z], 0)) / o).toFixed(1) : "-"; }).join(" "));
  }
  console.log(`${jobs.length} rounds in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
