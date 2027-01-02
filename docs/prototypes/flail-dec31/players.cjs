/**
 * Made-up players for the Flail prototype. They play the page's own rules (sim.cjs) with a person's limits: a late or early
 * thumb, a pause before it goes back down, and only so many places looked at. They are not people.
 *
 *   node players.cjs [runs=60] [level|all] [call=touch] [home=bend]     node players.cjs compare [runs]
 */
const S = require("./sim.cjs");

const PLAYERS = {
  /** Never lifts the thumb: a clean, steady circle walked onto the nearest ship. */
  circler: { circler: true },
  /** Throws at whatever is there, late or early, and stays put while it comes home. */
  learner: { off: 7, wait: [16, 28], want: 0.4, speed: 8, looks: 0, spots: 0 },
  /** Winds up, waits for a fair line, and moves a little for the way home. */
  good: { off: 3.5, wait: [11, 18], want: 0.75, speed: 11.5, looks: 5, spots: 0 },
  /** Flies to where the cut is, waits for the best line, and picks the spot for the way home. */
  sharp: { off: 1.5, wait: [8, 12], want: 0.95, speed: 13, looks: 14, spots: 12 },
};

function player(name, seed) {
  const p = PLAYERS[name], rand = S.rng(seed * 7919 + name.length);
  const gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.7;
  const between = (a, b) => a + rand() * (b - a);
  let cx = 195, cy = 520, a = 0, way = 1, state = "wind", t = 0, let_ = -1, until = 0, goal = null, bestHere = 1;
  const mode = { v: "wind" };
  const nearest = (s) => { let b = null, bd = 1e9; for (const e of s.foes) { if (e.kind === S.MINE) continue; const d = Math.hypot(e.x - s.sx, e.y - s.sy) - S.R[e.kind]; if (d < bd) { bd = d; b = e; } } return [b, bd]; };
  const away = (s, gap) => { for (const e of s.foes) { const d = Math.hypot(e.x - cx, e.y - cy), g = gap + S.R[e.kind]; if (d < g && d > 0) { cx -= ((e.x - cx) / d) * Math.min(5, g - d); cy -= ((e.y - cy) / d) * Math.min(5, g - d); } } };
  const walk = (x, y, v) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > 1) { cx += (dx / d) * Math.min(v, d); cy += (dy / d) * Math.min(v, d); } };
  const box = () => { cx = S.clamp(cx, 62, S.W - 62); cy = S.clamp(cy, 80, S.H - 62); };
  const circle = () => { a += 0.135 * way; return { down: true, x: cx + Math.cos(a) * 42, y: cy + Math.sin(a) * 42 }; };
  /** The best a throw from (x, y) could do, any way round. */
  const bestFrom = (s, x, y, v) => { let b = 0; const at = { ...s, bx: x, by: y }; for (let i = 0; i < 24; i++) { const w = S.lookOut(at, Math.cos((i / 24) * 6.2832) * v, Math.sin((i / 24) * 6.2832) * v).worth; if (w > b) b = w; } return b; };
  const clear = (s, x, y) => { let d = 1e9; for (const e of s.foes) d = Math.min(d, Math.hypot(e.x - x, e.y - y) - S.R[e.kind]); return d; };

  return (s) => {
    t++;
    if (p.circler) {
      const [e, d] = nearest(s);
      const gap = e ? Math.hypot(e.x - cx, e.y - cy) - S.R[e.kind] : 0;
      if (e && gap > 100 && S.speedOf(s) > 9) walk(e.x, e.y, 3);
      away(s, S.speedOf(s) < 7 ? 130 : 84);
      box();
      return circle();
    }
    if (s.mode === "chain") {
      if (state !== "wind") { state = "wind"; t = 0; let_ = -1; cx = s.sx; cy = s.sy; a = Math.atan2(s.by - s.sy, s.bx - s.sx); way = s.spin; goal = null; }
      if (p.spots && t % 20 === 1) {
        let bs = -1;
        for (let i = 0; i <= p.spots; i++) {
          const x = i ? between(62, S.W - 62) : cx, y = i ? between(80, S.H - 62) : cy;
          if (clear(s, x, y) < 70) continue;
          const v = bestFrom(s, x, y, 15) - Math.hypot(x - cx, y - cy) / 160;
          if (v > bs) { bs = v; goal = { x, y }; }
        }
      }
      if (goal) walk(goal.x, goal.y, 4.5);
      away(s, S.speedOf(s) < 7 ? 110 : 84);
      box();
      if (let_ > 0 && --let_ === 0) { state = "gone"; t = 0; until = Math.round(between(...p.wait)); return { down: false, x: 0, y: 0 }; }
      const v = S.speedOf(s);
      if (let_ < 0 && s.foes.length && v >= p.speed * Math.max(0.6, 1 - Math.max(0, t - 70) / 200)) {
        if (t % 10 === 0 || bestHere < 1) bestHere = Math.max(1, bestFrom(s, s.bx, s.by, v));
        const ease = Math.max(0.3, 1 - Math.max(0, t - 60) / 160);
        if (S.aim(s).worth >= bestHere * p.want * ease) let_ = Math.max(1, Math.round(1 + gauss() * p.off + p.off * 0.4));
      }
      return circle();
    }
    // The ball is away.
    /** Does the straight way there run into anybody? */
    const blocked = (x, y) => { const dx = x - s.sx, dy = y - s.sy, l2 = Math.max(1, dx * dx + dy * dy); return s.foes.some((e) => { const k = S.clamp(((e.x - s.sx) * dx + (e.y - s.sy) * dy) / l2, 0, 1); return Math.hypot(s.sx + dx * k - e.x, s.sy + dy * k - e.y) < S.R[e.kind] + 18; }); };
    const pickSpot = () => {
      let b = { x: s.sx, y: s.sy }, bv = S.lookHome(s, s.sx, s.sy).worth + (clear(s, s.sx, s.sy) < 45 ? -3 : 0);
      for (let i = 0; i < p.looks * 2; i++) {
        const x = between(30, S.W - 30), y = between(50, S.H - 30), w = S.lookHome(s, x, y).worth - Math.hypot(x - s.sx, y - s.sy) / 260 + (clear(s, x, y) < 40 ? -3 : 0) - (blocked(x, y) ? 3 : 0);
        if (w > bv + 0.2) { bv = w; b = { x, y }; }
      }
      return b;
    };
    const fly = () => { cx = goal.x; cy = goal.y; const d = clear(s, cx, cy); if (d < 40) { away(s, 45); goal = { x: cx, y: cy }; } return { down: true, x: goal.x, y: goal.y }; };
    if (state === "gone") {
      if (t < until) return { down: false, x: 0, y: 0 };
      if (s.call === "touch") {
        const ahead = Math.hypot(s.bvx, s.bvy) > 6 && S.lookOut(s, s.bvx / 1.2, s.bvy / 1.2).worth > 0;
        if (ahead && t < 60 && clear(s, s.sx, s.sy) > 40) return { down: false, x: 0, y: 0 };
      }
      state = "fly"; t = 0; goal = pickSpot();
      return fly();
    }
    if (state === "fly") {
      if (t % 12 === 0 && s.age < 30) goal = pickSpot();
      if (s.call === "lift" && s.mode === "out") {
        if (Math.hypot(s.sx - goal.x, s.sy - goal.y) < 14 && t > 8) { state = "back"; t = 0; return { down: false, x: 0, y: 0 }; }
      }
      return fly();
    }
    // Lift way: the thumb is off while it comes home, then goes back down.
    if (t < until) return { down: false, x: 0, y: 0 };
    goal = { x: s.sx, y: s.sy };
    return fly();
  };
}

