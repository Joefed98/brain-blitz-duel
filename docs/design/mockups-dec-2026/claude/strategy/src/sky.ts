/** Rainbow Bridge's sky: soft blue, a sun with long rays, and a deep bank of cloud along the foot of the screen. */
import { clamp, glow, lerp, offscreen, rgba, rng, vgrad, type Ctx } from "./kit";

type Tone = { lit: string; body: string; shade: string };

/** One round puff: lit from the upper right, shaded where it meets the puff below. */
function puff(c: Ctx, x: number, y: number, r: number, t: Tone, edge: number): void {
  c.save();
  c.shadowColor = rgba(t.shade, edge);
  c.shadowBlur = r * 0.5;
  c.shadowOffsetY = -r * 0.03;
  const g = c.createRadialGradient(x + r * 0.26, y - r * 0.46, r * 0.05, x, y, r * 1.02);
  g.addColorStop(0, t.lit);
  g.addColorStop(0.55, t.body);
  g.addColorStop(1, t.shade);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.restore();
}

/** A small far cloud: five or six puffs on a flat foot. */
export function cloud(c: Ctx, x: number, y: number, wide: number, al: number, t: Tone): void {
  const [o, q] = offscreen(wide * 1.5, wide * 1.2, 3),
    s = wide / 100;
  q.translate(wide * 0.75, wide * 0.7);
  for (const [px, py, r] of [
    [-6, -21, 24],
    [18, -13, 21],
    [-29, -4, 17],
    [34, 0, 16],
    [-11, 0, 19],
    [11, 3, 20],
  ] as const)
    puff(q, px * s, py * s, r * s, t, 0.5);
  c.save();
  c.globalAlpha = al;
  c.drawImage(o, x - wide * 0.75, y - wide * 0.7, wide * 1.5, wide * 1.2);
  c.restore();
}

