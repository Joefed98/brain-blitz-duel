/* The two longer header motifs, from the live header. */
window.HEADER_MOTIFS = {"rummy": "<path d=\"M3.1 2H20.9A1.1 1.1 0 0 1 22 3.1V3.1A1.1 1.1 0 0 1 20.9 4.2H3.1A1.1 1.1 0 0 1 2 3.1V3.1A1.1 1.1 0 0 1 3.1 2Z\"/><path fill-rule=\"evenodd\" d=\"M3.1 6H7.1A1.1 1.1 0 0 1 8.2 7.1V17.5A1.1 1.1 0 0 1 7.1 18.6H3.1A1.1 1.1 0 0 1 2 17.5V7.1A1.1 1.1 0 0 1 3.1 6ZM5.1 10L6.8 12.3L5.1 14.6L3.4 12.3Z\"/><path fill-rule=\"evenodd\" d=\"M10 6H14A1.1 1.1 0 0 1 15.1 7.1V17.5A1.1 1.1 0 0 1 14 18.6H10A1.1 1.1 0 0 1 8.9 17.5V7.1A1.1 1.1 0 0 1 10 6ZM12 10L13.7 12.3L12 14.6L10.3 12.3Z\"/><path fill-rule=\"evenodd\" d=\"M16.9 6H20.9A1.1 1.1 0 0 1 22 7.1V17.5A1.1 1.1 0 0 1 20.9 18.6H16.9A1.1 1.1 0 0 1 15.8 17.5V7.1A1.1 1.1 0 0 1 16.9 6ZM18.9 10L20.6 12.3L18.9 14.6L17.2 12.3Z\"/><path d=\"M4.8 20.4H19.2A0.8 0.8 0 0 1 20 21.2V21.2A0.8 0.8 0 0 1 19.2 22H4.8A0.8 0.8 0 0 1 4 21.2V21.2A0.8 0.8 0 0 1 4.8 20.4Z\"/>", "mahjong": "<path fill-rule=\"evenodd\" d=\"M10.15 2H13.85A1 1 0 0 1 14.85 3V7.6A1 1 0 0 1 13.85 8.6H10.15A1 1 0 0 1 9.15 7.6V3A1 1 0 0 1 10.15 2ZM10.45 3.7L10.45 6.9A0.45 0.45 0 0 0 11.35 6.9L11.35 3.7A0.45 0.45 0 0 0 10.45 3.7ZM12.65 3.7L12.65 6.9A0.45 0.45 0 0 0 13.55 6.9L13.55 3.7A0.45 0.45 0 0 0 12.65 3.7Z\"/><path d=\"M9.75 9.2H14.25A0.6 0.6 0 0 1 14.85 9.8V10.3A0.6 0.6 0 0 1 14.25 10.9H9.75A0.6 0.6 0 0 1 9.15 10.3V9.8A0.6 0.6 0 0 1 9.75 9.2Z\"/><path fill-rule=\"evenodd\" d=\"M3.6 12.3H7.3A1 1 0 0 1 8.3 13.3V17.9A1 1 0 0 1 7.3 18.9H3.6A1 1 0 0 1 2.6 17.9V13.3A1 1 0 0 1 3.6 12.3ZM4.15 15.6A1.3 1.3 0 1 0 6.75 15.6A1.3 1.3 0 1 0 4.15 15.6Z\"/><path d=\"M3.2 19.5H7.7A0.6 0.6 0 0 1 8.3 20.1V20.6A0.6 0.6 0 0 1 7.7 21.2H3.2A0.6 0.6 0 0 1 2.6 20.6V20.1A0.6 0.6 0 0 1 3.2 19.5Z\"/><path fill-rule=\"evenodd\" d=\"M10.15 12.3H13.85A1 1 0 0 1 14.85 13.3V17.9A1 1 0 0 1 13.85 18.9H10.15A1 1 0 0 1 9.15 17.9V13.3A1 1 0 0 1 10.15 12.3ZM10.45 14L10.45 17.2A0.45 0.45 0 0 0 11.35 17.2L11.35 14A0.45 0.45 0 0 0 10.45 14ZM12.65 14L12.65 17.2A0.45 0.45 0 0 0 13.55 17.2L13.55 14A0.45 0.45 0 0 0 12.65 14Z\"/><path d=\"M9.75 19.5H14.25A0.6 0.6 0 0 1 14.85 20.1V20.6A0.6 0.6 0 0 1 14.25 21.2H9.75A0.6 0.6 0 0 1 9.15 20.6V20.1A0.6 0.6 0 0 1 9.75 19.5Z\"/><path fill-rule=\"evenodd\" d=\"M16.7 12.3H20.4A1 1 0 0 1 21.4 13.3V17.9A1 1 0 0 1 20.4 18.9H16.7A1 1 0 0 1 15.7 17.9V13.3A1 1 0 0 1 16.7 12.3ZM17.25 15.6A1.3 1.3 0 1 0 19.85 15.6A1.3 1.3 0 1 0 17.25 15.6Z\"/><path d=\"M16.3 19.5H20.8A0.6 0.6 0 0 1 21.4 20.1V20.6A0.6 0.6 0 0 1 20.8 21.2H16.3A0.6 0.6 0 0 1 15.7 20.6V20.1A0.6 0.6 0 0 1 16.3 19.5Z\"/>"};

