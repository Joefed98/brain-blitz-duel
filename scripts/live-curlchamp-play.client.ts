/**
 * The page of scripts/live-curlchamp-play.ts: Curl Champ live's phone code with solo Curl Champ's own ice, stones, hero and
 * aim on a plain page. Not app code; what stands round the ice is only for trying the game and is not its look.
 */
import { CU, CURL_AIM, CURL_TRAVEL, CURLING_H_V5, CURLING_W, type CurlingState } from "../src/lib/arcade/curling";
import { CURL_VIEW_AIM, curlProject, curlStateView, drawCurling } from "../src/lib/arcade/curling.renderer";
import { CurlControl, type CurlPress } from "../src/lib/live/games/curlchamp/control";
import { curlChampLiveWith } from "../src/lib/live/games/curlchamp/game";
import { CURL_CHAMP_INPUT_ORDER } from "../src/lib/live/games/curlchamp/opener";
import { curlCount } from "../src/lib/live/games/curlchamp/sheet";
import type { CurlChampLiveTuning } from "../src/lib/live/games/curlchamp/tuning";
import { CurlAids, curlChampCamera, curlChampSheet, curlChampWords, curlCounting, curlOpenerSheet, curlShow, curlShown } from "../src/lib/live/games/curlchamp/view";
import { connectFieldPlay, fieldPlayData } from "./live-play-client";

const tuning = fieldPlayData<CurlChampLiveTuning>();
const { phone, now, send } = connectFieldPlay(curlChampLiveWith(tuning));
const camera = curlChampCamera(phone, tuning);
const control = new CurlControl();
const aids = new CurlAids();
type View = NonNullable<ReturnType<typeof camera.view>>;

const canvas = document.querySelector("canvas")!;
const g = canvas.getContext("2d")!;
const [HEAD, FOOT] = [68, 56];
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
  k = Math.min(W / CURLING_W, (H - HEAD - FOOT) / CURLING_H_V5);
  left = (W - CURLING_W * k) / 2;
}
addEventListener("resize", fit);
fit();

const seat = (): number => Math.max(0, phone.seat);
const act = (press: CurlPress | null): void => {
  if (press) phone.input(press.k, press.payload, now());
};
let view: View | null = null;
/** The ice under this player's hand: their own stone's, in the opener or on their turn; null when it isn't theirs to touch. */
function mine(v: View): CurlingState | null {
  if (phone.phase !== "playing" || phone.seat < 0) return null;
  if (v.opening) return v.state.opener.winner === null && v.state.opener.stage[phone.seat]! < 2 && v.state.tick >= v.state.opener.since ? curlOpenerSheet(v.state.opener, phone.seat) : null;
  const { play } = v.state;
  if (curlCounting(play.table)) return null;
  return v.mine || (play.moving && play.turn === phone.seat) ? curlChampSheet(play.table, phone.seat, play.turn, tuning.stones) : null;
}
const choosing = (v: View): boolean => v.opening && v.state.opener.winner === phone.seat && v.state.opener.first === null;

function pointer(e: PointerEvent): void {
  const box = canvas.getBoundingClientRect();
  const px = e.clientX - box.left;
  const py = e.clientY - box.top;
  if (e.type === "pointerdown") {
    if (phone.phase === "done") return location.reload();
    canvas.setPointerCapture(e.pointerId);
    if (py > H - FOOT) {
      const right = px > W / 2;
      if (view && choosing(view)) phone.input(CURL_CHAMP_INPUT_ORDER, [right ? 1 : 0], now());
      else control.pick(right ? 1 : 0);
      return;
    }
  }
  const s = view && mine(view);
  if (!s) return;
  const x = (px - left) / k;
  const y = (py - HEAD) / k;
  if (e.type === "pointerdown") control.down(x, y, e.timeStamp, s);
  else act(e.type === "pointermove" ? control.move(x, y, e.timeStamp, s) : control.up(x, y, e.timeStamp, s));
}
for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const) addEventListener(type, pointer);

