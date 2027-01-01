/**
 * The original Meteor's rules (snakeRev 9 to 17, in short) on any of the worlds, played by a master or a beginner.
 * Both are computer players. The master takes the quickest route, but acts on a new star only after a quarter of a second
 * and never swipes twice inside 0.15 s (the app's own human limits). The beginner's slips are a guess, set out below.
 * One tick is a sixtieth of a second.
 */
import { rng as makeRng } from "@/lib/arcade/retroGlow.renderer";
import type { World } from "./worlds";

export type Skill = "none" | "skim" | "cut";
export interface Opts {
  world: World; seed: number; player: "master" | "beginner"; skill?: Skill; seconds: number;
  /** Ticks a square at the start, the quickest it gets, and stars for each tick quicker. */
  pace: [number, number, number];
  startLen: number; grow: number; rocks: number; rockEvery: number; rockMax: number;
  goldFrom: number; goldEvery: number; goldLife: number; pairs: number; warpTicks: number; start?: [number, number];
}
/** One square entered: when it set out for it and arrived, how it came, and how it will leave. */
export interface Visit { cell: number; hIn: number; hOut: number; t0: number; t1: number; warp?: number; lane: boolean; boost: boolean; turn: boolean; cut: boolean; swipeT?: number }
export interface Star { cell: number; from: number; to: number; gold: boolean; taken: boolean; pts: number; life?: number }
export interface Note { t: number; kind: string; v?: number }
export interface Run {
  o: Opts; visits: Visit[]; stars: Star[]; rocks: { cell: number; land: number }[]; warps: number[]; lens: { t: number; len: number }[];
  notes: Note[]; ghosts: { t0: number; visits: Visit[]; end: number; lead: number }[]; crashes: { t: number; cell: number }[];
  detours: number; routes: number; score: { t: number; v: number }[];
}
const SWIPE_GAP = 9;
const BOOST_SQUARES = 4;