function run(name, seed, level, way) {
  const s = S.start(seed, level, way), play = player(name, seed);
  let shown = 0, got = 0;
  while (!s.ended) {
    const was = s.mode, before = s.cut;
    S.step(s, play(s));
    if (was === "out" && s.mode === "home") { s.__call = before; s.__want = S.lookHome(s, s.sx, s.sy).worth; }
    if (was === "home" && s.mode === "chain") { shown += s.__want; got += s.cut - s.__call; }
  }
  return { ...S.score(s), ended: s.ended, tick: s.tick, cutsN: s.cuts, best: s.best, throws: s.throws, killed: s.killed, all: s.plan.total, left: s.shields, chain: s.onChain, shown, got, away: s.away };
}
const median = (v) => { const a = [...v].sort((x, y) => x - y); return a[a.length >> 1]; };
const mean = (v) => v.reduce((x, y) => x + y, 0) / v.length;
function table(level, way, n) {
  const out = {};
  for (const name of Object.keys(PLAYERS)) {
    const r = Array.from({ length: n }, (_, i) => run(name, 1000 + i, level, way));
    const totals = r.map((q) => q.total).sort((x, y) => x - y);
    out[name] = {
      score: median(totals), low: totals[Math.floor(n * 0.1)], high: totals[Math.floor(n * 0.9)], wrecked: `${Math.round((100 * mean(r.map((q) => q.killed / q.all))))}%`, "part W": Math.round(mean(r.map((q) => q.wrecked))), "part speed": Math.round(mean(r.map((q) => q.speed))), "part cuts": Math.round(mean(r.map((q) => q.cuts))), "part shields": Math.round(mean(r.map((q) => q.shields))),
      cleared: `${Math.round((100 * r.filter((q) => q.ended === 1).length) / n)}%`, lost: `${Math.round((100 * r.filter((q) => q.ended === 2).length) / n)}%`, secs: Math.round(mean(r.map((q) => q.tick)) / 60), throws: +mean(r.map((q) => q.throws)).toFixed(1), "a throw": +(mean(r.map((q) => (q.killed - q.chain) / Math.max(1, q.throws)))).toFixed(2), "coming home": +mean(r.map((q) => q.got / Math.max(1, q.throws))).toFixed(2), best: median(r.map((q) => q.best)),
    };
  }
  return out;
}
module.exports = { PLAYERS, player, run, table };
if (require.main === module) {
  const [a, b, c, d] = process.argv.slice(2);
  if (a === "json") process.stdout.write(JSON.stringify(table(b, { call: c || "touch", home: d || "bend" }, +process.argv[6] || 40)));
  else if (a === "save") {
    // The scores the page shows and the README quotes, a process a level.
    const n = +b || 40, { execFile } = require("node:child_process");
    Promise.all(Object.keys(S.LEVELS).map((l) => new Promise((done, no) => execFile(process.execPath, [__filename, "json", l, "touch", "bend", String(n)], (e, out) => (e ? no(e) : done([l, JSON.parse(out)])))))).then((rows) => {
      require("node:fs").writeFileSync(require("node:path").join(__dirname, "players.json"), JSON.stringify({ rounds: n, note: "Made-up players, not people. Written by players.cjs save.", levels: Object.fromEntries(rows) }, null, 1) + "\n");
      for (const [l, r] of rows) { console.log(l); console.table(r); }
    });
  } else if (a === "compare") {
    for (const call of S.WAYS.call) for (const home of S.WAYS.home) { console.log(`\n${call} / ${home}`); console.table(table("normal", { call, home }, +b || 40)); }
  } else {
    const n = +a || 60;
    for (const level of !b || b === "all" ? Object.keys(S.LEVELS) : [b]) { console.log(`\n${level}`); console.table(table(level, { call: c || "touch", home: d || "bend" }, n)); }
  }
}
