// Blockzone: today's cabinet and blocks, lit further, with the well as large as the phone allows.
import { banked, bloom, clamp, css, edgeLight, glow, lerp, mix, neon, piece, rng, shock, stars, trail } from "./kit.js";
// Today's own block colours (src/lib/arcade/blockfall.renderer.ts, BF_COLOURS).
const COL = { I: ["#FF4FD8", "#4A0B40"], O: ["#A6FF3A", "#2A4A08"], T: ["#FFB02E", "#4E3006"], S: ["#36E2F5", "#08343D"], Z: ["#FF5A5A", "#4E0E0E"], J: ["#A57CFF", "#25135A"], L: ["#FFFFFF", "#6C7896"], G: ["#FFD23A", "#6A3A04"], X: ["#8793B8", "#1C2238"], R: ["#FF3B5C", "#4A0618"] };
const SHAPE = { I: [[0, 0], [1, 0], [2, 0], [3, 0]], O: [[0, 0], [1, 0], [0, 1], [1, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };

function block(c, x, y, s, t, { lit = 0, a = 1 } = {}) {
  const [rim, core] = COL[t]; c.save(); c.globalAlpha = a; c.translate(x, y);
  const p = s * 0.05, q = s - 2 * p, b = s * 0.17;
  c.fillStyle = css(mix(core, "#04020C", 0.55)); c.fillRect(p * 0.3, p * 0.3, s - p * 0.6, s - p * 0.6);
  const f = c.createLinearGradient(0, p, 0, s - p); f.addColorStop(0, css(mix(rim, "#FFFFFF", 0.26 + lit * 0.4))); f.addColorStop(0.5, css(mix(rim, "#FFFFFF", lit * 0.35))); f.addColorStop(1, css(mix(rim, core, 0.42 - lit * 0.3))); c.fillStyle = f; c.fillRect(p, p, q, q);
  // the bevel: a lit top and left, a deep right and foot
  const quad = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([i, j], k) => (k ? c.lineTo(i, j) : c.moveTo(i, j))); c.fill(); }, e = p, z = s - p;
  quad([[e, e], [z, e], [z - b, e + b], [e + b, e + b]], "rgba(255,255,255,.62)"); quad([[e, e], [e + b, e + b], [e + b, z - b], [e, z]], "rgba(255,255,255,.3)");
  quad([[z, e], [z, z], [z - b, z - b], [z - b, e + b]], css(core, 0.5)); quad([[e, z], [z, z], [z - b, z - b], [e + b, z - b]], css(core, 0.74));
  // the gem set in the middle, lit from inside
  const m = s * 0.29, n = s - 2 * m, g = c.createRadialGradient(s * 0.42, s * 0.4, 0, s / 2, s / 2, n * 0.8); g.addColorStop(0, css(mix(rim, "#FFFFFF", 0.92))); g.addColorStop(0.45, css(mix(rim, "#FFFFFF", 0.4))); g.addColorStop(1, css(mix(rim, core, 0.18)));
  c.fillStyle = g; c.beginPath(); c.roundRect(m, m, n, n, s * 0.05); c.fill(); c.strokeStyle = css(core, 0.42); c.lineWidth = Math.max(0.8, s * 0.028); c.stroke();
  c.fillStyle = "rgba(255,255,255,.95)"; c.fillRect(p + s * 0.05, p + s * 0.05, s * 0.26, s * 0.055); c.fillRect(p + s * 0.05, p + s * 0.05, s * 0.055, s * 0.17);
  c.restore();
}
const lightOf = (c, x, y, s, t, a) => glow(c, x + s / 2, y + s / 2, s * 1.25, COL[t][0], a);