const [GOLD, RED] = ["#F2C75C", "#FF6B5B"];
const text = (line: string, x: number, y: number, size: number, colour = "#fff", align: CanvasTextAlign = "center"): void => {
  g.fillStyle = colour;
  g.textAlign = align;
  g.textBaseline = "middle";
  g.font = `700 ${size}px system-ui`;
  g.fillText(line, x, y);
};
const button = (line: string, x: number, on: boolean): void => {
  g.fillStyle = on ? GOLD : "rgba(255,255,255,0.12)";
  g.beginPath();
  g.roundRect(x, H - FOOT + 8, W / 2 - 12, FOOT - 16, 12);
  g.fill();
  text(line, x + W / 4 - 6, H - FOOT / 2, 15, on ? "#1b1406" : "#fff");
};
const banner = (line: string, under: string, y = H * 0.7): void => {
  g.fillStyle = "rgba(4,8,16,0.88)";
  g.beginPath();
  g.roundRect(W / 2 - 150, y - 38, 300, under ? 78 : 56, 16);
  g.fill();
  text(line, W / 2, y - (under ? 12 : 10), 21);
  if (under) text(under, W / 2, y + 18, 13, GOLD);
};
/** The stones each side has left, as dots. */
const stones = (n: number, x: number, dir: number, colour: string): void => {
  for (let i = 0; i < tuning.stones; i++) {
    g.fillStyle = i < n ? colour : "rgba(255,255,255,0.18)";
    g.beginPath();
    g.arc(x + dir * i * 11, 54, 4, 0, 7);
    g.fill();
  }
};

/** Rings the counting stones, seen from above. */
function rings(s: CurlingState, counting: readonly number[]): void {
  const v = curlStateView(s);
  g.strokeStyle = "#5BD38A";
  g.lineWidth = 3;
  for (const i of counting) {
    const p = curlProject(s.x[i]! / CU, s.y[i]! / CU, v);
    g.beginPath();
    g.ellipse(p.sx, p.sy - 3 * p.k, 21 * p.k, 17 * p.k, 0, 0, 7);
    g.stroke();
  }
}
/** The other player's target, as they aim. */
function theirTarget(at: { broomX: number; broomY: number }): void {
  const p = curlProject(at.broomX, at.broomY, CURL_VIEW_AIM);
  g.strokeStyle = RED;
  g.lineWidth = 2.5;
  g.beginPath();
  g.ellipse(p.sx, p.sy, 14, 9, 0, 0, 7);
  g.moveTo(p.sx - 20, p.sy);
  g.lineTo(p.sx + 20, p.sy);
  g.moveTo(p.sx, p.sy - 13);
  g.lineTo(p.sx, p.sy + 13);
  g.stroke();
}

