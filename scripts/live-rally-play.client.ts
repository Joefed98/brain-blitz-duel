/** The page of scripts/live-rally-play.ts: the prototype's phone code on a plain canvas. Not app code, and not its look. */
import { ARCADE_INPUT_DRAG } from "../src/lib/arcade/engine";
import { FieldPhone } from "../src/lib/live/field/phone";
import { FIELD_SEND_MS, type FieldClientMessage } from "../src/lib/live/field/protocol";
import { RALLY_LIVE_BALL_R, RALLY_LIVE_FACES, RALLY_LIVE_H, RALLY_LIVE_W, RALLY_LIVE_WALL, rallyLiveGame } from "../src/lib/live/field/rallyLive";
import { RALLY_LIVE_TUNING } from "../src/lib/live/field/rallyLiveTuning";
import { RallyLiveCamera } from "../src/lib/live/field/rallyLiveView";

const query = new URLSearchParams(location.search);
const lag = Math.min(1000, Math.max(0, Number(query.get("lag")) || 0));
const id = crypto.getRandomValues(new Uint32Array(2)).join("-");
const phone = new FieldPhone(rallyLiveGame);
const camera = new RallyLiveCamera(phone);
const now = (): number => performance.timeOrigin + performance.now();
/** Half the asked round trip on each way. */
const later = (work: () => void): void => void (lag ? setTimeout(work, lag / 2) : work());

let ws: WebSocket;
function connect(): void {
  const line = (ws = new WebSocket(`${location.origin.replace("http", "ws")}/ws?id=${id}${query.has("bot") ? "&bot=1" : ""}`));
  line.onmessage = (e) => later(() => line === ws && send(phone.receive(e.data, now())));
  line.onclose = () => phone.phase !== "done" && setTimeout(connect, 500);
}
function send(msg: FieldClientMessage | null): void {
  const line = ws;
  if (msg) later(() => line.readyState === WebSocket.OPEN && line.send(JSON.stringify(msg)));
}
connect();
setInterval(() => send(phone.outgoing(now())), FIELD_SEND_MS);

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
  phone.input(ARCADE_INPUT_DRAG, phone.seat === 1 ? RALLY_LIVE_W - x : x, now());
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
  text(`${v.seconds}`, 402, 28, 0.6);
  const w = RALLY_LIVE_TUNING.paddleW;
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
    text("Tap to play again", 475, 18, 0.7);
  } else if (v.count) text(String(v.count), 460, 44);
  text(`${Math.round(phone.rtt)} ms${v.away ? ", the other player is away" : ""}`, 22, 13, 0.6);
}
draw();
