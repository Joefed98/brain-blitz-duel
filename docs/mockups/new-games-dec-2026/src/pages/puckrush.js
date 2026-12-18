// title: Puck Rush (mockup)
// captions: {"start":"Round 3: the arena table in 3D. Puck on the spot, the keeper guarding the goal (cyan ring = its reach, gold lip = open). Your thumb drags anywhere in the lit zone below the puck.","play-a":"Wind-up with spin: thumb pulled down, then flicked right. The aim curls round the keeper, who reads the straight line (cyan).","play-b":"A straight one-timer into the keeper's reach: Saved, the rebound comes back down. Red countdown.","win":"10th goal: the goal light flashes gold, gold shafts, the rails turn gold, the keeper left on the wrong side.","loss":"Time up on 6 of 10: the keeper holds the last puck, the goal light red, the arena dims.","reveal":"Reveal: every shot on the finished table from the same camera: goals gold, saves cyan, the best curl lit.","easy":"Easy: wide goal, slow keeper with a short reach, 8 goals.","normal":"Normal: medium goal, keeper reach a bit wider, 10 goals.","hard":"Hard: narrower goal, quicker keeper, a pillar in front of the goal.","expert":"Expert: narrow goal, quick keeper with a long reach, two pillars and a sliding bar.","clip":"Clip (Blender frames): wind-up and a sideways flick, the puck curls past the keeper, goal light; then a one-timer is saved."}
// Puck Rush (Sports), round 3: the premium pass. The table is real 3D: src/3d/puckrush.py builds it in Blender and
// renders the stills (assets/3d/puckrush/) and the clip frames (.cache/3d/puckrush/clip/). This page shows the render as an
// <img class="art"> filling the field and draws the HUD over it: the keeper's reach ring, the open goal lip, the aim
// line, the touch rings and the labels. Everything the two share (the table, the levels, the camera and where every
// object is in every state and clip frame) is written ONCE in the SCENE block below; the Blender script runs that block in
// node and builds the same scene, and the overlay projects its points through the same camera, so they sit on the table.
// In the app, the 3D engine would draw these Blender models live with three.js; the stills stand for that.

