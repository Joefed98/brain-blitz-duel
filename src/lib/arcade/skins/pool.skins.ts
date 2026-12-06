/**
 * Cue Ball's skins and world theme (wave 2, E1; docs/art/wave-2/items/game-skin/cue-ball--*.html,
 * items/world-theme/cue-ball--neon-table.html). Display only: every ball is painted inside its own draw radius
 * (POOL_BALL_DRAW_R, the sim's radius + 1.5), so sizes and hit areas are the default's; the table keeps every rail,
 * cushion, jaw and pocket where the default draws them.
 *
 * Spots and stripes stay told apart in every skin (a spot is the body with its spot, a stripe the body with a broad
 * band), so the set rule (poolRev 4) reads as it does by default.
 */
import type { ArenaSceneView } from "../arenaScene.renderer";
import { POOL_BAULK_Y, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_JAWS, POOL_POCKETS, POOL_RAIL, POOL_W, POOL_H } from "../pool";
import { glossSphere } from "./gloss.renderer";
import type { ContrastPair, GameLook } from "./look";
import { sceneImage } from "./sceneImages";
import { skinRedrawn } from "./redrawPreview";

const FONT = "'Archivo', system-ui, sans-serif";
const px = (u: number) => u / 256;
const BLACK = 8;

export type PoolBallKind = "pixel" | "galaxy" | "neon" | "neon8" | "neontable";

/** The neon colour of each ball (Neon ball set and the Neon Table): the art's cue cyan, pink 8 and gold 5, the rest in their own hue. */
export const POOL_NEON: Readonly<Record<number, string>> = {
  1: "#FFF06A",
  2: "#4D7CFF",
  3: "#FF3D5A",
  4: "#B07CFF",
  5: "#F2C14E",
  6: "#3DFF9A",
  7: "#FF7A3D",
  8: "#FF3DCB",
};
/**
 * The same neon set on the default green cloth: the art's hues lifted until each reaches the contrast check's 3:1
 * against every shade of the cloth (#1B6342 the lightest since the Sports overhaul; lifted for #1F6B45); the art's cyan, gold, yellow and green already do.
 */
export const POOL_NEON_ON_CLOTH: Readonly<Record<number, string>> = {
  1: "#FFF06A",
  2: "#99B8FF",
  3: "#FF96A2",
  4: "#C9A6FF",
  5: "#F2C14E",
  6: "#3DFF9A",
  7: "#FFA066",
  8: "#FF8FE0",
};
const NEON_BODY = "#0A0820";
const CYAN = "#22E4FF";
const PINK = "#FF3DCB";

/** The pixel set's colours: the art's cue, black and red, the rest the default's hues. */
const PIXEL: Readonly<Record<number, string>> = {
  1: "#F2C230",
  2: "#1F4FBF",
  3: "#E5243F",
  4: "#5B2A86",
  5: "#E8752A",
  6: "#1E7A3E",
  7: "#7A1F2A",
  8: "#111318",
};

/** The painter a ball takes under a look, or null for the default ball. */
export function poolBallKind(look: GameLook, id: number): PoolBallKind | null {
  switch (look.skin) {
    case "game-skin.cue-ball.pixel-pool":
      return "pixel";
    case "game-skin.cue-ball.galaxy-set":
      return "galaxy";
    case "game-skin.cue-ball.neon-ball-set":
      return "neon";
    case "game-skin.cue-ball.neon-8-ball":
      if (id === BLACK) return "neon8";
      break;
  }
  return look.world ? "neontable" : null;
}

const hueOf = (id: number) => (id > 8 ? id - 8 : id);

function numberText(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, r: number, colour: string, stripe: boolean, turn: number, weight = 800): void {
  if (r < 7) return;
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${Math.max(4, r * (stripe ? 0.6 : 0.5))}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (turn) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.fillText(String(id), r * 0.04, 0);
    ctx.restore();
  } else ctx.fillText(String(id), x, y + r * 0.04);
}

/** The art's soft highlight: a white disc up and to the left (r 4 of 19 at −6, −7). */
function highlight(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha = 0.4): void {
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  ctx.arc(x - (r * 6) / 19, y - (r * 7) / 19, (r * 4) / 19, 0, Math.PI * 2);
  ctx.fill();
}

