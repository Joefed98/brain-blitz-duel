// title: Landing Lights (mockup)
// captions: {"start": "Night airfield in fog, wet tarmac, lit runways. The thumb drags; the line's end leads it by 42 px so the plane stays in view.", "play-a": "A low-fuel plane (amber ring draining) gets its path first; orange touches down, landing lights on the runway, +1.", "play-b": "Last 8 s: two planes converge and the red Too close rings glow. Redraw one.", "win": "75 s survived: dawn lifts the fog, every runway light sweeps, the apron is full.", "loss": "Two planes touch: fire glow, smoke, crash crews racing in with red and blue lights.", "reveal": "The whole run's traffic: every landing path, the two low-fuel landings ringed, close calls marked.", "easy": "Easy: 2 runways, slow planes, at most 4 in the air, no low-fuel planes.", "normal": "Normal: 3 runways, up to 6 planes, a low-fuel plane now and then.", "hard": "Hard: 3 runways, up to 8 planes, fast jets with streaks; low-fuel planes come shorter.", "expert": "Expert: 4 runways and a helipad, up to 10, jets and helicopters; a nearly empty tank.", "clip": "8 s: the low-fuel orange flies in and lands for +2; cyan gets a path; lime's line meets it, the ring warns, lime is redrawn."}
// Landing Lights, drawn for the arcade frame (Attention). Round 3: a cinematic night airfield (wet tarmac, fog, bloom and
// reflections on every light, approach-light strobes, landing-light cones) and one new layer, the low-fuel priority plane.
// colours (each colour also has its own shape, so colour is never the only cue), planes as clear coloured silhouettes,
// and the paths you draw as dotted lines. Planes keep arriving at the screen's edges (a coloured tab warns 2 s ahead).
// Drag from a plane to draw its path; end it on the runway of its colour and it lands. Two planes inside the warning
// distance show a red dashed ring; two planes touching end the run. The round is 75 s.
// Everything is placed from the field's width and height and the kit's seeded rng: nothing random per run.

const COLS = [
  { n: "Orange", c: "#ff8a3d", sym: "circle" },
  { n: "Cyan", c: "#3fdcff", sym: "tri" },
  { n: "Lime", c: "#8cf060", sym: "square" },
  { n: "Violet", c: "#c58bff", sym: "diamond" },
];
const WARN = "#ff5a6e";
const L_LV = {
  easy: { nm: "Easy", rws: 2, n: 3, goal: 18, jets: 0, heli: 0 },
  normal: { nm: "Normal", rws: 3, n: 5, goal: 26, jets: 0, heli: 0 },
  hard: { nm: "Hard", rws: 3, n: 7, goal: 32, jets: 2, heli: 0 },
  expert: { nm: "Expert", rws: 4, n: 8, goal: 38, jets: 2, heli: 2 },
};
// runways: threshold (u, v as shares of the field), heading in degrees (0 = east, 90 = south), length as a share of width
const RWYS = [
  { c: 0, u: 0.22, v: 0.34, ang: 0, len: 0.44 },
  { c: 1, u: 0.76, v: 0.5, ang: 90, len: 0.3 },
  { c: 2, u: 0.3, v: 0.86, ang: 0, len: 0.44 },
  { c: 3, u: 0.78, v: 0.15, ang: 180, len: 0.4 },
];
const HELIPAD = [0.13, 0.62];
const APRON = [0.46, 0.6];
const PLANE = "M15 0C15 -1.5 13.6 -2.3 11 -2.3L4 -2.3L-3 -12.5L-6.8 -12.5L-3.4 -2.3L-10 -2.3L-13 -6.6L-15.6 -6.6L-14 0L-15.6 6.6L-13 6.6L-10 2.3L-3.4 2.3L-6.8 12.5L-3 12.5L4 2.3L11 2.3C13.6 2.3 15 1.5 15 0Z";
const JET = "M18 0C18 -1.3 16.4 -1.9 13.5 -1.9L5 -1.9L-6.5 -11.5L-9.6 -11.5L-3.4 -1.9L-11.5 -1.9L-15.5 -6.2L-17.6 -6.2L-15.6 0L-17.6 6.2L-15.5 6.2L-11.5 1.9L-3.4 1.9L-9.6 11.5L-6.5 11.5L5 1.9L13.5 1.9C16.4 1.9 18 1.3 18 0Z";
let UID = 0;

