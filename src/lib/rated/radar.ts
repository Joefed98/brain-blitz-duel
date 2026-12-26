/**
 * The ranked search's radar (Joe's pick B, 25 Dec 2026; docs/design/daily-card-search/README.md), drawn on one canvas the
 * size of the page. It shows what the server says and nothing else: a ring is 50 rating either side of yours, the lit part
 * is the range being searched, and the one blip there ever is belongs to the player the server matched, at their true
 * distance. Pure drawing: SearchRadar.tsx gives it the time, the range and the page's own places.
 */

/** One turn of the arm. */
export const TURN_MS = 2_800;
/** Rating a ring. */
export const RING = 50;
/** The rings with a figure: the widest range the server opens (BAND_MAX). */
const RINGS = 4;
/** Where the opponent lights up, from the centre: up and to the right. */
const BLIP_ANGLE = -1.05;
const LABEL_ANGLE = -2.35;
/** The radar shutting down after Cancel. */
export const STOP_MS = 420;
const CYAN = "#22E4FF";
const CORE = "#E6FCFF";
const STEEL = "#9DB8F0";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** The page's own places, measured from the match found page underneath. */
export interface Places {
  W: number;
  H: number;
  rail: Box;
  title: Box;
  them: Box;
}
export interface RadarFrame {
  /** Since the search began (ms). */
  t: number;
  /** The arm's angle. */
  arm: number;
  /** The range open, in rings. */
  open: number;
  /** Into the found moment (ms), or null. */
  found: number | null;
  /** Into the shutdown after Cancel (ms), or null. */
  stop: number | null;
  /** The opponent's colour and their distance from you, in rings. */
  opp: { colour: string; rings: number } | null;
  /** "off": the search failed, the radar unlit. "still": Reduce Motion, no arm, pulse or turning ticks. */
  mode: "live" | "still" | "off";
}

export const seg = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
export const out = (k: number) => 1 - (1 - k) ** 4;
export const io = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (s: number) => {
  const x = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const rgba = (hex: string, a: number) => {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
};

/** The radar's middle (where VS lands) and a ring's width: the fourth ring reaches the title. */
export function plan(p: Places): { cx: number; cy: number; step: number } {
  const cy = p.rail.y + p.rail.h / 2;
  return { cx: p.rail.x + p.rail.w / 2, cy, step: Math.max(24, (cy - (p.title.y + p.title.h) + 4) / RINGS) };
}

/** How far out the opponent lights up: their real distance, kept clear of the middle and inside the last ring. */
export function ringsAway(mine: number | null, theirs: number | null, open: number): number {
  const rings = mine === null || theirs === null ? open : Math.abs(theirs - mine) / RING;
  return Math.max(0.35, Math.min(RINGS, rings));
}

export function blipAt(p: Places, rings: number): { x: number; y: number } {
  const { cx, cy, step } = plan(p);
  return { x: cx + Math.cos(BLIP_ANGLE) * rings * step, y: cy + Math.sin(BLIP_ANGLE) * rings * step };
}

/** How far the arm turns in `ms`, so that it is on the blip when they are up (never backwards). */
export function armTurn(from: number, ms: number): number {
  const free = (ms / TURN_MS) * Math.PI * 2;
  const full = Math.PI * 2;
  const short = (((BLIP_ANGLE - (from + free)) % full) + full) % full;
  // The nearer of a little faster and a little slower, as long as it still turns forwards.
  return short > Math.PI && free + short - full > 0.4 ? free + short - full : free + short;
}

/** The still parts: the glass, the lit range, the bearings and the rings. */
function drawGlass(c: CanvasRenderingContext2D, far: number, S: number, open: number, lit: boolean): void {
  const base = c.createRadialGradient(0, 0, 0, 0, 0, far);
  base.addColorStop(0, lit ? "#1F5A85" : "#2A3A5C");
  base.addColorStop(0.24, lit ? "#244A74" : "#293756");
  base.addColorStop(0.55, lit ? "#2C3C5C" : "#27334E");
  base.addColorStop(1, "#222B40");
  c.fillStyle = base;
  c.fillRect(-far, -far, far * 2, far * 2);
  if (lit) {
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, S * open + 1);
    glow.addColorStop(0, rgba(CYAN, 0.06));
    glow.addColorStop(0.75, rgba(CYAN, 0.12));
    glow.addColorStop(1, rgba(CYAN, 0.3));
    c.beginPath();
    c.arc(0, 0, S * open, 0, 7);
    c.fillStyle = glow;
    c.fill();
  }
  c.strokeStyle = rgba(STEEL, 0.13);
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.moveTo(Math.cos(a) * S * 0.6, Math.sin(a) * S * 0.6);
    c.lineTo(Math.cos(a) * far, Math.sin(a) * far);
  }
  c.stroke();
  for (let i = 1; i <= 9; i++) {
    const on = lit && i <= open + 0.01;
    c.beginPath();
    c.arc(0, 0, S * i, 0, 7);
    c.lineWidth = on ? 1.5 : 1;
    c.strokeStyle = on ? rgba(CYAN, 0.55) : rgba(STEEL, i <= RINGS ? 0.3 : 0.14);
    c.stroke();
  }
  if (!lit) return;
  c.save();
  c.beginPath();
  c.arc(0, 0, S * open, 0, 7);
  c.lineWidth = 3;
  c.strokeStyle = CYAN;
  c.shadowColor = CYAN;
  c.shadowBlur = 18;
  c.stroke();
  c.restore();
}

