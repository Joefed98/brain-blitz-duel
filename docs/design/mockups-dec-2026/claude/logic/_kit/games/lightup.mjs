import { layout, TC, R, Ci, P, G, lin, rad, glow, glowDefs, undoReset, pill, rnd, n1, C } from "../kit.mjs";
const D = [[-1, 0], [0, 1], [1, 0], [0, -1]], O = [[0, 3], [0, 1], [2, 1], [2, 3]];
export function draw({ st, lv, W, H, d }) {
  const L = layout(W, H, { pill: true }), pad = 5, bx = 7, bw = W - 14, cw = (bw - pad * 2) / d.w;
  const ch = Math.min((L.bottom - L.top - pad * 2) / d.h, cw * (d.h === 6 ? 1.75 : 1.6)), bh = ch * d.h + pad * 2, by = L.top + (L.bottom - L.top - bh) / 2;
  const X = (c) => bx + pad + c * cw, Y = (r) => by + pad + r * ch, k = (r, c) => r + "," + c;
  const wall = new Map(d.walls.map(([r, c, n]) => [k(r, c), n])), br = new Set(d.brackets.map(([r, c]) => k(r, c)));
  const win = st.startsWith("win"), loss = st.startsWith("loss"), ph = +st.slice(-1) || 0;
  const sol = [...d.lamps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let lamps = [], dots = [];
  if (win) lamps = sol; else if (loss) lamps = sol.filter((_, i) => i !== 1 && i !== sol.length - 2 && i !== sol.length - 6);
  else if (st === "mid" || st === "expert" || st === "easy") { const f = st === "easy" ? 0.4 : 0.56; lamps = sol.filter((l, i) => i < sol.length * f || (st !== "easy" && br.has(k(l[0], l[1])))); }
  const at = new Map(lamps.map((l) => [k(l[0], l[1]), l])), lit = new Map();
  for (const [r, c, o] of lamps) { lit.set(k(r, c), 1); for (const q of o < 0 ? [0, 1, 2, 3] : O[o]) { let a = r + D[q][0], b = c + D[q][1]; while (a >= 0 && b >= 0 && a < d.h && b < d.w && !wall.has(k(a, b))) { const hit = at.get(k(a, b)); if (hit) break; lit.set(k(a, b), 1); a += D[q][0]; b += D[q][1]; } } }
  if (lamps.length && !win) for (const [r, c, n] of d.walls) if (n === 0) for (const [a, b] of D) { const q = k(r + a, c + b); if (!wall.has(q) && r + a >= 0 && c + b >= 0 && r + a < d.h && c + b < d.w && !at.has(q)) dots.push([r + a, c + b]); }
  const open = d.w * d.h - wall.size, dark = open - lit.size;
  let s = R(bx, by, bw, bh, 12, "#07090F", 'filter="url(#sh)"');
  const g = 1.6; let lights = "", walls = "", top = "";
  // the wave of a finish runs out from the middle of the board
  const mid = [d.h / 2, d.w / 2];
  for (let r = 0; r < d.h; r++) for (let c = 0; c < d.w; c++) {
    const q = k(r, c), x = X(c) + g / 2, y = Y(r) + g / 2, w = cw - g, h = ch - g;
    if (wall.has(q)) {
      const n = wall.get(q), have = D.filter(([a, b]) => at.has(k(r + a, c + b))).length, met = n >= 0 && have === n && (n > 0 || st !== "start");
      walls += R(x, y, w, h, 4, "#0A0C12") + R(x, y, w, h - 3.5, 4, "url(#wl)") + R(x + 0.6, y + 0.6, w - 1.2, h - 4.7, 3.6, "none", 'stroke="#8390AE" stroke-opacity=".55" stroke-width="1.1"');
      if (n >= 0) walls += TC(x + w / 2, y + (h - 3) / 2, n, { size: Math.min(25, cw * 0.56), w: 800, st: 110, fill: met ? "#FFC95C" : "#F4F7FF" });
      continue;
    }
    const on = lit.has(q), dd = Math.hypot((r - mid[0]) * 1.25, c - mid[1]);
    if (on) lights += R(x, y, w, h, 3, win && ph === 2 ? "url(#hot)" : win && ph === 3 ? "url(#warm)" : "url(#amb)");
    else {
      s += R(x, y, w, h, 3, loss ? (ph === 2 ? "#0B1022" : "#131A30") : "#141A2B") + R(x + 0.5, y + 0.5, w - 1, h - 1, 2.6, "none", `stroke="${loss && ph > 1 ? "#5870B8" : "#39435F"}" stroke-width="1"`);
      if (loss) { const a = [0, 0.5, 1, 0.55][ph]; s += R(x, y, w, h, 3, "url(#cold)", `opacity="${a}"`); }
    }
    if (br.has(q)) { const m = 4, z = Math.min(9, cw * 0.22), ink = on ? "#5A3200" : "#FFC95C"; top += P(`M${n1(x + m)} ${n1(y + m + z)}V${n1(y + m)}H${n1(x + m + z)}M${n1(x + w - m - z)} ${n1(y + m)}H${n1(x + w - m)}V${n1(y + m + z)}M${n1(x + w - m)} ${n1(y + h - m - z)}V${n1(y + h - m)}H${n1(x + w - m - z)}M${n1(x + m + z)} ${n1(y + h - m)}H${n1(x + m)}V${n1(y + h - m - z)}`, `fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`); }
  }
  for (const [r, c] of dots) top += Ci(X(c + 0.5), Y(r + 0.5), 3.2, lit.has(k(r, c)) ? "#8A5410" : "#8F9BBF");
  const rr = Math.min(cw * 0.3, 13);
  const lamp = (r, c, o, i) => {
    const x = X(c + 0.5), y = Y(r + 0.5); let t = "";
    if (o >= 0) {
      // hood on the two covered sides, an arrow out of each lit side
      const [v, h] = [O[o].includes(0) ? 1 : -1, O[o].includes(3) ? 1 : -1]; const q = rr + 3.2;
      t += P(`M${n1(x + h * q)} ${n1(y - v * q * 0.55)}V${n1(y + v * q * 0.45)}Q${n1(x + h * q)} ${n1(y + v * q)} ${n1(x + h * q * 0.45)} ${n1(y + v * q)}H${n1(x - h * q * 0.55)}`, 'fill="none" stroke="#1B2036" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"') + P(`M${n1(x + h * (q + 0.8))} ${n1(y - v * q * 0.5)}V${n1(y + v * q * 0.45)}Q${n1(x + h * (q + 0.8))} ${n1(y + v * (q + 0.8))} ${n1(x + h * q * 0.45)} ${n1(y + v * (q + 0.8))}H${n1(x - h * q * 0.5)}`, 'fill="none" stroke="#6E7BA6" stroke-width="1.4" stroke-linecap="round"');
      const ay = y - v * (ch / 2 - 7), ax = x - h * (cw / 2 - 5); t += P(`M${n1(x - 4.6)} ${n1(ay + v * 5)}L${n1(x)} ${n1(ay)}L${n1(x + 4.6)} ${n1(ay + v * 5)}`, 'fill="none" stroke="#5A3200" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"') + P(`M${n1(ax + h * 4.4)} ${n1(y - 4.6)}L${n1(ax)} ${n1(y)}L${n1(ax + h * 4.4)} ${n1(y + 4.6)}`, 'fill="none" stroke="#5A3200" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"');
    }
    const z = o >= 0 ? rr * 0.82 : rr;
    t += Ci(x, y + 1.6, z + 1, "#7A4300", 'opacity=".55"') + Ci(x, y, z, "url(#bulb)") + Ci(x, y, z, "none", 'stroke="#A9650F" stroke-width="1.4"') + `<ellipse cx="${n1(x - z * 0.28)}" cy="${n1(y - z * 0.4)}" rx="${n1(z * 0.36)}" ry="${n1(z * 0.22)}" fill="#fff" opacity=".95"/>`;
    return t;
  };
  s += lights + walls + top; lamps.forEach(([r, c, o], i) => (s += lamp(r, c, o, i)));
  if (win) {
    // last shadow goes, then every lamp flares together, then the whole floor holds a warm light with each lamp haloed
    if (ph === 1) { const l = lamps[lamps.length - 2]; const x = X(l[1] + 0.5), y = Y(l[0] + 0.5); s += glow(x, y, 120, "#FFE9A8", 0.9) + Ci(x, y, 56, "none", 'stroke="#FFF8DC" stroke-width="3" opacity=".9"') + Ci(x, y, 92, "none", 'stroke="#FFF1B8" stroke-width="2" opacity=".5"') + Ci(x, y, rr, "#FFFFFF"); }
    if (ph === 2) for (const [r, c] of lamps) { const x = X(c + 0.5), y = Y(r + 0.5); s += glow(x, y, 58, "#FFF3C4", 1); for (let a = 0; a < 8; a++) { const t = (a * Math.PI) / 4, q0 = rr + 4, q1 = rr + (a % 2 ? 11 : 19); s += `<line x1="${n1(x + Math.cos(t) * q0)}" y1="${n1(y + Math.sin(t) * q0)}" x2="${n1(x + Math.cos(t) * q1)}" y2="${n1(y + Math.sin(t) * q1)}" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>`; } s += Ci(x, y, rr, "#FFFFFF"); }
    if (ph === 3) for (const [r, c] of lamps) s += glow(X(c + 0.5), Y(r + 0.5), 34, "#FFF3C4", 0.85);
  }
  if (loss) {
    // the squares no lamp reaches turn cold; the lamps that were right keep burning
    const r0 = rnd(9); for (let r = 0; r < d.h; r++) for (let c = 0; c < d.w; c++) { const q = k(r, c); if (wall.has(q) || lit.has(q)) continue; const x = X(c + 0.5), y = Y(r + 0.5);
      if (ph === 1) s += Ci(x, y, 3 + 4 * r0(), "#8FB2FF", 'opacity=".5" filter="url(#b3)"');
      if (ph === 2) { s += glow(x, y, cw * 1.25, "#6F9BFF", 0.85); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3, l = cw * 0.36; s += P(`M${n1(x)} ${n1(y)}l${n1(Math.cos(a) * l)} ${n1(Math.sin(a) * l)}m${n1(-Math.cos(a) * l * 0.36)} ${n1(-Math.sin(a) * l * 0.36)}l${n1(Math.cos(a + 0.9) * l * 0.32)} ${n1(Math.sin(a + 0.9) * l * 0.32)}m${n1(-Math.cos(a + 0.9) * l * 0.32)} ${n1(-Math.sin(a + 0.9) * l * 0.32)}l${n1(Math.cos(a - 0.9) * l * 0.32)} ${n1(Math.sin(a - 0.9) * l * 0.32)}`, 'fill="none" stroke="#DCE8FF" stroke-width="1.8" stroke-linecap="round"'); } }
      if (ph === 3) for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3, l = cw * 0.3; s += `<line x1="${n1(x)}" y1="${n1(y)}" x2="${n1(x + Math.cos(a) * l)}" y2="${n1(y + Math.sin(a) * l)}" stroke="#A9C2FF" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`; } }
    if (ph === 2) for (const [r, c] of lamps) s += glow(X(c + 0.5), Y(r + 0.5), 30, "#FFE9A8", 0.8);
  }
  const moon = P("M3.6 -5.6A5.8 5.8 0 1 0 5.6 2.6A4.8 4.8 0 0 1 3.6 -5.6z", 'fill="#A9BBE6"');
  s += pill(L.cx, L.pillY, [{ icon: moon }, { t: String(dark), b: 1 }, { t: "dark" }]).s + undoReset(L, { off: st === "start" });
  return { frac: { start: 0.97, mid: 0.52, easy: 0.75, expert: 0.6 }[st] ?? (win ? 0.36 : 0), body: s, defs: lin("wl", [[0, "#4A536C"], [0.12, "#39415A"], [1, "#262C40"]]) + lin("amb", [[0, "#FFC75A"], [1, "#F3A62F"]]) + lin("hot", [[0, "#FFF6CF"], [1, "#FFDD82"]]) + lin("warm", [[0, "#FFD676"], [1, "#FFBE4C"]]) + rad("cold", [[0, "#6E93FF", 0.6], [1, "#24367A", 0.35]]) + rad("bulb", [[0, "#FFFFFF"], [0.45, "#FFF2B8"], [1, "#FFD257"]], 'cx=".42" cy=".36"') + glowDefs("#FFE9A8", "#FFF3C4", "#6F9BFF") };
}
