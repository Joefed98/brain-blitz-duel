/**
 * Orbit's 3D view's 2D layer (the Action redesign build, 18 Dec 2026; display only). The signed gallery's HUD (#712,
 * round 3's `01-orbit.html`): PLANETS, SLING and DUST pills from the top left (the kit's 30 px pills, wrapping), the slim
 * FUEL bar 14 px above the bottom, 72 % of the width (cyan, orange under 40 %, blinking red under 20 %; seconds left in
 * flight, "Full" in orbit); a catch's gold ring round the planet and CATCH (as round 2's scene); SLINGSHOT and PERFECT
 * pops; grace's BACK IN countdown (the 2D renderer's own); and the in-world finishes, the gallery's own drawing
 * (orbitBrushes.renderer.js: the sun slingshot and CORONA for a win, the dry tumble and OUT OF FUEL for a loss), then
 * RUN BANKED, while the stage holds the submit (ORBIT_FINISH_HOLD_MS).
 */
import { reducedMotion } from "./art.renderer";
import { drawGraceHold, ORBIT_CHASE_HOLD_MS } from "./orbit.renderer";
import { orbitBrushes } from "./orbitBrushes.renderer.js";
import { FP, ORBIT_TOTAL } from "./orbit";
import { isRaceState } from "./orbitRace";
import { orbitStdScore, orbitTankOf, orbitXpCounts, ORBIT_XP_MOONS, type OrbitRev3State } from "./orbitRev3";
import { stdTotal } from "./arcadeStandard";
import { revealStdParts } from "./revealStdParts";
import { drawRunBankedCard, runBankedSpan } from "./runBankedCard.renderer";

type Ctx = CanvasRenderingContext2D;
type At = (x: number, y: number, h?: number) => { x: number; y: number; scale: number };

/* The gallery kit's tokens (tokens.css, dark): 3D game art. */
const BG = "4,6,12"; // design-lint-ignore: 3D game art
const TEXT = "#EEF2FF"; // design-lint-ignore: 3D game art
const TEXT3 = "#8F9BBF"; // design-lint-ignore: 3D game art
const SURFACE2 = "#1C2A52"; // design-lint-ignore: 3D game art
const CYAN = "#22E4FF"; // design-lint-ignore: 3D game art
const ORANGE = "#FF9A3D"; // design-lint-ignore: 3D game art
const RED = "#FF3B5C"; // design-lint-ignore: 3D game art
const GOLD = "#F6D77E"; // design-lint-ignore: 3D game art

/** The finish's moment (the gallery's 4.4 s compressed as the other Action games: age ÷ 450) then RUN BANKED. */
export const ORBIT_FINISH_HOLD_MS = ORBIT_CHASE_HOLD_MS;
// The gallery's 4.4 s moment plays in 1.32 s (300 ms a gallery second); the dim and RUN BANKED start at 1.3 s, so the
// card has counted up before the arena loop parks at 2 s (runBankedSpan) and holds, finished, until the reveal.
const FINISH_DIM_MS = 1300;
const MOMENT_MS_PER_S = 300;

function pill(ctx: Ctx, x: number, y: number, label: string, value: string): number {
  ctx.save();
  ctx.font = "700 13px Archivo, system-ui, sans-serif";
  const spaced = label.toUpperCase().split("").join(String.fromCharCode(8202));
  const lw = ctx.measureText(spaced).width;
  ctx.font = "800 17px Archivo, system-ui, sans-serif";
  const vw = ctx.measureText(value).width;
  const w = 12 + lw + 6 + vw + 12;
  const h = 30;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 15);
  ctx.fillStyle = `rgba(${BG},0.74)`;
  ctx.fill();
  ctx.strokeStyle = "rgba(238,242,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "700 13px Archivo, system-ui, sans-serif";
  ctx.fillStyle = TEXT3;
  ctx.fillText(spaced, x + 12, y + h / 2 + 0.5);
  ctx.font = "800 17px Archivo, system-ui, sans-serif";
  ctx.fillStyle = TEXT;
  ctx.fillText(value, x + 12 + lw + 6, y + h / 2 + 0.5);
  ctx.restore();
  return w;
}

