/*
 * The stage: a screen is a list of sprites (cards, tiles, plates …) each with a place and a look; a clip is a row of such
 * lists with times. at(T) draws the clip at T seconds from nothing but T, so a frame is the same however it is reached.
 */
const Q = new URLSearchParams(location.search);
const GAME = Q.get("game"), STATE = Q.get("state") ?? "mid", CLIP = Q.get("clip"), W = +(Q.get("w") ?? 390), H = +(Q.get("h") ?? 844);
const TALL = H > 720;
const S = window.STATES[GAME];
const $ = (id) => document.getElementById(id);
const n1 = (n) => Math.round(n * 100) / 100;
const lerp = (a, b, p) => a + (b - a) * p, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const EASE = { io: (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2), out: (p) => 1 - (1 - p) ** 3, in: (p) => p * p, lin: (p) => p, back: (p) => 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2 };

/* ---- The live header ---- */
const MOTIF = {
  tripeaks: ["Summit", '<path d="M1.500 21L8 6L12 13.500L16 6L22.500 21Z"/><path d="M6.500 2H9.500A1 1 0 0 1 10.500 3V7.500A1 1 0 0 1 9.500 8.500H6.500A1 1 0 0 1 5.500 7.500V3A1 1 0 0 1 6.500 2Z"/>'],
  freecell: ["Free Cell", '<path d="M5.900 2H18.100A1.400 1.400 0 0 1 19.500 3.400V5.200A1.400 1.400 0 0 1 18.100 6.600H5.900A1.400 1.400 0 0 1 4.500 5.200V3.400A1.400 1.400 0 0 1 5.900 2Z"/><path d="M5.900 7.400H18.100A1.400 1.400 0 0 1 19.500 8.800V10.600A1.400 1.400 0 0 1 18.100 12H5.900A1.400 1.400 0 0 1 4.500 10.600V8.800A1.400 1.400 0 0 1 5.900 7.400Z"/><path fill-rule="evenodd" d="M6.100 12.800H17.900A1.600 1.600 0 0 1 19.500 14.400V20.400A1.600 1.600 0 0 1 17.900 22H6.100A1.600 1.600 0 0 1 4.500 20.400V14.400A1.600 1.600 0 0 1 6.100 12.800ZM12 14.600L14.600 17.400L12 20.200L9.400 17.400Z"/>'],
  fivehands: ["Five Hands", '<path d="M1.650 11.080L6.850 8.080L12.350 17.600L7.150 20.600Z"/><path d="M5.090 8.800L10.890 7.250L13.730 17.880L7.940 19.430Z"/><path fill-rule="evenodd" d="M9 7.500L15 7.500L15 18.500L9 18.500ZM12 9L13.800 13L12 17L10.200 13Z"/><path d="M13.110 7.250L18.910 8.800L16.060 19.430L10.270 17.880Z"/><path d="M17.150 8.080L22.350 11.080L16.850 20.600L11.650 17.600Z"/>'],
  rummy: ["Rummy Rush", window.HEADER_MOTIFS?.rummy ?? ""],
  mahjong: ["Mahjong Solitaire", window.HEADER_MOTIFS?.mahjong ?? ""],
};
$("screen").style.cssText = `width:${W}px;height:${H}px`;
$("screen").innerHTML = `${DEFS}<div id="felt"></div><div id="under"></div><div id="glowedge"></div><div id="cards"><div id="dark"></div></div><div id="warm"></div><div id="over"></div><div id="lamp"></div><div id="edge"></div>
  <div class="hd"><svg class="ring" viewBox="0 0 46 46" fill="none" stroke-width="3"><circle cx="23" cy="23" r="21" opacity=".32"/><circle id="arc" cx="23" cy="23" r="21" pathLength="100" stroke-dasharray="100" transform="rotate(-90 23 23)" stroke-linecap="round"/></svg>
  <span class="digits" id="digits">0</span><svg class="motif" id="motif" viewBox="0 0 24 24">${MOTIF[GAME][1]}</svg><span class="name">${MOTIF[GAME][0]}</span><span class="score" id="score"></span><i class="rule"></i><svg class="menu" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="12" cy="19" r="1.800"/></svg></div>`;

