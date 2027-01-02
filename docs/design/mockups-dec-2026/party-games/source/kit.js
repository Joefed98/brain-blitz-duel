// Party games mockups: the pieces every frame shares. Pictures only; no app code is imported.
export const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export function rgba(hex, a = 1) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
export function mix(a, b, t) {
  const p = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
const who = (id, name, token) => [id, { id, name, token }];
/** The cast. Colours are the app's own player colours, chosen clear of gold, danger red and live cyan. */
export const CAST = Object.fromEntries([
  who("sam", "Sam", 6), who("priya", "Priya", 14), who("ali", "Ali", 4), who("kit", "Kit", 8), who("jo", "Jo", 1), who("maya", "Maya", 26),
  who("theo", "Theo", 3), who("zara", "Zara", 20), who("finn", "Finn", 24), who("noor", "Noor", 5), who("leo", "Leo", 27), who("ivy", "Ivy", 13),
]);
export const SIX = ["sam", "priya", "ali", "kit", "jo", "maya"];
export const col = (id) => css(`--jz-player-${CAST[id].token}`);
export const nm = (id) => CAST[id].name;
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
export const ink = (id) => (lum(col(id)) > 0.42 ? css("--jz-bg") : css("--jz-white"));

/** A player's disc. `you` gives the gold ring (gold means you). */
export function disc(id, size, { you = false, out = false, style = "", text } = {}) {
  const ring = you ? `box-shadow:0 0 0 ${Math.max(2, size * 0.05)}px ${css("--jz-bg")},0 0 0 ${Math.max(4, size * 0.11)}px ${css("--jz-gold")};` : "";
  return `<span class="disc" style="width:${size}px;height:${size}px;font-size:${Math.max(13, Math.round(size * 0.52))}px;background:${out ? css("--jz-surface-2") : col(id)};color:${out ? css("--jz-text-3") : ink(id)};${ring}${style}">${text ?? nm(id)[0]}</span>`;
}
export const at = (x, y, html, style = "") => `<div class="abs" style="left:${x}px;top:${y}px;${style}">${html}</div>`;
export const mid = (x, y, html, style = "") => at(x, y, html, `transform:translate(-50%,-50%);${style}`);

export const BOLT = (size, c = "currentColor") => `<svg width="${size}" height="${size}" viewBox="-4 0 34 34" fill="${c}"><path d="M19.8 .5 7.2 18.1h6.1L8.4 33.5 20.8 15.1h-5.6z"/></svg>`;
export const ICON = {
  tick: (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c ?? css("--jz-win")}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.8 10 18 19.5 6.8"/></svg>`,
  cross: (s, c) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c ?? css("--jz-loss")}" stroke-width="3.4" stroke-linecap="round"><path d="M6 6 18 18M18 6 6 18"/></svg>`,
  lock: (s, c = "currentColor") => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>`,
  tv: (s, c = "currentColor") => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 21h6"/></svg>`,
};
/** One 24 px motif a game, drawn for these mockups. */
export const MOTIF = {
  storm: "M3.8 8.5a4.2 4.2 0 0 1 8.1-1.7 5.2 5.2 0 0 1 9 2.6A3 3 0 0 1 19.5 13H6a4 4 0 0 1-2.2-4.5ZM12.6 13.6 9 18.4h2.8l-2.2 4.1 5.8-5.9h-2.8l2-3Z",
  tall: "M3 22V11h5v11ZM9.5 22V3h5v19ZM16 22v-8l5 2v6ZM16.6 11.4l4.6 1.9.8-2-4.6-1.9Z",
  talk: "M3 9.5v5h3.6L13 20V4L6.6 9.5ZM15.5 8.2v7.6a4 4 0 0 0 0-7.6ZM16.5 3.6v2.6a6.2 6.2 0 0 1 0 11.6v2.6a8.7 8.7 0 0 0 0-16.8Z",
  boat: "M2 12c3 5 17 5 20 0-3-2.6-17-2.6-20 0ZM6 9 4 3h2.4l2 5.6ZM12 8.4V2.5h2.3v6ZM8 21.5l-1.4-5 2.3.4 1.4 4.6ZM16 21.5l-1-4.5 2.4-.4 1 4.9Z",
  loud: "M4 3h16v18H4ZM12 9.5a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8ZM12 5a1.6 1.6 0 1 0 0 3.2A1.6 1.6 0 0 0 12 5Z",
  ring: "M12 5C6.5 5 2 8 2 11.6s4.500 6.600 10 6.600 10-3 10-6.600S17.500 5 12 5Zm0 2.600c4 0 7.200 1.800 7.200 4s-3.200 4-7.200 4-7.200-1.800-7.200-4 3.200-4 7.200-4ZM18 17.500l3.500 4.500h-3L16 18.500Z",
  bid: "M4 20h16v2H4ZM6 17h12v-2H6ZM12 2l5 6h-3.200v5h-3.600V8H7Z",
};
export const motif = (id, size, c) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${c}" fill-rule="evenodd"><path d="${MOTIF[id]}"/></svg>`;

