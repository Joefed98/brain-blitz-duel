// Touchdown, after the design review: pixel cockpit buttons at the same size, and the three landing dials at 60 px, centred along the top, with the pad lights in a row beneath them.
import { clamp, css, cv, glow, lerp, ramp } from "../kit.js";
import { AM, GN, RD } from "../touchdown.js";
import { PX } from "../round-3/moon.js";
import { UI, scenes as R3 } from "../round-3/touchdown.js";
const R = (x, a, b, w, h, q) => { x.fillStyle = css(q); x.fillRect(a, b, w, h); }, STEEL = ["#231E48", "#4A4386", "#7F77BC", "#BDB6E8", "#F4F1FF"], INK = "#0A0620";
const put = (c, t, x, y) => { c.imageSmoothingEnabled = false; c.drawImage(t, Math.round((x - (t.width * PX) / 2) / PX) * PX, Math.round((y - (t.height * PX) / 2) / PX) * PX, t.width * PX, t.height * PX); c.imageSmoothingEnabled = true; };
const icon = (x, rows, a, b, tone, edge = INK) => { const on = (i, j) => rows[j]?.[i] > "0"; if (edge) rows.forEach((r, j) => [...r].forEach((_, i) => on(i, j) && R(x, a + i - 1, b + j - 1, 3, 3, edge))); rows.forEach((r, j) => [...r].forEach((v, i) => v > "0" && R(x, a + i, b + j, 1, 1, tone(+v, i, j)))); };
/* ── the buttons: a square-shouldered key in a riveted steel surround, its cap lit from inside; pressed, the cap sits lower and burns brighter ── */
function key(n, cap, draw, down = false) {
  const t = cv(n, n), x = t.getContext("2d"), m = n / 2, o = down ? 1 : 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const at = (e, dy = 0) => { const u = Math.abs(i + 0.5 - m) / (m - e), v = Math.abs(j + 0.5 - m - dy) / (m - e); return u ** 3.6 + v ** 3.6 <= 1; }; if (!at(0)) continue; const l = clamp(0.5 - ((i + j * 1.4 - m * 2.4) / m) * 0.36);
    if (!at(1)) R(x, i, j, 1, 1, INK); else if (!at(4)) R(x, i, j, 1, 1, ramp(STEEL, Math.round(l * 5) / 5)); else if (!at(5.4)) R(x, i, j, 1, 1, INK); else { const top = !at(6.6, o + 0.6) && j < m, k = clamp(0.66 - ((j - o) / n) * 0.62 + (down ? 0.14 : 0) + (top ? 0.4 : 0)); R(x, i, j, 1, 1, j > n - 9 + o && !at(7.4) ? cap[0] : ramp(cap, Math.round(k * 5) / 5)); }
  }
  for (const a of [4, n - 6]) for (const b of [4, n - 6]) { R(x, a, b, 2, 2, "#2A2450"); R(x, a, b, 1, 1, "#FFFFFF"); } draw(x, o); return t;
}
const VIO = ["#140C34", "#261A5C", "#3C2C88", "#5A46B8", "#8E7CEC"], EMB = ["#22081C", "#400F26", "#64202E", "#8E3230", "#E07A44"];
const TURN = ["0000001111110000000", "0000111111111100000", "0001111111111110000", "0011111000011111000", "0011110000001111000", "0111100000000111100", "0111100000000111100", "0111100000000111100", "0111100000111111111", "0111100000011111110", "0000000000001111100", "0000000000000111000", "0000000000000010000"], FLIP = TURN.map((r) => [...r].reverse().join(""));
const TURNTONE = (_, i, j) => (j < 2 ? "#FFFFFF" : j < 8 ? "#EDE8FF" : "#C9BEFF");
const FLAME = ["00000000100000000", "00000000110000000", "00000001110000000", "00000001111000000", "00000011111000000", "00000011111100100", "00100111121100100", "00100111122101100", "01101111222111100", "01111112222211110", "01111122222211110", "11111222232221111", "11111222333222111", "11112222333222111", "11112223333322111", "11112223333322111", "01111223333321110", "01111222333221110", "00111122232211100", "00011112222111000", "00000111111100000"];
const LEFT = key(41, VIO, (x) => icon(x, FLIP, 11, 14, TURNTONE)), RIGHT = key(41, VIO, (x) => icon(x, TURN, 11, 14, TURNTONE)), BURN = [false, true].map((d) => key(48, d ? ["#2C0A1E", "#54142A", "#7E2230", "#B23C30", "#FFA050"] : EMB, (x, o) => icon(x, FLAME, 15, 13 + o, (v, i, j) => (v === 1 ? (j < 9 ? "#FF6A34" : "#F0402A") : v === 2 ? "#FFB52E" : "#FFFBD8"), "#2A0A14"), d));
UI.controls = (c, W, H, { press = false, a = 1 } = {}) => { c.save(); c.globalAlpha = a; for (const x of [45, 119]) glow(c, x, H - 46, 46, "#8E7CEC", 0.28 * a); put(c, LEFT, 45, H - 46); put(c, RIGHT, 119, H - 46); glow(c, W - 50, H - 50, press ? 78 : 52, "#FF9A3C", (press ? 0.7 : 0.3) * a); put(c, BURN[press ? 1 : 0], W - 50, H - 50); c.restore(); };
/* ── the dials: 40 art px, 60 px on the screen. The arc says safe, careful or wrong; the needle and the mark under it say what of ── */
const N = 41, MARK = {
  down: ["00001110000", "00001110000", "00001110000", "00001110000", "11111111111", "01111111110", "00111111100", "00011111000", "00001110000", "00000100000"],
  side: ["00001000000010000", "00011000000011000", "00111000000011100", "01111111111111110", "11111111111111111", "11111111111111111", "01111111111111110", "00111000000011100", "00011000000011000", "00001000000010000"],
  tilt: ["0000111110000", "0011111111100", "0111100011110", "1111000001110", "1110000001110", "1110000111111", "1110000111111", "0000000011110", "0000000001100", "0000000001100"] };