/** The pill row: PLANETS, SLING, DUST, left to right from (10, 10), wrapping 6 px under when the next won't fit. */
export function drawOrbit3dPills(ctx: Ctx, state: OrbitRev3State, W: number): void {
  const c = orbitXpCounts(state);
  const race = isRaceState(state);
  const items: [string, string][] = [
    ["Planets", `${Math.min(state.best, ORBIT_TOTAL)}/${ORBIT_TOTAL}`],
    // orbitRev 20 (the race to the sun): the checkpoint a slip goes back to; its features score nothing.
    ...(race ? (state.checkpoint > 0 && !state.race.paced ? [["CP", `${state.checkpoint}`] as [string, string]] : []) : ([
    ["Sling", `${c.slings}/${c.slingsTotal || ORBIT_XP_MOONS}`],
    ["Dust", `${c.dust}/${c.dustTotal}`],
    ] as [string, string][])),
  ];
  let x = 10, y = 10;
  for (const [label, value] of items) {
    ctx.save();
    ctx.globalAlpha = 0;
    const w = pill(ctx, 0, 0, label, value);
    ctx.restore();
    if (x > 10 && x + w > W - 10) {
      x = 10;
      y += 36;
    }
    pill(ctx, x, y, label, value);
    x += w + 6;
  }
}

/** The FUEL bar: 72 % wide, 36 tall, 14 px above the bottom. */
export function orbit3dFuelBox(W: number, H: number): { x: number; y: number; w: number; h: number } {
  const w = Math.round(W * 0.72);
  return { x: Math.round((W - w) / 2), y: H - 14 - 36, w, h: 36 };
}

export function drawOrbit3dFuel(ctx: Ctx, state: OrbitRev3State, W: number, H: number): void {
  const tank = orbitTankOf(state);
  const fuel = Math.max(0, Math.min(tank, state.fuel ?? tank));
  const f = tank > 0 ? fuel / tank : 1;
  const b = orbit3dFuelBox(W, H);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = `rgba(${BG},0.78)`;
  ctx.fill();
  ctx.strokeStyle = "rgba(238,242,255,0.12)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = "700 13px Archivo, system-ui, sans-serif";
  ctx.fillStyle = TEXT3;
  ctx.fillText("FUEL".split("").join(String.fromCharCode(8202)), b.x + 12, b.y + b.h / 2 + 0.5);
  const barX = b.x + 12 + 38 + 8, barW = b.w - 12 - 38 - 8 - 8 - 50 - 12, barY = b.y + b.h / 2 - 5;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 10, 5);
  ctx.fillStyle = SURFACE2;
  ctx.fill();
  const col = f < 0.2 ? RED : f < 0.4 ? ORANGE : CYAN;
  ctx.save();
  if (f < 0.2 && !reducedMotion()) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin((state.tick / 60) * 9));
  ctx.beginPath();
  ctx.roundRect(barX, barY, Math.max(0, barW * f), 10, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = `rgba(${BG},0.55)`;
  for (let k = 1; k <= 7; k++) ctx.fillRect(Math.round(barX + (barW * k) / 8) - 1, barY, 2, 10);
  ctx.textAlign = "right";
  ctx.font = "800 16px Archivo, system-ui, sans-serif";
  ctx.fillStyle = f < 0.4 ? col : TEXT;
  ctx.fillText(state.flying > 0 ? `${(fuel / 60).toFixed(1)} s` : "Full", b.x + b.w - 12, b.y + b.h / 2 + 0.5);
  ctx.restore();
}

interface Memory {
  captured: number;
  catchTick: number;
  slung: number;
  slingTick: number;
  perfect: number;
  perfectTick: number;
  endKey: string;
  endAt: number;
}
const memory = new WeakMap<Ctx, Memory>();

/** Whether the overlay is playing a finish for this state (the run is over). */
export function orbit3dFinishing(state: Pick<OrbitRev3State, "ended">): boolean {
  return state.ended !== 0;
}

