// Captain Joulz, drawn: flat shapes, two or three tones and an ink line, in plain Canvas 2D, the way the 2D games' scenes are drawn.
// skeleton.json says where his joints fall in each pose (skeleton.py); every shape on them is drawn here. 200 px to the unit: he stands 400 px tall.
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const INK = "#06070C";
export const SUIT = { base: "#232833", shade: "#12151C", light: "#3B4455" };
export const ARMOUR = { base: "#394254", shade: "#1D222D", light: "#7787A2" };
export const GLOVE = { base: "#1D212B", shade: "#0F1218", light: "#3A4354" };
export const GOLD = { base: "#FFB92B", shade: "#D27F10", light: "#FFE48A" };
const CAPE = { base: "#FFB225", shade: "#DB8412", deep: "#B9660B", light: "#FFCE57" }, CAPEIN = { base: "#EE9C1C", shade: "#C87410", deep: "#A5580A", light: "#FFBE42" };
export const CYAN = "#35E6FF";
const BOLT = [[0.036, 0.150], [-0.084, -0.018], [-0.016, -0.018], [-0.052, -0.158], [0.086, 0.036], [0.018, 0.036], [0.082, 0.150]];

const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], len: (a) => Math.hypot(a[0], a[1]), norm: (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; }, mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], perp: (a) => [-a[1], a[0]] };
export const poly = (p, close = true) => { const P = new Path2D(); p.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y))); if (close) P.closePath(); return P; };
/** A closed curve through points; a point with a third value of 1 is a corner. */
export const curve = (p, k = 1) => { const n = p.length, P = new Path2D(); P.moveTo(p[0][0], p[0][1]); for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], t = k / 6, u = b[2] ? [0, 0] : [(c[0] - a[0]) * t, (c[1] - a[1]) * t], v = c[2] ? [0, 0] : [(d[0] - b[0]) * t, (d[1] - b[1]) * t]; P.bezierCurveTo(b[0] + u[0], b[1] + u[1], c[0] - v[0], c[1] - v[1], c[0], c[1]); } P.closePath(); return P; };
const hull = (q) => { const p = q.map((a) => [a[0], a[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const a of l) { while (h.length > 1 && x(h[h.length - 2], h[h.length - 1], a) <= 0) h.pop(); h.push(a); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; };
const join = (...P) => { const q = new Path2D(); P.forEach((p) => q.addPath(p)); return q; };
const moved = (P, x, y) => { const q = new Path2D(); q.addPath(P, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };

/** One flat shape: its base tone, a crescent of shade on the side away from the light, a crescent of light on the other. */
export function cel(g, P, c, { L = [-0.55, -0.83], ds = 5, dl = 2.4, ink = 3 } = {}) {
  if (ink) { g.lineWidth = ink * 2; g.lineJoin = "round"; g.strokeStyle = c.ink ?? INK; g.stroke(P); }
  g.fillStyle = c.base; g.fill(P);
  const crescent = (x, y, col) => { if (!x && !y) return; g.save(); g.clip(P); const q = new Path2D(); q.rect(-4000, -4000, 8000, 8000); q.addPath(moved(P, x, y)); g.fillStyle = col; g.fill(q, "evenodd"); g.restore(); };
  if (ds) crescent(L[0] * ds, L[1] * ds, c.shade);
  if (dl) crescent(-L[0] * dl, -L[1] * dl, c.light);
}
/** A limb between two joints, full in the middle. */
const limb = (a, b, r0, r1, belly = 0, at = 0.35) => { const d = V.norm(V.sub(b, a)), n = V.perp(d), P = (t, r) => [...V.add(V.mix(a, b, t), n, r)], rm = mix(r0, r1, at) + belly; return curve([[...V.add(a, d, -r0 * 0.9)], P(0, r0), P(at, rm), P(1, r1), [...V.add(b, d, r1 * 0.9)], P(1, -r1), P(at, -rm), P(0, -r0)]); };
const line = (g, p, w, col) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.stroke(); };
const lit = (g, P, col, blur, a = 1) => { g.save(); g.shadowColor = col; g.shadowBlur = blur; g.globalAlpha = a; g.fillStyle = col; g.fill(P); g.fill(P); g.restore(); };

/** The helmet, drawn from three sides: his head's centre at 0, 0, its height about 58. */
const M = (p) => p.map(([x, y, c]) => [-x, y, c]);
export const HEAD = {
  quarter(g, k, sm) {
    const o = { ink: k }, U = sm ? -3.4 : 0, J = sm ? 2.6 : 0, dy = (p, d) => p.map(([x, y]) => [x, y + d]);
    cel(g, poly([[-23, -14], [-13, -31], [8, -34], [22, -25], [27, -8], [25, 14], [12, 27], [-8, 26], [-22, 14]]), ARMOUR, { ...o, ds: 7 }); // the shell
    g.fillStyle = SUIT.base; g.fill(poly([[-22, -8], [-15, -10], [-12, 10], [-4, 24], [-9, 25], [-21, 13]])); // its shaded flank
    cel(g, poly([[-6, -36], [10, -38], [20, -29], [14, -26], [-2, -29]]), ARMOUR, { ...o, ds: 2, ink: k * 0.8 }); // crest, behind
    const glass = poly([[-9, -9 + U], [6, -7 + U], [15, -2 + U], [27, -9 + U], [27, 9 + J], [25.5, 14 + J], [23, 9 + J], [16, 6 + J], [7, 8 + J], [4.5, 12 + J], [2.5, 5 + J], [-1, 20], [-6.5, 8]]);
    lit(g, glass, CYAN, sm ? 26 : 16, 0.8); g.lineWidth = k * (sm ? 1.1 : 1.9); g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(glass); g.fillStyle = "#1FC4F0"; g.fill(glass);
    g.save(); g.clip(glass); g.fillStyle = "#7BF6FF"; g.fill(poly([[-9, -16], [28, -16], [28, sm ? 5 : 3], [-8, sm ? 5 : 3]])); g.fillStyle = "rgba(255,255,255,0.85)"; g.fill(poly([[-5, -10], [0, -10], [5, 12], [0, 14]])); g.fill(poly([[2, -10], [4, -10], [9, 10], [7, 11]])); g.restore();
    cel(g, poly(dy([[-1, 21 - J], [2.8, 8], [5, 14], [8, 9.5], [16, 7.6], [23, 11], [25, 15.5], [27, 11], [26, 20], [20, 28 - J], [8, 30 - J], [-3, 26 - J]], J)), ARMOUR, { ...o, ds: 5, dl: 1.6, ink: k * 0.8 }); // jaw
    line(g, [[9.5, 11], [12.5, 29]], k * 0.55, INK); line(g, [[21, 12], [19.5, 28]], k * 0.55, INK); for (const y of sm ? [17.5, 22.5] : [15, 18.6, 22]) line(g, [[13.6, y], [18, y]], k * 0.6, INK);
    cel(g, poly([[-20, 5], [-9, 4], [-6, 12], [1, 22.5], [10, 25], [7, 30.5], [-7, 28.5], [-17, 17]]), ARMOUR, { ...o, ds: 4, dl: 1.8, ink: k * 0.85 }); // the cheek guard
    line(g, [[-6.5, 18.5], [1, 26]], 2.8, CYAN); 
    cel(g, poly(dy([[-26, -16], [-29, -23], [-14, -24], [4, -19], [15, -13], [28, -18], [29, -9], [15, -1.5], [2, -8], [-10, -11]], U)), { ...ARMOUR, base: "#465166" }, { ...o, ds: 4, dl: 2.2, ink: k * 0.95 }); // the brow's two wings
    cel(g, poly([[7, -35], [15, -36], [20.5, -25], [20.5, -11 + U], [16.8, 2.5 + U], [12, -9 + U], [10, -22]]), { ...ARMOUR, base: "#56637B" }, { ...o, ds: 3, dl: 1.6, ink: k * 0.9 }); // the spearhead
    const hub = poly([[-21, -4], [-15, -7], [-9.5, -4], [-9.5, 3.5], [-15, 7], [-21, 3.5]]); cel(g, hub, ARMOUR, { ...o, ds: 2, dl: 1.6, ink: k * 0.8 });
    lit(g, poly(BOLT.map(([x, y]) => [-15.2 + x * 34, -y * 34])), CYAN, 5); lit(g, poly(BOLT.map(([x, y]) => [16 + x * 32, -16 - y * 36])), CYAN, 5);
  },
  front(g, k) {
    const o = { ink: k }, two = (p) => [...p, ...M(p).reverse()];
    cel(g, poly(two([[-9, -35], [-20, -27], [-26, -10], [-26, 12], [-14, 26]])), ARMOUR, { ...o, ds: 5 });
    for (const s of [1, -1]) { const m = (p) => (s > 0 ? p : M(p)); cel(g, poly(m([[-31, -5], [-25, -8], [-25, 6], [-31, 3]])), ARMOUR, { ...o, ds: 2, ink: k * 0.8 }); lit(g, poly(m([[-31, -3], [-29.5, -3], [-29.5, 1], [-31, 1]])), CYAN, 3); }
    const glass = poly(two([[0, -1], [-9, -6], [-23, -10], [-23, 6], [-18.5, 21], [-13, 6.5], [-11, 11.5], [-6, 8]]));
    lit(g, glass, CYAN, 16, 0.75); g.lineWidth = k * 1.9; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(glass); g.fillStyle = "#1FC4F0"; g.fill(glass);
    g.save(); g.clip(glass); g.fillStyle = "#7BF6FF"; g.fillRect(-26, -12, 52, 15); g.fillStyle = "rgba(255,255,255,0.85)"; g.fill(poly([[-19, -12], [-13, -12], [-7, 18], [-13, 18]])); g.fill(poly([[-10.5, -12], [-8, -12], [-2, 18], [-4.5, 18]])); g.restore();
    cel(g, poly(two([[-6, 9.5], [-10.5, 13.5], [-12.6, 9], [-17.8, 24], [-10, 30]])), ARMOUR, { ...o, ds: 4, dl: 1.6, ink: k * 0.8 });
    for (const s of [1, -1]) { line(g, [[-6 * s, 11], [-3.4 * s, 29.5]], k * 0.55, INK); const m = (p) => (s > 0 ? p : M(p)); cel(g, poly(m([[-27, 6], [-23, 8], [-19.5, 22.5], [-11, 26], [-13, 31], [-25, 24]])), ARMOUR, { ...o, ds: 2.4, dl: 1.6, ink: k * 0.85 }); line(g, m([[-24.4, 14], [-21.6, 23]]), 2.2, CYAN); }
    for (const y of [15, 18.8, 22.6]) line(g, [[-2.6, y], [2.6, y]], k * 0.6, INK);
    for (const s of [1, -1]) cel(g, poly((s > 0 ? (p) => p : M)([[-3, -14], [-12, -19], [-30, -27], [-29, -13], [-22, -9.5], [-8, -5.5], [-1, 0]])), { ...ARMOUR, base: "#465166" }, { ...o, ds: 4, dl: 2.2, ink: k * 0.95 });
    cel(g, poly(two([[0, 4], [-4.6, -10], [-5.8, -24], [-5, -36]])), { ...ARMOUR, base: "#56637B" }, { ...o, ds: 3, dl: 1.6, ink: k * 0.9 }); lit(g, poly(BOLT.map(([x, y]) => [x * 36, -16 - y * 36])), CYAN, 5);
  },
  back(g, k) {
    const o = { ink: k }, two = (p) => [...p, ...M(p).reverse()];
    for (const s of [1, -1]) { const m = (p) => (s > 0 ? p : M(p)); cel(g, poly(m([[-31, -5], [-25, -8], [-25, 6], [-31, 3]])), ARMOUR, { ...o, ds: 2, ink: k * 0.8 }); cel(g, poly(m([[-20, -20], [-31, -27], [-29, -15], [-22, -12]])), { ...ARMOUR, base: "#465166" }, { ...o, ds: 2, ink: k * 0.9 }); }
    cel(g, poly(two([[-9, -35], [-20, -27], [-26, -10], [-25, 14], [-13, 27]])), ARMOUR, { ...o, ds: 7 }); for (const s of [1, -1]) { line(g, [[-13 * s, -31], [-15 * s, 20], [-10 * s, 26]], 1.6, ARMOUR.light); line(g, [[-15 * s, -12], [-25.4 * s, -10]], 1.6, ARMOUR.light); }
    cel(g, poly(two([[-6.4, -37], [-7, 4], [-3.4, 9]])), { ...ARMOUR, base: "#56637B" }, { ...o, ds: 3, dl: 1.6, ink: k * 0.9 });
  },
};

export function drawCaptain(g, K, { side = "quarter", bold = 1, grip = [] } = {}) {
  const ink = 3.2 * bold, L3 = (o, R) => (x, y, z) => [0, 1].map((i) => o[i] + x * R[0][i] + y * R[1][i] + z * R[2][i]), away = side === "back";
  const chest = L3(K.chs, K.Rc), hips = L3(K.pel, K.Rp), d2 = (R, i) => [R[i][0], R[i][1]];
  const ring = (f, z, rx, ry, x0 = 0) => Array.from({ length: 16 }, (_, i) => f(x0 + rx * Math.cos((i * TAU) / 16), ry * Math.sin((i * TAU) / 16), z));

  // ------------------------------------------------------------------ the cape, in clean folds
  const cape = () => {
    const G = K.cape, nv = G.length, nu = G[0].length, [n, ph, tw] = K.fold, C = K.outside > 0 ? CAPE : CAPEIN;
    const P = (i, u) => { const x = clamp((u + 1) / 2) * (nu - 1), j = Math.min(nu - 2, Math.floor(x)), f = x - j; return [0, 1, 2].map((c) => mix(G[i][j][c], G[i][j + 1][c], f)); };
    const cols = []; for (let k = Math.floor((ph + 0) / Math.PI - n) - 1; k <= n + (ph + tw) / Math.PI + 1; k++) cols.push(Array.from({ length: nv }, (_, i) => clamp((k * Math.PI - ph - (i / (nv - 1)) * tw) / (Math.PI * n), -1, 1)));
    const S = []; for (let k = 0; k < cols.length - 1; k++) { const a = cols[k], b = cols[k + 1]; if (!a.some((v, i) => b[i] - v > 0.01)) continue; const hem = Array.from({ length: 13 }, (_, i) => P(nv - 1, mix(a[nv - 1], b[nv - 1], i / 12))); const p = [...a.map((u, i) => P(i, u)), ...hem, ...b.map((u, i) => P(i, u)).reverse()]; let area = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; area += q[0] * r[1] - q[1] * r[0]; }); S.push({ p, k, area: Math.abs(area), z: p.reduce((s, q) => s + q[2], 0) / p.length, a: a.map((u, i) => P(i, u)), b: b.map((u, i) => P(i, u)) }); }
    const odd = S.filter((s) => s.k & 1).reduce((t, s) => t + s.area, 0), even = S.filter((s) => !(s.k & 1)).reduce((t, s) => t + s.area, 0), bright = odd > even ? 1 : 0, all = join(...S.map((s) => poly(s.p)));
    g.lineWidth = ink * 2.4; g.lineJoin = "round"; g.strokeStyle = INK; g.stroke(all); g.lineWidth = 1.2;
    S.sort((a, b) => a.z - b.z).forEach((s) => { const on = (s.k & 1) === bright, Q = poly(s.p); g.fillStyle = on ? C.base : C.shade; g.strokeStyle = g.fillStyle; g.fill(Q); g.stroke(Q); g.save(); g.clip(Q); const edge = on ? s.a : s.b; line(g, edge, on ? 5 : 7, on ? C.light : C.deep); g.restore(); line(g, s.b.slice(2), ink * 0.42, "#5A2C04"); });
    if (K.outside > 0) { // the bolt lies flat on the cloth, never crumpled by the folds
      const c = G[away ? 5 : 6][24], X = V.sub(G[6][46], G[6][2]), Y = V.sub(G[8][24], G[4][24]), w = V.len(X), cross = Math.abs(X[0] * Y[1] - X[1] * Y[0]) / (w * V.len(Y));
      if (away || (w > 44 && cross > 0.42)) { const y = V.norm(Y), h = away ? 300 : 235, sg = X[0] * Y[1] - X[1] * Y[0] > 0 ? 1 : -1, x = away ? [1, 0] : [y[1] * sg, -y[0] * sg], k = away ? 300 : Math.min(240, w * 2.6); const B = poly(BOLT.map(([u, v]) => V.add(V.add(c, x, -u * k), y, -v * h))); g.save(); g.clip(all); g.fillStyle = "#0B0C11"; g.fill(B); g.restore(); }
    }
  };

  // ------------------------------------------------------------------ arms and legs
  const cloth = (a, b, c, r, sh) => { const A = limb(a, b, r[0], r[1], r[4] ?? 1), B = limb(b, c, r[1], r[2], r[3], 0.3), U = join(A, B); g.lineWidth = ink * 2; g.lineJoin = "round"; g.strokeStyle = INK; g.stroke(U); cel(g, A, SUIT, { ink: 0, ds: r[0] * 0.42, dl: 1.8 }); cel(g, B, SUIT, { ink: 0, ds: r[1] * 0.42, dl: 1.8 }); g.fillStyle = SUIT.base; g.beginPath(); g.arc(b[0], b[1], r[1] * 0.72, 0, TAU); g.fill(); const d = V.norm(V.sub(b, a)), e = V.norm(V.sub(c, b)), i = V.norm(V.sub(e, d)); if (V.len(V.sub(e, d)) > 0.35) for (const t of [-0.22, 0.12]) { const q = V.add(V.add(b, i, r[1] * 0.95), V.mix(d, e, 0.5 + t), t * r[1] * 2.2); line(g, [q, V.add(q, i, -r[1] * (0.75 - Math.abs(t)))], ink * 0.42, INK); } };
  const plateOn = (a, b, prof, c = ARMOUR, front = null, o = {}) => { const d = V.norm(V.sub(b, a)), l = V.len(V.sub(b, a)); let n = V.perp(d); if (front && n[0] * front[0] + n[1] * front[1] < 0) n = [-n[0], -n[1]]; const at = ([t, w, k]) => [...V.add(V.add(a, d, t * l), n, w), k ?? 1]; const P = curve(prof.map(at)); cel(g, P, c, { ink: ink * 0.85, ds: 5, dl: 2.2, ...o }); return at; };
  const hand = (s) => {
    const R = K["Rhand" + s], w = K["wr" + s], f = L3(w, R), kind = K.shape[s];
    if (kind === "fist" || kind === "rest") {
      const c = f(0.050, 0, 0), dir = V.norm(d2(R, 0)), n = V.perp(dir), r = kind === "rest" ? [15, 11] : [14, 13.5], P = curve([[-0.9, -0.7], [0.2, -1], [1, -0.72], [1.06, 0.3], [0.6, 1], [-0.7, 0.85]].map(([x, y]) => V.add(V.add(c, dir, x * r[0]), n, y * r[1])));
      cel(g, P, GLOVE, { ink, ds: 4, dl: 2 }); for (const y of [-0.4, 0.05, 0.5]) line(g, [V.add(V.add(c, dir, 0.42 * r[0]), n, y * r[1]), V.add(V.add(c, dir, 0.98 * r[0]), n, y * r[1] * 0.95)], ink * 0.45, INK);
    } else {
      const tips = [[0.160, -0.045], [0.178, -0.014], [0.172, 0.016], [0.150, 0.044]].map(([x, y]) => [f(0.075, y * 0.8, 0), f(x, y * (kind === "flat" ? 0.8 : 1.35), kind === "flat" ? 0 : -0.012)]), sy = s === "L" ? -1 : 1; tips.push([f(0.035, 0.030 * sy, 0), f(0.100, 0.082 * sy, 0.012)]);
      const palm = curve(hull([f(0, -0.028, 0), f(0, 0.028, 0), f(0.09, -0.044, 0), f(0.09, 0.044, 0), f(0.05, 0, 0.022), f(0.05, 0, -0.022), f(0.09, 0, 0.018), f(0, 0, 0.022)]));
      g.lineWidth = ink * 2; g.strokeStyle = INK; g.stroke(palm); tips.forEach((t) => line(g, t, 8 + ink * 2, INK)); g.fillStyle = GLOVE.base; g.fill(palm); tips.forEach((t) => line(g, t, 8, GLOVE.base)); tips.forEach(([a, b]) => line(g, [V.mix([a[0] - 1.4, a[1] - 2], [b[0] - 1.4, b[1] - 2], 0.2), [b[0] - 1.4, b[1] - 2]], 2, GLOVE.light)); g.save(); g.clip(palm); g.restore();
    }
  };
  const arm = (s) => {
    const a = K["sh" + s], b = K["el" + s], c = K["wr" + s]; cloth(a, b, c, [19, 14, 10.5, 2.5, 1.5]); hand(s);
    const out = V.norm(V.sub(b, V.mix(a, c, 0.5))), l = V.len(V.sub(c, b)); // the guard on the forearm: a long plate with a point at the elbow
    if (l > 24) { const at = plateOn(b, c, [[-0.10, 9], [0.10, 17.5], [0.5, 17], [0.92, 13], [0.99, 0], [0.92, -9], [0.42, -8.5], [0.20, -3]], ARMOUR, out); line(g, [at([0.93, 12.4]), at([0.985, 0]), at([0.93, -8.4])], ink * 1.0, GOLD.base); line(g, [at([0.10, 9]), at([0.5, 9]), at([0.84, 6])], ink * 0.42, ARMOUR.light); }
    else { const P = new Path2D(); P.arc(c[0], c[1], 14, 0, TAU); }
  };
  const pad = (s) => {
    const a = K["sh" + s], dn = V.norm([-K.Rc[2][0], -K.Rc[2][1]]), d = V.norm(V.mix(dn, V.norm(V.sub(K["el" + s], a)), 0.42)), sg = s === "L" ? 1 : -1, yv = d2(K.Rc, 1).map((v) => (v * sg) / 200); let n = V.perp(d); if (n[0] * yv[0] + n[1] * yv[1] < 0) n = [-n[0], -n[1]];
    const wide = 0.72 + 0.28 * Math.min(1, V.len(yv)), o = V.add(a, yv, 5), at = ([t, w]) => V.add(V.add(o, d, t * 0.94), n, w * wide * 0.93), T = (p) => p.map(at);
    const P = poly(T([[-19, -25], [-31, -8], [-30, 10], [-17, 25], [8, 30], [28, 21], [33, 2], [24, -20], [4, -27]]));
    cel(g, P, ARMOUR, { ink, ds: 8, dl: 2.6 }); g.save(); g.clip(P); g.fillStyle = "#4E5A71"; g.fill(poly(T([[-31, -10], [-31, 10], [-8, 14], [-5, -12], [-19, -26]]))); g.fillStyle = "#5F6D87"; g.fill(poly(T([[-32, -9], [-31, 10], [-17, 11], [-15, -11]]))); g.restore();
    line(g, T([[-18, 23], [-6, 14], [-4, -13], [-14, -23]]), ink * 0.5, ARMOUR.light); line(g, T([[-5, 0], [31, 2]]), ink * 0.5, ARMOUR.light);
    const e = T([[9, 28.4], [27, 19.6], [31, 2], [23, -18.6], [5, -25.4]]); line(g, e, ink * 1.9, INK); line(g, e, ink * 1.15, GOLD.base);
  };
  const leg = (s) => {
    const a = K["hp" + s], b = K["kn" + s], c = K["an" + s]; const R = K["Rfoot" + s], f = L3(c, R), toe = V.norm(d2(R, 0)); let fr = V.norm(V.sub(b, V.mix(a, c, 0.5))); const bend = V.len(V.sub(b, V.mix(a, c, 0.5))); if (bend < 14) fr = V.norm(V.add(fr, toe, 2));
    cloth(a, b, c, [27, 18.5, 13, 4.5, 3]);
    // the boot
    const flat = Math.abs(R[0][2]) > 120, sole = curve(hull([[-0.085, 0.042], [-0.085, -0.042], [0.05, -0.052], [0.05, 0.052], [0.165, -0.038], [0.165, 0.038]].flatMap(([x, y]) => [f(x, y, -0.108), f(x, y, -0.082)])), 0.6);
    const top = curve([...hull([[-0.080, 0], [-0.070, 0.060], [0.045, 0.060], [0.10, 0.004], [0.158, -0.040], [0.166, -0.088], [-0.084, -0.088]].flatMap(([x, z]) => [f(x, 0.046, z), f(x, -0.046, z)]))], 0.7);
    g.lineWidth = ink * 2; g.strokeStyle = INK; g.lineJoin = "round"; g.stroke(join(sole, top)); cel(g, top, GLOVE, { ink: 0, ds: 6, dl: 2.2 }); cel(g, sole, { base: "#0E1016", shade: "#08090D", light: "#454F61" }, { ink: ink * 0.4, ds: 0, dl: 1.6 });
    if (!away) { const u = (x, z) => [f(x, -0.044, z), f(x, 0, z + 0.004), f(x, 0.044, z)]; line(g, u(0.112, -0.030), ink * 0.45, ARMOUR.light); }
    // the shin guard, pointed over the knee, edged in gold
    if (V.len(V.sub(c, b)) > 34) { const at = plateOn(b, c, [[-0.21, 7], [-0.02, 20], [0.40, 21], [0.86, 14.5], [0.93, 2], [0.86, -9], [0.40, -12], [0.03, -12]], ARMOUR, fr, { ds: 7 }); line(g, [at([0.05, 6]), at([0.45, 8]), at([0.86, 5])], ink * 0.5, ARMOUR.light); const e = [at([0.025, 19]), at([-0.17, 7]), at([0.05, -10.6])]; line(g, e, ink * 1.9, INK); line(g, e, ink * 1.1, GOLD.base); }
    else { const P = new Path2D(); P.arc(b[0], b[1], 17, 0, TAU); cel(g, P, ARMOUR, { ink: ink * 0.85, ds: 5 }); }
  };

  // ------------------------------------------------------------------ the body
  const seat = () => cel(g, curve(hull([...ring(hips, 0.06, 0.092, 0.140), ...ring(hips, -0.03, 0.105, 0.165), ...ring(hips, -0.10, 0.060, 0.080)])), SUIT, { ink, ds: 8, dl: 0 });
  const body = () => {
    const abs = curve(hull([...ring(chest, -0.07, 0.095, 0.150), ...ring(hips, 0.045, 0.092, 0.142)])), pelvis = curve(hull([...ring(hips, 0.06, 0.090, 0.138), ...ring(hips, 0.0, 0.088, 0.132)]));
    g.fillStyle = SUIT.base; g.fill(pelvis); if (!away) for (const y of [-1, 1]) line(g, [hips(0.108, y * 0.142, -0.012), hips(0.112, y * 0.080, -0.060), hips(0.100, y * 0.030, -0.092)], ink * 0.42, INK);
    cel(g, abs, SUIT, { ink, ds: 10, dl: 2 });
    if (!away) { const w = (z) => { const t = (z + 0.10) / -0.14; return V.mix(chest(0.105, 0, -0.10), hips(0.10, 0, 0.055), clamp(t)); }; line(g, [w(-0.12), w(-0.23)], ink * 0.45, INK); for (const z of [-0.145, -0.19]) { const p = w(z), y = d2(K.Rc, 1); line(g, [V.add(p, y, -0.060), p, V.add(p, y, 0.060)], ink * 0.4, INK); } }
    const belt = poly(hull([...ring(hips, 0.020, 0.106, 0.156), ...ring(hips, 0.062, 0.100, 0.150)])); cel(g, belt, GLOVE, { ink: ink * 0.7, ds: 3, dl: 1.6 });
    if (!away) cel(g, poly([[0.024, -0.034], [0.034, -0.040], [0.052, -0.040], [0.066, -0.030], [0.066, 0.030], [0.052, 0.040], [0.034, 0.040], [0.024, 0.034]].map(([z, y]) => hips(0.108, y, z - 0.004))), GOLD, { ink: ink * 0.6, ds: 2.4, dl: 1.6 });
    // the neck and its seal
    const nk = limb(V.add(K.nck, d2(K.Rc, 2), -0.05), V.mix(K.nck, K.hed, 0.62), 17, 15, 0); cel(g, nk, SUIT, { ink, ds: 7, dl: 1.8 }); for (const t of [0.22, 0.40, 0.58]) { const p = V.mix(K.nck, K.hed, t), y = V.perp(V.norm(V.sub(K.hed, K.nck))); line(g, [V.add(p, y, -13), V.add(p, y, 13)], ink * 0.5, ARMOUR.light); }
    // the chest: suit, then the plate
    const T = curve(hull([...ring(chest, 0.165, 0.070, 0.095), ...ring(chest, 0.125, 0.100, 0.200), ...ring(chest, 0.02, 0.122, 0.195), ...ring(chest, -0.08, 0.100, 0.158)])); cel(g, T, SUIT, { ink, ds: 9, dl: 2 });
    const X = (y, z) => 0.030 + 0.108 * Math.sqrt(Math.max(0, 1 - (y / 0.205) ** 2)) - 0.10 * Math.max(0, z - 0.05), S = (y, z, l = 0) => chest(X(y, z) + l, y, z);
    const half = [[0.0, 0.118], [0.055, 0.130], [0.090, 0.172], [0.150, 0.160], [0.176, 0.090], [0.182, 0.010], [0.168, -0.060], [0.100, -0.088], [0.0, -0.118]], full = [...half, ...half.slice(1, -1).reverse().map(([y, z]) => [-y, z])];
    if (away) { const B = poly(full.map(([y, z]) => chest(-X(y, z), y, z))); cel(g, B, ARMOUR, { ink: ink * 0.9, ds: 9 }); return; }
    const P = curve(full.map(([y, z]) => [...S(y, z), z < 0 || Math.abs(y) > 0.12 ? 1 : 0]), 0.9); cel(g, P, ARMOUR, { ink: ink * 0.9, ds: 9, dl: 2.6 });
    g.save(); g.clip(P); g.fillStyle = "#4A566D"; g.fill(poly([[0.09, 0.18], [0.18, 0.17], [0.18, 0.07], [0.09, 0.052], [0.03, 0.10]].map(([y, z]) => S(-y, z)))); g.fill(poly([[0.09, 0.18], [0.18, 0.17], [0.18, 0.09], [0.10, 0.074], [0.03, 0.11]].map(([y, z]) => S(y, z)))); g.restore();
    line(g, [S(-0.178, 0.004), S(-0.090, -0.030), S(0, -0.014), S(0.090, -0.030), S(0.178, 0.004)], ink * 0.45, INK); line(g, [S(0, -0.02), S(0, -0.112)], ink * 0.45, INK);
    const hem = [[-0.166, -0.058], [-0.100, -0.086], [0, -0.115], [0.100, -0.086], [0.166, -0.058]].map(([y, z]) => S(y, z)); line(g, hem, ink * 2.0, INK); line(g, hem, ink * 1.25, GOLD.base);
    const B = poly(BOLT.map(([u, v]) => S(-u * 0.72 + 0.0, 0.036 + v * 0.62, 0.004))); g.lineWidth = ink * 1.5; g.strokeStyle = "#3A1C04"; g.stroke(B); lit(g, B, "#FFB21E", 18, 0.9); g.fillStyle = "#FFC22E"; g.fill(B); g.fillStyle = "#FFF3B8"; g.fill(poly(BOLT.map(([u, v]) => S(-u * 0.40, 0.036 + v * 0.42, 0.004))));
  };
  const clasps = () => { if (away) { const p = [-0.13, -0.07, 0, 0.07, 0.13].map((y) => chest(-0.10, y, 0.145 + 0.02 * (1 - Math.abs(y) / 0.13))); line(g, p, 9 + ink * 2, INK); line(g, p, 9, CAPE.shade); line(g, p.map(([x, y]) => [x, y - 1.6]), 4.6, CAPE.light); return; } for (const s of [-1, 1]) { const p = chest(0.070, s * 0.108, 0.166), c = poly([[-6.4, 0], [-3, -5], [3, -5], [6.4, 0], [3, 5], [-3, 5]].map(([x, y]) => [p[0] + x, p[1] + y])); cel(g, c, GOLD, { ink: ink * 0.7, ds: 2.4, dl: 1.4 }); } };
  const head = () => { const z = d2(K.Rh, 2), a = Math.atan2(z[0], -z[1]); g.save(); g.translate(K.hed[0], K.hed[1]); g.rotate(a); if (bold > 1.2) g.scale(1.06, 1.06); HEAD[side](g, bold > 1.05 ? ink * (bold > 1.2 ? 0.72 : 0.85) : ink * 0.92, bold > 1.05); g.restore(); };

  // ------------------------------------------------------------------ far to near
  const z = (p) => p[2], sides = ["L", "R"].sort((a, b) => z(K["sh" + a]) - z(K["sh" + b])), legs = ["L", "R"].sort((a, b) => z(K["kn" + a]) + z(K["an" + a]) - z(K["kn" + b]) - z(K["an" + b]));
  const reach = (s) => z(K["wr" + s]) + z(K["el" + s]) - 2 * z(K.chs), back = sides.filter((s, i) => i === 0 && (reach(s) < 40 || side !== "front")), up = (s) => K["el" + s][1] < K["sh" + s][1] - 10;
  if (!away) cape();
  if (side === "quarter") { arm(sides[0]); pad(sides[0]); }
  seat(); legs.forEach(leg); body(); clasps();
  if (away) { ["L", "R"].forEach((s) => { arm(s); }); cape(); ["L", "R"].forEach(pad); clasps(); head(); return; }
  if (side === "front") { ["L", "R"].forEach((s) => { arm(s); pad(s); }); head(); return; }
  if (up(sides[1])) { head(); arm(sides[1]); pad(sides[1]); } else { arm(sides[1]); pad(sides[1]); head(); }
}

/** A pose as a picture with his places marked, for the games' hero(): { canvas, width, height, at }. */
export function captain(K, o = {}, res = 1) {
  const pts = [...K.cape.flat(), ...["shL", "shR", "elL", "elR", "wrL", "wrR", "knL", "knR", "anL", "anR", "hed"].map((k) => K[k])], m = 74, x0 = Math.min(...pts.map((p) => p[0])) - m, x1 = Math.max(...pts.map((p) => p[0])) + m, y0 = Math.min(...pts.map((p) => p[1])) - m, y1 = Math.max(...pts.map((p) => p[1])) + m;
  const c = document.createElement("canvas"); c.width = Math.ceil((x1 - x0) * res); c.height = Math.ceil((y1 - y0) * res); const g = c.getContext("2d"); g.scale(res, res); g.translate(-x0, -y0); drawCaptain(g, K, o);
  const to = (p) => [(p[0] - x0) * res, (p[1] - y0) * res], grip = (s) => V.add(K["wr" + s], K["Rhand" + s][0], 0.066), boot = (s) => V.add(K["an" + s], K["Rfoot" + s][2], -0.10);
  return { canvas: c, at: { size: [c.width, c.height], handL: to(grip("L")), handR: to(grip("R")), bootL: to([K.anL[0], K.anL[1] + 20]), bootR: to([K.anR[0], K.anR[1] + 20]), soleL: to(boot("L")), soleR: to(boot("R")), chest: to(K.chs), head: to(K.hed), hip: to(K.pel), ground: to([K.pel[0], 0]) } };
}
