/** The page of scripts/live-rally-play.ts: Rally live's phone code on a plain canvas. Not app code, and not its look. */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { RALLY_LIVE_BALL_R, RALLY_LIVE_FACES, RALLY_LIVE_H, RALLY_LIVE_W, RALLY_LIVE_WALL, rallyLiveWith } from "../src/lib/live/games/rally/game";
import type { RallyLiveTuning } from "../src/lib/live/games/rally/tuning";
import { RallyLiveCamera } from "../src/lib/live/games/rally/view";
import { connectFieldPlay, fieldPlayData } from "./live-play-client";

const tuning = fieldPlayData<RallyLiveTuning>();
const { phone, now } = connectFieldPlay(rallyLiveWith(tuning));
const camera = new RallyLiveCamera(phone, tuning);

const canvas = document.querySelector("canvas")!;
const g = canvas.getContext("2d")!;
let scale = 1;
function fit(): void {
  scale = Math.min(innerWidth / RALLY_LIVE_W, innerHeight / RALLY_LIVE_H);
  const ratio = Math.min(3, devicePixelRatio);
  canvas.width = RALLY_LIVE_W * scale * ratio;
  canvas.height = RALLY_LIVE_H * scale * ratio;
  canvas.style.width = `${RALLY_LIVE_W * scale}px`;
  g.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
}
addEventListener("resize", fit);
fit();
const move = (e: PointerEvent): void => {
  if (phone.phase === "done") return e.type === "pointerdown" ? location.reload() : undefined;
  const x = Math.round((e.clientX - canvas.getBoundingClientRect().left) / scale);
  phone.input(ARCADE_INPUT_DRAG, [phone.seat === 1 ? RALLY_LIVE_W - x : x], now());
};
addEventListener("pointerdown", move);
addEventListener("pointermove", move);

const text = (line: string, y: number, size: number, alpha = 1): void => {
  g.globalAlpha = alpha;
  g.font = `700 ${size}px system-ui`;
  g.fillText(line, RALLY_LIVE_W / 2, y);
  g.globalAlpha = 1;
};
function draw(): void {
  requestAnimationFrame(draw);
  const v = camera.view(now());
  g.fillStyle = "#171c36";
  g.fillRect(0, 0, RALLY_LIVE_W, RALLY_LIVE_H);
  g.fillStyle = "#39406b";
  g.fillRect(0, 0, RALLY_LIVE_WALL, RALLY_LIVE_H);
  g.fillRect(RALLY_LIVE_W - RALLY_LIVE_WALL, 0, RALLY_LIVE_WALL, RALLY_LIVE_H);
  g.fillRect(0, RALLY_LIVE_H / 2 - 1, RALLY_LIVE_W, 2);
  g.textAlign = "center";
  g.fillStyle = "#fff";
  if (!v || phone.phase === "waiting" || phone.phase === "joining") return text(phone.phase === "waiting" ? "Waiting for the other player" : "Connecting", 380, 22);
  const [mine, theirs] = v.points;
  text(String(theirs), 330, 72, 0.25);
  text(String(mine), 510, 72, 0.25);
  text(v.seconds || phone.phase === "done" ? `${v.seconds}` : "Next point wins", 402, 28, 0.6);
  const w = tuning.paddleW;
  g.fillStyle = "#5ee0a0";
  g.fillRect(v.mine - w / 2, RALLY_LIVE_FACES[0], w, 12);
  g.fillStyle = v.away ? "#555b7d" : "#ff7d6b";
  g.fillRect(v.theirs - w / 2, RALLY_LIVE_FACES[1] - 12, w, 12);
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(v.x, v.y, RALLY_LIVE_BALL_R, 0, 7);
  g.fill();
  const result = phone.done?.result;
  if (phone.phase === "done") {
    text(!result ? "The other player never came" : result.winner === null ? "Draw" : result.winner === phone.seat ? "You win" : "You lose", 440, 30);
    text(result?.left.length ? "A player left" : "", 402, 18, 0.7);
    text("Tap to play again", 475, 18, 0.7);
  } else if (v.count) text(String(v.count), 460, 44);
  text(`${Math.round(phone.rtt)} ms${v.away ? ", the other player is away" : ""}`, 22, 13, 0.6);
}
draw();