function dial(v, kind) {
  const t = cv(N, N), x = t.getContext("2d"), m = N / 2, py = m - 2, A0 = Math.PI * 0.86, A1 = Math.PI * 2.14, Z = kind === "down" ? [[0, 0.5, GN], [0.5, 0.75, AM], [0.75, 1, RD]] : [[0, 0.2, RD], [0.2, 0.36, AM], [0.36, 0.64, GN], [0.64, 0.8, AM], [0.8, 1, RD]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i + 0.5 - m, w = j + 0.5 - m, d = m - Math.hypot(u, w); if (d < 0) continue; if (d < 1) { R(x, i, j, 1, 1, INK); continue; } if (d < 2.6) { R(x, i, j, 1, 1, ramp(STEEL, Math.round(clamp(0.5 - ((u + w * 1.4) / m) * 0.36) * 5) / 5)); continue; }
    R(x, i, j, 1, 1, d < 3.6 ? INK : w < -4 ? "#1A1346" : "#120C34"); if (d < 4 || d > 8) continue; let q = Math.atan2(w, u); if (q < Math.PI * 0.5) q += Math.PI * 2; const k = (q - A0) / (A1 - A0), z = Z.find(([a, b]) => k >= a + 0.012 && k <= b - 0.012); if (z) R(x, i, j, 1, 1, d < 5 ? ramp([z[2], "#FFFFFF"], 0.45) : d > 7 ? ramp(["#0A0620", z[2]], 0.62) : z[2]);
  }
  const q = lerp(A0, A1, v), step = []; for (let k = 0; k <= 13; k += 0.4) step.push([Math.round(m - 0.5 + Math.cos(q) * k), Math.round(py + Math.sin(q) * k)]); for (const [a, b] of step) R(x, a - 1, b - 1, 3, 3, INK); for (const [a, b] of step) R(x, a, b, Math.abs(Math.sin(q)) > 0.7 ? 2 : 1, Math.abs(Math.sin(q)) > 0.7 ? 1 : 2, "#FFFFFF");
  const M = MARK[kind]; icon(x, M, Math.round((N - M[0].length) / 2), 26, () => "#E4DEFF"); R(x, 18, 17, 5, 4, INK); R(x, 19, 17, 3, 3, "#FFD84A"); return t;
}
const memo = {}, GAP = 68; UI.dials = (c, W, v) => ["down", "side", "tilt"].forEach((k, i) => { const x = W / 2 + (i - 1) * GAP; put(c, (memo[k + v[i]] ??= dial(v[i], k)), x, 39); });
UI.lamps = (W) => [W / 2 - 46, 84];
export const scenes = R3;