/** A neon ring ball: the dark body, its neon rim (2 of 19) and a faint halo just inside the draw radius. */
/** A ball's neon colour: Neon 8-ball's cyan 8, else the set's (the art's on the Neon Table's dark cloth, lifted on green). */
export function poolNeonColour(kind: PoolBallKind, id: number, darkCloth: boolean): string {
  if (id === POOL_CUE) return CYAN;
  if (kind === "neon8") return CYAN;
  if (kind === "neontable" && id === BLACK) return "#FFFFFF";
  return (darkCloth ? POOL_NEON : POOL_NEON_ON_CLOTH)[hueOf(id)]!;
}

function neonBall(ctx: CanvasRenderingContext2D, kind: PoolBallKind, id: number, x: number, y: number, r: number, turn: number, darkCloth: boolean): void {
  const tableBalls = kind === "neontable";
  const cue = id === POOL_CUE;
  const stripe = id >= 9;
  if (cue && tableBalls) {
    // The Neon Table's cue ball: bright, with a white glow.
    const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r);
    g.addColorStop(0, "#E8FFFF");
    g.addColorStop(1, "#BFF6FF");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    highlight(ctx, x, y, r, 0.6);
    return;
  }
  const black = id === BLACK && tableBalls;
  const neon = poolNeonColour(kind, id, darkCloth);
  // The rim: the skins' 2 of 19 (cue-ball--neon-8-ball / --neon-ball-set), the Neon Table's own balls 2.5 of 11.
  const lw = Math.max(1, tableBalls ? (r * 2.5) / 11 : (r * 2) / 19);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = black ? "#000000" : NEON_BODY;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  if (stripe) {
    ctx.fillStyle = neon;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x - r, y - r * 0.36, r * 2, r * 0.72);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // The rim, inside the radius (the source's glow falls outside the ball, past its draw circle, so it isn't drawn;
  // the Neon Table's balls keep a faint inner halo for it).
  ctx.strokeStyle = neon;
  if (tableBalls) {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = lw * 1.6;
    ctx.beginPath();
    ctx.arc(x, y, r - lw * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r - lw / 2, 0, Math.PI * 2);
  ctx.stroke();
  if (!cue) numberText(ctx, id, x, y, r, stripe ? NEON_BODY : neon, stripe, turn, 900);
  highlight(ctx, x, y, r);
}

const GOLD_STOPS: readonly [number, string][] = [
  [0, "#FFF3C4"],
  [0.35, "#F2C14E"],
  [0.7, "#C8902A"],
  [1, "#FFE08A"],
];