/* ───────── geometry: smooth routes and positions along them ───────── */
function smooth(P) {
  if (P.length < 3) return P.slice();
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 12; k++) {
      const t = k / 12, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
function track(P) {
  const d = smooth(P), cum = [0];
  for (let i = 1; i < d.length; i++) cum.push(cum[i - 1] + Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]));
  return { d, cum, len: cum[cum.length - 1] };
}
function posOn(T, dist) {
  const { d, cum } = T;
  if (dist <= 0) { const a = Math.atan2(d[1][1] - d[0][1], d[1][0] - d[0][0]); return { x: d[0][0] + Math.cos(a) * dist, y: d[0][1] + Math.sin(a) * dist, a }; }
  let i = 1;
  while (i < cum.length - 1 && cum[i] < dist) i++;
  const f = clamp((dist - cum[i - 1]) / Math.max(0.001, cum[i] - cum[i - 1]), 0, 1);
  const a = Math.atan2(d[i][1] - d[i - 1][1], d[i][0] - d[i - 1][0]);
  if (dist > T.len) return { x: d[d.length - 1][0] + Math.cos(a) * (dist - T.len), y: d[d.length - 1][1] + Math.sin(a) * (dist - T.len), a };
  return { x: lerp(d[i - 1][0], d[i][0], f), y: lerp(d[i - 1][1], d[i][1], f), a };
}
// the remaining part of a track, from `dist` to the end (what the dotted path shows ahead of the plane)
function ahead(T, dist, upto) {
  const end = upto == null ? T.len : upto;
  const p = posOn(T, dist), pts = [[p.x, p.y]];
  for (let i = 0; i < T.d.length; i++) if (T.cum[i] > dist && T.cum[i] <= end) pts.push(T.d[i]);
  if (upto != null && upto < T.len) { const q = posOn(T, upto); pts.push([q.x, q.y]); }
  return pts;
}
function geo(w, hh, lv) {
  const k = clamp(w / 374, 0.9, 1.1) * 1.28;
  const rws = RWYS.slice(0, L_LV[lv].rws).map((r) => {
    const a = (r.ang * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
    const x = r.u * w, y = r.v * hh, L = r.len * w;
    return { ...r, x, y, dx, dy, L, a: r.ang, ap: [x - dx * 40 * k, y - dy * 40 * k], end: [x + dx * L, y + dy * L], W: 24 * k };
  });
  return { w, h: hh, k, rws, lv, heli: L_LV[lv].heli ? [HELIPAD[0] * w, HELIPAD[1] * hh] : null };
}
const P2 = (G, u, v) => [u * G.w, v * G.h];
// a route that ends on runway r: the points given, then the runway's approach point and threshold
const toRw = (G, r, pts) => [...pts, G.rws[r].ap, [G.rws[r].x, G.rws[r].y]];

/* ───────── scenes ───────── */
// a plane: { c, kind ("prop"|"jet"|"heli"), x, y, a, path (points ahead, dotted) | null, drawing (finger at path end),
//            roll (0..1 along its runway after touchdown) , warn, hit, rw }
function placeOn(G, c, route, frac, opts = {}) {
  const T = track(route), p = posOn(T, T.len * frac);
  return { c, kind: opts.kind || "prop", x: p.x, y: p.y, a: p.a, path: opts.free ? null : ahead(T, T.len * frac), ...opts };
}
// a gentle bend between an edge and a target, so drawn paths look like a player's, not a scribble
function bend(G, e, t, rnd) {
  const dx = t[0] - e[0], dy = t[1] - e[1], f = (rnd() - 0.5) * 0.5;
  return [clamp(e[0] + dx * 0.5 - dy * f, 0.1 * G.w, 0.9 * G.w), clamp(e[1] + dy * 0.5 + dx * f, 0.12 * G.h, 0.9 * G.h)];
}
function edgePoint(G, rnd) {
  const side = Math.floor(rnd() * 4), f = 0.12 + rnd() * 0.76;
  return side === 0 ? [f * G.w, -14] : side === 1 ? [G.w + 14, f * G.h] : side === 2 ? [f * G.w, G.h + 14] : [-14, f * G.h];
}
// seeded traffic: n planes away from each other, from `keep` and from the pills row
function traffic(G, seed, n, opts = {}) {
  const rnd = rng(seed), out = [], keep = opts.keep || [];
  const L = L_LV[G.lv];
  let jets = opts.jets ?? L.jets, heli = opts.heli ?? L.heli, tries = 0;
  while (out.length < n && tries++ < 900) {
    const kind = heli > 0 ? "heli" : jets > 0 ? "jet" : "prop";
    const r = Math.floor(rnd() * G.rws.length);
    const e = edgePoint(G, rnd), tgt = kind === "heli" ? G.heli : G.rws[r].ap, mid = bend(G, e, tgt, rnd);
    let pl;
    if (kind === "heli") {
      const T = track([e, mid, G.heli]), f = 0.3 + rnd() * 0.4, p = posOn(T, T.len * f);
      pl = { c: 4, kind, x: p.x, y: p.y, a: p.a, path: rnd() < 0.6 ? ahead(T, T.len * f) : null };
    } else {
      const free = rnd() < (opts.freeShare ?? 0.3);
      pl = free ? placeOn(G, r, [e, mid], 0.25 + rnd() * 0.4, { kind, free: true }) : placeOn(G, G.rws[r].c, toRw(G, r, [e, mid]), 0.2 + rnd() * 0.45, { kind, rw: r });
    }
    if (pl.x < 26 || pl.x > G.w - 26 || pl.y < 78 || pl.y > G.h - 28) continue;
    if ([...out, ...keep].some((q) => Math.hypot(q.x - pl.x, q.y - pl.y) < 66 * G.k)) continue;
    if (G.rws.some((rw) => Math.hypot(rw.x - pl.x, rw.y - pl.y) < 62 * G.k || Math.hypot(rw.ap[0] - pl.x, rw.ap[1] - pl.y) < 40 * G.k)) continue;
    if (kind === "heli") heli--; else if (kind === "jet") jets--;
    out.push(pl);
  }
  return out;
}

const S_INFO = {
  start: { lv: "normal", landed: 0, close: 0, timer: 1, secs: 75 },
  "play-a": { lv: "normal", landed: 7, close: 0, timer: 0.65, secs: 49 },
  "play-b": { lv: "normal", landed: 21, close: 1, timer: 8 / 75, secs: 8 },
  win: { lv: "normal", landed: 28, close: 2, timer: 0, secs: 0 },
  loss: { lv: "normal", landed: 15, close: 1, timer: 27 / 75, secs: 27 },
  reveal: { lv: "normal", landed: 28, close: 2, timer: 0, secs: 0 },
  easy: { lv: "easy", landed: 5, close: 0, timer: 0.7, secs: 52 },
  normal: { lv: "normal", landed: 9, close: 0, timer: 0.6, secs: 45 },
  hard: { lv: "hard", landed: 14, close: 1, timer: 0.5, secs: 37 },
  expert: { lv: "expert", landed: 17, close: 1, timer: 0.45, secs: 34 },
  clip: { lv: "normal", landed: 11, close: 0, timer: 0.52, secs: 39 },
};

function buildScene(state, w, hh, t) {
  const I = S_INFO[state] || S_INFO["play-a"];
  const G = geo(w, hh, I.lv);
  const S = { G, I, planes: [], marks: [], juice: [], landing: [], hint: null, sweep: 0, fin: null, beam: 0.6, t: 0.37 };
  const k = G.k;
  if (state === "start") {
    const a = placeOn(G, 0, toRw(G, 0, [P2(G, -0.04, 0.6), P2(G, 0.2, 0.55)]), 0.24, { free: true, rw: 0 });
    const b = placeOn(G, 1, [P2(G, 1.04, 0.24), P2(G, 0.5, 0.26)], 0.17, { free: true });
    // the hint: a finger drags a dotted path from the orange plane to its runway
    const T = track(toRw(G, 0, [[a.x, a.y], P2(G, 0.12, 0.47), P2(G, 0.05, 0.38)]));
    a.path = ahead(T, 0, T.len * 0.78); a.drawing = true;
    S.planes = [a, b];
    S.marks = [{ c: 2, at: P2(G, 0.62, 1), side: 2 }];
    S.hint = { x: w / 2, y: hh * 0.69 };
    S.grabRings = true;
  } else if (state === "play-a") {
    const land = { c: 0, kind: "prop", rw: 0, roll: 0.32 };
    const d = placeOn(G, 1, [P2(G, 1.04, 0.3), P2(G, 0.7, 0.22)], 0.42, { free: true });
    const T = track(toRw(G, 1, [[d.x, d.y], P2(G, 0.6, 0.24), P2(G, 0.62, 0.36)]));
    d.path = ahead(T, 0, T.len * 0.62); d.drawing = true; d.fuel = 0.3;
    const keep = [d, { x: G.rws[0].x + G.rws[0].L * 0.32, y: G.rws[0].y }];
    S.planes = [land, d, ...traffic(G, 412, 3, { keep, freeShare: 0.25 })];
    S.marks = [{ c: 2, at: P2(G, 0, 0.74), side: 3 }];
    S.juice.push({ txt: "+1", x: G.rws[0].x + G.rws[0].L * 0.32, y: G.rws[0].y - 30, col: "#ffd2b0", size: 24, glow: "rgb(255 140 60 / 0.7)" });
  } else if (state === "play-b") {
    // two planes converging in the open: the red warning ring
    const p = placeOn(G, 2, toRw(G, 2, [P2(G, 1.04, 0.62), P2(G, 0.66, 0.68), P2(G, 0.3, 0.74)]), 0.2, { rw: 2 });
    const q = placeOn(G, 1, [P2(G, 0.5, -0.04), P2(G, 0.56, 0.4), P2(G, 0.66, 0.62)], 0.64, { free: true });
    p.warn = q.warn = true;
    const keep = [p, q];
    S.planes = [p, q, ...traffic(G, 77, 4, { keep, freeShare: 0.2 })];
    S.warn = [[p, q]];
    S.marks = [{ c: 0, at: P2(G, 0, 0.46), side: 3 }];
    S.juice.push({ txt: "Too close", x: (p.x + q.x) / 2, y: Math.min(p.y, q.y) - 40, col: "#ffc2ca", size: 19 });
  } else if (state === "win") {
    S.sweep = 1;
    S.fin = "win";
    S.planes = [{ c: 0, kind: "prop", rw: 0, roll: 0.78 }, { c: 2, kind: "prop", rw: 2, roll: 0.62 }, { c: 1, kind: "prop", rw: 1, roll: 0.9 }];
    S.parked = 7;
  } else if (state === "loss") {
    S.fin = "loss";
    const mx = 0.44 * w, my = 0.48 * hh;
    const p = { c: 2, kind: "prop", x: mx - 11 * k, y: my + 4, a: 0.12, hit: true };
    const q = { c: 0, kind: "prop", x: mx + 10 * k, y: my - 6, a: Math.PI - 0.5, hit: true };
    const Tq = track(toRw(G, 0, [[q.x, q.y], P2(G, 0.3, 0.42), P2(G, 0.06, 0.36)]));
    const Tp = track(toRw(G, 2, [[p.x, p.y], P2(G, 0.74, 0.62), P2(G, 0.7, 0.78), P2(G, 0.4, 0.8)]));
    q.path = ahead(Tq, 0); p.path = ahead(Tp, 0);
    S.planes = [p, q, ...traffic(G, 913, 4, { keep: [p, q], freeShare: 0.2 })];
    S.hit = [mx, my];
    S.juice.push({ txt: "Contact", x: mx, y: my - 56, col: "#ffd0d6", size: 20 });
  } else if (state === "reveal") {
    S.reveal = true;
  } else if (state === "clip") {
    return clipScene(S, t);
  } else {
    // level pictures: mid-round traffic
    const L = L_LV[I.lv];
    const keep = [];
    const land = { c: 1, kind: "prop", rw: 1, roll: 0.4 };
    S.planes = [land, ...traffic(G, { easy: 21, normal: 33, hard: 51, expert: 71 }[I.lv], L.n, { keep })];
    // a low-fuel plane from Normal up (one at a time; Expert's is nearly empty)
    if (I.lv !== "easy") { const pf = S.planes.find((p, i) => i > 1 && p.kind === "prop" && p.y > 140); if (pf) pf.fuel = { normal: 0.62, hard: 0.42, expert: 0.2 }[I.lv]; }
    S.marks = I.lv === "easy" ? [{ c: 0, at: P2(G, 1, 0.7), side: 1 }] : I.lv === "normal" ? [{ c: 2, at: P2(G, 0, 0.7), side: 3 }, { c: 1, at: P2(G, 1, 0.84), side: 1 }]
      : I.lv === "hard" ? [{ c: 0, at: P2(G, 1, 0.72), side: 1 }, { c: 2, at: P2(G, 0, 0.5), side: 3 }]
      : [{ c: 3, at: P2(G, 1, 0.42), side: 1 }, { c: 0, at: P2(G, 0.55, 1), side: 2 }, { c: 4, at: P2(G, 0, 0.82), side: 3 }];
  }
  return S;
}

/* ───────── the clip: 8 s of real play ─────────
   Orange flies its drawn path in and lands; cyan arrives at the right and a path is drawn for it; lime comes in on a
   line that meets cyan's path, the red ring warns, the player redraws lime round behind; orange touches down, +1. */
const WARN_D = 84; // warning distance at k = 1 (the two red rings meet)
function clipPlan(G) {
  const v = 30 * G.k;
  // cyan: arrives from the top, straight; its path is drawn 0.6..1.4 s
  const bE = P2(G, 0.36, -0.03), bn = Math.hypot(0.3, 0.95), bDir = [0.3 / bn, 0.95 / bn];
  const bT0 = 1.4;
  const bAt = (tt) => [bE[0] + bDir[0] * v * tt, bE[1] + bDir[1] * v * tt];
  const bP = bAt(bT0);
  const M = P2(G, 0.5, 0.21);
  const B2 = track(toRw(G, 1, [bP, [bP[0] + bDir[0] * 14, bP[1] + bDir[1] * 14], M, P2(G, 0.64, 0.33)]));
  let dM = 0, best = 1e9;
  for (let i = 0; i < B2.d.length; i++) { const dd = Math.hypot(B2.d[i][0] - M[0], B2.d[i][1] - M[1]); if (dd < best) { best = dd; dM = B2.cum[i]; } }
  const tM = bT0 + dM / v;
  const bPos = (tt) => (tt < bT0 ? bAt(tt) : (({ x, y }) => [x, y])(posOn(B2, v * (tt - bT0))));
  // lime: a straight line in from the right that would meet cyan at M
  const ca = Math.atan2(0.08, -1), cDir = [Math.cos(ca), Math.sin(ca)];
  const cAt = (tt) => [M[0] + cDir[0] * v * (tt - tM), M[1] + cDir[1] * v * (tt - tM)];
  // the ring shows when they come inside the warning distance; the redraw follows
  let tw = 0;
  for (let tt = 0; tt < tM; tt += 0.02) { const [x1, y1] = bPos(tt), [x2, y2] = cAt(tt); if (x2 < G.w && Math.hypot(x1 - x2, y1 - y2) < WARN_D * G.k) { tw = tt; break; } }
  const cR = tM - 1.45, dStart = Math.max(tw + 0.1, cR - 0.45);
  const cP = cAt(cR);
  const C2 = track(toRw(G, 2, [cP, [cP[0] - 8 * G.k, cP[1] - 16 * G.k], [cP[0] + 2 * G.k, cP[1] - 46 * G.k], [cP[0] + 30 * G.k, cP[1] - 70 * G.k], P2(G, 0.88, 0.1), P2(G, 0.96, 0.34), P2(G, 0.94, 0.7), P2(G, 0.62, 0.95), P2(G, 0.12, 0.95)]));
  // orange: already on its drawn path, lands at 6.0 s
  const A = track(toRw(G, 0, [P2(G, -0.05, 0.02), P2(G, 0.06, 0.18)]));
  const vA = A.len / 6.0;
  return { v, bAt, bDir, B2, bT0, tM, cAt, ca, C2, cR, dStart, tw, A, vA, M };
}
function clipScene(S, t) {
  const G = S.G, P = clipPlan(G), k = G.k;
  const planes = [];
  // orange
  if (t < 6.0) { const p = posOn(P.A, P.vA * t); planes.push({ c: 0, kind: "prop", x: p.x, y: p.y, a: p.a, path: ahead(P.A, P.vA * t), rw: 0, fuel: lerp(0.34, 0.1, t / 6) }); }
  else planes.push({ c: 0, kind: "prop", rw: 0, roll: clamp((t - 6.0) / 2.2, 0, 1) * 0.9, fade: clamp((t - 7.4) / 0.6, 0, 1) });
  // cyan
  let b;
  if (t < P.bT0) {
    const [x, y] = P.bAt(t);
    b = { c: 1, kind: "prop", x, y, a: Math.atan2(P.bDir[1], P.bDir[0]), path: null };
    if (t > 0.6) {
      const f = span(t, 0.6, P.bT0);
      const T = track(toRw(G, 1, [[x, y], ...P.B2.d.filter((_, i) => i % 12 === 0).slice(2)]));
      b.path = ahead(T, 0, T.len * f); b.drawing = f < 0.999;
    }
  } else { const d = P.v * (t - P.bT0), p = posOn(P.B2, d); b = { c: 1, kind: "prop", x: p.x, y: p.y, a: p.a, path: ahead(P.B2, d), rw: 1 }; }
  planes.push(b);
  // lime: enters on the right at ~1.4 s
  let c = null;
  const dStart = P.dStart;
  if (t < P.cR) {
    const [x, y] = P.cAt(t);
    if (x < G.w + 20) {
      c = { c: 2, kind: "prop", x, y, a: P.ca, path: null };
      if (t > dStart) {
        const f = span(t, dStart, P.cR);
        const T = track([[x, y], ...P.C2.d.filter((_, i) => i % 12 === 0).slice(1)]);
        c.path = ahead(T, 0, T.len * f * 0.6); c.drawing = true;
      }
    }
  } else { const d = P.v * (t - P.cR), p = posOn(P.C2, d); c = { c: 2, kind: "prop", x: p.x, y: p.y, a: p.a, path: ahead(P.C2, d), rw: 2 }; }
  if (c) planes.push(c);
  S.planes = planes;
  // the warning ring: shown while cyan and lime are inside the warning distance
  if (c) {
    const dd = Math.hypot(b.x - c.x, b.y - c.y);
    S.clipDist = dd;
    if (dd < WARN_D * k) { b.warn = c.warn = true; S.warn = [[b, c]]; S.juice.push({ txt: "Too close", x: (b.x + c.x) / 2, y: Math.min(b.y, c.y) - 40, col: "#ffc2ca", size: 19 }); }
  }
  // arrival tab for lime before it shows
  if (t > 6.05 && t < 7.6) S.juice.push({ txt: "+2 Priority", x: G.rws[0].x + G.rws[0].L * 0.4, y: G.rws[0].y - 34 - (t - 6) * 6, col: "#ffd08a", size: 22, glow: "rgb(255 160 60 / 0.7)" });
  S.t = t;
  S.I = { ...S.I, landed: t >= 6.05 ? 13 : 11, close: t >= 4.6 ? 1 : 0, timer: (39 - t) / 75, secs: Math.ceil(39 - t) };
  S.beam = t * 0.9;
  return S;
}

/* ───────── drawing: the cinematic night airfield (round 3) ─────────
   Wet tarmac under drifting fog. Every light is drawn three times: a soft bloom, a hard core, and a vertical streak below
   it where the wet ground reflects it. Runways keep their colour-plus-shape coding (the threshold bar, the approach
   lights and the symbol are in the runway's colour; the symbol is also on each plane's back). */
const EDGE = "#ffe2a8", TAXI_E = "#4f8dff", TAXI_C = "#5cf08a", END = "#ff4a4a";
function symbol(sym, r, fill, stroke) {
  const a = { fill, stroke: stroke || "none", "stroke-width": stroke ? 1.2 : 0 };
  if (sym === "circle") return s("circle", { r, ...a });
  if (sym === "tri") return s("path", { d: `M0 ${-r * 1.1}L${r * 1.05} ${r * 0.8}L${-r * 1.05} ${r * 0.8}Z`, ...a });
  if (sym === "square") return s("rect", { x: -r * 0.85, y: -r * 0.85, width: r * 1.7, height: r * 1.7, rx: 1, ...a });
  if (sym === "diamond") return s("path", { d: `M0 ${-r * 1.15}L${r * 1.15} 0L0 ${r * 1.15}L${-r * 1.15} 0Z`, ...a });
  return s("g");
}
const colOf = (c) => (c === 4 ? { c: "#f2f4ff", sym: "heli" } : COLS[c]);
// world position of a point given in a runway's own frame (along, across)
const rwPt = (r, al, ac) => [r.x + al * r.dx - ac * r.dy, r.y + al * r.dy + ac * r.dx];

function defs(u, t) {
  return s("defs", {},
    s("radialGradient", { id: `gd${u}`, cx: "52%", cy: "44%", r: "80%" }, s("stop", { offset: 0, "stop-color": "#0d1a26" }), s("stop", { offset: 0.6, "stop-color": "#08111b" }), s("stop", { offset: 1, "stop-color": "#03060b" })),
    s("radialGradient", { id: `vg${u}`, cx: "50%", cy: "50%", r: "72%" }, s("stop", { offset: 0.55, "stop-color": "#000", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.62 })),
    s("radialGradient", { id: `fg${u}` }, s("stop", { offset: 0, "stop-color": "#8fb0dc", "stop-opacity": 0.5 }), s("stop", { offset: 1, "stop-color": "#a9c4e6", "stop-opacity": 0 })),
    s("radialGradient", { id: `na${u}` }, s("stop", { offset: 0, "stop-color": "#ffb45e", "stop-opacity": 0.42 }), s("stop", { offset: 0.5, "stop-color": "#ff9a3e", "stop-opacity": 0.12 }), s("stop", { offset: 1, "stop-color": "#ff9a3e", "stop-opacity": 0 })),
    s("radialGradient", { id: `pool${u}` }, s("stop", { offset: 0, "stop-color": "#fff3d6", "stop-opacity": 0.32 }), s("stop", { offset: 1, "stop-color": "#fff3d6", "stop-opacity": 0 })),
    s("linearGradient", { id: `cone${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#fff6dc", "stop-opacity": 0.62 }), s("stop", { offset: 0.55, "stop-color": "#fff0c8", "stop-opacity": 0.16 }), s("stop", { offset: 1, "stop-color": "#fff0c8", "stop-opacity": 0 })),
    s("linearGradient", { id: `as${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#1b2330" }), s("stop", { offset: 0.42, "stop-color": "#242e3d" }), s("stop", { offset: 0.5, "stop-color": "#2c3849" }), s("stop", { offset: 0.58, "stop-color": "#222b39" }), s("stop", { offset: 1, "stop-color": "#151b26" })),
    s("linearGradient", { id: `sheen${u}`, x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0.2, "stop-color": "#bcd4ff", "stop-opacity": 0 }), s("stop", { offset: 0.45, "stop-color": "#bcd4ff", "stop-opacity": 0.07 }), s("stop", { offset: 0.7, "stop-color": "#bcd4ff", "stop-opacity": 0 })),
    s("linearGradient", { id: `hl${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.55 }), s("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.08 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.25 })),
    s("filter", { id: `bl${u}`, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 3 })),
    s("filter", { id: `b1${u}`, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 1.4 })),
    s("filter", { id: `bl8${u}`, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 8 })),
    s("filter", { id: `b20${u}`, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 22 })),
    s("filter", { id: `rf${u}`, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: "0.7 3.2" })),
    s("filter", { id: `nz${u}`, x: 0, y: 0, width: "100%", height: "100%" },
      s("feTurbulence", { type: "fractalNoise", baseFrequency: 0.85, numOctaves: 2, seed: 4 }),
      s("feColorMatrix", { values: "0 0 0 0 0.75  0 0 0 0 0.85  0 0 0 0 1  0 0 0 0.55 0" })),
    s("filter", { id: `gr${u}`, x: 0, y: 0, width: "100%", height: "100%" },
      s("feTurbulence", { type: "fractalNoise", baseFrequency: 0.012, numOctaves: 3, seed: 9 }),
      s("feColorMatrix", { values: "0 0 0 0 0.05  0 0 0 0 0.14  0 0 0 0 0.13  0 0 0 1.4 -0.45" })),
  );
}

// lights: a bloom, a hard core and a wet streak below; list of [x, y, r, colour, strength]
function lights(list, u, o = {}) {
  const refl = s("g", { filter: `url(#rf${u})`, opacity: o.wet ?? 0.55 }), glow = s("g", { filter: `url(#bl${u})` }), core = s("g");
  for (const [x, y, r, c, st = 1] of list) {
    if (st <= 0.02) continue;
    refl.append(s("ellipse", { cx: x, cy: y + r * 4.2, rx: r * 0.9, ry: r * 3.6, fill: c, opacity: 0.7 * st }));
    glow.append(s("circle", { cx: x, cy: y, r: r * 2.6, fill: c, opacity: 0.75 * st }));
    core.append(s("circle", { cx: x, cy: y, r, fill: c, opacity: Math.min(1, 0.5 + st) }), s("circle", { cx: x, cy: y, r: r * 0.5, fill: "#fff", opacity: 0.85 * st }));
  }
  return s("g", {}, refl, glow, core);
}

function drawGround(G, u, opts = {}) {
  const { w, h: hh } = G, t = opts.t ?? 0;
  const g = s("g");
  g.append(defs(u, t), s("rect", { width: w, height: hh, fill: `url(#gd${u})` }));
  // grass: big soft patches, then grain, then the wet moonlit sheen
  g.append(s("rect", { width: w, height: hh, filter: `url(#gr${u})`, opacity: 0.9 }));
  g.append(s("rect", { width: w, height: hh, filter: `url(#nz${u})`, opacity: 0.05 }));
  // the perimeter road with sodium lamps
  g.append(s("rect", { x: 9, y: 9, width: w - 18, height: hh - 18, rx: 18, fill: "none", stroke: "#121b26", "stroke-width": 6 }));
  const lamps = [];
  const per = 2 * (w + hh - 36), step = 58;
  for (let d = 20; d < per; d += step) {
    let x, y;
    const a = w - 18, b = hh - 18;
    if (d < a) [x, y] = [9 + d, 9]; else if (d < a + b) [x, y] = [w - 9, 9 + d - a]; else if (d < 2 * a + b) [x, y] = [w - 9 - (d - a - b), hh - 9]; else [x, y] = [9, hh - 9 - (d - 2 * a - b)];
    g.append(s("circle", { cx: x, cy: y, r: 16, fill: `url(#na${u})` }));
    lamps.push([x, y, 1.1, "#ffb45e", 0.7]);
  }
  // taxiways: dark asphalt, green centre lights, blue edge lights
  const [ax, ay] = [APRON[0] * w, APRON[1] * hh];
  const taxi = s("g", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
  const tl = [];
  for (const r of G.rws) {
    const [mx, my] = rwPt(r, r.L * 0.7, 0);
    const c1 = [(mx + ax) / 2, my];
    const d = `M${mx.toFixed(1)} ${my.toFixed(1)}Q${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${ax.toFixed(1)} ${ay.toFixed(1)}`;
    taxi.append(s("path", { d, stroke: "#0a0f16", "stroke-width": 13 * G.k }), s("path", { d, stroke: "#1a2230", "stroke-width": 10 * G.k }));
    for (let i = 1; i < 9; i++) {
      const f = i / 9, x = (1 - f) * (1 - f) * mx + 2 * (1 - f) * f * c1[0] + f * f * ax, y = (1 - f) * (1 - f) * my + 2 * (1 - f) * f * c1[1] + f * f * ay;
      tl.push([x, y, 0.9, TAXI_C, 0.75]);
    }
  }
  if (G.heli) taxi.append(s("path", { d: `M${G.heli[0]} ${G.heli[1]}L${ax} ${ay}`, stroke: "#1a2230", "stroke-width": 8 * G.k }));
  g.append(taxi);
  // the apron: concrete under two sodium floodlights, a puddle, parked planes, the terminal with lit windows
  const aw = 76 * G.k, ah = 44 * G.k;
  g.append(
    s("rect", { x: ax - aw / 2, y: ay - ah / 2, width: aw, height: ah, rx: 6, fill: "#1b2431", stroke: "#2a3648", "stroke-width": 1 }),
    s("ellipse", { cx: ax - aw * 0.28, cy: ay - ah * 0.1, rx: aw * 0.42, ry: ah * 0.75, fill: `url(#na${u})`, opacity: 1.1 }),
    s("ellipse", { cx: ax + aw * 0.3, cy: ay + ah * 0.15, rx: aw * 0.4, ry: ah * 0.7, fill: `url(#na${u})` }),
    s("ellipse", { cx: ax + aw * 0.12, cy: ay + ah * 0.28, rx: 11 * G.k, ry: 4 * G.k, fill: "#0b1119", opacity: 0.8 }),
    s("ellipse", { cx: ax + aw * 0.1, cy: ay + ah * 0.28, rx: 6 * G.k, ry: 1.6 * G.k, fill: "#ffcf8a", opacity: 0.45, filter: `url(#b1${u})` }),
  );
  const parked = opts.parked || 2;
  for (let i = 0; i < parked; i++) {
    const px = ax - aw / 2 + 11 * G.k + (i % 4) * 17 * G.k, py = ay - ah / 2 + 12 * G.k + Math.floor(i / 4) * 19 * G.k;
    g.append(s("path", { d: PLANE, transform: `translate(${(px + 2).toFixed(1)} ${(py + 3).toFixed(1)}) rotate(-90) scale(${0.44 * G.k})`, fill: "#000", opacity: 0.45 }),
      s("path", { d: PLANE, transform: `translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(-90) scale(${0.44 * G.k})`, fill: opts.lit ? "#f4ecdc" : "#8a95aa", opacity: 0.92 }));
  }
  const tbx = ax - aw / 2, tby = ay + ah / 2 + 5 * G.k, tbw = aw * 0.72, tbh = 12 * G.k;
  g.append(s("rect", { x: tbx, y: tby, width: tbw, height: tbh, rx: 2, fill: "#141b26", stroke: "#273246", "stroke-width": 1 }));
  const win = [];
  for (let x = tbx + 4; x < tbx + tbw - 3; x += 4.5) win.push(s("rect", { x, y: tby + 3, width: 2.6, height: tbh - 6, fill: "#ffcf7a", opacity: (Math.floor(x * 7) % 5) ? 0.75 : 0.15 }));
  g.append(s("g", {}, ...win), s("rect", { x: tbx, y: tby + tbh, width: tbw, height: 6, fill: "#ffcf7a", opacity: 0.12, filter: `url(#b1${u})` }));
  // the tower and its turning beacon (alternate green and white sweeps)
  const tx = ax + aw / 2 + 15 * G.k, ty = ay;
  const ba = opts.beam ?? 0.6;
  for (const [off, col] of [[0, "#d8fff0"], [Math.PI, "#7dffb0"]]) {
    const a = ba + off, L = 150;
    g.append(s("path", { d: `M${tx} ${ty}L${tx + Math.cos(a - 0.16) * L} ${ty + Math.sin(a - 0.16) * L}L${tx + Math.cos(a + 0.16) * L} ${ty + Math.sin(a + 0.16) * L}Z`, fill: col, opacity: 0.07, filter: `url(#bl${u})` }));
  }
  g.append(
    s("circle", { cx: tx + 2, cy: ty + 3, r: 10 * G.k, fill: "#000", opacity: 0.45, filter: `url(#b1${u})` }),
    s("circle", { cx: tx, cy: ty, r: 9.5 * G.k, fill: "#1d2a3c", stroke: "#3a5374", "stroke-width": 1.5 }),
    s("circle", { cx: tx, cy: ty, r: 6 * G.k, fill: "#0e1622", stroke: "#7fb6d8", "stroke-width": 1, "stroke-opacity": 0.5 }),
  );
  lamps.push([tx, ty, 2.6 * G.k, "#c8fff0", 1]);
  if (G.heli) {
    const [hx, hy] = G.heli;
    g.append(s("circle", { cx: hx, cy: hy, r: 20 * G.k, fill: "#18222f", stroke: "#e9eeff", "stroke-width": 2, "stroke-opacity": 0.7 }),
      s("circle", { cx: hx, cy: hy, r: 16 * G.k, fill: "none", stroke: "#ffe06b", "stroke-width": 1.4, "stroke-opacity": 0.6 }),
      s("text", { x: hx, y: hy + 6.5 * G.k, "text-anchor": "middle", "font-size": 18 * G.k, "font-weight": 900, fill: "#f2f4ff", opacity: 0.92 }, "H"));
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; lamps.push([hx + Math.cos(a) * 24 * G.k, hy + Math.sin(a) * 24 * G.k, 1.3, "#ffe06b", 0.9]); }
  }
  g.append(lights([...lamps, ...tl], u, { wet: 0.45 }));
  return g;
}

// fog, sheen and vignette go over everything but the planes' own lights
function drawAtmos(G, u, t, o = {}) {
  const { w, h: hh } = G, g = s("g", { "pointer-events": "none" });
  const rnd = rng(31);
  for (let i = 0; i < 6; i++) {
    const x = (rnd() * 1.3 - 0.15) * w + Math.sin(t * 0.25 + i) * 14, y = (0.1 + rnd() * 0.85) * hh, rx = (0.5 + rnd() * 0.5) * w, ry = 40 + rnd() * 60;
    g.append(s("ellipse", { cx: x, cy: y, rx, ry, fill: `url(#fg${u})`, opacity: (o.dawn ? 0.04 : 0.1) + rnd() * 0.07 }));
  }
  g.append(s("rect", { width: w, height: hh, fill: `url(#sheen${u})` }), s("rect", { width: w, height: hh, fill: `url(#vg${u})` }));
  return g;
}

function drawRunway(G, r, u, o = {}) {
  const col = COLS[r.c], W = r.W, L = r.L, k = G.k, t = o.t ?? 0;
  const lit = o.lit || 0;
  const g = s("g");
  const loc = s("g", { transform: `translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) rotate(${r.a})` });
  // the colour spill on the ground, the shoulder, the wet asphalt with rubber marks and piano keys
  loc.append(
    s("rect", { x: -64 * k, y: -W * 1.1, width: L + 70 * k, height: W * 2.2, rx: W, fill: col.c, opacity: 0.07 + 0.1 * lit + (o.active ? 0.05 : 0), filter: `url(#bl8${u})` }),
    s("rect", { x: -3, y: -W / 2 - 3, width: L + 6, height: W + 6, rx: 4, fill: "#0a0e15" }),
    s("rect", { x: 0, y: -W / 2, width: L, height: W, rx: 3, fill: `url(#as${u})`, stroke: "#334055", "stroke-width": 0.8 }),
  );
  const rnd = rng(r.c * 17 + 3);
  for (let i = 0; i < 7; i++) loc.append(s("rect", { x: 14 * k + rnd() * L * 0.3, y: (rnd() - 0.5) * W * 0.5, width: 16 + rnd() * 26, height: 1.6 + rnd() * 2, rx: 1, fill: "#07090d", opacity: 0.35 }));
  for (let i = 0; i < 4; i++) for (const sy of [-1, 1]) loc.append(s("rect", { x: 7, y: sy * (2.4 + i * 2.6) - (sy < 0 ? 1.6 : 0), width: 9 * k, height: 1.6, fill: "#e8edf6", opacity: 0.55 }));
  for (let x = 34 * k; x < L - 12; x += 17) loc.append(s("rect", { x, y: -0.9, width: 8, height: 1.8, fill: "#e8edf6", opacity: 0.38 }));
  // a long wet glint along the runway
  loc.append(s("rect", { x: L * 0.08, y: -W * 0.14, width: L * 0.86, height: W * 0.12, rx: 2, fill: "#cfe0ff", opacity: 0.06 }));
  // the runway's symbol, big, near the threshold (upright on screen)
  const sg = s("g", { transform: `translate(${22 * k} 0) rotate(${-r.a})` });
  sg.append(symbol(col.sym, 7 * k, "#000", null));
  const sg2 = s("g", { transform: `translate(${22 * k - 0.8} -0.8) rotate(${-r.a})` });
  sg2.append(symbol(col.sym, 7 * k, col.c, null));
  loc.append(s("g", { opacity: 0.45 }, sg), sg2);
  g.append(loc);
  // lights in world space (so the wet streaks fall straight down the screen)
  const ls = [];
  for (let x = 6; x <= L - 4; x += 13) for (const sy of [-1, 1]) {
    const [px, py] = rwPt(r, x, sy * (W / 2 + 3));
    ls.push([px, py, 1.25 + lit * 0.3, EDGE, 0.55 + 0.45 * lit]);
  }
  for (let i = -3; i <= 3; i++) { const [px, py] = rwPt(r, 1, i * (W / 7.4)); ls.push([px, py, 1.4, col.c, 0.95]); }
  for (const sy of [-1, -0.33, 0.33, 1]) { const [px, py] = rwPt(r, L - 2, sy * W * 0.36); ls.push([px, py, 1.3, END, 0.9]); }
  // the approach lights: a centre line out from the threshold with one cross bar, in the runway's colour, and the
  // "rabbit": a white strobe running in toward the threshold twice a second
  const AL = 60 * k;
  for (let d = 8 * k; d <= AL; d += 7 * k) { const [px, py] = rwPt(r, -d, 0); ls.push([px, py, 1.15, col.c, o.active || lit ? 0.95 : 0.6]); }
  for (let i = -3; i <= 3; i++) if (i) { const [px, py] = rwPt(r, -32 * k, i * 4.2 * k); ls.push([px, py, 1.1, col.c, o.active || lit ? 0.9 : 0.55]); }
  const ph = ((t * 2) % 1 + 1) % 1, rd = AL - ph * (AL - 8 * k);
  const [rx, ry] = rwPt(r, -rd, 0);
  ls.push([rx, ry, 2.2, "#ffffff", 1]);
  g.append(lights(ls, u));
  if (lit) {
    // the win's sweep: a bright band rolling down the runway
    const swp = s("g", { transform: `translate(${r.x.toFixed(1)} ${r.y.toFixed(1)}) rotate(${r.a})` });
    swp.append(s("rect", { x: L * 0.5, y: -W / 2 - 6, width: L * 0.22, height: W + 12, fill: "#fff6dc", opacity: 0.3, filter: `url(#bl${u})` }));
    g.append(swp);
  }
  return g;
}

// the ghost thumb under a path being drawn: the line's end (the reticle) leads the finger by DRAG_OFF px
const DRAG_OFF = 42;
function thumb(x, y, o = 1) {
  const id = "th" + (++UID);
  return s("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(-16)`, opacity: o },
    s("defs", {}, s("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ffe8dc", "stop-opacity": 0.3 }), s("stop", { offset: 1, "stop-color": "#ffe8dc", "stop-opacity": 0 })),
      s("linearGradient", { id: id + "s", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.75 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }))),
    s("path", { d: "M-19 2C-20 -16 -10 -22 0 -22C10 -22 20 -16 19 2L21 60L-21 60Z", fill: `url(#${id})`, stroke: `url(#${id}s)`, "stroke-width": 1.6 }),
    s("path", { d: "M-9 -9C-9 -16 9 -16 9 -9L9 1C9 4 -9 4 -9 1Z", fill: "rgb(255 255 255 / 0.1)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.2 }));
}

function drawPath(G, pl, u) {
  const col = colOf(pl.c).c, pts = pl.path;
  if (!pts || pts.length < 2) return null;
  const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
  const g = s("g", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
  g.append(
    s("path", { d, stroke: col, "stroke-width": 9, opacity: 0.16, filter: `url(#bl${u})` }),
    s("path", { d, stroke: col, "stroke-width": 3.8, "stroke-dasharray": "0.1 8.5", opacity: pl.hit ? 0.5 : 0.98 }),
    s("path", { d, stroke: "#fff", "stroke-width": 1.5, "stroke-dasharray": "0.1 8.5", opacity: pl.hit ? 0.2 : 0.7 }),
  );
  const [ex, ey] = pts[pts.length - 1];
  if (pl.drawing) {
    // the reticle at the line's end, and the thumb a little below it
    g.append(
      s("circle", { cx: ex, cy: ey, r: 13, fill: col, opacity: 0.14 }),
      s("circle", { cx: ex, cy: ey, r: 11, stroke: "#fff", "stroke-width": 2, opacity: 0.9 }),
      s("path", { d: `M${ex - 17} ${ey}h5M${ex + 12} ${ey}h5M${ex} ${ey - 17}v5M${ex} ${ey + 12}v5`, stroke: "#fff", "stroke-width": 2, opacity: 0.9 }),
      s("circle", { cx: ex, cy: ey, r: 3, fill: col, stroke: "none" }),
    );
    if (pl.thumb !== false) {
      g.append(s("path", { d: `M${ex} ${ey + 14}L${ex} ${ey + DRAG_OFF - 10}`, stroke: "#fff", "stroke-width": 1.2, "stroke-dasharray": "2 3", opacity: 0.6 }));
      g.append(thumb(ex + 3, ey + DRAG_OFF, 0.95));
    }
  } else if (pl.rw != null || pl.c === 4) {
    g.append(s("circle", { cx: ex, cy: ey, r: 5.5, stroke: col, "stroke-width": 2, opacity: 0.95 }), s("circle", { cx: ex, cy: ey, r: 9, stroke: col, "stroke-width": 1, opacity: 0.4 }));
  }
  return g;
}

// a plane: shadow far below (it is in the air), landing-light cone ahead, lit body, nav lights and a tail strobe
function drawPlane(G, pl, u, t = 0) {
  const C = colOf(pl.c), k = G.k * (pl.kind === "jet" ? 1.08 : 1) * (pl.scale || 1);
  const g = s("g", { transform: `translate(${pl.x.toFixed(1)} ${pl.y.toFixed(1)})`, opacity: pl.fade != null ? 1 - pl.fade : null });
  const ang = (pl.a * 180) / Math.PI;
  const air = pl.ground ? 0.35 : 1;
  const ca = Math.cos(pl.a), sa = Math.sin(pl.a);
  // the landing lights: a cone ahead and a pool where it meets the ground
  const cone = s("g", { transform: `rotate(${ang}) scale(${k})`, style: "mix-blend-mode:screen" });
  cone.append(s("path", { d: "M12 -2.4L66 -17Q72 0 66 17L12 2.4Z", fill: `url(#cone${u})`, opacity: pl.hit ? 0.25 : 0.7 }),
    s("ellipse", { cx: 50, cy: 0, rx: 15, ry: 11, fill: `url(#pool${u})` }));
  if (pl.kind !== "heli") g.append(cone);
  g.append(s("circle", { r: 18 * k, fill: pl.hit ? WARN : C.c, opacity: pl.hit ? 0.5 : 0.16, filter: `url(#bl8${u})` }));
  if (pl.kind === "heli") {
    g.append(s("ellipse", { cx: 7 * k * air, cy: 11 * k * air, rx: 11 * k, ry: 7 * k, fill: "#000", opacity: 0.45, filter: `url(#b1${u})` }));
    const b = s("g", { transform: `rotate(${ang}) scale(${k})` });
    const sp = t * 9;
    b.append(
      s("rect", { x: -18, y: -1.6, width: 12, height: 3.2, rx: 1.5, fill: "#cdd5ea" }),
      s("ellipse", { cx: 0, cy: 0, rx: 8, ry: 5.8, fill: "#f2f4ff", stroke: "#0a0f1a", "stroke-width": 1.2 }),
      s("ellipse", { cx: 2.6, cy: -1.2, rx: 3.6, ry: 2.2, fill: "#9fd8ff", opacity: 0.8 }),
      s("circle", { r: 14, fill: "rgb(242 244 255 / 0.08)", stroke: "rgb(242 244 255 / 0.4)", "stroke-width": 1 }),
      s("path", { d: `M${-13 * Math.cos(sp)} ${-13 * Math.sin(sp)}L${13 * Math.cos(sp)} ${13 * Math.sin(sp)}M${13 * Math.sin(sp)} ${-13 * Math.cos(sp)}L${-13 * Math.sin(sp)} ${13 * Math.cos(sp)}`, stroke: "#f2f4ff", "stroke-width": 1.8, "stroke-linecap": "round" }),
    );
    g.append(b, lights([[-17 * k * ca, -17 * k * sa, 1.3, END, 1]], u, { wet: 0 }));
    return g;
  }
  if (pl.kind === "jet") {
    for (const o of [-6, 6]) g.append(s("line", { x1: (-16 * ca - o * sa) * k, y1: (-16 * sa + o * ca) * k, x2: (-44 * ca - o * sa) * k, y2: (-44 * sa + o * ca) * k, stroke: C.c, "stroke-width": 2.2, "stroke-linecap": "round", opacity: 0.4, filter: `url(#b1${u})` }));
  }
  const shape = pl.kind === "jet" ? JET : PLANE;
  g.append(s("path", { d: shape, transform: `translate(${(7 * k * air).toFixed(1)} ${(11 * k * air).toFixed(1)}) rotate(${ang}) scale(${k})`, fill: "#000", opacity: 0.5, filter: `url(#b1${u})` }));
  const b = s("g", { transform: `rotate(${ang}) scale(${k})` });
  b.append(
    s("path", { d: shape, fill: pl.hit ? "#ff8a96" : C.c, stroke: pl.hit ? "#fff" : "#05080f", "stroke-width": pl.hit ? 1.6 : 1.1, "stroke-linejoin": "round" }),
    s("path", { d: shape, fill: `url(#hl${u})` }),
    s("path", { d: "M-12 -1.2L13 -1.2C14.4 -1 14.4 1 13 1.2L-12 1.2Z", fill: "#fff", opacity: 0.35 }),
    s("path", { d: "M9 -1.3L12.6 -0.7L12.6 0.7L9 1.3Z", fill: "#0a0f1a", opacity: 0.75 }),
  );
  const sg = s("g", { transform: `translate(-1.5 0) rotate(${-ang})` });
  sg.append(s("circle", { r: 4.4, fill: "#0a0f1a", opacity: 0.85 }), symbol(C.sym, 2.7, "#fff"));
  b.append(sg);
  g.append(b);
  // nav lights: red on the left wingtip, green on the right, a white strobe at the tail that flashes
  const wt = (lx, ly) => [(lx * ca - ly * sa) * k, (lx * sa + ly * ca) * k];
  const strobe = ((t * 1.25 + (pl.x % 7) / 7) % 1) < 0.18 ? 1 : 0.25;
  g.append(lights([[...wt(-5, -12.6), 1.3, "#ff4040", 1], [...wt(-5, 12.6), 1.3, "#40ff7a", 1], [...wt(-15, 0), 1.2, "#ffffff", strobe]], u, { wet: 0 }));
  return g;
}

// low fuel: an amber ring that drains, with a small tag above the plane
function drawFuel(G, pl) {
  const r = 24 * G.k, c = 2 * Math.PI * r, f = pl.fuel;
  const col = f < 0.25 ? "#ff5a4a" : "#ffb547";
  const g = s("g", { transform: `translate(${pl.x.toFixed(1)} ${pl.y.toFixed(1)})` });
  g.append(s("circle", { r, fill: "none", stroke: "rgb(0 0 0 / 0.55)", "stroke-width": 5 }),
    s("circle", { r, fill: "none", stroke: col, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-dasharray": `${c * f} ${c}`, transform: "rotate(-90)" }));
  const ty = pl.y < 120 ? r + 18 : -r - 12, tx = clamp(pl.x, 36, G.w - 36) - pl.x;
  g.append(s("rect", { x: tx - 30, y: ty - 10, width: 60, height: 18, rx: 9, fill: "rgb(10 6 4 / 0.86)", stroke: col, "stroke-width": 1.2 }),
    s("text", { x: tx, y: ty + 3.5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: col }, "Low fuel"));
  return g;
}

// a plane after touchdown: on its runway, landing lights ahead, a light trail behind, tyre smoke at the touchdown point
function drawLanding(G, pl, u, t) {
  const r = G.rws[pl.rw], col = COLS[r.c].c;
  const dist = r.L * pl.roll, [x, y] = rwPt(r, dist, 0);
  const g = s("g", { opacity: pl.fade != null ? 1 - pl.fade : null });
  g.append(
    s("defs", {}, s("linearGradient", { id: `tr${u}${pl.rw}`, gradientUnits: "userSpaceOnUse", x1: r.x, y1: r.y, x2: x, y2: y }, s("stop", { offset: 0, "stop-color": col, "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#fff3e0", "stop-opacity": 0.95 }))),
    s("line", { x1: r.x, y1: r.y, x2: x, y2: y, stroke: col, "stroke-width": 14 * G.k, opacity: 0.35, filter: `url(#bl${u})` }),
    s("line", { x1: r.x, y1: r.y, x2: x, y2: y, stroke: `url(#tr${u}${pl.rw})`, "stroke-width": 3.2, "stroke-linecap": "round" }),
  );
  if (pl.roll < 0.5) {
    const [sx, sy] = rwPt(r, 12 * G.k, 0), puff = 1 - pl.roll * 2;
    for (const o of [-5, 5]) { const [px, py] = rwPt(r, 12 * G.k - pl.roll * 20, o); g.append(s("circle", { cx: px, cy: py, r: (5 + pl.roll * 16) * G.k, fill: "#c9d3e2", opacity: 0.35 * puff, filter: `url(#bl${u})` })); }
    void sx; void sy;
  }
  g.append(drawPlane(G, { c: r.c, kind: pl.kind, x, y, a: (r.a * Math.PI) / 180, ground: true, scale: 1 - 0.14 * Math.min(1, pl.roll * 3) }, u, t));
  return g;
}

// an arrival on its way: a glowing tab at the edge, in the plane's colour, with its shape
function drawMark(G, m, u) {
  const C = colOf(m.c), [x, y] = m.at;
  const inward = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][m.side];
  const cx = clamp(x, 26, G.w - 26), cy = clamp(y, 26, G.h - 26);
  const bx = m.side === 1 ? G.w - 2 : m.side === 3 ? 2 : cx, by = m.side === 0 ? 2 : m.side === 2 ? G.h - 2 : cy;
  const g = s("g", { transform: `translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${(inward * 180) / Math.PI}) scale(${G.k})` });
  g.append(
    s("path", { d: "M0 -24A24 24 0 0 1 0 24Z", fill: C.c, opacity: 0.25, filter: `url(#bl${u})` }),
    s("path", { d: "M0 -15A15 15 0 0 1 0 15Z", fill: "rgb(6 10 16 / 0.85)" }),
    s("path", { d: "M0 -15A15 15 0 0 1 0 15", fill: "none", stroke: C.c, "stroke-width": 2.6 }),
    s("path", { d: "M4 -5L10 0L4 5", fill: "none", stroke: C.c, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }),
  );
  return g;
}

function drawWarn(G, a, b, hit, u) {
  const g = s("g", { fill: "none" });
  for (const p of [a, b]) {
    g.append(s("circle", { cx: p.x, cy: p.y, r: 28 * G.k, stroke: WARN, "stroke-width": 6, opacity: 0.35, filter: `url(#bl${u})` }),
      s("circle", { cx: p.x, cy: p.y, r: 28 * G.k, stroke: WARN, "stroke-width": hit ? 3.2 : 2.6, "stroke-dasharray": hit ? null : "7 5", opacity: 0.95 }));
  }
  g.append(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: WARN, "stroke-width": 1.6, "stroke-dasharray": "2 4", opacity: 0.85 }));
  return g;
}

function drawWorld(S, u) {
  const G = S.G, { w, h: hh } = G, t = S.t ?? 0;
  const root = svgEl(w, hh, "art");
  root.append(drawGround(G, u, { parked: S.parked || 2, lit: S.fin === "win", beam: S.beam, t }));
  const busy = new Set(S.planes.filter((p) => p.path && p.rw != null).map((p) => p.rw));
  for (const r of G.rws) root.append(drawRunway(G, r, u, { lit: S.sweep, active: busy.has(G.rws.indexOf(r)), t }));
  for (const pl of S.planes) if (pl.roll != null) root.append(drawLanding(G, pl, u, t));
  root.append(drawAtmos(G, u, t, { dawn: S.fin === "win" }));
  if (S.fin === "win") {
    // dawn coming up behind the fog: a warm sky at the top edge
    root.append(s("defs", {}, s("linearGradient", { id: `dw${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ffb27a", "stop-opacity": 0.34 }), s("stop", { offset: 0.22, "stop-color": "#ff8f6a", "stop-opacity": 0.08 }), s("stop", { offset: 0.4, "stop-color": "#ff8f6a", "stop-opacity": 0 }))),
      s("rect", { width: w, height: hh, fill: `url(#dw${u})`, style: "mix-blend-mode:screen" }));
  }
  for (const m of S.marks) root.append(drawMark(G, m, u));
  if (S.grabRings) for (const pl of S.planes) if (pl.roll == null) root.append(s("circle", { cx: pl.x, cy: pl.y, r: 30, fill: "none", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  for (const pl of S.planes) if (pl.roll == null) { const p = drawPath(G, pl, u); if (p) root.append(p); }
  if (S.warn) for (const [a, b] of S.warn) root.append(drawWarn(G, a, b, false, u));
  for (const pl of S.planes) if (pl.roll == null) root.append(drawPlane(G, pl, u, t));
  for (const pl of S.planes) if (pl.roll == null && pl.fuel != null) root.append(drawFuel(G, pl));
  // the thumb sits over the plane being drawn, so it goes on top of everything
  if (S.hit) {
    const [x, y] = S.hit, rnd = rng(3);
    let d = "";
    for (let i = 0; i < 20; i++) { const a = (i * Math.PI) / 10, r = i % 2 ? 9 : 24 + rnd() * 10; d += (i ? "L" : "M") + (x + Math.cos(a) * r).toFixed(1) + " " + (y + Math.sin(a) * r).toFixed(1); }
    // smoke drifting off, the fire's glow, the flash, and the crash crews' red and blue lights racing in
    for (let i = 0; i < 6; i++) root.append(s("circle", { cx: x + 10 + i * 9, cy: y - 14 - i * 12, r: 14 + i * 5, fill: "#3a3f4a", opacity: 0.4 - i * 0.05, filter: `url(#bl8${u})` }));
    root.append(
      s("circle", { cx: x, cy: y, r: 60, fill: "#ff5a2e", opacity: 0.4, filter: `url(#b20${u})` }),
      s("circle", { cx: x, cy: y, r: 46, fill: WARN, opacity: 0.35, filter: `url(#bl8${u})` }),
      s("path", { d: d + "Z", fill: "#fff2e8", opacity: 0.92 }),
      drawWarn(G, S.planes[0], S.planes[1], true, u),
    );
    const crews = [];
    const [ax, ay] = [APRON[0] * w, APRON[1] * hh];
    for (let i = 0; i < 3; i++) {
      const f = 0.35 + i * 0.16, cxp = lerp(ax, x, f) + (i - 1) * 12, cyp = lerp(ay, y, f) + (i - 1) * 6;
      root.append(s("rect", { x: cxp - 5, y: cyp - 3, width: 10, height: 6, rx: 1.5, fill: "#d9dde6" }));
      crews.push([cxp - 3, cyp, 1.6, i % 2 ? "#3f7bff" : "#ff3b3b", 1], [cxp + 3, cyp, 1.6, i % 2 ? "#ff3b3b" : "#3f7bff", 1]);
    }
    root.append(lights(crews, u, { wet: 0.7 }));
  }
  if (S.fin === "loss") {
    root.append(
      s("defs", {}, s("radialGradient", { id: `lv${u}`, cx: "50%", cy: "50%", r: "75%" }, s("stop", { offset: 0.3, "stop-color": "#ff1f3d", "stop-opacity": 0.04 }), s("stop", { offset: 1, "stop-color": "#ff1f3d", "stop-opacity": 0.4 }))),
      s("rect", { width: w, height: hh, fill: `url(#lv${u})` }),
    );
  }
  return root;
}

// the reveal's board: the whole run's traffic map over the night airfield, every landing path faint in its colour,
// the priority landings ringed, close calls marked, and the landings counted at each runway
function drawTraffic(w, hh, u) {
  const G = geo(w, hh, "normal");
  const root = svgEl(w, hh, "art");
  root.append(drawGround(G, u, { parked: 8, beam: 0.6 }));
  for (const r of G.rws) root.append(drawRunway(G, r, u, { t: 0.3 }));
  root.append(drawAtmos(G, u, 0), s("rect", { width: w, height: hh, fill: "#04070c", opacity: 0.38 }));
  const rnd = rng(2026), counts = [10, 9, 9];
  const g = s("g", { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
  const pri = [];
  for (let i = 0; i < 28; i++) {
    const r = i % 3, e = edgePoint(G, rnd), mid = bend(G, e, G.rws[r].ap, rnd);
    const T = track(toRw(G, r, [e, mid]));
    const d = "M" + T.d.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
    const isP = i === 5 || i === 17;
    g.append(s("path", { d, stroke: COLS[G.rws[r].c].c, "stroke-width": isP ? 2.6 : 1.6, opacity: isP ? 0.95 : 0.5 }));
    if (isP) { const p = posOn(T, T.len * 0.18); pri.push([p.x, p.y]); }
  }
  root.append(s("g", { filter: `url(#b1${u})`, opacity: 0.45 }, g.cloneNode(true)), g);
  for (const [x, y] of pri) {
    root.append(s("circle", { cx: x, cy: y, r: 12, fill: "rgb(10 6 4 / 0.85)", stroke: "#ffb547", "stroke-width": 2 }),
      s("path", { d: `M${x} ${y - 7}C${x + 5} ${y - 1} ${x + 5} ${y + 5} ${x} ${y + 5}C${x - 5} ${y + 5} ${x - 5} ${y - 1} ${x} ${y - 7}Z`, fill: "#ffb547" }));
  }
  for (const [uu, vv, n] of [[0.56, 0.2, "1"], [0.66, 0.7, "2"]]) {
    const x = uu * w, y = vv * hh;
    root.append(
      s("circle", { cx: x, cy: y, r: 20, fill: "rgb(255 90 110 / 0.18)", stroke: WARN, "stroke-width": 2.2, "stroke-dasharray": "5 4" }),
      s("text", { x, y: y + 5.5, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#ffd0d6" }, n),
    );
  }
  G.rws.forEach((r, i) => {
    const col = COLS[r.c].c;
    const hz = Math.abs(r.dx) > 0.5, bx = hz ? r.x + r.L * 0.62 : Math.min(r.x + 50, w - 38), by = hz ? r.y - 36 : (r.y + r.end[1]) / 2;
    root.append(
      s("rect", { x: bx - 34, y: by - 14, width: 68, height: 28, rx: 14, fill: "rgb(4 6 12 / 0.86)", stroke: col, "stroke-width": 1.5 }),
      s("text", { x: bx, y: by + 5.5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: col }, `${counts[i]} down`),
    );
  });
  return root;
}

const LL_MOTIF = '<path d="M5 22C9 17 14 18 17 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 4"/><path d="M21.5 4.5c.9-.9 2.1-.5 1.6.6L21 9.6l3.2 5.4-1.3.9-4.4-4L15.6 14.7l.6 2.6-1.1.8-1.8-2.7-2.7-1.8.8-1.1 2.6.6 2.8-2.9-4-4.4.9-1.3 5.4 3.2Z" fill="currentColor"/>';

let LAST = null;
page({
  kind: "arcade",
  cat: "attention",
  motif: LL_MOTIF,
  render(state, t) {
    const I = S_INFO[state] || S_INFO["play-a"];
    const L = L_LV[I.lv];
    if (state === "reveal") {
      return {
        name: "Landing Lights",
        reveal: {
          score: 190, title: "All safe", sub: "28 landed", mode: "Practice · Normal",
          left: "28 landed · 2 on low fuel", right: "2 close calls −10",
          board: (w, hh) => drawTraffic(w, hh, ++UID),
        },
      };
    }
    const clipT = state === "clip" ? clamp(t > 8 ? 4.2 : t, 0, 8) : t;
    const info = state === "clip" ? clipScene({ G: geo(400, 800, "normal"), I, planes: [], marks: [], juice: [] }, clipT).I : I;
    return {
      name: "Landing Lights",
      score: info.landed,
      timer: info.timer,
      secs: info.secs > 0 && info.secs <= 10 ? info.secs : null,
      pills: [[L.nm, null], "sp", ["Goal", String(L.goal)], ["Close calls", String(info.close), info.close ? "bad" : ""]],
      finish: state === "win" ? "win" : state === "loss" ? "loss" : null,
      world: (w, hh) => { LAST = buildScene(state, w, hh, clipT); return drawWorld(LAST, ++UID); },
      overlay(field, w, hh) {
        const S = LAST;
        for (const j of S.juice) field.append(h("div", { class: "juice", style: { left: clamp(j.x, 70, w - 70) + "px", top: j.y + "px", color: j.col, fontSize: j.size + "px", textShadow: `0 0 14px ${j.glow || "rgb(0 0 0 / 0.8)"}, 0 2px 0 rgb(0 0 0 / 0.6)` } }, j.txt));
        if (S.hint) field.append(h("div", { style: { position: "absolute", left: "50%", transform: "translateX(-50%)", top: S.hint.y + "px", zIndex: 4, background: "linear-gradient(180deg, rgb(14 10 20 / 0.9), rgb(4 6 12 / 0.9))", border: "1px solid rgb(255 138 61 / 0.55)", boxShadow: "0 10px 30px rgb(0 0 0 / 0.5), inset 0 1px 0 rgb(255 255 255 / 0.08)", borderRadius: "16px", padding: "8px 14px", textAlign: "center", whiteSpace: "nowrap" } },
          h("div", { style: { fontSize: "17px", fontWeight: 800, color: "#ffd2b0", lineHeight: "21px" } }, "Drag a plane to its runway"),
          h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#b5c6dd", lineHeight: "17px" } }, "Same colour, same shape. Keep them apart."),
          h("div", { style: { fontSize: "12px", fontWeight: 600, color: "#8f9bbf", lineHeight: "16px" } }, "The line leads your thumb, so the plane stays in view.")));
      },
      run: state === "win" ? { win: true, title: "Clear skies", sub: "75 s, 28 landed", score: "190", y: 0.17 }
        : state === "loss" ? { win: false, title: "Planes touched", sub: "At 48 s, 15 landed", score: "126", y: 0.17 } : null,
    };
  },
});
