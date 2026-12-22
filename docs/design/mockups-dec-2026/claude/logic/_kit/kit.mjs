// Shared drawing kit for the nine Logic mockups. Plain SVG strings, rendered in Chromium by render.mjs. Pictures only.
export const C = { bg: "#04060C", text: "#EEF2FF", text2: "#B5C6DD", text3: "#8F9BBF", gold: "#E2C07A", loss: "#FF5A6E", teal: "#2FD6BE" };
export const HEAD = 52;
export const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const n1 = (v) => Math.round(v * 100) / 100;
export const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

/** The control row and the board's space, from last week's frames (controls' top at H - 61, text pill centred at 74). */
export function layout(W, H, { pill = false, rows = 1 } = {}) {
  const ctrl = H - 60; // 784 / 607
  return { W, H, pillY: 75, top: pill ? 95 : 62, ctrl, bottom: ctrl - 12, cx: W / 2 };
}
export const T = (x, y, s, o = {}) => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${o.a ?? "middle"}" font-size="${o.size ?? 16}" font-weight="${o.w ?? 800}" fill="${o.fill ?? C.text}" style="font-stretch:${o.st ?? 100}%${o.ls ? `;letter-spacing:${o.ls}px` : ""}"${o.op != null ? ` opacity="${o.op}"` : ""}${o.x ?? ""}>${s}</text>`;
/** Text centred on y (cap height of Archivo is 0.686 em). */
export const TC = (x, y, s, o = {}) => T(x, y + (o.size ?? 16) * 0.345, s, o);
export const lin = (id, stops, d = "v") => `<linearGradient id="${id}" x1="0" y1="0" ${d === "v" ? 'x2="0" y2="1"' : d === "d" ? 'x2="1" y2="1"' : 'x2="1" y2="0"'}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</linearGradient>`;
export const rad = (id, stops, e = "") => `<radialGradient id="${id}" ${e}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ""}/>`).join("")}</radialGradient>`;
export const R = (x, y, w, h, r, fill, e = "") => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${fill}" ${e}/>`;
export const Ci = (x, y, r, fill, e = "") => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}" ${e}/>`;
export const P = (d, e) => `<path d="${d}" ${e}/>`;
export const G = (e, ...c) => `<g ${e}>${c.join("")}</g>`;
export const glow = (x, y, r, c, a = 1) => { const id = "gl" + c.slice(1); return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="url(#${id})" opacity="${a}" style="mix-blend-mode:screen"/>`; };
export const glowDefs = (...cs) => cs.map((c) => rad("gl" + c.slice(1), [[0, c, 1], [0.35, c, 0.5], [0.7, c, 0.13], [1, c, 0]])).join("");

const baseDefs = () => [
  lin("btn", [[0, "#2A3976"], [0.08, "#213064"], [1, "#192450"]]),
  lin("gold", [[0, "#FFE9B0"], [0.45, "#F2CE7E"], [1, "#D9AC58"]]),
  `<filter id="b1" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.2"/></filter>`,
  `<filter id="b3" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>`,
  `<filter id="b6" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6"/></filter>`,
  `<filter id="b14" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="14"/></filter>`,
  `<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="7" flood-color="#000" flood-opacity=".42"/></filter>`,
  `<filter id="shs" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000" flood-opacity=".5"/></filter>`,
].join("");

/** Today's category gradient, sampled from the live Logic screen on main. */
export const LOGIC_BG = [[0, "#1F6A7C"], [0.12, "#1E6076"], [0.45, "#1B4C6C"], [0.72, "#17405C"], [0.88, "#0F2C38"], [1, "#071417"]];

