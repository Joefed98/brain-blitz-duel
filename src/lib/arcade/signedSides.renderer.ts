/**
 * The room round the arena for the signed December 2026 Retro looks (Tempo, Fission, Spacewalk, Rally, Wavefront): on a wide screen
 * the scenery runs on beside the play area in the look's own colours, quieter the further out it goes. Display only,
 * static, painted once a size; it meets the colours the look itself has at its edges. Older stamps keep their own.
 */
import { artHash } from "./art.renderer";
import type { ArenaScenePainter, ArenaSceneView } from "./arenaScene.renderer";

type Ctx = CanvasRenderingContext2D;
type Stops = readonly (readonly [number, string])[];

const EDGE = 2;

function down(c: Ctx, v: ArenaSceneView, stops: Stops): void {
  const g = c.createLinearGradient(0, 0, 0, v.worldH);
  for (const [at, ink] of stops) g.addColorStop(at, ink);
  c.fillStyle = g;
  c.fillRect(v.left, v.top, v.right - v.left, v.bottom - v.top);
}
/** Both sides, from the arena's edge outwards. */
const sides = (v: ArenaSceneView): { x: number; dir: -1 | 1; w: number }[] => [
  { x: EDGE, dir: -1 as const, w: EDGE - v.left },
  { x: v.worldW - EDGE, dir: 1 as const, w: v.right - v.worldW + EDGE },
].filter((s) => s.w > EDGE + 0.5);
/** A wash that starts at the arena's edge and is gone `reach` further out. */
function wash(c: Ctx, v: ArenaSceneView, side: { x: number; dir: -1 | 1; w: number }, reach: number, rgb: string, alpha: number): void {
  const g = c.createLinearGradient(side.x, 0, side.x + side.dir * reach, 0);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.4, `rgba(${rgb},${alpha * 0.35})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(side.dir < 0 ? side.x - side.w : side.x, v.top, side.w, v.bottom - v.top);
}
/** The far ends settle dark, so the panels over them read clearly. */
function far(c: Ctx, v: ArenaSceneView, rgb: string, alpha: number): void {
  for (const s of sides(v)) {
    const g = c.createLinearGradient(s.x, 0, s.x + s.dir * s.w, 0);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(0.25, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${alpha})`);
    c.fillStyle = g;
    c.fillRect(s.dir < 0 ? s.x - s.w : s.x, v.top, s.w, v.bottom - v.top);
  }
}
function specks(c: Ctx, v: ArenaSceneView, seed: number, inks: readonly string[], area: number, alpha: number): void {
  for (const s of sides(v)) {
    const n = Math.min(260, Math.round((s.w * (v.bottom - v.top)) / area));
    for (let i = 0; i < n; i++) {
      const h = artHash(i, seed + s.dir);
      c.globalAlpha = alpha * (0.4 + ((h >>> 5) % 5) * 0.15);
      c.fillStyle = inks[i % inks.length]!;
      const size = (h >>> 27) % 8 === 0 ? 2 : 1;
      c.fillRect(Math.round(s.x + s.dir * ((h % 10007) / 10007) * s.w), Math.round(v.top + (((h >>> 14) % 10009) / 10009) * (v.bottom - v.top)), size, size);
    }
  }
  c.globalAlpha = 1;
}

/** Rally: the hall's dark violet blocks behind the rails, lit cyan on the left and pink on the right. */
export const rallySides: ArenaScenePainter = (c, v) => {
  down(c, v, [[0, "#141040"], [0.12, "#171049"], [0.55, "#140F42"], [1, "#161440"]]);
  const w = 34, h = 26;
  for (const s of sides(v)) {
    for (let col = 0; col * w < s.w; col++) {
      for (let row = Math.floor(v.top / h); row * h < v.bottom; row++) {
        const lit = artHash(col * 97 + row, 611 + s.dir) % 100;
        c.fillStyle = lit < 14 ? "rgba(116,72,226,0.16)" : lit < 45 ? "rgba(92,60,190,0.08)" : "rgba(8,6,30,0.18)";
        c.fillRect(s.dir < 0 ? s.x - (col + 1) * w : s.x + col * w, row * h, w - 2, h - 2);
      }
    }
    wash(c, v, s, 150, s.dir < 0 ? "40,190,255" : "255,70,220", 0.2);
  }
  far(c, v, "5,4,20", 0.72);
};

