/**
 * The render kit for the Number mockups (Dec 2026): every frame is one vector drawing under the app's own header, laid out in
 * CSS pixels at the phone's size and photographed by Chromium. Docs only: nothing in src/ imports it.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../../../../../", import.meta.url));
const NAMES = { balance: "Counterweight", checkout: "Checkout", kakuro: "Kakuro", numline: "Ballpark", numpyramid: "Integer Pyramid", target: "Exact" };
export const SIZES = [[390, 844], [375, 667]];
/** The live header's height (header-line.css). */
export const TOP = 52;

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const n = (v) => Math.round(v * 100) / 100;
/** A seeded random, so a frame draws the same every time. */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One drawing: gradients and filters collect in `defs`, shapes in `out`. */
export class Art {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.defs = [];
    this.out = [];
    this.ids = new Map();
  }
  add(...s) {
    this.out.push(...s);
    return this;
  }
  def(key, make) {
    if (!this.ids.has(key)) {
      const id = `d${this.ids.size}`;
      this.ids.set(key, id);
      this.defs.push(make(id));
    }
    return this.ids.get(key);
  }
  /** Linear gradient: stops [[offset, colour, opacity?]…], along (x1,y1)–(x2,y2) of the shape's box. */
  lin(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, user = false) {
    const id = this.def(JSON.stringify(["l", stops, x1, y1, x2, y2, user]), (i) => `<linearGradient id="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${user ? ' gradientUnits="userSpaceOnUse"' : ""}>${stopsOf(stops)}</linearGradient>`);
    return `url(#${id})`;
  }
  rad(stops, cx = 0.5, cy = 0.5, r = 0.5, user = false, fx = cx, fy = cy) {
    const id = this.def(JSON.stringify(["r", stops, cx, cy, r, user, fx, fy]), (i) => `<radialGradient id="${i}" cx="${cx}" cy="${cy}" r="${r}" fx="${fx}" fy="${fy}"${user ? ' gradientUnits="userSpaceOnUse"' : ""}>${stopsOf(stops)}</radialGradient>`);
    return `url(#${id})`;
  }
  blur(r) {
    return `url(#${this.def(`b${r}`, (i) => `<filter id="${i}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="${r}"/></filter>`)})`;
  }
  /** A soft drop shadow. */
  shadow(dy = 3, r = 4, o = 0.3, c = "#000") {
    return `url(#${this.def(`s${dy},${r},${o},${c}`, (i) => `<filter id="${i}" x="-40%" y="-40%" width="180%" height="200%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${r}" flood-color="${c}" flood-opacity="${o}"/></filter>`)})`;
  }
  clip(shape) {
    return `url(#${this.def(`c${shape}`, (i) => `<clipPath id="${i}">${shape}</clipPath>`)})`;
  }
  svg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}"><defs>${this.defs.join("")}</defs>${this.out.join("")}</svg>`;
  }
}
const stopsOf = (stops) => stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? "" : ` stop-opacity="${a}"`}/>`).join("");
const attrs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => ` ${k}="${typeof v === "number" ? n(v) : v}"`).join("");

export const rect = (x, y, w, h, r, fill, o = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}"${attrs(o)}/>`;
export const circle = (x, y, r, fill, o = {}) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${attrs(o)}/>`;
export const ellipse = (x, y, rx, ry, fill, o = {}) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${attrs(o)}/>`;
export const path = (d, fill, o = {}) => `<path d="${d}" fill="${fill}"${attrs(o)}/>`;
export const line = (x1, y1, x2, y2, stroke, w = 1, o = {}) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${w}"${attrs(o)}/>`;
export const g = (inner, o = {}) => `<g${attrs(o)}>${Array.isArray(inner) ? inner.join("") : inner}</g>`;
/** Text centred on (x, y) in Archivo; `st` its width (the font's own axis), `a` its anchor. */
export function text(x, y, s, size, fill, { wt = 800, st = 100, a = "middle", ...o } = {}) {
  return `<text x="${n(x)}" y="${n(y + size * 0.345)}" font-size="${n(size)}" text-anchor="${a}" fill="${fill}" style="font-weight:${wt};font-stretch:${st}%"${attrs(o)}>${String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
}

/* ---- The app's own header, as header-line.css and timer.css lay it out, with the game's own motif. ---- */
const motif = (game) => readFileSync(`${ROOT}docs/design/game-motifs/svg/${game}.svg`, "utf8").replace("<svg ", '<svg width="28" height="28" ');
const STEPS = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"];
function header(game, time) {
  const { left, total } = time;
  const step = left <= 10 ? 4 : clamp(Math.floor(((total - left) / (total - 10)) * 4), 0, 3);
  const C = 2 * Math.PI * 21.5;
  const mid = left <= 10 ? `<span class="digits">${Math.ceil(left)}</span>` : `<span class="motif">${motif(game)}</span>`;
  return `<header><div class="ring" style="color:${STEPS[step]}"><svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21.5" fill="none" stroke="currentColor" stroke-opacity=".32" stroke-width="3"/>${left > 0 ? `<circle cx="23" cy="23" r="21.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-dasharray="${C * (left / total)} ${C}" transform="rotate(-90 23 23)"/>` : ""}</svg>${mid}</div><b>${NAMES[game]}</b><i></i><svg class="menu" width="44" height="44" viewBox="0 0 44 44"><g fill="#8F9BBF"><circle cx="22" cy="16" r="1.6"/><circle cx="22" cy="22" r="1.6"/><circle cx="22" cy="28" r="1.6"/></g></svg></header>`;
}

export const CSS = `@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${readFileSync(`${ROOT}public/fonts/archivo-var-latin.woff2`).toString("base64")}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${readFileSync(`${ROOT}public/fonts/archivo-var-latin-ext.woff2`).toString("base64")}) format("woff2");font-weight:100 900;font-stretch:62% 125%;unicode-range:U+0100-02FF,U+1E00-1EFF,U+2C60-2C7F}
*{box-sizing:border-box}body{margin:0;font-family:Archivo;-webkit-font-smoothing:antialiased;background:#04060C}
svg text{font-family:Archivo;font-variant-numeric:tabular-nums}
.phone{position:relative;overflow:hidden;background:#04060C}.phone>svg{position:absolute;inset:0;display:block}
header{position:absolute;inset:0 0 auto 0;height:52px;display:flex;align-items:center;background:#04060C;padding:0 4px 0 8px;color:#EEF2FF}
header .ring{position:relative;width:46px;height:46px;flex:none;display:flex;align-items:center;justify-content:center}
header .ring>svg{position:absolute;inset:0}header .motif{color:#3DDC84;width:28px;height:28px;position:relative}
header .digits{position:relative;font-weight:900;font-size:24px;color:#E5484D;font-variant-numeric:tabular-nums}
header b{margin-left:11px;flex:1;font-weight:800;font-size:20px;line-height:24px;letter-spacing:-.01em}
header i{width:1px;height:28px;background:#1E2640}`;

/** A whole phone screen: the header over the play area's drawing. `time` is { left, total } in seconds. */
export const phone = (game, w, h, time, art) => `<div class="phone" id="p" style="width:${w}px;height:${h}px">${art.svg()}${header(game, time)}</div>`;
export const page = (inner) => `<!doctype html><meta charset="utf-8"><style>${CSS}</style>${inner}`;
