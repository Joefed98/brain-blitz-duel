/**
 * Don't Break the Chain's two signed finishes (December 2026), drawn over the board. Win: light picks out the last board's
 * charms in the order they were linked, then every charm flies into a gold necklace round the one that closed it. Loss: two
 * loose links fall and the light returns to the charms found on this board. Display only; `p` runs 0 to 1, 1 is settled.
 */
import type { ChainColour, ChainShape } from "@/lib/duel/types";
import { charmBox, charmUrl, linkUrl, looseLinkUrl } from "./charmArt";
import { chainNecklace } from "./chainField";

export interface ChainFinishScene {
  nodes: readonly { x: number; y: number; shape: ChainShape; colour: ChainColour }[];
  /** Each charm's place on the stage, a gem's size and how each hangs (degrees). */
  places: readonly { x: number; y: number }[];
  tilts: readonly number[];
  size: number;
  /** The charms linked on this board, in order. */
  path: readonly number[];
  w: number;
  h: number;
  /** The bottom of the cycle and chain. */
  head: number;
  /** The share of the chain made: where the loose links drop from. */
  made: number;
}
type Ctx = CanvasRenderingContext2D;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const chainRamp = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const GOLD = "255, 196, 70", BLUE = "98, 206, 232";
const LIGHTS: Record<ChainColour, string> = { BLUE: "70, 130, 255", RED: "255, 90, 100", GREEN: "54, 196, 140", YELLOW: "255, 214, 80" };

