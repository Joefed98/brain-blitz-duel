/** The page behind live-blockzone-screen-check and its compare sheets (live-bench-page.ts): the two players of a live Blockzone, scripted. */
import { BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_TURN } from "../src/lib/arcade/blockfall";
import { blockzoneLayout } from "../src/lib/arcade/blockzoneNeon.renderer";
import { BLOCKZONE_TRADE, blockzoneTradeGame, blockzoneTradeWith, type BlockzoneTradeState } from "../src/lib/live/games/blockzone/trade";
import { BOT_SHARP, BOT_SLOW, BOT_STEADY, BotThumb, type Press } from "./live-blockzone-bot";
import { liveBenchPage, type LiveScene } from "./live-bench-page";

/** How one plays: as the bots do, dropping piece on piece until the well is full, touching nothing until extra time, or not at all. */
export type Hand = "sharp" | "steady" | "slow" | "stack" | "level" | "none";
export interface BlockzoneScene extends LiveScene {
  me: Hand;
  them: Hand;
  /** From this tick a "stack" hand starts; until then it plays as "steady". */
  stackFrom?: number;
  /** The match's clock (90 by default). */
  seconds?: number;
}
const SKILLS = { sharp: BOT_SHARP, steady: BOT_STEADY, slow: BOT_SLOW, stack: BOT_STEADY, level: BOT_SHARP, none: BOT_SLOW };
// A match with a short clock, so that two who touch nothing are still level when it runs out. Every screen reads these same two objects.
const short = (window as unknown as { __blockzone?: { scene?: BlockzoneScene } }).__blockzone?.scene?.seconds;
if (short) {
  BLOCKZONE_TRADE.seconds = short;
  Object.assign(blockzoneTradeGame, blockzoneTradeWith(BLOCKZONE_TRADE));
}
const FULL = BLOCKZONE_TRADE.seconds * 60;

/** One press at most for each tick of this player's own well. */
function hand(how: Hand, seed: number, from: number): (s: BlockzoneTradeState, seat: 0 | 1) => Press | null {
  const thumb = new BotThumb(seed, SKILLS[how]);
  let tick = 0;
  return (s, seat) => {
    const { well } = s.seats[seat];
    if (how === "none" || (how === "level" && s.tick <= FULL) || s.tick <= tick || well.ended) return null;
    tick = s.tick;
    if (how === "stack" && tick >= from) return tick % 14 === 0 && !well.chain ? { k: BF_INPUT_DROP, a: 0 } : null;
    return thumb.press(well, tick);
  };
}
/** A press as a finger makes it on the page's own well: a drag across, a tap, a flick down, a tap on the mark or the box. */
function touch({ k, a }: Press): void {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-blockzone-live] canvas.puzzle-board");
  if (!canvas) return;
  const box = canvas.getBoundingClientRect();
  const L = blockzoneLayout(box.width, box.height);
  const put = (type: string, x: number, y: number) => canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, pointerType: "touch", clientX: box.left + x, clientY: box.top + y }));
  const from = (x: number, y: number, dx = 0, dy = 0): void => {
    put("pointerdown", x, y);
    if (dx || dy) put("pointermove", x + dx, y + dy);
    put("pointerup", x + dx, y + dy);
  };
  const [x, y] = [L.x + L.s * 5, L.y + L.s * 8];
  if (k === BF_INPUT_MOVE) from(x, y, a * L.s + Math.sign(a) * 2);
  else if (k === BF_INPUT_TURN) from(...(a > 0 ? [x, y] : [L.back.x, L.back.y]) as [number, number]);
  else if (k === BF_INPUT_HOLD) from(L.hold.x + L.hold.w / 2, L.hold.y + L.hold.h / 2);
  else if (k === BF_INPUT_DROP) from(x, y, 0, 90);
}
// A made-up finger can't be captured.
Element.prototype.setPointerCapture = () => {};

await liveBenchPage<BlockzoneTradeState, BlockzoneScene>({
  game: blockzoneTradeGame,
  hook: "__blockzone",
  note(s, bench, seat) {
    const { well, lane } = s.seats[seat];
    Object.assign(bench, { piece: { x: well.piece.x, turn: well.piece.turn, pieces: well.pieces, held: well.held }, lane: { sent: lane.sent, answered: lane.answered, landed: lane.landed } });
  },
  me(seen, { scene }, seat) {
    const play = hand(scene.me, scene.seed * 7 + 1, scene.stackFrom ?? 0);
    return (now) => {
      const s = seen.frames(now).at(-1);
      const p = s && play(s, seat);
      if (p) touch(p);
    };
  },
  rival(phone, { scene }, seat) {
    const play = hand(scene.them, scene.seed * 7 + 2, scene.stackFrom ?? 0);
    return (now) => {
      const s = phone.frames(now).at(-1);
      const p = s && play(s, seat);
      if (p) phone.input(p.k, [p.a], now);
    };
  },
});
