/**
 * Made-up players for the Circuit Duel prototype. They tap the same tiles a thumb would, with a thumb's limits: how fast
 * they can tap, how long they take to see something new, how far ahead they read, how often they tap one time too many, and
 * how daring they are with loops and Overdrive. They are not people, so read the gaps between them, not the exact figures.
 *
 *   bun bots.mjs [deals=200] [level|all]          the three strengths
 *   bun bots.mjs 60 all look                      is it fair, is there always something to go for, and how splits end
 *   bun bots.mjs 200 all styles                   what each move is worth: the same player with a move taken away
 */
import * as G from "./sim.js";
const { at, on, exit, turn, DX, DY, OPP, ONE, CROSS, DEAD, GOLD, N, E, S, W } = G;

export const PLAYERS = {
  beginner: { gap: 26, see: 34, depth: 3, slip: 0.12, arm: 3, loopFrom: 5, slack: 1.5, odSpare: 99, miss: 0.35 },
  good: { gap: 15, see: 20, depth: 6, slip: 0.05, arm: 5, loopFrom: 4, slack: 1.35, odSpare: 3.2, miss: 0.12 },
  master: { gap: 9, see: 11, depth: 9, slip: 0.015, arm: 8, loopFrom: 3, slack: 1.12, odSpare: 1.7, miss: 0.02 },
};

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** The ways through a tile entered by `from`: each way out, the wire it needs and the taps to get there. */
function ways(s, x, y, from, locked) {
  const i = at(x, y), m = s.grid[i];
  if (s.kind[i] === DEAD) return [];
  if (locked || G.lit(s, i) || m === CROSS) return m & from ? [{ to: exit(m, from), m, taps: 0 }] : [];
  const out = [];
  let t = m;
  for (let k = 0; k < 4; k++) {
    if (t & from && !out.some((o) => o.m === t)) out.push({ to: exit(t, from), m: t, taps: k });
    t = turn(t);
  }
  return out;
}
const goldNear = (s, x, y) => { let b = 9; for (let i = 0; i < G.CELLS; i++) if (s.kind[i] === GOLD) b = Math.min(b, Math.abs((i % 6) - x) + Math.abs(Math.floor(i / 6) - y)); return b; };

