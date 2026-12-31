/** What the scenes draw with: the play area's boxes, a 3D point's place on the screen, a fingertip, light, trails and pixel type. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";

export interface G {
  c: CanvasRenderingContext2D;
  t: number;
  /** The sim state on screen. */
  s: any;
  W: number;
  H: number;
  /** The game's own 2D canvas on the screen (CSS px). */
  box: { x: number; y: number; w: number; h: number };
  /** A point of a 2D world `worldW` wide drawn across the box, on the screen. */
  world(x: number, y: number, worldW: number, worldH: number): [number, number];
  /** A 3D world point on the screen, with how many px one world unit is there. */
  at3(x: number, y: number, z: number): [number, number, number];
  /** A copy of what the game drew in this window of the screen (CSS px), to move elsewhere. */
  grab(x: number, y: number, w: number, h: number): HTMLCanvasElement;
  /** The player's thumb: down (solid) or up (ring), with the way it came. */
  thumb(x: number, y: number, o?: { down?: boolean; from?: [number, number][]; r?: number }): void;
  glow(x: number, y: number, r: number, colour: string, a?: number): void;
  /** A soft tapering trail through points, newest last. */
  trail(p: [number, number][], colour: string, width: number, a?: number): void;
  /** Sparks thrown from a point, the same every time. */
  sparks(x: number, y: number, age: number, colour: string, n?: number, speed?: number, seed?: number): void;
  ring(x: number, y: number, r: number, colour: string, width?: number, a?: number): void;
  text(s: string, x: number, y: number, o?: { size?: number; colour?: string; font?: "pixel" | "app"; align?: CanvasTextAlign; a?: number; edge?: string }): void;
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b, smooth between. */
export const ease = (t: number, a: number, b: number) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
/** The value of keyed points [t, v] at t, smooth between them. */
export const keys = (t: number, k: [number, number][]) => { if (t <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) if (t <= k[i]![0]) return mix(k[i - 1]![1], k[i]![1], ease(t, k[i - 1]![0], k[i]![0])); return k.at(-1)![1]; };
/** The same, straight between. */
export const lin = (t: number, k: [number, number][]) => { if (t <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) if (t <= k[i]![0]) return mix(k[i - 1]![1], k[i]![1], clamp((t - k[i - 1]![0]) / (k[i]![0] - k[i - 1]![0]))); return k.at(-1)![1]; };
/** A seeded stream of 0..1. */
export const rand = (seed: number) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const clearMoment = () => undefined;
export const rgba = (hex: string, a: number) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