/** Tempo: the city of level bars runs on, dimmer block by block, over the violet haze at its feet. */
export const beatSides: ArenaScenePainter = (c, v) => {
  down(c, v, [[0, "#191038"], [0.3, "#22124F"], [0.5, "#2C1766"], [0.7, "#1A1040"], [1, "#0D0A24"]]);
  const cell = 7, inks = ["#36C8C8", "#F08A4A", "#8A5CF0", "#4E86F0", "#C45CE8"];
  const foot = v.worldH * 0.42;
  for (const s of sides(v)) {
    for (let col = 0; col * cell < s.w; col++) {
      const block = Math.floor(col / 4);
      const tall = 0.35 + (artHash(block, 71 + s.dir) % 100) / 160 + (artHash(col, 73) % 100) / 700;
      const top = foot * (1 - Math.min(1, tall));
      const near = Math.max(0.1, 0.62 * (1 - (col * cell) / 330));
      c.fillStyle = inks[artHash(block, 79 + s.dir) % inks.length]!;
      for (let y = top; y < foot; y += cell) {
        c.globalAlpha = near * Math.min(1, ((foot - y) / foot) * 1.7);
        c.fillRect(Math.round(s.dir < 0 ? s.x - (col + 1) * cell : s.x + col * cell), Math.round(y), cell - 2, cell - 2);
      }
    }
    c.globalAlpha = 1;
    wash(c, v, s, 120, "112,66,226", 0.24);
  }
  far(c, v, "8,5,22", 0.7);
};

const burstSides = new Map<number, ArenaScenePainter>();
/** Fission: the chamber's dark green wall, and its lit floor (`chamberFloor` of the world's height) running out both ways. */
export function fissionSides(worldH: number): ArenaScenePainter {
  let paint = burstSides.get(worldH);
  if (!paint) {
    paint = (c, v) => {
      down(c, v, [[0, "#071513"], [0.45, "#071B19"], [0.8, "#061312"], [1, "#071815"]]);
      specks(c, v, 311, ["#3DFFE0", "#7BE8C8"], 5200, 0.4);
      const y = Math.round(worldH * (1 - 0.0366));
      const g = c.createLinearGradient(0, y, 0, worldH);
      g.addColorStop(0, "#11503F");
      g.addColorStop(0.35, "#0A3329");
      g.addColorStop(1, "#07261E");
      c.fillStyle = g;
      c.fillRect(v.left, y, v.right - v.left, v.bottom - y);
      for (const s of sides(v)) {
        const x = s.dir < 0 ? s.x - s.w : s.x;
        const out = c.createLinearGradient(s.x, 0, s.x + s.dir * s.w, 0);
        for (const [dy, dh, a] of [[-4, 10, 0.16], [-1, 4, 0.5], [0, 2, 0.95]] as const) {
          out.addColorStop(0, "rgba(61,255,224,1)");
          out.addColorStop(1, "rgba(61,255,224,0.12)");
          c.globalAlpha = a;
          c.fillStyle = out;
          c.fillRect(x, y + dy, s.w, dh);
        }
        c.globalAlpha = 1;
      }
      far(c, v, "2,8,8", 0.6);
    };
    burstSides.set(worldH, paint);
  }
  return paint;
}

/** Wavefront: the first wave's near-black violet sky and its small stars. */
export const fleetSides: ArenaScenePainter = (c, v) => {
  down(c, v, [[0, "#08061F"], [0.3, "#06051A"], [0.65, "#040411"], [1, "#02030A"]]);
  specks(c, v, 409, ["#FFFFFF", "#B9C4FF", "#8E9BE8"], 2600, 0.5);
};

const padSides = new WeakMap<ArenaScenePainter, ArenaScenePainter>();
/** Spacewalk: its own space either side (`space`), and the start pad's deck running on under the world. */
export function spacewalkSides(space: ArenaScenePainter): ArenaScenePainter {
  let paint = padSides.get(space);
  if (!paint) {
    paint = (c, v) => {
      space(c, v);
      const h = v.bottom - v.worldH;
      if (h <= 0.01) return;
      const g = c.createLinearGradient(0, v.worldH, 0, v.bottom);
      g.addColorStop(0, "#1B2140");
      g.addColorStop(1, "#10142C");
      c.fillStyle = g;
      c.fillRect(v.left, v.worldH - 1, v.right - v.left, h + 1);
      // The arena's box can end a few px above the world's own height (a home-screen app): the deck starts under it.
      c.fillStyle = "#1B2140";
      c.fillRect(0, v.worldH - 20, v.worldW, 20);
    };
    padSides.set(space, paint);
  }
  return paint;
}
