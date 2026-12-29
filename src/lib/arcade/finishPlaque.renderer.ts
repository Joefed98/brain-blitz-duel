/**
 * Stage 12 F5 (5 Dec 2026, Joe's art direction: every run gets a designed finish, bold colour, glow and motion,
 * desirable not muted): the Action and Strategy families' every-run finish, the plaque. Iron Wall's WALL HELD card is
 * the model (the arcade finishes audit, docs/stage12-game-identity/audit-arcade.md): the world dims, a navy plate in a
 * glowing gold frame stamps in, its headline names what the run achieved with the run's own number counting up, and a
 * row of chips counts the rest in turn; a light sweeps the frame once and gold sparks twinkle at its corners. Never
 * "game over", "time" or a failure word.
 *
 * Display only: drawn over the stopped world from the time since the run ended (`ms`, the game's own presentation
 * clock, while its stage holds the submit), never read by a sim. Reduced motion (`still`): the finished plaque, still.
 * Reduced effects: no canvas blur, fewer sparks.
 */
import { ARCADE_FX_DISPLAY_FONT, arcadeFxMomentUntil, arcadeFxNow } from "./arcadeFx.renderer";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { roundEndRunning } from "@/lib/roundEnd/run";

/** How long the plaque takes to finish (its last chip landed): the stages hold at least this long. */
export const FINISH_PLAQUE_MS = 1500;

const GOLD = "#F2C75C";
/** The loss red (tokens.css --jz-loss on game screens). */
const LOSS_RED = "#FF5A6E";
/** Polish (Joe, 5 Dec 2026: "bigger and brighter, glow and shine"): the plate is drawn this much larger about its centre,
 *  never wider than the world less 20 px. */
export const FINISH_PLAQUE_SCALE = 1.15;
const GOLD_HOT = "#FFE6A3";
const PLATE = "rgba(11,15,28,0.95)";
const INK = "#F3F1EC";
const SOFT = "rgba(243,241,236,0.72)";

/** One chip under the headline: a label and the run's number (counted up), or fixed text. */
export interface FinishChip {
  label: string;
  value: number | string;
  /** Written after a counted number ("/ 6", " m"). */
  suffix?: string;
}

export interface FinishPlaqueSpec {
  /** The big number, counted up (e.g. 261), with the text either side ("", " m CLIMBED"); `shown`, where given, is the
   *  number to draw now (a game whose sound ticks with its own tally passes that tally, so the two agree). */
  count?: { value: number; before?: string; after?: string; shown?: number };
  /** A headline in place of a count (a fixed achievement, e.g. "ALL 10 LEVELS"). */
  headline?: string;
  /** One line under the headline (e.g. "OF THE COURSE"). */
  line?: string;
  chips?: readonly FinishChip[];
  /** Stage 12 F6: a row of pips under the line, one per item (a kick, a ball, a hole), lit ones lighting in turn. */
  pips?: readonly boolean[];
  /** Kept for older callers; the frame no longer takes it (Joe, 18 Dec 2026: the finish edge is gold for a win, red for a
   *  loss, whatever the game's family colour). */
  accent?: string;
  /** The run ended in a loss (out of lives, the reef at the line): the frame in the loss red, not gold. */
  loss?: boolean;
}

export interface FinishPlaqueOptions {
  still: boolean;
  /** The plate's centre (world px); default 40 % down. */
  cy?: number;
  /** Dim the world behind it (0…1; default 0.6, 0 to leave the world as it is). */
  dim?: number;
  /** The plate's width; default the world's less 40 px, at most 340. */
  width?: number;
}