export function makeG(c: CanvasRenderingContext2D, cam: { camera: T.PerspectiveCamera; canvas: HTMLCanvasElement } | null, t: number, s: any): G {
  const board = document.querySelector<HTMLCanvasElement>("canvas.puzzle-board") ?? document.querySelector<HTMLCanvasElement>("[data-game-stage] canvas")!;
  const b = board.getBoundingClientRect(), box = { x: b.x, y: b.y, w: b.width, h: b.height };
  const g: G = {
    c, t, s, W: innerWidth, H: innerHeight, box,
    world: (x, y, ww, wh) => [box.x + (x / ww) * box.w, box.y + (y / wh) * box.h],
    at3(x, y, z) {
      if (!cam) throw new Error("no 3D view");
      const r = cam.canvas.getBoundingClientRect(), to = (v: T.Vector3) => { v.applyMatrix4(cam.camera.matrixWorldInverse); const d = -v.z; v.applyMatrix4(cam.camera.projectionMatrix); return [r.x + ((v.x + 1) / 2) * r.width, r.y + ((1 - v.y) / 2) * r.height, d] as const; };
      const p = to(new T.Vector3(x, y, z));
      return [p[0], p[1], (cam.camera.projectionMatrix.elements[5]! * r.height) / 2 / Math.max(0.01, p[2])];
    },
    grab(x, y, gw, gh) {
      const r = devicePixelRatio, out = document.createElement("canvas");
      out.width = Math.round(gw * r); out.height = Math.round(gh * r);
      const o = out.getContext("2d")!;
      for (const from of [...document.querySelectorAll<HTMLCanvasElement>("[data-puzzle-screen] canvas, [data-game-stage] canvas")].filter((q, i, a) => a.indexOf(q) === i)) {
        const q = from.getBoundingClientRect();
        if (!q.width || getComputedStyle(from).visibility === "hidden") continue;
        o.drawImage(from, (q.x - x) * r, (q.y - y) * r, q.width * r, q.height * r);
      }
      return out;
    },
    thumb(x, y, o = {}) {
      const r = o.r ?? 19, down = o.down ?? true;
      c.save();
      if (o.from?.length) {
        const p = [...o.from, [x, y] as [number, number]];
        for (let i = 1; i < p.length; i++) { c.beginPath(); c.moveTo(...p[i - 1]!); c.lineTo(...p[i]!); c.lineCap = "round"; c.lineWidth = r * (0.25 + (0.75 * i) / p.length); c.strokeStyle = `rgba(255,255,255,${(0.32 * i) / p.length})`; c.stroke(); }
      }
      c.beginPath(); c.arc(x, y, r, 0, 7);
      if (down) { const f = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 1, x, y, r); f.addColorStop(0, "rgba(255,255,255,.85)"); f.addColorStop(1, "rgba(235,240,255,.42)"); c.fillStyle = f; c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 8; c.fill(); }
      c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = down ? "rgba(255,255,255,.95)" : "rgba(255,255,255,.5)"; c.stroke();
      c.beginPath(); c.arc(x, y, r + (down ? 5 : 9), 0, 7); c.lineWidth = 1.5; c.strokeStyle = `rgba(255,255,255,${down ? 0.45 : 0.2})`; c.stroke();
      c.restore();
    },
    glow(x, y, r, colour, a = 0.8) { c.save(); c.globalCompositeOperation = "lighter"; const f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, rgba(colour, a)); f.addColorStop(0.4, rgba(colour, a * 0.35)); f.addColorStop(1, rgba(colour, 0)); c.fillStyle = f; c.fillRect(x - r, y - r, 2 * r, 2 * r); c.restore(); },
    trail(p, colour, width, a = 0.9) { c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round"; for (let i = 1; i < p.length; i++) { const k = i / p.length; c.beginPath(); c.moveTo(...p[i - 1]!); c.lineTo(...p[i]!); c.strokeStyle = rgba(colour, a * k * 0.35); c.lineWidth = width * k * 2.2; c.stroke(); c.strokeStyle = rgba(colour, a * k); c.lineWidth = width * k; c.stroke(); } c.restore(); },
    sparks(x, y, age, colour, n = 16, speed = 120, seed = 1) { if (age < 0 || age > 0.8) return; const r = rand(seed); c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const a = r() * 6.283, v = speed * (0.35 + r()), q = 1 - age / 0.8, d = v * age * (1 - age * 0.45); const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + 90 * age * age; c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(a) * 9 * q, py - Math.sin(a) * 9 * q); c.strokeStyle = rgba(i % 3 ? colour : "#FFFFFF", q); c.lineWidth = 2.4 * q; c.stroke(); } c.restore(); },
    ring(x, y, r, colour, width = 3, a = 0.9) { c.save(); c.globalCompositeOperation = "lighter"; c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = rgba(colour, a * 0.3); c.lineWidth = width * 3; c.stroke(); c.strokeStyle = rgba(colour, a); c.lineWidth = width; c.stroke(); c.restore(); },
    text(str, x, y, o = {}) { c.save(); const size = o.size ?? 14; c.font = o.font === "pixel" ? `400 ${size}px "Press Start 2P"` : `800 ${size}px Archivo`; c.textAlign = o.align ?? "center"; c.textBaseline = "middle"; c.globalAlpha = o.a ?? 1; if (o.edge) { c.lineWidth = size / 4; c.lineJoin = "round"; c.strokeStyle = o.edge; c.strokeText(str, x, y); } c.fillStyle = o.colour ?? "#FFFFFF"; c.fillText(str, x, y); c.restore(); },
  };
  return g;
}

/**
 * A 2D world's own transform, read off the renderer as it draws: call `map.read(ctx)` in a hook on a function drawn in world units, then
 * `map.to(x, y)` in `art` gives a world point on the screen (CSS px) and `map.k` how many px one unit is.
 */
export function worldMap() {
  let m: DOMMatrix | null = null;
  return {
    read(ctx: CanvasRenderingContext2D) { if (ctx.canvas.isConnected && (ctx.canvas.classList.contains("puzzle-board") || !document.querySelector("canvas.puzzle-board"))) m = ctx.getTransform(); },
    to(x: number, y: number): [number, number] {
      const c = document.querySelector<HTMLCanvasElement>("canvas.puzzle-board") ?? document.querySelector<HTMLCanvasElement>("[data-game-stage] canvas")!, b = c.getBoundingClientRect(), p = m!.transformPoint(new DOMPoint(x, y));
      return [b.x + (p.x * b.width) / c.width, b.y + (p.y * b.height) / c.height];
    },
    get k() { const c = document.querySelector<HTMLCanvasElement>("canvas.puzzle-board")!; return (Math.hypot(m!.a, m!.b) * c.getBoundingClientRect().width) / c.width; },
  };
}
