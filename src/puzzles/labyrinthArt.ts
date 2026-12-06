/**
 * Labyrinth finish effect (Polish, 13 Oct 2026): presentation only. Reads the player's
 * finished route (cell indices) and the board's on-screen box; writes nothing.
 */
import { easeOut, playOverlayFx, soundCue } from "@/components/puzzles/speedFx";

function cssVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

/** "#rrggbb" or "rgb(r, g, b)" to [r, g, b]; null when it can't be read. */
function rgbOf(colour: string): [number, number, number] | null {
  const hex = /^#([0-9a-f]{6})$/i.exec(colour.trim());
  if (hex) {
    const n = parseInt(hex[1]!, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(colour.trim());
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null;
}

const css = ([r, g, b]: readonly number[], a = 1) => `rgba(${Math.round(r!)}, ${Math.round(g!)}, ${Math.round(b!)}, ${a})`;

/**
 * The trace's colours, all from the board's own gold (--primary), so it follows any theme: a near-black amber edge, a
 * deeper, richer gold body (more red, less blue than the trail's), a pale core and a white-hot spark. The player's own
 * trail is the plain gold on cream, so the trace reads as its own line over it (Joe, 5 Dec 2026).
 */
function traceColours(gold: string) {
  const [r, g, b] = rgbOf(gold) ?? [245, 184, 46];
  return {
    edge: [r * 0.24, g * 0.15, b * 0.06] as const,
    body: [r * 0.93, g * 0.62, b * 0.18] as const,
    glow: [r, g * 0.72, b * 0.25] as const,
    core: [r + (255 - r) * 0.8, g + (255 - g) * 0.8, b + (255 - b) * 0.65] as const,
    spark: [255, 255 - (255 - g) * 0.1, 255 - (255 - b) * 0.2] as const,
  };
}

/** The trace's timing (ms from the solve): drawn by DRAW_MS, a glow to GLOW_MS, faded by TRACE_MS, before the beat (1 s). */
const DRAW_MS = 680;
const GLOW_MS = 860;
const TRACE_MS = 980;

/**
 * Labyrinth's own finish (Joe, 5 Dec 2026: clearly visible over the gold trail): a deep, rich gold line with a dark
 * edge and an amber glow runs along the player's route from start to exit (0–680 ms), a white-hot spark at its head;
 * then the whole route glows bright once (to 860 ms) and fades, gone by 980 ms, before the signature beat at 1 s.
 * Reduced motion: the whole route glows still and fades; nothing travels or pulses.
 */
export function playMazeTrace(board: Element, path: number[], cols: number, rows: number): void {
  const svg = board.querySelector("svg") ?? board;
  const route = path.filter((cell) => Number.isInteger(cell) && cell >= 0 && cell < cols * rows);
  if (route.length < 2) return;
  const rect = svg.getBoundingClientRect();
  const cw = rect.width / cols;
  const ch = rect.height / rows;
  const unit = Math.min(cw, ch);
  const pts = route.map((cell) => ({ x: ((cell % cols) + 0.5) * cw, y: (Math.floor(cell / cols) + 0.5) * ch }));
  const read = typeof getComputedStyle === "function" ? getComputedStyle(board).getPropertyValue("--primary").trim() : "";
  const c = traceColours(read || cssVar("--primary", "#F5B82E"));
  soundCue("maze.trace");
  playOverlayFx({
    rect,
    ms: TRACE_MS,
    draw: ({ ctx, ms, reduced }) => {
      // Only over its own board: once the board has gone (the reveal opens at once under reduced motion), nothing more.
      if (!board.isConnected) return;
      const drawn = reduced ? 1 : easeOut(Math.min(1, ms / DRAW_MS));
      // The glow swells once the line is whole, then everything fades out before the beat.
      const swell = reduced || ms < DRAW_MS ? 0 : Math.sin(Math.min(1, (ms - DRAW_MS) / (TRACE_MS - DRAW_MS)) * Math.PI);
      const alpha = reduced ? Math.max(0, 1 - ms / TRACE_MS) : ms < GLOW_MS ? 1 : Math.max(0, 1 - (ms - GLOW_MS) / (TRACE_MS - GLOW_MS));
      const segs = (pts.length - 1) * drawn;
      const whole = Math.min(pts.length - 1, Math.max(0, Math.floor(segs)));
      const frac = segs - whole;
      let head = pts[whole]!;
      const line = () => {
        ctx.beginPath();
        ctx.moveTo(pts[0]!.x, pts[0]!.y);
        for (let i = 1; i <= whole; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
        if (whole < pts.length - 1) {
          const a = pts[whole]!;
          const b = pts[whole + 1]!;
          head = { x: a.x + (b.x - a.x) * frac, y: a.y + (b.y - a.y) * frac };
          ctx.lineTo(head.x, head.y);
        }
      };
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      // 1. The amber glow (wider and brighter as the route swells; a still glow under reduced motion).
      line();
      ctx.shadowColor = css(c.glow, 0.95);
      ctx.shadowBlur = 16 + 18 * swell;
      ctx.strokeStyle = css(c.glow, alpha * (0.5 + 0.4 * swell));
      ctx.lineWidth = Math.max(5, unit * (0.7 + 0.35 * swell));
      ctx.stroke();
      ctx.shadowBlur = 0;
      // 2. The dark edge, so the line stands off the gold trail and the cream board.
      ctx.strokeStyle = css(c.edge, alpha * 0.92);
      ctx.lineWidth = Math.max(4, unit * 0.56);
      ctx.stroke();
      // 3. The deep gold body.
      ctx.strokeStyle = css(c.body, alpha);
      ctx.lineWidth = Math.max(3, unit * 0.4);
      ctx.stroke();
      // 4. The pale core, brighter as the route swells.
      ctx.strokeStyle = css(c.core, alpha * (0.75 + 0.25 * swell));
      ctx.lineWidth = Math.max(1.5, unit * (0.12 + 0.06 * swell));
      ctx.stroke();
      // 5. The spark at the head while the line draws: a white-hot core in a gold halo, with four short rays.
      if (!reduced && drawn < 1) {
        const r = Math.max(4, unit * 0.42);
        const halo = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, r * 2.4);
        halo.addColorStop(0, css(c.spark, 1));
        halo.addColorStop(0.3, css(c.glow, 0.9));
        halo.addColorStop(1, css(c.glow, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(head.x, head.y, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
        const turn = ms / 90;
        ctx.strokeStyle = css(c.spark, 0.9);
        ctx.lineWidth = Math.max(1.2, unit * 0.08);
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = turn + (k * Math.PI) / 2;
          ctx.moveTo(head.x + Math.cos(a) * r * 0.6, head.y + Math.sin(a) * r * 0.6);
          ctx.lineTo(head.x + Math.cos(a) * r * 1.9, head.y + Math.sin(a) * r * 1.9);
        }
        ctx.stroke();
        ctx.fillStyle = css(c.spark, 1);
        ctx.beginPath();
        ctx.arc(head.x, head.y, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  });
}