/** A small score pill: last week's Minefield / Mosaic pill (24 px tall, 13 px text, centred at y 75). parts: strings, {t,k}. */
export function pill(cx, cy, parts, o = {}) {
  const size = o.size ?? 13, gap = 5, h = o.h ?? 24;
  const wOf = (p) => (p.icon ? p.w ?? 12 : p.w ?? p.t.length * size * (p.b ? 0.61 : 0.545));
  const w = parts.reduce((s, p) => s + wOf(p), 0) + gap * (parts.length - 1) + 22;
  let x = (o.left != null ? o.left : cx - w / 2) + 11;
  let s = R(x - 11, cy - h / 2, w, h, h / 2, o.fill ?? "#0B1530", `fill-opacity="${o.fo ?? 0.92}"`);
  for (const p of parts) { const pw = wOf(p); s += p.icon ? G(`transform="translate(${n1(x + pw / 2)} ${cy})"`, p.icon) : TC(x + pw / 2, cy, p.t, { size, w: p.b ? 800 : 600, fill: p.c ?? (p.b ? "#FFFFFF" : C.text2), x: ` textLength="${n1(pw)}" lengthAdjust="spacingAndGlyphs"` }); x += pw + gap; }
  return { s, w };
}
const ICON = {
  undo: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  reset: "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8M21 3v5h-5",
  erase: "m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21M22 21H7M5 11l9 9",
};
/** 44 px icon button in today's navy key style. */
export function iconBtn(x, y, k, o = {}) {
  const s = o.s ?? 44, off = o.off;
  return G(`${off ? 'opacity=".42"' : ""}`, o.glass ? "" : R(x, y + 3, s, s, 12, "#070B1C"),
    R(x, y, s, s, 12, o.glass ? "#0A2A48" : "url(#btn)", o.glass ? 'fill-opacity=".62" stroke="#BFE6FF" stroke-opacity=".35"' : 'stroke="#4A5FA8" stroke-opacity=".45"'),
    `<g transform="translate(${x + s / 2 - 10} ${y + s / 2 - 10}) scale(${20 / 24})" fill="none" stroke="#EEF2FF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[k]}"/></g>`);
}
export const undoReset = (L, o = {}) => { const g = 16, x = L.cx - 44 - g / 2; return iconBtn(x, L.ctrl, "undo", o) + iconBtn(x + 44 + g, L.ctrl, "reset", o); };
export function goldBtn(x, y, w, label, o = {}) {
  return G(o.off ? 'opacity=".5"' : "", R(x, y + 3, w, 44, 12, "#7A5A22"), R(x, y, w, 44, 12, "url(#gold)"), R(x + 1, y + 1, w - 2, 42, 11, "none", 'stroke="#FFF6D8" stroke-opacity=".7"'), TC(x + w / 2 - (o.play ? 8 : 0), y + 22, label, { size: 17, w: 800, fill: "#1B1406" }), o.play ? P(`M${x + w / 2 + 17} ${y + 15}l12 7l-12 7z`, 'fill="#1B1406"') : "");
}
/** Jagged spark between two points. */
export function bolt(x1, y1, x2, y2, seed, amp = 7, n = 7) { const r = rnd(seed), dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1; let d = `M${n1(x1)} ${n1(y1)}`; for (let i = 1; i < n; i++) { const t = i / n, o = (r() - 0.5) * 2 * amp; d += `L${n1(x1 + dx * t - (dy / l) * o)} ${n1(y1 + dy * t + (dx / l) * o)}`; } return d + `L${n1(x2)} ${n1(y2)}`; }
export const sparks = (x, y, n, r0, r1, seed, c, w = 1.6, arc = [0, Math.PI * 2]) => { const r = rnd(seed); let s = ""; for (let i = 0; i < n; i++) { const a = arc[0] + (arc[1] - arc[0]) * ((i + r() * 0.8) / n), q = r0 + (r1 - r0) * r(), l = 4 + 9 * r(); s += `<line x1="${n1(x + Math.cos(a) * q)}" y1="${n1(y + Math.sin(a) * q)}" x2="${n1(x + Math.cos(a) * (q + l))}" y2="${n1(y + Math.sin(a) * (q + l))}" stroke="${c}" stroke-width="${n1(w * (0.6 + r() * 0.6))}" stroke-linecap="round" opacity="${n1(0.55 + r() * 0.45)}"/>`; } return s; };

/** The live header is a crop of the live game on main; only the ring's reading (time left) is redrawn over it, to timer.css. */
export function header(id, W, frac, heads) {
  const ink = frac > 0.6 ? "#2FBF71" : frac > 0.4 ? "#8BD86A" : frac > 0.25 ? "#F2D04B" : frac > 0.13 ? "#F28C38" : "#E5484D";
  const circ = 2 * Math.PI * 21.5; const digits = frac <= 0;
  return `<rect width="${W}" height="52" fill="#04060C"/><image href="${heads.left}" x="0" y="0" width="300" height="52"/><image href="${heads.right}" x="${W - 70}" y="0" width="70" height="52"/>` +
    `<circle cx="31" cy="26" r="21.5" fill="none" stroke="#04060C" stroke-width="7"/><circle cx="31" cy="26" r="21.5" fill="none" stroke="${ink}" stroke-opacity=".32" stroke-width="3"/>` +
    (frac > 0 ? `<circle cx="31" cy="26" r="21.5" fill="none" stroke="${ink}" stroke-width="3" stroke-dasharray="${n1(circ * frac)} ${n1(circ)}" transform="rotate(-90 31 26)"/>` : "") +
    (digits ? `<circle cx="31" cy="26" r="18" fill="#04060C"/>` + TC(31, 26, "0", { size: 24, w: 900, fill: "#E5484D" }) : "");
}
export function screen({ id, W, H, frac, heads, defs = "", bg, body }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Archivo"><defs>${baseDefs()}${defs}${lin("pagebg", LOGIC_BG)}</defs>${bg ?? R(0, 52, W, H - 52, 0, "url(#pagebg)")}${body}${header(id, W, frac, heads)}</svg>`;
}