/** The dial's ticks round the open range, turning slowly. */
function drawTicks(c: CanvasRenderingContext2D, r0: number, turn: number): void {
  for (const long of [false, true]) {
    c.beginPath();
    for (let i = 0; i < 120; i++) {
      if ((i % 10 === 0) !== long) continue;
      const a = (i / 120) * Math.PI * 2 + turn;
      const r1 = r0 + (long ? 15 : 8);
      c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    }
    c.lineWidth = long ? 2.5 : 1.5;
    c.strokeStyle = rgba(CYAN, long ? 0.9 : 0.45);
    c.stroke();
  }
}

/** A radar on `c` (its 2D context already scaled to the page's own pixels at `ratio`). */
export function makeRadar(c: CanvasRenderingContext2D, ratio: number): (p: Places, f: RadarFrame) => void {
  // The glass is drawn once and copied while nothing in it moves (nearly the whole search).
  let sheet: HTMLCanvasElement | null = null;
  let sheetKey = "";
  let lastKey = "";
  return (p, f) => {
    const { cx, cy, step } = plan(p);
    const far = Math.hypot(p.W, p.H);
    c.clearRect(0, 0, p.W, p.H);
    const moving = f.mode === "live";
    const born = moving ? out(seg(f.t, 0, 700)) : 1;
    const stop = f.stop === null ? 0 : io(seg(f.stop, 0, STOP_MS));
    const fade = f.found === null ? 1 : 1 - seg(f.found, 520, 1000);
    const vis = born * (1 - stop) * fade;
    const S = step * (f.found === null ? 1 : 1 + 0.35 * io(seg(f.found, 420, 1000))) * mix(0.55, 1, born) * (1 - 0.5 * stop);
    const lit = f.mode !== "off";
    if (vis > 0.002) {
      c.save();
      c.globalAlpha = vis;
      const key = [p.W, p.H, cx, cy, S, f.open, lit].join();
      if (key === lastKey && sheetKey !== key) {
        sheet ??= document.createElement("canvas");
        sheet.width = Math.round(p.W * ratio);
        sheet.height = Math.round(p.H * ratio);
        const s = sheet.getContext("2d");
        if (s) {
          s.setTransform(ratio, 0, 0, ratio, cx * ratio, cy * ratio);
          drawGlass(s, far, S, f.open, lit);
          sheetKey = key;
        }
      }
      lastKey = key;
      if (sheet && sheetKey === key) c.drawImage(sheet, 0, 0, p.W, p.H);
      c.translate(cx, cy);
      if (sheetKey !== key) drawGlass(c, far, S, f.open, lit);
      if (lit) drawTicks(c, S * f.open + 7, moving ? f.t / 9000 : 0);
      if (moving) {
        const a = f.arm;
        const trail = c.createConicGradient(a - Math.PI * 0.8, 0, 0);
        trail.addColorStop(0, rgba(CYAN, 0));
        trail.addColorStop(0.25, rgba(CYAN, 0.1));
        trail.addColorStop(0.4, rgba(CYAN, 0.46));
        trail.addColorStop(0.4001, rgba(CYAN, 0));
        trail.addColorStop(1, rgba(CYAN, 0));
        c.fillStyle = trail;
        c.fillRect(-far, -far, far * 2, far * 2);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * far, Math.sin(a) * far);
        for (const [w, al, colour] of [[14, 0.16, CYAN], [6, 0.35, CYAN], [2.5, 1, CORE]] as const) {
          c.lineWidth = w;
          c.strokeStyle = rgba(colour, al);
          c.stroke();
        }
        // A pulse leaves you on every turn; after 8 seconds, two.
        for (const o of f.t > 8_000 ? [0, 0.5] : [0]) {
          const k = (f.t / TURN_MS + o) % 1;
          c.beginPath();
          c.arc(0, 0, far * 0.8 * k, 0, 7);
          c.lineWidth = 2.5;
          c.strokeStyle = rgba(CYAN, 0.5 * (1 - k) ** 1.5);
          c.stroke();
        }
      }
      c.restore();
      if (lit) {
        // What a ring is, in rating.
        c.save();
        c.globalAlpha = vis * (f.found === null ? 1 : 1 - seg(f.found, 0, 200));
        c.font = '700 12px "Archivo", system-ui, sans-serif';
        c.textAlign = "center";
        c.textBaseline = "middle";
        for (let i = 2; i <= RINGS; i++) {
          const x = cx + Math.cos(LABEL_ANGLE) * S * i;
          const y = cy + Math.sin(LABEL_ANGLE) * S * i;
          if (x < 24 || y < 24) continue;
          const on = i <= f.open + 0.01;
          c.beginPath();
          c.roundRect(x - 21, y - 10, 42, 20, 10);
          c.fillStyle = on ? "rgba(10,60,88,.94)" : "rgba(16,26,54,.9)";
          c.fill();
          c.fillStyle = on ? "#D9FBFF" : "#C3CDEB";
          c.fillText(`+${i * RING}`, x, y + 0.5);
        }
        c.restore();
      }
    }
    if (f.found === null || !f.opp || !moving) return;
    // Found: rings in their colour close on the spot, it flares, and their card comes out of it.
    const { colour } = f.opp;
    const at = blipAt(p, f.opp.rings);
    const flare = seg(f.found, 0, 90) * (1 - seg(f.found, 520, 700));
    const close = io(seg(f.found, 0, 460));
    const wide = Math.min(p.W, 640);
    c.lineWidth = 3.5;
    c.strokeStyle = rgba(colour, seg(f.found, 0, 90) * (1 - seg(f.found, 460, 580)));
    for (const m of [1, 0.6]) {
      c.beginPath();
      c.arc(at.x, at.y, mix(wide * m, 16, close), 0, 7);
      c.stroke();
    }
    const glow = c.createRadialGradient(at.x, at.y, 0, at.x, at.y, 70);
    glow.addColorStop(0, rgba("#FFFFFF", flare));
    glow.addColorStop(0.18, rgba(colour, 0.95 * flare));
    glow.addColorStop(1, rgba(colour, 0));
    c.fillStyle = glow;
    c.fillRect(at.x - 70, at.y - 70, 140, 140);
    const k = seg(f.found, 560, 1040);
    if (k > 0 && k < 1) {
      const x0 = p.them.x + p.them.w / 2;
      const y0 = p.them.y + p.them.h / 2;
      c.lineWidth = 2;
      for (let i = 0; i < 30; i++) {
        const q = rnd(i) * Math.PI * 2;
        const d = 70 + 200 * out(k) * (0.5 + rnd(i + 40));
        const x = x0 + Math.cos(q) * d * 1.2;
        const y = y0 + Math.sin(q) * d * 0.7;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(q) * 14 * (1 - k), y + Math.sin(q) * 10 * (1 - k));
        c.strokeStyle = rgba(i % 3 ? colour : "#FFFFFF", (1 - k) * 0.9);
        c.stroke();
      }
    }
  };
}