/* ---- Sprites ---- x, y, w, h; r turn; f flip (0 up, 1 down); sh shade; gl gold ring; rd red ring; lf lift; op opacity; sc scale; z order */
const BASE = { x: 0, y: 0, w: 0, h: 0, r: 0, f: 0, sh: 0, gl: 0, rd: 0, lf: 0, op: 1, sc: 1, z: 0 };
const NUM = Object.keys(BASE).filter((k) => k !== "z");
const cardSprite = (c, o) => ({ ...BASE, id: `c${c}`, kind: "card", c, h: (o.w * 7) / 5, ...o });
const box = (id, cls, html, o) => ({ ...BASE, id, kind: "box", cls, html, ...o });
const live = new Map();
function make(s) {
  const el = document.createElement("div");
  el.className = "sp";
  if (s.kind === "card") {
    el.innerHTML = `<div class="csh"></div><div class="card up"></div><div class="card down">${BACK}</div><div class="shade"></div><div class="ring gold"></div><div class="ring red"></div>`;
  } else if (s.kind === "tile") el.innerHTML = tileMarkup(s);
  else el.innerHTML = `<div class="${s.cls}">${s.html ?? ""}</div>`;
  const rec = { el, s: {}, k: [...el.children] };
  live.set(s.id, rec);
  $(s.under ? "under" : s.over ? "over" : "cards").append(el);
  return rec;
}
const setIf = (rec, key, v, fn) => { if (rec.s[key] !== v) { rec.s[key] = v; fn(v); } };
function paint(list, fx) {
  const seen = new Set();
  for (const s of list) {
    if (s.op <= 0.004) continue;
    seen.add(s.id);
    const rec = live.get(s.id) ?? make(s), { el, k } = rec;
    setIf(rec, "z", Math.round(s.z), (v) => (el.style.zIndex = v));
    setIf(rec, "wh", `${n1(s.w)}|${n1(s.h)}`, () => { el.style.width = `${n1(s.w)}px`; el.style.height = `${n1(s.h)}px`; el.style.setProperty("--w", `${n1(s.w)}px`); });
    setIf(rec, "op", n1(s.op), (v) => (el.style.opacity = v));
    const flip = s.f > 0.001 && s.f < 0.999 ? ` perspective(900px) rotateY(${n1((s.f < 0.5 ? s.f : s.f - 1) * 180)}deg)` : "";
    const sc = s.sc * (1 + s.lf * 0.05);
    setIf(rec, "tf", `translate(${n1(s.x)}px,${n1(s.y - s.lf * 5)}px)${s.r ? ` rotate(${n1(s.r)}deg)` : ""}${sc !== 1 ? ` scale(${n1(sc * 100) / 100})` : ""}${s.kind === "tile" ? "" : flip}`, (v) => (el.style.transform = v));
    if (s.kind === "card") {
      setIf(rec, "face", `${s.c}|${s.lay ?? (s.w < 80 ? "big" : "mid")}`, () => (k[1].innerHTML = faceSvg(s.c, s.lay ?? (s.w < 80 ? "big" : "mid"))));
      const down = s.f >= 0.5;
      setIf(rec, "down", down, () => { k[1].style.display = down ? "none" : ""; k[2].style.display = down ? "" : "none"; });
      // Two shadows: a tight one where the card meets the felt, a soft one that spreads as it lifts. `left`: the neighbour's edge, for tucked columns.
      const L = s.lf, u = Math.max(0.62, s.w / 100);
      setIf(rec, "csh", `${n1(L)}|${s.left ?? 0}|${n1(u)}|${s.thick ?? 0}|${s.ns ?? 0}`, () => (k[0].style.boxShadow = s.ns ? "none" : `${Array.from({ length: s.thick ?? 0 }, (_, i) => `0 ${(i + 1) * 1.500}px 0 ${i % 2 ? "#D8CDB2" : "#A99F84"}`).concat(`0 ${n1(1 + (s.thick ?? 0) * 1.5 + L * 5)}px ${n1(2 * u + L * 8)}px rgba(0,8,5,${n1(0.62 - L * 0.2)})`, `0 ${n1((5 + L * 15) * u + (s.thick ?? 0) * 1.5)}px ${n1((9 + L * 20) * u)}px rgba(0,8,5,${n1(0.46 - L * 0.04)})`, s.left ? `-${s.left}px 1px ${s.left * 1.500}px rgba(0,8,5,.62)` : `0 0 ${n1(9 * u)}px rgba(0,8,5,.26)`).join(",")}`));
      setIf(rec, "sh", n1(s.sh), (v) => { k[3].style.display = v ? "" : "none"; k[3].style.opacity = v; });
      setIf(rec, "gl", n1(s.gl), (v) => { k[4].style.display = v ? "" : "none"; k[4].style.opacity = v; });
      setIf(rec, "rd", n1(s.rd), (v) => { k[5].style.display = v ? "" : "none"; k[5].style.opacity = v; });
      setIf(rec, "tap", s.tap ?? "", (v) => (v ? (el.dataset.tap = v) : delete el.dataset.tap));
    } else if (s.kind === "tile") paintTile(rec, s);
    else {
      setIf(rec, "html", `${s.cls}|${s.html ?? ""}`, () => { k[0].className = s.cls; k[0].innerHTML = s.html ?? ""; });
      setIf(rec, "tap", s.tap ?? "", (v) => (v ? (el.dataset.tap = v) : delete el.dataset.tap));
    }
  }
  for (const [id, rec] of live) if (!seen.has(id)) { rec.el.remove(); live.delete(id); }
  // The light: win warms and lifts it, loss lowers it.
  const f = { score: 0, time: 1, win: 0, loss: 0, warm: 0, wx: 50, wy: 45, wr: 60, dark: 0, flash: 0, ...fx };
  const e = $("edge"), w = f.win || f.loss;
  e.className = f.win ? "win" : f.loss ? "loss" : ""; e.style.opacity = w; $("glowedge").className = e.className; $("glowedge").style.opacity = w;
  $("dark").style.opacity = f.dark;
  $("lamp").style.opacity = 1 - 0.85 * f.warm;
  $("warm").style.background = f.warm || f.flash ? `radial-gradient(${n1(f.wr)}% ${n1((f.wr * W) / H * 1.250)}% at ${n1(f.wx)}% ${n1(f.wy)}%, rgba(255,214,130,${n1(0.32 * f.warm)}) 0%, rgba(240,180,86,${n1(0.13 * f.warm)}) 50%, rgba(240,180,86,0) 100%)` : "none";
  $("warm").style.zIndex = f.warmOver ? 2 : "";
  const zero = f.time <= 0.0005, c = zero ? "#E5484D" : ["#F28C38", "#F2D04B", "#8BD86A", "#2FBF71"][Math.min(3, Math.floor(f.time * 4))];
  document.querySelector(".hd .ring").setAttribute("stroke", c);
  $("arc").style.display = zero ? "none" : ""; $("arc").setAttribute("stroke-dashoffset", n1(100 - f.time * 100));
  $("digits").style.display = zero ? "" : "none"; $("motif").style.display = zero ? "none" : "";
  $("score").textContent = Math.round(f.score);
}

