/**
 * The shared Captain (`captain2d.renderer.ts`) lit by an Action game's own scene: a thin line of its light along his far
 * edge, so his black suit shows at play size on a night sky. Each pose is kept as one picture, so a frame costs one
 * drawImage. Display only.
 */
import { actionCanvas } from "./actionArt";
import { suitFor } from "./cast/castSuit.renderer";
import { CAPTAIN_2D_TALL, drawCaptain2D, type CaptainDrawing, type CaptainPlace } from "./captain2d.renderer";

export interface ActionCaptainLight {
  /** Which way the light is from him. */
  dir: readonly [number, number];
  colour: string;
  alpha: number;
  /** How far in from his edge it reaches, in scene px. */
  reach: number;
}
export interface ActionCaptainOptions {
  /** How tall he stands, in scene px. */
  height: number;
  /** The part of him at (x, y); else a point of the drawing itself, in its own pixels. */
  hold?: CaptainPlace | readonly [number, number];
  flip?: boolean;
  turn?: number;
  /** Wound down: how much of his height is left (1 all of it). */
  crouch?: number | undefined;
  light?: ActionCaptainLight | undefined;
  alpha?: number | undefined;
}

const ROOM = 44;
const kept = new Map<string, HTMLCanvasElement>();
const KEEP = 24;

export function drawActionCaptain(g: CanvasRenderingContext2D, d: CaptainDrawing, x: number, y: number, o: ActionCaptainOptions): void {
  const k = o.height / CAPTAIN_2D_TALL;
  const at = Array.isArray(o.hold) ? (o.hold as readonly number[]) : (o.hold ? d.at[o.hold as CaptainPlace] : null) ?? [d.at.hip?.[0] ?? 0, 0];
  const [x0, y0, x1, y1] = d.box as readonly [number, number, number, number];
  if (typeof Path2D === "undefined") {
    // Nowhere to draw him (a check in Bun): an oval as big as he is.
    g.save();
    g.globalAlpha *= o.alpha ?? 1;
    g.translate(x, y);
    g.rotate(o.turn ?? 0);
    g.scale((o.flip ? -1 : 1) * k, k * (o.crouch ?? 1));
    g.fillStyle = "#14161c";
    g.beginPath();
    g.ellipse((x0 + x1) / 2 - at[0]!, (y0 + y1) / 2 - at[1]!, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    return;
  }
  const m = g.getTransform();
  // Device pixels to one of the drawing's, in quarter steps of a power of two.
  const scale = 2 ** (Math.ceil(Math.log2(Math.max(0.02, Math.hypot(m.a, m.b) * k)) * 4) / 4);
  const w = x1 - x0 + ROOM * 2;
  const h = y1 - y0 + ROOM * 2;
  const face = o.flip ? -1 : 1;
  const l = o.light;
  // The light's side in the drawing's own frame, to the nearest eighth of a turn.
  const c = Math.cos(o.turn ?? 0);
  const s = Math.sin(o.turn ?? 0);
  const eighth = l ? Math.round(Math.atan2(-l.dir[0] * s + l.dir[1] * c, (l.dir[0] * c + l.dir[1] * s) * face) / (Math.PI / 4)) : 0;
  const suit = suitFor(d.name);
  const key = `${suit ? `${suit.who}:` : ""}${d.name}:${scale.toFixed(3)}:${l ? `${eighth}:${l.colour}:${l.alpha}:${(l.reach / k).toFixed(0)}` : ""}`;
  let image = kept.get(key);
  if (!image) {
    const body = actionCanvas(w * scale, h * scale);
    if (body) {
      const paint = (q: CanvasRenderingContext2D) => {
        q.setTransform(scale, 0, 0, scale, 0, 0);
        drawCaptain2D(q, d, (d.at.hip?.[0] ?? 0) + ROOM - x0, ROOM - y0, { height: CAPTAIN_2D_TALL });
        q.setTransform(1, 0, 0, 1, 0, 0);
      };
      paint(body.ctx);
      const rim = l ? actionCanvas(w * scale, h * scale) : null;
      if (rim && l) {
        const dx = -Math.cos((eighth * Math.PI) / 4) * (l.reach / k) * scale;
        const dy = -Math.sin((eighth * Math.PI) / 4) * (l.reach / k) * scale;
        rim.ctx.drawImage(body.canvas, 0, 0);
        rim.ctx.globalCompositeOperation = "destination-out";
        rim.ctx.drawImage(body.canvas, dx, dy);
        rim.ctx.globalCompositeOperation = "source-in";
        rim.ctx.fillStyle = l.colour;
        rim.ctx.fillRect(0, 0, rim.canvas.width, rim.canvas.height);
        body.ctx.globalCompositeOperation = "source-atop";
        body.ctx.globalAlpha = l.alpha;
        body.ctx.drawImage(rim.canvas, 0, 0);
      }
      image = body.canvas;
      if (kept.size >= KEEP) kept.delete(kept.keys().next().value!);
      kept.set(key, image);
    }
  } else {
    // The one just used goes to the back of the queue.
    kept.delete(key);
    kept.set(key, image);
  }
  const was = g.globalAlpha;
  g.save();
  g.globalAlpha = was * (o.alpha ?? 1);
  g.translate(x, y);
  if (o.turn) g.rotate(o.turn);
  g.scale(face * k, k * (o.crouch ?? 1));
  g.translate(-at[0]!, -at[1]!);
  if (image) g.drawImage(image, x0 - ROOM, y0 - ROOM, w, h);
  else drawCaptain2D(g, d, d.at.hip?.[0] ?? 0, 0, { height: CAPTAIN_2D_TALL });
  g.restore();
}
