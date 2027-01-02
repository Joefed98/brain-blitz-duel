/** The page of scripts/live-puck-rush-play.ts: the live game's phone code under Puck Rush's own table. Not app code. */
import { PuckRushAction } from "../src/lib/live/games/puckrush/action";
import { PUCK_RUSH_LIVE_INPUT, puckRushLiveWith } from "../src/lib/live/games/puckrush/game";
import { drawPuckHold, drawPuckRushLive, puckRushLiveTouch } from "../src/lib/live/games/puckrush/picture.renderer";
import type { PuckRushLiveTuning } from "../src/lib/live/games/puckrush/tuning";
import { PuckRushLiveCamera } from "../src/lib/live/games/puckrush/view";
import { connectFieldPlay, fieldPlayData } from "./live-play-client";

const tuning = fieldPlayData<PuckRushLiveTuning>();
const { phone, now } = connectFieldPlay(puckRushLiveWith(tuning));
const camera = new PuckRushLiveCamera(phone, tuning);
const action = new PuckRushAction(null);

const canvas = document.querySelector("canvas")!;
const g = canvas.getContext("2d")!;
const size = { width: 0, height: 0 };
function fit(): void {
  size.height = innerHeight;
  size.width = Math.min(innerWidth, Math.round(innerHeight * 0.62));
  const ratio = Math.min(2, devicePixelRatio);
  canvas.width = size.width * ratio;
  canvas.height = size.height * ratio;
  canvas.style.width = `${size.width}px`;
  canvas.style.height = `${size.height}px`;
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
}
addEventListener("resize", fit);
fit();

/** The finger that holds the stick, and where it last asked for it. */
let finger: number | null = null;
let held: { a: number; b: number } | null = null;
let doneAt = 0;
const ask = (c: 0 | 1): void => void (held && phone.input(PUCK_RUSH_LIVE_INPUT, [held.a, held.b, c], now()));
function move(e: PointerEvent): void {
  if (e.type === "pointerdown") {
    if (phone.phase === "done" && now() - doneAt > 800) return location.reload();
    finger = e.pointerId;
  }
  const mouse = e.pointerType === "mouse";
  if (e.pointerId !== finger && !(mouse && finger === null)) return;
  const box = canvas.getBoundingClientRect();
  held = puckRushLiveTouch(size, e.clientX - box.left, e.clientY - box.top, mouse, tuning) ?? held;
  ask(1);
}
function lift(e: PointerEvent): void {
  if (e.pointerId !== finger) return;
  finger = null;
  if (e.pointerType !== "mouse") ask(0);
}
addEventListener("pointerdown", move);
addEventListener("pointermove", move);
addEventListener("pointerup", lift);
addEventListener("pointercancel", lift);
// A match sent again starts without the inputs still on their way, so a finger that is down says so again now and then.
setInterval(() => finger !== null && ask(1), 250);

function text(line: string, y: number, px: number, colour = "#fff"): void {
  g.font = `800 ${px}px system-ui`;
  g.textAlign = "center";
  g.lineWidth = 4;
  g.strokeStyle = "rgba(0,0,0,0.7)";
  g.strokeText(line, size.width / 2, y);
  g.fillStyle = colour;
  g.fillText(line, size.width / 2, y);
}
function draw(): void {
  requestAnimationFrame(draw);
  const { width: W, height: H } = size;
  const v = camera.view(now());
  if (!v || phone.phase === "waiting" || phone.phase === "joining" || phone.phase === "refused") {
    g.fillStyle = "#0d1020";
    g.fillRect(0, 0, W, H);
    const line = { waiting: "Waiting for the other player", refused: phone.refusal, done: "The other player never came" }[phone.phase as string] ?? "Connecting";
    return text(line, H / 2, 20);
  }
  drawPuckRushLive(g, action.frame(v, now()), size, action);
  if (v.hold !== null && v.holding) drawPuckHold(g, v.puck, v.hold, size, tuning);
  text(`${v.points[0]} – ${v.points[1]}   ${v.seconds}`, 30, 24);
  const result = phone.done?.result;
  if (phone.phase === "done") {
    doneAt ||= now();
    text(!result ? "The other player never came" : result.winner === null ? "Draw" : result.winner === phone.seat ? "You win" : "You lose", H * 0.56, 34);
    if (result?.left.length) text("A player left", H * 0.56 + 28, 17);
    text("Tap to play again", H * 0.56 + 54, 17);
  } else if (v.count) text(String(v.count), H * 0.56, 48);
  else if (!v.seconds) text("Next goal wins", H * 0.56, 24);
  g.globalAlpha = 0.7;
  text(`${Math.round(phone.rtt)} ms${v.away ? ", the other player is away" : ""}`, H - 12, 12);
  g.globalAlpha = 1;
}
draw();