export function player(kind, seed, over = {}) {
  const me = { ...PLAYERS[kind], ...over };
  const rand = rng(seed ^ 0x51ab);
  let next = 0, thinkAt = 0, plan = null, sig = "", need = [];
  const speed = (s) => G.speedUnits(s, 0) / ONE;

  /** Can these taps all be made in time? Each is [cell, wire, deadline in ticks from now]. */
  const fits = (s, list, slack) => {
    let t = Math.max(0, next - s.tick);
    for (const [i, m, due] of list) { let k = 0, g = s.grid[i]; while (g !== m && k < 4) { g = turn(g); k++; } t += k * me.gap; if (k && t * slack > due) return false; }
    return true;
  };

  /** When the halves reach their (k+1)th tile, in ticks after the split: they speed up as they go. */
  const armTime = (v, k, done) => { let t = 0; for (let j = 0; j <= k; j++) t += 1 / (v * (1 + (G.SURGE / 100) * (done + j))) * (j ? 1 : 0.5); return t; };
  function arms(s, start, first, used, n) {
    const out = [];
    const go = (x, y, from, cells) => {
      if (!on(x, y)) return;
      const i = at(x, y);
      out.push({ cells: cells.slice(), next: i });
      if (cells.length >= n || used.has(i) || cells.some((c) => c.i === i) || out.length > 260) return;
      for (const w of ways(s, x, y, from)) { cells.push({ i, m: w.m, taps: w.taps }); go(x + DX[w.to], y + DY[w.to], OPP[w.to], cells); cells.pop(); }
    };
    go(start.x, start.y, start.from, first);
    return out;
  }
  /** The best loop from a crossing (or for two halves already running): arms that come together, in time, and worth it. */
  function findLoop(s, c, sa, sb, pre, tCross, ta, tb) {
    const used = new Set([c, ...pre.map((q) => q.i), ...ta, ...tb]);
    const A = arms(s, sa, [], used, me.arm), B = arms(s, sb, [], used, me.arm);
    const v = speed(s);
    let best = null;
    const byLen = new Map();
    for (const b of B) { const k = b.cells.length; (byLen.get(k) ?? byLen.set(k, []).get(k)).push(b); }
    let tries = 0;
    for (const a of A) {
      for (const b of byLen.get(a.cells.length) ?? []) {
        if (tries++ > 14000) break;
        const la = [...ta, ...a.cells.map((q) => q.i)], lb = [...tb, ...b.cells.map((q) => q.i)];
        if (a.cells.some((q) => b.cells.some((r) => r.i === q.i))) continue;
        let ring = null;
        if (a.next === b.next && s.kind[a.next] !== DEAD) ring = [c, ...la, a.next, ...lb];
        else if (a.next === c && la.length > 1) ring = [c, ...la];
        else if (b.next === c && lb.length > 1) ring = [c, ...lb];
        else if (lb.includes(a.next)) ring = [c, ...la, ...lb.slice(0, lb.indexOf(a.next) + 1)];
        else if (la.includes(b.next)) ring = [c, ...lb, ...la.slice(0, la.indexOf(b.next) + 1)];
        if (!ring) continue;
        const list = [];
        pre.forEach((q, k) => list.push([q.i, q.m, (k + 1) / v - s.p / ONE / v]));
        const n = a.cells.length;
        for (let k = 0; k < n; k++) { const due = tCross + armTime(v, k, ta.length); list.push([a.cells[k].i, a.cells[k].m, due], [b.cells[k].i, b.cells[k].m, due]); }
        if (!fits(s, list, me.slack)) continue;
        const worth = G.enclose(ring, s).worth;
        const taps = list.reduce((t, [i, m]) => { let g = s.grid[i], k = 0; while (g !== m) { g = turn(g); k++; } return t + k; }, 0);
        const time = tCross + armTime(v, n, ta.length) + s.lv.after;
        const rate = (worth - taps * 6) / time;
        if (!best || rate > best.rate) best = { rate, worth, list, c, taps, n };
      }
    }
    return best;
  }
  /** Where to send one pulse: the best stretch it can wire in time. */
  function findRoute(s, h, cap, avoid, wantCross) {
    const v = speed(s);
    let best = null;
    const crosses = [];
    const cells = [];
    const seen = new Set(avoid);
    let count = 0;
    const go = (x, y, from, val, t) => {
      if (count++ > 5000) return;
      const k = cells.length;
      const i = on(x, y) ? at(x, y) : -1;
      const open = i >= 0 && !seen.has(i) ? ways(s, x, y, from) : [];
      if (k >= cap || !open.length) {
        const ok = k >= cap && open.length ? 1 : 0;
        const total = val + (ok ? 120 : -900 / (k + 1)) + (i >= 0 ? -28 * goldNear(s, x, y) : -200);
        if (!best || total > best.total) best = { total, cells: cells.map((c) => ({ ...c })), ok, val };
        return;
      }
      for (const w of open) {
        const due = (k + 1) / v - (s.pulses.length ? s.p / ONE / v : 0) + (s.pulses.length ? 0 : s.wait - 1 / v);
        const t2 = t + w.taps * me.gap;
        if (w.taps && t2 * me.slack > due) continue;
        const g = s.kind[i] === GOLD ? 300 : 0;
        if (wantCross && w.m === CROSS && k <= 6 && crosses.length < 14) crosses.push({ i, x, y, from, pre: cells.map((c) => ({ ...c })), at: due });
        cells.push({ i, m: w.m, taps: w.taps });
        seen.add(i);
        go(x + DX[w.to], y + DY[w.to], OPP[w.to], val + (s.spent[i] < 0 ? 22 : 0) + g - w.taps * 5, t2);
        seen.delete(i);
        cells.pop();
      }
      if (cells.length === k && !open.some((w) => { const due = (k + 1) / v - (s.pulses.length ? s.p / ONE / v : 0) + (s.pulses.length ? 0 : s.wait - 1 / v); return !w.taps || (t + w.taps * me.gap) * me.slack <= due; })) {
        const total = val - 900 / (k + 1);
        if (!best || total > best.total) best = { total, cells: cells.map((c) => ({ ...c })), ok: 0, val };
      }
    };
    go(h.x, h.y, h.from, 0, Math.max(0, next - s.tick));
    return { best, crosses };
  }
  const sideOf = (x, y, to) => ({ x: x + DX[to], y: y + DY[to], from: OPP[to] });
  const L = (d) => (d === N ? W : d >> 1), R = (d) => (d === W ? N : d << 1);

  function think(s) {
    const hs = G.heads(s);
    need = [];
    if (!hs.length || s.closing) { plan = null; return; }
    if (s.split) {
      const got = me.loops === false ? null : findLoop(s, s.split.c, hs[0], hs[1], [], (ONE - s.p) / ONE / speed(s) - 0.5 / speed(s), s.split.a, s.split.b);
      if (got) { need = got.list; plan = { loop: got, done: false }; return; }
      plan = { loop: null };
      const busy = [...s.split.a, ...s.split.b, s.split.c];
      const ra = findRoute(s, hs[0], Math.min(me.depth, 4), busy).best, rb = findRoute(s, hs[1], Math.min(me.depth, 4), busy).best;
      for (let k = 0; k < 5; k++) for (const r of [ra, rb]) if (r?.cells[k]) need.push([r.cells[k].i, r.cells[k].m, 0]);
      return;
    }
    const { best, crosses } = findRoute(s, hs[0], me.depth, [], me.loops !== false);
    const time = Math.max(60, (me.depth + 1) / speed(s));
    let base = best ? Math.max(0, best.val) / time : 0;
    let pick = null;
    if (me.loops !== false && rand() > me.miss)
      for (const c of crosses) {
        const d = OPP[c.from];
        const got = findLoop(s, c.i, sideOf(c.x, c.y, L(d)), sideOf(c.x, c.y, R(d)), c.pre, c.at - 0.5 / speed(s), [], []);
        if (got && (!pick || got.rate > pick.rate) && got.n >= (me.loopMin ?? 0) && got.n <= (me.loopMax ?? 99)) pick = { ...got, pre: c.pre };
      }
    if (pick && pick.rate > base * (me.bold ?? 0.85)) { pick.way = new Set([...(s.pulses[0] ? [at(s.pulses[0].x, s.pulses[0].y)] : []), ...pick.pre.map((c) => c.i), pick.c]); plan = { loop: pick }; need = pick.list; return; }
    plan = { loop: null };
    if (best) need = best.cells.map((c) => [c.i, c.m, 0]);
  }

  return {
    act(s) {
      if (s.ended) return;
      const now = `${s.pulses.map((q) => at(q.x, q.y)).join()}|${s.pulses.length}|${s.src.k}|${s.launch ? "l" : ""}|${s.split ? 1 : 0}`;
      if (now !== sig) {
        // Something moved: a new look, after the time it takes to see it. A plan already being made is kept.
        const fresh = s.pulses.length !== Number(sig.split("|")[1]) || !need.length;
        if (sig === "" || fresh) thinkAt = s.tick + Math.max(1, me.see) + (s.launch ? 32 : 0); else thinkAt = Math.max(thinkAt, s.tick + 2);
        sig = now;
      }
      if (plan?.loop && !s.split && !s.closing && !planHolds(s, plan.loop)) { plan = null; need = []; thinkAt ||= s.tick + 2; }
      if (thinkAt && s.tick >= thinkAt) {
        thinkAt = 0;
        const held = plan?.loop && !s.split && plan.loop.list.every(([i]) => s.spent[i] < 0 || plan.loop.list.length) && planHolds(s, plan.loop);
        if (!held) think(s);
      }
      // Split as the crossing comes up, if the loop is still on.
      if (plan?.loop && !s.split && s.tick >= next && G.splitCells(s).includes(plan.loop.c) && s.armed !== plan.loop.c) {
        const left = todo(s).length;
        if (left <= 3) { G.tap(s, plan.loop.c % 6, Math.floor(plan.loop.c / 6)); next = s.tick + me.gap; return; }
      }
      const list = todo(s);
      if (list.length && s.tick >= next) {
        const i = list[0][0];
        const did = G.tap(s, i % 6, Math.floor(i / 6));
        if (did === "turn" && rand() < me.slip) G.tap(s, i % 6, Math.floor(i / 6));
        next = s.tick + Math.round(me.gap * (0.75 + rand() * 0.5));
        if (did !== "turn") { need = need.filter((q) => q[0] !== i); }
      }
      // Between pulses, let go: the next stretch isn't built yet.
      if (!s.pulses.length && s.od) G.overdrive(s, 0);
      // Overdrive when enough good wire is built ahead, let go before it runs out.
      if (s.pulses.length && me.od !== false && me.odSpare < 50) {
        let far = 99;
        if (s.split || s.closing) { if (!s.closing) { const l = both(s); far = l ? 99 : Math.min(...G.heads(s).map((h) => ahead(s, h))); } }
        else far = plan?.loop && s.armed === plan.loop.c && !list.length ? 99 : ahead(s, G.heads(s)[0]);
        const spare = me.odSpare * (G.speedMilli(s.lv, s.tick) / 1000) * (s.od ? 0.62 : 1);
        // Never while a loop is still being wired: that is the time it needs.
        const busy = plan?.loop && !s.split && (list.length > 0 || s.armed !== plan.loop.c);
        const want = !busy && far > spare && !(plan?.loop && !s.split && s.armed !== plan.loop.c && G.follow(s, G.heads(s)[0], 3).cells.some((c) => c.i === plan.loop.c)) ? 1 : 0;
        if (want !== s.od) G.overdrive(s, want);
      } else if (s.od) G.overdrive(s, 0);
    },
  };
  function ahead(s, h) { const f = G.follow(s, h, 12); return f.cells.length + (f.end ? 0 : 3); }
  function both(s) {
    const [a, b] = G.heads(s);
    const fa = G.follow(s, a, 12), fb = G.follow(s, b, 12);
    const la = [...s.split.a], lb = [...s.split.b];
    let i = on(a.x, a.y) ? at(a.x, a.y) : -1, j = on(b.x, b.y) ? at(b.x, b.y) : -1;
    for (let k = 0; k < 12; k++) {
      if (i >= 0 && (i === j || lb.includes(i) || i === s.split.c)) return true;
      if (j >= 0 && (la.includes(j) || j === s.split.c)) return true;
      const p = fa.cells[k], q = fb.cells[k];
      if (!p || !q) return false;
      la.push(p.i); lb.push(q.i);
      i = on(p.x + DX[p.to], p.y + DY[p.to]) ? at(p.x + DX[p.to], p.y + DY[p.to]) : -1;
      j = on(q.x + DX[q.to], q.y + DY[q.to]) ? at(q.x + DX[q.to], q.y + DY[q.to]) : -1;
    }
    return false;
  }
  function todo(s) { return need.filter(([i, m]) => s.grid[i] !== m && !G.lit(s, i) && s.kind[i] !== DEAD && s.grid[i] !== CROSS && !s.pulses.some((q) => at(q.x, q.y) === i)); }
  function planHolds(s, loop) {
    // Past the crossing, or off the way to it: that loop is gone.
    if (!loop.way || s.kind[loop.c] === DEAD || s.grid[loop.c] !== CROSS || (s.pulses.length && !loop.way.has(at(s.pulses[0].x, s.pulses[0].y)))) return false;
    if (s.pulses.length && at(s.pulses[0].x, s.pulses[0].y) === loop.c && s.armed !== loop.c && s.p > ONE / 2) return false;
    return loop.list.every(([i, m]) => { if (s.spent[i] >= 0) return true; let g = s.grid[i]; for (let k = 0; k < 4; k++) { if (g === m) return true; g = turn(g); } return false; });
  }
}

