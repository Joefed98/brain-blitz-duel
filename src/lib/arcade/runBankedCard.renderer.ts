/**
 * RUN BANKED as the signed galleries draw it (Joe's review of #762, 18 Dec 2026; display only). Two looks:
 * - "action" (Action gallery #712, `07-finishes.html`, kit.css `.bank`): a chamfered card centred on the dimmed world,
 *   82 % wide up to 320 px; the eyebrow (game · outcome), RUN BANKED, one row per score part (each counting up in turn)
 *   and the gold score last.
 * - "strategy" (Strategy gallery #714, kit.css `.banked`): a plate 16 px in from the sides, 24 px off the bottom, a gold
 *   rule along its top (grey on a loss); RUN BANKED, the why line, the score on the right, the parts as one caption.
 * The parts are the run's own standard parts (the reveal's), so they add to the score the server stores for the same
 * inputs; the reveal still shows only the stored score. Colours are the kit's tokens (tokens.css, dark): 3D game art.
 */
import { reducedMotion } from "./art.renderer";
import type { StdPart } from "./arcadeStandard";
import { PARK_AFTER_MS } from "@/lib/battery";

/**
 * The card's count must be finished before the arena loop parks (battery.ts: an over run draws at full rate for
 * PARK_AFTER_MS, then once a second), or a phone would show it stopped short. A card that starts `startMs` into a hold
 * of `holdMs` gets this span: the hold's rest, cut at 100 ms before the park.
 */
export function runBankedSpan(holdMs: number, startMs: number): number {
  return Math.max(200, Math.min(holdMs, PARK_AFTER_MS - 100) - startMs);
}

type Ctx = CanvasRenderingContext2D;

const FONT = "Archivo, system-ui, sans-serif";
const BG_RAISED = "#090D1A"; // design-lint-ignore: 3D game art
const SURFACE = "#101A33"; // design-lint-ignore: 3D game art
const SURFACE2 = "#1C2A52"; // design-lint-ignore: 3D game art
const LINE = "#223058"; // design-lint-ignore: 3D game art
const TEXT = "#EEF2FF"; // design-lint-ignore: 3D game art
const TEXT2 = "#B5C6DD"; // design-lint-ignore: 3D game art
const TEXT3 = "#8F9BBF"; // design-lint-ignore: 3D game art
const GOLD = "#E2C07A"; // design-lint-ignore: 3D game art

export interface RunBankedCard {
  look: "action" | "strategy";
  /** Action: the eyebrow ("Orbit · sun reached"). Strategy: the why line ("Three mazes, every par, clean"). */
  line: string;
  parts: readonly StdPart[];
  score: number;
  loss: boolean;
}

const seg = (t: number, a: number, b: number): number => Math.min(1, Math.max(0, (t - a) / (b - a)));
const easeOut = (k: number): number => 1 - (1 - k) * (1 - k) * (1 - k);