/** `colour` (#RRGGBB; anything else reads as the gold) at `a`. */
function withAlpha(colour: string, a: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(colour) ?? /^#([0-9a-f]{6})$/i.exec(GOLD)!;
  const n = parseInt(m[1]!, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

const ease = (v: number) => 1 - (1 - Math.min(1, Math.max(0, v))) ** 3;

/** The plate's height for a spec (the stage and checks read it to keep the plate clear of controls). */
export function finishPlaqueHeight(spec: FinishPlaqueSpec): number {
  return Math.ceil(plateHeight(spec) * FINISH_PLAQUE_SCALE);
}

/** The plate's height before its polish scale. */
function plateHeight(spec: FinishPlaqueSpec): number {
  return 26 + 46 + (spec.line ? 26 : 0) + ((spec.pips?.length ?? 0) > 0 ? 24 : 0) + ((spec.chips?.length ?? 0) > 0 ? 46 : 0) + 10;
}

/** Draws the plaque `ms` after the run ended (nothing before 0). */
export function drawFinishPlaque(ctx: CanvasRenderingContext2D, W: number, H: number, ms: number, spec: FinishPlaqueSpec, opts: FinishPlaqueOptions): void {
  // A game whose own finish is registered counts in its performance box, never on a plaque over the finish.
  if (ms < 0 || roundEndRunning()) return;
  const t = opts.still ? 10_000 : ms;
  const lite = arcadeReducedEffects();
  // The finish edge (Joe, 18 Dec 2026): gold for a win, the loss red for a loss, whatever the game's family colour.
  const accent = spec.loss ? LOSS_RED : GOLD;
  const pw = Math.min(opts.width ?? W - 40, 340);
  const ph = plateHeight(spec);
  const cy = opts.cy ?? H * 0.4;
  const left = W / 2 - pw / 2;
  const top = cy - ph / 2;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  // The world dims behind it.
  const dim = opts.dim ?? 0.6;
  if (dim > 0) {
    ctx.fillStyle = `rgba(6,8,16,${(dim * ease(t / 260)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Bigger: everything below is drawn FINISH_PLAQUE_SCALE larger about the plate's centre (kept inside the world).
  const big = Math.max(1, Math.min(FINISH_PLAQUE_SCALE, (W - 20) / pw));
  ctx.translate(W / 2, cy);
  ctx.scale(big, big);
  ctx.translate(-W / 2, -cy);

  // A soft halo of the accent round the plate (not with reduced effects).
  if (!lite && typeof ctx.createRadialGradient === "function") {
    const halo = ctx.createRadialGradient(W / 2, cy, Math.min(pw, ph) * 0.3, W / 2, cy, pw * 0.75);
    if (halo) {
      halo.addColorStop(0, withAlpha(accent, 0.24));
      halo.addColorStop(1, withAlpha(accent, 0));
      ctx.save();
      ctx.globalAlpha = Math.min(1, t / 300);
      ctx.fillStyle = halo;
      ctx.fillRect(W / 2 - pw * 0.8, cy - pw * 0.8, pw * 1.6, pw * 1.6);
      ctx.restore();
    }
  }

  // The plate stamps in (a little large, settling), in a glowing frame.
  const inAge = t / 220;
  const scale = opts.still ? 1 : 1.12 - 0.12 * ease(inAge);
  ctx.save();
  ctx.globalAlpha = Math.min(1, inAge * 1.5);
  ctx.translate(W / 2, cy);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -cy);
  // Brighter: a lifted navy plate (lighter at the top) with a gloss band across its top third.
  const plate = typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(0, top, 0, top + ph) : null;
  if (plate) {
    plate.addColorStop(0, "rgba(22,32,64,0.97)");
    plate.addColorStop(0.55, "rgba(13,18,36,0.96)");
    plate.addColorStop(1, PLATE);
  }
  ctx.fillStyle = plate ?? PLATE;
  ctx.beginPath();
  ctx.roundRect(left, top, pw, ph, 14);
  ctx.fill();
  if (plate) {
    const gloss = ctx.createLinearGradient(0, top, 0, top + ph * 0.42);
    gloss.addColorStop(0, "rgba(255,255,255,0.08)");
    gloss.addColorStop(1, "rgba(255,255,255,0)");
    ctx.save();
    ctx.clip();
    ctx.fillStyle = gloss;
    ctx.fillRect(left, top, pw, ph * 0.42);
    ctx.restore();
    ctx.beginPath();
    ctx.roundRect(left, top, pw, ph, 14);
  }
  // A polished frame: the accent lit hot along the top, deep along the bottom, with a strong glow.
  if (!lite) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 28;
  }
  const rim = typeof ctx.createLinearGradient === "function" && !spec.loss ? ctx.createLinearGradient(0, top, 0, top + ph) : null;
  if (rim) {
    rim.addColorStop(0, GOLD_HOT);
    rim.addColorStop(0.45, GOLD);
    rim.addColorStop(1, "#B98A2E");
  }
  ctx.strokeStyle = rim ?? accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.stroke();
  ctx.shadowBlur = 0;
  // A fine inner rule.
  ctx.strokeStyle = "rgba(226,192,122,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(left + 5, top + 5, pw - 10, ph - 10, 10);
  ctx.stroke();

  // The headline: the run's number counting up, or the achievement.
  let y = top + 26 + 20;
  const countAge = (t - 120) / 900;
  const text = spec.count
    ? `${spec.count.before ?? ""}${opts.still ? spec.count.value : (spec.count.shown ?? Math.round(spec.count.value * ease(countAge)))}${spec.count.after ?? ""}`
    : (spec.headline ?? "");
  let px = 40;
  ctx.font = `900 ${px}px ${ARCADE_FX_DISPLAY_FONT}`;
  while (px > 22 && typeof ctx.measureText === "function" && (ctx.measureText(text)?.width ?? 0) > pw - 36) {
    px -= 2;
    ctx.font = `900 ${px}px ${ARCADE_FX_DISPLAY_FONT}`;
  }
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillText(text, W / 2 + 2, y + 2);
  if (!lite) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 16;
  }
  const landed = spec.count?.shown !== undefined ? spec.count.shown >= spec.count.value : countAge >= 1;
  // Brighter: a landed gold headline is lit white-gold at the top (the shine), the accent below.
  const shine = (landed || opts.still) && !spec.accent && typeof ctx.createLinearGradient === "function" ? ctx.createLinearGradient(0, y - px / 2, 0, y + px / 2) : null;
  if (shine) {
    shine.addColorStop(0.2, "#FFE9A6");
    shine.addColorStop(0.5, "#F8D064");
    shine.addColorStop(0.8, "#EBAE3A");
  }
  ctx.fillStyle = shine ?? (landed || opts.still ? accent : GOLD_HOT);
  ctx.fillText(text, W / 2, y);
  ctx.shadowBlur = 0;
  y += 23 + 6;
  if (spec.line) {
    ctx.font = `800 17px ${ARCADE_FX_DISPLAY_FONT}`;
    ctx.fillStyle = INK;
    ctx.fillText(spec.line, W / 2, y + 4);
    y += 26;
  }

  // The pips: one per item, the lit ones lighting in turn (60 ms apart, from 200 ms).
  const pips = spec.pips ?? [];
  if (pips.length > 0) {
    const r = pips.length > 8 ? 6 : 7;
    const step = Math.min(r * 2 + 8, (pw - 40) / pips.length);
    pips.forEach((lit, i) => {
      const x = W / 2 + (i - (pips.length - 1) / 2) * step;
      const on = lit && (opts.still || t > 200 + i * 60);
      const pop = on && !opts.still ? 1 + 0.35 * (1 - ease((t - 200 - i * 60) / 180)) : 1;
      ctx.beginPath();
      ctx.arc(x, y + 10, r * pop, 0, Math.PI * 2);
      if (on) {
        if (!lite) {
          ctx.shadowColor = accent;
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = "rgba(243,241,236,0.12)";
        ctx.fill();
        ctx.strokeStyle = "rgba(243,241,236,0.35)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    });
    y += 24;
  }

  // The chips, each counting up in turn.
  const chips = spec.chips ?? [];
  if (chips.length > 0) {
    const gap = 8;
    const cw = Math.min(110, (pw - 24 - gap * (chips.length - 1)) / chips.length);
    const total = chips.length * cw + gap * (chips.length - 1);
    // 11.2 world px: 10 px where a 390-wide world is drawn on a 375 px phone. In capitals when every label fits its chip that way.
    const small = `700 11.2px ${ARCADE_FX_DISPLAY_FONT}`;
    ctx.font = small;
    const caps = typeof ctx.measureText !== "function" || chips.every((chip) => (ctx.measureText(chip.label.toUpperCase())?.width ?? 0) <= cw - 8);
    chips.forEach((chip, i) => {
      const age = opts.still ? 1 : (t - 380 - i * 170) / 260;
      if (age <= 0) return;
      const x = W / 2 - total / 2 + i * (cw + gap);
      const lift = opts.still ? 0 : 6 * (1 - ease(age));
      ctx.save();
      ctx.globalAlpha = Math.min(1, age * 2);
      ctx.fillStyle = "rgba(24,32,58,0.95)";
      ctx.beginPath();
      ctx.roundRect(x, y + 4 + lift, cw, 36, 9);
      ctx.fill();
      ctx.strokeStyle = "rgba(226,192,122,0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
      const value =
        typeof chip.value === "number"
          ? `${opts.still ? chip.value : Math.round(chip.value * ease((t - 380 - i * 170) / 600))}${chip.suffix ?? ""}`
          : chip.value;
      ctx.font = `900 16px ${ARCADE_FX_DISPLAY_FONT}`;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(value, x + cw / 2, y + 16 + lift);
      ctx.font = small;
      ctx.fillStyle = SOFT;
      ctx.fillText(caps ? chip.label.toUpperCase() : chip.label, x + cw / 2, y + 32 + lift);
      ctx.restore();
    });
  }

  // A light sweeps the frame once (from 300 ms, over 600 ms).
  const sweep = (t - 300) / 600;
  if (!opts.still && sweep > 0 && sweep < 1 && typeof ctx.createLinearGradient === "function") {
    const sx = left + pw * sweep;
    const g = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0);
    if (g) {
      g.addColorStop(0, "rgba(255,240,200,0)");
      g.addColorStop(0.5, "rgba(255,240,200,0.42)");
      g.addColorStop(1, "rgba(255,240,200,0)");
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(left, top, pw, ph, 14);
      ctx.clip();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = g;
      ctx.fillRect(sx - 40, top, 80, ph);
      ctx.restore();
    }
  }
  ctx.restore();

  // Gold sparks twinkling at the corners (not under reduced motion).
  if (!opts.still && t > 160) {
    const n = lite ? 4 : 12;
    for (let i = 0; i < n; i++) {
      const corner = i % 4;
      const cx = corner % 2 === 0 ? left : left + pw;
      const cyy = corner < 2 ? top : top + ph;
      const phase = ((t / 1000) * 2.4 + i * 0.37) % 1;
      const r = 2 + 3.2 * Math.sin(Math.PI * phase);
      const off = 8 + 10 * ((i * 7) % 5) / 5;
      const dx = (corner % 2 === 0 ? -1 : 1) * off * (0.4 + 0.6 * phase);
      const dy = (corner < 2 ? -1 : 1) * off * (0.4 + 0.6 * phase);
      ctx.globalAlpha = Math.sin(Math.PI * phase) * Math.min(1, (t - 160) / 200);
      ctx.fillStyle = i % 2 ? GOLD_HOT : accent;
      ctx.beginPath();
      ctx.arc(cx + dx, cyy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** Whether the frame being drawn is a live stage's (stage 12 F6): renderers that reveals and replays share draw their
 *  plaque only inside `drawingLive`, so a reveal's final picture never carries it. Display only. */
let live = false;
export function drawingLive<T>(draw: () => T): T {
  const was = live;
  live = true;
  try {
    return draw();
  } finally {
    live = was;
  }
}
export const finishPlaqueLive = (): boolean => live;

/** Per canvas: the end it is drawing (`key`) and when its plaque starts. */
const endSeen = new WeakMap<object, { key: number; start: number }>();
/**
 * The plaque's clock: ms since this canvas's plaque started for this end (`key`: the end's tick, or any value that
 * changes with the run). With `game`, Joe's rule (5 Dec 2026): the game's own moment plays first and in full, so the
 * plaque starts only once the shared success layer's last banner for the game has ended (negative until then: nothing
 * drawn). Display only.
 */
export function finishPlaqueAge(ctx: object, key: number, game?: string): number {
  const now = arcadeFxNow();
  let seen = endSeen.get(ctx);
  if (!seen || seen.key !== key) endSeen.set(ctx, (seen = { key, start: now }));
  if (game) seen.start = Math.max(seen.start, arcadeFxMomentUntil(game));
  return now - seen.start;
}

/** How long a stage holds its submit for the plaque: the plaque, after whatever of the game's own moment is still to run. */
export function finishPlaqueHoldMs(game: string): number {
  return FINISH_PLAQUE_MS + Math.max(0, arcadeFxMomentUntil(game) - arcadeFxNow());
}