export function play(kind, seed, level, over) {
  const s = G.init(seed, level);
  const p = player(kind, seed, over);
  while (!s.ended) { p.act(s); G.step(s); s.events.length = 0; }
  return s;
}
const q = (a, k) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * k))];
const mean = (a) => a.reduce((t, v) => t + v, 0) / a.length;
export function table(rows, deals, level) {
  const out = [];
  for (const [name, kind, over] of rows) {
    const runs = [];
    for (let d = 0; d < deals; d++) runs.push(play(kind, 1000 + d * 7919, level, over));
    const sc = runs.map((s) => G.score(s)), raw = runs.map((s) => s.points / 100);
    out.push({
      level, name, low: q(sc, 0.1), mid: q(sc, 0.5), high: q(sc, 0.9), top: Math.max(...sc), rawTop: Math.round(Math.max(...raw)), full: `${sc.filter((v) => v >= 200).length}`,
      wire: mean(runs.map((s) => s.pay.wire / 100)).toFixed(0), fast: mean(runs.map((s) => s.pay.fast / 100)).toFixed(0), gold: mean(runs.map((s) => s.pay.gold / 100)).toFixed(0), loops: mean(runs.map((s) => s.pay.loops / 100)).toFixed(0), spark: mean(runs.map((s) => s.pay.sparks / 100)).toFixed(0),
      tiles: mean(runs.map((s) => s.tiles)).toFixed(0), golds: mean(runs.map((s) => s.golds)).toFixed(1), live: mean(runs.map((s) => s.liveTiles)).toFixed(0), nLoops: mean(runs.map((s) => s.loops)).toFixed(1), splits: mean(runs.map((s) => s.splits)).toFixed(1), broke: mean(runs.map((s) => s.broken)).toFixed(1), bestT: q(runs.map((s) => s.bestLoopTiles), 0.5),
      burns: mean(runs.map((s) => s.burns)).toFixed(1), secs: mean(runs.map((s) => s.tick / 60)).toFixed(0), done: `${Math.round((100 * runs.filter((s) => s.ended === 1).length) / deals)}%`,
    });
  }
  return out;
}
/** Is it fair, is there always something to decide, and how do splits end? */
function look(deals, level) {
  const out = [];
  for (const [name, kind, over] of [["no human limits", "master", { gap: 1, see: 0, depth: 11, slip: 0, slack: 1, odSpare: 99, miss: 0 }], ...Object.keys(PLAYERS).map((k) => [k, k, {}])]) {
    let tiles = 0, two = 0, gold = 0, cross = 0, either = 0, ready = [0, 0], live = [0, 0], big = [0, 0], small = [0, 0], burns = 0, dist = 0, sumBad = 0;
    for (let d = 0; d < deals; d++) {
      const s = G.init(1000 + d * 7919, level), p = player(kind, 1000 + d * 7919, over);
      let was = "", at0 = null;
      while (!s.ended) {
        p.act(s); G.step(s);
        for (const e of s.events) {
          if (e.t === "split") { const l = G.lookTwins(s); at0 = !!l?.loop; }
          if (e.t === "loop") { (at0 ? ready : live)[0]++; (e.tiles >= 12 ? big : small)[0]++; }
          if (e.t === "burn") { burns++; if (e.split) { (at0 ? ready : live)[1]++; (e.trail.length >= 5 ? big : small)[1]++; } }
        }
        s.events.length = 0;
        const now = s.pulses.length === 1 ? `${s.pulses[0].x},${s.pulses[0].y},${s.p < 9000}` : "";
        if (now && now !== was && s.p < 9000) {
          // From here, in the next six tiles: which terminals and crossings can still be reached, and by how many ways on?
          const g = new Set(), c = new Set(), firsts = new Set(), go = (x, y, from, k, seen, first) => {
            if (!on(x, y) || seen.includes(at(x, y))) return; const i = at(x, y);
            for (const w of ways(s, x, y, from)) { const f = first ?? (w.m !== CROSS && ways(s, x, y, from).length > 1 ? w.to : null); if (s.kind[i] === GOLD) g.add(i); if (w.m === CROSS) c.add(i); if (k >= 5) { firsts.add(f ?? "one"); continue; } go(x + DX[w.to], y + DY[w.to], OPP[w.to], k + 1, [...seen, i], f); }
          };
          const h = G.heads(s)[0]; go(h.x, h.y, h.from, 0, [], null);
          tiles++; two += firsts.size > 1 ? 1 : 0; gold += g.size; cross += c.size; either += g.size + c.size > 1 ? 1 : 0;
        }
        was = now;
      }
      const t = Object.values(s.pay).reduce((a, b) => a + b, 0); if (t !== s.points) sumBad++;
    }
    const pc = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : "-");
    out.push({ level, name, burns: (burns / deals).toFixed(2), "terminals in reach": (gold / tiles).toFixed(1), "crossings in reach": (cross / tiles).toFixed(1), "2+ things to go for": pc(either, tiles), "2+ ways on": pc(two, tiles), "loops wired first": pc(ready[0] + ready[1], ready[0] + ready[1] + live[0] + live[1]), "those lost": pc(ready[1], ready[0] + ready[1]), "finished live": live[0] + live[1], "of those lost": pc(live[1], live[0] + live[1]), sumBad });
  }
  return out;
}
if (import.meta.main) {
  const [deals = "200", level = "all", what = "strength"] = process.argv.slice(2);
  const rows = what === "styles"
    ? [["master, all moves", "master", {}], ["no loops", "master", { loops: false }], ["no Overdrive", "master", { od: false }], ["neither", "master", { loops: false, od: false }], ["small loops only", "master", { loopMax: 3 }], ["big loops only", "master", { loopMin: 5 }], ["good, all moves", "good", {}], ["good, no loops", "good", { loops: false }], ["good, no Overdrive", "good", { od: false }], ["good, small loops only", "good", { loopMax: 3 }], ["good, big loops only", "good", { loopMin: 5 }]]
    : Object.keys(PLAYERS).map((k) => [k, k, {}]);
 if (what === "look") { for (const l of level === "all" ? Object.keys(G.LEVELS) : [level]) console.table(look(Number(deals), l)); process.exit(); }
  for (const l of level === "all" ? Object.keys(G.LEVELS) : [level]) console.table(table(rows, Number(deals), l));
}