/** The timer's five colours by the share of the round left (DESIGN.md "The game timer"). */
export const timerColour = (left, secs) => css(secs <= 10 ? "--jz-timer-5" : left > 0.75 ? "--jz-timer-1" : left > 0.5 ? "--jz-timer-2" : left > 0.25 ? "--jz-timer-3" : "--jz-timer-4");
export function ring(size, left, colour, inner, w = size * 0.09) {
  const r = (size - w) / 2, c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><g transform="rotate(-90 ${size / 2} ${size / 2})" fill="none" stroke-width="${w}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${css("--jz-surface-2")}"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${colour}" stroke-linecap="round" stroke-dasharray="${c * left} ${c}"/></g></svg><span>${inner}</span></div>`;
}
/** The TV's head strip. `clock`: [seconds left, seconds in all]. */
export function tvHead({ game, sub, clock, colour }) {
  return `<div class="tv-head"><span class="tv-word"><span class="up">Joulz</span>${BOLT(34, css("--jz-gold"))}</span><span class="tv-rule"></span>${game.motif ? motif(game.motif, 52, colour ?? game.colour) : ""}<span class="tv-name">${game.name}</span><span class="tv-sub">${sub ?? ""}</span><span class="tv-right">${
    clock ? ring(88, clock[0] / clock[1], timerColour(clock[0] / clock[1], clock[0]), `<b class="num" style="font-size:36px">${clock[0]}</b>`) : ""
  }<span class="tv-code"><small>Join at joulz.uk</small><b class="up">zk4p</b></span></span></div>`;
}
/** Captain Joulz's caption: one line at the foot of the TV. */
export const caption = (text, style = "") => `<div class="tv-cap" style="${style}"><i><img src="../assets/captain-joulz-ready.svg" alt=""></i><span>${text}</span></div>`;
/** The phone's live header (Hybrid A): the ring round the motif, the name, one quiet line, the gold score, the menu. */
export function phHead({ game, left = 0.6, line, score }) {
  return `<div class="ph-head">${ring(46, left, timerColour(left, 60 * left), motif(game.motif, 26, game.colour), 4)}<span><span class="ph-name" style="display:block">${game.name}</span>${line ? `<span class="ph-line" style="display:block">${line}</span>` : ""}</span>${
    score === undefined ? '<span style="margin-left:auto"></span>' : `<span class="ph-score num">${score}</span>`
  }<span class="ph-menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="${css("--jz-text-3")}"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></span></div>`;
}

/* ---- canvas ---- */
export function canvas(root, w, h, x = 0, y = 0) {
  const c = document.createElement("canvas"), d = window.devicePixelRatio || 1;
  c.width = w * d; c.height = h * d; c.style.cssText = `width:${w}px;height:${h}px;left:${x}px;top:${y}px`;
  root.append(c);
  const g = c.getContext("2d");
  g.scale(d, d); g.lineCap = "round"; g.lineJoin = "round";
  return g;
}
export const add = (root, html) => root.insertAdjacentHTML("beforeend", html);
/** A small seeded stream, so a frame draws the same every time. */
export function rand(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
export function glow(g, colour, blur, fn) { g.save(); g.shadowColor = colour; g.shadowBlur = blur * (window.devicePixelRatio || 1); fn(); g.restore(); }
export function radial(g, x, y, r, stops, rect) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, c]) => f.addColorStop(o, c));
  g.fillStyle = f; g.fillRect(...(rect ?? [x - r, y - r, 2 * r, 2 * r]));
}
export function linear(g, x1, y1, x2, y2, stops) { const f = g.createLinearGradient(x1, y1, x2, y2); stops.forEach(([o, c]) => f.addColorStop(o, c)); return f; }
export function path(g, pts, close = false) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); }
export function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); }
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
/** A jagged bolt between two points. */
export function jag(x1, y1, x2, y2, seed, amp = 18, step = 34) {
  const r = rand(seed), len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(len / step)), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, o = i && i < n ? (r() - 0.5) * 2 * amp : 0; return [x1 + (x2 - x1) * t + nx * o, y1 + (y2 - y1) * t + ny * o]; });
}
export const phoneH = (root) => root.clientHeight;

/** The round's scores along the TV's foot; first place in gold. */
export const tvScores = (list, style = "") => `<div class="abs" style="left:200px;right:200px;bottom:56px;display:flex;gap:18px;justify-content:center;${style}">${list.map(([p, n], i) => `<span class="panel" style="flex:1;padding:18px 0;text-align:center">${disc(p, 60)}<div style="font-size:32px;margin-top:10px">${nm(p)}</div><div class="num ${i ? "" : "gold"}" style="font-size:52px;line-height:1.1">${n}</div></span>`).join("")}</div>`;
/** A calm phone screen: your disc, a headline and a line or two. */
export const phCard = ({ id = "sam", title, sub, extra = "" }) => `<div class="abs" style="left:24px;right:24px;top:52%;transform:translateY(-50%);text-align:center">${disc(id, 104, { you: true })}<div class="wide" style="font-size:32px;line-height:38px;margin-top:28px">${title}</div><div class="t2" style="font-size:17px;line-height:24px;margin-top:8px">${sub}</div>${extra}</div>`;
/** Big words over the TV's world. */
export const shout = (text, top, size = 100, sub) => `<div class="abs" style="left:60px;right:60px;top:${top}px;text-align:center"><div class="wide" style="font-size:${size}px;line-height:1;text-shadow:0 4px 34px #000,0 0 8px #000">${text}</div>${sub ? `<div class="t2" style="font-size:44px;margin-top:18px;text-shadow:0 2px 16px #000">${sub}</div>` : ""}</div>`;
export const eyes = (b = 22) => `<div class="abs" style="bottom:${b}px;left:0;right:0;text-align:center"><span class="chip">${ICON.tv(16)} Eyes on the TV</span></div>`;