function galaxyBall(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, r: number, turn: number): void {
  const cue = id === POOL_CUE;
  const stripe = id >= 9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  if (cue) {
    ctx.fillStyle = "#E8E4FF";
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  } else {
    const gx = x - r + 0.4 * 2 * r;
    const gy = y - r + 0.35 * 2 * r;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 0.8 * 2 * r);
    if (id === BLACK) {
      g.addColorStop(0, "#2A2440");
      g.addColorStop(0.6, "#07060F");
      g.addColorStop(1, "#000000");
    } else {
      g.addColorStop(0, "#FF8FD6");
      g.addColorStop(0.55, "#9D2B9A");
      g.addColorStop(1, "#2A0838");
    }
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    // Stars (the art's 0.9 specks), fixed per ball.
    ctx.fillStyle = "#FFFFFF";
    for (const [dx, dy] of [[-0.42, 0.21], [0.42, 0.53], [0.21, -0.63], [-0.32, 0.74]] as const) {
      ctx.beginPath();
      ctx.arc(x + dx * r, y + dy * r, Math.max(0.35, (r * 0.9) / 19), 0, Math.PI * 2);
      ctx.fill();
    }
    if (stripe) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(x - r, y - r * 0.36, r * 2, r * 0.72);
    } else {
      const sr = (r * 8.5) / 19;
      if (id === BLACK) {
        const gg = ctx.createLinearGradient(x - sr, y - sr, x - sr + 0.4 * 2 * sr, y + sr);
        for (const [o, c] of GOLD_STOPS) gg.addColorStop(o, c);
        ctx.fillStyle = gg;
      } else ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(x, y, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  const lw = Math.max(0.8, (r * 2) / 19);
  ctx.strokeStyle = id === BLACK ? "#F2C14E" : "#06080F";
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(x, y, r - lw / 2, 0, Math.PI * 2);
  ctx.stroke();
  if (!cue) numberText(ctx, id, x, y, r, "#06080F", stripe, turn, 900);
  highlight(ctx, x, y, r);
}

/* The pixel set: a 10 × 10 disc (the art's mask), a white 4 × 4 spot, a pale corner pixel. */
const MASK: readonly (readonly [number, number])[] = [
  [3, 6],
  [1, 8],
  [1, 8],
  [0, 9],
  [0, 9],
  [0, 9],
  [0, 9],
  [1, 8],
  [1, 8],
  [3, 6],
];
/** 3 × 5 pixel digits. */
const DIGITS: Readonly<Record<string, readonly string[]>> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

function pixelBall(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, rDraw: number, turn: number): void {
  // The 10 × 10 grid's farthest corner (row 1's ends) sits 4√2 cells out: scaled so it stays inside the draw radius.
  const r = rDraw / ((4 * Math.SQRT2) / 5);
  const p = (r * 2) / 10;
  const x0 = x - r;
  const y0 = y - r;
  const cue = id === POOL_CUE;
  const stripe = id >= 9;
  const body = cue ? "#F5F5F0" : PIXEL[hueOf(id)]!;
  for (let row = 0; row < 10; row++) {
    const [a, b] = MASK[row]!;
    ctx.fillStyle = stripe && row >= 3 && row <= 6 ? "#F5F5F0" : body;
    ctx.fillRect(x0 + a * p, y0 + row * p, (b - a + 1) * p, p);
  }
  if (!cue && !stripe) {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x0 + 3 * p, y0 + 3 * p, 4 * p, 4 * p);
  }
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  ctx.fillRect(x0 + 1 * p, y0 + 2 * p, p, p);
  if (cue || rDraw < 7) return;
  const text = String(id);
  const u = text.length === 1 ? p * 0.7 : p * 0.5;
  const w = text.length * 3 * u + (text.length - 1) * u;
  ctx.save();
  ctx.translate(x, y);
  if (turn) ctx.rotate(turn);
  ctx.fillStyle = "#06080F";
  for (let k = 0; k < text.length; k++) {
    const g = DIGITS[text[k]!]!;
    for (let gy = 0; gy < 5; gy++)
      for (let gx = 0; gx < 3; gx++) if (g[gy]![gx] === "1") ctx.fillRect(-w / 2 + k * 4 * u + gx * u, -2.5 * u + gy * u, u, u);
  }
  ctx.restore();
}