/*
 * Mahjong tiles as solid blocks. The light comes from the top left: a tile's right and bottom sides show, ivory over
 * jade, and a tile one layer up stands exactly one tile's thickness up and to the left, so its sides meet the faces
 * it stands on. Each layer casts a soft shadow down and to the right. The faces are the live game's own (its stroke
 * glyphs from mahjong.renderer.ts, dots and bamboo), drawn heavier.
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

/** A gold cap over a tile's top edge or a beam's end; `studs` tells one bridge's gold from another's. */
const studs = (cx, cy, n, r) => Array.from({ length: n }, (_, i) => { const x = cx + (i - (n - 1) / 2) * r * 2.5; return `<path d="M${n2(x)} ${n2(cy - r)}L${n2(x + r)} ${n2(cy)}L${n2(x)} ${n2(cy + r)}L${n2(x - r)} ${n2(cy)}Z" fill="#6A430D" stroke="#FFF2C8" stroke-width="1"/>`; }).join("");

function mahjongTile(o) {
  const { x, y, w, h, lx, ly, face } = o, r = w * 0.1;
  const box = (dx, fill, extra = "") => `<rect x="${n2(x + lx * dx)}" y="${n2(y + ly * dx)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(r)}" fill="${fill}" ${extra}/>`;
  // The block: jade below, ivory above, stepped finely enough to read as one smooth side.
  const side = [1, 0.88, 0.76, 0.64, 0.52].map((d) => box(d, d > 0.95 ? "#0B4630" : "#17734E")).join("") + [0.46, 0.34, 0.22, 0.1].map((d) => box(d, d > 0.4 ? "#B09B6C" : "#D9C89E")).join("");
  const top = o.down
    ? `${box(0, "url(#mj-back)")}<rect x="${n2(x + 5)}" y="${n2(y + 5)}" width="${n2(w - 10)}" height="${n2(h - 10)}" rx="${n2(r * 0.6)}" fill="none" stroke="#9BE0BE" stroke-opacity=".55" stroke-width="1.400"/><path transform="translate(${n2(x + w / 2)} ${n2(y + h / 2)}) scale(${n2(w / 118)})" d="M8-34L-20 6H-4L-10 34L20-8H3Z" fill="#CFF3E0" opacity=".85"/>`
    : `${box(0, "url(#mj-face)")}<rect x="${n2(x + 1.2)}" y="${n2(y + 1.2)}" width="${n2(w - 2.4)}" height="${n2(h - 2.4)}" rx="${n2(r * 0.85)}" fill="none" stroke="#fff" stroke-width="1.800" stroke-opacity=".95"/>${o.cap ? tileFace(face, x + w * 0.06, y + h * 0.19, w * 0.88, h * 0.8) : tileFace(face, x, y, w, h)}`;
  const shade = o.shade ? `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w + lx)}" height="${n2(h + ly)}" rx="${n2(r)}" fill="url(#mj-shade)" style="mix-blend-mode:multiply"/>` : "";
  const cap = o.cap ? `<path d="M${n2(x - 2)} ${n2(y + h * 0.2)}V${n2(y + r)}q0 ${n2(-r - 2)} ${n2(r + 2)} ${n2(-r - 2)}H${n2(x + w - r)}q${n2(r + 2)} 0 ${n2(r + 2)} ${n2(r + 2)}V${n2(y + h * 0.2)}Z" fill="url(#mj-gold)" stroke="#6E4A14" stroke-width="1"/><path d="M${n2(x)} ${n2(y + h * 0.2 - 2)}H${n2(x + w)}" stroke="#7E5718" stroke-width="1" opacity=".7"/>${studs(x + w / 2, y + h * 0.085, o.cap, h * 0.058)}` : "";
  const ring = o.glow ? `<rect x="${n2(x - 1)}" y="${n2(y - 1)}" width="${n2(w + 2)}" height="${n2(h + 2)}" rx="${n2(r + 1)}" fill="none" stroke="#FFD879" stroke-width="${o.glow === "soft" ? 2 : 3.4}"/>` : "";
  const body = side + top + cap + shade + ring;
  return `<rect x="${n2(x + lx * 2)}" y="${n2(y + ly * 1.9)}" width="${n2(w)}" height="${n2(h)}" rx="${n2(r)}" fill="#00140B" opacity="${o.lift ? 0.55 : 0.62}" filter="url(#mj-soft)" ${o.lift ? `transform="translate(${o.lift} ${o.lift * 1.6})"` : ""}/><g class="hit" ${o.glow ? 'filter="url(#mj-glow)"' : ""} ${o.tap ? 'data-tap="free tile"' : ""} ${o.turn ? `transform="translate(${n2(x + w / 2)} 0) scale(.42 1) translate(${n2(-x - w / 2)} 0)"` : ""} ${o.rot ? `transform="rotate(${o.rot} ${n2(x + w / 2)} ${n2(y + h / 2)})"` : ""}>${body}</g>`;
}

