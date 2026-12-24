/**
 * The page of scripts/live-cueball-play.ts: Cue Ball live's phone code with solo Cue Ball's own table, balls, cue, trays
 * and gauge on a plain page. Not app code; what stands round the table is only for trying the game and is not its look.
 */
import { drawPool, drawPoolBallShadowed, drawPoolCueStick, POOL_BALL_DRAW_R } from "../src/lib/arcade/pool.renderer";
import { POOL_BAULK_Y, POOL_BLACK, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_SPIN_SAFE, POOL_W, poolSpinClamp } from "../src/lib/arcade/pool";
import { drawPoolGauge, drawPoolTray } from "../src/lib/arcade/poolV9.renderer";
import { CueBallControl, lagOpen, type CuePress } from "../src/lib/live/games/cueball/control";
import { cueBallBlackOpen, cueBallLiveWith, cueBallOwns, HAND_BAULK, HAND_NONE, type CueBallLiveState } from "../src/lib/live/games/cueball/game";
import { LAG_X } from "../src/lib/live/games/cueball/lag";
import type { CueBallLiveTuning } from "../src/lib/live/games/cueball/tuning";
import { cueBallAim, cueBallCamera, cueBallPoolState, cueBallShow, cueBallShown, cueBallWords, type CueBallShown } from "../src/lib/live/games/cueball/view";
import { connectFieldPlay, fieldPlayData } from "./live-play-client";

const tuning = fieldPlayData<CueBallLiveTuning>();
const { phone, now, send } = connectFieldPlay(cueBallLiveWith(tuning));
const camera = cueBallCamera(phone, tuning);
const control = new CueBallControl();
type View = NonNullable<ReturnType<typeof camera.view>>;

const canvas = document.querySelector("canvas")!;
const g = canvas.getContext("2d")!;
/** The table's part of its world that is drawn, the bars above and below it, and where it lands on the page (CSS px). */
const [TOP, BOTTOM] = [12, 740];
const [HEAD, FOOT] = [74, 64];
const TIP = 24;
let k = 1;
let left = 0;
let W = 0;
let H = 0;
let ratio = 1;
function fit(): void {
  W = Math.min(innerWidth, 520);
  H = innerHeight;
  ratio = Math.min(3, devicePixelRatio);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  canvas.style.width = `${W}px`;
  k = Math.min(W / POOL_W, (H - HEAD - FOOT) / (BOTTOM - TOP));
  left = (W - POOL_W * k) / 2;
  control.scale = k;
}
addEventListener("resize", fit);
fit();

const act = (press: CuePress | null): void => {
  if (press) phone.input(press.k, press.payload, now());
};
let view: View | null = null;
let held: { id: number; tip: { x: number; y: number; from: { x: number; y: number } } | null } | null = null;
const lagging = (v: View): boolean => v.opening && phone.phase === "playing" && lagOpen(v.state.opener, phone.seat);

function pointer(e: PointerEvent): void {
  const box = canvas.getBoundingClientRect();
  const px = e.clientX - box.left;
  const py = e.clientY - box.top;
  const x = (px - left) / k;
  const y = (py - HEAD) / k + TOP;
  if (e.type === "pointerdown") {
    if (phone.phase === "done") return location.reload();
    if (held) return control.drop();
    const onTip = py > H - FOOT && px > W - 72;
    held = { id: e.pointerId, tip: onTip ? { x: px, y: py, from: control.tip } : null };
    canvas.setPointerCapture(e.pointerId);
  }
  if (held?.id !== e.pointerId || !view) return;
  if (held.tip) {
    const { from } = held.tip;
    const to = (v: number): number => Math.round((v / 35) * POOL_SPIN_SAFE);
    control.tip = poolSpinClamp(from.x + to(px - held.tip.x), from.y - to(py - held.tip.y));
  } else if (lagging(view)) act(e.type === "pointerdown" ? (control.lagDown(y, e.timeStamp), null) : e.type === "pointermove" ? control.lagMove(y, e.timeStamp) : control.lagUp(y, e.timeStamp));
  else if (view.mine) {
    const { table } = view.state.play;
    if (e.type === "pointerdown") control.down(x, y, e.timeStamp, table);
    else act(e.type === "pointermove" ? control.move(x, y, e.timeStamp, table) : control.up(x, y, e.timeStamp, table));
  }
  if (e.type === "pointerup" || e.type === "pointercancel") held = null;
}
for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const) addEventListener(type, pointer);

