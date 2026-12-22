/*
 * The stage. A picture is a list of sprites (cards, tiles, plates, light), each with a place and a look; a game file
 * gives one list per state. Light comes from one lamp over the middle of the table, so every shadow leans away from it.
 */
const Q = new URLSearchParams(location.search);
const GAME = Q.get("game"), STATE = Q.get("state") ?? "mid", W = +(Q.get("w") ?? 390), H = +(Q.get("h") ?? 844);
const TALL = H > 720, S = window.STATES[GAME];
const $ = (id) => document.getElementById(id);
const n1 = (n) => Math.round(n * 100) / 100;
const lerp = (a, b, p) => a + (b - a) * p, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const io = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const MOTIF = {
  tripeaks: ["Summit", '<path d="M1.500 21L8 6L12 13.500L16 6L22.500 21Z"/><path d="M6.500 2H9.500A1 1 0 0 1 10.500 3V7.500A1 1 0 0 1 9.500 8.500H6.500A1 1 0 0 1 5.500 7.500V3A1 1 0 0 1 6.500 2Z"/>'],
  freecell: ["Free Cell", '<path d="M5.900 2H18.100A1.400 1.400 0 0 1 19.500 3.400V5.200A1.400 1.400 0 0 1 18.100 6.600H5.900A1.400 1.400 0 0 1 4.500 5.200V3.400A1.400 1.400 0 0 1 5.900 2Z"/><path d="M5.900 7.400H18.100A1.400 1.400 0 0 1 19.500 8.800V10.600A1.400 1.400 0 0 1 18.100 12H5.900A1.400 1.400 0 0 1 4.500 10.600V8.800A1.400 1.400 0 0 1 5.900 7.400Z"/><path fill-rule="evenodd" d="M6.100 12.800H17.900A1.600 1.600 0 0 1 19.500 14.400V20.400A1.600 1.600 0 0 1 17.900 22H6.100A1.600 1.600 0 0 1 4.500 20.400V14.400A1.600 1.600 0 0 1 6.100 12.800ZM12 14.600L14.600 17.400L12 20.200L9.400 17.400Z"/>'],
  fivehands: ["Five Hands", '<path d="M1.650 11.080L6.850 8.080L12.350 17.600L7.150 20.600Z"/><path d="M5.090 8.800L10.890 7.250L13.730 17.880L7.940 19.430Z"/><path fill-rule="evenodd" d="M9 7.500L15 7.500L15 18.500L9 18.500ZM12 9L13.800 13L12 17L10.200 13Z"/><path d="M13.110 7.250L18.910 8.800L16.060 19.430L10.270 17.880Z"/><path d="M17.150 8.080L22.350 11.080L16.850 20.600L11.650 17.600Z"/>'],
  rummy: ["Rummy Rush", window.HEADER_MOTIFS?.rummy ?? ""],
  mahjong: ["Mahjong Solitaire", window.HEADER_MOTIFS?.mahjong ?? ""],
};
/** The deck's back in gold foil (Summit's cleared peaks). */
const GOLD_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="gf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6D4"/><stop offset=".28" stop-color="#F3D081"/><stop offset=".52" stop-color="#C8963A"/><stop offset=".74" stop-color="#EFCB79"/><stop offset="1" stop-color="#B9842D"/></linearGradient>
  <linearGradient id="gd" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#D9AC50"/><stop offset="1" stop-color="#A87525"/></linearGradient>
  <pattern id="gl" x="125" y="175" width="22" height="32" patternUnits="userSpaceOnUse"><path d="M0 0L11 16L0 32M22 0L11 16L22 32" fill="none" stroke="#7A5215" stroke-width="2" opacity=".38"/></pattern></defs></svg>`;
const GOLD_BACK = BACK.replace('<use href="#card-back"/>', DEFS.match(/<symbol id="card-back"[^>]*>([\s\S]*?)<\/symbol>/)[1])
  .replaceAll("url(#bk-l)", "url(#gl)").replaceAll("url(#bk)", "url(#gf)").replaceAll("#12304B", "url(#gd)").replaceAll("#102B45", "url(#gd)").replaceAll("#A9CFDB", "#7A5215").replaceAll("#BFE3E2", "#7A5215").replaceAll("#FFF7E2", "#FFFBEA");

$("screen").style.cssText = `width:${W}px;height:${H}px`;
$("screen").innerHTML = `${DEFS}${GOLD_DEFS}<div id="felt" style="background-image:url(felt-${W}.jpg)"></div><div id="cards"></div>
  <div class="hd"><svg class="ring" viewBox="0 0 46 46" fill="none" stroke-width="3"><circle cx="23" cy="23" r="21" opacity=".32"/><circle id="arc" cx="23" cy="23" r="21" pathLength="100" stroke-dasharray="100" transform="rotate(-90 23 23)" stroke-linecap="round"/></svg>
  <span class="digits" id="digits">0</span><svg class="motif" id="motif" viewBox="0 0 24 24">${MOTIF[GAME][1]}</svg><span class="name">${MOTIF[GAME][0]}</span><span class="score" id="score"></span><i class="rule"></i><svg class="menu" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="12" cy="19" r="1.800"/></svg></div>`;

/*
 * Sprites. x y w h; z order; r turn in degrees; op opacity; sc scale; tap its kind of target.
 * Cards also: f flip (0 face, 1 back, between: turning), sh shade, gl gold rim, lf lift off the table (0–1),
 * deep a darker shadow over it, lay face layout, thick cards under it, hot where the bar of light stands on it (0–1), gold the foil back.
 */
const card = (c, x, y, w, z, o = {}) => ({ kind: "card", c, x, y, w, h: w * 1.4, z, ...o });
const back = (x, y, w, z, o = {}) => card(0, x, y, w, z, { f: 1, ...o });
const box = (cls, html, x, y, w, h, z, o = {}) => ({ kind: "box", cls, html, x, y, w, h, z, ...o });
/** A round pool of gold light on the felt. */
const glow = (cx, cy, r, a, z, o = {}) => box("glow", "", cx - r, cy - r, 2 * r, 2 * r, z, { css: `background:radial-gradient(closest-side, rgba(255,232,170,${a}), rgba(250,204,110,${n1(a * 0.42)}) 38%, rgba(246,190,84,${n1(a * 0.12)}) 68%, rgba(246,190,84,0))`, ...o });
const LAMP = [W / 2, 52 + (H - 52) * 0.44];
/** Two shadows: tight where the card meets the felt, soft and longer the higher it is held; both lean away from the lamp. */
function shadow(s) {
  const L = s.lf ?? 0, u = Math.max(0.7, s.w / 100), t = s.thick ?? 0, dx = clamp((s.x + s.w / 2 - LAMP[0]) / (W / 2), -1, 1), dy = clamp((s.y + s.h / 2 - LAMP[1]) / (H / 2), -1, 1);
  const px = (n) => `${n1(n)}px`, e = t * 1.4;
  const at = (k, b, a, sp = 0) => `${px(dx * k * 0.8)} ${px(e + k * (0.75 + 0.45 * dy))} ${px(b)} ${px(sp)} rgba(0,8,6,${n1(a)})`;
  return [...Array.from({ length: t }, (_, i) => `0 ${px((i + 1) * 1.4)} 0 ${i % 2 ? "#DCD2B8" : "#A59B80"}`), at(1.4 + L * 5, 2.2 * u + L * 6, 0.66 - L * 0.24), at(5 * u + L * 20, 9 * u + L * 20, 0.46 - L * 0.06), at(9 * u + L * 30, 22 * u + L * 30, 0.26), `0 0 ${px(5 * u)} rgba(0,8,6,.26)`, ...(s.left ? [`-${s.left}px 1px ${s.left * 1.6}px rgba(0,8,6,.44)`, `0 -2px 5px rgba(0,8,6,.30)`] : [])].join(",");
}
function draw(s) {
  if ((s.op ?? 1) <= 0.004) return;
  const el = document.createElement("div"), q = s.f ?? 0, f = q > 0.34 && q < 0.66 ? (q < 0.5 ? 0.34 : 0.66) : q; // never caught edge-on
  s = { ...s, f };
  el.className = "sp"; el.dataset.kind = s.kind; if (s.tap) el.dataset.tap = s.tap;
  const flip = f > 0.001 && f < 0.999 ? ` perspective(${s.w * 9}px) rotateY(${n1((f < 0.5 ? f : f - 1) * 180)}deg)` : "";
  el.style.cssText = `width:${n1(s.w)}px;height:${n1(s.h)}px;--w:${n1(s.w)}px;z-index:${Math.round(s.z)};opacity:${s.op ?? 1};transform:translate(${n1(s.x)}px,${n1(s.y)}px)${s.r ? ` rotate(${n1(s.r)}deg)` : ""}${s.sc ? ` scale(${n1(s.sc)})` : ""}${flip}`;
  if (s.kind === "card") {
    const down = f >= 0.5, lay = s.lay ?? (s.w < 80 ? "big" : "mid"), foil = s.gold ? ' style="background:linear-gradient(150deg,#FFF9E2,#E9C67A 50%,#B98A36);box-shadow:inset 0 0 0 .75px #7A5215,inset 0 1px 0 #fff"' : "";
    el.innerHTML = `${s.gl ? `<div class="rim" style="opacity:${s.gl}"></div>` : ""}<div class="csh" style="box-shadow:${s.flat ? "0 1px 2px rgba(0,8,6,.5)" : shadow(s)}"></div><div class="card${down ? " down" : ""}"${foil}>${s.gold ? GOLD_BACK : down ? BACK : faceSvg(s.c, lay)}</div>${s.sh ? `<div class="shade" style="opacity:${s.sh}"></div>` : ""}${s.deep ? `<div class="deep" style="opacity:${s.deep}"></div>` : ""}${s.hot !== undefined ? `<div class="hot"><i style="left:${n1(lerp(-110, 110, s.hot))}%"></i></div>` : ""}`;
  } else if (s.kind === "tile") tileInto(el, s);
  else el.innerHTML = `<div class="${s.cls}"${s.css ? ` style="${s.css}"` : ""}>${s.html ?? ""}</div>`;
  $("cards").append(el);
}
const button = (id, label, x, w, y) => box("btn", label, x, y, w, 44, 9, { tap: label.replace("<br>", " ") });
/** Part-way between two places, held up at the middle of the flight. */
const fly = (a, b, p, o = {}) => { const e = io(p), s = { ...b }; for (const k of ["x", "y", "w", "h"]) s[k] = lerp(a[k], b[k], e); s.r = lerp(a.r ?? 0, b.r ?? 0, e); s.lf = Math.sin(Math.PI * p); s.z = 6000 + b.z; return { ...s, ...o }; };
function boot() {
  const { list, score, time } = window.scene(STATE);
  list.forEach(draw);
  const zero = time <= 0, c = zero ? "#E5484D" : ["#F28C38", "#F2D04B", "#8BD86A", "#2FBF71"][Math.min(3, Math.floor(time * 4))];
  document.querySelector(".hd .ring").setAttribute("stroke", c);
  $("arc").style.display = zero ? "none" : ""; $("arc").setAttribute("stroke-dashoffset", n1(100 - time * 100));
  $("digits").style.display = zero ? "" : "none"; $("motif").style.display = zero ? "none" : "";
  $("score").textContent = Math.round(score);
  window.READY = true;
}