/** The beam: one solid length of lacquered wood lying on the tiles it locks, capped in the keystones' gold. */
function beam(x0, x1, y, t, n, lx, ly, lifted) {
  const w = x1 - x0, end = 20, d = 1.25;
  const up = lifted ? 13 : 0, bx = x0 - up * 0.5, by = y - up;
  const block = (x, ww, top, side) => `<rect x="${n2(x + lx * d)}" y="${n2(by + ly * d)}" width="${n2(ww)}" height="${n2(t)}" rx="4" fill="${side}"/><rect x="${n2(x + lx * d * 0.6)}" y="${n2(by + ly * d * 0.6)}" width="${n2(ww)}" height="${n2(t)}" rx="4" fill="${side}"/><rect x="${n2(x)}" y="${n2(by)}" width="${n2(ww)}" height="${n2(t)}" rx="4" fill="${top}"/>`;
  return `<rect x="${n2(x0 + lx * 2 + up)}" y="${n2(y + ly * 2 + up * 0.8)}" width="${n2(w)}" height="${n2(t)}" rx="5" fill="#00120A" opacity=".7" filter="url(#mj-soft)"/>
    <g class="hit">${block(bx, w, "url(#mj-wood)", "#3A170B")}<path d="M${n2(bx + end)} ${n2(by + t * 0.36)}H${n2(bx + w - end)}M${n2(bx + end)} ${n2(by + t * 0.68)}H${n2(bx + w - end)}" stroke="#3E180B" stroke-width="1" opacity=".55"/><path d="M${n2(bx + end)} ${n2(by + 1.4)}H${n2(bx + w - end)}" stroke="#F3B98C" stroke-width="1.600" opacity=".75"/>
    ${block(bx - 2, end, "url(#mj-gold)", "#7A5216")}${block(bx + w - end + 2, end, "url(#mj-gold)", "#7A5216")}${studs(bx - 2 + end / 2, by + t / 2, n, n > 1 ? 3 : 4)}${studs(bx + w - end / 2 + 2, by + t / 2, n, n > 1 ? 3 : 4)}</g>`;
}