const pictures = new Map<string, HTMLImageElement>();
function picture(url: string): HTMLImageElement {
  let img = pictures.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    pictures.set(url, img);
  }
  return img;
}
/** Asks for every picture the finish draws, so its first frame has them. */
export function readyChainFinish(nodes: ChainFinishScene["nodes"]): void {
  for (const n of nodes) picture(charmUrl(n.shape, n.colour));
  picture(linkUrl(true));
  picture(linkUrl(false));
  picture(looseLinkUrl());
}
function place(c: Ctx, url: string, x: number, y: number, w: number, h: number, cx: number, cy: number, turn: number) {
  const img = picture(url);
  if (!img.complete || img.naturalWidth === 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.drawImage(img, -cx, -cy, w, h);
  c.restore();
}
function charm(c: Ctx, n: ChainFinishScene["nodes"][number], x: number, y: number, size: number, tilt: number) {
  const box = charmBox(size);
  place(c, charmUrl(n.shape, n.colour), x, y, box.w, box.h, box.cx, box.cy, (tilt * Math.PI) / 180);
}
function halo(c: Ctx, x: number, y: number, r: number, rgb: string, alpha: number) {
  if (alpha <= 0.004) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(0.45, `rgba(${rgb}, ${alpha * 0.55})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function glint(c: Ctx, x: number, y: number, half: number, alpha: number) {
  if (alpha <= 0.01) return;
  const g = c.createLinearGradient(x - half, 0, x + half, 0);
  g.addColorStop(0, "rgba(255, 255, 255, 0)");
  g.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
  g.addColorStop(1, "rgba(255, 255, 255, 0)");
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y, half, 1.7, 0, 0, Math.PI * 2);
  c.fill();
}
/** A shaft of light from (x, y), `near` wide there and `far` wide where it ends. */
function shaft(c: Ctx, x: number, y: number, tx: number, ty: number, near: number, far: number, rgb: string, alpha: number, fade: number, open = false) {
  if (alpha <= 0.004) return;
  const d = Math.hypot(tx - x, ty - y) || 1, nx = -(ty - y) / d, ny = (tx - x) / d, g = c.createLinearGradient(x, y, tx, ty);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  // It goes out inside its charm's glow, unless it runs off the stage.
  g.addColorStop(open ? 1 : 0.86, `rgba(${rgb}, ${alpha * fade})`);
  if (!open) g.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - nx * near, y - ny * near);
  c.lineTo(x + nx * near, y + ny * near);
  c.lineTo(tx + nx * far, ty + ny * far);
  c.lineTo(tx - nx * far, ty - ny * far);
  c.closePath();
  c.fill();
}

export function drawChainWin(c: Ctx, s: ChainFinishScene, p: number) {
  const { w, h, size } = s, ring = chainNecklace(s.nodes, w, h), fly = (i: number) => chainRamp(p, 0.5 + (i % 7) * 0.012, 0.7 + (i % 7) * 0.012);
  const n = s.nodes.length, links = chainRamp(p, 0.6, 0.76), lamp = { x: w / 2, y: s.head };
  // The necklace's links, flat under each charm and on edge between, through one another: a link on edge lies over the flat
  // one behind it and under the one ahead.
  if (links > 0) {
    c.save();
    c.globalAlpha = links;
    const link = (k: number, face: boolean, half = false) => {
      const mid = k + (face ? 0 : 0.5), a = ring.at(mid - 0.25), b = ring.at(mid + 0.25), pitch = Math.hypot(b.x - a.x, b.y - a.y) * 2, at = ring.at(mid);
      const lw = pitch * 1.2, lh = pitch, turn = Math.atan2(b.y - a.y, b.x - a.x);
      if (!half) return place(c, linkUrl(face), at.x, at.y, lw, lh, lw / 2, lh / 2, turn);
      const img = picture(linkUrl(face)), iw = img.naturalWidth, ih = img.naturalHeight;
      if (!img.complete || iw === 0) return;
      c.save();
      c.translate(at.x, at.y);
      c.rotate(turn);
      c.drawImage(img, 0, 0, iw / 2, ih, -lw / 2, -lh / 2, lw / 2, lh);
      c.restore();
    };
    for (let k = 0; k < n; k++) link(k, true);
    for (let k = 0; k < n; k++) link(k, false);
    for (let k = 0; k < n; k++) link(k, true, true);
    c.restore();
  }
  // The light over the finished necklace.
  const lit = chainRamp(p, 0.7, 0.86);
  s.nodes.forEach((node, i) => {
    const t = fly(i), from = s.places[i]!, to = ring.places[i]!, lift = Math.sin(Math.PI * t) * h * 0.03;
    charm(c, node, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - lift, size * (1 - 0.415 * t), s.tilts[i]! * (1 - t));
  });
  if (lit > 0) {
    const g = c.createLinearGradient(0, lamp.y - 41, 0, h * 0.93), spread = (h * 0.93 - (lamp.y - 41)) * 0.29;
    g.addColorStop(0, `rgba(214, 190, 120, ${0.36 * lit})`);
    g.addColorStop(0.5, `rgba(214, 190, 120, ${0.17 * lit})`);
    g.addColorStop(1, "rgba(214, 190, 120, 0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(w / 2 - 10, lamp.y - 41);
    c.lineTo(w / 2 + 10, lamp.y - 41);
    c.lineTo(w / 2 + spread, h * 0.93);
    c.lineTo(w / 2 - spread, h * 0.93);
    c.closePath();
    c.fill();
  }
  // The charm that closed the chain, in front of the light.
  const last = s.path.at(-1), grow = chainRamp(p, 0.5, 0.78);
  if (last !== undefined && grow > 0) {
    const from = s.places[last]!, node = s.nodes[last]!;
    c.save();
    c.globalAlpha = 1 - 0.14 * lit;
    charm(c, node, from.x + (ring.cx - from.x) * grow, from.y + (ring.cy - 3 - from.y) * grow, size + (ring.gem - size) * grow + ring.gem * 0.08 * Math.sin(Math.PI * chainRamp(p, 0.68, 0.84)), s.tilts[last]! * (1 - grow));
    c.restore();
  }
  if (lit > 0) {
    // The top charm hangs in front of the lamp.
    c.save();
    c.globalAlpha = lit;
    ring.places.forEach((to, i) => { if (to.y < ring.cy && Math.abs(to.x - w / 2) < 1) charm(c, s.nodes[i]!, to.x, to.y, size * 0.585, 0); });
    c.restore();
    halo(c, w / 2, ring.cy - ring.gem * 0.6, ring.gem * 0.27, GOLD, 0.75 * lit);
    glint(c, w / 2, ring.cy - ring.gem * 0.6, ring.gem * 0.36, 0.55 * lit);
    halo(c, w / 2 - ring.gem * 0.27, ring.cy - ring.gem * 0.34, ring.gem * 0.26, "226, 255, 240", 0.5 * lit);
    glint(c, w / 2 - ring.gem * 0.28, ring.cy - ring.gem * 0.3, ring.gem * 0.38, 0.75 * lit);
  }
  // The light picking out this board's charms, one after another.
  const count = s.path.length, gone = 1 - chainRamp(p, 0.5, 0.64);
  if (gone > 0) s.path.forEach((id, k) => {
    const at = s.places[id]!, on = chainRamp(p, 0.02 + (k / Math.max(1, count)) * 0.32, 0.08 + (k / Math.max(1, count)) * 0.32) * gone;
    const final = k === count - 1;
    if (final) shaft(c, w * 0.79, lamp.y - 4, at.x, h, 6, w * 0.27, LIGHTS[s.nodes[id]!.colour], 0.54 * on, 0.16, true);
    else shaft(c, lamp.x, lamp.y - 4, at.x, at.y, 2, size * 0.4, GOLD, 0.42 * on, 0.3);
    halo(c, at.x - size * 0.06, at.y - size * 0.1, size * 1.08, GOLD, (final ? 0.75 : 0.62) * on);
    glint(c, at.x - size * 0.13, at.y - size * 0.32, size * 0.95, 0.75 * on);
  });
}

export function drawChainLoss(c: Ctx, s: ChainFinishScene, p: number) {
  const { w, h, size, head } = s, dim = chainRamp(p, 0, 0.16) * (s.made >= 0.9 ? 0.62 : 1), on = chainRamp(p, 0.12, 0.34) * (1 - 0.5 * chainRamp(p, 0.62, 0.86));
  const shade = c.createLinearGradient(0, head, 0, h);
  shade.addColorStop(0, `rgba(1, 4, 12, ${0.26 * dim})`);
  shade.addColorStop(1, `rgba(1, 4, 12, ${0.52 * dim})`);
  c.fillStyle = shade;
  c.fillRect(0, head, w, h - head);
  for (const id of s.path) {
    const at = s.places[id]!, far = Math.hypot(at.x - w / 2, at.y - head);
    shaft(c, w / 2, head - 3, at.x, at.y, 2.5, Math.min(size * 0.62, far * 0.16 + 6), "122, 194, 220", 0.38 * on, 0.3);
    halo(c, at.x - size * 0.06, at.y - size * 0.06, size * 1.05, BLUE, 0.74 * on);
    halo(c, at.x - size * 0.2, at.y - size * 0.32, size * 0.42, "214, 246, 255", 0.9 * on);
    glint(c, at.x - size * 0.13, at.y - size * 0.32, size * 0.95, 0.85 * on);
  }
  // Two links come loose where the chain stopped, and drop.
  if (s.made <= 0) return;
  // Give the loose pair room to separate even when the break is at the left edge.
  const from = 20 + (w - 40) * s.made, side = from < 69 ? -1 : 1, lw = (size * 27) / 70;
  for (const [start, drift, floor, turn] of [[0.26, -45, 0.59, 0.35], [0.07, -4, 0.616, -0.35]] as const) {
    const t = clamp((p - start) / (0.78 - start)), top = head * 0.86;
    if (t <= 0) continue;
    const x = Math.max(24, Math.min(w - 24, from)) + side * drift * t, y = top + (h * floor - top) * t * t;
    halo(c, x, y, size * 0.72, "196, 140, 40", 0.26 * Math.min(1, t * 6));
    c.save();
    c.globalAlpha = 0.82;
    place(c, looseLinkUrl(), x, y, lw * 1.38, lw * 1.79, lw * 0.69, lw * 0.9, side * turn * Math.min(1, 0.4 + t));
    c.restore();
  }
}