export function drawOrbit3dOverlay(ctx: Ctx, state: OrbitRev3State, size: { width: number; height: number }, at: At): void {
  const W = size.width, H = size.height;
  const c = orbitXpCounts(state);
  let m = memory.get(ctx);
  if (!m || state.tick < m.catchTick) {
    m = { captured: state.captured, catchTick: -1000, slung: c.slings, slingTick: -1000, perfect: c.perfect, perfectTick: -1000, endKey: "", endAt: 0 };
    memory.set(ctx, m);
  }
  if (state.captured > m.captured) m.catchTick = state.tick;
  if (c.slings > m.slung) m.slingTick = state.tick;
  if (c.perfect > m.perfect) m.perfectTick = state.tick;
  m.captured = state.captured;
  m.slung = c.slings;
  m.perfect = c.perfect;

  if (state.ended !== 0) {
    drawOrbit3dFinish(ctx, state, W, H, m);
    return;
  }
  // A catch: a gold ring round the held planet growing out and fading over half a second, and CATCH.
  const since = (state.tick - m.catchTick) / 60;
  if (since >= 0 && since < 0.9 && state.flying === 0) {
    const p = state.planets[state.cur]!;
    const px = p.x / FP, py = p.y / FP;
    const ring = Math.max(p.r / FP + 8, 30);
    if (since < 0.5) {
      ctx.save();
      ctx.globalAlpha = 1 - since / 0.5;
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const q = at(px + Math.cos(a) * ring * (1 + since * 0.4), py + Math.sin(a) * ring * (1 + since * 0.4));
        if (k === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      }
      ctx.stroke();
      ctx.restore();
    }
    const q = at(px, py);
    orbitBrushes.pop(ctx, "CATCH", Math.min(W - 50, q.x + 60), q.y - 30, since / 0.9, { size: 14 });
  }
  const sl = (state.tick - m.slingTick) / 60;
  if (sl >= 0 && sl < 1.4) orbitBrushes.pop(ctx, "SLINGSHOT", W / 2, H * 0.3, sl / 1.4, { size: 15 });
  const pf = (state.tick - m.perfectTick) / 60;
  if (pf >= 0 && pf < 1.2) orbitBrushes.pop(ctx, "PERFECT ORBIT", W / 2, H * 0.36, pf / 1.2, { size: 14 });
  drawOrbit3dPills(ctx, state, W);
  if (!isRaceState(state)) drawOrbit3dFuel(ctx, state, W, H);
  if ((state.hold ?? 0) > 0) drawGraceHold(ctx, state, W, H);
}

/** The finish: the gallery's moment (age ÷ 450 s of its 4.4 s), then the scene dims and RUN BANKED comes up. */
function drawOrbit3dFinish(ctx: Ctx, state: OrbitRev3State, W: number, H: number, m: Memory): void {
  const key = `${state.endedTick}:${state.finished}`;
  const now = typeof performance !== "undefined" ? performance.now() : 0;
  if (m.endKey !== key) {
    m.endKey = key;
    m.endAt = now;
  }
  const age = reducedMotion() ? ORBIT_FINISH_HOLD_MS : now - m.endAt;
  const win = state.finished === 1;
  ctx.save();
  orbitBrushes.fin.orbit({ ctx, W, H }, Math.min(orbitBrushes.fin.MOMENT, age / MOMENT_MS_PER_S), win);
  if (age >= FINISH_DIM_MS) {
    // The gallery's dim (rgba(7,7,10) to 0.62 over 0.4 s, here over 180 ms) under the RUN BANKED card.
    ctx.fillStyle = `rgba(7,7,10,${(0.62 * Math.min(1, (age - FINISH_DIM_MS) / 180)).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    const parts = revealStdParts("orbit", state) ?? [];
    const out = state.fuel !== undefined && state.fuel <= 0;
    drawRunBankedCard(
      ctx,
      { look: "action", line: `Orbit · ${win ? "sun reached" : out ? "out of fuel" : "time up"}`, parts, score: stdTotal(orbitStdScore(state), Boolean(state.acted)), loss: !win },
      W,
      H,
      1,
      age - FINISH_DIM_MS,
      runBankedSpan(ORBIT_FINISH_HOLD_MS, FINISH_DIM_MS),
    );
  }
  ctx.restore();
}
