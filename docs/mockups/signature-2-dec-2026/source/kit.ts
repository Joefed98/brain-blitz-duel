/**
 * The gallery's browser kit: a phone at 390 × 844 with the live game screen's header (main's, cropped from a real
 * capture with the score and time bar drawn live over it), a world canvas where the game's own renderer draws, and a few
 * drawing helpers for the new mechanics, in the Joulz look (DESIGN.md: Archivo, gold for reward only).
 *
 * Mockups only: nothing here is app code.
 */

export type GameId = "fivehands" | "tripeaks" | "matchup" | "wavefront" | "snake" | "burst";

/** The standard frames every game draws (the sheet's order). `clip` takes ?t= seconds 0–8. */
export const FRAMES = [
  "today-play",
  "today-moment",
  "today-win",
  "today-loss",
  "new-play",
  "new-signature",
  "new-win",
  "new-loss",
  "lv-easy",
  "lv-normal",
  "lv-hard",
  "lv-expert",
  "new-rival",
] as const;
export type FrameId = (typeof FRAMES)[number] | "clip";

export interface Phone {
  ctx: CanvasRenderingContext2D;
  /** The world canvas's size in CSS px. */
  size: { width: number; height: number };
  /** The world canvas's top in the phone (CSS px). */
  top: number;
  canvas: HTMLCanvasElement;
  /** A layer over everything (HTML), for controls drawn as the app draws them. */
  ui: HTMLDivElement;
  root: HTMLDivElement;
  setScore(n: number | string): void;
  setTime(frac: number): void;
}

export interface PhoneOpts {
  game: GameId;
  score?: number | string;
  /** The time bar's share left, 0–1. */
  time?: number;
  /** The world canvas's top and bottom (CSS px). Default: under the header to the screen's foot. */
  top?: number;
  bottom?: number;
  width?: number;
  height?: number;
}

