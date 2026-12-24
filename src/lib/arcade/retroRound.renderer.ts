import { hudInWorld, noteHud } from "./hudPlacement";
import { RETRO_FONT, retroTextFloor, retroText } from "./retro.renderer";
import { WORLD_END_MS, retroEndAge, retroFinishWait, retroMarquee, type RetroMarqueeStat } from "./retroFx.renderer";
import { reducedMotion } from "./art.renderer";
import { arcadeFxNow } from "./arcadeFx.renderer";
import { roundEndMarqueeAge } from "@/lib/roundEnd/run";

type Ctx = CanvasRenderingContext2D;
type Chip = [label: string, value: string | number, colour?: string];

/** Keep counters in a single strip. Labels share the width left by the actual figures. */
export function chips(c: Ctx, width: number, left: Chip[], right: Chip[], x = 0, y = 6) {
  const all = [...left, ...right];
  all.forEach(([label, value], i) => noteHud({ label, value: String(value), main: i === 0 }));
  if (!hudInWorld()) return;
  c.save();
  c.translate(x, y);
  const chars = all.reduce((n, [label, v]) => n + label.length + String(v).length, 0);
  const px = Math.max(retroTextFloor(), Math.min(13, Math.floor((width - 12 - all.length * 18) / chars)));
  const size = ([label, v]: Chip) => (label.length + String(v).length) * px + 14;
  let start = 6;
  for (const chip of all) {
    if (chip === right[0]) start = width - 6 - right.reduce((n, item) => n + size(item) + 4, 0) + 4;
    const [label, v, ink = "#68F6FF"] = chip;
    const w = size(chip);
    c.fillStyle = "rgba(4,7,23,.94)";
    c.strokeStyle = "rgba(161,208,255,.34)";
    c.lineWidth = 1;
    c.beginPath();
    if (typeof c.roundRect === "function") c.roundRect(start + 0.5, 0.5, w - 1, 25, 7);
    else c.rect(start + 0.5, 0.5, w - 1, 25);
    c.fill();
    c.stroke();
    c.font = px + "px " + RETRO_FONT;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#DAE3F7";
    c.fillText(label, start + 5, 14);
    c.fillStyle = ink;
    c.fillText(String(v), start + 9 + label.length * px, 14);
    start += w + 4;
  }
  c.restore();
}

// A stopped sim never has to advance a tick for this sequence. The last 1.6 s
// are reserved for the existing marquee, even if another effect is finishing.

export function finishProgress(key: object, game: string, tick: number, ended: boolean) {
  const age = retroEndAge(key, game + "-world", ended, tick);
  return age === null ? null : Math.min(1, age / WORLD_END_MS);
}
export function bank(
  c: Ctx,
  key: object,
  game: string,
  tick: number,
  ended: boolean,
  w: number,
  h: number,
  win: string,
  stats: RetroMarqueeStat[],
  accent: string,
) {
  const turn = ended ? roundEndMarqueeAge(arcadeFxNow()) : undefined;
  const age = retroEndAge(key, game + "-tally", ended, tick);
  if (age === null || turn === null) return;
  const t = turn ?? age - retroFinishWait(game, age, WORLD_END_MS);
  if (t < 0) return;
  retroMarquee(c, w, h, "RUN BANKED", stats, t, { accent, noBlur: game === "snake" });
  if (win && (t > 180 || reducedMotion())) retroText(c, win, w / 2, h / 2 - 99, 13, "#FFD45A", "center");
}

/** Pixel fragments emitted by the last contact, with a short gravity arc. */
export function fragments(c: Ctx, x: number, y: number, k: number, colour: string) {
  if (k >= 1) return;
  c.save();
  c.globalAlpha = 1 - k * k;
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      r = (30 + ((i * 37) % 90)) * k;
    c.fillStyle = i % 3 ? colour : "#FFF6DD";
    const d = i % 2 ? 3 : 5;
    c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r + 65 * k * k), d, d);
  }
  c.restore();
}