/* ---- Clips ---- keys: { t, d, list, fx, delay(s), arc, ease, fn(u) } in order of time. */
let KEYS = [];
/** The list a key leaves behind, for the next one to start from. */
const settle = (k, prev) => (k.fn ? k.fn(k.d, prev).list : k.list);
function frame(T) {
  let prev = KEYS[0].list, pfx = KEYS[0].fx;
  for (let i = 1; i < KEYS.length; i++) {
    const k = KEYS[i], last = i === KEYS.length - 1;
    if (T < k.t) break;
    if (last || T < KEYS[i + 1].t) return { list: k.fn ? k.fn(T - k.t, prev).list : tween(prev, k.list, T - k.t, k), fx: blendFx(pfx, k, T - k.t, prev) };
    pfx = blendFx(pfx, k, 1e9, prev); prev = settle(k, prev);
  }
  return { list: prev, fx: blendTime(pfx, T) };
}
const blendTime = (fx, T) => ({ ...fx, time: CLOCK(T) });
let CLOCK = () => 0.5;
function blendFx(a, k, u, prev) {
  const T = k.t + Math.min(u, 1e6);
  if (k.fn) { const extra = k.fn(Math.min(u, k.d), prev).fx; return blendTime({ ...a, ...extra }, T); }
  const b = { ...a, ...k.fx }, p = clamp(u / (k.fxd ?? k.d)), out = { ...b };
  for (const q in b) if (typeof b[q] === "number") out[q] = lerp(a[q] ?? (q === "wx" ? 50 : q === "wy" ? 45 : q === "wr" ? 60 : 0), b[q], p);
  return blendTime(out, T);
}
function tween(from, to, u, k) {
  const A = new Map(from.map((s) => [s.id, s])), out = [];
  const step = (s) => { const dl = k.delay ? k.delay(s) : 0; return clamp((u - dl) / (k.each ?? k.d)); };
  for (const b of to) {
    const p = step(b), a = A.get(b.id) ?? { ...b, op: 0, ...b.from };
    A.delete(b.id);
    if (p >= 1) { out.push(b); continue; }
    if (p <= 0) { out.push(a); continue; }
    out.push(mix(a, b, p, k));
  }
  for (const a of A.values()) { const p = step(a), b = { ...a, op: 0, ...a.to }; if (p < 1) out.push(p <= 0 ? a : mix(a, b, p, k)); }
  return out;
}
function mix(a, b, p, k = {}) {
  const e = (EASE[k.ease] ?? EASE.io)(p), s = { ...b };
  for (const q of NUM) s[q] = lerp(a[q], b[q], e);
  const far = Math.hypot(b.x - a.x, b.y - a.y) + Math.abs(b.w - a.w);
  if (far > 14 && !k.flat) { const up = Math.sin(Math.PI * Math.min(1, p * 1.04)) * (k.lift ?? 1); s.lf = Math.max(s.lf, up); s.z = (p < 0.93 ? 6000 : 0) + Math.max(a.z, b.z); }
  if (b.late && !a.op) s.op = seg(p, 0.75, 1);
  if (b.inkIn && a.w < b.w - 1) s.html = b.html.replaceAll("opacity:1", `opacity:${n1(seg(e, 0.86, 1))}`);
  if (Math.abs(a.f - b.f) > 0.5) s.lf = Math.max(s.lf, Math.sin(Math.PI * p) * 0.7);
  if (b.f === 1 && p > 0.5) s.sh = 0;
  return s;
}
window.at = (T) => { const f = frame(T); paint(f.list, f.fx); };
function boot() {
  const g = window.GAME_DEF;
  if (CLIP) {
    const c = g.clip(CLIP);
    KEYS = c.keys; CLOCK = c.clock; window.LENGTH = c.length; window.STILL = c.still;
    at(+(Q.get("t") ?? 0));
    if (Q.has("play")) { const t0 = performance.now(); const go = () => { at(((performance.now() - t0) / 1000) % c.length); requestAnimationFrame(go); }; go(); }
  } else if (STATE === "win" || STATE === "loss") {
    const c = g.clip(STATE); KEYS = c.keys; CLOCK = c.clock; at(c.still);
  } else { const f = g.still(STATE); paint(f.list, f.fx); }
  window.READY = true;
}
/** A clock that runs from `a` to `b` of the round between two times and then stops. */
const clock = (a, b, t0, t1) => (T) => lerp(a, b, seg(T, t0, t1));
