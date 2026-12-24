// Captain Joulz, drawn: flat shapes, a shade and a light, and an ink line, in plain Canvas 2D, the way the 2D games' scenes are drawn.
// His shapes are drawn2d.py's: the 3D model's own proportions, hands and boots taken over as clean outlines, one set for each pose. skeleton.json (skeleton.py) says where his hands, boots and head fall, so a scene can hold him by them.
// 200 px to the unit: he stands 400 px tall. cel(), poly() and curve() are what the scenes themselves are drawn with.
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const INK = "#06070C";
export const SUIT = { base: "#20242C", shade: "#111419", light: "#3C434F" };
export const ARMOUR = { base: "#2B313B", shade: "#161A20", light: "#8592A3" };
export const GLOVE = { base: "#1B1F27", shade: "#0D0F14", light: "#3B4350" };
export const GOLD = { base: "#FFB92B", shade: "#D27F10", light: "#FFE48A" };
export const CYAN = "#35E6FF";

const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], len: (a) => Math.hypot(a[0], a[1]), norm: (a) => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; }, mix: (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], perp: (a) => [-a[1], a[0]] };
export const poly = (p, close = true) => { const P = new Path2D(); p.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y))); if (close) P.closePath(); return P; };
/** A closed curve through points; a point with a third value of 1 is a corner. */
export const curve = (p, k = 1) => { const n = p.length, P = new Path2D(); P.moveTo(p[0][0], p[0][1]); for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], t = k / 6, u = b[2] ? [0, 0] : [(c[0] - a[0]) * t, (c[1] - a[1]) * t], v = c[2] ? [0, 0] : [(d[0] - b[0]) * t, (d[1] - b[1]) * t]; P.bezierCurveTo(b[0] + u[0], b[1] + u[1], c[0] - v[0], c[1] - v[1], c[0], c[1]); } P.closePath(); return P; };
const moved = (P, x, y) => { const q = new Path2D(); q.addPath(P, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };

/** One flat shape: its base tone, a crescent of shade on the side away from the light, a crescent of light on the other. */
export function cel(g, P, c, { L = [-0.55, -0.83], ds = 5, dl = 2.4, ink = 3 } = {}) {
  if (ink) { g.lineWidth = ink * 2; g.lineJoin = "round"; g.strokeStyle = c.ink ?? INK; g.stroke(P); }
  g.fillStyle = c.base; g.fill(P);
  const crescent = (x, y, col) => { if (!x && !y) return; g.save(); g.clip(P); const q = new Path2D(); q.rect(-4000, -4000, 8000, 8000); q.addPath(moved(P, x, y)); g.fillStyle = col; g.fill(q, "evenodd"); g.restore(); };
  if (ds) crescent(L[0] * ds, L[1] * ds, c.shade);
  if (dl) crescent(-L[0] * dl, -L[1] * dl, c.light);
}

/** For a small picture: the light along his lit edges is wider and paler, so black armour still has a shape on a dark scene. */
export const lifted = (bold) => (g, P, c, o = {}) => paint(g, P, bold > 1.3 && c.light in PALE ? { ...c, light: PALE[c.light] } : c, { ...o, dl: (o.dl ?? 2.4) * (1 + (bold - 1) * 1.7) });
const paint = cel, PALE = { "#3C434F": "#7A8797", "#3B4350": "#7A8797", "#8592A3": "#B4C1D0" };

/** Fills a pose's layers, far to near. The visor, the bolt and the lamps on his helmet give light. */
export function drawCaptain(g, layers) {
  const k = Math.hypot(g.getTransform().a, g.getTransform().b);
  for (const { c, p, glow, blur } of layers) {
    if (!p) continue;
    const P = new Path2D();
    for (const o of p) { o.forEach(([x, y], i) => (i ? P.lineTo(x, y) : P.moveTo(x, y))); P.closePath(); }
    g.save(); g.fillStyle = c;
    if (glow) { g.shadowColor = glow; g.shadowBlur = blur * k; g.fill(P, "evenodd"); }
    g.fill(P, "evenodd"); g.restore();
  }
}
/** A pose for the game or for a large picture: under about 130 px he wants the phone's drawing. */
export const drawing = (D, name, bold = 1) => D[(bold > 1.3 ? "small-" : "") + name];

/** A pose as a picture with his places marked, for the games' hero(): { canvas, width, height, at }. */
export function captain(K, layers, res = 1) {
  const pts = layers.flatMap((l) => (l.p ?? []).flat()), m = 40, r = pts.reduce((a, [x, y]) => [Math.min(a[0], x), Math.max(a[1], x), Math.min(a[2], y), Math.max(a[3], y)], [1e9, -1e9, 1e9, -1e9]), x0 = r[0] - m, x1 = r[1] + m, y0 = r[2] - m, y1 = r[3] + m;
  const c = document.createElement("canvas"); c.width = Math.ceil((x1 - x0) * res); c.height = Math.ceil((y1 - y0) * res); const g = c.getContext("2d"); g.scale(res, res); g.translate(-x0, -y0); drawCaptain(g, layers);
  const to = (p) => [(p[0] - x0) * res, (p[1] - y0) * res], grip = (s) => V.add(K["wr" + s], K["Rhand" + s][0], 0.066), boot = (s) => V.add(K["an" + s], K["Rfoot" + s][2], -0.10);
  return { canvas: c, at: { size: [c.width, c.height], handL: to(grip("L")), handR: to(grip("R")), bootL: to([K.anL[0], K.anL[1] + 20]), bootR: to([K.anR[0], K.anR[1] + 20]), soleL: to(boot("L")), soleR: to(boot("R")), chest: to(K.chs), head: to(K.hed), hip: to(K.pel), ground: to([K.pel[0], 0]) } };
}
