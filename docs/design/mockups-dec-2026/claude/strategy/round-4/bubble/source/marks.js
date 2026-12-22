/* Coral Pop, from round 3: one plain sea shape per colour, a pale mark in a lighter tone of the bubble's own colour, set inside the glass.
   No faces, no lines of ink. Each has its own outline, so the bubbles tell apart without colour. Units: 1 = the bubble's radius. */
import { canvas, rgba, TAU } from "./kit.js";
/** [pale tone, deep tone for the soft shade behind it] */
const TONE = { crab: ["#ffc9c0", "#7a0018"], starfish: ["#fffef0", "#b85a00"], fish: ["#c9ffe0", "#00583a"], jellyfish: ["#cfe8ff", "#062a96"], shell: ["#f0dcff", "#48108c"], joker: ["#efe8ff", "#0a0424"], mine: ["#eef5fb", "#141c26"], torpedo: ["#dcfffa", "#002c30"] };
const line = (g, w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(...p[0]); for (const q of p.slice(1)) g.quadraticCurveTo(...q); g.stroke(); };
const cut = (g, fn) => { g.save(); g.globalCompositeOperation = "destination-out"; fn(); g.restore(); };
const SHAPE = {
  crab(g) {
    g.beginPath(); g.ellipse(0, 0.14, 0.36, 0.25, 0, 0, TAU); g.fill();
    for (const s of [-1, 1]) {
      for (const [y, x, d] of [[0.12, 0.62, 0.05], [0.22, 0.60, 0.19], [0.30, 0.47, 0.30]]) line(g, 0.075, [s * 0.28, y], [s * (x - 0.08), y - 0.04, s * x, y + d]);
      line(g, 0.09, [s * 0.27, 0.02], [s * 0.50, 0.00, s * 0.46, -0.20]);
      // The claw: a round pincer with one clean notch.
      g.beginPath(); g.ellipse(s * 0.42, -0.34, 0.175, 0.205, s * 0.25, 0, TAU); g.fill();
      cut(g, () => { g.beginPath(); g.moveTo(s * 0.415, -0.33); g.lineTo(s * 0.24, -0.62); g.lineTo(s * 0.44, -0.66); g.closePath(); g.fill(); });
    }
  },
  starfish(g) {
    // Five arms, full at the middle and round at the tips.
    g.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5, b = a + TAU / 10, p = (r, t) => [Math.cos(t) * r, Math.sin(t) * r + 0.03]; if (!i) g.moveTo(...p(0.30, a - TAU / 10)); g.quadraticCurveTo(...p(0.42, a - 0.24), ...p(0.64, a - 0.13)); g.quadraticCurveTo(...p(0.76, a), ...p(0.64, a + 0.13)); g.quadraticCurveTo(...p(0.42, a + 0.24), ...p(0.30, b)); }
    g.closePath(); g.fill();
  },
  fish(g) {
    g.beginPath(); g.moveTo(-0.66, 0.0); g.bezierCurveTo(-0.44, -0.38, 0.06, -0.42, 0.34, -0.06); g.bezierCurveTo(0.44, -0.20, 0.54, -0.30, 0.68, -0.34); g.quadraticCurveTo(0.56, 0.0, 0.68, 0.34); g.bezierCurveTo(0.54, 0.30, 0.44, 0.20, 0.34, 0.06); g.bezierCurveTo(0.06, 0.42, -0.44, 0.38, -0.66, 0.0); g.closePath(); g.fill();
    cut(g, () => line(g, 0.06, [-0.26, -0.24], [-0.13, 0, -0.26, 0.24]));
  },
  jellyfish(g) {
    g.beginPath(); g.moveTo(-0.46, 0.02); g.bezierCurveTo(-0.48, -0.76, 0.48, -0.76, 0.46, 0.02); g.quadraticCurveTo(0.345, 0.12, 0.23, 0.02); g.quadraticCurveTo(0.115, 0.12, 0, 0.02); g.quadraticCurveTo(-0.115, 0.12, -0.23, 0.02); g.quadraticCurveTo(-0.345, 0.12, -0.46, 0.02); g.closePath(); g.fill();
    for (const [x, l] of [[-0.29, 0.50], [0, 0.62], [0.29, 0.50]]) line(g, 0.085, [x, 0.12], [x + 0.11, 0.12 + (l - 0.12) * 0.3, x, 0.12 + (l - 0.12) * 0.55], [x - 0.09, 0.12 + (l - 0.12) * 0.8, x + 0.02, l]);
  },
  shell(g) {
    // A fan: scalloped along the top, four clean ribs, a small foot.
    const n = 5, a0 = -Math.PI / 2 - 0.98, st = 1.96 / n, R = 0.86, p = (r, a) => [Math.cos(a) * r, 0.42 + Math.sin(a) * r];
    g.beginPath(); g.moveTo(-0.07, 0.42); g.lineTo(...p(R * 0.9, a0)); for (let i = 0; i < n; i++) g.quadraticCurveTo(...p(R * 1.17, a0 + st * (i + 0.5)), ...p(R * 0.9, a0 + st * (i + 1))); g.lineTo(0.07, 0.42); g.closePath(); g.fill();
    cut(g, () => { for (let i = 1; i < n; i++) line(g, 0.05, p(0.24, a0 + st * i), [...p(0.6, a0 + st * i), ...p(R * 0.94, a0 + st * i)]); });
    g.beginPath(); g.roundRect(-0.20, 0.38, 0.40, 0.15, 0.06); g.fill();
  },
  // The three earned specials: a crown for the wild one, a horned sea mine, a torpedo running up and away.
  joker(g) {
    g.beginPath(); g.moveTo(-0.40, 0.18); g.lineTo(-0.47, -0.24); g.quadraticCurveTo(-0.32, -0.08, -0.20, -0.04); g.lineTo(0, -0.42); g.lineTo(0.20, -0.04); g.quadraticCurveTo(0.32, -0.08, 0.47, -0.24); g.lineTo(0.40, 0.18); g.closePath(); g.fill(); g.lineWidth = 0.05; g.stroke();
    for (const [x, y] of [[-0.48, -0.30], [0, -0.49], [0.48, -0.30]]) { g.beginPath(); g.arc(x, y, 0.085, 0, TAU); g.fill(); }
    g.beginPath(); g.roundRect(-0.42, 0.26, 0.84, 0.14, 0.05); g.fill();
  },
  mine(g) {
    // A heavy round body and short stout horns, with one curve of light on it.
    g.beginPath(); g.arc(0, 0, 0.46, 0, TAU); g.fill();
    for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 + TAU / 16; g.save(); g.rotate(a); g.beginPath(); g.moveTo(0.42, -0.10); g.lineTo(0.60, -0.055); g.lineTo(0.60, 0.055); g.lineTo(0.42, 0.10); g.fill(); g.beginPath(); g.arc(0.63, 0, 0.075, 0, TAU); g.fill(); g.restore(); }
    cut(g, () => line(g, 0.055, [-0.30, -0.02], [-0.29, -0.27, -0.04, -0.31]));
  },
  torpedo(g) {
    // Long and blunt-nosed, small fins, a two-bladed screw behind.
    g.save(); g.rotate(0.72); g.translate(0, 0.02);
    g.beginPath(); g.moveTo(-0.165, -0.52); g.bezierCurveTo(-0.165, -0.78, 0.165, -0.78, 0.165, -0.52); g.lineTo(0.165, 0.18); g.quadraticCurveTo(0.15, 0.40, 0.05, 0.52); g.lineTo(-0.05, 0.52); g.quadraticCurveTo(-0.15, 0.40, -0.165, 0.18); g.closePath(); g.fill();
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 0.15, 0.20); g.lineTo(q * 0.29, 0.32); g.lineTo(q * 0.29, 0.46); g.lineTo(q * 0.08, 0.46); g.closePath(); g.fill(); g.beginPath(); g.ellipse(q * 0.13, 0.62, 0.135, 0.055, q * 0.18, 0, TAU); g.fill(); }
    g.fillRect(-0.035, 0.5, 0.07, 0.14);
    cut(g, () => { line(g, 0.05, [-0.2, -0.40], [0, -0.36, 0.2, -0.40]); line(g, 0.04, [-0.2, 0.10], [0, 0.14, 0.2, 0.10]); });
    g.restore();
  },
};
const made = new Map();
/** The mark as a small picture: its pale tone, brighter at the head, with the soft shade it casts on the far wall of the glass. */
export function mark(kind) {
  if (made.has(kind)) return made.get(kind);
  const S = 400, k = S / 2, [pale, deep] = TONE[kind], m = canvas(S, S, 1), o = canvas(S, S, 1);
  m.translate(k, k); m.scale(k, k); m.lineCap = m.lineJoin = "round"; m.fillStyle = m.strokeStyle = "#fff"; SHAPE[kind](m);
  m.setTransform(1, 0, 0, 1, 0, 0); m.globalCompositeOperation = "source-in";
  const paint = (a, b) => { const q = m.createLinearGradient(0, k * 0.3, 0, k * 1.7); q.addColorStop(0, a); q.addColorStop(1, b); m.fillStyle = q; m.fillRect(0, 0, S, S); };
  paint(deep, deep); o.save(); o.globalAlpha = kind === "starfish" ? 0.55 : 0.34; o.filter = "blur(9px)"; o.drawImage(m.canvas, 5, 15); o.restore();
  paint(rgba(pale, 1), rgba(pale, 0.74)); o.save(); o.globalAlpha = { starfish: 0.92, joker: 0.8, mine: 0.8, torpedo: 0.8 }[kind] ?? 0.66; o.filter = "blur(1.6px)"; o.drawImage(m.canvas, 0, 0); o.restore();
  // The Joker matches any colour, so all five run softly round its rim.
  if (kind === "joker") { o.lineWidth = 20; o.globalAlpha = 0.8; o.filter = "blur(2px)"; ["#ff4a5c", "#ffd21e", "#2ade84", "#4a9cff", "#b866ff"].forEach((c, i) => { const a = -Math.PI / 2 + (i * TAU) / 5; o.strokeStyle = c; o.beginPath(); o.arc(k, k, k * 0.83, a - 0.02, a + TAU / 5 + 0.02); o.stroke(); }); }
  made.set(kind, o.canvas); return o.canvas;
}