/** One ball's face under a skin or the theme (r: its draw radius). */
export function paintPoolSkinBall(ctx: CanvasRenderingContext2D, kind: PoolBallKind, id: number, x: number, y: number, r: number, turn: number, darkCloth: boolean): void {
  if (kind === "pixel") pixelBall(ctx, id, x, y, r, turn);
  else if (kind === "galaxy") galaxyBall(ctx, id, x, y, r, turn);
  else neonBall(ctx, kind, id, x, y, r, turn, darkCloth);
  if (!skinRedrawn(POOL_KIND_ITEMS[kind])) return;
  // The second pass: the Blender-rendered light of a real ball (clear-coated resin, or glass for the neon sets) laid
  // over the ball's own face with hard-light (its mid-grey leaves the colour as it is); the first pass's finish while
  // the image loads.
  const glass = kind === "neon" || kind === "neon8";
  const light = kind === "neontable" ? null : sceneImage(glass ? "pool.glass" : kind === "pixel" ? "pool.pixel" : "pool.gloss");
  if (light) {
    ctx.save();
    ctx.beginPath();
    if (kind === "pixel") {
      // The pixel set keeps its pixels: its light is one value a cell of its 10 × 10 grid, clipped to the grid's rows.
      const pr = r / ((4 * Math.SQRT2) / 5);
      const p = (pr * 2) / 10;
      for (let row = 0; row < 10; row++) {
        const [a, b] = MASK[row]!;
        ctx.rect(x - pr + a * p, y - pr + row * p, (b - a + 1) * p, p);
      }
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.globalCompositeOperation = "hard-light";
      ctx.drawImage(light, x - pr, y - pr, pr * 2, pr * 2);
    } else {
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalCompositeOperation = "hard-light";
      ctx.drawImage(light, x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
    if (glass) {
      // The neon rim, bright again over the light.
      const lw = Math.max(1, (r * 2) / 19);
      ctx.strokeStyle = poolNeonColour(kind, id, darkCloth);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(x, y, r - lw / 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }
  poolBallFinish(ctx, kind, id, x, y, r, darkCloth);
}

/* ============================== The redraws (phase 2 step 4) ============================== */

/** The catalogue item each painter belongs to (the Neon Table's own balls are the Keep world theme's). */
const POOL_KIND_ITEMS: Readonly<Record<PoolBallKind, string>> = {
  pixel: "game-skin.cue-ball.pixel-pool",
  galaxy: "game-skin.cue-ball.galaxy-set",
  neon: "game-skin.cue-ball.neon-ball-set",
  neon8: "game-skin.cue-ball.neon-8-ball",
  neontable: "world-theme.cue-ball.neon-table",
};

/**
 * The art kit's finish over a skinned ball, inside its draw radius: the gloss (a broad diffuse lit from the top left,
 * one tight highlight, a soft rim); the pixel set takes it in whole pixels (stepped shade and a pixel highlight).
 */
function poolBallFinish(ctx: CanvasRenderingContext2D, kind: PoolBallKind, id: number, x: number, y: number, rDraw: number, darkCloth: boolean): void {
  if (kind === "neon" || kind === "neon8") {
    // A glass ball lit from inside: its neon colour carried through to the far side, then the gloss.
    const c = poolNeonColour(kind, id, darkCloth);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, rDraw, 0, Math.PI * 2);
    ctx.clip();
    const g = ctx.createRadialGradient(x + rDraw * 0.3, y + rDraw * 0.35, 0, x + rDraw * 0.3, y + rDraw * 0.35, rDraw * 0.95);
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = g;
    ctx.fillRect(x - rDraw, y - rDraw, rDraw * 2, rDraw * 2);
    ctx.restore();
  }
  if (kind !== "pixel") {
    glossSphere(ctx, x, y, rDraw, kind === "galaxy" ? 1 : 0.6);
    if (kind === "neon" || kind === "neon8") {
      // The neon rim, bright again over the shade, with a white core on its lit side.
      const lw = Math.max(1, (rDraw * 2) / 19);
      ctx.strokeStyle = poolNeonColour(kind, id, darkCloth);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(x, y, rDraw - lw / 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      ctx.lineWidth = Math.max(0.5, lw * 0.35);
      ctx.beginPath();
      ctx.arc(x, y, rDraw - lw / 2, Math.PI * 0.95, Math.PI * 1.55);
      ctx.stroke();
    }
    return;
  }
  const r = rDraw / ((4 * Math.SQRT2) / 5);
  const p = (r * 2) / 10;
  const x0 = x - r;
  const y0 = y - r;
  for (let row = 0; row < 10; row++) {
    const [a, b] = MASK[row]!;
    for (let col = a; col <= b; col++) {
      // Distance from the key light's spot (cell 3, 2), in cells: three shade steps away from it.
      const d = Math.hypot(col - 3, row - 2.5);
      const shade = d > 7 ? 0.42 : d > 5.5 ? 0.26 : d > 4 ? 0.12 : 0;
      if (shade) {
        ctx.fillStyle = `rgba(0,0,0,${shade})`;
        ctx.fillRect(x0 + col * p, y0 + row * p, p, p);
      }
    }
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillRect(x0 + 2 * p, y0 + 2 * p, p, p);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(x0 + 3 * p, y0 + 2 * p, p, p);
  ctx.fillRect(x0 + 2 * p, y0 + 3 * p, p, p);
}

/* ============================== The Neon Table ============================== */

type RoundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => void;

/** The table under the Neon Table theme: a black table, a faint cyan grid, neon rails and glowing pockets. */
export function paintNeonTable(ctx: CanvasRenderingContext2D, roundRect: RoundRect): void {
  // Stage 12 A4: the table rendered in the studio from the sim's own rails and pockets (black lacquer, a cyan tube in
  // the rail's channel, night cloth with its printed grid, gunmetal castings, pink-lit pockets;
  // docs/design/game-art/sports/render_pool_table.py --theme=neon), behind its switch; the jaws and baulk line drawn
  // over it as below. The painted table until the image arrives.
  const rendered = skinRedrawn(NEON_TABLE_ITEM) ? sceneImage("pool.neon-table") : null;
  if (rendered) {
    ctx.fillStyle = "#05040F";
    ctx.fillRect(0, 0, POOL_W, POOL_H);
    ctx.drawImage(rendered, 0, 0, POOL_W, POOL_H);
    paintNeonMarks(ctx);
    return;
  }
  const rl = POOL_CL - POOL_RAIL;
  const rr = POOL_CR + POOL_RAIL;
  const rt = POOL_CT - POOL_RAIL;
  const rb = POOL_CB + POOL_RAIL;
  ctx.fillStyle = "#05040F";
  ctx.fillRect(0, 0, POOL_W, POOL_H);
  ctx.fillStyle = NEON_BODY;
  roundRect(ctx, rl, rt, rr - rl, rb - rt, 16);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = CYAN;
  ctx.shadowBlur = 6;
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 3;
  roundRect(ctx, rl + 1.5, rt + 1.5, rr - rl - 3, rb - rt - 3, 15);
  ctx.stroke();
  ctx.restore();
  // The cloth with its faint grid.
  ctx.fillStyle = "#06242C";
  ctx.fillRect(POOL_CL - 6, POOL_CT - 6, POOL_CR - POOL_CL + 12, POOL_CB - POOL_CT + 12);
  ctx.save();
  ctx.beginPath();
  ctx.rect(POOL_CL, POOL_CT, POOL_CR - POOL_CL, POOL_CB - POOL_CT);
  ctx.clip();
  ctx.strokeStyle = "rgba(34,228,255,0.12)";
  ctx.lineWidth = 0.6;
  for (let x = POOL_CL + 24; x < POOL_CR; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, POOL_CT);
    ctx.lineTo(x, POOL_CB);
    ctx.stroke();
  }
  for (let y = POOL_CT + 24; y < POOL_CB; y += 24) {
    ctx.beginPath();
    ctx.moveTo(POOL_CL, y);
    ctx.lineTo(POOL_CR, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(34,228,255,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(POOL_CL, POOL_BAULK_Y);
  ctx.lineTo(POOL_CR, POOL_BAULK_Y);
  ctx.stroke();
  ctx.restore();
  // The cushions' edge.
  ctx.strokeStyle = "rgba(34,228,255,0.45)";
  ctx.lineWidth = 1;
  ctx.strokeRect(POOL_CL + 0.5, POOL_CT + 0.5, POOL_CR - POOL_CL - 1, POOL_CB - POOL_CT - 1);
  // Pockets: black with a glowing pink ring, the shapes the default draws.
  for (const p of POOL_POCKETS) {
    const x = px(p.x);
    const y = px(p.y);
    const r = px(p.r);
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    if (p.corner) ctx.arc(x, y, r, 0, Math.PI * 2);
    else {
      const sx = x < POOL_W / 2 ? -1 : 1;
      ctx.arc(x, y, r, sx < 0 ? Math.PI / 2 : -Math.PI / 2, sx < 0 ? Math.PI * 1.5 : Math.PI / 2);
      ctx.lineTo(x, y - r);
    }
    ctx.fill();
    ctx.save();
    ctx.shadowColor = PINK;
    ctx.shadowBlur = 6;
    ctx.strokeStyle = PINK;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }
  paintNeonJaws(ctx);
}

const NEON_TABLE_ITEM = "world-theme.cue-ball.neon-table";

/** Whether the Neon Table draws its studio render (its switch), for the renderer's layer cache: repaint on arrival. */
export function neonTableLayerKey(): string {
  if (!skinRedrawn(NEON_TABLE_ITEM)) return "";
  return sceneImage("pool.neon-table") ? ":nt2" : ":nt";
}

/** Over the rendered Neon Table: the baulk line and the jaws, as the painted table draws them. */
function paintNeonMarks(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(POOL_CL, POOL_CT, POOL_CR - POOL_CL, POOL_CB - POOL_CT);
  ctx.clip();
  ctx.strokeStyle = "rgba(34,228,255,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(POOL_CL, POOL_BAULK_Y);
  ctx.lineTo(POOL_CR, POOL_BAULK_Y);
  ctx.stroke();
  ctx.restore();
  paintNeonJaws(ctx);
}

/** The jaws, in cyan (where the cushions meet the pockets). */
function paintNeonJaws(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "rgba(34,228,255,0.7)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (const j of POOL_JAWS) {
    ctx.beginPath();
    ctx.moveTo(px(j.ax), px(j.ay));
    ctx.lineTo(px(j.bx), px(j.by));
    ctx.stroke();
  }
  ctx.lineCap = "butt";
}

/** The Neon Table's cue: a glowing gold shaft and a cyan tip (the art's 6 px cue, tapered as the default). */
export function drawNeonCue(ctx: CanvasRenderingContext2D, tipX: number, tipY: number, angle: number, len: number): void {
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(angle);
  const half = (x: number) => 1.8 + (2.8 * x) / len;
  const body = (x0: number, x1: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x0, -half(x0));
    ctx.lineTo(x1, -half(x1));
    ctx.lineTo(x1, half(x1));
    ctx.lineTo(x0, half(x0));
    ctx.closePath();
    ctx.fill();
  };
  ctx.shadowColor = "#F2C14E";
  ctx.shadowBlur = 5;
  body(16, len, "#F2C14E");
  ctx.shadowBlur = 0;
  body(0, 16, CYAN);
  ctx.restore();
}

/** The room round the Neon Table: deep night with a faint cyan spill. */
export function POOL_NEON_SCENE(ctx: CanvasRenderingContext2D, view: ArenaSceneView): void {
  const w = view.right - view.left;
  const h = view.bottom - view.top;
  ctx.fillStyle = "#05040F";
  ctx.fillRect(view.left, view.top, w, h);
  const cx = POOL_W / 2;
  const cy = POOL_H / 2;
  const g = ctx.createRadialGradient(cx, cy, 80, cx, cy, Math.max(w, h) * 0.75);
  g.addColorStop(0, "rgba(34,228,255,0.10)");
  g.addColorStop(1, "rgba(34,228,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(view.left, view.top, w, h);
}

/* ============================== The contrast check ============================== */

// The default felt (concept C, the Sports overhaul, 15 Nov 2026): pool.renderer.ts POOL_CLOTH and POOL_CLOTH_EDGE.
const CLOTH = ["#1B6342", "#14523A"];
const NEON_CLOTH = ["#06242C"];
// The studio Neon Table's night cloth (stage 12 A4), read from its render: the cloth's median and its lightest 5 %
// (the printed grid).
const NEON_CLOTH_V2 = ["#122127", "#25444C"];

/** What each Cue Ball look must keep visible: the cue ball, the black and a spot and a stripe, on the cloth. */
export function poolContrast(look: GameLook): ContrastPair[] {
  const bg = look.world ? (skinRedrawn(NEON_TABLE_ITEM) ? NEON_CLOTH_V2 : NEON_CLOTH) : CLOTH;
  const out: ContrastPair[] = [];
  for (const id of [POOL_CUE, BLACK, 3, 11]) {
    const kind = poolBallKind(look, id);
    let colours: string[];
    if (kind === null) colours = id === POOL_CUE ? ["#F4F1E8"] : id === BLACK ? ["#111114", "#FBFAF5"] : ["#D22B2B", "#FBFAF5"];
    else if (kind === "pixel") colours = id === POOL_CUE ? ["#F5F5F0"] : [PIXEL[hueOf(id)]!, "#FFFFFF", "#F5F5F0"];
    else if (kind === "galaxy") colours = id === POOL_CUE ? ["#E8E4FF"] : id === BLACK ? ["#F2C14E"] : ["#FF8FD6", "#FFFFFF"];
    else if (kind === "neontable" && id === POOL_CUE) colours = ["#E8FFFF"];
    else colours = [poolNeonColour(kind, id, !!look.world)];
    out.push({ object: id === POOL_CUE ? "cue ball" : `ball ${id}`, colours, backgrounds: bg });
  }
  return out;
}
