/* The two longer header motifs, from the live header. */
window.HEADER_MOTIFS = {"rummy": "<path d=\"M3.1 2H20.9A1.1 1.1 0 0 1 22 3.1V3.1A1.1 1.1 0 0 1 20.9 4.2H3.1A1.1 1.1 0 0 1 2 3.1V3.1A1.1 1.1 0 0 1 3.1 2Z\"/><path fill-rule=\"evenodd\" d=\"M3.1 6H7.1A1.1 1.1 0 0 1 8.2 7.1V17.5A1.1 1.1 0 0 1 7.1 18.6H3.1A1.1 1.1 0 0 1 2 17.5V7.1A1.1 1.1 0 0 1 3.1 6ZM5.1 10L6.8 12.3L5.1 14.6L3.4 12.3Z\"/><path fill-rule=\"evenodd\" d=\"M10 6H14A1.1 1.1 0 0 1 15.1 7.1V17.5A1.1 1.1 0 0 1 14 18.6H10A1.1 1.1 0 0 1 8.9 17.5V7.1A1.1 1.1 0 0 1 10 6ZM12 10L13.7 12.3L12 14.6L10.3 12.3Z\"/><path fill-rule=\"evenodd\" d=\"M16.9 6H20.9A1.1 1.1 0 0 1 22 7.1V17.5A1.1 1.1 0 0 1 20.9 18.6H16.9A1.1 1.1 0 0 1 15.8 17.5V7.1A1.1 1.1 0 0 1 16.9 6ZM18.9 10L20.6 12.3L18.9 14.6L17.2 12.3Z\"/><path d=\"M4.8 20.4H19.2A0.8 0.8 0 0 1 20 21.2V21.2A0.8 0.8 0 0 1 19.2 22H4.8A0.8 0.8 0 0 1 4 21.2V21.2A0.8 0.8 0 0 1 4.8 20.4Z\"/>", "mahjong": "<path fill-rule=\"evenodd\" d=\"M10.15 2H13.85A1 1 0 0 1 14.85 3V7.6A1 1 0 0 1 13.85 8.6H10.15A1 1 0 0 1 9.15 7.6V3A1 1 0 0 1 10.15 2ZM10.45 3.7L10.45 6.9A0.45 0.45 0 0 0 11.35 6.9L11.35 3.7A0.45 0.45 0 0 0 10.45 3.7ZM12.65 3.7L12.65 6.9A0.45 0.45 0 0 0 13.55 6.9L13.55 3.7A0.45 0.45 0 0 0 12.65 3.7Z\"/><path d=\"M9.75 9.2H14.25A0.6 0.6 0 0 1 14.85 9.8V10.3A0.6 0.6 0 0 1 14.25 10.9H9.75A0.6 0.6 0 0 1 9.15 10.3V9.8A0.6 0.6 0 0 1 9.75 9.2Z\"/><path fill-rule=\"evenodd\" d=\"M3.6 12.3H7.3A1 1 0 0 1 8.3 13.3V17.9A1 1 0 0 1 7.3 18.9H3.6A1 1 0 0 1 2.6 17.9V13.3A1 1 0 0 1 3.6 12.3ZM4.15 15.6A1.3 1.3 0 1 0 6.75 15.6A1.3 1.3 0 1 0 4.15 15.6Z\"/><path d=\"M3.2 19.5H7.7A0.6 0.6 0 0 1 8.3 20.1V20.6A0.6 0.6 0 0 1 7.7 21.2H3.2A0.6 0.6 0 0 1 2.6 20.6V20.1A0.6 0.6 0 0 1 3.2 19.5Z\"/><path fill-rule=\"evenodd\" d=\"M10.15 12.3H13.85A1 1 0 0 1 14.85 13.3V17.9A1 1 0 0 1 13.85 18.9H10.15A1 1 0 0 1 9.15 17.9V13.3A1 1 0 0 1 10.15 12.3ZM10.45 14L10.45 17.2A0.45 0.45 0 0 0 11.35 17.2L11.35 14A0.45 0.45 0 0 0 10.45 14ZM12.65 14L12.65 17.2A0.45 0.45 0 0 0 13.55 17.2L13.55 14A0.45 0.45 0 0 0 12.65 14Z\"/><path d=\"M9.75 19.5H14.25A0.6 0.6 0 0 1 14.85 20.1V20.6A0.6 0.6 0 0 1 14.25 21.2H9.75A0.6 0.6 0 0 1 9.15 20.6V20.1A0.6 0.6 0 0 1 9.75 19.5Z\"/><path fill-rule=\"evenodd\" d=\"M16.7 12.3H20.4A1 1 0 0 1 21.4 13.3V17.9A1 1 0 0 1 20.4 18.9H16.7A1 1 0 0 1 15.7 17.9V13.3A1 1 0 0 1 16.7 12.3ZM17.25 15.6A1.3 1.3 0 1 0 19.85 15.6A1.3 1.3 0 1 0 17.25 15.6Z\"/><path d=\"M16.3 19.5H20.8A0.6 0.6 0 0 1 21.4 20.1V20.6A0.6 0.6 0 0 1 20.8 21.2H16.3A0.6 0.6 0 0 1 15.7 20.6V20.1A0.6 0.6 0 0 1 16.3 19.5Z\"/>"};