const GOLD = "#F2C75C";
const text = (line: string, x: number, y: number, size: number, colour = "#fff", align: CanvasTextAlign = "center"): void => {
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.font = `700 ${size}px system-ui`;
  g.fillText(line, x, y);
};
/** Solo's tray and gauge each clear a canvas of their own: they are painted on one here and copied over. */
const pieces = new Map<string, HTMLCanvasElement>();
const piece = (name: string, x: number, y: number, w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): void => {
  let own = pieces.get(name);
  if (!own) pieces.set(name, (own = document.createElement("canvas")));
  own.width = w * ratio;
  own.height = h * ratio;
  const ctx = own.getContext("2d")!;
  ctx.scale(ratio, ratio);
  paint(ctx);
  g.drawImage(own, x, y, w, h);
};
const banner = (line: string, under = ""): void => {
  const mid = HEAD + (H - HEAD - FOOT) * 0.42;
  g.fillStyle = "rgba(10,8,8,0.86)";
  g.beginPath();
  g.roundRect(W / 2 - 140, mid - 36, 280, under ? 78 : 60, 16);
  g.fill();
  text(line, W / 2, mid - (under ? 10 : 6), 22);
  if (under) text(under, W / 2, mid + 20, 14, GOLD);
};
const seat = (): number => Math.max(0, phone.seat);

function drawLag(s: CueBallLiveState): void {
  const o = s.opener;
  const bare = { ...s.play.table, balls: s.play.table.balls.map((b) => ({ ...b, down: 1, downAt: -10_000 })) };
  drawPool(g, cueBallPoolState(bare, seat(), 0), null);
  const line = o.line / 256;
  g.strokeStyle = "rgba(255,255,255,0.5)";
  g.lineWidth = 1.5;
  g.setLineDash([6, 6]);
  g.beginPath();
  g.moveTo(POOL_CL, line);
  g.lineTo(POOL_CR, line);
  g.moveTo((POOL_CL + POOL_CR) / 2, POOL_CT);
  g.lineTo((POOL_CL + POOL_CR) / 2, POOL_CB);
  g.stroke();
  g.setLineDash([]);
  o.whites.forEach((b, i) => {
    const [x, y] = [b.x / 256, b.y / 256];
    drawPoolBallShadowed(g, POOL_CUE, x, y, POOL_BALL_DRAW_R);
    text(i === seat() ? "You" : "Them", LAG_X[i]!, POOL_CT + 40, 18, i === seat() ? GOLD : "#fff");
    if (i === seat() && !o.struck[i] && phone.seat >= 0) drawPoolCueStick(g, x, y, 0, -1, control.pull.back);
    if (o.first !== null && o.last) text(o.last[i]! < 0 ? "Short" : `${Math.round(o.last[i]! / 256)}`, LAG_X[i]!, POOL_CT + 70, 22, o.first === i ? GOLD : "#fff");
  });
}

function drawTable(v: View): void {
  const { play } = v.state;
  const { table } = play;
  let shown: CueBallShown | null = null;
  const still = !play.moving && !table.shot && phone.phase === "playing";
  if (still && v.mine) shown = control.shown(play.turns);
  else if (still && v.turn !== phone.seat) shown = cueBallShown(phone.shown[v.turn], play.turns);
  const s = cueBallPoolState(table, v.turn, play.turns);
  if (shown?.white) s.balls = s.balls.map((b) => (b.id === POOL_CUE ? { ...b, x: shown!.white!.x, y: shown!.white!.y } : b));
  drawPool(g, s, shown && !shown.white ? cueBallAim(shown, table.level) : null);
  const white = s.balls.find((b) => b.id === POOL_CUE)!;
  if (!still || !v.mine || table.hand === HAND_NONE) return;
  // The white may be moved: a ring to pick it up by, red where it can't go down.
  g.strokeStyle = control.carried && !control.carried.free ? "#FF6B5B" : "rgba(255,255,255,0.85)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(white.x / 256, white.y / 256, 19, 0, 7);
  g.stroke();
  if (table.hand === HAND_BAULK) text("Break from behind the line", POOL_W / 2, POOL_BAULK_Y + 70, 15, "rgba(255,255,255,0.8)");
}

