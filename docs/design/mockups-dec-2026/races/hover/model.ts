/**
 * Hover on paper: the two-engine saucer and two whole courses (a drawing tool, never the game's sim). World px, seconds; y grows downward,
 * the flight is 0 to HIGH. A solid is a brick rectangle; `lit` says which of its faces glow (t top, b underside) and can be skimmed.
 */
import type { Sim, Who } from "../_rig/plan";

export const HIGH = 930, R = 12, DT = 1 / 60;
export interface Solid { x: number; y: number; w: number; h: number; lit: "" | "t" | "b" | "tb"; col: string }
export interface Way { name: string; pts: [number, number][]; note?: string }
export interface Part { name: string; x0: number; x1: number; ways: Way[]; skill: string }
export interface Course { level: "normal" | "expert"; base: number; len: number; solids: Solid[]; parts: Part[] }
export const PINK = "#FF4DFF", ORANGE = "#FF9A3C", CYAN = "#3DFFE0";

/** What the numbers are (all to be tuned in play). */
export const P = {
  g: 720, lift: 1850, fall: 430, rise: 330, turn: 24, spinDrag: 2.6, right: 80, rightDrag: 15, free: 1.22,
  tall: 0.15, skim: [9, 12, 15, 18, 21], skimMax: 70, powerMax: 135, power: 52, dive: 470, fade: 0.05, flat: 0.5, shallow: 0.75, rough: 1.2, steep: 1.7, lean: 34,
  hold: [0.5, 0.75, 1, 1.25, 1.5], back: 0.85, clear: 0.45,
};

