/** The page of scripts/live-blockzone-play.ts: Blockzone versus's phone code, picture and gestures on one canvas. Not app code. */
import { blockzoneLiveHeight, blockzoneLiveWith } from "../src/lib/live/games/blockzone/game";
import { BlockzoneHands } from "../src/lib/live/games/blockzone/hands";
import type { BlockzoneLiveTuning } from "../src/lib/live/games/blockzone/tuning";
import { BLOCKZONE_LIVE_VIEW as VIEW, BlockzoneLiveCamera, blockzoneLiveToWell, drawBlockzoneLive } from "../src/lib/live/games/blockzone/view.renderer";
import { connectFieldPlay, fieldPlayData } from "./live-play-client";

const tuning = fieldPlayData<BlockzoneLiveTuning>();
const { phone, now, send } = connectFieldPlay(blockzoneLiveWith(tuning));
const camera = new BlockzoneLiveCamera(phone, tuning);
// A press goes to the server as it is made.
const hands = new BlockzoneHands(({ k, a }) => {
  phone.input(k, [a], now());
  send(phone.outgoing(now()));
});

const canvas = document.querySelector("canvas")!;
const g = canvas.getContext("2d")!;
let scale = 1;
function fit(): void {
  scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  const ratio = Math.min(3, devicePixelRatio);
  canvas.width = VIEW.width * scale * ratio;
  canvas.height = VIEW.height * scale * ratio;
  canvas.style.width = `${VIEW.width * scale}px`;
  g.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
}
addEventListener("resize", fit);
fit();

const at = (e: PointerEvent): { x: number; y: number } => {
  const box = canvas.getBoundingClientRect();
  return blockzoneLiveToWell((e.clientX - box.left) / scale, (e.clientY - box.top) / scale);
};
/** When this page first drew the end: a finger still playing must not skip it. */
let over = 0;
addEventListener("pointerdown", (e) => {
  if (over) return e.timeStamp - over > 1200 ? location.reload() : undefined;
  const p = at(e);
  hands.down(p.x, p.y, e.timeStamp);
});
addEventListener("pointermove", (e) => {
  const p = at(e);
  hands.move(p.x, p.y, e.timeStamp);
});
addEventListener("pointerup", (e) => {
  const p = at(e);
  hands.up(p.x, p.y, e.timeStamp);
});
addEventListener("pointercancel", () => hands.cancel());
addEventListener("keydown", (e) => hands.key(e.key, true, e.repeat) && e.preventDefault());
addEventListener("keyup", (e) => void hands.key(e.key, false));

const text = (line: string, y: number, size: number): void => {
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = `700 ${size}px system-ui`;
  g.fillText(line, VIEW.width / 2, y);
};
const cover = (): void => {
  g.fillStyle = "rgba(5,11,22,0.82)";
  g.fillRect(0, 350, VIEW.width, 150);
};
function draw(): void {
  requestAnimationFrame(draw);
  if (!over && (phone.phase === "done" || phone.phase === "refused")) over = performance.now();
  const v = camera.view(now());
  if (!v || phone.phase === "waiting" || phone.phase === "joining" || phone.phase === "refused") {
    g.fillStyle = "#050B16";
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    return text(phone.phase === "waiting" ? "Waiting for the other player" : phone.phase === "refused" ? phone.refusal : "Connecting", 420, 22);
  }
  if (phone.phase === "playing") hands.tick(v.mine.well);
  drawBlockzoneLive(g, v, undefined, tuning);
  const count = Math.ceil(phone.startsIn(now()) / 1000);
  const result = phone.done?.result;
  if (phone.phase === "done") {
    cover();
    text(!result ? "The other player never came" : result.winner === null ? "Draw" : result.winner === phone.seat ? "You win" : "You lose", 395, 30);
    const why = !result ? "" : result.left.length ? "A player left" : v.mine.well.ended === 2 || v.theirs.well.ended === 2 ? "Topped out" : tuning.buzzer === "points" && v.points[0] !== v.points[1] ? `${v.points[0]} to ${v.points[1]} points` : `Stacks ${blockzoneLiveHeight(v.mine)} and ${blockzoneLiveHeight(v.theirs)} high`;
    text(why, 430, 16);
    text("Tap to play again", 465, 18);
  } else if (count) {
    cover();
    text(String(count), 425, 44);
  }
}
draw();
