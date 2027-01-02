/**
 * Live Curl Champ on the TV: the sheet lying on its side from above, thrown from the left, the house at the right. It goes along with a stone
 * as it runs. Each player's stones are their own colour, as their stacks are. In the canvas's own pixels.
 */
import { BACK_FAR, BUTTON_R, CU, CURL_TRAVEL, EIGHT_FOOT_R, FOUR_FOOT_R, HOG_FAR, HOG_NEAR, HOUSE_R, SHEET_HALF_W, STONE_R, type CurlingState } from "@/lib/arcade/curling";
import { FLECKS } from "@/lib/arcade/curlingGuide.renderer";

const TAU = Math.PI * 2;
// design-lint-ignore-start: game art (the ice on the TV)
const INK = { ice: "#DCEBF7", edge: "#1A3FA6", line: "rgba(20,40,80,.38)", hog: "#C4152E", ring: "#1D5FD6", pale: "#EFF7FC", red: "#D21F36", frost: "rgba(255,255,255,.72)", fleck: "rgba(64,128,206,.5)", granite: "#B4BDCE", rim: "#3A4150", count: "#0B1A3C" };
// design-lint-ignore-end

export interface TvIce {
  sheet: Pick<CurlingState, "x" | "y" | "live" | "phase" | "active" | "frost">;
  /** Each stone's colour. */
  inks: readonly string[];
  /** A stone still in a hand, cm. */
  held: { x: number; y: number; ink: string } | null;
  counting: readonly { x: number; y: number }[];
  /** How far up the ice the picture's left edge is, cm. */
  from: number;
}
/** Where the picture's left edge belongs: the house and a little before it, or with the stone on its way. */
export const TV_HOUSE = 725;
export const tvFrom = (stoneY: number | null): number => (stoneY === null ? TV_HOUSE : Math.max(TV_HOUSE, Math.min(HOG_NEAR + 260, stoneY + 300)));

export function drawCurlTv(ctx: CanvasRenderingContext2D, { sheet, inks, held, counting, from }: TvIce, { width, height }: { width: number; height: number }): void {
  const wall = height * 0.03;
  const k = (height - 2 * wall) / (2 * SHEET_HALF_W);
  const X = (y: number) => (from - y) * k;
  const Y = (x: number) => height / 2 + x * k;
  ctx.fillStyle = INK.edge;
  ctx.fillRect(0, 0, width, height);
  const back = X(BACK_FAR - 90);
  ctx.fillStyle = INK.ice;
  ctx.fillRect(0, wall, Math.min(width, back), height - 2 * wall);
  const disc = (r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(X(0), Y(0), r * k, 0, TAU);
    ctx.fill();
  };
  disc(HOUSE_R, INK.ring);
  disc(EIGHT_FOOT_R, INK.pale);
  disc(FOUR_FOOT_R, INK.red);
  disc(BUTTON_R, INK.pale);
  const running = sheet.phase === CURL_TRAVEL;
  for (const [a, b] of sheet.frost?.[running ? sheet.active : sheet.x.length] ?? []) {
    ctx.fillStyle = INK.frost;
    ctx.fillRect(X(a), wall, (a - b) * k, height - 2 * wall);
    ctx.fillStyle = INK.fleck;
    for (const [fx, fy, size] of FLECKS) ctx.fillRect(X(a - (a - b) * fy), Y(fx * (SHEET_HALF_W - 6)), size * 2.4 * k, size * 1.6 * k);
  }
  ctx.strokeStyle = INK.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, Y(0));
  ctx.lineTo(back, Y(0));
  for (const y of [0, BACK_FAR]) {
    ctx.moveTo(X(y), wall);
    ctx.lineTo(X(y), height - wall);
  }
  ctx.stroke();
  ctx.fillStyle = INK.hog;
  for (const y of [HOG_FAR, HOG_NEAR]) ctx.fillRect(X(y) - 5, wall, 10, height - 2 * wall);
  const stone = (x: number, y: number, ink: string) => {
    const r = STONE_R * k;
    for (const [grow, fill, off] of [[1.06, "rgba(10,20,50,.28)", 5], [1, INK.rim, 0], [0.9, INK.granite, 0], [0.62, ink, 0]] as const) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(X(y) + off, Y(x) + off, r * grow, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = INK.rim;
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(X(y) - r * 0.36, Y(x));
    ctx.lineTo(X(y) + r * 0.36, Y(x));
    ctx.stroke();
  };
  sheet.x.forEach((x, i) => sheet.live[i] && stone(x / CU, sheet.y[i]! / CU, inks[i]!));
  if (held) stone(held.x, held.y, held.ink);
  ctx.strokeStyle = INK.count;
  ctx.lineWidth = 6;
  for (const at of counting) {
    ctx.beginPath();
    ctx.arc(X(at.y), Y(at.x), STONE_R * k * 1.4, 0, TAU);
    ctx.stroke();
  }
}