/* SCENE-BEGIN: shared with src/3d/puckrush.py (it runs this block in node). Pure: no kit, no DOM. */
// Table units: the playing surface runs x -1..1 (across) and y -1.8 (your end) .. 1.8 (the keeper's goal), surface z = 0.
const TABLE = { hw: 1, hl: 1.8, rail: 0.12, railH: 0.075, ky: 1.5, pr: 0.085, ph: 0.032, mr: 0.15, mh: 0.06 };
const LV3 = {
  easy: { gw: 0.56, kr: 0.14, reach: 0.08, target: 8, pillars: [], bar: null },
  normal: { gw: 0.48, kr: 0.145, reach: 0.15, target: 10, pillars: [], bar: null },
  hard: { gw: 0.42, kr: 0.15, reach: 0.19, target: 10, pillars: [[0, 0.72]], bar: null },
  expert: { gw: 0.38, kr: 0.155, reach: 0.22, target: 12, pillars: [[-0.46, 0.7], [0.46, 0.7]], bar: { y: -0.05, w: 0.56, x: -0.2, ghosts: [0.02, 0.22] } },
};
// One camera per field size: low, behind your end, looking down the table to the keeper's goal. Horizontal sensor fit,
// 36 mm sensor: focal length in pixels = lens / 36 * field width. Picked by the field's aspect.
function camFor(W, H) {
  const a = W / H;
  if (a < 0.56) return { loc: [0, -2, 1.4], at: [0, -0.33, 0], lens: 50 }; // 374 x 724 (390 x 844 phone)
  if (a < 0.64) return { loc: [0, -2.9, 3.6], at: [0, -0.25, 0], lens: 46 }; // 374 x 603 (reveal, 390 x 844: higher, the whole table)
  if (a < 0.72) return { loc: [0, -2.05, 1.4], at: [0, -0.38, 0], lens: 50 }; // 359 x 547 (375 x 667 phone)
  return { loc: [0, -2.9, 3.6], at: [0, -0.1, 0], lens: 42 }; // 359 x 426 (reveal, 375 x 667: higher, the whole table)
}
const SPOT = [0, -0.72];
const r3 = (n) => Math.round(n * 1000) / 1000;
const ez = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const sp = (t, a, b) => ez((t - a) / (b - a));
const lin = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const mix = (a, b, x) => a + (b - a) * Math.max(0, Math.min(1, x));
const mixP = (a, b, x) => [mix(a[0], b[0], x), mix(a[1], b[1], x)];
function bez(a, c, b, n) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n; o.push([(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]]); } return o; }
const plen = (p) => p.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
function along(p, d) { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= l) return mixP(a, b, l ? d / l : 0); d -= l; } return p[p.length - 1]; }
// a bank off a side rail (-1 left, 1 right) from P to T
function bank(P, T, side) { const wx = side * (TABLE.hw - TABLE.pr), Tm = [2 * wx - T[0], T[1]], k = (P[0] - wx) / (P[0] - Tm[0]); return [P, [wx, P[1] + (Tm[1] - P[1]) * k], T]; }
// the clip's shots: the curl (spin) from the spot past the keeper into the left corner, and the straight one-timer
const CURL = { P: [0.18, -0.72], C: [1.0, 0.85], T: [-0.3, 1.8] };
const curlAim = (sw) => bez(CURL.P, mixP([(CURL.P[0] + 0.42) / 2, 0.55], CURL.C, sw), mixP([0.42, 1.8], CURL.T, sw), 24);
const SHOT2 = { from: [-0.85, -1.62], P: [-0.32, -0.55], S: [0.08, 1.33], R: [-0.55, -0.25] };
// scene(state, t): where every object is. k.x is the keeper's x in table units.
function scene(state, t) {
  const lv = LV3[state] ? state : "normal", L = LV3[lv];
  const S = { lv, k: { x: 0, tilt: 0, mode: "idle", flash: 0 }, pucks: [], mallet: [0, -1.32], lamp: "off", rail: "green", dim: 0, flash: 0, netX: 0, bar: L.bar ? L.bar.x : null, confetti: 0, curl: null };
  if (state === "start" || LV3[state] || state === "reveal") {
    S.pucks = [{ x: SPOT[0], y: SPOT[1], a: 1 }];
    if (state === "reveal") { S.pucks = []; S.mallet = null; S.lamp = "gold"; S.rail = "gold"; }
    return S;
  }
  if (state === "win") {
    Object.assign(S, { lamp: "gold", rail: "gold", flash: 1, netX: -0.3, confetti: 1 });
    S.k = { x: 0.3, tilt: -16, mode: "beaten", flash: 0 };
    S.pucks = [{ x: -0.3, y: 1.93, a: 1 }];
    S.mallet = [0.1, -1.05];
    return S;
  }
  if (state === "loss") {
    Object.assign(S, { lamp: "red", rail: "red", dim: 1 });
    S.k = { x: 0.02, tilt: 0, mode: "hold", flash: 0 };
    S.pucks = [{ x: 0.03, y: TABLE.ky - L.kr - TABLE.pr - 0.01, a: 1 }];
    S.mallet = [0.22, -1.12];
    return S;
  }
  if (state === "play-a") t = 2.3;
  if (state === "play-b") t = 7.3;
  // the clip (and the two play states, which are frames of it)
  const P = CURL.P;
  if (t < 5.2) {
    if (t < 0.6) {
      S.pucks = [{ ...xy(mixP([0, -1.6], P, sp(t, 0, 0.6))), a: 1 }];
      S.mallet = mixP([0.4, -1.55], [0.3, -1.25], sp(t, 0, 0.6));
    } else if (t < 2.45) {
      const aim = curlAim(sp(t, 1.2, 2.0)), d0 = [aim[1][0] - P[0], aim[1][1] - P[1]], dl = Math.hypot(d0[0], d0[1]);
      const pull = TABLE.mr + TABLE.pr + 0.03 + 0.3 * sp(t, 0.7, 1.6);
      S.pucks = [{ x: P[0], y: P[1], a: 1 }];
      S.mallet = [P[0] - (d0[0] / dl) * pull, P[1] - (d0[1] / dl) * pull];
      S.k.x = mix(0, 0.12, sp(t, 1.0, 2.2));
      S.curl = sp(t, 1.2, 2.0);
    } else {
      const path = curlAim(1), tot = plen(path), tg = 3.75;
      const d = t < tg ? tot * lin(t, 2.45, tg) : tot;
      const p = along(path, d);
      S.pucks = [{ x: p[0], y: t < tg ? p[1] : mix(1.8, 1.95, lin(t, tg, 3.95)), a: t < 4.4 ? 1 : Math.max(0, 1 - (t - 4.4) * 2.5), trail: t < tg ? r3(d) : null }];
      S.mallet = mixP([P[0] - 0.05, P[1] - 0.28], [0.15, -1.1], sp(t, 2.45, 3.4));
      // the keeper chases the puck's first line (to the right), then can't get back to the curl
      S.k.x = t < 3.2 ? mix(0.12, 0.34, sp(t, 2.5, 3.2)) : mix(0.34, 0.12, sp(t, 3.25, 4.3));
      if (t >= tg) {
        S.k.tilt = t < 4.9 ? -14 * (1 - lin(t, 4.4, 4.9)) : 0; S.k.mode = t < 4.9 ? "beaten" : "idle";
        S.flash = Math.max(0, 1 - (t - tg) / 1.3); S.netX = CURL.T[0];
        S.lamp = t < 5.05 ? "gold" : "off"; S.rail = t < 4.6 ? "gold" : "green"; S.confetti = t < 5.1 ? lin(t, tg, tg + 0.15) : 0;
      }
    }
    return S;
  }
  // 5.2-8: the next serve, a straight one-timer, saved, the rebound comes back
  const { from, P: P2, S: Sv, R } = SHOT2;
  S.k.x = mix(0.06, 0.1, sp(t, 5.2, 6));
  if (t < 6.5) {
    S.pucks = [{ ...xy(mixP(from, P2, sp(t, 5.2, 6.4))), a: 1 }];
    S.mallet = mixP([0.15, -1.1], [P2[0] - 0.04, P2[1] - TABLE.mr - TABLE.pr - 0.02], sp(t, 5.6, 6.45));
  } else {
    const tHit = 7.0;
    if (t < tHit) {
      const p = mixP(P2, Sv, lin(t, 6.5, tHit));
      S.pucks = [{ x: p[0], y: p[1], a: 1, trail: r3(Math.hypot(Sv[0] - P2[0], Sv[1] - P2[1]) * lin(t, 6.5, tHit)) }];
      S.k.x = mix(0.1, 0.14, sp(t, 6.5, 7));
    } else {
      S.k.x = 0.14; S.k.mode = "save"; S.k.flash = Math.max(0, 1 - (t - tHit) / 0.9);
      const p = mixP(Sv, R, sp(t, tHit, 7.95));
      S.pucks = [{ x: p[0], y: p[1], a: 1 }];
    }
    S.mallet = mixP([P2[0] - 0.02, P2[1] - 0.22], [-0.3, -1.1], sp(t, 6.55, 7.4));
  }
  return S;
}
function xy(p) { return { x: p[0], y: p[1] }; }
const SCENE_STATES = ["start", "play-a", "play-b", "win", "loss", "reveal", "easy", "normal", "hard", "expert"];
/* SCENE-END */

