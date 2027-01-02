/* Made-up players for the Outpost prototype. They only see what a player sees: the shop, the valley, the twist and the next
   wave's enemies, counts and road. Each acts at a human pace (seconds for a look, then seconds for each tap-and-choose).
     node players.mjs [deals=24] [level|all] [players joined by +, or all] [first seed=1001]
   Runs in parallel, one worker a processor. */
import "./sim.js";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { cpus } from "node:os";
import { fileURLToPath } from "node:url";
const O = globalThis.OP, { TOWERS, FOES, TPS, WAVES } = O;

if (process.env.TUNE) for (const [l, q] of Object.entries(JSON.parse(process.env.TUNE))) Object.assign(O.LEVELS[l], q); // trying numbers out
const near = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
/** How much road a spot watches, on the roads the wave will use (what an eye sees from the range ring). */
function watch(D, spot, range, roads) {
  let n = 0; for (const r of roads) for (let i = 0; i < D.valley.roads[r].length; i += 4) { const [x, y] = D.valley.roads[r][i]; if (Math.hypot(x - spot.x, y - spot.y) < range) n += 8; }
  return n / roads.length;
}

/* ---------- a fight, with the bridge worked by rule ---------- */
// share: raise once this much of the wave still to cross has come up to the gate. lag: reaction in ticks.
function bridgeHand(rule) {
  let want = null, due = 0, used = false;
  return (G) => {
    if (!rule || G.phase !== "fight") { want = null; used = false; return null; }
    const v = G.D.valley, wave = G.D.waves[G.wave];
    let close = 0, back = wave.foes.length - G.due - 0;
    for (const f of G.foes) if (!f.air) { const g = v.gates[f.road]; if (f.s <= g.a) { back++; if (f.s > g.a - 22) close++; } }
    let call = null;
    if (!G.up && !used && close > 0 && close >= rule.share * back) call = true;
    if (G.up && rule.drop && close >= back && G.winch < G.D.L.hold * TPS * 0.35) call = false;
    if (call !== null && want !== call) { want = call; due = G.tick + rule.lag; }
    if (want !== null && G.tick >= due) { const a = { do: "bridge", up: want }; if (want) used = true; want = null; return a; }
    return null;
  };
}
function fightOut(G, rule) { const hand = bridgeHand(rule); let n = 0; while (G.phase === "fight" && n++ < 1500) { const a = hand(G); if (a) O.act(G, a); O.step(G); } return G; }

/* ---------- beginner: buys what it can, where there is room, and watches ---------- */
function beginner(D, r, opt) {
  return {
    look: 3, each: 3.2,
    plan(G) {
      const free = G.towers.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0), mine = G.towers.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
      if (r() < 0.12) return null; // saves for no reason, or misses the moment
      if (mine.length > 1 && r() < 0.4) { const i = mine[Math.floor(r() * mine.length)], t = G.towers[i], path = t.path < 0 ? (r() < 0.5 ? 0 : 1) : t.path; if (t.tier < 2 && G.coins >= O.upPrice(G, t, path)) return { do: "up", spot: i, path }; }
      const can = D.shop.filter((k) => G.coins >= O.price(G, k)); if (!can.length || !free.length) return null;
      // Any tower, at the better of two spots that caught the eye.
      const k = can[Math.floor(r() * can.length)], two = [0, 1].map(() => free[Math.floor(r() * free.length)]);
      two.sort((a, b) => watch(D, D.valley.spots[b], TOWERS[k].range, [0, 1]) - watch(D, D.valley.spots[a], TOWERS[k].range, [0, 1]));
      return { do: "build", spot: two[0], k };
    },
    go: () => r() < 0.12, rule: () => (r() < 0.45 ? { share: r(), lag: 18 } : null),
  };
}