export function play(o: Opts): Run {
  const W = o.world;
  const skill = o.skill ?? "none";
  const r = makeRng(o.seed);
  const pick = (n: number) => Math.floor(r() * n);
  const laneSet = new Set(W.laneCells());
  /* The deal, drawn once and the same for both players. */
  const queue = Array.from({ length: 400 }, () => pick(W.n));
  const warps: number[] = [];
  while (warps.length < o.pairs * 2) {
    const a = pick(W.n), b = W.through(a) ?? pick(W.n);
    const p = W.at(a), q = W.at(b);
    const far = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
    const inner = W.kind === "drum" ? p[1] > 2 && p[1] < W.n / 32 - 3 : W.kind === "cube" ? [0, 1, 2].filter((i) => Math.abs(p[i]!) === 2).length === 2 || p.filter((v) => Math.abs(v) <= 1).length === 1 : far > 9;
    if (a !== b && inner && ![a, b].some((c) => laneSet.has(c) || warps.includes(c))) warps.push(a, b);
  }
  const taboo = new Set([...warps, ...laneSet]);
  const rockPlan: { cell: number; land: number }[] = [];
  for (let i = 0; rockPlan.length < o.rockMax && i < 4000; i++) {
    const cell = pick(W.n);
    if (taboo.has(cell) || queue.slice(0, 60).includes(cell)) continue;
    const near = [...rockPlan.map((k) => k.cell), ...warps].some((c) => { const p = W.at(c), q = W.at(cell); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])) <= 1; });
    if (near) continue;
    const k = rockPlan.length;
    rockPlan.push({ cell, land: k < o.rocks ? -999 : (k - o.rocks + 1) * o.rockEvery });
  }
  const goldPlan = Array.from({ length: 20 }, (_, i) => ({ t: o.goldFrom + i * o.goldEvery + pick(60) - 30, cell: pick(W.n) }));
  const hr = makeRng(o.seed * 7 + (o.player === "master" ? 1 : 2));

  const master = o.player === "master";
  const run: Run = { o, visits: [], stars: [], rocks: rockPlan, warps, lens: [], notes: [], ghosts: [], crashes: [], detours: 0, routes: 0, score: [{ t: 0, v: 0 }] };
  let [cell, h] = o.start ?? [pick(W.n), 0];
  // On the cube a heading lies along the face it starts on.
  if (W.kind === "cube" && h >> 1 === Math.floor(cell / (W.n / 6)) >> 1) h = (h + 2) % 6;
  /** How much room there is from a square (up to 60), so a swerve goes to the open side and not into a pocket. */
  const room = (from: number, shut: Set<number>) => {
    const seen = new Set([from]); const list = [from];
    for (let i = 0; i < list.length && list.length < 60; i++) for (let k = 0; k < (W.kind === "drum" ? 4 : 6); k++) {
      if (W.kind === "cube" && k >> 1 === Math.floor(list[i]! / (W.n / 6)) >> 1) continue;
      const m = W.go(list[i]!, k); if (m && !seen.has(m.cell) && !shut.has(m.cell)) { seen.add(m.cell); list.push(m.cell); }
    }
    return list.length;
  };
  const rockAt = (c: number, t: number) => rockPlan.some((k) => k.cell === c && t >= k.land);
  /* The tail it starts with lies straight behind it. */
  let body: number[] = [];
  {
    // Walk forward from the start so the tail is a real path.
    let c = cell, hh = h;
    const walk: { c: number; h: number }[] = [{ c, h: hh }];
    let guard = 0;
    while (walk.length < o.startLen && guard++ < 2000) {
      const opts = [hh, ...W.turns(c, hh)].map((k) => ({ k, m: W.go(c, k) })).filter((x) => x.m && !walk.some((w) => w.c === x.m!.cell) && !rockAt(x.m!.cell, 0) && !warps.includes(x.m!.cell));
      if (!opts.length) break;
      const straight = opts.find((x) => x.k === hh);
      const take = straight && (walk.length % 6 || opts.length === 1) ? straight : opts[1 % opts.length]!;
      walk[walk.length - 1]!.h = walk[walk.length - 1]!.h;
      (walk[walk.length - 1] as any).out = take.k;
      c = take.m!.cell; hh = take.m!.h; walk.push({ c, h: hh });
    }
    walk.forEach((w, i) => { run.visits.push({ cell: w.c, hIn: w.h, hOut: (w as any).out ?? w.h, t0: -(walk.length - i) * 6, t1: -(walk.length - 1 - i) * 6, lane: false, boost: false, turn: false, cut: false }); });
    cell = c; h = hh;
    body = walk.map((w) => w.c).reverse();
  }
  let len = body.length, owed = 0, t = 0, eaten = 0, goldAt = 0, cursor = 0, lastSwipe = -99, boost = 0, pts = 0, lives = 0;
  let star: Star | null = null, gold: Star | null = null;
  const setLen = () => run.lens.push({ t, len });
  setLen();
  const base = () => Math.max(o.pace[1], o.pace[0] - Math.floor(eaten / o.pace[2]));
  const quick = (b: number) => Math.max(3, Math.round(b * 0.6));
  const newStar = () => {
    while (body.includes(queue[cursor]!) || rockPlan.some((k) => k.cell === queue[cursor]) || warps.includes(queue[cursor]!) || queue[cursor] === gold?.cell) cursor++;
    star = { cell: queue[cursor++]!, from: t, to: 1e9, gold: false, taken: false, pts: 0 };
    run.stars.push(star);
  };
  newStar();

  /* ── finding the way: the quickest route in ticks, tail, rocks, lanes, wormholes and the skill all counted ── */
  interface Node { c: number; h: number; tm: number; k: number; b: number; lt: number; prev: Node | null; mv: { h: number; cut: boolean } | null; from: number }
  const route = (goal: number, how: { lanes: boolean; warps: boolean; skill: Skill; tail: boolean }, fromC = cell, fromH = h, t0 = t, lastT = lastSwipe): Node | null => {
    const b0 = base();
    const heap: Node[] = [];
    const push = (n: Node) => { heap.push(n); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p]!.tm <= heap[i]!.tm) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p; } };
    const pop = () => { const top = heap[0]!; const last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j]!.tm < heap[m]!.tm) m = j; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m; } } return top; };
    const seen = new Set<number>();
    const idx = new Map<number, number>();
    body.forEach((c, i) => { if (!idx.has(c)) idx.set(c, i); });
    const full = len + owed;
    const tailAt = (c: number, k: number) => { const i = idx.get(c); return i !== undefined && i + k < full; };
    const blocked = (c: number, k: number, tm: number) => rockAt(c, tm + 30) || (how.tail && tailAt(c, k));
    push({ c: fromC, h: fromH, tm: t0, k: 0, b: boost, lt: lastT, prev: null, mv: null, from: fromC });
    let guard = 0;
    while (heap.length && guard++ < 90000) {
      const n = pop();
      const close = n.tm - n.lt < SWIPE_GAP ? 1 : 0;
      const id = ((n.c * 6 + n.h) * 2 + close) * 6 + (how.skill === "skim" ? n.b : 0);
      if (seen.has(id)) continue;
      seen.add(id);
      if (n.c === goal && n.prev) return n;
      for (const nh of [n.h, ...W.turns(n.c, n.h)]) {
        const turning = nh !== n.h;
        if (turning && n.tm - n.lt < SWIPE_GAP) continue;
        const m = W.go(n.c, nh, warps);
        if (!m || (m.warp !== undefined && !how.warps)) continue;
        if (blocked(m.cell, n.k + 1, n.tm)) continue;
        const fast = (how.lanes && W.lane(n.c, nh) && m.warp === undefined) || n.b > 0;
        const tm = n.tm + (fast ? quick(b0) : b0) + (m.warp !== undefined ? o.warpTicks : 0) + (turning ? 0.01 : 0);
        let b = Math.max(0, n.b - 1);
        if (how.skill === "skim" && m.warp === undefined && alongside(m.cell, m.h, n.k + 1, tm, idx, full)) b = BOOST_SQUARES;
        push({ c: m.cell, h: m.h, tm, k: n.k + 1, b, lt: turning ? n.tm : n.lt, prev: n, mv: { h: nh, cut: false }, from: n.c });
      }
      if (how.skill === "cut" && n.tm - n.lt >= SWIPE_GAP) for (const nh of W.turns(n.c, n.h)) {
        const d = diag(n.c, n.h, nh);
        if (!d || blocked(d.cell, n.k + 1, n.tm) || (blocked(d.a, n.k + 1, n.tm) && blocked(d.b, n.k + 1, n.tm))) continue;
        push({ c: d.cell, h: d.h, tm: n.tm + Math.round((n.b > 0 ? quick(b0) : b0) * 1.2), k: n.k + 1, b: Math.max(0, n.b - 1), lt: n.tm, prev: n, mv: { h: nh, cut: true }, from: n.c });
      }
    }
    return null;
  };
  /** The square a cut corner lands on: one on and one across, on one face, no wormhole in it. */
  const diag = (c: number, hh: number, nh: number) => {
    const a = W.go(c, hh, warps), b = W.go(c, nh, warps);
    if (!a || !b || a.warp !== undefined || b.warp !== undefined || a.h !== hh || b.h !== nh) return null;
    const d = W.go(a.cell, nh, warps);
    return d && d.warp === undefined && d.h === nh ? { cell: d.cell, h: nh, a: a.cell, b: b.cell } : null;
  };
  /** Right beside a rock, or beside a part of the tail at least eight squares old. */
  const alongside = (c: number, hh: number, k: number, tm: number, idx: Map<number, number>, full: number) =>
    W.turns(c, hh).some((s) => { const m = W.go(c, s, warps); if (!m || m.warp !== undefined) return false; if (rockAt(m.cell, tm)) return true; const i = idx.get(m.cell); return i !== undefined && i + k > 8 && i + k < full; });

  let plan: { h: number; cut: boolean }[] = [];
  let dirty = true, readyAt = 0, aim: Star | null = star, choice = "";
  const unroll = (n: Node | null) => { const out: { h: number; cut: boolean }[] = []; for (let x = n; x?.mv; x = x.prev) out.unshift(x.mv); return out; };
  const think = (extra = 0) => { dirty = true; readyAt = Math.max(readyAt, t + (master ? 15 : 36 + Math.floor(hr() * 14)) + extra); };
  think();

  while (t < o.seconds * 60) {
    /* What has changed on the board. */
    if (gold && t >= gold.to) { if (!gold.taken) run.notes.push({ t, kind: "goldgone" }); if (aim === gold) think(master ? 0 : 20); gold = null; }
    if (goldAt < goldPlan.length && t >= goldPlan[goldAt]!.t) {
      let c = goldPlan[goldAt++]!.cell;
      while (body.includes(c) || rockPlan.some((k) => k.cell === c) || warps.includes(c) || c === star!.cell) c = (c + 1) % W.n;
      gold = { cell: c, from: t, to: t + o.goldLife, gold: true, taken: false, pts: 0, life: o.goldLife };
      run.stars.push(gold); run.notes.push({ t, kind: "gold" });
      think(master || W.sees(cell, h, c) ? 0 : 25);
    }
    const falling = rockPlan.find((k) => k.land > t && k.land - 120 <= t && !(k as any).seen);
    if (falling) { (falling as any).seen = true; think(); }

    if (dirty && t >= readyAt) {
      dirty = false;
      const how = { lanes: master, warps: master, skill: master ? skill : ("none" as Skill), tail: master || hr() > 0.22 };
      const toStar = route(star!.cell, how);
      aim = star; plan = unroll(toStar);
      if (gold) {
        const toGold = route(gold.cell, how);
        if (toGold && master) {
          const inTime = toGold.tm < gold.to - 8;
          const then = route(star!.cell, { ...how, tail: false }, gold.cell, toGold.h, toGold.tm);
          const starThen = toStar ? route(gold.cell, { ...how, tail: false }, star!.cell, toStar.h, toStar.tm) : null;
          const tg = toGold.tm - t, ts = (toStar?.tm ?? 1e9) - t, tb = (then?.tm ?? 1e9) - t;
          if (starThen && starThen.tm < gold.to - 25 && ts < tg) choice = "Star first: there is time for both";
          else if (inTime && 3 / tb > 1 / ts * 0.8) { aim = gold; plan = unroll(toGold); choice = "Gold first: it will not last"; }
          else choice = inTime ? "Leaves the gold: the star is nearer" : "Leaves the gold: too far to reach";
          if (run.notes.at(-1)?.kind !== choice && !run.notes.some((n) => n.kind === choice && n.t >= gold!.from)) run.notes.push({ t, kind: choice });
        } else if (toGold) { aim = gold; plan = unroll(toGold); }
      }
      if (master && aim === star) {
        run.routes++;
        const free = route(star!.cell, { ...how, tail: false });
        if (free && toStar && toStar.tm > free.tm + 2) { run.detours++; run.notes.push({ t, kind: "tail" }); }
        if (skill !== "none" && toStar) {
          const plain = route(star!.cell, { ...how, skill: "none" });
          if (plain) {
            const gv: Visit[] = [];
            const chain: Node[] = []; for (let x: Node | null = plain; x; x = x.prev) chain.unshift(x);
            chain.forEach((x, i) => { const nx = chain[i + 1]; const pv = chain[i - 1]; const m = pv ? W.go(pv.c, x.mv!.h, warps) : null; gv.push({ cell: x.c, hIn: x.h, hOut: nx ? nx.mv!.h : x.h, t0: pv ? pv.tm : t, t1: x.tm, lane: false, boost: false, turn: false, cut: false, ...(m?.warp !== undefined ? { warp: m.warp } : {}) }); });
            run.ghosts.push({ t0: t, visits: gv, end: plain.tm, lead: (plain.tm - toStar.tm) / 60 });
          }
        }
      }
    }

    /* The next square. */
    const rocky = (c: number) => rockAt(c, t + base());
    const tailHit = (c: number) => body.slice(0, len + owed > body.length ? body.length : body.length - 1).includes(c);
    let mv = plan[0] ?? { h, cut: false };
    if (!master && plan.length && mv.h !== h) {
      // The beginner's hands: some turns come a square late, a few go the wrong way.
      const x = hr();
      if (x < 0.26) { mv = { h, cut: false }; plan = []; think(-14); }
      else if (x < 0.33) { const ts = W.turns(cell, h); mv = { h: ts[Math.floor(hr() * ts.length)]!, cut: false }; plan = []; think(4); }
      else plan.shift();
    } else plan.shift();
    let m = mv.cut ? null : W.go(cell, mv.h, warps);
    let cutTo = mv.cut ? diag(cell, h, mv.h) : null;
    const target = cutTo?.cell ?? m?.cell;
    const bad = target === undefined || rocky(target) || tailHit(target);
    if (bad) {
      // Swerve if there is still time to: the master nearly always, the beginner about half the time.
      const ways = [h, ...W.turns(cell, h)].map((k) => ({ k, m: W.go(cell, k, warps) })).filter((x) => x.m && x.m.warp === undefined && !rocky(x.m.cell) && !tailHit(x.m.cell));
      const shut = new Set([...body.slice(0, -4), ...rockPlan.filter((k) => t + 30 >= k.land).map((k) => k.cell)]);
      if (ways.length && (master || hr() < (target === undefined ? 0.75 : 0.5))) {
        const best = master ? ways.map((x) => ({ x, n: room(x.m!.cell, shut) })).sort((a, b) => b.n - a.n)[0]!.x : ways[Math.floor(hr() * ways.length)]!;
        mv = { h: best.k, cut: false }; m = W.go(cell, mv.h, warps); cutTo = null; plan = []; think(master ? -8 : 0); }
      else {
        run.crashes.push({ t, cell }); run.notes.push({ t, kind: "crash" }); lives++;
        t += 90; plan = []; boost = 0;
        // Held still, as the original's forgiven crash; the end of the tail lets go so there is a way out.
        body = body.slice(0, Math.max(4, Math.floor(body.length / 2))); len = body.length; owed = 0; setLen();
        const v = run.visits.at(-1)!; v.t1 = v.t1; dirty = true; readyAt = t;
        const out = [h, ...W.turns(cell, h)].map((k) => W.go(cell, k, warps)).filter((x) => x && !rocky(x.cell) && !body.slice(0, -1).includes(x.cell));
        if (!out.length) { body = body.slice(0, 1); len = 1; owed = 3; setLen(); }
        const ok = [h, ...W.turns(cell, h)].find((k) => { const x = W.go(cell, k, warps); return x && x.warp === undefined && !rocky(x.cell) && !body.includes(x.cell); });
        if (ok !== undefined && ok !== h) { plan = [{ h: ok, cut: false }]; readyAt = t + 6; }
        else if (ok === undefined) break;
        // The wait shows as a long stay on this square.
        (run as any).holds = [...((run as any).holds ?? []), { t: t - 90, to: t }];
        continue;
      }
    }
    const turn = mv.h !== h;
    if (turn) lastSwipe = t;
    const lane = !cutTo && m?.warp === undefined && W.lane(cell, mv.h);
    const fast = lane || boost > 0;
    const cost = Math.round((fast ? quick(base()) : base()) * (cutTo ? 1.2 : 1)) + (m?.warp !== undefined && !cutTo ? o.warpTicks : 0);
    const prev = run.visits.at(-1)!;
    prev.hOut = mv.h;
    if (cutTo) (prev as any).cutOut = [h, mv.h];
    const to = cutTo ? { cell: cutTo.cell, h: cutTo.h } : m!;
    const v: Visit = { cell: to.cell, hIn: to.h, hOut: to.h, t0: t, t1: t + cost, lane, boost: boost > 0, turn, cut: !!cutTo };
    if (cutTo) (v as any).cutIn = [h, mv.h];
    if (!cutTo && m!.warp !== undefined) { v.warp = m!.warp; run.notes.push({ t, kind: "warp" }); }
    if (lane && !prev.lane) run.notes.push({ t, kind: "lane" });
    if (cutTo) run.notes.push({ t, kind: "cut" });
    if (turn) v.swipeT = t;
    run.visits.push(v);
    t += cost; cell = to.cell; h = to.h;
    boost = Math.max(0, boost - 1);
    body.unshift(cell);
    if (owed > 0) { owed--; len++; setLen(); } else body.pop();
    if (skill === "skim" && master) {
      const idx = new Map<number, number>(); body.forEach((c, i) => { if (!idx.has(c)) idx.set(c, i); });
      if (v.warp === undefined && alongside(cell, h, 0, t, idx, body.length)) { if (!boost) run.notes.push({ t, kind: "skim" }); boost = BOOST_SQUARES; (v as any).skim = true; }
    }
    /* What it reached. */
    for (const s of [star, gold]) if (s && s.cell === cell && !s.taken && t < s.to) {
      s.taken = true; s.to = t;
      s.pts = Math.max(4, 12 - Math.floor((t - s.from) / 30)) * (s.gold ? 2 : 1);
      pts += s.pts; run.score.push({ t, v: pts });
      run.notes.push({ t, kind: s.gold ? "tookgold" : "star", v: s.pts });
      if (!s.gold) { eaten++; owed += o.grow; newStar(); think(master || W.sees(cell, h, star!.cell) ? 0 : 30); }
      else { gold = null; if (aim === s) think(); }
      plan = aim === s ? [] : plan;
    }
    // The beginner loses the thread when the route runs out.
    if (!plan.length && !dirty) think(master ? -15 : -20);
  }
  return run;
}
export const starsBy = (r: Run, t: number) => r.stars.filter((s) => s.taken && s.to <= t).length;
export const goldsBy = (r: Run, t: number) => r.stars.filter((s) => s.taken && s.gold && s.to <= t).length;
