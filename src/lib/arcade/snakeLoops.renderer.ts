/**
 * Meteor's plain art for snakeRev 18 (docs/arcade-standard/snake.md "snakeRev 18"): what the loop rules add to the board
 * snake.renderer.ts draws. The bright section is a glowing ribbon with round beads; the dangerous tail is flat dark blocks
 * with a red edge that fill their squares; a white bar marks where one ends and the other begins. The two differ in shape
 * as well as colour. Wormhole mouths carry their pair's colour and number. Display only: it reads the state, ages
 * everything by the sim tick and never writes to it.
 */
import { light, unlight } from "./gallery.renderer";
import { addPop } from "./polishA1.renderer";
import { retroFx, fxRing, retroPayoffBanner } from "./retroFx.renderer";
import { bank, chips } from "./retroRound.renderer";
import { retroText, RETRO_RED, RETRO_WHITE } from "./retro.renderer";
import { snakeStunned, SNAKE_RUN_TICKS } from "./snake";
import { snakeLoopBright, snakeLoopFalling, snakeLoopInside, snakeLoopLv, type SnakeLoopMark, type SnakeLoopsState } from "./snakeLoops";
import { LOOP_ENCLOSE_POINTS, LOOP_GOLD_POINTS, LOOP_GOLDS_FULL, LOOP_STARS_FULL, LOOP_STAR_POINTS } from "./snakeLoopsTuning";

const COLS = 19;
const BRIGHT = "#7CF9FF";
const OLD_FACE = "#4A1420";
const OLD_EDGE = "#FF5A4A";
const GOLD = "#FFD84A";
/** A pair's colour; its number says the same without it. */
const PAIR = ["#4BFF7A", "#FF6BE0", "#FFB43A"] as const;
/** How long a capture, an empty crossing and a jump stay marked, in ticks. */
const FLASH_TICKS = 30;

export interface LoopView {
  point: (cell: number) => { x: number; y: number };
  /** A row's height, a round piece's radius, and CSS pixels a world pixel. */
  dy: number;
  r: number;
  scale: number;
}

/** A cell's own rectangle, 1 px inside it all round. */
function block(ctx: CanvasRenderingContext2D, view: LoopView, cell: number, inset = 1): void {
  const { x, y } = view.point(cell);
  ctx.fillRect(x - 12 + inset, y - view.dy / 2 + inset, 24 - 2 * inset, view.dy - 2 * inset);
}

const insides = new WeakMap<SnakeLoopMark, number[]>();
function insideOf(mark: SnakeLoopMark): number[] {
  let list = insides.get(mark);
  if (!list) insides.set(mark, (list = [...snakeLoopInside(mark.cells)].flatMap((v, cell) => (v ? [cell] : []))));
  return list;
}

/** Under the stars: the squares a loop just took, the wormhole mouths and the falling rocks' shadows. */
export function drawLoopBoard(ctx: CanvasRenderingContext2D, state: SnakeLoopsState, view: LoopView): void {
  const mark = state.lp.mark;
  const age = mark ? state.tick - mark.tick : FLASH_TICKS;
  ctx.save();
  if (mark && age < FLASH_TICKS && (mark.kind === "capture" || mark.kind === "empty")) {
    const took = mark.kind === "capture";
    ctx.globalAlpha = 1 - age / FLASH_TICKS;
    ctx.fillStyle = took ? "rgba(255,216,74,0.55)" : "rgba(200,205,225,0.22)";
    for (const cell of insideOf(mark)) block(ctx, view, cell, 0);
    if (took) {
      ctx.fillStyle = "rgba(255,250,225,0.8)";
      for (const cell of mark.cells) block(ctx, view, cell, 3);
    }
    ctx.globalAlpha = 1;
  }

  const mouths = state.warps ?? [];
  mouths.forEach((cell, i) => {
    const pair = Math.trunc(i / 2);
    const colour = PAIR[pair % PAIR.length]!;
    const { x, y } = view.point(cell);
    const ry = Math.min(12, view.dy / 2);
    ctx.fillStyle = "#05030F";
    ctx.strokeStyle = colour;
    ctx.lineWidth = 3;
    light(ctx, colour, 8);
    ctx.beginPath();
    ctx.ellipse(x, y, 10.5, ry - 1.5, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    unlight(ctx);
    retroText(ctx, String(pair + 1), x, y - 5, 11, colour, "center");
  });

  const warn = snakeLoopLv(state).warn;
  for (const slot of snakeLoopFalling(state)) {
    const k = 1 - Math.max(0, slot.tick - state.tick) / warn;
    ctx.fillStyle = `rgba(255,59,92,${0.18 + 0.4 * k})`;
    block(ctx, view, slot.cell);
    ctx.strokeStyle = RETRO_RED;
    ctx.lineWidth = 2;
    const { x, y } = view.point(slot.cell);
    // The ring closes on the square as the rock comes down.
    const s = 1 - 0.55 * k;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x - 11, y - view.dy / 2 + 1, 22, view.dy - 2);
    ctx.setLineDash([]);
    ctx.strokeRect(x - 11 * s, y - (view.dy / 2 - 1) * s, 22 * s, (view.dy - 2) * s);
  }
  ctx.restore();
}

const touching = (a: number, b: number) =>
  Math.abs(Math.trunc(a / COLS) - Math.trunc(b / COLS)) + Math.abs((a % COLS) - (b % COLS)) === 1;