/** Builds the phone: header, world canvas (2× backing store) and the UI layer. */
export function phone(opts: PhoneOpts): Phone {
  // The sheet size comes from the page's ?w=&h= (390 × 844 unless capture.ts asks for another).
  const q = new URLSearchParams(location.search);
  const W = opts.width ?? (Number(q.get("w")) || 390);
  const H = opts.height ?? (Number(q.get("h")) || 844);
  const root = document.getElementById("phone") as HTMLDivElement;
  // A clip redraws the same phone every frame: keep the header image (no reload flash), clear the rest.
  const key = `${opts.game}|${W}|${H}|${opts.top ?? 52}|${opts.bottom ?? H}`;
  if (root.dataset.key === key && cached) {
    const c = cached;
    c.ctx.setTransform(1, 0, 0, 1, 0, 0);
    c.ctx.clearRect(0, 0, c.canvas.width, c.canvas.height);
    const dpr0 = window.devicePixelRatio || 1;
    c.ctx.scale(dpr0, dpr0);
    c.ui.innerHTML = "";
    c.setScore(opts.score ?? 0);
    c.setTime(opts.time ?? 1);
    return c;
  }
  root.dataset.key = key;
  root.innerHTML = "";
  root.style.width = `${W}px`;
  root.style.height = `${H}px`;
  const hdr = document.createElement("div");
  hdr.className = "hdr";
  hdr.innerHTML = `<img src="./assets/header-${opts.game}${W === 390 ? "" : `-${W}`}.png" alt=""><div class="score"></div><div class="track"><i></i></div><div class="bar"><i></i></div>`;
  root.appendChild(hdr);
  const top = opts.top ?? 52;
  const bottom = opts.bottom ?? H;
  const canvas = document.createElement("canvas");
  canvas.className = "world";
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round((bottom - top) * dpr);
  canvas.style.cssText = `top:${top}px;width:${W}px;height:${bottom - top}px`;
  root.appendChild(canvas);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(dpr, dpr);
  const ui = document.createElement("div");
  ui.className = "ui";
  ui.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`;
  root.appendChild(ui);
  const scoreEl = hdr.querySelector(".score") as HTMLDivElement;
  const barEl = hdr.querySelector(".bar i") as HTMLElement;
  const trackEl = hdr.querySelector(".track i") as HTMLElement;
  const p: Phone = {
    ctx,
    size: { width: W, height: bottom - top },
    top,
    canvas,
    ui,
    root,
    setScore(n) {
      // The score bug: the gold number, and the fine line under it filling towards 200 at the score's share.
      scoreEl.textContent = String(n);
      const v = typeof n === "number" ? n : Number(n);
      trackEl.style.width = `${Number.isFinite(v) ? Math.max(0, Math.min(100, (v / 200) * 100)) : 0}%`;
    },
    setTime(frac) {
      const f = Math.max(0, Math.min(1, frac));
      barEl.style.width = `${(f * 100).toFixed(2)}%`;
      barEl.classList.toggle("late", f < 10 / 60);
    },
  };
  p.setScore(opts.score ?? 0);
  p.setTime(opts.time ?? 1);
  cached = p;
  return p;
}
let cached: Phone | null = null;

/** Rebuilds what runs.ts's `toJson` flattened (typed arrays, Maps, Sets). */
export function fromJson<T = unknown>(text: string): T {
  return JSON.parse(text, (_k, v) => {
    if (v && typeof v === "object") {
      if (typeof v.__ta === "string") return new (globalThis as unknown as Record<string, new (a: number[]) => unknown>)[v.__ta]!(v.a);
      if (Array.isArray(v.__map)) return new Map(v.__map);
      if (Array.isArray(v.__set)) return new Set(v.__set);
    }
    return v;
  }) as T;
}

/** The game's run data written by `games/<id>.node.ts` (through capture.ts). */
export async function runData<T = any>(game: GameId): Promise<T> {
  const res = await fetch(`./.runs/${game}.json?ts=${Date.now()}`);
  if (!res.ok) throw new Error(`no run data for ${game}: run capture.ts first`);
  return fromJson<T>(await res.text());
}

/* ------------------------------------------------------------------ drawing helpers (world px) */

export const JZ = {
  gold: "#F2C14E",
  goldDeep: "#C9952B",
  ink: "#07070A",
  cream: "#F4F1EA",
  red: "#FF4D5E",
  green: "#2FBF71",
  cyan: "#3FE6FF",
  muted: "#A9A3BE",
  panel: "rgba(10, 10, 16, 0.86)",
};

/** A rounded rectangle path. */
export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A label pill (Archivo, never under 10 px): centred on x, top at y. Returns its width. */
export function pill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  o: { bg?: string; fg?: string; size?: number; weight?: number; border?: string; pad?: number; font?: string; align?: "center" | "left" | "right" } = {},
): number {
  const size = Math.max(10, o.size ?? 12);
  ctx.save();
  ctx.font = `${o.weight ?? 800} ${size}px ${o.font ?? '"Archivo"'}`;
  const pad = o.pad ?? 8;
  const w = ctx.measureText(text).width + pad * 2;
  const h = size + 10;
  const left = o.align === "left" ? x : o.align === "right" ? x - w : x - w / 2;
  rr(ctx, left, y, w, h, h / 2);
  ctx.fillStyle = o.bg ?? JZ.panel;
  ctx.fill();
  if (o.border) {
    ctx.strokeStyle = o.border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = o.fg ?? JZ.cream;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + w / 2, y + h / 2 + 0.5);
  ctx.restore();
  return w;
}

/** An arrow from (x1, y1) to (x2, y2), optionally dashed, with a filled head. */
export function arrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  o: { color?: string; width?: number; dash?: number[]; head?: number; alpha?: number; curve?: number } = {},
): void {
  ctx.save();
  ctx.globalAlpha = o.alpha ?? 1;
  ctx.strokeStyle = o.color ?? JZ.cream;
  ctx.fillStyle = o.color ?? JZ.cream;
  ctx.lineWidth = o.width ?? 2;
  ctx.lineCap = "round";
  if (o.dash) ctx.setLineDash(o.dash);
  const head = o.head ?? 8;
  let ang: number;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  if (o.curve) {
    const mx = (x1 + x2) / 2 - (y2 - y1) * o.curve;
    const my = (y1 + y2) / 2 + (x2 - x1) * o.curve;
    ctx.quadraticCurveTo(mx, my, x2, y2);
    ang = Math.atan2(y2 - my, x2 - mx);
  } else {
    ctx.lineTo(x2, y2);
    ang = Math.atan2(y2 - y1, x2 - x1);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.45), y2 - head * Math.sin(ang - 0.45));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.45), y2 - head * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A soft radial glow. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha = 0.6): void {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A ring (optionally dashed). */
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width = 2, dash?: number[]): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Text with a dark outline (for in-world callouts), Archivo unless a font is given; never under 10 px. */
export function say(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  o: { size?: number; color?: string; weight?: number; align?: CanvasTextAlign; font?: string; outline?: string; baseline?: CanvasTextBaseline } = {},
): void {
  ctx.save();
  ctx.font = `${o.weight ?? 800} ${Math.max(10, o.size ?? 14)}px ${o.font ?? '"Archivo"'}`;
  ctx.textAlign = o.align ?? "center";
  ctx.textBaseline = o.baseline ?? "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 4;
  ctx.strokeStyle = o.outline ?? "rgba(7,7,10,0.9)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.color ?? JZ.cream;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/** Ease helpers for the clips. */
export const ease = {
  out: (t: number) => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3,
  inOut: (t: number) => {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
  },
  clamp: (t: number) => Math.max(0, Math.min(1, t)),
  /** 0 → 1 over [a, b] seconds of t. */
  span: (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a))),
};

/** A deep copy of a state (structuredClone keeps typed arrays). */
export function clone<T>(s: T): T {
  return structuredClone(s);
}