/** The chamfered box (14 px off the top left and bottom right corners). */
function chamfer(ctx: Ctx, x: number, y: number, w: number, h: number, c: number): void {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

/** Shrinks a font (never under 10 px) until the text fits `max` (Joe's rule: text is never cut), measured with its tracking (em). */
function fitFont(ctx: Ctx, text: string, weight: number, px: number, u: number, max: number, track = 0): number {
  let s = px;
  for (;;) {
    ctx.font = `${weight} ${s * u}px ${FONT}`;
    ctx.letterSpacing = `${s * track * u}px`;
    const fits = ctx.measureText(text).width <= max;
    ctx.letterSpacing = "0px";
    if (fits || s <= 10) return s;
    s -= 0.5;
  }
}

/**
 * Draws the card. `W`×`H` is the space it sits in and `u` how many of the context's units make one CSS px (1 on a CSS
 * px canvas, 1 ÷ scale in a scaled world). `age` is ms since the card began and `span` the ms it has to finish its
 * count (the stage's hold that is left); under reduced motion it is drawn finished.
 */
export function drawRunBankedCard(ctx: Ctx, card: RunBankedCard, W: number, H: number, u: number, age: number, span: number): void {
  const still = reducedMotion();
  const t = still ? span : age;
  const rise = easeOut(seg(t, 0, Math.min(300, span * 0.25)));
  if (rise <= 0) return;
  const parts = card.parts;
  const n = parts.length;
  // The count is done by 55 % of the span, so the finished card holds for the last 45 % before the reveal.
  const rowsFrom = span * 0.15;
  const step = n > 0 ? (span * 0.3) / n : 0;
  const rowK = (i: number) => (still ? 1 : seg(t, rowsFrom + i * step, rowsFrom + (i + 1) * step));
  const scoreK = still ? 1 : easeOut(seg(t, rowsFrom + n * step * 0.6, span * 0.55));
  ctx.save();
  ctx.globalAlpha *= rise;
  ctx.textBaseline = "alphabetic";
  if (card.look === "action") {
    const w = Math.min(320 * u, W * 0.82);
    const pad = 18 * u;
    const h = (18 + 18 + 2 + 30 + 10 + 26 * n + 8 + 8 + 38 + 16) * u;
    const x = (W - w) / 2;
    const y = (H - h) / 2 + (1 - rise) * 18 * u;
    chamfer(ctx, x, y, w, h, 14 * u);
    ctx.fillStyle = BG_RAISED;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 2 * u;
    chamfer(ctx, x, y, w, h, 14 * u);
    ctx.stroke();
    ctx.restore();
    const inner = w - pad * 2;
    let cy = y + pad;
    // The eyebrow: 700 13/18, 0.08em, upper case, text-3.
    const eyebrow = card.line.toUpperCase();
    ctx.fillStyle = TEXT3;
    ctx.textAlign = "left";
    const ek = fitFont(ctx, eyebrow, 700, 13, u, inner, 0.08);
    ctx.letterSpacing = `${ek * 0.08 * u}px`;
    ctx.fillText(eyebrow, x + pad, cy + 13.5 * u);
    ctx.letterSpacing = "0px";
    cy += 18 * u + 2 * u;
    // RUN BANKED: 800 24/30, upper case.
    ctx.font = `800 ${24 * u}px ${FONT}`;
    ctx.fillStyle = TEXT;
    ctx.fillText("RUN BANKED", x + pad, cy + 23 * u);
    cy += 30 * u + 10 * u;
    // One row per part: 600 15/26 text-2, its value 800 text, a 1 px rule above.
    parts.forEach((p, i) => {
      ctx.fillStyle = LINE;
      ctx.fillRect(x + pad, cy, inner, 1 * u);
      ctx.textAlign = "left";
      ctx.fillStyle = TEXT2;
      fitFont(ctx, p.label, 600, 15, u, inner * 0.7);
      ctx.fillText(p.label, x + pad, cy + 18.5 * u);
      ctx.textAlign = "right";
      ctx.font = `800 ${15 * u}px ${FONT}`;
      ctx.fillStyle = TEXT;
      ctx.fillText(String(Math.round(p.points * rowK(i))), x + pad + inner, cy + 18.5 * u);
      cy += 26 * u;
    });
    // The score: a rule, "Score" 600 15, the number 800 32/38 gold.
    cy += 8 * u;
    ctx.fillStyle = LINE;
    ctx.fillRect(x + pad, cy, inner, 1 * u);
    cy += 8 * u;
    ctx.textAlign = "left";
    ctx.font = `600 ${15 * u}px ${FONT}`;
    ctx.fillStyle = TEXT2;
    ctx.fillText("Score", x + pad, cy + 30 * u);
    ctx.textAlign = "right";
    ctx.font = `800 ${32 * u}px ${FONT}`;
    ctx.fillStyle = GOLD;
    ctx.fillText(String(Math.round(card.score * scoreK)), x + pad + inner, cy + 30 * u);
  } else {
    // The plate: 16 px in from each side, 24 px off the bottom; padding 14 18 16; a 3 px rule along its top.
    const x = 16 * u;
    const w = W - 32 * u;
    const inner = w - 36 * u;
    const caption = parts.map((p, i) => `${i ? p.label.toLowerCase() : p.label} ${Math.round(p.points * rowK(i))}`).join(", ");
    ctx.font = `600 ${13 * u}px ${FONT}`;
    const twoLines = ctx.measureText(caption).width > inner;
    const h = (14 + 18 + 4 + 34 + 4 + (twoLines ? 36 : 18) + 16) * u;
    const y = H - 24 * u - h + (1 - rise) * 24 * u;
    chamfer(ctx, x, y, w, h, 14 * u);
    ctx.fillStyle = SURFACE;
    ctx.fill();
    if (card.loss) ctx.fillStyle = SURFACE2;
    else {
      const g = ctx.createLinearGradient(x + 14 * u, y, x + w, y + 3 * u);
      g.addColorStop(0, "#FBEDC4"); // design-lint-ignore: 3D game art
      g.addColorStop(0.34, "#E6C67E"); // design-lint-ignore: 3D game art
      g.addColorStop(0.68, "#D2AC5E"); // design-lint-ignore: 3D game art
      g.addColorStop(1, "#EED79C"); // design-lint-ignore: 3D game art
      ctx.fillStyle = g;
    }
    ctx.fillRect(x + 14 * u, y, w - 14 * u, 3 * u);
    let cy = y + 14 * u;
    // RUN BANKED: the caption type, 1.6 px apart, upper case, gold (text-2 on a loss).
    ctx.textAlign = "left";
    ctx.font = `600 ${13 * u}px ${FONT}`;
    ctx.letterSpacing = `${1.6 * u}px`;
    ctx.fillStyle = card.loss ? TEXT2 : GOLD;
    ctx.fillText("RUN BANKED", x + 18 * u, cy + 13.5 * u);
    ctx.letterSpacing = "0px";
    cy += 18 * u + 4 * u;
    // The why line (600 15/20, text-2) at the foot of the score's 34 px row; the score 800 32/34 on the right.
    ctx.font = `800 ${32 * u}px ${FONT}`;
    const sw = ctx.measureText(String(card.score)).width;
    ctx.fillStyle = TEXT2;
    fitFont(ctx, card.line, 600, 15, u, inner - sw - 12 * u);
    ctx.fillText(card.line, x + 18 * u, cy + 30 * u);
    ctx.textAlign = "right";
    ctx.font = `800 ${32 * u}px ${FONT}`;
    ctx.fillStyle = TEXT;
    ctx.fillText(String(Math.round(card.score * scoreK)), x + 18 * u + inner, cy + 28 * u);
    cy += 34 * u + 4 * u;
    // The parts, one caption (two lines when one won't hold them), text-3.
    ctx.textAlign = "left";
    ctx.font = `600 ${13 * u}px ${FONT}`;
    ctx.fillStyle = TEXT3;
    if (!twoLines) ctx.fillText(caption, x + 18 * u, cy + 13.5 * u);
    else {
      const words = caption.split(" ");
      let a = "";
      let i = 0;
      while (i < words.length && ctx.measureText(a ? `${a} ${words[i]}` : words[i]!).width <= inner) a = a ? `${a} ${words[i++]}` : words[i++]!;
      ctx.fillText(a, x + 18 * u, cy + 13.5 * u);
      ctx.fillText(words.slice(i).join(" "), x + 18 * u, cy + 31.5 * u);
    }
  }
  ctx.restore();
}
