/**
 * Roofbound's picture on flipRev 16 (flipCave.ts). Gameplay build of 22 Dec 2026: the cave, the spikes, the lava and the
 * Captain are the shipped brushes (actionBrushes roof4) as flipRev 15 draws them; the surfaces and gold landings are plain
 * painted stretches until the look is built.
 *
 * Every stretch is drawn from its first tick to its last at the depth the Captain meets it, so what is drawn is what he
 * touches. VIEW only sets how far ahead can be seen (about four seconds, three or four gates); it changes no timing.
 */
import { actionEdges, actionFoot, actionPill, finishAction } from "./action.renderer";
import { brushes as art } from "./actionBrushes.renderer.js";
import { reducedMotion } from "./art.renderer";
import { caveAir, CAVE_CRUMBLE, CAVE_CRYSTAL, CAVE_ROUGH, CV, type CaveSpan, type CaveState } from "./flipCave";

type Context = CanvasRenderingContext2D;
type Point = { x: number; y: number; s: number };
interface Scene {
  P: (x: number, y: number, z: number) => Point;
  zw: (t: number) => number;
}

/** The scene's clock against the run's: at 1 only two seconds of cave are in view. */
export const CAVE_VIEW = 0.5;
/** The brushes' crossing time, corridor half-width, face half-width drawn and far edge. */
const MOVE = 19 / 60;
const HALF = 1.6;
const EDGE = 1.3;
const NEAR = 0.4;
const FAR = 21;
const POP_TICKS = 34;

const caves = new WeakMap<Context, HTMLCanvasElement>();
const feet = new WeakMap<Context, HTMLCanvasElement>();

const LOOKS: Record<number, { fill: string; line: string }> = {
  [CAVE_CRYSTAL]: { fill: "rgba(70,214,232,.78)", line: "#d6fbff" },
  [CAVE_ROUGH]: { fill: "rgba(120,96,78,.95)", line: "#e2bd94" },
  [CAVE_CRUMBLE]: { fill: "rgba(198,150,84,.9)", line: "#3a2410" },
};
const GOLD = { fill: "rgba(246,199,74,.9)", line: "#fff3c4" };

/** One stretch of a face, plainly painted, with a mark for its kind. */
function stretch(ctx: Context, sc: Scene, span: CaveSpan, look: { fill: string; line: string }, kind: number, worn: number): void {
  const at = (t: number) => sc.zw((t / 60) * CAVE_VIEW);
  const a = Math.max(NEAR, at(span.a));
  const b = Math.min(FAR, at(span.b));
  if (a >= b) return;
  const turn = (span.w * Math.PI) / 2;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const on = (u: number, z: number) => sc.P(u * cos + HALF * sin, u * sin - HALF * cos, z);
  const [l, r, R, L] = [on(-EDGE, a), on(EDGE, a), on(EDGE, b), on(-EDGE, b)];
  ctx.beginPath();
  ctx.moveTo(l.x, l.y);
  ctx.lineTo(r.x, r.y);
  ctx.lineTo(R.x, R.y);
  ctx.lineTo(L.x, L.y);
  ctx.closePath();
  ctx.fillStyle = look.fill;
  ctx.fill();
  ctx.strokeStyle = look.line;
  ctx.lineWidth = 2;
  ctx.stroke();
  // The marks: crystal has long facets, rough rock bumps, crumbling rock cracks that spread as it wears; gold a bar.
  ctx.save();
  ctx.clip();
  const from = at(span.a);
  const size = at(span.b) - from;
  const line = (u0: number, k0: number, u1: number, k1: number) => {
    const p = on(u0, Math.max(NEAR, from + size * k0));
    const q = on(u1, Math.max(NEAR, from + size * k1));
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  };
  ctx.lineWidth = 1.5;
  if (kind === CAVE_CRYSTAL) for (const u of [-0.8, 0, 0.8]) line(u - 0.35, 0, u + 0.35, 1);
  else if (kind === CAVE_ROUGH)
    for (let i = 0; i < 6; i++) for (const u of [-0.9, -0.3, 0.3, 0.9]) line(u - 0.14, (i + 0.5) / 6, u + 0.14, (i + 0.5) / 6);
  else if (kind === CAVE_CRUMBLE) {
    ctx.lineWidth = 1.5 + 3 * worn;
    for (let i = 0; i < 7; i++) line(-EDGE + ((i * 0.83) % 2.6), i / 7, -EDGE + ((i * 0.83 + 1.1) % 2.6), (i + 1) / 7);
  } else line(0, 0.25, 0, 0.75);
  ctx.restore();
}