function layout(W, H) {
  if (H > 700) { const s = 37, x = (W - 370) / 2, y = H - 740 - 5; return { s, x, y, w: 370, h: 740, top: true, W, H }; }
  const s = 30, x = 6, y = (H - 600) / 2; return { s, x, y, w: 300, h: 600, top: false, W, H };
}
function room(c, L, { warm = null } = {}) {
  const { W, H } = L, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#070A24"); g.addColorStop(0.55, "#0C0B34"); g.addColorStop(1, "#1A0B3C"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  stars(c, W, H, 80, 5, undefined, 0.7);
}
function well(c, L, { col = "#36E2F5", power = 1, floor = "#8A2AE0" } = {}) {
  const { s, x, y, w, h } = L, g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, "#050B1E"); g.addColorStop(0.6, "#080A2C"); g.addColorStop(1, "#160A3C"); c.fillStyle = g; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); stars(c, L.W, L.H, 80, 31, undefined, 0.6);
  glow(c, x + w * 0.2, y + h * 0.28, w * 0.7, "#1F6CE0", 0.24); glow(c, x + w * 0.9, y + h * 0.5, w * 0.7, "#9A2AD8", 0.22); glow(c, x + w / 2, y + h, w * 0.95, floor, 0.5, 0.6);
  c.strokeStyle = "rgba(130,190,255,.1)"; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 10; i++) { c.moveTo(x + i * s, y); c.lineTo(x + i * s, y + h); } for (let j = 1; j < 20; j++) { c.moveTo(x, y + j * s); c.lineTo(x + w, y + j * s); } c.stroke();
  c.restore(); frame(c, L, col, power);
}
function frame(c, L, col, power = 1) { neon(c, (p) => { p.moveTo(L.x - 2, L.y - 1); p.lineTo(L.x - 2, L.y + L.h + 1); p.lineTo(L.x + L.w + 2, L.y + L.h + 1); p.lineTo(L.x + L.w + 2, L.y - 1); }, col, 3 + power, { a: Math.min(1, power), bloom: power }); }
const at = (L, i, j) => [L.x + i * L.s, L.y + j * L.s];
/** The stack: rows from the bottom, "." for empty. */
function stack(c, L, rows, o = {}) {
  const n = rows.length;
  rows.forEach((r, k) => [...r].forEach((t, i) => { if (t === ".") return; const [x, y] = at(L, i, 20 - n + k); lightOf(c, x, y, L.s, o.tone?.(i, 20 - n + k, t) ?? t, o.glow ?? 0.16); }));
  rows.forEach((r, k) => [...r].forEach((t, i) => { if (t === ".") return; const j = 20 - n + k, [x, y] = at(L, i, j), q = o.tone?.(i, j, t) ?? t; block(c, x, y, L.s, q, { lit: o.lit?.(i, j) ?? 0 }); }));
}
function falling(c, L, t, i0, j0, { ghost = null, trailTo = 5 } = {}) {
  const cells = SHAPE[t], col = COL[t][0], s = L.s;
  if (ghost !== null) for (const [i, j] of cells) { const [x, y] = at(L, i + i0, j + ghost); c.fillStyle = css(col, 0.2); c.fillRect(x + 1, y + 1, s - 2, s - 2); c.strokeStyle = css(mix(col, "#FFFFFF", 0.3), 0.95); c.lineWidth = 2; c.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5); }
  for (const i of new Set(cells.map((q) => q[0]))) { const top = Math.min(...cells.filter((q) => q[0] === i).map((q) => q[1])), [x, y] = at(L, i + i0, j0 + top), h = s * trailTo, g = c.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, css(col, 0)); g.addColorStop(1, css(col, 0.34)); c.save(); c.beginPath(); c.rect(L.x, L.y, L.w, L.h); c.clip(); c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(x + 3, y - h, s - 6, h); c.restore(); }
  for (const [i, j] of cells) { const [x, y] = at(L, i + i0, j + j0); lightOf(c, x, y, s, t, 0.5); } for (const [i, j] of cells) { const [x, y] = at(L, i + i0, j + j0); block(c, x, y, s, t, { lit: 0.15 }); }
}
function mini(c, t, cx, cy, s, a = 1) { const q = SHAPE[t], w = Math.max(...q.map((p) => p[0])) + 1, h = Math.max(...q.map((p) => p[1])) + 1; glow(c, cx, cy, s * 2.8, COL[t][0], 0.42 * a); for (const [i, j] of q) block(c, cx + (i - w / 2) * s, cy + (j - h / 2) * s, s, t, { a }); }
/** The next three and the held piece: small lit pieces, no words. Hold is the framed one. */
function trays(c, L, next, hold, a = 1) {
  if (L.top) {
    const y = (L.y - 4) / 2 + 1, box = 60; c.fillStyle = "rgba(10,14,52,.85)"; c.beginPath(); c.roundRect(L.x, y - 18, box, 36, 9); c.fill(); neon(c, (p) => p.roundRect(L.x, y - 18, box, 36, 9), "#A57CFF", 1.7, { a: a, core: null }); if (hold) mini(c, hold, L.x + box / 2, y, 12, a);
    [[L.x + L.w - 34, 14, 1], [L.x + L.w - 98, 11.5, 0.88], [L.x + L.w - 150, 10, 0.68]].forEach(([x, s, k], i) => mini(c, next[i], x, y, s, k * a));
  } else {
    const x = L.x + L.w + (L.W - L.x - L.w) / 2 + 1; [[L.y + 34, 14.5, 1], [L.y + 96, 12.5, 0.88], [L.y + 150, 11, 0.7]].forEach(([y, s, k], i) => mini(c, next[i], x, y, s, k * a));
    const y = L.y + L.h - 32; c.fillStyle = "rgba(10,14,52,.85)"; c.beginPath(); c.roundRect(x - 28, y - 28, 56, 56, 10); c.fill(); neon(c, (p) => p.roundRect(x - 28, y - 28, 56, 56, 10), "#A57CFF", 1.7, { a, core: null }); if (hold) mini(c, hold, x, y, 13, a);
  }
}
const FIRST = ["....LL....", "JJ..LZZ.SS", "JOOTLIZZSS", "JOOTTIOOTL", "IIIITIOOLL"];
const MID = ["I....SS..Z", "IJJ..LSS.Z", "IJTT.LLOOT", "ZJTSS.LOOT", "ZZTOSSJJTT", "OOZOOLLJII", ".OOZZTLJII", "IJJSTTTLSS", "OOJSSZZLLS", "OOJ.STZZLI"];
const END = ["..S.....J.", ".SSL..ZZJ.", "OOSLL.TZZJ", "OO.LTTTIIO", "JJJZZ.SSOO"];
const LAST = ["...J..L...", "..JJ.LLZ..", "S.JTTLZZOO", "SSITTTZIOO", "LSI.OOSSJJ", "LLIZOOZSSJ", "TTIZZJZZ.J", "OTTSZJJTTT", "OOLSSIJOTL", "ZOLLSIOOLL", "ZZ.TTISSJJ", "IZOOTILSSJ", "IJOOZTLL.J", "IJJ.ZZTTSS", "ILJSSZOTTS", "LLSSOOO.TZ", "JJJTOOIIZZ", "ZJTTTLLIZ."];
// A full row would have cleared: every standing row keeps a gap.
for (const [k, rows] of [FIRST, MID, END, LAST].entries()) rows.forEach((r, i) => { if (!r.includes(".")) { const h = [8, 3, 6, 1, 7, 2, 5, 0, 4, 9][(i * 3 + k * 2) % 10]; rows[i] = r.slice(0, h) + "." + r.slice(h + 1); } });
export const scenes = {
  start(c, W, H) { const L = layout(W, H); room(c, L); well(c, L); stack(c, L, FIRST); falling(c, L, "T", 1, 7, { ghost: 14 }); trays(c, L, ["I", "S", "J"], null); bloom(c, 7, 0.4); },
  mid(c, W, H) {
    const L = layout(W, H), s = L.s; room(c, L); well(c, L);
    // a cascade: one row has just gone, the group above it is falling into the space
    const lower = MID.slice(5), upper = MID.slice(0, 4); stack(c, L, lower);
    c.save(); c.beginPath(); c.rect(L.x, L.y, L.w, L.h); c.clip(); const dy = -s * 0.42;
    upper.forEach((r, k) => [...r].forEach((t, i) => { if (t === ".") return; const [x, y] = at(L, i, 10 + k), g = c.createLinearGradient(0, y + dy - s * 1.5, 0, y + dy); g.addColorStop(0, css(COL[t][0], 0)); g.addColorStop(1, css(COL[t][0], 0.3)); if (k === 0 || upper[k - 1][i] === ".") { c.fillStyle = g; c.fillRect(x + 2, y + dy - s * 1.5, s - 4, s * 1.5); } lightOf(c, x, y + dy, s, t, 0.2); block(c, x, y + dy, s, t, { lit: 0.12 }); }));
    c.restore();
    // the cleared row: white hot, burning out from the middle
    const y = L.y + 14.32 * s, x0 = L.x, m = L.x + L.w / 2; glow(c, m, y, L.w * 0.72, "#36E2F5", 0.95, 0.34); glow(c, m, y, L.w * 0.6, "#FFFFFF", 0.85, 0.16);
    const g = c.createLinearGradient(x0, 0, x0 + L.w, 0); for (const [p, k] of [[0, 0.35], [0.2, 0.9], [0.5, 1], [0.8, 0.9], [1, 0.35]]) g.addColorStop(p, css("#FFFFFF", k)); c.fillStyle = g; c.fillRect(x0, y - s * 0.22, L.w, s * 0.44); neon(c, (p) => { p.moveTo(x0, y); p.lineTo(x0 + L.w, y); }, "#7FF3FF", s * 0.3);
    for (const x of [x0, x0 + L.w]) glow(c, x, y, 80, "#7FF3FF", 1);
    trays(c, L, ["O", "L", "Z"], "I"); bloom(c, 8, 0.45);
  },
  // The final clear: the last full row goes, and the first rows beneath already turn to gold.
  win1(c, W, H) {
    const L = layout(W, H), s = L.s; room(c, L); well(c, L, { floor: "#C88A1A" }); stack(c, L, END, { tone: (i, j, t) => (j === 19 ? "G" : t), lit: (i, j) => (j === 19 ? 0.5 : 0) });
    const y = L.y + 14 * s, m = L.x + L.w / 2; glow(c, m, y, L.w * 0.85, "#FFD84A", 1, 0.45); glow(c, m, y, L.w * 0.6, "#FFFFFF", 1, 0.22); neon(c, (p) => { p.moveTo(L.x, y); p.lineTo(L.x + L.w, y); }, "#FFE58A", s * 0.3);
    for (let i = 0; i < 4; i++) { const Y = y - s * (1.6 + i * 1.9); neon(c, (p) => { p.moveTo(L.x + 8 + i * 22, Y); p.lineTo(L.x + L.w - 8 - i * 22, Y); }, "#FFE58A", 3 - i * 0.55, { a: 0.8 - i * 0.18 }); }
    glow(c, m, L.y + 19.5 * s, L.w * 0.7, "#FFB52E", 0.5, 0.3); trays(c, L, ["I", "T", "O"], "S", 0.5); bloom(c, 9, 0.5);
  },
  // Every block gold, and the light climbs the frame itself.
  win2(c, W, H) {
    const L = layout(W, H), s = L.s; room(c, L); well(c, L, { col: "#FFD84A", floor: "#FFB01E", power: 1 }); stack(c, L, END, { tone: () => "G", lit: () => 0.4, glow: 0.34 });
    // beams of the blocks' own light standing up the well
    c.save(); c.beginPath(); c.rect(L.x, L.y, L.w, L.h); c.clip(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 10; i++) { const top = END.findIndex((r) => r[i] !== "."), y1 = L.y + (15 + top) * s, h = s * (2.2 + ((i * 7) % 5) * 0.7), g = c.createLinearGradient(0, y1 - h, 0, y1); g.addColorStop(0, css("#FFD84A", 0)); g.addColorStop(1, css("#FFA81E", 0.6)); c.fillStyle = g; c.fillRect(L.x + i * s + 2, y1 - h, s - 4, h); } c.restore();
    for (const k of [1, 2]) frame(c, L, "#FFD84A", 1 + k * 0.7);
    for (const x of [L.x - 2, L.x + L.w + 2]) { for (let i = 0; i < 7; i++) glow(c, x, L.y + L.h * (i / 6), 76, "#FF9A1E", 0.5); glow(c, x, L.y + 3, 130, "#FFD84A", 1); glow(c, x, L.y + 3, 56, "#FFFFFF", 1); }
    trays(c, L, ["I", "T", "O"], "S", 0.35); bloom(c, 11, 0.6);
  },
  win3(c, W, H) { const L = layout(W, H); room(c, L); well(c, L, { col: "#FFD84A", floor: "#FFB01E", power: 1.6 }); stack(c, L, END, { tone: () => "G", lit: () => 0.35, glow: 0.34 }); for (const x of [L.x, L.x + L.w]) for (let i = 0; i < 5; i++) glow(c, x, L.y + L.h * (i / 4), 80, "#FFB52E", 0.35); trays(c, L, ["I", "T", "O"], "S", 0.35); bloom(c, 9, 0.5); banked(c, W, H, [], true, L.y + L.h * 0.42); },
  // The blocked piece is stuck in the mouth of the well; the lowest rows have already locked.
  loss1(c, W, H) { const L = layout(W, H); lost(c, L, 16, true); trays(c, L, ["I", "T", "O"], "S", 0.8); bloom(c, 8, 0.45); },
  loss2(c, W, H) { const L = layout(W, H); lost(c, L, 8, true); trays(c, L, ["I", "T", "O"], "S", 0.4); bloom(c, 8, 0.45); },
  loss3(c, W, H) { const L = layout(W, H); lost(c, L, -1, false); glow(c, W / 2, L.y + L.h, L.w, "#FF1E4A", 0.5, 0.9); glow(c, L.x + L.w * 0.45, L.y + L.s, L.w * 0.8, "#FF1E4A", 0.4); trays(c, L, ["I", "T", "O"], "S", 0.3); bloom(c, 8, 0.45); banked(c, W, H, [], false, L.y + L.h * 0.42); },
};
/** Rows below `row` have locked: cold steel with a bolt of red light across the seam that is locking now. */
function lost(c, L, row, live) {
  const s = L.s; room(c, L); well(c, L, { col: "#FF3B5C", floor: "#C01A40", power: live ? 0.9 : 1.2 });
  stack(c, L, LAST, { tone: (i, j, t) => (j >= row ? "X" : t), glow: 0.08 });
  LAST.forEach((r, k) => [...r].forEach((t, i) => { const j = 2 + k; if (t === "." || j < row) return; const [x, y] = at(L, i, j); c.fillStyle = "rgba(16,10,34,.36)"; c.fillRect(x, y, s, s); c.fillStyle = css("#0A0716", 0.95); c.beginPath(); c.roundRect(x + s * 0.34, y + s * 0.44, s * 0.32, s * 0.26, s * 0.04); c.fill(); c.strokeStyle = css("#0A0716", 0.95); c.lineWidth = s * 0.06; c.beginPath(); c.arc(x + s / 2, y + s * 0.44, s * 0.095, Math.PI, 0); c.stroke(); c.fillStyle = css("#FF3B5C", 0.95); c.fillRect(x + s * 0.47, y + s * 0.52, s * 0.06, s * 0.1); }));
  if (row >= 0) { const y = L.y + row * s; glow(c, L.x + L.w / 2, y, L.w * 0.7, "#FF3B5C", 0.9, 0.2); neon(c, (p) => { p.moveTo(L.x, y); p.lineTo(L.x + L.w, y); }, "#FF3B5C", 4); for (const x of [L.x, L.x + L.w]) glow(c, x, y, 60, "#FF5A6E", 1); }
  // the piece that could not come in
  for (const [i, j] of SHAPE.T) { const [x, y] = at(L, i + 3, j); glow(c, x + s / 2, y + s / 2, s * 1.7, "#FF3B5C", 0.6); } for (const [i, j] of SHAPE.T) { const [x, y] = at(L, i + 3, j); block(c, x, y, s, "R", { lit: 0.25 }); }
}