export function course(level: "normal" | "expert"): Course {
  const X = level === "expert", solids: Solid[] = [], parts: Part[] = [];
  let x = 420;
  const add = (x: number, y: number, w: number, h: number, lit: Solid["lit"], col = PINK) => solids.push({ x, y, w, h, lit, col });
  /** A brick column with one opening, `c` its middle. */
  const gate = (x: number, c: number, open: number, col = PINK, w = 40) => { add(x, -40, w, c - open / 2 + 40, "b", col); add(x, c + open / 2, w, HIGH + 40 - c - open / 2, "t", col); };
  const part = (name: string, len: number, skill: string, ways: Way[]) => { parts.push({ name, x0: x, x1: x + len, ways, skill }); x += len; };
  const at = (o: number, y: number): [number, number] => [x + o, y];

  // 1 Launch: three wide gates, one height each. Both thumbs are enough.
  { const o = X ? 190 : 250; const g = X ? [[330, 330], [720, 600], [1090, 330], [1440, 640]] : [[420, 420], [900, 560], [1380, 380]];
    for (const [d, c] of g) gate(x + d!, c!, o);
    part("Launch", X ? 1700 : 1600, "Lift and fall", [{ name: "one way", pts: g.map(([d, c]) => at(d! + 20, c!)) }]); }
  // 2 The steps: a staircase of lit ledges going down.
  { const n = X ? 5 : 4, w = X ? 170 : 240, gap = X ? 170 : 150, pts: [number, number][] = [], safe: [number, number][] = [];
    for (let i = 0; i < n; i++) { const px = x + 120 + i * (w + gap), y = 560 + i * (X ? 62 : 66); add(px, y, w, HIGH + 40 - y, "t", ORANGE); pts.push([px + w / 2, y - 26]); safe.push([px + w / 2, y - 190]); }
    part("The steps", X ? 1900 : 1800, "First skims", [{ name: "skim every step", pts }, { name: "over the top", pts: safe }]); }
  // 3 The fork: a tunnel below, a hill to climb above.
  { const L = X ? 1500 : 1400, r = X ? 104 : 150, mid = 520, floor = 800;
    add(x + 260, mid, L, floor - r - mid, "tb", PINK); add(x + 260, floor, L, HIGH + 40 - floor, "t", PINK);
    const k = X ? [0.3, 0.66] : [0.5]; for (const f of k) { add(x + 260 + L * f, X ? 250 : 300, 46, mid - (X ? 250 : 300), "t", PINK); if (X) add(x + 260 + L * f, -40, 46, 120, "b", PINK); }
    part("The fork", L + 520, "Skim the tunnel floor", [{ name: "tunnel", pts: [at(200, floor - r / 2), at(300, floor - 26), at(260 + L, floor - 26)] }, { name: "over the hill", pts: [at(240, 420), ...k.map((f) => at(260 + L * f + 23, X ? 150 : 200)), at(260 + L, 420)] }]); }
  // 4 High, low: gates that swap from the roof to the floor.
  { const o = X ? 148 : 196, step = X ? 440 : 460, c = X ? [190, 640, 180, 640, 200, 640] : [220, 640, 210, 640, 230], pts: [number, number][] = [];
    c.forEach((y, i) => { const gx = x + 220 + i * step; gate(gx, y, o, i % 2 ? ORANGE : PINK); if (i % 2) add(gx - 230, y + o / 2, 230, HIGH + 40 - y - o / 2, "t", ORANGE); pts.push([gx + 20, y]); });
    part("High, low", 220 + c.length * step + 60, "Roll and drive down", [{ name: "one way", pts }]); }
  // 5 Three ways.
  { const L = X ? 1900 : 1800, a = 300, b = 610, r = X ? 92 : 128, floor = 830, th = 44, s = x + 280;
    add(s, a, L, th, "tb", CYAN); add(s, b, L, floor - r - b, "tb", CYAN); add(s, floor, L, HIGH + 40 - floor, "t", CYAN);
    const g = X ? [0.2, 0.42, 0.64, 0.86] : [0.25, 0.52, 0.8];
    const open = X ? 110 : 132, mid: [number, number][] = [];
    g.forEach((f, i) => { const gx = s + L * f, c = i % 2 ? b - open / 2 - 8 : a + th + open / 2 + 8; add(gx, a + th, 40, Math.max(0, c - open / 2 - a - th), "b", CYAN); add(gx, c + open / 2, 40, b - c - open / 2, "t", CYAN); mid.push([gx + 20, c]); });
    const h = 0.5; add(s + L * h, 190, 46, a - 190, "t", CYAN); if (X) add(s + L * h, -40, 46, 90, "b", CYAN);
    // The low way has one block to hop, so it is not one long skim.
    if (X) { add(s + L * 0.52, floor - 34, 130, 34, "t", CYAN); }
    part("Three ways", L + 560, "Pick your road", [
      { name: "under", pts: [at(230, floor - r / 2), at(330, floor - 26), at(280 + L, floor - 26)] },
      { name: "through the middle", pts: [at(230, 470), ...mid, at(280 + L, 470)] },
      { name: "over", pts: [at(230, 200), at(280 + L * h + 23, 95), at(280 + L, 200)] }]); }
  // 6 Slalom: gates close together.
  { const o = X ? 146 : 200, step = X ? 270 : 370, c = X ? [430, 590, 400, 570, 380, 560, 420] : [460, 600, 430, 590], pts: [number, number][] = [];
    c.forEach((y, i) => { gate(x + 160 + i * step, y, o, i % 2 ? ORANGE : PINK); pts.push([x + 180 + i * step, y]); });
    part("Slalom", 160 + c.length * step + 60, "Lean, don't climb", [{ name: "one way", pts }]); }
  // 7 The drop: a tall wall, then a letterbox at the very bottom.
  { const o = X ? 116 : 150, w = X ? 390 : 430;
    add(x + 200, 320, 60, HIGH + 40 - 320, "t", PINK); add(x + 260, HIGH - 110, w, 150, "t", PINK);
    add(x + 260 + w, -40, 60, HIGH - 110 - o + 40, "b", PINK); add(x + 260 + w - 10, HIGH - 110, 720, 150, "t", PINK);
    add(x + 260 + w + 60, HIGH - 110 - o - 40, 660, 40, "b", PINK);
    const over = 330; add(x + 260 + w, HIGH - 110 - o - 40 - 0, 0, 0, "");
    // A slot high in the wall for those who will not dive.
    solids.pop(); const wall = solids[solids.length - 3]!; const slot = X ? 128 : 170; wall.h = over - slot / 2 + 40; add(wall.x, over + slot / 2, 60, HIGH - 110 - o - over - slot / 2, "tb", PINK);
    add(x + 260 + w + 420, 250, 46, HIGH - 110 - o - 40 - 250, "t", PINK);
    part("The drop", 260 + w + 1000, "Roll, drive down, skim out", [{ name: "letterbox", pts: [at(230, 280), at(260 + w * 0.7, HIGH - 170), at(260 + w + 30, HIGH - 110 - 40), at(260 + w + 700, HIGH - 136)] }, { name: "high slot", pts: [at(230, 230), at(260 + w + 30, over), at(260 + w + 443, 150), at(260 + w + 760, 420)] }]); }
  // 8 The braid: three ways that cross, chosen twice.
  { const L = X ? 1000 : 950, th = 44;
    const pts: [number, number][][] = [[], [], []];
    for (const j of [0, 1]) {
      const s = x + 260 + j * (L + (X ? 300 : 340)), a = 330, floor = 800, r = X ? 96 : 134;
      add(s, a, L, th, "tb", j ? ORANGE : CYAN); add(s, floor - r - 60, L, 60, "tb", j ? ORANGE : CYAN); add(s, floor, L, HIGH + 40 - floor, "t", j ? ORANGE : CYAN);
      const gx = s + L * 0.5, ho = X ? 118 : 150, c = j ? a + th + ho / 2 + 10 : floor - r - 60 - ho / 2 - 10;
      add(gx, a + th, 40, Math.max(0, c - ho / 2 - a - th), "b", j ? ORANGE : CYAN); add(gx, c + ho / 2, 40, floor - r - 60 - c - ho / 2, "t", j ? ORANGE : CYAN);
      add(gx, 200, 46, a - 200, "t", j ? ORANGE : CYAN);
      pts[0]!.push([s - 40, floor - r / 2], [s + 60, floor - 26], [s + L, floor - 26]); pts[1]!.push([s - 40, 540], [gx + 20, c], [s + L, 540]); pts[2]!.push([s - 40, 220], [gx + 23, 105], [s + L, 220]);
    }
    part("The braid", 260 + 2 * L + (X ? 300 : 340) + 240, "Choose again, at speed", [{ name: "under", pts: pts[0]! }, { name: "through the middle", pts: pts[1]! }, { name: "over", pts: pts[2]! }]); }
  // 9 Run in: long lit decks to keep a chain alive to the line.
  { const n = X ? 4 : 3, w = X ? 260 : 360, gap = X ? 230 : 200, pts: [number, number][] = [], safe: [number, number][] = [];
    for (let i = 0; i < n; i++) { const px = x + 140 + i * (w + gap), y = 700 - (i % 2) * (X ? 90 : 50); add(px, y, w, HIGH + 40 - y, "t", ORANGE); pts.push([px + 60, y - 26], [px + w - 40, y - 26]); safe.push([px + w / 2, y - 210]); }
    part("Run in", 140 + n * (w + gap) + 260, "Keep the chain to the line", [{ name: "skim the decks", pts }, { name: "stay high", pts: safe }]); }
  return { level, base: X ? 229 : 201, len: x, solids, parts };
}