/*
 * Mahjong tiles as solid blocks. The light comes from the top left: a tile's right and bottom sides show, ivory over
 * jade, and a tile one layer up stands exactly one tile's thickness up and to the left. The faces are the live game's own
 * (its stroke glyphs from mahjong.renderer.ts, dots and bamboo), drawn heavier.
 */
const MJ = { blue: "#1E4F9C", green: "#137243", red: "#C3282B", ink: "#182231" };
const GLYPH = {
  1: "M1 5H9", 2: "M2 3.200H8M1 7.200H9", 3: "M2.200 2H7.800M2.800 5H7.200M1 8.200H9",
  4: "M1.500 2H8.500V8.600H1.500ZM4 2V5.200L2.800 6.800M6 2V6.200H7.400", 5: "M2 1.500H8M4.600 1.500L3.600 8.500M2.600 4.800H7V8.500M1 8.500H9",
  6: "M4.800 .6L5.600 2M1.400 3.200H8.600M4 5L2 8.800M6 5L8 8.800", 7: "M1.400 4.600L8.600 3.400M4 .8V7.600L5 8.600H8.600V7", 8: "M4 1.800L3.600 5L1.400 8.800M6 1.800L6.400 5L8.600 8.800",
  9: "M1.400 3.400H6V8L7 8.600H8.800V7M4 .8V4.200L1.400 8.800",
  wan: "M1 1.400H9M3.400 .3V2.600M6.600 .3V2.600M2.600 3.200H7.400V5.600H2.600ZM5 3.200V5.600M2.600 4.400H7.400M1.600 9.400V6.600H8.400V9.400H7.400M5 5.600V7.800M3.600 8.600L5 7.600L6.400 8.600",
  east: "M1.400 2.600H8.600M5 .4V9.600M2.600 3.800H7.400V6.600H2.600ZM2.600 5.200H7.400M5 6.600L1.600 9.400M5 6.600L8.400 9.400",
  south: "M1.400 2H8.600M5 .4V3.400M2 3.600V9.600M2 3.600H8V9.600H7M3.600 4.600L4.200 5.400M6.400 4.600L5.800 5.400M3 6.200H7M3.400 7.800H6.600M5 6.200V9.600",
  west: "M1 1.500H9M1.800 3.600H8.200V9H1.800ZM4 1.500V5.600L2.800 7.200M6 1.500V6.600H7.400", north: "M4 1V9.600M1.200 4H4M1.200 8.200L4 6.600M6.200 1V8.600L7 9.300H9V8M6.200 5.200L8.800 3.800",
  chung: "M1.500 3H8.500V6.800H1.500ZM5 .4V9.800",
  fa: "M2.200 .6L1 3M1.600 1.600H4L3.200 3M6 .6L9 3M6.300 2L8.600 1.200M1.400 4H4V5.500H1.600V7H4L3.400 9.400M6 4H8.600V5.600M5.600 4L5.300 6.200M5.400 6.900H8.600L6 9.400M6.600 7.600L9 9.400",
};
const SPOTS = [[], [[.5, .5]], [[.5, .25], [.5, .75]], [[.24, .2], [.5, .5], [.76, .8]], [[.27, .25], [.73, .25], [.27, .75], [.73, .75]], [[.25, .2], [.75, .2], [.5, .5], [.25, .8], [.75, .8]], [[.28, .18], [.72, .18], [.28, .5], [.72, .5], [.28, .82], [.72, .82]], [[.2, .12], [.5, .235], [.8, .35], [.29, .61], [.71, .61], [.29, .87], [.71, .87]], [[.28, .11], [.72, .11], [.28, .37], [.72, .37], [.28, .63], [.72, .63], [.28, .89], [.72, .89]], [[.19, .16], [.5, .16], [.81, .16], [.19, .5], [.5, .5], [.81, .5], [.19, .84], [.5, .84], [.81, .84]]];
const n2 = (n) => Math.round(n * 100) / 100;