function mahjongBoard(S, L) {
  const { w, h, lx, ly, ox, oy } = L, pos = (i) => { const s = S.slots[i]; return [ox + (s.x2 / 2) * w - s.z * lx, oy + (s.y2 / 2) * h - s.z * ly]; };
  const mid = [ox + 3 * w, oy + 4 * h];
  const order = S.slots.map((_, i) => i).filter((i) => S.face[i] >= 0).sort((a, b) => S.slots[a].z - S.slots[b].z || S.slots[a].y2 - S.slots[b].y2 || S.slots[a].x2 - S.slots[b].x2);
  const cap = new Map(S.bridges.flatMap((b, i) => (S.up[i] ? b.keys.map((k) => [k, i + 1]) : [])));
  const defs = `<defs><linearGradient id="mj-face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFA"/><stop offset=".6" stop-color="#FBF5E4"/><stop offset="1" stop-color="#E9DDC0"/></linearGradient>
    <linearGradient id="mj-back" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2C9A6C"/><stop offset="1" stop-color="#136043"/></linearGradient>
    <linearGradient id="mj-shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#BDB69E"/><stop offset=".5" stop-color="#98957F"/><stop offset="1" stop-color="#676D5E"/></linearGradient>
    <linearGradient id="mj-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0C2"/><stop offset=".4" stop-color="#E9C067"/><stop offset=".75" stop-color="#BE8A2E"/><stop offset="1" stop-color="#EBCB80"/></linearGradient>
    <linearGradient id="mj-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C36B3D"/><stop offset=".5" stop-color="#8E4322"/><stop offset="1" stop-color="#6A2D14"/></linearGradient>
    <filter id="mj-soft" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur stdDeviation="3.600"/></filter><filter id="mj-glow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#FFCF66" flood-opacity="1"/></filter></defs>`;
  if (L.end === "win") return defs + winBoard(S, L, pos, mid);
  const rest = order.filter((i) => !(S.missed ?? []).includes(i));
  const beams = (z) => S.bridges.map((b, i) => {
    if (!S.up[i] || S.slots[b.locks[0]].z !== z) return "";
    const p = b.locks.map(pos), x0 = Math.min(...p.map((q) => q[0])) - 5 - lx, x1 = Math.max(...p.map((q) => q[0])) + w + 5 - lx;
    return beam(x0, x1, p[0][1] + h * 0.6 - ly, h * 0.23, i + 1, lx, ly, Boolean(S.hold));
  }).join("");
  let html = "";
  const layers = 1 + Math.max(...S.slots.map((s) => s.z));
  for (let z = 0; z < layers; z++) {
    // All of a layer's shadows fall on the layer below it first, then its tiles stand on top.
    for (const i of order.filter((k) => S.slots[k].z === z)) {
      let [x, y] = pos(i); const missed = S.missed?.includes(i), held = S.hold?.includes(i), freed = S.freed?.includes(i);
      if (held) { x -= 3; y -= 7; }
      let f = {};
      if (L.end === "loss" && !missed) { const k = rest.indexOf(i), at = Math.round(rest.length * 0.62); f = k < at ? { down: true } : k === at ? { down: true, turn: true } : { shade: !S.free[i] }; }
      else f = { shade: !S.free[i] && !freed && !missed };
      html += mahjongTile({ x, y, w, h, lx, ly, face: S.face[i], cap: cap.get(i), glow: freed ? "soft" : missed || held ? "hard" : "", tap: S.free[i], ...f });
    }
    html += beams(z);
  }
  return defs + html;
}

