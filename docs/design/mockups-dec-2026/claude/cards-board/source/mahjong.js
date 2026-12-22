/* Mahjong Solitaire: tall blocks with felt between them; what can be taken is in full light, what is held lies in soft shadow. */
$("screen").insertAdjacentHTML("afterbegin", MJ_DEFS);
const G = (() => {
  const lx = TALL ? 4.5 : 4, ly = TALL ? 8 : 5.5, btnY = H - 12 - 44, top = 60, foot = btnY - 9;
  // Six across, eight down. A tile one layer up stands one thickness up and to the left.
  const px = (W - 9 - lx) / 6, w = px - 6, gy = TALL ? 7.5 : 3.5, py = (foot - top - ly + gy) / 8, h = py - gy;
  return { w, h, lx, ly, px, py, btnY, ox: 4, oy: top };
})();
const pos = (i) => { const s = S.slots[i]; return [G.ox + (s.x2 / 2) * G.px - s.z * G.lx, G.oy + (s.y2 / 2) * G.py - s.z * G.ly]; };
const depth = (i) => { const s = S.slots[i]; return 100 + s.z * 400 + s.y2 * 12 + s.x2; };
const KEYS_OF = new Set(S.keys.flat());
const tile = (i, face, o = {}) => { const [x, y] = pos(i); return { kind: "tile", i, face, key: KEYS_OF.has(i), x, y, w: G.w, h: G.h, lx: G.lx, ly: G.ly, z: depth(i), ...o }; };
const buttons = () => [button("undo", "Undo", 10, 66, G.btnY), button("reset", "Reset", W - 76, 66, G.btnY)];
function table(p, look = () => ({})) {
  const out = p.face.flatMap((f, i) => (f < 0 ? [] : [tile(i, f, { sh: p.free[i] ? 0 : 1, tap: p.free[i] ? "free tile" : "", ...look(i) })]));
  if (p.down) for (const row of S.bridges) {
    const a = pos(row[0]), e = pos(row[row.length - 1]), t = TALL ? 7 : 6;
    out.push(box("fill", railMarkup(e[0] + G.w - a[0] + 2, t), a[0] - 1, a[1] - t / 2 - 1, e[0] + G.w - a[0] + 2, t, depth(row[2]) + 5));
  }
  return [...out, ...buttons()];
}
/** What is free on a board: nothing on top, and one long side open. */
const free = (f, i) => { const a = S.slots[i]; let l = 0, r = 0; for (let j = 0; j < f.length; j++) { if (f[j] < 0 || j === i) continue; const b = S.slots[j], dx = b.x2 - a.x2, near = Math.abs(b.y2 - a.y2) < 2; if (b.z > a.z && Math.abs(dx) < 2 && near) return 0; if (b.z === a.z && near) { if (dx === -2) l = 1; if (dx === 2) r = 1; } } return l && r ? 0 : 1; };
/** A pair on its way: both lifted, drawing together half-way between their places. */
function meet(pair, face, p, o = {}) {
  const [a, b] = pair.map((i) => tile(i, face, { sh: 0 })).sort((u, v) => u.x - v.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  return [a, b].map((s, k) => ({ ...s, x: lerp(s.x, mx + (k ? 0.5 : -0.5) * (s.w + 6), io(p)), y: lerp(s.y, my, io(p)), z: 7000 + k, lf: 1, gl: 1, r: (k ? 1 : -1) * 5 * Math.sin(Math.PI * p), ...o }));
}
const CX = W / 2, CY = 52 + (G.btnY - 52) * 0.47;
/** The final pair together in the middle, larger than on the stack. */
const last = (gap, sc, o = {}) => [0, 1].map((k) => ({ ...tile(S.last[k], S.lastFace, { sh: 0, gl: 1, key: false }), x: CX - G.w / 2 + (k ? 0.5 : -0.5) * (G.w * sc + gap), y: CY - G.h / 2, sc, z: 7000 + k, ...o }));
/** Light bursting over the felt: a white heart, a halo of hair-fine rays, a warm pool. */
function burst(reach) {
  let a = 5; const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  const at = (r, q) => `${n1(CX + Math.cos(q) * r)} ${n1(CY + Math.sin(q) * r)}`;
  const ray = (R, d, o) => { const t = rnd() * 2 * Math.PI; return `<path d="M${at(30, t - d * 2)}L${at(R, t)}L${at(30, t + d * 2)}Z" opacity="${n1(o)}"/>`; };
  const soft = Array.from({ length: 34 }, () => ray(reach * (0.7 + rnd() * 0.6), 0.03 + rnd() * 0.05, 0.16 + rnd() * 0.26)).join(""), fine = Array.from({ length: 90 }, () => ray(reach * (0.55 + rnd() * 0.75), 0.006 + rnd() * 0.012, 0.35 + rnd() * 0.6)).join("");
  return box("fill", `<svg width="${W}" height="${H}" style="mix-blend-mode:screen"><defs>
    <radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${reach * 1.2}"><stop offset="0" stop-color="#FFF9E4"/><stop offset=".35" stop-color="#FFE0A0"/><stop offset=".7" stop-color="#FFB850" stop-opacity=".7"/><stop offset="1" stop-color="#FFA030" stop-opacity="0"/></radialGradient>
    <radialGradient id="heart" gradientUnits="userSpaceOnUse" cx="${CX}" cy="${CY}" r="${reach}"><stop offset="0" stop-color="#FFFDF2"/><stop offset=".22" stop-color="#FFEBB8" stop-opacity=".95"/><stop offset=".42" stop-color="#FFC264" stop-opacity=".5"/><stop offset=".7" stop-color="#FF9A30" stop-opacity=".16"/><stop offset="1" stop-color="#FF9A30" stop-opacity="0"/></radialGradient>
    <filter id="rs" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter><filter id="rf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".7"/></filter></defs>
    <circle cx="${CX}" cy="${CY}" r="${reach}" fill="url(#heart)"/><g fill="url(#ray)"><g filter="url(#rs)">${soft}</g><g filter="url(#rf)">${fine}</g></g></svg>`, 0, 0, W, H, 6);
}
/** Where the stack stood, the light leaves gold in the pressed felt: brightest near the pair. */
const prints = (reach, power) => S.footprint.map((s) => {
  const x = G.ox + (s.x2 / 2) * G.px, y = G.oy + (s.y2 / 2) * G.py, a = clamp(1.25 - Math.hypot(x + G.w / 2 - CX, y + G.h / 2 - CY) / reach, 0.16) * power;
  return box("fill", "", x, y, G.w, G.h, 7, { op: power < 0.8 ? n1(Math.min(1, a)) : 1, css: `${power < 0.8 ? "" : `filter:brightness(${n1(clamp(a, 0.86, 1.08))});`}border-radius:${n1(G.w * 0.1)}px;background:linear-gradient(150deg,#FBE6AE,#DDAE57 45%,#BE8A3A 72%,#EFC878);box-shadow:inset 0 0 0 1px rgba(255,244,206,.75),0 0 12px rgba(255,190,84,.35)` });
});
window.scene = (st) => {
  if (st === "start") return { list: table(S.start), score: S.start.score, time: 1 };
  // Mid-play: one keystone held, its partner lights, and so does what the pair would set free.
  if (st === "mid") { const p = S.mid, next = S.loss[1], key = new Set(p.take); return { list: table(p, (i) => (key.has(i) ? { gl: 1, lf: i === p.take[0] ? 0.5 : 0 } : !p.free[i] && next.face[i] >= 0 && next.free[i] ? { gl: 0.55, sh: 0.3 } : {})), score: p.score, time: 0.63 }; }
  const n = +st.slice(-1);
  if (st[0] === "w") {
    if (n === 1) {
      // The last pairs clear, two in the air at once.
      const k = 5, face = S.loss[3].face.slice(), pairs = S.orderFrom + k, a = S.order[k], b = S.order[k + 1], fa = face[a[0]], fb = face[b[0]];
      S.order.slice(0, k + 2).forEach((q) => q.forEach((i) => (face[i] = -1)));
      const list = table({ face, free: face.map((_, i) => free(face, i)), down: 0 });
      return { list: [...list, ...meet(b, fb, 0.12), ...meet(a, fa, 0.86)], score: Math.floor((160 * pairs) / 36), time: 0.4 };
    }
    // The final pair has lifted and met: light breaks across the felt, then rests on every place the stack stood.
    if (n === 2) return { list: [burst(TALL ? 340 : 290), ...prints(210, 0.7), ...last(-1, 1.45, { lf: 1 }), box("glow", "", CX - 150, CY - 150, 300, 300, 7100, { css: "background:radial-gradient(closest-side,rgba(255,255,246,.98),rgba(255,240,196,.62) 22%,rgba(255,214,124,.20) 52%,rgba(255,206,110,0))" }), ...buttons()], score: 200, time: 0.3 };
    return { list: [glow(CX, CY, TALL ? 300 : 260, 0.5, 5), ...prints(TALL ? 420 : 340, 0.9), ...last(5, 1.45, { lf: 0.3 }), ...buttons()], score: 200, time: 0.3 };
  }
  // Loss, the clock: the stack turns to its backs from the outside in; the pair that could still be played stays lit.
  const p = S.loss[3], miss = new Set(S.missed), away = (i) => { const [x, y] = pos(i); return Math.hypot((x + G.w / 2 - W / 2) / W, (y + G.h / 2 - (G.oy + 4 * G.py)) / (H * 0.62)); };
  const order = p.face.map((f, i) => i).filter((i) => p.face[i] >= 0 && !miss.has(i)).sort((a, b) => away(b) - away(a)), at = [0.16, 0.6, 1.4][n - 1] * order.length;
  return { list: table(p, (i) => { if (miss.has(i)) return { sh: 0, gl: [0, 0.6, 1][n - 1], lf: [0, 0.2, 0.45][n - 1], z: depth(i) + (n > 1 ? 3000 : 0) }; const f = clamp((at - order.indexOf(i)) / 5); return { f, sh: f > 0.5 ? 0.12 : p.free[i] ? 0 : 1 }; }), score: p.score, time: 0 };
};
