/**
 * Hover's plain art for hoverRev 16 (docs/arcade-standard/hover.md "hoverRev 16"): the game's own sky, saucer and barrier
 * blocks, with flat shapes for what is new (the lights, the asked motion, the currents, the forks, the line, the energy
 * bar), a placeholder until the look is built. Every wall is drawn on the sim's own rectangle. The camera is zoomed by
 * HR_ZOOM_PCT with the saucer at HR_SHIP_SCREEN_X. Display only: it reads the state and never writes to it.
 */
import type { ArcadeGame, ArcadeInputEvent, CanvasSize } from "./engine";
import type { Level } from "@/lib/levels/levels";
import { reducedMotion } from "./art.renderer";
import { courseGhostsNow, drawGhostFigure, nearestCourseGhosts } from "./courseGhosts.renderer";
import type { HoverState } from "./hover";
import { drawPipe, drawSaucer, space } from "./hover.renderer";
import {
  hoverRaceGameFor, hoverRaceSpeed, hoverRaceTicks, hrShieldAt, HR_BASE_SPEED, HR_BOOST_TICKS, HR_CHARGE_FULL, HR_FALL, HR_FLOOR, HR_LEVEL,
  HR_LIGHTS, HR_LIGHT_TICKS, HR_POP_RIGHT, HR_POP_STORED, HR_POP_WRONG, HR_RISE, HR_SHIELD_R, HR_SHIP_R, HR_SHIP_SCREEN_X, HR_SHIP_X, HR_START_TICKS,
  HR_WORLD_H, HR_WORLD_W, HR_ZOOM_PCT, type HoverRaceState, type HrItem,
} from "./hoverRace";
import { retroBloom, retroClock, retroText, RETRO_WHITE } from "./retro.renderer";
import { bank, chips } from "./retroRound.renderer";

const px = (v: number) => v / 256;
const WALL = "#FF36E6";
const FORK = "#C04AFF";
const GOLD = "#FFD84A";
const CYAN = "#5CD0FF";
const GREEN = "#3DFF8A";
const ENERGY = "#1F6FA8";
const RED = "#FF4D6A";
/** The asked motion's colour; its shape says the same without it. */
const ASK = { [HR_RISE]: GREEN, [HR_FALL]: "#FF9A3C", [HR_LEVEL]: CYAN } as Record<number, string>;
const ZOOM = HR_ZOOM_PCT / 100;

/** The camera's top edge (world px): it follows the saucer inside the flight's height. */
function cameraY(s: HoverRaceState): number {
  const shown = HR_FLOOR / ZOOM;
  return Math.max(0, Math.min(HR_FLOOR - shown, px(s.y) - shown / 2));
}
/** An arrow up, down or level, in the opening. */
function askMark(ctx: CanvasRenderingContext2D, x: number, y: number, ask: number): void {
  const c = ASK[ask]!;
  ctx.strokeStyle = c;
  ctx.fillStyle = c;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (ask === HR_LEVEL) {
    ctx.beginPath();
    ctx.moveTo(x - 13, y - 5);
    ctx.lineTo(x + 13, y - 5);
    ctx.moveTo(x - 13, y + 5);
    ctx.lineTo(x + 13, y + 5);
    ctx.stroke();
    return;
  }
  const d = ask === HR_RISE ? -1 : 1;
  for (const o of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.moveTo(x - 11, y + o - d * 5);
    ctx.lineTo(x, y + o + d * 5);
    ctx.lineTo(x + 11, y + o - d * 5);
    ctx.stroke();
  }
}

