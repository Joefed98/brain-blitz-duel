// Round 4, docs/mockups/retro-redesign/02-breaker.html.
import { light as glow, unlight as noGlow, rng } from "./gallery.renderer";
type Ctx = CanvasRenderingContext2D;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(n, a));
export const ROW_COL = [
  "#E8344F",
  "#F2782F",
  "#F2C232",
  "#8EE06A",
  "#2ED8B8",
  "#4FB8F0",
  "#A98BF0",
  "#E8344F",
  "#F2782F",
];
const px = (ctx: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};
export function brick(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  col: string,
  kind: string | undefined,
  t: number,
) {
  x = Math.round(x);
  y = Math.round(y);
  if (kind === "gold" || kind) {
    const isGold = kind === "gold";
    glow(
      ctx,
      isGold ? "#FFD45A" : "rgba(200,220,255,0.6)",
      isGold ? 10 + 5 * Math.sin(t / 200) : 6,
    );
    px(ctx, x, y, w, h, isGold ? "#3A2A08" : "#141A33");
    noGlow(ctx);
    const edge = isGold ? "#FFD45A" : "#E8EEFF",
      edgeLo = isGold ? "#B8861C" : "#8A96C0";
    px(ctx, x, y, w, 2, edge);
    px(ctx, x, y, 2, h, edge);
    px(ctx, x, y + h - 2, w, 2, edgeLo);
    px(ctx, x + w - 2, y, 2, h, edgeLo);
    const cx = x + w / 2,
      cy = y + h / 2;
    if (isGold) {
      // today's gold bar, in pixel rows
      (
        [
          ["#FFF1B8", 6, -4],
          ["#FFD45A", 8, -2],
          ["#F2B93C", 9, 0],
          ["#E0A42A", 10, 2],
        ] as [string, number, number][]
      ).forEach(([c, hw, dy]: [string, number, number]) => px(ctx, cx - hw, cy + dy, hw * 2, 2, c));
      // today's gold corner pieces: a pixel sparkle (a 2 × 6 cross) in the top-left and bottom-right corners,
      // twinkling gently in turn (round 4, Joe's note)
      for (const [sx, sy, ph] of [
        [6, 4, 0],
        [w - 7, h - 7, Math.PI],
      ] as const) {
        ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t / 260 + ph);
        px(ctx, x + sx, y + sy - 2, 2, 6, "#FFF3B0");
        px(ctx, x + sx - 2, y + sy, 6, 2, "#FFF3B0");
      }
      ctx.globalAlpha = 1;
    } else if (kind === "fire") {
      glow(ctx, "#FF8A3D", 8);
      px(ctx, cx - 2, cy - 4, 10, 8, "#FF8A3D");
      px(ctx, cx + 2, cy - 2, 6, 4, "#FFE08A");
      noGlow(ctx);
      px(ctx, cx - 12, cy - 1, 8, 2, "#FF4F6E");
    } else if (kind === "twin" || kind === "multi") {
      const n = kind === "twin" ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const bx = cx + (i - (n - 1) / 2) * 10;
        px(ctx, bx - 2, cy - 4, 4, 8, "#FFFFFF");
        px(ctx, bx - 4, cy - 2, 8, 4, "#FFFFFF");
      }
    } else if (kind === "wide") {
      glow(ctx, "#14FF76", 7);
      px(ctx, cx - 10, cy + 4, 20, 3, "#23D574");
      px(ctx, cx - 5, cy + 1, 10, 4, "#59FF8C");
      px(ctx, cx - 2, cy - 8, 4, 10, "#19FF64");
      px(ctx, cx - 1, cy - 8, 2, 11, "#E4FFF0");
      for (const dx of [-1, 1]) {
        px(ctx, cx + dx * 5 - 1, cy - 6, 2, 2, "#A2FF91");
        px(ctx, cx + dx * 7 - 1, cy - 4, 2, 2, "#4AFF7E");
      }
      noGlow(ctx);
    }
    return;
  }
  glow(ctx, col, 7);
  px(ctx, x, y, w, h, col);
  noGlow(ctx);
  px(ctx, x, y, w, 2, shade(col, 0.45));
  px(ctx, x, y + 2, 2, h - 2, shade(col, 0.3));
  px(ctx, x, y + h - 2, w, 2, shade(col, -0.4));
  px(ctx, x + w - 2, y + 2, 2, h - 4, shade(col, -0.28));
  px(ctx, x + 4, y + 4, 2, 2, "rgba(255,255,255,0.85)");
  px(ctx, x + 6, y + 4, 6, 2, "rgba(255,255,255,0.35)");
}
function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => clamp(Math.round(c * (1 + k)), 0, 255);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
export function court(ctx: Ctx, W: number, H: number, t: number, bottom=H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0A0F2E");
  g.addColorStop(0.6, "#070A1F");
  g.addColorStop(1, "#04050E");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, bottom);
  // layer 1: soft bokeh lights drifting
  const r = rng(9);
  for (let i = 0; i < 16; i++) {
    const x = r() * W,
      y = (r() * H + t * 0.006 * (1 + (i % 3))) % H,
      rad = 18 + r() * 40;
    const b = ctx.createRadialGradient(x, y, 0, x, y, rad);
    b.addColorStop(0, i % 2 ? "rgba(77,140,255,0.16)" : "rgba(255,79,216,0.12)");
    b.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = b;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // layer 2: a perspective floor grid lit from below
  ctx.save();
  ctx.strokeStyle = "rgba(54,226,245,0.10)";
  ctx.lineWidth = 1;
  const hy = H * 0.35;
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 8, hy);
    ctx.lineTo(W / 2 + i * (8 + 62 * (bottom-hy)/(H-hy)), bottom);
    ctx.stroke();
  }
  for (let j = 1; j <= 12; j++) {
    const k = Math.pow(j / 12, 2);
    const y = hy + k * (H - hy);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.restore();
  const floor = ctx.createRadialGradient(W / 2, H, 0, W / 2, H, W * 0.9);
  floor.addColorStop(0, "rgba(54,226,245,0.14)");
  floor.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 0, W, bottom);
}