/* ---------- good: reads the next wave, knows the answers, picks sensible ground ---------- */
const ANSWER = { // how well each tower answers each enemy, as a player would say it
  bolt: { foot: 2, bike: 3, tank: 0.5, heli: 3, shield: 1, medic: 2 }, lance: { foot: 0.7, bike: 0.7, tank: 3.4, heli: 2, shield: 3, medic: 3 },
  mortar: { foot: 3.4, bike: 2, tank: 2, heli: 0, shield: 2, medic: 2 }, arc: { foot: 3, bike: 2.6, tank: 1.2, heli: 2.4, shield: 1.4, medic: 2 },
  flame: { foot: 3, bike: 1.8, tank: 3, heli: 0, shield: 3, medic: 1.6 }, frost: { foot: 1, bike: 1.8, tank: 1, heli: 1, shield: 1, medic: 1 },
  tar: { foot: 0.8, bike: 1.5, tank: 0.8, heli: 0, shield: 0.8, medic: 0.8 }, radar: { foot: 0.8, bike: 0.8, tank: 0.8, heli: 0.8, shield: 0.8, medic: 0.8 },
};
const HELPS = { bolt: [0, 1], tank: 0 };
function good(D, r, opt) {
  return {
    look: 2, each: 1.9,
    plan(G, done) {
      const w = D.waves[G.wave], need = Object.entries(w.mix).map(([k, n]) => [k, n * FOES[k].weight]), all = need.reduce((a, b) => a + b[1], 0);
      const fit = (k) => need.reduce((a, [f, n]) => a + ANSWER[k][f] * n, 0) / all;
      const have = G.towers.filter(Boolean), guns = have.filter((t) => !["frost", "tar", "radar"].includes(t.k)).length;
      if (G.wave === WAVES - 1 && guns >= 4 && G.coins < D.L.keep + 70) return null;
      const opts = [];
      D.valley.spots.forEach((p, i) => {
        const t = G.towers[i];
        if (!t) for (const k of D.shop) {
          const c = O.price(G, k); if (c > G.coins) continue;
          const range = TOWERS[k].range * (p.high ? O.highUp(D) : 1);
          let v = fit(k) * (watch(D, p, range, w.roads) * 0.5 + watch(D, p, range, [0, 1]) * 0.5) / (k === "flame" ? 105 : 150);
          if (k === "radar") v = 0.5 * D.valley.spots.filter((q, j) => G.towers[j] && j !== i && near(p, q) < 88).length;
          if (k === "frost" && have.some((q) => q.k === "arc")) v *= 1.5;
          if (k === "tar" && have.some((q) => q.k === "flame")) v *= 1.6;
          if (k === "arc" && have.some((q) => q.k === "frost")) v *= 1.3;
          if (["frost", "tar", "radar"].includes(k) && (guns < 2 || have.length - guns >= 2)) v *= 0.3;
          opts.push([v / Math.sqrt(c), { do: "build", spot: i, k }]);
        } else if (t.tier < 2) for (const path of t.path < 0 ? [0, 1] : [t.path]) {
          const c = O.upPrice(G, t, path); if (c > G.coins) continue;
          const armour = (w.mix.tank || 0) > 1, sky = (w.mix.heli || 0) > 1;
          let v = fit(t.k) * watch(D, p, O.stats(D, p, t).range, w.roads) / 150 * 0.6;
          if (t.k === "bolt" && path === 0) v = armour ? v * 4 : v * 0.6;
          if (t.k === "mortar" && path === 1) v = sky ? v * 2 + 1 : v * 0.7;
          if (have.length < 3) v *= 0.5;
          opts.push([v / Math.sqrt(c), { do: "up", spot: i, path }]);
        }
      });
      if (!opts.length) return null;
      for (const o of opts) o[0] *= 0.8 + 0.4 * r(); // an eye, not a ruler
      opts.sort((a, b) => b[0] - a[0]);
      return opts[0][1];
    },
    go: (G) => G.wave > 0 && G.out.length && G.out[G.out.length - 1].clean && r() < 0.5,
    rule: () => ({ share: 0.3 + 0.4 * r(), lag: 9 }),
  };
}