function item(ctx: CanvasRenderingContext2D, s: HoverRaceState, it: HrItem, i: number): void {
  const left = px(it.x - s.distance);
  const w = px(it.w);
  if (left > HR_WORLD_W + 40 || left + w < -60) return;
  const bloom = retroBloom();
  const colour = it.narrow === undefined ? WALL : FORK;
  const top = px(it.top);
  const bottom = px(it.top + it.h);
  drawPipe(ctx, left, 0, w, top, colour, bloom, 0, "bottom", 0);
  if (it.top2 === undefined) {
    drawPipe(ctx, left, bottom, w, HR_FLOOR - bottom, colour, bloom, 0, "top", 0);
    ctx.globalAlpha = i < s.next ? 0.25 : 1;
    if (it.ask) askMark(ctx, left + w / 2, (top + bottom) / 2, it.ask);
    ctx.globalAlpha = 1;
    return;
  }
  const top2 = px(it.top2);
  const bottom2 = px(it.top2 + it.h2!);
  drawPipe(ctx, left, bottom, w, top2 - bottom, colour, bloom, 0, "both", 0);
  drawPipe(ctx, left, bottom2, w, HR_FLOOR - bottom2, colour, bloom, 0, "top", 0);
  // Each lane says what it gives.
  const lane = (y: number, thin: boolean) => retroText(ctx, thin ? "FAST" : "WIDE", left + 34, y - 6, 12, thin ? GOLD : RETRO_WHITE, "center");
  lane((top + bottom) / 2, it.narrow === 0);
  lane((top2 + bottom2) / 2, it.narrow === 1);
  if (it.shield && !s.picked) {
    const p = hrShieldAt(it);
    ctx.strokeStyle = CYAN;
    ctx.fillStyle = "rgba(92,208,255,0.3)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px(p.x - s.distance), px(p.y), px(HR_SHIELD_R) - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** The energy bar on its strip: four cells, a stored boost, or a boost running out. */
function energy(ctx: CanvasRenderingContext2D, s: HoverRaceState): void {
  const y = HR_FLOOR;
  const h = HR_WORLD_H - HR_FLOOR;
  ctx.fillStyle = "#04061A";
  ctx.fillRect(0, y, HR_WORLD_W, h);
  const x0 = 12;
  const w = HR_WORLD_W - 24;
  ctx.fillStyle = "rgba(120,150,220,0.18)";
  ctx.fillRect(x0, y + 6, w, h - 12);
  if (s.boost > 0) {
    ctx.fillStyle = GOLD;
    ctx.fillRect(x0, y + 6, (w * s.boost) / HR_BOOST_TICKS, h - 12);
  } else if (s.stored) {
    ctx.fillStyle = GOLD;
    ctx.fillRect(x0, y + 6, w, h - 12);
  } else {
    ctx.fillStyle = ENERGY;
    ctx.fillRect(x0, y + 6, (w * s.charge) / HR_CHARGE_FULL, h - 12);
  }
  ctx.fillStyle = "#04061A";
  if (!s.stored && s.boost <= 0) for (let i = 1; i < HR_CHARGE_FULL; i++) ctx.fillRect(x0 + (w * i) / HR_CHARGE_FULL - 1, y + 6, 2, h - 12);
  const lit = s.stored && s.boost <= 0;
  const dark = lit || s.boost * 2 > HR_BOOST_TICKS;
  retroText(ctx, s.boost > 0 ? "BOOST" : lit ? "SWIPE RIGHT TO BOOST" : "ENERGY", HR_WORLD_W / 2, y + h / 2 - 6, 12, dark ? "#1A1204" : RETRO_WHITE, "center");
}

/** The three lights, then the green. */
function lights(ctx: CanvasRenderingContext2D, s: HoverRaceState): void {
  const race = s.tick - HR_START_TICKS;
  if (race > 40) return;
  const lit = Math.min(HR_LIGHTS, Math.floor(s.tick / HR_LIGHT_TICKS) + 1);
  const go = race > 0;
  for (let i = 0; i < HR_LIGHTS; i++) {
    ctx.fillStyle = go ? GREEN : i < lit ? RED : "#2A2F4A";
    ctx.strokeStyle = "#04061A";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(HR_WORLD_W / 2 + (i - (HR_LIGHTS - 1) / 2) * 52, 130, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  retroText(ctx, go ? "GO!" : String(HR_LIGHTS + 1 - lit), HR_WORLD_W / 2, 164, 26, go ? GREEN : RETRO_WHITE, "center");
  if (!go) retroText(ctx, s.jumped ? "TOO SOON" : "TAP ON GREEN", HR_WORLD_W / 2, 204, 12, s.jumped ? RED : RETRO_WHITE, "center");
}

export function drawHoverRace(ctx: CanvasRenderingContext2D, s: HoverRaceState, size: CanvasSize): void {
  const k = Math.min(size.width / HR_WORLD_W, size.height / HR_WORLD_H);
  ctx.save();
  ctx.translate((size.width - HR_WORLD_W * k) / 2, (size.height - HR_WORLD_H * k) / 2);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.rect(0, 0, HR_WORLD_W, HR_WORLD_H);
  ctx.clip();
  space(ctx, HR_WORLD_W, HR_WORLD_H, reducedMotion() ? 0 : retroClock(), px(s.distance), HR_WORLD_H);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, HR_WORLD_W, HR_FLOOR);
  ctx.clip();
  ctx.translate(HR_SHIP_SCREEN_X, 0);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-px(HR_SHIP_X), -cameraY(s));
  // The currents: a tinted band with arrows the way it pulls.
  for (const c of s.course.currents) {
    const x = px(c.x - s.distance);
    const w = px(c.w);
    if (x > HR_WORLD_W + 40 || x + w < -60) continue;
    const up = c.pull < 0;
    ctx.fillStyle = up ? "rgba(61,255,138,0.13)" : "rgba(255,154,60,0.13)";
    ctx.fillRect(x, 0, w, HR_FLOOR);
    ctx.strokeStyle = up ? "rgba(61,255,138,0.55)" : "rgba(255,154,60,0.55)";
    ctx.lineWidth = 3;
    const d = up ? -1 : 1;
    const drift = reducedMotion() ? 0 : ((s.tick * d) % 70 + 70) % 70;
    for (let ax = x + 35; ax < x + w; ax += 70) {
      for (let ay = drift - 35; ay < HR_FLOOR; ay += 70) {
        ctx.beginPath();
        ctx.moveTo(ax - 8, ay - d * 4);
        ctx.lineTo(ax, ay + d * 4);
        ctx.lineTo(ax + 8, ay - d * 4);
        ctx.stroke();
      }
    }
  }
  s.course.items.forEach((it, i) => item(ctx, s, it, i));
  // The finish line, where the saucer's centre crosses it.
  const line = px(s.course.len - s.distance + HR_SHIP_X);
  if (line < HR_WORLD_W + 40) {
    for (let y = 0; y < HR_FLOOR; y += 12) {
      ctx.fillStyle = (y / 12) % 2 ? "#FFFFFF" : "#11131F";
      ctx.fillRect(line, y, 8, 12);
      ctx.fillStyle = (y / 12) % 2 ? "#11131F" : "#FFFFFF";
      ctx.fillRect(line + 8, y, 8, 12);
    }
  }
  const craft = { y: s.y, vy: s.vy, tick: s.tick, discR: HR_SHIP_R, crashed: false, distance: s.distance } as unknown as HoverState;
  const ghosts = courseGhostsNow();
  if (ghosts.length) {
    const r = px(HR_SHIP_R);
    for (const g of nearestCourseGhosts(ghosts, s.distance, s.y)) {
      const gx = px(HR_SHIP_X + g.gx - s.distance);
      const gy = px(g.gy);
      drawGhostFigure(ctx, g, { x: gx - r, y: gy - r, w: r * 2, h: r * 2 }, (c) => {
        c.save();
        c.translate(gx - px(HR_SHIP_X), 0);
        drawSaucer(c, { ...craft, y: g.gy, vy: 0 }, false);
        c.restore();
      }, HR_WORLD_W);
    }
  }
  // Stalled: a slow blink in place; safe: a quick one.
  if (s.stall > 0) ctx.globalAlpha = 0.5;
  else if (s.ghost) ctx.globalAlpha = reducedMotion() ? 0.7 : Math.floor(s.tick / 4) % 2 ? 0.45 : 0.9;
  drawSaucer(ctx, craft, false);
  ctx.globalAlpha = 1;
  if (s.shields > 0) {
    ctx.strokeStyle = CYAN;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px(HR_SHIP_X), px(s.y), px(HR_SHIP_R) + 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (s.stall > 0) retroText(ctx, "STALLED", px(HR_SHIP_X), px(s.y) - 34, 12, RED, "center");
  else {
    const age = s.tick - s.popAt;
    const said = s.pop === HR_POP_RIGHT ? "SPEED UP" : s.pop === HR_POP_WRONG ? "SLOWER" : s.pop === HR_POP_STORED ? "BOOST READY" : "";
    if (said && age < 36) retroText(ctx, said, px(HR_SHIP_X) + 4, px(s.y) + 24, 12, s.pop === HR_POP_WRONG ? RED : s.pop === HR_POP_STORED ? GOLD : GREEN, "center");
  }
  ctx.restore();

  // How far there is to go, along the top of the energy strip.
  energy(ctx, s);
  const far = Math.min(1, s.distance / s.course.len);
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.fillRect(0, HR_FLOOR, HR_WORLD_W, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, HR_FLOOR, HR_WORLD_W * far, 4);

  lights(ctx, s);
  const pace = Math.round((100 * (s.stall > 0 ? 0 : hoverRaceSpeed(s))) / HR_BASE_SPEED);
  chips(ctx, HR_WORLD_W, [["SPEED", `${pace}%`]], [["SHIELDS", String(s.shields), CYAN]]);
  bank(ctx, ctx, "hover", s.tick, s.ended !== 0, HR_WORLD_W, HR_WORLD_H, s.ended === 1 ? "FINISH" : "",
    [{ label: "TIME", value: Math.round(hoverRaceTicks(s) / 60), suffix: " s" }, { label: "COURSE", value: Math.floor(100 * far), suffix: "%" }], GOLD);
  ctx.restore();
}

export function hoverRaceArtGame(level?: Level | null): ArcadeGame<HoverRaceState, ArcadeInputEvent | null> {
  return { ...hoverRaceGameFor(level), draw: drawHoverRace };
}
