/**
 * The Storm live's arena: Practice's own picture of the storm (storm2.renderer.ts, unchanged) with what passes between the two
 * players on top. Display only, drawn from the state.
 *
 * The bounds rule: a sent strike fills exactly the column it strikes. It is told from the storm's own lightning by shape as well
 * as colour: a dashed outline with arrows falling through it while it is only marked, then broad diagonal bars, always in the
 * sender's colour. The walls, what flies and the words are the kit's, the same in every game with an attack.
 */
import { STORM_H, STORM_SPARK_R, STORM_TOP, STORM_W, type StormState } from "@/lib/arcade/storm";
import { drawStorm2 } from "@/lib/arcade/storm2.renderer";
import { ATTACK } from "../kit/attack";
import { attackFlies, ATTACK_INKS, drawAttackFlights, drawAttackHits, drawAttackWalls, type AttackGate } from "../kit/attackLook.renderer";
import type { ArenaFrame } from "./action";
import { STORM_LIVE_TUNING as T } from "./tuning";

type Ctx = CanvasRenderingContext2D;
type Size = { width: number; height: number };
export const { you: YOU, them: THEM } = ATTACK_INKS;
/** Each wall is this wide, px. */
const WALL = 7;
const DARK = "#08101A";
const FONT = "Archivo, system-ui, sans-serif";
const TAU = Math.PI * 2;
/** The HUD's own band (lives, storms) stays clear of the columns. */
const COLUMN_TOP = 44;

/**
 * A run that ended in the last storm, as an arena that is still being watched: the storm goes on without it. The renderer's own finish
 * runs on one canvas's clock, so it can't be used where two arenas share one or where time can be moved.
 */
export const goesOn = (run: StormState, tick: number): StormState => (run.ended === 2 ? { ...run, ended: 0, tick, out: run.endTick } : run);

function column(c: Ctx, x: number, f: ArenaFrame, ink: string): void {
  const { go, at, end, hit } = f.volley!;
  const tick = f.run.tick;
  const [left, tall] = [x - T.width / 2, STORM_H - COLUMN_TOP];
  c.save();
  c.beginPath();
  c.rect(left, COLUMN_TOP, T.width, tall);
  c.clip();
  const slide = f.still ? 0 : tick * 3;
  if (tick < go) {
    const k = Math.min(1, Math.max(0, (tick - at) / T.mark));
    c.globalAlpha = 0.16 + 0.3 * k;
    c.fillStyle = ink;
    c.fillRect(left, COLUMN_TOP, T.width, tall);
    c.globalAlpha = 0.95;
    c.strokeStyle = ink;
    c.lineWidth = 4;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    for (let y = COLUMN_TOP - 60 + (slide % 60); y < STORM_H + 20; y += 60) {
      c.moveTo(x - 9, y);
      c.lineTo(x, y + 9);
      c.lineTo(x + 9, y);
    }
    c.stroke();
    c.lineWidth = 3;
    c.setLineDash([12, 8]);
    c.lineDashOffset = -slide;
    c.strokeRect(left + 1.5, COLUMN_TOP - 4, T.width - 3, tall + 8);
  } else {
    const k = tick <= end ? 1 : Math.max(0, 1 - (tick - end) / 6);
    c.globalAlpha = k * (hit === 2 ? 0.75 : 1);
    const light = c.createLinearGradient(left, 0, left + T.width, 0);
    light.addColorStop(0, ink);
    light.addColorStop(0.5, "#FFFFFF");
    light.addColorStop(1, ink);
    c.fillStyle = light;
    c.fillRect(left, COLUMN_TOP, T.width, tall);
    c.fillStyle = ink;
    c.beginPath();
    for (let y = COLUMN_TOP - 60 + ((slide * 2) % 48); y < STORM_H + 48; y += 48) {
      c.moveTo(left, y);
      c.lineTo(left + T.width, y - 26);
      c.lineTo(left + T.width, y - 8);
      c.lineTo(left, y + 18);
      c.closePath();
    }
    c.fill();
  }
  c.restore();
}