/* ---------- master: weighs each purchase against the next wave, and against what might come after ---------- */
function imagined(D, w, r, blind) {
  // A wave as the next-wave card shows it: right kinds, counts and road, in an order of its own. Blind: any wave of that size.
  let mix = D.waves[w] && D.waves[w].mix, roads = D.waves[w] && D.waves[w].roads;
  if (blind) { const ks = D.L.kinds, a = ks[Math.floor(r() * ks.length)], b = ks[Math.floor(r() * ks.length)], pts = D.L.budget[Math.min(WAVES - 1, w)]; mix = {}; mix[a] = Math.max(1, Math.round(pts * 0.65 / FOES[a].weight)); mix[b] = (mix[b] || 0) + Math.max(1, Math.round(pts * 0.35 / FOES[b].weight)); roads = D.L.roads === 2 ? [0, 1] : [r() < 0.5 ? 0 : 1]; }
  const list = []; for (const k in mix) for (let i = 0; i < mix[k]; i++) list.push(k);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const gap = Math.min(0.62, D.L.window / Math.max(1, list.length - 1));
  return { mix, roads, foes: list.map((k, i) => ({ k, at: i * gap, road: roads[i % roads.length], lane: [0, -7, 7][i % 3] })) };
}
function master(D, r, opt) {
  let rule = { share: 0.5, lag: 6, drop: false }, sure = 9;
  const trial = (G, w, wave, ru, tough) => {
    const C = O.copy(G), waves = D.waves.slice(); waves[w] = wave; C.D = { ...D, waves, L: tough ? { ...D.L, hp: D.L.hp * tough } : D.L };
    C.wave = w; C.phase = "plan"; C.left = 1; C.deep = 0; C.hp = 400; O.step(C); fightOut(C, ru);
    return (400 - C.hp) * 3 + C.deep * 0.35;
  };
  return {
    look: opt.look ?? 1.5, each: opt.each ?? 1.3,
    open(G) { this.next = imagined(D, G.wave, r, opt.blind); this.later = []; for (let i = 1; i <= 3 && G.wave + i < WAVES; i++) this.later.push([G.wave + i, imagined(D, G.wave + i, r, true)]); this.cache = null; },
    value(G) { let v = trial(G, G.wave, this.next, rule, 1.08) * 2; for (const [w, q] of this.later) v += trial(G, w, q, rule) * 0.55; return v; },
    plan(G) {
      let best = null, now = this.cache ?? this.value(G), top = 0;
      const safe = trial(G, G.wave, this.next, rule, 1.12);
      const last = G.wave === WAVES - 1;
      const tries = [];
      D.valley.spots.forEach((p, i) => {
        const t = G.towers[i];
        if (!t) { for (const k of D.shop) if (O.price(G, k) <= G.coins) tries.push({ do: "build", spot: i, k }); }
        else if (t.tier < 2 && !opt.noUp) for (const path of t.path < 0 ? [0, 1] : [t.path]) if (O.upPrice(G, t, path) <= G.coins) tries.push({ do: "up", spot: i, path });
      });
      for (const a of tries) {
        const C = O.copy(G); O.act(C, a); const cost = G.coins - C.coins, v = this.value(C);
        // What a purchase saves, for what it costs; with the last wave in sight, coins are points.
        const short = last ? Math.max(0, D.L.keep - C.coins) - Math.max(0, D.L.keep - G.coins) : 0;
        const gain = now - v - (last ? short * 20 / D.L.keep * 1.2 : 0), per = gain / Math.pow(cost, 0.8);
        if (gain > (last ? 0.2 : 0.6) && per > top) { top = per; best = a; this.cache = v; }
      }
      return best;
    },
    go() { return opt.noGo ? false : true; },
    early(G) { return trial(G, G.wave, this.next, rule, 1.2); },
    rule(G) { if (opt.noBridge) return null; let b = null, bv = 1e9; for (const share of [0.15, 0.4, 0.7, 0.95]) { const ru = { share, lag: 6 }, v = trial(G, G.wave, this.next, ru); if (v < bv) { bv = v; b = ru; } } return b; },
    noBridge: opt.noBridge,
  };
}

/* ---------- a learned set of moves: the same list every round, in order, as coins allow ---------- */
function learned(D, r, opt) {
  const order = opt.order; let at = 0;
  // The spots by the same rule each time: most road watched, both roads together.
  const spots = D.valley.spots.map((p, i) => [watch(D, p, 84 * (p.high ? 1.25 : 1), [0, 1]), i]).sort((a, b) => b[0] - a[0]).map((q) => q[1]);
  return {
    look: 0.5, each: 0.8,
    plan(G) {
      while (at < order.length) {
        const o = order[at];
        if (o.up === undefined) {
          const k = D.shop.includes(o.k) ? o.k : o.or.find((q) => D.shop.includes(q)), spot = spots.find((i) => !G.towers[i]);
          if (!k || spot === undefined) { at++; continue; }
          if (O.price(G, k) > G.coins) return null; at++; return { do: "build", spot, k };
        }
        const mine = spots.filter((i) => G.towers[i]), i = mine[o.n % Math.max(1, mine.length)], t = G.towers[i];
        if (!t || t.tier > 1) { at++; continue; }
        const path = t.path < 0 ? o.up : t.path; if (O.upPrice(G, t, path) > G.coins) return null; at++; return { do: "up", spot: i, path };
      }
      return null;
    },
    go: () => true, rule: () => ({ share: 0.5, lag: 6 }),
  };
}
function randomList(r) { const k = O.SET, out = []; for (let i = 0; i < 16; i++) { if (i < 2 || r() < 0.5) { const s = k.slice().sort(() => r() - 0.5); out.push({ k: s[0], or: s.slice(1) }); } else out.push({ up: r() < 0.5 ? 0 : 1, n: Math.floor(r() * 4) }); } return out; }