export interface S { t: number; x: number; y: number; vx: number; vy: number; a: number; w: number; e: number; gain: number; chain: number; crashes: number; skims: number; rolls: number; hold: number; safe: number; hit: number; hitKind: number; wayI: number; touch: number; scrapes: number; dive: number; powers: number; why: number }
export const start = (c: Course): S => ({ t: 0, x: 60, y: 430, vx: c.base * 0.6, vy: 0, a: 0, w: 0, e: 0, gain: 0, chain: 0, crashes: 0, skims: 0, rolls: 0, hold: 0, safe: 0, hit: -9, hitKind: 0, wayI: 0, touch: -9, scrapes: 0, dive: 0, powers: 0, why: 0 });
let who_power = true, who_skim = true;
export const setSkim = (on: boolean) => { who_skim = on; };
/** The brief's own rule, without the power skim, to compare. */
export const setPower = (on: boolean) => { who_power = on; };
/** Moves: 0 none, 1 left engine, 2 right engine, 3 both. */
export function stepShip(c: Course, near: (x: number) => Solid[], line: (x: number) => number, s: S, act: number): void {
  s.t += DT; s.e = act;
  if (s.hold > 0) {
    s.hold -= DT; s.vx = 0; s.vy = 0; s.a = Math.atan2(Math.sin(s.a), Math.cos(s.a)) * 0.9; s.w = 0;
    // It is carried to the middle of the way it was on, as the game does today, and starts again from there.
    s.y += (line(s.x) - s.y) * Math.min(1, DT * 7);
    if (s.hold <= 0) { s.safe = 0.9; s.vx = c.base * 0.35; }
    return;
  }
  if (s.safe > 0) s.safe -= DT;
  const L = act & 1 ? 1 : 0, Rr = act & 2 ? 1 : 0, sin = Math.sin(s.a), cos = Math.cos(s.a), push = (P.lift * (L + Rr)) / 2;
  // Turning: one engine tips it away from itself; both together bring it level, but only within 70 degrees of level.
  const wrapped = Math.atan2(sin, cos);
  s.w += (L - Rr) * P.turn * DT;
  if (L && Rr && Math.abs(wrapped) < P.free) s.w += (-P.right * wrapped - P.rightDrag * s.w) * DT;
  else if (L && Rr) s.w += (-6 * s.w) * DT;
  else s.w -= s.w * P.spinDrag * (L || Rr ? 0.35 : 0.5) * DT;
  s.w = Math.max(-9.5, Math.min(9.5, s.w));
  const was = s.a; s.a += s.w * DT;
  if (Math.floor((s.a + Math.PI) / 6.28318) !== Math.floor((was + Math.PI) / 6.28318)) s.rolls++;
  s.vy += (P.g - push * cos) * DT;
  s.vy = Math.max(-P.rise, Math.min(push > 0 && cos < -0.3 ? P.fall * 1.5 : P.fall, s.vy));
  // Pace: the base, a little more the lower you fly, a little for leaning on the engines, and what skims have given.
  s.gain = Math.max(0, s.gain * (1 - P.fade * DT));
  const want = c.base * (1 + P.tall * ((s.y / HIGH) * 2 - 1)) + s.gain + (push > 0 ? P.lean * sin * (L + Rr) / 2 : 0);
  s.vx += (want - s.vx) * Math.min(1, DT / P.back);
  // The deepest it has driven down in the last moment: only the engines, upside down, push it past its own falling speed.
  s.dive = Math.max(s.vy, s.dive - 330 * DT);
  s.x += s.vx * DT; s.y += s.vy * DT;
  if (s.y < R) { s.y = R; s.vy = Math.max(0, s.vy); }
  if (s.y > HIGH - R) { s.y = HIGH - R; if (s.safe <= 0) { s.why = 4; return crash(s); } s.vy = -120; }
  for (const q of near(s.x)) {
    const cx = Math.max(q.x, Math.min(q.x + q.w, s.x)), cy = Math.max(q.y, Math.min(q.y + q.h, s.y)), dx = s.x - cx, dy = s.y - cy;
    if (dx * dx + dy * dy >= R * R) continue;
    const top = s.y < q.y + 4 && s.x > q.x - 9, under = s.y > q.y + q.h - 4 && s.x > q.x - 9;
    if (s.safe > 0) { if (top) { s.y = q.y - R; s.vy = Math.min(s.vy, 0); } else if (under) { s.y = q.y + q.h + R; s.vy = Math.max(0, s.vy); } continue; }
    if ((top && q.lit.includes("t")) || (under && q.lit.includes("b"))) {
      const n = top ? 1 : -1, into = s.vy * n, tilt = Math.cos(s.a) * n; // belly first: its underside faces the surface
      if (into <= 0) { s.y = top ? q.y - R : q.y + q.h + R; continue; }
      if (tilt > Math.cos(P.flat) && into < P.shallow * Math.max(120, s.vx)) {
        s.y = top ? q.y - R : q.y + q.h + R;
        s.vy = -n * Math.max(70, into * 0.8);
        // One landing is one skim: it must have been clear of every surface for a moment, or a long floor would be a buzz of tiny hops.
        const clear = s.t - s.touch > P.clear; s.touch = s.t;
        if (!clear) s.gain = Math.max(0, s.gain - 1.2);
        else if (into > 34) { const far = s.t - s.hit > 2.2; s.chain = far ? 1 : Math.min(5, s.chain + 1); const was = s.gain; if (who_power && s.dive > P.dive && top) { s.gain = Math.min(P.powerMax, s.gain + P.power); s.powers++; s.dive = 0; s.hitKind = 4; } else { s.gain = Math.max(s.gain, Math.min(P.skimMax, s.gain + (who_skim ? P.skim[s.chain - 1]! : 0))); s.hitKind = 1; } s.vx += s.gain - was; s.skims++; s.hit = s.t; }
        continue;
      }
      // Between a skim and a crash: it scrapes along, loses what the chain had given, and flies on.
      if (tilt > Math.cos(P.rough) && into < P.steep * Math.max(120, s.vx)) {
        s.y = top ? q.y - R : q.y + q.h + R; s.vy = -n * Math.max(60, into * 0.4); s.a *= 0.6; s.w *= 0.3;
        if (s.t - s.touch > 0.2) { s.scrapes++; s.gain *= 0.4; s.vx *= 0.85; s.chain = 0; s.hit = s.t; s.hitKind = 3; }
        s.touch = s.t; continue;
      }
    }
    s.why = top ? 1 : under ? 2 : 3;
    return crash(s);
  }
}
function crash(s: S) { s.hold = P.hold[Math.min(P.hold.length - 1, s.crashes)]!; s.crashes++; s.gain = 0; s.chain = 0; s.vx = 0; s.vy = 0; s.hit = s.t; s.hitKind = 2; }

