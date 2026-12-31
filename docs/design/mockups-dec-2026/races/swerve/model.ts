/**
 * Swerve on paper: a ship with momentum and two whole courses in space (a drawing tool, never the game's sim). Metres and seconds; x right,
 * y up, z into the screen. The ship keeps the course it has; only its engine changes that, and the engine pushes where the nose points.
 */
import { rand, type Sim, type Who } from "../_rig/plan";

export type V = [number, number, number];
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: V) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const DT = 1 / 60;

/** A place the course goes through: how wide it is there, and what stands there. */
export interface Post { p: V; r: number; kind?: "corner" | "slot" | "ridge" }
export interface Rock { p: V; r: number; part: number; kind: "teal" | "iron" }
export interface Way { name: string; posts: Post[] }
export interface Part { name: string; skill: string; ways: Way[] }
export interface Course { level: "normal" | "expert"; base: number; parts: Part[]; rocks: Rock[] }

export const P = {
  thrust: 30, heavy: 1.15, free: 5.2, wide: 3.1, thin: 1.3, near: 4.5, charge: 0.17, twice: 0.34, boost: 46, boostTop: 44, boostFor: 1.1,
  bite: 0.42, biteTurn: 5.4, biteKeep: 0.93, off: 0.62, roll: 0.55, rollCost: 7, rollGain: 6, flip: 0.85, hop: 15, flipCost: 9, flipGain: 7, fade: 0.012, bleed: 0.1,
  hold: [0.5, 0.75, 1, 1.25, 1.5],
};
export function course(level: "normal" | "expert"): Course {
  const X = level === "expert", parts: Part[] = [], rocks: Rock[] = [], R = rand(X ? 77 : 41);
  let at: V = [0, 0, 0];
  const go = (dx: number, dy: number, dz: number, r = 13, kind?: Post["kind"]): Post => { at = [at[0] + dx, at[1] + dy, at[2] + dz]; return { p: at, r: X ? r * 0.82 : r, kind }; };
  const part = (name: string, skill: string, ways: { name: string; steps: [number, number, number, number?, Post["kind"]?][] }[]) => {
    const from = at; let end: V = at;
    const w = ways.map((v) => { at = from; const posts = v.steps.map((s) => go(...(s as [number, number, number]))); end = at; return { name: v.name, posts }; });
    at = end; parts.push({ name, skill, ways: w });
  };
  const K = X ? 1.12 : 1;
  part("Launch", "Skim the rocks for boost", [{ name: "one way", steps: [[0, 0, 160], [14, 8, 150], [-18, -6, 150]] }]);
  part("The long arc", "Turn with the engine on", [{ name: "one way", steps: [[30, 14, 120, 15], [85, 24, 100, 15], [130, 22, 40, 15], [120, 4, -20, 15]] }]);
  part("The needles", "Roll through the slot", [
    { name: "through the needles", steps: [[95, -4, 40, 11, "slot"], [90, 10, 55, 11, "slot"], [70, -6, 95, 12]] },
    { name: "round them", steps: [[70, 44, 10, 15], [90, 6, 80, 15], [95, -50, 100, 13]] }]);
  part("The switchback", "Flip and burn", [{ name: "one way", steps: [[20 * K, 0, 150], [-110 * K, 18, 60, 14, "corner"], [-10, 30, 120, 13, "corner"], [115 * K, -10, 45, 14, "corner"], [15, -30, 125, 13, "corner"], ...(X ? [[-105, 16, 60, 14, "corner"], [0, 10, 110, 13, "corner"]] as [number, number, number, number, "corner"][] : [])] }]);
  part("The ridge", "Flip up and over", [
    { name: "over the ridge", steps: [[0, 14, 110], [0, 4, 70, 12, "ridge"], [0, 2, 100], [-10, -4, 80, 12, "ridge"], [0, -6, 90]] },
    { name: "round the end", steps: [[45, 8, 105, 15], [52, 4, 75, 15], [-20, 0, 100, 15], [-60, -4, 85, 15], [-27, 2, 85, 13]] }]);
  part("The well", "Drop with the engine off", [{ name: "one way", steps: [[10, -60, 95, 14], [0, -120 * K, 45, 14, "corner"], [-15, -110, 60, 14], [0, -20, 120, 13, "corner"]] }]);
  part("Three ways", "Low, middle or high", [
    { name: "the cave", steps: [[0, -26, 105, 9], [-12, -8, 80, 8, "slot"], [14, 6, 90, 8, "slot"], [-2, 28, 105, 11]] },
    { name: "the channel", steps: [[36, 0, 100, 13], [-46, 6, 95, 13], [42, -6, 95, 13], [-32, 0, 90, 13]] },
    { name: "over the top", steps: [[10, 62, 95, 16], [0, 24, 95, 16], [0, -20, 95, 16], [-10, -66, 95, 15]] }]);
  part("The knot", "Everything together", [{ name: "one way", steps: [[0, 10, 110], [88 * K, 14, 45, 13, "corner"], [18, 30, 90, 11, "slot"], [-85 * K, 28, 62, 13, "corner"], [-10, 6, 90, 12, "ridge"], [70 * K, -52, 62, 13, "corner"], [6, -20, 110, 11, "slot"]] }]);
  part("Run home", "Spend the boost", [{ name: "one way", steps: [[-12, 6, 150], [12, -8, 150], [0, 4, 150], [0, 0, 120, 16]] }]);
  // The rocks. Every formation is built round the line itself, so that nothing ever stands on the clear way.
  parts.forEach((q, i) => q.ways.forEach((w, wi) => {
    const pre = i ? parts[i - 1]!.ways[0]!.posts.at(-1)!.p : ([0, 0, 0] as V), pts = [pre, ...w.posts.map((o) => o.p)];
    const next = parts[i + 1]?.ways[0]!.posts[0]!.p;
    w.posts.forEach((o, j) => {
      const a = pts[j]!, b = o.p, c = pts[j + 2] ?? next ?? add(b, sub(b, a)), into = unit(sub(b, a)), out = unit(sub(c, b));
      const turn = sub(out, into), side = unit(cross([0, 1, 0], into)), up = unit(cross(into, side));
      if (o.kind === "corner" || len(turn) > 0.55) { // a great rock on the inside of the bend, a few on the outside
        const r = o.kind === "corner" ? 17 : 24; rocks.push({ p: add(b, unit(turn), r + o.r * 0.72), r, part: i, kind: "teal" });
        for (let n = 0; n < 3; n++) rocks.push({ p: add(add(add(b, unit(turn), -(o.r + 15 + R() * 12)), side, (R() - 0.5) * 40), up, (R() - 0.5) * 50), r: 5 + R() * 7, part: i, kind: R() > 0.7 ? "iron" : "teal" });
      }
      if (o.kind === "slot") for (const e of [-1, 1]) { const g = X ? 2.7 : 3; rocks.push({ p: add(b, side, e * (13 + g)), r: 13, part: i, kind: "iron" }); rocks.push({ p: add(add(b, side, e * 9), up, 17), r: 9, part: i, kind: "teal" }, { p: add(add(b, side, e * 9), up, -17), r: 9, part: i, kind: "teal" }); }
      if (o.kind === "ridge") for (let n = -2; n <= 2; n++) rocks.push({ p: add(add(b, side, n * 13), up, -(11 + Math.abs(n))), r: 11, part: i, kind: n % 2 ? "iron" : "teal" });
      if (w.name === "the cave") for (let n = 0; n < 7; n++) { const g = (n / 7) * 6.283; rocks.push({ p: add(add(add(b, side, Math.cos(g) * (o.r + 14)), up, Math.sin(g) * (o.r + 14)), into, -45), r: 9.5, part: i, kind: n % 3 ? "teal" : "iron" }); }
      // Rocks along the leg to skim: near its line, never on it.
      const L = len(sub(b, a)), n = Math.max(1, Math.round(L / (wi ? 60 : X ? 34 : 40)));
      for (let k = 1; k < n; k++) { const g = R() * 6.283, r = 3 + R() * R() * 9, d = r + 6.5 + R() * 9; rocks.push({ p: add(add(add(a, sub(b, a), k / n), side, Math.cos(g) * d), up, Math.sin(g) * d), r, part: i, kind: R() > 0.75 ? "iron" : "teal" }); }
    });
  }));
  // Clear of every way's own line by the ship's width and a little.
  const legs = parts.flatMap((q, i) => q.ways.flatMap((w) => { const pre = i ? parts[i - 1]!.ways[0]!.posts.at(-1)!.p : ([0, 0, 0] as V), pts = [pre, ...w.posts.map((o) => o.p)]; return pts.slice(1).map((b, j) => [pts[j]!, b, w.posts[j]!.kind] as const); }));
  const gap = (k: Rock) => Math.min(...legs.map(([a, b, kind]) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(k.p, a), d) / dot(d, d))); return len(sub(k.p, add(a, d, t))) - k.r - (kind === "slot" || kind === "ridge" ? (t > 0.85 ? (kind === "ridge" ? -0.2 : 2) : 5) : 5); }));
  return { level, base: X ? 66 : 58, parts, rocks: rocks.filter((k) => gap(k) > 0) };
}
export interface Line { posts: Post[]; partOf: number[]; dist: number[]; len: number; partEnd: number[] }
export function line(c: Course, take: number[]): Line {
  const posts: Post[] = [], partOf: number[] = [], partEnd: number[] = [];
  c.parts.forEach((p, i) => { for (const o of p.ways[Math.min(p.ways.length - 1, take[i]!)]!.posts) { posts.push(o); partOf.push(i); } partEnd.push(posts.length - 1); });
  let d = 0; const dist = posts.map((o, i) => (d += len(sub(o.p, i ? posts[i - 1]!.p : [0, 0, 0]))));
  return { posts, partOf, dist, len: d, partEnd: partEnd.map((i) => dist[i]!) };
}
/** what: 1 close pass, 2 crash, 3 burn after a drift, 4 roll done well, 5 roll wasted, 6 flip done well, 7 flip wasted, 8 boost, 9 swept wide. */
export interface S { t: number; p: V; v: V; n: V; on: boolean; offFor: number; bite: number; charge: number; boost: number; roll: number; rollDir: number; rollGood: number; flip: number; flipGood: number; up: V; i: number; hold: number; safe: number; crashes: number; near: number; passes: number; burns: number; rolls: number; flips: number; boosts: number; wides: number; hit: number; what: number; last: number; act: number }
export const start = (): S => ({ t: 0, p: [0, 0, 0], v: [0, 0, 8], n: [0, 0, 1], on: true, offFor: 0, bite: 0, charge: 0.3, boost: 0, roll: 0, rollDir: 1, rollGood: 0, flip: 0, flipGood: 0, up: [0, 1, 0], i: 0, hold: 0, safe: 0, crashes: 0, near: 0, passes: 0, burns: 0, rolls: 0, flips: 0, boosts: 0, wides: 0, hit: -9, what: 0, last: -1, act: 0 });
const mark = (s: S, w: number) => { s.hit = s.t; s.what = w; };
/**
 * Moves: the nose goes to 0 the next post, 1 the post after, 2 across the drift to the next post (what the course needs to bend onto it), 3 the same
 * for the post after, 4 to 7 the next post seen a little to the left, right, above, below; +8 with the engine off. 16 boost, 17 roll, 18 flip.
 */