function spark(c: Ctx, trail: NonNullable<ArenaFrame["other"]>, mine: { x: number; y: number }, ink: string): void {
  const { x, y } = trail[trail.length - 1]!;
  c.save();
  // It makes way for this player's own spark, so a warning there is never covered.
  c.globalAlpha = 0.2 + 0.8 * Math.min(1, Math.max(0, (Math.hypot(x - mine.x, y - mine.y) - 20) / 40));
  c.strokeStyle = ink;
  c.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    c.globalAlpha *= 1;
    c.lineWidth = (6 * i) / trail.length;
    c.beginPath();
    c.moveTo(trail[i - 1]!.x, trail[i - 1]!.y);
    c.lineTo(trail[i]!.x, trail[i]!.y);
    c.stroke();
  }
  c.fillStyle = DARK;
  c.beginPath();
  c.arc(x, y, STORM_SPARK_R, 0, TAU);
  c.fill();
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(x, y, STORM_SPARK_R - 1.25, 0, TAU);
  c.stroke();
  c.fillStyle = ink;
  c.beginPath();
  c.arc(x, y, 3.2, 0, TAU);
  c.fill();
  c.restore();
}

/** One whole arena. `inks`: this arena's own player's colour, and the other's. `words`: what was sent, taken off and is coming. */
export function drawStormLiveArena(ctx: Ctx, f: ArenaFrame, size: Size, inks: readonly [string, string] = f.own ? [YOU, THEM] : [THEM, YOU], words = true): void {
  drawStorm2(ctx, f.run, size);
  const c = ctx;
  const [kx, ky] = [size.width / STORM_W, size.height / STORM_H];
  const me = { x: f.run.px / 256, y: f.run.py / 256 };
  c.save();
  c.beginPath();
  c.rect(0, 0, size.width, size.height);
  c.clip();
  c.scale(kx, ky);
  if (f.volley) {
    c.save();
    // Like the storm's own bands it goes under the spark: a strike never hides you.
    c.beginPath();
    c.rect(0, 0, STORM_W, STORM_H + 100);
    c.arc(me.x, me.y, STORM_SPARK_R + 3, 0, TAU, true);
    c.clip("evenodd");
    for (const x of f.volley.xs) column(c, x, f, inks[1]);
    c.restore();
  }
  if (f.other) spark(c, f.other, me, inks[1]);
  c.restore();

  // What the two send each other looks as it does in every live game (kit/attackLook.renderer.ts), in screen px.
  const gate: AttackGate = { left: WALL / 2, right: size.width - WALL / 2, foot: size.height, unit: size.height / ATTACK.holds, wide: WALL, you: inks[0], them: inks[1] };
  // Where a strike comes down is drawn above, so the kit's flash across the whole floor isn't wanted here.
  const moments = f.moments.filter((m) => m.k !== "land");
  c.save();
  if (f.lane) drawAttackWalls(c, gate, f.lane, f.run.tick, f.still);
  drawAttackHits(c, gate, moments, f.now, f.still);
  if (!f.still && attackFlies(moments, f.now)) drawAttackFlights(c, gate, moments, f.now, { from: [{ x: f.gold.x * kx, y: f.gold.y * ky }], rival: { x: size.width - 56, y: 0 }, big: 26 });
  c.restore();
  if (!words || !f.word) return;
  const { text, small, tone } = f.word;
  c.save();
  c.textBaseline = "alphabetic";
  c.textAlign = "right";
  c.lineJoin = "round";
  c.lineWidth = 4;
  c.strokeStyle = DARK;
  const say = (line: string, y: number, ink: string, font: string): void => {
    c.font = font;
    c.strokeText(line, size.width - 14, y);
    c.fillStyle = ink;
    c.fillText(line, size.width - 14, y);
  };
  say(text, 24, tone === "you" ? inks[0] : tone === "them" ? inks[1] : "#FFFFFF", `800 13.5px ${FONT}`);
  if (small) say(small, 38, "#FFFFFF", `600 11px ${FONT}`);
  c.restore();
}