/* ───────── projection: the same pinhole camera Blender renders with ───────── */
function projector(W, H) {
  const c = camFor(W, H);
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const nrm = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = nrm(sub(c.at, c.loc)), r = nrm(cross(f, [0, 0, 1])), u = cross(r, f), F = (c.lens / 36) * W;
  const P = (x, y, z = 0) => { const d = sub([x, y, z], c.loc), zc = dot(d, f); return [W / 2 + (F * dot(d, r)) / zc, H / 2 - (F * dot(d, u)) / zc]; };
  P.scale = (x, y, z = 0) => F / dot(sub([x, y, z], c.loc), f); // pixels per table unit at that point
  return P;
}

const f2 = (n) => Math.round(n * 100) / 100;
const CY = "#5ee6ff", GOLD = "#ffd98a";
const LVN = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const BAND = 52;
const pts = (P, arr, z) => arr.map(([x, y]) => P(x, y, z).map(f2).join(",")).join(" ");
const blurF = (id, sd) => s("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: sd }));
document.head.append(h("style", {}, `.pills{gap:6px}.pill{padding:0 10px;gap:6px;background:rgb(6 9 18 / .72);backdrop-filter:blur(6px)}
.pr-band{display:flex;align-items:center;gap:10px;font-size:13px;line-height:16px;font-weight:700;color:rgb(255 255 255 / .9)}
.pr-band i{width:30px;height:30px;border-radius:50%;border:2px solid #ffd98a;display:grid;place-items:center;flex:none;box-shadow:0 0 12px rgb(255 217 138 / .35)}
.pr-band i::after{content:"";width:8px;height:8px;border-radius:50%;background:#ffd98a}
.pr-band .k{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#ffd98a;padding:3px 8px;border:1px solid rgb(255 217 138 / .45);border-radius:999px}
.juice{text-shadow:0 2px 10px rgb(0 0 0 / .85),0 0 2px rgb(0 0 0 / .9)}.juice.sm{font-size:14px;font-weight:800}
.pr-tag{position:absolute;transform:translate(-50%,-50%);font-size:12px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgb(5 8 16 / .78);border:1px solid currentColor;white-space:nowrap}`));

function still(key, W, H) { return h("img", { class: "art", src: `assets/3d/puckrush/${key}-${Math.round(W)}x${Math.round(H)}.webp`, alt: "" }); }
function stillKey(state) { return state === "normal" ? "start" : state; }

/* ───────── the overlay: drawn from the same camera ───────── */
function overlay(W, H, state, S, opts = {}) {
  const P = projector(W, H), L = LV3[S.lv], T = TABLE;
  const svg = svgEl(W, H, "art");
  svg.style.pointerEvents = "none";
  const defs = s("defs", {}, blurF("pr-b3", 3), blurF("pr-b6", 6),
    s("radialGradient", { id: "pr-zone", cx: 0.5, cy: 0.5, r: 0.5 }, s("stop", { offset: 0, "stop-color": GOLD, "stop-opacity": 0.16 }), s("stop", { offset: 1, "stop-color": GOLD, "stop-opacity": 0 })));
  svg.append(defs);
  const kx = S.k.x * 1, ky = T.ky;
  // the keeper's reach ring (on the table) and the open goal lip
  if (opts.ring !== false) {
    const R = L.kr + L.reach, ring = [];
    for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; ring.push([kx + Math.cos(a) * R, ky + Math.sin(a) * R]); }
    const clipped = ring.map(([x, y]) => [x, Math.min(y, T.hl)]);
    svg.append(s("polygon", { points: pts(P, clipped, 0.004), fill: CY, opacity: 0.1 }), s("polygon", { points: pts(P, clipped, 0.004), fill: "none", stroke: CY, "stroke-width": 1.8, "stroke-dasharray": "5 5", opacity: 0.85 }));
  }
  if (opts.lip !== false) {
    const R = L.kr + L.reach, gl = -L.gw, gr = L.gw;
    for (const [a, b] of [[gl, Math.max(gl, Math.min(gr, kx - R))], [Math.max(gl, Math.min(gr, kx + R)), gr]]) if (b - a > 0.04) {
      const line = pts(P, [[a, T.hl - 0.01], [b, T.hl - 0.01]], 0.01);
      svg.append(s("polyline", { points: line, stroke: GOLD, "stroke-width": 10, opacity: 0.45, filter: "url(#pr-b3)" }), s("polyline", { points: line, stroke: GOLD, "stroke-width": 4, "stroke-linecap": "round" }));
    }
  }
  if (S.flash > 0) {
    const g = P(S.netX, T.hl + 0.05, 0.1), sc = P.scale(S.netX, T.hl);
    defs.append(s("radialGradient", { id: "pr-flash" }, s("stop", { offset: 0, "stop-color": "#fff6dc", "stop-opacity": 0.95 }), s("stop", { offset: 0.35, "stop-color": GOLD, "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": GOLD, "stop-opacity": 0 })));
    svg.append(s("ellipse", { cx: f2(g[0]), cy: f2(g[1]), rx: f2(sc * 1.1), ry: f2(sc * 0.55), fill: "url(#pr-flash)", opacity: f2(0.9 * S.flash) }));
    for (let i = 0; i < 11; i++) { // light rays fanning back from the goal
      const a = -1.25 + (i / 10) * 2.5, l = sc * (1.1 + (i % 3) * 0.35);
      svg.append(s("polygon", { points: `${f2(g[0])},${f2(g[1])} ${f2(g[0] + Math.sin(a - 0.04) * l)},${f2(g[1] + Math.cos(a - 0.04) * l * 0.6)} ${f2(g[0] + Math.sin(a + 0.04) * l)},${f2(g[1] + Math.cos(a + 0.04) * l * 0.6)}`, fill: "#fff3c8", opacity: f2(0.16 * S.flash) }));
    }
  }
  return { svg, P };
}
// a polyline on the table at puck height, glowing
function aimLine(svg, P, path, col, A = 1, dash = "2 9") {
  const p = pts(P, path, T0());
  svg.append(s("polyline", { points: p, stroke: col, "stroke-width": 9, fill: "none", opacity: 0.22 * A, filter: "url(#pr-b3)", "stroke-linejoin": "round" }),
    s("polyline", { points: p, stroke: col, "stroke-width": 3, fill: "none", opacity: 0.95 * A, "stroke-dasharray": dash, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  const e = P(...path[path.length - 1], T0()), q = P(...path[path.length - 3] || path[0], T0()), an = Math.atan2(e[1] - q[1], e[0] - q[0]);
  svg.append(s("path", { d: `M${f2(e[0] - Math.cos(an - 0.5) * 13)} ${f2(e[1] - Math.sin(an - 0.5) * 13)}L${f2(e[0])} ${f2(e[1])}L${f2(e[0] - Math.cos(an + 0.5) * 13)} ${f2(e[1] - Math.sin(an + 0.5) * 13)}`, stroke: col, "stroke-width": 3, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: A }));
}
const T0 = () => TABLE.ph / 2;
// a fading motion trail behind a moving puck along a path, `d` the distance travelled
function trail(svg, P, path, d, col = "#ff6a6a") {
  for (let i = 1; i <= 7; i++) {
    const dd = d - i * 0.08; if (dd <= 0) break;
    const q = along(path, dd), c = P(q[0], q[1], T0()), r = P.scale(q[0], q[1]) * TABLE.pr * (1 - i * 0.09);
    svg.append(s("ellipse", { cx: f2(c[0]), cy: f2(c[1]), rx: f2(r), ry: f2(r * 0.55), fill: col, opacity: f2(0.34 * (1 - i / 8)) }));
  }
}
// the touch: a ghost thumb, the 56 px touch ring, and the pull back from where the drag began
function thumb(svg, at, from, opts = {}) {
  const [x, y] = at;
  if (from) svg.append(s("circle", { cx: from[0], cy: from[1], r: 10, fill: "none", stroke: GOLD, "stroke-width": 2, opacity: 0.6, "stroke-dasharray": "3 4" }), s("line", { x1: from[0], y1: from[1], x2: x, y2: y, stroke: GOLD, "stroke-width": 2.5, "stroke-dasharray": "2 6", "stroke-linecap": "round", opacity: 0.85 }));
  svg.append(s("circle", { cx: x, cy: y, r: 28, fill: "url(#pr-zone)" }), s("circle", { cx: x, cy: y, r: 28, fill: "rgb(255 217 138 / 0.1)", stroke: GOLD, "stroke-width": 2.4 }));
  if (opts.flick) { // the sideways flick that adds spin
    const sd = opts.flick;
    svg.append(s("path", { d: `M${f2(x - sd * 6)} ${f2(y + 36)}Q${f2(x + sd * 30)} ${f2(y + 40)} ${f2(x + sd * 44)} ${f2(y + 14)}`, stroke: "#fff", "stroke-width": 3, fill: "none", "stroke-linecap": "round", opacity: 0.9 }),
      s("path", { d: `M${f2(x + sd * 36)} ${f2(y + 14)}L${f2(x + sd * 45)} ${f2(y + 12)}L${f2(x + sd * 47)} ${f2(y + 23)}`, stroke: "#fff", "stroke-width": 3, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 }));
  }
  if (opts.ghost !== false) { // a translucent thumb coming up from the bottom-right edge
    const g = s("g", { opacity: 0.32, transform: `rotate(-24 ${f2(x)} ${f2(y)})` });
    g.append(s("path", { d: `M${f2(x - 21)} ${f2(y + 6)}C${f2(x - 23)} ${f2(y - 26)} ${f2(x + 23)} ${f2(y - 26)} ${f2(x + 21)} ${f2(y + 6)}L${f2(x + 26)} ${f2(y + 120)}L${f2(x - 26)} ${f2(y + 120)}Z`, fill: "#f4dcc8" }), s("path", { d: `M${f2(x - 11)} ${f2(y - 8)}C${f2(x - 10)} ${f2(y - 18)} ${f2(x + 10)} ${f2(y - 18)} ${f2(x + 11)} ${f2(y - 8)}`, stroke: "#fff", "stroke-width": 2, fill: "none", opacity: 0.8 }));
    svg.append(g);
  }
}

/* ───────── the states ───────── */
page({
  kind: "arcade",
  grp: "sports",
  motif: '<path d="M6 4h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M9.5 8.5a4.5 4.5 0 0 0 9 0Z" fill="currentColor"/><path d="M12 23C5 20 6 13 16 10" stroke="currentColor" stroke-width="1.8" stroke-dasharray="1.5 2.5" stroke-linecap="round" fill="none"/><circle cx="12" cy="23" r="3.2" fill="currentColor"/>',
  render(state, t) {
    if (state === "reveal") return revealOf();
    // the clip is Blender frames rendered at 10 a second (each shown for two of the recorder's 20): the overlay follows the
    // same quantised time so it stays on the frame
    if (state === "clip") t = Math.min(7.9, Math.floor(t * 10 + 1e-6) / 10);
    const lv = isLevel(state) ? state : "normal", L = LV3[lv];
    const SC = { start: [0, 1, null], "play-a": [36, 0.7, null], "play-b": [64, 0.14, 8], win: [186, 0.32, null], loss: [92, 0, 0] };
    let [score, timer, secs] = SC[state] || [0, 1, null];
    let goals = { start: 0, "play-a": 3, "play-b": 5, win: 10, loss: 6 }[state] ?? 0;
    const S = scene(state, t);
    let band = "Drag down anywhere, let go to shoot";
    if (state === "clip") {
      goals = t >= 3.75 ? 4 : 3; score = t >= 3.75 ? 52 : 36; timer = 0.55 - t * 0.012;
      band = t > 1.2 && t < 2.45 ? "Flick sideways as you let go: spin" : band;
    }
    if (state === "play-a") band = "Flick sideways as you let go: spin";
    const juice = [];
    return {
      name: "Puck Rush",
      score, timer, secs,
      band: BAND,
      world: (w, hh, field) => {
        const W = Math.round(w), H = Math.round(hh);
        const img = state === "clip" ? h("img", { class: "art", src: `.cache/3d/puckrush/clip/f${String(Math.round(t * 20)).padStart(4, "0")}.jpg`, alt: "" }) : still(stillKey(state), W, H);
        field.append(img);
        const fin = state === "win" || state === "loss";
        const { svg, P } = overlay(W, H, state, S, { ring: !fin && S.k.mode !== "beaten", lip: !fin && S.flash === 0 });
        const tag = (txt, x, y, col, cls = "sm") => juice.push([txt, x, y, col, cls]);
        const ctr = (x, y, z = 0) => P(x, y, z);
        const isClip = state === "clip" || state === "play-a" || state === "play-b";
        const tt = state === "play-a" ? 2.3 : state === "play-b" ? 7.3 : t;
        if (state === "start" || isLevel(state)) {
          // the thumb zone: the lit band below the puck where a drag starts
          const top = ctr(0, SPOT[1] - 0.3)[1];
          svg.append(s("rect", { x: 14, y: f2(top), width: W - 28, height: f2(H - top - 12), rx: 18, fill: "rgb(255 217 138 / 0.05)", stroke: GOLD, "stroke-width": 1.4, "stroke-dasharray": "4 7", opacity: 0.7 }));
          if (state === "start") {
            thumb(svg, [W * 0.76, H * 0.9], null);
            const k = ctr(0, T0y(L)), o = ctr((L.gw + L.kr + L.reach) / 2, TABLE.hl);
            tag("Keeper reach", k[0], k[1] + 6, CY);
            tag("Open", o[0] + 6, o[1] - 16, GOLD);
            tag("Drag anywhere here", W * 0.34, top + 22, GOLD);
          }
          if (L.bar) { const b = ctr(L.bar.x, L.bar.y, 0.05); for (const gx of L.bar.ghosts) { const q = ctr(gx, L.bar.y, 0.05); svg.append(s("ellipse", { cx: f2(q[0]), cy: f2(q[1]), rx: f2(P.scale(gx, L.bar.y) * L.bar.w / 2), ry: 5, fill: "#ffb547", opacity: 0.16 })); } tag("Sliding bar", b[0], b[1] + 26, "#ffb547"); }
        }
        if (isClip && tt >= 0.6 && tt < 2.45) {
          const sw = S.curl, path = curlAim(sw), A = sp(tt, 0.7, 1.0);
          // the keeper's read: the straight line the puck starts on
          const d0 = [path[1][0] - CURL.P[0], path[1][1] - CURL.P[1]], kRail = d0[0] ? ((Math.sign(d0[0]) * (TABLE.hw - TABLE.pr)) - CURL.P[0]) / d0[0] : 99, k = Math.min((TABLE.ky - CURL.P[1]) / d0[1], kRail);
          aimLine(svg, P, [CURL.P, [CURL.P[0] + d0[0] * k, TABLE.ky]], CY, 0.8 * sp(tt, 0.9, 1.3), "1 7");
          aimLine(svg, P, path, "#fff", A);
          // the thumb: drag began below the puck, pulled down, then flicked right
          const pk = ctr(...CURL.P), drop = Math.min(70, (H - 36 - pk[1] - 60) / 2), from = [pk[0] + 22, Math.min(pk[1] + 150, H - 36 - drop)], pull = sp(tt, 0.7, 1.6);
          const at = [from[0] + 26 * sp(tt, 1.2, 2.0), from[1] + drop * pull];
          thumb(svg, at, from, { flick: tt > 1.2 ? 1 : 0, ghost: state !== "clip" });
          if (sw > 0.6) { const c = ctr(...along(path, plen(path) * 0.45)); tag("Spin", c[0] + 34, c[1], "#fff"); }
          if (state === "play-a") { const kk = ctr(S.k.x, TABLE.ky); tag("Keeper reads straight", kk[0] - 6, kk[1] + 58, CY); }
        }
        if (isClip && tt >= 2.45 && tt < 3.75) { const path = curlAim(1); trail(svg, P, path, S.pucks[0].trail); if (tt < 3.4) { const c = ctr(...along(path, plen(path) * 0.45)); tag("Spin", c[0] + 34, c[1], "#fff"); } }
        if (isClip && tt >= 3.75 && tt < 5.1) { const g = ctr(0, TABLE.hl); tag("Goal", W / 2, g[1] + 70, GOLD, ""); tag("Curled past +4", W / 2, g[1] + 98, "#fff"); }
        if (isClip && tt >= 6.5 && tt < 7.0) trail(svg, P, [SHOT2.P, SHOT2.S], S.pucks[0].trail);
        if (isClip && tt >= 7.0) {
          const k = ctr(S.k.x, TABLE.ky);
          svg.append(s("circle", { cx: f2(k[0]), cy: f2(k[1]), r: 30, fill: "none", stroke: "#fff", "stroke-width": 3, opacity: f2(0.9 * S.k.flash) }));
          tag("Saved", k[0] + 70, k[1] + 4, CY, "");
          if (state === "play-b") { const r = ctr(-0.45, -0.1); tag("One-time the rebound", W / 2, r[1] + 40, "#fff"); aimLine(svg, P, [SHOT2.P, SHOT2.S], CY, 0.55, "4 6"); }
        }
        if (state === "win") { const g = ctr(0, TABLE.hl); tag("Goal 10", W / 2, g[1] + 64, GOLD, ""); }
        if (state === "loss") { const k = ctr(S.k.x, TABLE.ky); tag("Held", k[0] + 58, k[1] + 4, "#ff8a9a"); }
        return svg;
      },
      controls: (bandEl) => {
        const fin = state === "win" || state === "loss";
        bandEl.append(h("div", { class: "pr-band" }, fin ? null : h("i"), h("span", {}, fin ? (state === "win" ? "Target reached: run over" : "Time up") : band), state === "play-a" || (state === "clip" && band.startsWith("Flick")) ? h("span", { class: "k" }, "Spin") : null));
      },
      overlay: (field) => {
        field.append(h("div", { class: "pills" },
          h("span", { class: "pill" + (state === "win" ? " gold" : state === "loss" ? " bad" : "") }, "Goals", h("b", { class: state === "win" ? "good" : state === "loss" ? "bad" : "" }, `${goals}/${L.target}`)),
          h("span", { class: "sp" }),
          h("span", { class: "pill" }, h("b", {}, LVN[lv]))));
        for (const [txt, x, y, col, cls] of juice) field.append(h("div", { class: "juice" + (cls ? " " + cls : ""), style: { left: Math.round(x) + "px", top: Math.round(y) + "px", color: col } }, txt));
      },
      run: state === "win" ? { win: true, title: "10 goals, 7 beat the keeper", sub: "Target reached with 19 s to spare", score: "186", y: 0.62 }
        : state === "loss" ? { win: false, title: "Time up: 6 of 10", sub: "The keeper saved 9 of 15 shots", score: "92", y: 0.62 } : null,
      finish: state === "win" ? "win" : state === "loss" ? "loss" : null,
    };
  },
});
function T0y(L) { return TABLE.ky - L.kr - L.reach - 0.12; }

// the reveal: the finished table from the same camera, every shot of the run drawn on it, the best curl lit
const RUN = [ // [from, goal x (-1..1 of the goal) or null for a save at keeper x, kind: 0 straight, ±1 bank side, "c" curl]
  [[-0.4, -0.7], -0.75, 0], [[0.5, -0.8], 0.7, 0], [[0.05, -0.62], null, 0, 0.1], [[-0.2, -0.9], 0.6, -1], [[0.45, -0.6], -0.6, 1],
  [[-0.3, -0.5], null, 0, -0.15], [[-0.6, -0.8], 0.8, 0], [[0.55, -0.55], -0.7, "c"], [[0.1, -0.85], null, 0, 0.05], [[0.65, -0.75], -0.5, 1],
  [[-0.35, -0.6], 0.5, -1], [[0.2, -0.45], null, 0, 0.12], [[-0.1, -0.7], -0.85, 0], [[0.35, -0.9], null, 0, -0.04],
];
function revealOf() {
  return {
    name: "Puck Rush",
    reveal: {
      score: 186, title: "Won", sub: "19 s left", mode: "Practice · Normal",
      left: "15 shots, 10 goals", right: "Best: the curl past the keeper",
      board: (w, hh, stage) => {
        const W = Math.round(w), H = Math.round(hh), L = LV3.normal, Tl = TABLE.hl;
        stage.append(still("reveal", W, H));
        const S = scene("reveal", 99);
        const { svg, P } = overlay(W, H, "reveal", S, { ring: false, lip: false });
        for (const [f, gx, kind, kx] of RUN) {
          if (gx == null) {
            const e = [kx, TABLE.ky - L.kr - TABLE.pr], line = pts(P, [f, e], T0()), c = P(...e, T0());
            svg.append(s("polyline", { points: line, stroke: CY, "stroke-width": 2, "stroke-dasharray": "5 5", fill: "none", opacity: 0.7 }), s("path", { d: `M${f2(c[0] - 5)} ${f2(c[1] - 5)}L${f2(c[0] + 5)} ${f2(c[1] + 5)}M${f2(c[0] + 5)} ${f2(c[1] - 5)}L${f2(c[0] - 5)} ${f2(c[1] + 5)}`, stroke: CY, "stroke-width": 2.4, "stroke-linecap": "round" }));
          } else {
            const T = [gx * L.gw * 0.85, Tl];
            const path = kind === "c" ? bez(f, [f[0] + 0.7, 0.6], T, 18) : kind ? bank(f, T, kind) : [f, T];
            svg.append(s("polyline", { points: pts(P, path, T0()), stroke: GOLD, "stroke-width": 2, fill: "none", opacity: 0.6, "stroke-linejoin": "round" }));
            for (const b of kind && kind !== "c" ? path.slice(1, -1) : []) { const c = P(...b, T0()); svg.append(s("circle", { cx: f2(c[0]), cy: f2(c[1]), r: 3.5, fill: "#fff", opacity: 0.85 })); }
          }
          const a = P(...f, T0()); svg.append(s("circle", { cx: f2(a[0]), cy: f2(a[1]), r: 4, fill: gx == null ? CY : GOLD }));
        }
        const best = curlAim(1);
        svg.append(s("polyline", { points: pts(P, best, T0()), stroke: GOLD, "stroke-width": 10, fill: "none", opacity: 0.35, filter: "url(#pr-b3)" }), s("polyline", { points: pts(P, best, T0()), stroke: GOLD, "stroke-width": 3.4, fill: "none", "stroke-linecap": "round" }));
        const b = P(...along(best, plen(best) * 0.42), T0());
        stage.append(h("div", { class: "pr-tag", style: { left: Math.round(Math.min(W - 60, b[0] + 46)) + "px", top: Math.round(b[1]) + "px", color: GOLD } }, "Best curl"));
        stage.append(h("div", { class: "pills", style: { top: "8px" } },
          h("span", { class: "pill" }, h("b", { style: { color: GOLD } }, "10"), "goals"),
          h("span", { class: "pill" }, h("b", { style: { color: CY } }, "5"), "saved")));
        return svg;
      },
    },
  };
}