function tileFace(f, x, y, w, h) {
  const a = x + w * 0.13, b = y + h * 0.1, pw = w * 0.74, ph = h * 0.8, glyph = (k, gx, gy, sx, sy, c, t) => `<path transform="translate(${n2(gx)} ${n2(gy)}) scale(${n2(sx / 10)} ${n2(sy / 10)})" d="${GLYPH[k]}" fill="none" stroke="${c}" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  if (f < 9) {
    const n = f + 1, r = n === 1 ? w * 0.29 : n <= 4 ? w * 0.15 : n <= 6 ? w * 0.13 : w * 0.105;
    return SPOTS[n].map(([u, v], i) => { const c = [MJ.blue, MJ.green, MJ.red][n === 1 ? 2 : (i + n) % 3], cx = n2(a + u * pw), cy = n2(b + v * ph); return `<circle cx="${cx}" cy="${cy}" r="${n2(r)}" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="${n2(r * 0.66)}" fill="#FFFCF2"/><circle cx="${cx}" cy="${cy}" r="${n2(r * 0.4)}" fill="${c}"/>${n === 1 ? `<circle cx="${cx}" cy="${cy}" r="${n2(r * 1.2)}" fill="none" stroke="${MJ.green}" stroke-width="2"/>${Array.from({ length: 12 }, (_, k) => `<circle cx="${n2(cx + Math.cos(k * 0.5236) * r * 0.83)}" cy="${n2(cy + Math.sin(k * 0.5236) * r * 0.83)}" r="1.300" fill="#FFFCF2"/>`).join("")}` : ""}`; }).join("");
  }
  if (f < 18) {
    const n = f - 8, stick = (cx, cy, sw, sh, c) => `<rect x="${n2(cx - sw / 2)}" y="${n2(cy - sh / 2)}" width="${n2(sw)}" height="${n2(sh)}" rx="${n2(sw / 2)}" fill="${c}"/><path d="M${n2(cx - sw / 2)} ${n2(cy)}h${n2(sw)}" stroke="#FFFCF2" stroke-width="1.600"/><path d="M${n2(cx)} ${n2(cy - sh / 2 + 2)}V${n2(cy + sh / 2 - 2)}" stroke="#fff" stroke-opacity=".45" stroke-width="1.200"/>`;
    if (n === 1) return stick(x + w / 2, y + h * 0.57, w * 0.2, h * 0.5, MJ.green) + `<path d="M${n2(x + w / 2)} ${n2(y + h * .34)}q${n2(-w * .26)} ${n2(-h * .02)} ${n2(-w * .24)} ${n2(-h * .17)}q${n2(w * .22)} ${n2(h * .02)} ${n2(w * .24)} ${n2(h * .17)}q${n2(w * .02)} ${n2(-h * .15)} ${n2(w * .24)} ${n2(-h * .17)}q${n2(w * .02)} ${n2(h * .15)} ${n2(-w * .24)} ${n2(h * .17)}" fill="${MJ.red}"/>`;
    const sh = n <= 3 ? h * 0.33 : n <= 6 ? h * 0.25 : h * 0.19;
    return SPOTS[n].map(([u, v], i) => stick(a + u * pw, b + v * ph, w * 0.135, sh, (n === 5 && i === 2) || (n === 7 && i === 0) || (n === 9 && i % 3 === 1) ? MJ.red : n === 8 && i % 2 ? MJ.blue : MJ.green)).join("");
  }
  if (f < 27) return glyph(f - 17, a + pw * 0.06, b - h * 0.01, pw * 0.88, ph * 0.44, MJ.ink, 3.2) + glyph("wan", a + pw * 0.04, b + ph * 0.5, pw * 0.92, ph * 0.53, MJ.red, 2.5);
  if (f < 31) return glyph(["east", "south", "west", "north"][f - 27], a, b + ph * 0.09, pw, ph * 0.82, MJ.ink, 3.3);
  if (f === 31) return glyph("chung", a, b + ph * 0.07, pw, ph * 0.86, MJ.red, 4.4);
  if (f === 32) return glyph("fa", a, b + ph * 0.07, pw, ph * 0.86, MJ.green, 3);
  return `<rect x="${n2(a + 1)}" y="${n2(b + 1)}" width="${n2(pw - 2)}" height="${n2(ph - 2)}" rx="4" fill="none" stroke="${MJ.blue}" stroke-width="3.400"/><rect x="${n2(a + 7)}" y="${n2(b + 7)}" width="${n2(pw - 14)}" height="${n2(ph - 14)}" rx="2.500" fill="none" stroke="${MJ.blue}" stroke-width="1.700"/>`;
}


const stud = (cx, cy, r) => `<path d="M${n2(cx)} ${n2(cy - r)}L${n2(cx + r)} ${n2(cy)}L${n2(cx)} ${n2(cy + r)}L${n2(cx - r)} ${n2(cy)}Z" fill="#5C390A" stroke="#FFF2C8" stroke-width="1.100"/>`;
const MJ_DEFS = `<svg width="0" height="0" style="position:absolute"><defs>
  <linearGradient id="mj-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFA"/><stop offset=".6" stop-color="#FCF6E6"/><stop offset="1" stop-color="#EADFC4"/></linearGradient>
  <linearGradient id="mj-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#43B585"/><stop offset=".55" stop-color="#26906A"/><stop offset="1" stop-color="#14694A"/></linearGradient>
  <linearGradient id="mj-shade" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#B8C6A6"/><stop offset=".45" stop-color="#7F9A83"/><stop offset="1" stop-color="#3C5E4C"/></linearGradient>
  <linearGradient id="mj-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0C2"/><stop offset=".4" stop-color="#ECC469"/><stop offset=".75" stop-color="#BE8A2E"/><stop offset="1" stop-color="#EBCB80"/></linearGradient>
  <linearGradient id="mj-rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6D6"/><stop offset=".28" stop-color="#F3D183"/><stop offset=".62" stop-color="#C9973A"/><stop offset="1" stop-color="#8C5F1B"/></linearGradient>
  <filter id="mj-soft" x="-40%" y="-40%" width="190%" height="190%"><feGaussianBlur stdDeviation="3.800"/></filter></defs></svg>`;

/** One tile drawn once: its shadow, its block, its face and its jade back, its shade and its glow; the stage changes only their light. */
function tileMarkup(s) {
  const { w, h, lx, ly } = s, r = w * 0.1;
  const at = (d, fill) => `<rect x="${n2(lx * d)}" y="${n2(ly * d)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(r)}" fill="${fill}"/>`;
  const block = (lo, lo2, hi, hi2) => [1, 0.9, 0.8, 0.7, 0.6, 0.5].map((d) => at(d, d > 0.95 ? lo2 : lo)).join("") + [0.45, 0.35, 0.25, 0.15, 0.07].map((d) => at(d, d > 0.4 ? hi2 : hi)).join("");
  const svg = (cls, body) => `<svg class="${cls}" width="${n2(w)}" height="${n2(h)}">${body}</svg>`;
  const cap = `<path d="M-2 ${n2(h * 0.17)}V${n2(r)}q0 ${n2(-r - 2)} ${n2(r + 2)} ${n2(-r - 2)}H${n2(w - r)}q${n2(r + 2)} 0 ${n2(r + 2)} ${n2(r + 2)}V${n2(h * 0.17)}Z" fill="url(#mj-gold)" stroke="#6E4A14" stroke-width="1"/><path d="M0 ${n2(h * 0.17 - 2)}H${n2(w)}" stroke="#7E5718" stroke-width="1" opacity=".7"/>${stud(w / 2, h * 0.07, h * 0.052)}`;
  const face = `${block("#17734E", "#0B4630", "#DCCCA3", "#B09B6C")}${at(0, "url(#mj-face)")}<rect x="1.200" y="1.200" width="${n2(w - 2.4)}" height="${n2(h - 2.4)}" rx="${n2(r * 0.85)}" fill="none" stroke="#fff" stroke-width="1.800" stroke-opacity=".95"/>${s.key ? tileFace(s.face, w * 0.05, h * 0.17, w * 0.9, h * 0.82) : tileFace(s.face, 0, 0, w, h)}${s.key ? cap : ""}`;
  const back = `${block("#DCCCA3", "#A08B5C", "#1D8459", "#0F5A3D")}${at(0, "url(#mj-back)")}<rect x="1.200" y="1.200" width="${n2(w - 2.4)}" height="${n2(h - 2.4)}" rx="${n2(r * 0.85)}" fill="none" stroke="#8FDDB8" stroke-width="1.600" stroke-opacity=".6"/><rect x="6" y="6" width="${n2(w - 12)}" height="${n2(h - 12)}" rx="${n2(r * 0.6)}" fill="none" stroke="#9BE0BE" stroke-opacity=".5" stroke-width="1.300"/><path transform="translate(${n2(w / 2)} ${n2(h / 2)}) scale(${n2(w / 150)})" d="M17-50L-22 8H-3L-17 50L25-9H5Z" fill="#D8F5E6" opacity=".85"/>`;
  return `<div class="tilebox">${svg("ts", `<rect x="${n2(lx * 1.9)}" y="${n2(ly * 1.9)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(r)}" fill="#000E08" opacity=".68" filter="url(#mj-soft)"/>`)}</div>
    <div class="tilebox">${svg("tf", face)}</div><div class="tilebox">${svg("tb", back)}</div>
    <div class="tilebox" style="mix-blend-mode:multiply">${svg("td", `<path d="M${n2(r)} 0H${n2(w - r)}Q${n2(w)} 0 ${n2(w)} ${n2(r)}L${n2(w + lx)} ${n2(ly + r)}V${n2(h + ly - r)}Q${n2(w + lx)} ${n2(h + ly)} ${n2(w + lx - r)} ${n2(h + ly)}H${n2(lx + r)}L0 ${n2(h - r)}V${n2(r)}Q0 0 ${n2(r)} 0Z" fill="url(#mj-shade)"/>`)}</div>
    <div class="tilebox" style="border-radius:${n2(r + 1)}px;box-shadow:0 0 0 2.5px #FFDA80,0 0 16px 5px rgba(255,208,104,.75)"></div>`;
}
function paintTile(rec, s) {
  const { k } = rec, down = s.f >= 0.5, squash = Math.abs(Math.cos(Math.PI * s.f));
  setIf(rec, "down", down, () => { k[1].style.display = down ? "none" : ""; k[2].style.display = down ? "" : "none"; });
  setIf(rec, "sq", n1(squash), (v) => { const t = v < 1 ? `scaleX(${Math.max(0.04, v)})` : ""; for (const i of [1, 2, 3]) k[i].style.transform = t; });
  setIf(rec, "lfs", n1(s.lf), (v) => { k[0].style.transform = v ? `translate(${n1(v * 9)}px,${n1(v * 15)}px)` : ""; k[0].style.opacity = 1 - v * 0.25; });
  setIf(rec, "sh", n1(s.sh), (v) => { k[3].style.display = v ? "" : "none"; k[3].style.opacity = v; });
  setIf(rec, "gl", n1(s.gl), (v) => { k[4].style.display = v ? "" : "none"; k[4].style.opacity = v; });
  setIf(rec, "tap", s.tap ?? "", (v) => (v ? (rec.el.dataset.tap = v) : delete rec.el.dataset.tap));
}
/** The bridge: a slim gold rail along the row it holds, clasped over the row's two ends, the keystones' own stud in its middle. */
function railMarkup(len, t) {
  const cw = 9;
  return `<svg width="${n2(len)}" height="${t}" style="position:absolute;left:0;top:0;overflow:visible"><rect x="3" y="7" width="${n2(len)}" height="${t}" rx="4" fill="#000E08" opacity=".6" filter="url(#mj-soft)"/>
    <rect x="0" y="0" width="${n2(len)}" height="${t}" rx="${t / 2}" fill="url(#mj-rail)" stroke="#5F3E0E" stroke-width="1"/><path d="M${cw + 4} 2.300H${n2(len - cw - 4)}" stroke="#FFFBE6" stroke-width="1.300" opacity=".9"/>
    ${[0, len - cw].map((x) => `<rect x="${n2(x)}" y="-3" width="${cw}" height="${t + 9}" rx="3" fill="url(#mj-gold)" stroke="#5F3E0E" stroke-width="1"/>`).join("")}
    <path d="M${n2(len / 2 - 13)} -3H${n2(len / 2 + 13)}V${t + 2}L${n2(len / 2)} ${t + 8}L${n2(len / 2 - 13)} ${t + 2}Z" fill="url(#mj-gold)" stroke="#5F3E0E" stroke-width="1"/>${stud(len / 2, t / 2 + 0.5, 4.6)}</svg>`;
}