export function drawCave(ctx: Context, s: CaveState, { width: W, height: H }: { width: number; height: number }): void {
  const c = s.cave;
  if (s.ended) {
    feet.delete(ctx);
    return finishAction(ctx, s, W, H, "roof", !s.saves);
  }
  const reduced = reducedMotion();
  if (!reduced) feet.delete(ctx);
  const t = s.tick / 60;
  const T = t * CAVE_VIEW;
  const moves = s.side ? [{ at: -1, to: s.side, kind: s.side === 2 ? "flip" : "side" }] : [];
  if (s.flipT && c.target !== s.side) moves.push({ at: T - caveAir(s) * MOVE, to: c.target, kind: Math.abs(s.side - c.target) === 2 ? "flip" : "side" });
  // A lost gate's spikes can't touch him, so they are not drawn.
  const near = c.gates.slice(s.cursor, s.cursor + 5);
  const haz = near.flatMap((g, i) => (i === 0 && c.lost ? [] : g.haz.map((h) => ({ wall: h.w, kind: h.k ? "lava" : "spikes", a: (h.a / 60) * CAVE_VIEW, b: (h.b / 60) * CAVE_VIEW }))));
  const next = near[c.lost ? 1 : 0];

  ctx.save();
  let cave = caves.get(ctx);
  if (!cave) caves.set(ctx, (cave = document.createElement("canvas")));
  const edge = actionEdges.get(ctx.canvas)?.canvas;
  const end = edge ? H + (W * edge.height) / edge.width : H;
  // Only the cave is sampled down, as flipRev 15's is; every place stays in stage units.
  const ratio = Math.min(1, Math.sqrt(140000 / (W * H)));
  const width = Math.ceil(W * ratio);
  const height = Math.ceil(end * ratio);
  if (width !== cave.width || height !== cave.height) {
    cave.width = width;
    cave.height = height;
  }
  const layer = cave.getContext("2d", { alpha: false })!;
  layer.setTransform(width / W, 0, 0, height / end, 0, 0);
  const scene = art.roof4.scene({ ctx: layer, W, H }, T, {
    moves,
    haz,
    play: true,
    bleed: end - H,
    route: next ? { open: next.entry, at: next.at * CAVE_VIEW, until: next.until * CAVE_VIEW } : undefined,
  }) as Scene;
  const far = s.tick + (FAR / 9 / CAVE_VIEW) * 60;
  for (let i = c.patches.length - 1; i >= 0; i--) {
    const p = c.patches[i]!;
    if (p.b > s.tick - 30 && p.a < far) stretch(layer, scene, p, LOOKS[p.k]!, p.k, p.k === CAVE_CRUMBLE && s.tick >= p.a && s.tick < p.b ? c.crumb / CV.crumble : 0);
  }
  for (let i = near.length - 1; i >= 0; i--) {
    const gold = near[i]!.gold;
    if (gold && !(i === 0 && (c.lost || c.gold))) {
      const fast = c.patches.some((p) => p.w === gold.w && p.a === gold.a);
      stretch(layer, scene, fast ? { ...gold, a: gold.a, b: gold.b } : gold, GOLD, fast ? CAVE_CRYSTAL : 0, 0);
    }
  }
  ctx.drawImage(cave, 0, 0, W, end);
  actionFoot(ctx, W, H, (foot) => {
    // Under reduced motion the strip below the stage is held still, and repainted if it is ever cleared.
    const still = feet.get(ctx);
    const { width: w, height: h } = foot.canvas;
    if (still && still.width === w && still.height === h) {
      foot.resetTransform();
      foot.drawImage(still, 0, 0);
      return;
    }
    foot.drawImage(cave, 0, 0, W, end);
    if (reduced) {
      const copy = document.createElement("canvas");
      copy.width = w;
      copy.height = h;
      copy.getContext("2d")!.drawImage(foot.canvas, 0, 0);
      feet.set(ctx, copy);
    }
  });
  // Carried after a crash he blinks; nothing can touch him.
  if (!(c.rec && !reduced && s.tick % 8 < 3))
    art.roof4.hero({ ctx, W, H }, T, scene, { draw: (k, q, size, rot) => art.captainBackLit(k, q.x, q.y, size, t * 14, { t, rot: -rot }) });
  if (c.crashAt && s.tick - c.crashAt < 18) {
    ctx.strokeStyle = "#ef5844";
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, W, H);
  }
  const pop = c.goldAt && s.tick - c.goldAt < POP_TICKS && c.goldAt > c.crashAt ? "GOLD" : "";
  if (pop && !reduced) art.pop(ctx, pop, W / 2, 38, (s.tick - c.goldAt) / POP_TICKS, { size: 16 });
  actionPill(ctx, 10, 10, "GATE", `${Math.min(CV.gates, s.cursor + 1)}/${CV.gates}`);
  actionPill(ctx, W - 10, 10, "STREAK", `×${s.streak ?? 0}`, true, true);
  actionPill(ctx, 10, 50, "GOLD", `${Math.min(CV.hardCap, c.golds)}/${CV.hardCap}`);
  ctx.restore();
}