export function stepShip(c: Course, near: (p: V) => Rock[], L: Line, s: S, act: number): void {
  s.t += DT; s.act = act;
  const post = L.posts[s.i]!, after = L.posts[Math.min(L.posts.length - 1, s.i + 1)]!;
  if (s.hold > 0) { s.hold -= DT; if (s.hold <= 0) { const d = unit(sub(post.p, s.p)); s.v = add([0, 0, 0], d, 14); s.n = d; s.safe = 1.2; } return; }
  if (s.safe > 0) s.safe -= DT;
  let v = len(s.v);
  if (act === 17 && s.roll <= 0 && s.flip <= 0) { s.roll = P.roll; s.rollGood = 0; s.rollDir = s.rolls++ % 2 ? -1 : 1; }
  if (act === 18 && s.flip <= 0 && s.roll <= 0) { s.flip = P.flip; s.flipGood = 0; s.flips++; const d = unit(s.v), r = unit(cross([0, 1, 0], d)); s.up = unit(cross(d, r)); }
  if (act === 16 && s.charge >= 0.3 && s.boost <= 0) { s.boost = P.boostFor * Math.min(1, s.charge); s.charge = 0; s.boosts++; mark(s, 8); }
  const on = act < 8 || act >= 16, a = act >= 16 ? 0 : act % 8;
  // Where the nose is asked to go.
  const to = unit(sub(post.p, s.p)), far = unit(sub(after.p, s.p));
  let aim: V = to;
  if (a === 1) aim = far;
  if (a === 2 || a === 3) { const w = a === 2 ? to : unit(sub(after.p, post.p)); aim = unit(sub(add([0, 0, 0], w, Math.max(v, 20) * 1.15), s.v)); }
  if (a >= 4) { const r = unit(cross([0, 1, 0], to)), u = unit(cross(to, r)); aim = unit(add(to, a < 6 ? r : u, a === 4 || a === 7 ? -0.3 : 0.3)); }
  if (on && !s.on) { // the engine comes back after a drift: it bites, and swings the ship's course to its nose
    if (s.offFor > 0.18 && Math.acos(Math.max(-1, Math.min(1, dot(s.n, s.v) / Math.max(1, v)))) > P.off * 0.7) { s.bite = P.bite; s.burns++; mark(s, 3); }
  }
  s.offFor = on ? 0 : s.offFor + DT; s.on = on;
  const rate = (on ? P.heavy : P.free) * DT, ang = Math.acos(Math.max(-1, Math.min(1, dot(s.n, aim))));
  if (ang > 1e-4) { const k = Math.min(1, rate / ang), o = unit(add(aim, s.n, -dot(aim, s.n))), th = ang * k; s.n = unit(add(add([0, 0, 0], s.n, Math.cos(th)), o, Math.sin(th))); }
  const top = c.base + (s.boost > 0 ? P.boostTop : 0);
  if (s.bite > 0) { // the burn: the course swings to the nose, nearly all the speed kept
    s.bite -= DT; const d = unit(s.v), g = Math.acos(Math.max(-1, Math.min(1, dot(d, s.n)))), k = Math.min(g, P.biteTurn * DT);
    if (g > 1e-3) { const o = unit(add(s.n, d, -dot(s.n, d))); s.v = add([0, 0, 0], unit(add(add([0, 0, 0], d, Math.cos(k)), o, Math.sin(k))), v * (1 - (1 - P.biteKeep) * (k / 1.2))); }
  }
  if (on) { const along = dot(s.v, s.n), push = (s.boost > 0 ? P.boost : P.thrust) * (1 - Math.max(0, along) / top); s.v = add(s.v, s.n, Math.max(-6, push) * DT); const w = len(s.v); if (w > top) s.v = add([0, 0, 0], s.v, 1 - P.bleed * DT * (w / top - 1) * 6); }
  if (s.boost > 0) s.boost -= DT;
  s.v = add([0, 0, 0], s.v, 1 - P.fade * DT);
  if (s.roll > 0) { s.roll -= DT; if (s.roll <= 0) { const g = s.rollGood > 0, d = unit(s.v); s.v = add(s.v, d, g ? P.rollGain : -P.rollCost); mark(s, g ? 4 : 5); } }
  let hop = 0;
  if (s.flip > 0) { const f0 = s.flip; s.flip -= DT; const h = (x: number) => P.hop * Math.sin((Math.PI * (P.flip - x)) / P.flip); hop = h(Math.max(0, s.flip)) - h(f0); if (s.flip <= 0) { const g = s.flipGood > 0; s.v = add(s.v, unit(s.v), g ? P.flipGain : -P.flipCost); mark(s, g ? 6 : 7); } }
  s.p = add(add(s.p, s.v, DT), s.up, hop);
  v = len(s.v);
  let close = 99, which = -1;
  const body = s.roll > 0 ? P.thin : P.wide, rows = near(s.p);
  for (let k = 0; k < rows.length; k++) { const q = rows[k]!, d = Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1], q.p[2] - s.p[2]) - q.r; if (d < close) { close = d; which = (q as any).id; } }
  if (close < body && s.safe <= 0) { s.hold = P.hold[Math.min(4, s.crashes)]!; s.crashes++; s.v = [0, 0, 0]; s.roll = s.flip = s.boost = 0; s.on = true; mark(s, 2); const r = rows.find((q) => (q as any).id === which)!; s.p = add(r.p, unit(sub(s.p, r.p)), r.r + 5.5); return; }
  if (close < P.wide + P.near && v > 25) {
    if (s.roll > 0) s.rollGood = 1; if (s.flip > 0) s.flipGood = 1;
    if (which !== s.last) { s.last = which; s.passes++; s.charge = Math.min(1.6, s.charge + (s.roll > 0 || s.flip > 0 || close < P.wide + 1.6 ? P.twice : P.charge)); mark(s, 1); }
  }
  // Past a post: over its plane. Too far out of the course there costs the way back to it.
  const pre = s.i ? L.posts[s.i - 1]!.p : ([0, 0, 0] as V), dir = unit(add(unit(sub(post.p, pre)), unit(sub(after.p, post.p)))), o = sub(s.p, post.p);
  if (dot(o, len(dir) ? dir : to) >= 0 && s.i < L.posts.length - 1) { const out = Math.sqrt(Math.max(0, dot(o, o) - dot(o, dir) ** 2)); if (out < post.r * 2 + 10) { if (out > post.r + 4) { s.wides++; s.v = add([0, 0, 0], s.v, 0.86); mark(s, 9); } s.i++; } }
}
export const along = (L: Line, s: S) => { const q = L.posts[s.i]!, pre = s.i ? L.posts[s.i - 1]!.p : ([0, 0, 0] as V), d = sub(q.p, pre), t = Math.max(0, Math.min(1, dot(sub(s.p, pre), d) / dot(d, d))); return (s.i ? L.dist[s.i - 1]! : 0) + t * len(d); };
export function sim(c: Course, who: Who): Sim<S> & { L: Line; near: (p: V) => Rock[] } {
  const L = line(c, who.take as number[]), CELL = 60, grid = new Map<string, Rock[]>();
  c.rocks.forEach((r, id) => { (r as any).id = id; const m = r.r + 9; for (let x = Math.floor((r.p[0] - m) / CELL); x <= Math.floor((r.p[0] + m) / CELL); x++) for (let y = Math.floor((r.p[1] - m) / CELL); y <= Math.floor((r.p[1] + m) / CELL); y++) for (let z = Math.floor((r.p[2] - m) / CELL); z <= Math.floor((r.p[2] + m) / CELL); z++) { const k = `${x},${y},${z}`; grid.set(k, [...(grid.get(k) ?? []), r]); } });
  const none: Rock[] = [], keyed = new Map<number, Rock[]>(); for (const [k, v] of grid) { const [x, y, z] = k.split(",").map(Number) as V; keyed.set((x + 500) * 1e6 + (y + 500) * 1000 + z + 500, v); }
  const near = (p: V) => keyed.get((Math.floor(p[0] / CELL) + 500) * 1e6 + (Math.floor(p[1] / CELL) + 500) * 1000 + Math.floor(p[2] / CELL) + 500) ?? none;
  return {
    L, near,
    acts(s) {
      if (s.hold > 0) return [0];
      const o = [...(who.acts as number[])];
      if (who.boosts && s.charge >= (who.boosts as number) && s.boost <= 0) o.push(16);
      if (s.roll <= 0 && s.flip <= 0) for (const [k, kind] of [[17, "slot"], [18, "ridge"]] as const) if (who[k === 17 ? "rolls" : "flips"]) { const d = len(sub(L.posts[s.i]!.p, s.p)); if (L.posts[s.i]!.kind === kind && d < 55) o.push(k); }
      return o;
    },
    step: (s, a) => stepShip(c, near, L, s, a),
    clone: (s) => ({ ...s }),
    done: (s) => s.i >= L.posts.length - 1 && along(L, s) >= L.len - 6,
    key: (s) => Math.round(s.p[0] / 4) * 73856093 ^ Math.round(s.p[1] / 4) * 19349663 ^ Math.round(s.v[0] / 7) * 83492791 ^ Math.round(s.v[1] / 7) * 2654435 ^ Math.round(len(s.v) / 4) * 97531 ^ Math.round(s.n[0] * 4) * 7919 ^ Math.round(s.n[1] * 4) * 104729 ^ ((s.on ? 1 : 0) + (s.roll > 0 ? 2 : 0) + (s.flip > 0 ? 4 : 0) + (s.boost > 0 ? 8 : 0)) * 15485863,
    worth(s) {
      const post = L.posts[s.i]!, after = L.posts[Math.min(L.posts.length - 1, s.i + 1)]!, v = len(s.v);
      let w = along(L, s) + s.charge * (who.greed as number) - s.crashes * 260 - s.wides * 45;
      // Speed counts as it points along the course, and more of it toward the leg after as the post comes near.
      const d = len(sub(post.p, s.p)), k = Math.max(0, 1 - d / 60), to = unit(sub(post.p, s.p)), on = unit(sub(after.p, post.p));
      w += dot(s.v, unit(add(add([0, 0, 0], to, 1 - k * 0.6), on, k * 0.6))) * (who.care as number);
      if (who.margin && s.roll <= 0) { let c0 = 99; for (const q of near(s.p)) c0 = Math.min(c0, Math.hypot(q.p[0] - s.p[0], q.p[1] - s.p[1], q.p[2] - s.p[2]) - q.r - P.wide); if (c0 < who.margin) w -= ((who.margin as number) - c0) * 3; }
      void v; return w;
    },
  };
}
const all = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], short = [0, 0, 0, 0, 0, 0, 0, 0, 0], safe = [0, 0, 1, 0, 1, 0, 1, 0, 0], g = { grain: 8, commit: 2 };
export const PLAYERS: Record<string, Who> = {
  best: { ...g, id: "best", ahead: 1.8, beam: 60, slip: 0, lapse: 0, acts: all, rolls: 1, flips: 1, boosts: 0.45, greed: 26, care: 1.1, margin: 0.8, take: short },
  master: { ...g, id: "master", ahead: 1.7, beam: 45, slip: 0.8, lapse: 0.003, acts: all, rolls: 1, flips: 1, boosts: 0.5, greed: 22, care: 1.1, margin: 1.4, take: short },
  good: { ...g, id: "good", ahead: 1.5, beam: 36, slip: 2.2, lapse: 0.02, acts: [0, 1, 4, 5, 6, 7, 10], rolls: 0, flips: 0, boosts: 0.6, greed: 5, care: 1, margin: 3, take: safe },
  beginner: { ...g, id: "beginner", ahead: 1.2, beam: 14, slip: 4.5, lapse: 0.05, acts: [0, 4, 5, 6, 7, 8], rolls: 0, flips: 0, boosts: 0.9, greed: 0, care: 0.9, margin: 4.5, take: [0, 0, 1, 0, 1, 0, 2, 0, 0] },
  noburn: { ...g, id: "noburn", ahead: 1.8, beam: 60, slip: 0, lapse: 0, acts: [0, 1, 2, 3, 4, 5, 6, 7], rolls: 1, flips: 1, boosts: 0.45, greed: 26, care: 1.1, margin: 0.8, take: short },
  noboost: { ...g, id: "noboost", ahead: 1.8, beam: 60, slip: 0, lapse: 0, acts: all, rolls: 1, flips: 1, boosts: 0, greed: 0, care: 1.1, margin: 0.8, take: short },
  long: { ...g, id: "long", ahead: 1.8, beam: 60, slip: 0, lapse: 0, acts: all, rolls: 0, flips: 0, boosts: 0.45, greed: 26, care: 1.1, margin: 0.8, take: safe },
};