const mix = (a: string, b: string, t: number): string => {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) =>
      Math.round(lerp(p(a, i), p(b, i), clamp(t)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

/** late: 0 is day; 1 and 2 are the loss, as the sun goes down behind the bank. Nothing in front loses its light. */
export function sky(c: Ctx, w: number, h: number, late: 0 | 1 | 2): void {
  c.fillStyle = [
    vgrad(c, 0, h, "#4A8BDF", "#62A2E8", "#7DB7F0", "#98C9F4", "#B3D8F7"),
    vgrad(c, 0, h, "#4379CE", "#6C9FDF", "#A3BFE6", "#E6CFC9", "#FFDDB4"),
    vgrad(c, 0, h, "#3C63B4", "#7489C8", "#C29DB4", "#F6B58D", "#FFCB86"),
  ][late]!;
  c.fillRect(0, 0, w, h);
  const x = w * 0.82,
    y = h * [0.155, 0.4, 0.6][late]!,
    warm = ["#FFF0B4", "#FFE0A0", "#FFC878"][late]!;
  glow(c, x, y, w * 0.62, warm, 0.34, "source-over");
  // Long rays, each fading as it falls.
  const ray = (a: number, half: number, al: number) => {
    const L = h * 0.95,
      g = c.createRadialGradient(x, y, w * 0.06, x, y, L);
    g.addColorStop(0, rgba("#FFF4CC", al * 1.5));
    g.addColorStop(0.3, rgba("#FFFFFF", al));
    g.addColorStop(1, rgba("#FFFFFF", 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a - half) * L, y + Math.sin(a - half) * L);
    c.lineTo(x + Math.cos(a + half) * L, y + Math.sin(a + half) * L);
    c.closePath();
    c.fill();
  };
  c.save();
  c.filter = "blur(1.6px)";
  const rays: [number, number, number][] = late
    ? [
        [-2.9, 0.05, 0.13],
        [-2.55, 0.07, 0.16],
        [-2.2, 0.045, 0.13],
        [-1.86, 0.07, 0.16],
        [-1.5, 0.05, 0.13],
        [-1.12, 0.06, 0.14],
      ]
    : [
        [2.5, 0.045, 0.15],
        [2.24, 0.07, 0.2],
        [1.95, 0.05, 0.17],
        [1.7, 0.035, 0.15],
        [1.14, 0.05, 0.18],
        [0.72, 0.05, 0.16],
      ];
  for (const r of rays) ray(...r);
  c.restore();
  glow(c, x, y, w * 0.3, warm, 0.85, "source-over");
  glow(c, x, y, w * 0.11, "#FFFCEB", 1, "source-over");

  const far: Tone = late
    ? { lit: "#FFE9D2", body: "#F3D3CB", shade: "#C6A9C6" }
    : { lit: "#F6FAFF", body: "#DDEAFB", shade: "#B4CDEE" };
  cloud(c, w * 0.08, h * 0.225, 86, 0.8, far);
  cloud(c, w * 0.63, h * 0.31, 58, 0.62, far);
  cloud(c, w * 0.95, h * 0.45, 82, 0.72, far);
  cloud(c, w * 0.06, h * 0.555, 76, 0.7, far);
  glow(c, w * 0.3, h * 0.72, w * 0.7, late ? "#FFDDBB" : "#E6F1FF", 0.4, "source-over");
}

/** The deep bank of cloud, drawn over the sky and over whatever sinks into it. */
export function bank(c: Ctx, w: number, h: number, late: 0 | 1 | 2): void {
  // Row over row, each nearer, larger and a little deeper in tone, so nothing you play with sits on white.
  const r = rng(21),
    top: Tone = late
      ? { lit: "#FFE3C4", body: "#F0CBBE", shade: "#C9A3BB" }
      : { lit: "#F0F6FE", body: "#D9E7F9", shade: "#B3CCEE" },
    foot: Tone = late
      ? { lit: "#E0BBBE", body: "#C3A0BA", shade: "#9D86B2" }
      : { lit: "#CCDCF5", body: "#AFC6EC", shade: "#8FABDD" },
    rows = 8;
  for (let i = 0; i < rows; i++) {
    const f = i / (rows - 1),
      t: Tone = {
        lit: mix(top.lit, foot.lit, f),
        body: mix(top.body, foot.body, f),
        shade: mix(top.shade, foot.shade, f),
      },
      size = w * lerp(0.095, 0.15, f),
      y0 = h * lerp(0.715, 1.0, f ** 0.92),
      n = Math.ceil(w / (size * 1.02)) + 1;
    c.save();
    c.globalAlpha = i ? 1 : 0.86;
    const list = Array.from({ length: n + 1 }, (_, q) => ({
      x: (q - 0.4 + (i % 2) * 0.5 + (r() - 0.5) * 0.4) * size * 1.02,
      y: y0 + (r() - 0.5) * size * 0.75,
      r: size * (0.84 + r() * 0.42),
    })).sort((a, b) => a.y - b.y);
    for (const p of list) {
      puff(c, p.x - p.r * 0.66, p.y - p.r * 0.34, p.r * 0.56, t, 0.4);
      puff(c, p.x + p.r * 0.62, p.y - p.r * 0.42, p.r * 0.62, t, 0.4);
      puff(c, p.x, p.y, p.r, t, 0.5);
      puff(c, p.x - p.r * 0.5, p.y + p.r * 0.34, p.r * 0.6, t, 0.22);
    }
    c.restore();
  }
}

/** The loss: the coin lies half sunk in the last of the evening's cloud. */
export function settle(c: Ctx, x: number, y: number, r: number): void {
  const t: Tone = { lit: "#E8C3BF", body: "#CDA8BB", shade: "#A68DB4" };
  puff(c, x - r * 0.95, y + r * 0.42, r * 0.72, t, 0.35);
  puff(c, x + r * 0.95, y + r * 0.4, r * 0.76, t, 0.35);
  puff(c, x, y + r * 0.72, r * 0.86, t, 0.4);
}