export const PLAYERS = {
  beginner, good, master,
  "master, never the bridge": (D, r) => master(D, r, { noBridge: true }),
  "master, never upgrades": (D, r) => master(D, r, { noUp: true }),
  "master, ignores the next wave": (D, r) => master(D, r, { blind: true }),
  "good, always presses Go": (D, r) => ({ ...good(D, r, {}), go: () => true }),
  "good, thinks for half as long": (D, r) => ({ ...good(D, r, {}), look: 1, each: 1, go: () => true }),
  learned,
};

export function playRound(seed, level, who, opt = {}) {
  const D = O.deal(seed, level), G = O.start(D), r = O.rng(seed * 31 + who.length * 977 + (opt.salt || 0));
  G.tally = {}; G.leaks = {};
  const P = PLAYERS[who](D, r, opt); let hand = null, next = 0, wave = -1, done = false, bought = 0, ups = 0;
  while (G.phase !== "over" && G.tick < 9000) {
    if (G.phase === "plan") {
      if (wave !== G.wave) { wave = G.wave; next = G.tick + P.look * TPS * (G.wave === 0 ? 1.5 : 1); done = false; if (P.open) P.open(G); }
      if (!done && G.tick >= next) {
        const a = P.plan(G);
        if (a && O.act(G, a)) { next = G.tick + P.each * TPS; if (a.do === "build") bought++; else ups++; }
        else { done = true; next = G.tick + 0.5 * TPS; const safe = P.early ? P.early(G) < 14 + G.wave * 3 : true; P.press = safe && P.go(G); }
      } else if (done && P.press && G.tick >= next) { O.act(G, { do: "go" }); continue; }
      hand = null;
    } else { if (!hand) hand = bridgeHand(P.rule(G)); const a = hand(G); if (a) O.act(G, a); }
    O.step(G);
  }
  const s = O.score(G);
  return { seed, level, who, ...s, secs: G.tick / TPS, hp: G.hp, fell: !!G.fell, waves: G.out.length, left: G.coins, bought, ups, clean: G.out.filter((q) => q.clean).length, fights: G.out.map((q) => q.secs), log: G.log, twist: D.twist.id, leaks: G.leaks, kinds: G.towers.filter(Boolean).map((t) => t.k + (t.path < 0 ? "" : "AB"[t.path] + t.tier)) };
}

/* ---------- running many ---------- */
export function runAll(jobs) {
  const n = Math.min(cpus().length, 8), parts = Array.from({ length: n }, () => []); jobs.forEach((j, i) => parts[i % n].push([i, j]));
  return Promise.all(parts.map((p) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: p }); w.on("message", ok); w.on("error", no); }))).then((all) => { const out = []; for (const p of all) for (const [i, q] of p) out[i] = q; return out; });
}
const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const at = (l, q) => { const s = l.slice().sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
export function line(rows) { const t = rows.map((q) => q.total), f = (k) => mean(rows.map((q) => q[k])).toFixed(0); return { mean: Math.round(mean(t)), low: at(t, 0.1), mid: at(t, 0.5), high: at(t, 0.9), base: +f("base"), stopped: +f("stopped"), coins: +f("coins"), early: +f("early"), fell: Math.round(100 * mean(rows.map((q) => +q.fell))), secs: +f("secs"), cut: Math.round(100 * mean(rows.map((q) => +(q.secs >= O.CLOCK)))), builds: +mean(rows.map((q) => q.bought)).toFixed(1), ups: +mean(rows.map((q) => q.ups)).toFixed(1) }; }

if (!isMainThread) parentPort.postMessage(workerData.map(([i, j]) => [i, playRound(...j)]));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [n = 24, lv = "all", wh = "beginner+good+master", from = 1001] = process.argv.slice(2);
  const levels = lv === "all" ? Object.keys(O.LEVELS) : lv.split(","), who = wh === "all" ? Object.keys(PLAYERS).filter((k) => k !== "learned") : wh.split("+").map((w) => (PLAYERS[w] ? w : Object.keys(PLAYERS).find((k) => k.endsWith(w))));
  const jobs = []; for (const l of levels) for (const w of who) for (let i = 0; i < +n; i++) jobs.push([+from + i, l, w]);
  const t = Date.now(), rows = await runAll(jobs);
  for (const l of levels) { console.log("\n" + l); console.table(Object.fromEntries(who.map((w) => [w, line(rows.filter((q) => q.level === l && q.who === w))]))); }
  console.log(((Date.now() - t) / 1000).toFixed(0) + " s");
}
