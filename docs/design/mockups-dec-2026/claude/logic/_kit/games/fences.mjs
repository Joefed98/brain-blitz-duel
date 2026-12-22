import { layout, T, TC, R, Ci, P, G, lin, rad, glow, glowDefs, undoReset, bolt, sparks, rnd, n1, C } from "../kit.mjs";
const ends = ([k, r, c]) => (k === "h" ? [[r, c], [r, c + 1]] : [[r, c], [r + 1, c]]);
const key = (e) => e.join(",");
function ordered(loop) { const adj = {}; for (const e of loop) for (const p of ends(e)) (adj[p] ??= []).push(e); const out = [loop[0]]; const seen = new Set([key(loop[0])]); let at = ends(loop[0])[1]; while (out.length < loop.length) { const e = adj[at].find((x) => !seen.has(key(x))); if (!e) break; out.push(e); seen.add(key(e)); const [a, b] = ends(e); at = String(a) === String(at) ? b : a; } return out; }
const TAGS = [{ c: "#FF7DB6", d: "#5B1238", s: "dia" }, { c: "#5CC8FF", d: "#0C3552", s: "dot" }, { c: "#FFC94D", d: "#4A3205", s: "opp" }];
export function draw({ st, lv, W, H, d }) {
  const L = layout(W, H), n = d.n, pad = 12, bx = 7, bw = W - 14, cw = (bw - pad * 2) / n;
  const room = L.bottom - L.top - 2, ch = Math.min((room - pad * 2) / n, cw * (n === 5 ? 1.5 : n === 6 ? 1.68 : 1.82));
  const bh = ch * n + pad * 2, by = L.top + (L.bottom - L.top - bh) / 2;
  const X = (c) => bx + pad + c * cw, Y = (r) => by + pad + r * ch; const pt = ([r, c]) => [X(c), Y(r)];
  const loop = ordered(d.loop), inLoop = new Set(loop.map(key)), all = [];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) all.push(["h", r, c]);
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) all.push(["v", r, c]);
  const N = loop.length, win = st.startsWith("win"), loss = st.startsWith("loss"), ph = +st.slice(-1) || 0;
  let on = [], not = [];
  if (win) on = loop; else if (loss) on = [...loop.slice(0, Math.round(N * 0.66)), ...loop.slice(Math.round(N * 0.78), Math.round(N * 0.9))];
  else if (st === "mid") on = [...loop.slice(0, Math.round(N * 0.42)), ...loop.slice(Math.round(N * 0.58), Math.round(N * 0.7))];
  else if (st === "expert") on = [...loop.slice(4, 15), ...loop.slice(26, 32)]; else if (st === "easy") on = loop.slice(0, 5);
  const onS = new Set(on.map(key)); const around = (r, c) => [["h", r, c], ["h", r + 1, c], ["v", r, c], ["v", r, c + 1]];
  if (st !== "start" && !win) for (const [r, c, v] of d.clues) { const a = around(r, c); if (v === 0 || a.filter((e) => onS.has(key(e))).length === v) for (const e of a) if (!inLoop.has(key(e)) && (v === 0 || (r + c) % 2)) not.push(e); }
  const notS = new Set(not.map(key));
  const line = (es, w, col, e = "") => es.map((x) => { const [a, b] = ends(x).map(pt); return `<line x1="${n1(a[0])}" y1="${n1(a[1])}" x2="${n1(b[0])}" y2="${n1(b[1])}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" ${e}/>`; }).join("");
  const wire = (es, hot = 0) => G('style="mix-blend-mode:screen"', line(es, 13, hot ? "#39F0D2" : "#1FC9AE", `opacity="${hot ? 0.5 : 0.24}" filter="url(#b3)"`)) + line(es, 7.5, "#0E7F70") + line(es, 6, hot ? "#7CFBE6" : "#2FD6BE") + line(es, 2.2, "#F2FFFC");
  // inside of the loop, by crossing count
  const inside = (r, c) => { let k = 0; for (let x = 0; x <= c; x++) if (inLoop.has(key(["v", r, x]))) k++; return k % 2 === 1; };
  let s = R(bx, by, bw, bh, 14, "url(#brd)", 'filter="url(#sh)"') + R(bx + 0.75, by + 0.75, bw - 1.5, bh - 1.5, 13.4, "none", 'stroke="#33416E" stroke-width="1.5" stroke-opacity=".8"');
  // finish light under the lines
  const cxy = [X(n / 2), Y(n / 2)];
  if (win) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (inside(r, c)) { const a = [0, 0.16, 0.96, 0.6][ph]; s += R(X(c) - 0.4, Y(r) - 0.4, cw + 0.8, ch + 0.8, 0, ph === 2 ? "url(#hot)" : "url(#lit)", `opacity="${n1(a)}"`); }
  for (let i = 0; i <= n; i++) s += `<path d="M${n1(X(0))} ${n1(Y(i))}H${n1(X(n))}M${n1(X(i))} ${n1(Y(0))}V${n1(Y(n))}" stroke="#7C93D8" stroke-opacity=".2" stroke-width="1"/>`;
  for (const e of not) { const [a, b] = ends(e).map(pt), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (d.tags.some((t) => key(t.a) === key(e) || key(t.b) === key(e))) continue; s += P(`M${n1(x - 4)} ${n1(y - 4)}l8 8m0-8l-8 8`, 'stroke="#8C9CCB" stroke-width="1.9" stroke-linecap="round"'); }
  const third = Math.round(N / 3);
  if (win && ph === 1) s += wire(on) + wire([...loop.slice(0, third), ...loop.slice(-third)], 1); else s += wire(on, win && ph === 2);
  if (win && ph === 2) s += G('style="mix-blend-mode:screen"', line(on, 26, "#53FFE3", 'opacity=".45" filter="url(#b14)"'));
  // dots
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) s += Ci(X(c), Y(r) + 0.8, 4.6, "#000", 'opacity=".5"') + Ci(X(c), Y(r), n > 6 ? 3.8 : 4.4, "url(#dot)");
  // paired tags: solid on a line, struck through when ruled out, open while undecided; the opposite pair's two halves complete each other
  let ti = 0; const opened = [];
  for (const t of d.tags) {
    const st0 = t.opp ? TAGS[2] : TAGS[ti++]; [t.a, t.b].forEach((e, half) => {
      const [a, b] = ends(e).map(pt), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, used = onS.has(key(e)), out = notS.has(key(e)) || (win && !used); const q = n > 6 ? 9.5 : 11.5;
      const sel = st === "mid" && ti === 1 && !t.opp; // both halves of the touched pair light up
      if (sel) s += Ci(x, y, q + 7, st0.c, 'opacity=".28" filter="url(#b3)"') + Ci(x, y, q + 4.5, "none", `stroke="${st0.c}" stroke-width="2"`);
      s += Ci(x, y + 1.5, q + 1, "#000", 'opacity=".5"') + Ci(x, y, q, used ? st0.c : "#10182F", `stroke="${st0.c}" stroke-width="2"`);
      const ink = used ? st0.d : st0.c, z = q * 0.46;
      s += st0.s === "dia" ? P(`M${n1(x)} ${n1(y - z * 1.25)}l${n1(z * 1.1)} ${n1(z * 1.25)}l${n1(-z * 1.1)} ${n1(z * 1.25)}l${n1(-z * 1.1)} ${n1(-z * 1.25)}z`, `fill="${ink}"`) : st0.s === "dot" ? Ci(x, y, z, ink) : P(half ? `M${n1(x)} ${n1(y - z * 1.2)}a${n1(z * 1.2)} ${n1(z * 1.2)} 0 0 1 0 ${n1(z * 2.4)}z` : `M${n1(x)} ${n1(y - z * 1.2)}a${n1(z * 1.2)} ${n1(z * 1.2)} 0 0 0 0 ${n1(z * 2.4)}z`, `fill="${ink}"`);
      if (out) s += `<path d="M${n1(x - q * 0.72)} ${n1(y + q * 0.72)}L${n1(x + q * 0.72)} ${n1(y - q * 0.72)}" stroke="#10182F" stroke-width="4.4"/><path d="M${n1(x - q * 0.72)} ${n1(y + q * 0.72)}L${n1(x + q * 0.72)} ${n1(y - q * 0.72)}" stroke="${st0.c}" stroke-width="2"/>`;
    });
  }
  if (win) {
    const p0 = pt(ends(loop[0])[0]), hA = pt(ends(loop[third])[0]), hB = pt(ends(loop[N - third])[1]);
    if (ph === 1) { for (const h of [hA, hB]) s += glow(...h, 46, "#7CFBE6", 1) + glow(...h, 18, "#FFFFFF", 1) + Ci(...h, 5, "#fff"); s += glow(...p0, 60, "#7CFBE6", 0.7) + sparks(...p0, 14, 12, 34, 4, "#D9FFF7", 2); }
    if (ph === 2) { s += glow(...cxy, bw * 0.62, "#7CFBE6", 0.55); for (const e of loop) { const q = pt(ends(e)[0]); s += glow(...q, 17, "#D9FFF7", 0.95); } }
    if (ph === 3) for (const e of loop) { const q = pt(ends(e)[0]); s += glow(...q, 11, "#7CFBE6", 0.8) + Ci(...q, 3.2, "#F2FFFC"); }
  }
  if (loss) {
    // the current runs to every open end and jumps for the next pin
    const deg = {}; for (const e of on) for (const p of ends(e)) deg[p] = (deg[p] ?? 0) + 1;
    const open = Object.keys(deg).filter((k) => deg[k] === 1).map((k) => k.split(",").map(Number)); let j = 3;
    for (const o of open) { const [x, y] = pt(o); const mid = [(X(n / 2) - x) * 0.0, 0];
      const outE = loop.find((e) => !onS.has(key(e)) && ends(e).some((p) => String(p) === String(o))); const to = outE ? pt(ends(outE).find((p) => String(p) !== String(o))) : [x + 30, y]; const dx = to[0] - x, dy = to[1] - y; j += 5;
      if (ph === 1) s += glow(x, y, 34, "#7CFBE6", 1) + glow(x, y, 14, "#FFFFFF", 1) + P(bolt(x, y, x + dx * 0.35, y + dy * 0.35, j, 5, 4), 'stroke="#DFFFF8" stroke-width="2" fill="none"');
      if (ph === 2) { s += glow(x + dx * 0.4, y + dy * 0.4, 62, "#FF7A6B", 0.95) + glow(x, y, 30, "#FFE2B8", 1); for (let q = 0; q < 4; q++) s += P(bolt(x, y, x + dx * (0.95 - q * 0.12) + (q - 1.5) * 9 * (dy ? 1 : 0.2), y + dy * (0.95 - q * 0.12) + (q - 1.5) * 9 * (dx ? 1 : 0.2), j + q * 17, 8), `stroke="${q ? "#FFB08A" : "#FFFFFF"}" stroke-width="${q ? 1.6 : 2.8}" fill="none" stroke-linejoin="round"`); s += sparks(x + dx * 0.5, y + dy * 0.5, 16, 8, 40, j, "#FFD9A8", 2); }
      if (ph === 3) s += glow(x, y, 20, "#FF6A4A", 0.95) + Ci(x, y, 5.4, "#3A1510") + Ci(x, y, 3.6, "#FF8A5C") + P(`M${n1(x)} ${n1(y - 7)}c-5 -7 5 -11 0 -19c-4 -7 4 -10 1 -16`, 'stroke="#B9C6E6" stroke-opacity=".35" stroke-width="2.6" fill="none" stroke-linecap="round" filter="url(#b1)"'); }
  }
  for (const [r, c, v] of d.clues) {
    const k = around(r, c).filter((e) => onS.has(key(e))).length, met = st !== "start" && k === v && (v > 0 || around(r, c).some((e) => notS.has(key(e))) || win);
    const size = Math.min(34, cw * 0.54); const bright = win && ph > 1 && inside(r, c);
    s += TC(X(c + 0.5), Y(r + 0.5), v, { size, w: 800, st: 112, fill: bright ? (ph === 2 ? "#06332C" : "#FFFFFF") : met ? C.gold : "#F2F5FF" });
  }
  s += undoReset(L, { off: st === "start" });
  return { frac: { start: 0.97, mid: 0.55, easy: 0.8, expert: 0.62 }[st] ?? (win ? 0.38 : 0), body: s, defs: lin("brd", [[0, "#111A36"], [1, "#070B19"]]) + rad("dot", [[0, "#FFFFFF"], [0.4, "#C2CBE0"], [1, "#6E7A99"]], 'cx=".35" cy=".3"') + `<linearGradient id="lit" gradientUnits="userSpaceOnUse" x1="0" y1="${by}" x2="0" y2="${by + bh}"><stop offset="0" stop-color="#23B49E"/><stop offset="1" stop-color="#0D5560"/></linearGradient><radialGradient id="hot" gradientUnits="userSpaceOnUse" cx="${cxy[0]}" cy="${cxy[1]}" r="${bh * 0.55}"><stop offset="0" stop-color="#E9FFF9"/><stop offset=".55" stop-color="#7CF3DD"/><stop offset="1" stop-color="#2CC4AE"/></radialGradient>` + glowDefs("#7CFBE6", "#FFFFFF", "#D9FFF7", "#FF7A6B", "#FFE2B8", "#FF6A4A") };
}