export function nearOf(c: Course) {
  const B = 100, bins = new Map<number, Solid[]>();
  for (const q of c.solids) for (let b = Math.floor((q.x - 30) / B); b <= Math.floor((q.x + q.w + 30) / B); b++) (bins.get(b) ?? bins.set(b, []).get(b)!).push(q);
  const none: Solid[] = [];
  return (x: number) => bins.get(Math.floor(x / B)) ?? none;
}
/** The line a player means to fly, by the way they take in each part (index into its ways). */
export function guide(c: Course, take: number[]): (x: number) => number {
  const p: [number, number][] = [[0, 430], ...c.parts.flatMap((q, i) => q.ways[Math.min(q.ways.length - 1, take[i]!)]!.pts), [c.len + 900, 500]];
  p.sort((a, b) => a[0] - b[0]);
  return (x) => { let i = 1; while (i < p.length - 1 && p[i]![0] < x) i++; const a = p[i - 1]!, b = p[i]!, k = Math.max(0, Math.min(1, (x - a[0]) / Math.max(1, b[0] - a[0]))); return a[1] + (b[1] - a[1]) * k; };
}
export function sim(c: Course, who: Who): Sim<S> {
  const near = nearOf(c), line = guide(c, who.take as number[]);
  const G = new Float32Array(Math.ceil(c.len + 900)); for (let i = 0; i < G.length; i++) G[i] = line(i);
  return {
    /** The one move that is planned whole: lean over, drive down, roll on round, catch it and skim. */
    trick(s) {
      if (!who.tricks || !who_power || s.hold > 0 || s.safe > 0 || Math.abs(Math.atan2(Math.sin(s.a), Math.cos(s.a))) > 0.5) return null;
      if (G[Math.min(G.length - 1, Math.round(s.x + 440))]! - s.y < 260) return null;
      let top = 0, seq: number[] | null = null;
      const fits = new Map<string, number>();
      for (let a = 14; a <= 24; a += 2) for (let b = 12; b <= 27; b += 3) for (let d = 16; d <= 30; d += 2) for (const e of [0, 5]) for (const f of [2, 5, 8]) {
        const q = { ...s }, path: number[] = [], was = s.crashes;
        for (const [m, n] of [[1, a], [3, b], [1, d], [0, e], [2, f], [3, 26]] as const) for (let i = 0; i < n && !(q.powers > s.powers && path.length > 200) && q.crashes === was; i++) { stepShip(c, near, line, q, m); path.push(m); if (q.powers > s.powers) i = n; }
        if (q.crashes > was || q.powers === s.powers) continue;
        const id = `${a},${b},${d}`, k = (fits.get(id) ?? 0) + 1; fits.set(id, k);
        const w = 1000 + k * 60 - (q.x - s.x) + q.gain * 2 - Math.abs(q.a % 6.28318) * 20; if (w > top) { top = w; seq = path.slice(0, a + b + d); }
      }
      return top > 860 ? seq : null; // only when several ways of catching it work
    },
    acts: () => who.acts as number[],
    step: (s, a) => stepShip(c, near, line, s, a),
    clone: (s) => ({ ...s }),
    done: (s) => s.x >= c.len,
    key: (s) => { const a = ((s.a % 6.28318) + 6.28318) % 6.28318; return ((((Math.floor(s.y / 7) * 97 + Math.floor(s.vy / 40) + 40) * 61 + Math.floor(a / 0.35)) * 41 + Math.floor(s.w / 1.2) + 14) * 7 + Math.min(6, s.crashes % 7)) ; },
    worth(s) {
      const a = Math.atan2(Math.sin(s.a), Math.cos(s.a));
      let w = s.x + s.gain * (who.greed as number) - s.crashes * 900 - Math.max(0, Math.abs(s.y - G[Math.max(0, Math.min(G.length - 1, Math.round(s.x + 60)))]!) - 14) * 0.5;
      if (Math.abs(a) > (who.maxLean as number)) w -= 700;
      if (!who.rolls) w -= Math.abs(a) * 10;
      if (who.margin) for (const q of near(s.x)) { const cx = Math.max(q.x, Math.min(q.x + q.w, s.x)), cy = Math.max(q.y, Math.min(q.y + q.h, s.y)), d = Math.hypot(s.x - cx, s.y - cy) - R; const face = Math.abs(s.x - cx) < 1 && q.lit !== ""; if (d < who.margin) w -= ((who.margin as number) - d) * (face && who.greed >= 1.5 ? 0.15 : 1.8); }
      return w;
    },
  };
}
/** The four paper players. `take`: the way each chooses, part by part. */
export const PLAYERS: Record<string, Who> = {
  best: { id: "best", ahead: 1.9, beam: 260, grain: 5, commit: 4, slip: 0, lapse: 0, tricks: true, acts: [0, 1, 2, 3], maxLean: 9, rolls: true, greed: 5, margin: 5, take: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  master: { id: "master", ahead: 1.8, beam: 170, grain: 5, commit: 3, slip: 0.4, lapse: 0, tricks: true, acts: [0, 1, 2, 3], maxLean: 9, rolls: true, greed: 3, margin: 15, take: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  noroll: { id: "noroll", ahead: 1.9, beam: 260, grain: 5, commit: 4, slip: 0, lapse: 0, acts: [0, 1, 2, 3], maxLean: 1.1, rolls: true, greed: 5, margin: 5, take: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  noskim: { id: "noskim", ahead: 1.9, beam: 260, grain: 5, commit: 4, slip: 0, lapse: 0, tricks: true, acts: [0, 1, 2, 3], maxLean: 9, rolls: true, greed: 0, margin: 16, take: [0, 0, 0, 0, 0, 0, 0, 0, 0] },
  wide: { id: "wide", ahead: 1.9, beam: 260, grain: 5, commit: 4, slip: 0, lapse: 0, tricks: true, acts: [0, 1, 2, 3], maxLean: 9, rolls: true, greed: 5, margin: 5, take: [0, 1, 1, 0, 2, 0, 1, 2, 1] },
  good: { id: "good", ahead: 1.35, beam: 100, grain: 6, commit: 3, slip: 0.7, lapse: 0.004, acts: [0, 1, 2, 3], maxLean: 1.0, rolls: false, greed: 1.5, margin: 20, take: [0, 0, 1, 0, 1, 0, 1, 1, 0] },
  beginner: { id: "beginner", ahead: 1.05, beam: 24, grain: 8, commit: 3, slip: 3.8, lapse: 0.035, acts: [0, 3], maxLean: 0.6, rolls: false, greed: 0, margin: 32, take: [0, 1, 1, 0, 2, 0, 1, 2, 1] },
};