/** The tail behind the head. The dangerous part is drawn last, so where the two share a square the danger shows. */
export function drawLoopTail(ctx: CanvasRenderingContext2D, state: SnakeLoopsState, view: LoopView, alpha: number): void {
  const { body } = state;
  const bright = snakeLoopBright(state);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (bright > 0) {
    ctx.strokeStyle = BRIGHT;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    light(ctx, BRIGHT, 8);
    ctx.beginPath();
    for (let i = 0; i <= bright; i++) {
      const p = view.point(body[i]!);
      if (i === 0 || !touching(body[i - 1]!, body[i]!)) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    unlight(ctx);
    for (let i = bright; i >= 1; i--) {
      const { x, y } = view.point(body[i]!);
      ctx.fillStyle = BRIGHT;
      ctx.beginPath();
      ctx.arc(x, y, view.r - 2.2, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(x, y, view.r - 6.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  // Protected (after an empty crossing or a recovery): the dangerous tail goes faint until it can hurt again.
  if (state.lp.safe > 0 || snakeStunned(state)) ctx.globalAlpha = alpha * 0.45;
  for (let i = body.length - 1; i > bright; i--) {
    const { x, y } = view.point(body[i]!);
    ctx.fillStyle = OLD_EDGE;
    block(ctx, view, body[i]!, 1);
    ctx.fillStyle = OLD_FACE;
    ctx.fillRect(x - 9, y - view.dy / 2 + 3, 18, view.dy - 6);
    ctx.fillStyle = OLD_EDGE;
    ctx.fillRect(x - 3, y - 3, 6, 6);
  }
  ctx.globalAlpha = alpha;
  // The line between them.
  if (bright > 0 && bright < body.length - 1 && touching(body[bright]!, body[bright + 1]!)) {
    const a = view.point(body[bright]!);
    const b = view.point(body[bright + 1]!);
    ctx.fillStyle = "#FFFFFF";
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    if (a.y === b.y) ctx.fillRect(x - 2, y - view.dy / 2, 4, view.dy);
    else ctx.fillRect(x - 12, y - 2, 24, 4);
  }
  ctx.restore();
}

/** Over everything on the board: what a loop paid, and a ring where a jump left from and came in. */
export function drawLoopMoments(ctx: CanvasRenderingContext2D, state: SnakeLoopsState, view: LoopView): void {
  const fx = retroFx(ctx, "snake-loops", state.tick);
  const mark = state.lp.mark;
  const head = view.point(state.body[0]!);
  const points = (stars: number, golds: number) => Math.min(LOOP_STARS_FULL, stars) * (LOOP_STAR_POINTS / LOOP_STARS_FULL) + Math.min(LOOP_GOLDS_FULL, golds) * (LOOP_GOLD_POINTS / LOOP_GOLDS_FULL);
  const value = points(state.eaten, state.goldsEaten ?? 0) + Math.min(LOOP_ENCLOSE_POINTS, state.lp.enclosed);
  const was = fx.get("value", value);
  fx.set("value", value);
  const fresh = mark && state.tick - mark.tick <= 1;
  if (value > was) {
    const loop = fresh && mark.kind === "capture";
    addPop(ctx, head.x, head.y - 10, `${loop ? "LOOP " : ""}+${value - was}`, loop ? GOLD : BRIGHT, loop ? 14 : 10, 3);
  }
  if (mark && fx.get("mark", -1) !== mark.tick) {
    fx.set("mark", mark.tick);
    if (fresh && mark.kind === "empty") addPop(ctx, head.x, head.y - 10, "EMPTY", "#D5D9EA", 10, 3);
    if (fresh && (mark.kind === "wrap" || mark.kind === "warp")) for (const cell of mark.cells) fx.log("jump", { ...view.point(cell), n: 0 });
  }
  fx.each("jump", 20, (e, age) => fxRing(fx, ctx, e.x, e.y, 6, 24, age, "#FFFFFF", 3));
  if (state.lp.safe > 0 && !state.dead) {
    ctx.save();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(head.x, head.y, 17, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}

export function loopHud(ctx: CanvasRenderingContext2D, state: SnakeLoopsState, W: number, H: number, end: boolean): void {
  if (snakeStunned(state)) {
    const left = Math.ceil(((state.stunTo ?? 0) - state.tick) / 30);
    retroPayoffBanner(ctx, W, H * 0.42, "SAVED!", `GO IN ${left}`, 1600, GOLD);
  }
  const golds = state.goldsEaten ?? 0;
  const falling = snakeLoopFalling(state).length;
  chips(
    ctx,
    W,
    [
      ["STARS", `${Math.min(LOOP_STARS_FULL, state.eaten)}/${LOOP_STARS_FULL}`, RETRO_WHITE],
      ["GOLD", `${Math.min(LOOP_GOLDS_FULL, golds)}/${LOOP_GOLDS_FULL}`, GOLD],
      ["LOOP", Math.min(LOOP_ENCLOSE_POINTS, state.lp.enclosed), BRIGHT],
    ],
    falling > 0 && !end ? [["", "ROCK!", RETRO_RED]] : [["SAVE", state.grace ?? 0, RETRO_WHITE]],
  );
  bank(ctx, ctx, "snake", state.tick, end, W, H, state.lp.done ? "ALL 200" : state.dead ? "" : state.tick >= SNAKE_RUN_TICKS ? "ORBIT COMPLETE" : "",
    [{ label: "STARS", value: state.eaten }, { label: "GOLD", value: golds }, { label: "LOOPED", value: state.lp.enclosed }], "#3DFFE0");
}