let told = 0;
function draw(): void {
  requestAnimationFrame(draw);
  const at = performance.now();
  const v = (view = camera.view(now()));
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.fillStyle = "#35201A";
  g.fillRect(0, 0, W, H);
  if (!v || phone.phase === "waiting" || phone.phase === "joining") return text(phone.phase === "waiting" ? "Waiting for the other player" : "Connecting", W / 2, H / 2, 20);
  const { play } = v.state;
  const { table } = play;
  if (v.mine) {
    control.begin(play.turns, table, (id) => cueBallOwns(seat(), id) || (id === POOL_BLACK && cueBallBlackOpen(table, seat())));
    act(control.tick(at));
    if (at - told > 100) {
      told = at;
      send(phone.show(cueBallShow(control.shown(play.turns)), now()));
    }
  } else if (lagging(v)) act(control.lagTick(at));
  else control.drop();

  g.save();
  g.beginPath();
  g.rect(0, HEAD, W, H - HEAD - FOOT);
  g.clip();
  g.translate(left, HEAD - TOP * k);
  g.scale(k, k);
  if (v.opening) drawLag(v.state);
  else drawTable(v);
  g.restore();

  const [me, them] = [seat(), 1 - seat()];
  const { points } = phone.game.standing(v.state);
  const over = Math.max(0, tuning.seconds - Math.floor(table.tick / 60));
  text(`${points[me]}`, 34, 22, 26, GOLD);
  text("You", 34, 44, 12);
  text(`${points[them]}`, W - 34, 22, 26);
  text(v.away ? "Away" : "Them", W - 34, 44, 12);
  text(over ? `${Math.floor(over / 60)}:${String(over % 60).padStart(2, "0")}` : table.decider ? "Next lead wins" : "Last shot", W / 2, 14, 13, "rgba(255,255,255,0.75)");
  const words = v.opening ? (v.state.opener.first === null ? "Nearest to your own cushion breaks" : v.state.opener.first === phone.seat ? "You break" : "They break") : cueBallWords(table, me, v.turn);
  text(words, W / 2, 33, words.length > 26 ? 12 : 15);
  // The shot clock, for whoever is at the table.
  if (v.clock !== null) {
    const mine = v.turn === phone.seat;
    g.fillStyle = "rgba(255,255,255,0.15)";
    g.fillRect(70, 52, W - 140, 5);
    const w = ((W - 140) * v.clock) / tuning.shotSeconds;
    g.fillStyle = v.clock <= 5 ? "#FF6B5B" : mine ? GOLD : "#fff";
    g.fillRect(mine ? 70 : W - 70 - w, 52, w, 5);
    text(`${v.clock}`, W / 2, 65, 12, v.clock <= 5 ? "#FF6B5B" : "#fff");
  }

  const wide = W - 166 - 72;
  piece("mine", 8, H - 60, 150, 27, (ctx) => drawPoolTray(ctx, 150, 27, cueBallPoolState(table, me, 0)));
  piece("theirs", 8, H - 31, 150, 27, (ctx) => drawPoolTray(ctx, 150, 27, cueBallPoolState(table, them, 0)));
  piece("gauge", 166, H - 49, wide, 34, (ctx) => drawPoolGauge(ctx, wide, 34, control.pull.power));
  const [tx, ty] = [W - 38, H - 32];
  g.fillStyle = "#F6EFDD";
  g.beginPath();
  g.arc(tx, ty, TIP, 0, 7);
  g.fill();
  g.fillStyle = "#D8262C";
  g.beginPath();
  g.arc(tx + (control.tip.x / POOL_SPIN_SAFE) * 17, ty - (control.tip.y / POOL_SPIN_SAFE) * 17, 4, 0, 7);
  g.fill();

  const result = phone.done?.result;
  if (phone.phase === "done") banner(!result ? "The other player never came" : result.winner === null ? "Draw" : result.winner === phone.seat ? "You win" : "You lose", result?.left.length ? "A player left. Tap to play again" : "Tap to play again");
  else if (v.count) banner(String(v.count));
}
draw();