/** The win: the last pair, lifted from where it sat, meeting in a burst; the stack's outline lighting on the felt. */
function winBoard(S, L, pos, mid) {
  const { w, h, lx, ly, state } = L;
  const rects = (z, grow, round) => S.slots.map((s, i) => [s, pos(i)]).filter(([s]) => s.z === z).map(([, [x, y]]) => `<rect x="${n2(x - grow)}" y="${n2(y - grow)}" width="${n2(w + 2 * grow)}" height="${n2(h + 2 * grow)}" rx="${round ? 6 : 0}"/>`).join("");
  const [a, b] = S.last.map(pos), cx = (a[0] + b[0]) / 2 + w / 2, cy = (a[1] + b[1]) / 2 + h / 2;
  const burst = state !== "outline", layers = 1 + Math.max(...S.slots.map((s) => s.z));
  let out = `<defs><radialGradient id="wave" gradientUnits="userSpaceOnUse" cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(h * 5.2)}"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".5" stop-color="#fff" stop-opacity="1"/><stop offset=".78" stop-color="#fff" stop-opacity=".38"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></radialGradient><mask id="wv"><rect width="100%" height="100%" fill="url(#wave)"/></mask><radialGradient id="hot"><stop offset="0" stop-color="#FFF6D8"/><stop offset=".22" stop-color="#FFDF92" stop-opacity=".85"/><stop offset=".6" stop-color="#F6C868" stop-opacity=".28"/><stop offset="1" stop-color="#F6C868" stop-opacity="0"/></radialGradient></defs><g ${burst ? 'mask="url(#wv)"' : ""}>`;
  for (let z = 0; z < layers; z++) {
    const t = z ? 1.6 : 4;
    out += `<mask id="o${z}"><g fill="#fff">${rects(z, t, true)}</g><g fill="#000">${rects(z, 0.6)}</g></mask><g filter="url(#mj-glow)" opacity="${z ? 0.62 : 1}"><rect width="100%" height="100%" fill="#FFDB85" mask="url(#o${z})"/></g>`;
  }
  out += "</g>";
  if (!burst) return out;
  const R = Math.min(w * 2.4, 150);
  const rays = Array.from({ length: 22 }, (_, i) => { const an = (i / 22) * Math.PI * 2 + 0.1, r0 = R * 0.34, r1 = R * (i % 2 ? 0.8 : 1.04), d = 0.035; return `<path d="M${n2(cx + Math.cos(an - d) * r0)} ${n2(cy + Math.sin(an - d) * r0)}L${n2(cx + Math.cos(an) * r1)} ${n2(cy + Math.sin(an) * r1)}L${n2(cx + Math.cos(an + d) * r0)} ${n2(cy + Math.sin(an + d) * r0)}Z" fill="#FFE8AE"/>`; }).join("");
  const chips = Array.from({ length: 16 }, (_, i) => { const an = i * 2.4 + 0.5, r = R * (0.72 + 0.4 * ((i * 7) % 5) / 5); return `<rect x="-4" y="-3" width="8" height="6" rx="1.500" transform="translate(${n2(cx + Math.cos(an) * r)} ${n2(cy + Math.sin(an) * r)}) rotate(${i * 47})" fill="${["#FFFCF2", "#1E8A5C", "#F0CB78"][i % 3]}"/>`; }).join("");
  const T = { w: w * 1.12, h: h * 1.12, lx: lx * 1.2, ly: ly * 1.2, face: S.lastFace, lift: 12 };
  out += `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(R * 1.25)}" fill="url(#hot)"/>${rays}${mahjongTile({ ...T, x: cx - T.w - 1, y: cy - T.h / 2, rot: -7 })}${mahjongTile({ ...T, x: cx + 1, y: cy - T.h / 2, rot: 7 })}<circle cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(R * 0.3)}" fill="url(#hot)"/><path d="M${n2(cx)} ${n2(cy - R * 0.62)}L${n2(cx + 4)} ${n2(cy - 4)}L${n2(cx + R * 0.36)} ${n2(cy)}L${n2(cx + 4)} ${n2(cy + 4)}L${n2(cx)} ${n2(cy + R * 0.62)}L${n2(cx - 4)} ${n2(cy + 4)}L${n2(cx - R * 0.36)} ${n2(cy)}L${n2(cx - 4)} ${n2(cy - 4)}Z" fill="#FFFDF2"/>${chips}`;
  return out;
}