let told = 0;
function draw(): void {
  requestAnimationFrame(draw);
  const at = performance.now();
  const v = (view = camera.view(now()));
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  g.fillStyle = "#0B1222";
  g.fillRect(0, 0, W, H);
  if (!v || phone.phase === "waiting" || phone.phase === "joining") return text(phone.phase === "waiting" ? "Waiting for the other player" : "Connecting", W / 2, H / 2, 20);
  const { play, opener } = v.state;
  const { table } = play;
  const me = seat();
  const own = mine(v);
  const stone = v.opening ? `o${opener.retakes}` : `t${play.turns}`;
  if (own) {
    control.begin(stone);
    if (own.phase === CURL_AIM) aids.update(control.aim, own, table.level, stone);
    if (!v.opening && own.phase === CURL_AIM && at - told > 100) {
      told = at;
      send(phone.show(curlShow(play.turns, control.aim), now()));
    }
  } else control.drop();

  const s = v.opening ? curlOpenerSheet(opener, me) : curlChampSheet(table, me, v.turn, tuning.stones);
  g.save();
  g.translate(left, HEAD);
  g.scale(k, k);
  g.beginPath();
  g.rect(0, 0, CURLING_W, CURLING_H_V5);
  g.clip();
  drawCurling(g, s, own ? control.aim : null);
  if (!v.opening && v.turn !== phone.seat && s.phase === CURL_AIM) {
    const theirs = curlShown(phone.shown[v.turn], play.turns);
    if (theirs) theirTarget(theirs);
  }
  if (curlCounting(table) && !v.opening) rings(s, curlCount(table.sheet, table.owner).counting);
  if (!v.opening && v.turn !== phone.seat && s.phase === CURL_TRAVEL) {
    // Solo asks for the brush under every moving stone; this one isn't ours to brush.
    g.fillStyle = "#3A1216";
    g.beginPath();
    g.roundRect(CURLING_W / 2 - 120, CURLING_H_V5 - 48, 240, 36, 18);
    g.fill();
    text("Their stone", CURLING_W / 2, CURLING_H_V5 - 30, 13);
  }
  // Solo's own "STONE n/8" is for its eight stones.
  g.fillStyle = "#0B1222";
  g.beginPath();
  g.roundRect(8, 6, 120, 40, 12);
  g.fill();
  const mover = v.opening ? me : v.turn;
  const n = tuning.stones - table.left[mover]! + 1;
  text(v.opening ? "OPENING STONE" : table.over ? "THE END" : table.clearAt ? `END ${table.ends} OF ${Math.max(tuning.ends, table.ends)}` : table.extras ? "EXTRA STONE" : `${mover === me ? "YOUR" : "THEIR"} STONE ${Math.min(n, tuning.stones)}/${tuning.stones}`, 68, 26, 11);
  g.restore();

  const { points } = phone.game.standing(v.state);
  text(`${points[me]}`, 30, 24, 28, GOLD);
  text(`${points[1 - me]}`, W - 30, 24, 28, RED);
  stones(table.left[me]!, 14, 1, GOLD);
  stones(table.left[1 - me]!, W - 14, -1, RED);
  const [mineAt, theirsAt] = opener.last ? [opener.last[me]!, opener.last[1 - me]!] : [-1, -1];
  const far = (d: number): string => (d < 0 ? "out" : `${Math.round(d / CU)} cm`);
  const words = !v.opening ? curlChampWords(table, me, v.turn)
    : opener.first !== null ? (opener.first === me ? "You throw first" : "They throw first")
    : opener.winner !== null ? `You ${far(mineAt)}, them ${far(theirsAt)}`
    : opener.last ? `${mineAt < 0 ? "Both out" : "Exactly level"}. Once more` : opener.stage[me] === 2 ? "Waiting for their stone" : "Nearest the centre chooses the order";
  text(words, W / 2, 20, words.length > 30 ? 12 : 15);
  const aimLeft = v.opening && opener.winner === null && !opener.stage[me] ? tuning.openerSeconds - Math.floor(Math.max(0, v.state.tick - opener.since) / 60) : v.clock;
  if (aimLeft !== null && !curlCounting(table)) {
    const most = v.opening ? tuning.openerSeconds : tuning.shotSeconds;
    const w = ((W - 150) * Math.max(0, aimLeft)) / most;
    g.fillStyle = "rgba(255,255,255,0.15)";
    g.fillRect(75, 36, W - 150, 5);
    g.fillStyle = aimLeft <= 3 ? RED : "#fff";
    if (!v.opening || !opener.stage[me]) g.fillRect(75, 36, w, 5);
    if (!v.opening || !opener.stage[me]) text(`${Math.max(0, aimLeft)}`, W / 2, 53, 14, aimLeft <= 3 ? RED : "#fff");
  }
  if (v.away) text("The other player is away", W / 2, H - FOOT - 14, 13, RED);

  if (choosing(v)) {
    button("Throw first", 8, false);
    button("Throw second", W / 2 + 4, true);
  } else if (own && s.phase === CURL_AIM) {
    button("In", 8, control.aim.turn === 0);
    button("Out", W / 2 + 4, control.aim.turn === 1);
  } else if (own && s.phase === CURL_TRAVEL) text("Swipe across the ice ahead of the stone", W / 2, H - FOOT / 2, 14);

  const result = phone.done?.result;
  if (phone.phase === "done") banner(!result ? "The other player never came" : result.winner === null ? "Draw" : result.winner === phone.seat ? "You win" : "You lose", result?.left.length ? "A player left. Tap to play again" : "Tap to play again");
  else if (v.count) banner(String(v.count), "");
}
draw();
