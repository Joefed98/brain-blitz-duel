// Round 3's pixel parts, shared by its five games: square stars, chunky sparks and small art with stepped edges, all under the same glow.
import { TAU, clamp, css, cv, glow, mix, rng, sprite } from "../kit.js";
/** Square stars on a grid of `q` px; the bright few are small crosses whose arms step down. */
export function pixStars(c, W, H, n, seed, { tones = ["#FFFFFF", "#BFD8FF", "#FFE3B8", "#D9BCFF"], q = 1.5, a = 1, big = 0.05 } = {}) {
  const r = rng(seed), s = (v) => Math.round(v / q) * q; for (let i = 0; i < n; i++) {
    const x = s(r() * W), y = s(r() * H), m = r(), col = tones[Math.floor(r() * tones.length)], al = a * (0.35 + 0.6 * r());
    if (m > 1 - big) { glow(c, x + q / 2, y + q / 2, q * 7, col, 0.6 * a); c.fillStyle = css(col, al * 0.45); for (const [u, v] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) c.fillRect(x + u * q, y + v * q, q, q); c.fillStyle = css(col, al); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.fillRect(x + u * q, y + v * q, q, q); c.fillStyle = css("#FFFFFF", a); c.fillRect(x, y, q, q); }
    else { c.fillStyle = css(col, al); const z = m > 0.7 ? q : q * 0.67; c.fillRect(x, y, z, z); }
  }
}
/** One chunky spark: a square, white-hot inside, stepping down to its own colour. */
export function spark(c, x, y, s, col, a = 1) { glow(c, x, y, s * 3.2, col, 0.75 * a); c.save(); c.globalAlpha = a; c.fillStyle = css(mix(col, "#2A0608", 0.35)); c.fillRect(x - s / 2 + 1, y - s / 2 + 1, s, s); c.fillStyle = css(col); c.fillRect(x - s / 2, y - s / 2, s, s); c.fillStyle = "#FFF8E0"; c.fillRect(x - s / 2, y - s / 2, s * 0.6, s * 0.6); c.restore(); }
/** A few sparks thrown off one point: [angle, distance, size]…, each with the squares it leaves behind it. */
export const sparks = (c, x, y, L, col = "#FFC24A") => L.forEach(([q, d, s]) => { for (const [k, z, a] of [[0.45, 0.45, 0.45], [0.72, 0.65, 0.7], [1, 1, 1]]) spark(c, x + Math.cos(q) * d * k, y + Math.sin(q) * d * k, s * z, col, a); });
const T = {};
/** Vector art `w` × `h` px, brought down to art pixels of `q` px and set back up crisp. `key` names it, so it is only made once. */
export function pixel(c, key, x, y, w, h, q, draw, { rot = 0, s = 1, a = 1, flip = false } = {}) {
  if (!T[key]) { const W = Math.round(w / q), H = Math.round(h / q), p = sprite(W, H, (k) => { k.scale(1 / q, 1 / q); draw(k); }), t = cv(W, H), k = t.getContext("2d"), im = k.createImageData(W, H); for (let i = 0; i < W * H; i++) { if (p.d[i * 4 + 3] < 0.45) continue; for (let j = 0; j < 3; j++) im.data[i * 4 + j] = p.d[i * 4 + j]; im.data[i * 4 + 3] = 255; } k.putImageData(im, 0, 0); T[key] = t; }
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(rot); c.scale(flip ? -s : s, s); c.imageSmoothingEnabled = false; c.drawImage(T[key], -w / 2, -h / 2, w, h); c.imageSmoothingEnabled = true; c.restore();
}
/** A mark from rows of 1s, `q` px a square, lit from above. */
export function bits(c, x, y, q, rows, col, { a = 1, lit = 0.55, edge = "#05030F" } = {}) {
  const w = rows[0].length, X = x - (w * q) / 2, Y = y - (rows.length * q) / 2, on = (i, j) => rows[j]?.[i] === "1"; c.save(); c.globalAlpha = a;
  if (edge) { c.fillStyle = edge; rows.forEach((r, j) => [...r].forEach((b, i) => b === "1" && c.fillRect(X + i * q - q * 0.6, Y + j * q - q * 0.6, q * 2.2, q * 2.2))); }
  rows.forEach((r, j) => [...r].forEach((b, i) => { if (b !== "1") return; c.fillStyle = css(on(i, j - 1) ? (on(i, j + 1) ? mix(col, "#FFFFFF", lit * 0.35) : mix(col, "#05030F", 0.18)) : mix(col, "#FFFFFF", lit + 0.3)); c.fillRect(X + i * q, Y + j * q, q + 0.1, q + 0.1); })); c.restore();
}
/** A puff of smoke in square steps: a clump of lobes, each lit from the upper left. */
export function puff(c, x, y, r, a, warm = 0, q = 3) {
  const z = rng(Math.round(x * 7 + y * 13)), L = Array.from({ length: 7 }, (_, i) => { const t = (i / 7) * TAU + z() * 0.7, d = r * (0.42 + 0.34 * z()); return [Math.cos(t) * d * 1.1, Math.sin(t) * d * 0.8, r * (0.32 + 0.24 * z())]; }).concat([[0, 0, r * 0.6]]).sort((p, o) => p[1] - o[1]), n = Math.ceil((r * 1.5) / q);
  c.save(); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const u = i * q, v = j * q; let k = -1; for (const [p, o, R] of L) { const d = Math.hypot(u - p, v - o) / R; if (d < 1) k = clamp(0.52 - ((u - p) * 0.4 + (v - o) * 0.75) / (R * 1.5)); } if (k < 0) continue; k = Math.round(k * 4) / 4; c.fillStyle = css(mix(mix("#2A2348", "#5A1E24", warm), mix("#B4AED6", "#FFB45A", warm), k), a); c.fillRect(Math.round(x / q) * q + u, Math.round(y / q) * q + v, q, q); } c.restore();
}
/** Draws at one art pixel to `q` px and sets it back up crisp, so soft shapes gain stepped edges. */
export function low(c, W, H, q, draw) { const t = cv(W / q, H / q), x = t.getContext("2d"); x.scale(1 / q, 1 / q); draw(x); c.save(); c.imageSmoothingEnabled = false; c.drawImage(t, 0, 0, Math.ceil(W / q) * q, Math.ceil(H / q) * q); c.restore(); }
