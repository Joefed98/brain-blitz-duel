// Gold Rush, after the design review: Recover, TNT and the count dots as pixel art on the mine's own grid, and a TNT crate drawn like the other finds, holding the same dynamite as the button.
import { clamp, css, cv, glow, hash, ramp } from "../kit.js";
import { AW, GEM, SPR } from "../goldrush.js";
import { UI, scenes as R3 } from "../round-3/goldrush.js";
const R = (x, a, b, w, h, q) => { x.fillStyle = css(q); x.fillRect(a, b, w, h); };
/** Three sticks, a strap and a burning fuse: 17 × 21 art px from (a, b). The button and the crate both draw this one. */
function dynamite(x, a, b) {
  for (const [i, u] of [[0, 1], [2, 1], [1, 0]]) { const X = a + i * 6, Y = b + 6 + u; R(x, X - 1, Y - 1, 7, 15, "#2A0610"); ["#FF9A84", "#FF5442", "#E22A28", "#B0161E", "#7C0C18"].forEach((q, k) => R(x, X + k, Y, 1, 13, q)); R(x, X, Y, 5, 2, "#FFE3B4"); R(x, X + 3, Y, 2, 2, "#D8A070"); R(x, X, Y + 12, 5, 1, "#6A0A14"); }
  R(x, a - 1, b + 11, 19, 4, "#1C0A14"); R(x, a, b + 12, 17, 1, "#8A5A34"); R(x, a, b + 13, 17, 1, "#5C3620"); // the strap
  for (const [u, v] of [[8, 5], [8, 4], [9, 3], [10, 2], [11, 2]]) R(x, a + u, b + v, 1, 1, "#F2DDB0"); for (const [u, v, q] of [[12, 0, "#FFB52E"], [11, 1, "#FFB52E"], [13, 1, "#FFB52E"], [12, 2, "#FF7A2E"], [14, 0, "#FF8A2E"], [12, 1, "#FFFFFF"], [13, 2, "#FFE46A"]]) R(x, a + u, b + v, 1, 1, q);
}
/** A round key `n` art px across: dark edge, metal rim lit from the upper left, an enamel face. */
function key(n, rim, face, icon) {
  const t = cv(n, n), x = t.getContext("2d"), m = n / 2; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = i + 0.5 - m, v = j + 0.5 - m, d = m - Math.hypot(u, v); if (d < 0) continue; const l = clamp(0.5 - ((u + v * 1.3) / m) * 0.42);
    R(x, i, j, 1, 1, d < 1.1 ? "#0A0716" : d < 3.2 ? ramp(rim, Math.round(l * 5) / 5) : d < 4.2 ? "#0A0716" : ramp(face, Math.round(clamp(0.62 - (v / m) * 0.55 + (d < 5.3 && v < 0 ? 0.3 : 0)) * 4) / 4));
  } icon(x); return t;
}
const TNT = key(31, ["#5A1C10", "#B4501C", "#F0A030", "#FFE08A", "#FFFBE0"], ["#1E0714", "#34101E", "#4C1826", "#6E2630", "#A04438"], (x) => dynamite(x, 7, 3));
const HOME = key(23, ["#12385C", "#2A78A8", "#58C4E8", "#B4F2FF", "#FFFFFF"], ["#071426", "#0C2440", "#14385C", "#1E527C", "#3C86AC"], (x) => {
  const L = []; for (let k = 0; k <= 5; k++) for (const s of [-1, 1]) L.push([11 + s * k, 5 + k], [11 + s * k, 6 + k]); for (let y = 10; y <= 18; y++) L.push([10, y], [11, y], [12, y]); for (const [k, y] of [[2, 11], [2, 12], [3, 12], [3, 13]]) L.push([11 - k, y], [11 + k, y]);
  for (const [a, b] of L) R(x, a - 1, b, 3, 2, "#04101E"); for (const [a, b] of L) R(x, a, b, 1, 1, b < 8 ? "#FFFFFF" : b < 14 ? "#D8F8FF" : "#9CE4FF");
});
const DOT = [0, 1].map((on) => { const t = cv(6, 6), x = t.getContext("2d"); R(x, 1, 0, 4, 6, "#0A0716"); R(x, 0, 1, 6, 4, "#0A0716"); R(x, 1, 1, 4, 4, on ? "#FFC22E" : "#4A3A5E"); if (on) { R(x, 1, 1, 3, 3, "#FFE46A"); R(x, 1, 1, 2, 2, "#FFFFFF"); R(x, 4, 4, 1, 1, "#C8780E"); } else R(x, 2, 2, 2, 2, "#1A1028"); return t; });
UI.controls = (c, W, H, n = 3, a = 1) => {
  const K = W / AW, put = (t, x, y) => c.drawImage(t, Math.round(x / K - t.width / 2) * K, Math.round(y / K - t.height / 2) * K, t.width * K, t.height * K), x = W - 43, y = H - 55; c.save(); c.globalAlpha = a; c.imageSmoothingEnabled = false;
  glow(c, x, y, 50, "#FF6A3A", 0.35 * a); put(TNT, x, y); glow(c, x + 10, y - 21, 15, "#FFC24A", 0.9 * a);
  for (let i = 0; i < 3; i++) { const q = Math.PI / 2 + (1 - i) * 0.42, X = x + Math.cos(q) * 38, Y = y + Math.sin(q) * 38; if (i < n) glow(c, X, Y, 13, "#FFB02E", 0.8 * a); put(DOT[i < n ? 1 : 0], X, Y); }
  glow(c, 35, H - 45, 38, "#58C4E8", 0.3 * a); put(HOME, 35, H - 45); c.restore();
};
/* ── the crate: open, its planks split, held by broken stone, the dynamite standing up out of it ── */
SPR.c = (() => {
  const w = 32, h = 32, t = cv(w, h), x = t.getContext("2d"), WOOD = ["#4A220C", "#7C4218", "#B06A2A", "#DC9A4C", "#FFD08A"]; R(x, 4, 17, 24, 6, "#1E0C06"); R(x, 5, 17, 22, 1, "#8A4E20"); dynamite(x, 7, 1);
  R(x, 3, 20, 26, 11, "#1E0C06"); for (const [Y, H0] of [[21, 4], [26, 4]]) for (let j = 0; j < H0; j++) for (let i = 4; i < 28; i++) { const g = hash(i >> 2, Y + j, 5); R(x, i, Y + j, 1, 1, ramp(WOOD, clamp((j === 0 ? 0.95 : j === H0 - 1 ? 0.22 : 0.6 - j * 0.05) + (g - 0.5) * 0.28 - (i > 22 ? 0.1 : 0)))); }
  for (const a of [4, 24]) { R(x, a - 1, 19, 6, 12, "#1E0C06"); for (let j = 0; j < 10; j++) for (let i = 0; i < 4; i++) R(x, a + i, 20 + j, 1, 1, ramp(WOOD, clamp(i === 0 || j === 0 ? 1 : i === 3 ? 0.35 : 0.72 - j * 0.02))); for (const b of [22, 27]) { R(x, a + 1, b, 2, 2, "#3A2A34"); R(x, a + 1, b, 1, 1, "#E8E2F4"); } }
  for (const [a, b, q, z] of [[0, 24, 8, 7], [22, 25, 9, 6], [7, 27, 7, 4]]) for (let j = 0; j < z; j++) for (let i = 0; i < q; i++) { const e = (i === 0 || i === q - 1 ? 1 : 0) + (j === 0 || j === z - 1 ? 1 : 0); if (e > 1) continue; R(x, a + i, b + j, 1, 1, e ? "#120A10" : ramp(["#3E2C34", "#6A5054", "#9C7E78", "#CDB2A2", "#E8D2C0"], clamp(0.85 - (j / z) * 0.7 - (i / q) * 0.3 + (hash(a + i, b + j, 8) - 0.5) * 0.25))); }
  const im = x.getImageData(0, 0, w, h).data; return { w, h, d: Float32Array.from(im, (v, i) => (i % 4 === 3 ? (v > 110 ? 1 : 0) : v)) };
})();
GEM.c = "#FF6A34";
export const scenes = R3;
