/**
 * What a staged intro demo draws over the game (24 Dec 2026, display only; never in play): the thumb and its trail, and
 * the few lights a plan asks for. Drawn from the clip's own touches, so a mark is always where the recorded finger was.
 */
import type { StagedLight, StagedTouch } from "./staged";

type Place = (x: number, y: number) => { x: number; y: number };

/** The thumb glides in this long before a press, and stays this long after its last. */
const IN_MS = 460;
const OUT_MS = 520;
/** A quick tap still reads as a press for this long. */
const PRESS_MS = 240;
const TRAIL_MS = 380;
const DOWN_R = 11;
const UP_R = 14;

export interface Thumb {
  x: number;
  y: number;
  pressed: boolean;
  /** ms since the press landed (the ring that opens under it). */
  since: number;
  alpha: number;
  trail: { x: number; y: number; age: number }[];
}

/** The thumb at `t` ms into the clip, or null when none is near the glass. */
export function thumbAt(touches: readonly StagedTouch[], t: number): Thumb | null {
  let at = -1;
  while (at + 1 < touches.length && touches[at + 1]![1] <= t) at++;
  const last = at >= 0 ? touches[at]! : null;
  const next = touches[at + 1] ?? null;
  if (last && last[0] !== 2) {
    let down = at;
    while (down > 0 && touches[down]![0] !== 0) down--;
    // Between two samples the thumb moves on evenly, as it did under the recorder's.
    const f = next && next[0] !== 0 && next[1] > last[1] ? Math.min(1, (t - last[1]) / (next[1] - last[1])) : 0;
    const x = next ? last[2] + (next[2] - last[2]) * f : last[2];
    const y = next ? last[3] + (next[3] - last[3]) * f : last[3];
    const trail: Thumb["trail"] = [];
    for (let i = at; i >= down && t - touches[i]![1] < TRAIL_MS; i--) trail.push({ x: touches[i]![2], y: touches[i]![3], age: t - touches[i]![1] });
    return { x, y, pressed: true, since: t - touches[down]![1], alpha: 1, trail: [{ x, y, age: 0 }, ...trail] };
  }
  const near = next && next[0] === 0 ? next : null;
  const wait = near ? near[1] - t : Infinity;
  const gone = last ? t - last[1] : Infinity;
  if (near && wait < IN_MS && gone >= PRESS_MS) {
    const f = 1 - wait / IN_MS;
    const from = last && gone < 1500 ? { x: last[2], y: last[3] } : { x: near[2], y: Math.min(1, near[3] + 0.06) };
    const ease = 1 - (1 - f) * (1 - f);
    return { x: from.x + (near[2] - from.x) * ease, y: from.y + (near[3] - from.y) * ease, pressed: false, since: 0, alpha: last && gone < OUT_MS + IN_MS ? 1 : f, trail: [] };
  }
  if (last && at > 0 && touches[at - 1]) {
    let down = at;
    while (down > 0 && touches[down]![0] !== 0) down--;
    if (t - touches[down]![1] < PRESS_MS) return { x: last[2], y: last[3], pressed: true, since: t - touches[down]![1], alpha: 1, trail: [] };
  }
  if (last && gone < OUT_MS) return { x: last[2], y: last[3], pressed: false, since: 0, alpha: near && wait < OUT_MS + IN_MS ? 1 : 1 - gone / OUT_MS, trail: [] };
  return null;
}

export function drawThumb(ctx: CanvasRenderingContext2D, thumb: Thumb | null, place: Place): void {
  if (!thumb) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let i = 0; i + 1 < thumb.trail.length; i++) {
    const a = thumb.trail[i]!;
    const b = thumb.trail[i + 1]!;
    const p = place(a.x, a.y);
    const q = place(b.x, b.y);
    const fade = 1 - b.age / TRAIL_MS;
    ctx.strokeStyle = `rgba(255,255,255,${0.6 * Math.max(0, fade)})`;
    ctx.lineWidth = 3 + 5 * Math.max(0, fade);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  const { x, y } = place(thumb.x, thumb.y);
  ctx.globalAlpha = Math.max(0, Math.min(1, thumb.alpha));
  if (thumb.pressed && thumb.since < 360) {
    const f = thumb.since / 360;
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - f)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, DOWN_R + 18 * f, 0, Math.PI * 2);
    ctx.stroke();
  }
  // White inside a dark rim, so it reads on every board.
  ctx.beginPath();
  ctx.arc(x, y, thumb.pressed ? DOWN_R : UP_R, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,255,255,${thumb.pressed ? 0.92 : 0.55})`;
  ctx.fill();
  ctx.strokeStyle = "rgba(6,8,15,0.75)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/** Lights fade in and out over this long. */
const LIGHT_EASE_MS = 200;

export function drawLights(ctx: CanvasRenderingContext2D, lights: readonly StagedLight[], t: number, place: Place, size: { w: number; h: number }): void {
  for (const light of lights) {
    const into = t - light.t;
    if (into < 0 || into > light.ms) continue;
    const alpha = Math.min(1, into / LIGHT_EASE_MS, (light.ms - into) / LIGHT_EASE_MS);
    const beat = 0.5 - 0.5 * Math.cos((into / 700) * Math.PI * 2);
    const boxes = light.at.map(([x, y, w, h]) => {
      const a = place(x, y);
      const b = place(x + w, y + h);
      return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
    });
    ctx.save();
    ctx.globalAlpha = alpha;
    const shape = (b: { x: number; y: number; w: number; h: number }, out: number) => {
      if (light.round) ctx.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2 + out, b.h / 2 + out, 0, 0, Math.PI * 2);
      else ctx.roundRect(b.x - out, b.y - out, b.w + out * 2, b.h + out * 2, 5 + out);
    };
    if (light.kind === "dim") {
      ctx.beginPath();
      ctx.rect(0, 0, size.w, size.h);
      for (const b of boxes) {
        ctx.moveTo(b.x, b.y);
        shape(b, 3);
      }
      ctx.fillStyle = "rgba(6,8,15,0.62)";
      ctx.fill("evenodd");
    } else if (light.kind === "lean") {
      const b = boxes[0]!;
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
      ctx.rotate((((light.turn ?? 0) * Math.sin((into / light.ms) * Math.PI)) * Math.PI) / 180);
      ctx.beginPath();
      ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, Math.min(b.w, b.h) * 0.16);
      ctx.fillStyle = "rgba(6,8,15,0.7)";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      for (const b of boxes) {
        ctx.beginPath();
        shape(b, light.kind === "pulse" ? 2 + 4 * beat : 3);
        if (light.kind === "glow") {
          ctx.fillStyle = `rgba(255,255,255,${0.16 + 0.14 * beat})`;
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(6,8,15,0.7)";
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${light.kind === "pulse" ? 0.6 + 0.4 * beat : 0.95})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
