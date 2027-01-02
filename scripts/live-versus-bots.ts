/** The live games for two on the shared screens (docs/live/versus/): each with its rules, its words, a scripted player and the gesture that player makes on a real screen. */
import type { StoredPuzzleType } from "../src/lib/duel/types";
import type { AnyFieldGame } from "../src/lib/live/field/game";
import { divideLiveGame } from "../src/lib/live/games/divide/game";
import { DIVIDE_LIVE_TUNING } from "../src/lib/live/games/divide/tuning";
import { circuitLiveGame } from "../src/lib/live/games/circuit/game";
import { CIRCUIT_LIVE_TUNING } from "../src/lib/live/games/circuit/tuning";
import { circuitLiveLayout } from "../src/lib/live/games/circuit/board.renderer";
import { CIRCUIT_EVEN, CIRCUIT_WEAK, CircuitLiveBot } from "./live-circuit-bot";
import { DIVIDE_EVEN, DivideLiveBot } from "./live-divide-bot";
import { COMMON_EVEN, COMMON_WEAK, CommonLiveBot } from "./live-common-bot";
import { commonLiveGame, type CommonLiveState } from "../src/lib/live/games/common/game";
import { groundLook } from "../src/lib/live/games/common/table";
import { commonLayout, placesOf } from "../src/lib/live/games/common/table.renderer";
import { COMMON_LIVE_TUNING } from "../src/lib/live/games/common/tuning";
import { TRIO_EVEN, TRIO_WEAK, TrioLiveBot } from "./live-trio-bot";
import { trioLiveGame, type TrioLiveState } from "../src/lib/live/games/trio/game";
import { trioBox, trioLayout } from "../src/lib/live/games/trio/table.renderer";
import { TRIO_LIVE_TUNING } from "../src/lib/live/games/trio/tuning";
import { THIEF_EVEN, THIEF_WEAK, ThiefLiveBot } from "./live-thief-bot";
import { thiefLiveGame, thiefSpelt, type ThiefLiveState } from "../src/lib/live/games/thief/game";
import { ThiefTable } from "../src/lib/live/games/thief/table";
import { thiefLetterAt, thiefWordAt } from "../src/lib/live/games/thief/table.renderer";
import { THIEF_LIVE_TUNING } from "../src/lib/live/games/thief/tuning";
import type { SimBot } from "./live-field-sim";

export type AnyBot = SimBot<{ tick: number }>;
export interface VersusKit {
  /** `<id>@<rev>`. */
  key: string;
  type: StoredPuzzleType;
  game: AnyFieldGame;
  /** What a lobby picks to be dealt it. */
  pick: string;
  /** The room's draw for the pictures, where one reads better than another. */
  seed?: number;
  /** A Joulz game: a lobby is only ever dealt it as its last round. */
  finale?: boolean;
  /** Points that are 200. */
  target: number;
  /** `strong`: one that nearly always beats the other. */
  bot(seat: 0 | 1, seed: number, strong?: boolean): AnyBot;
  /** In the page only: makes that input on the table, as a thumb would. `payload` is from this player's own view. */
  gesture(table: HTMLElement, k: number, payload: readonly number[], phone: AnyBot["phone"], seat: 0 | 1): void;
}

const pointer = (node: Element, type: string, x: number, y: number): void => void node.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "touch", isPrimary: true }));
const tap = (node: Element, x: number, y: number): void => void (pointer(node, "pointerdown", x, y), pointer(node, "pointerup", x, y));
const WAYS = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0], [0, 0]] as const;

/** The table this phone plays on, so that a scripted finger knows where the letters lie. */
let thiefTable: ThiefTable | null = null;
const thiefSee = ThiefTable.prototype.see;
ThiefTable.prototype.see = function (this: ThiefTable, look, at) {
  if (look.as === "player") thiefTable = this;
  thiefSee.call(this, look, at);
};
export const VERSUS: readonly VersusKit[] = [
  {
    key: "dividelive@1", type: "divide", game: divideLiveGame as unknown as AnyFieldGame, pick: "retro", finale: true, target: DIVIDE_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new DivideLiveBot(seed, strong ? DIVIDE_EVEN : { reach: 3, hunt: 0, nerve: 2 }) as unknown as AnyBot,
    gesture(node, _k, [dir = 0]) {
      const box = node.getBoundingClientRect();
      const [x, y] = [box.left + box.width / 2, box.top + box.height * 0.7];
      const [dx, dy] = WAYS[dir]!;
      pointer(node, "pointerdown", x, y);
      pointer(node, "pointermove", x + dx * 24, y + dy * 24);
      pointer(node, "pointerup", x + dx * 24, y + dy * 24);
    },
  },
  {
    key: "circuitlive@1", type: "circuit", game: circuitLiveGame as unknown as AnyFieldGame, pick: "retro", finale: true, target: CIRCUIT_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new CircuitLiveBot(seed, strong ? CIRCUIT_EVEN : CIRCUIT_WEAK) as unknown as AnyBot,
    gesture(node, _k, [tile = 0]) {
      const box = node.getBoundingClientRect();
      const L = circuitLiveLayout(box);
      tap(node, box.left + L.bx + ((tile % 7) + 0.5) * L.cw, box.top + L.by + (Math.floor(tile / 7) + 0.5) * L.ch);
    },
  },
  {
    key: "commonlive@1", type: "commonground", game: commonLiveGame as unknown as AnyFieldGame, pick: "attention", target: COMMON_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new CommonLiveBot(seed, strong ? COMMON_EVEN : COMMON_WEAK) as unknown as AnyBot,
    gesture(node, _k, [pic = 0], phone) {
      const box = node.getBoundingClientRect();
      const { ground } = phone.frames(Date.now()).at(-1) as unknown as CommonLiveState;
      const d = commonLayout(box).ground;
      const at = placesOf(ground.pics, groundLook(ground)).find((p) => p.s === pic);
      if (at) tap(node, box.left + d.x + at.x * d.r, box.top + d.y + at.y * d.r);
    },
  },
  {
    key: "triolive@1", type: "trio", game: trioLiveGame as unknown as AnyFieldGame, pick: "pattern", target: TRIO_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new TrioLiveBot(seed, strong ? TRIO_EVEN : TRIO_WEAK) as unknown as AnyBot,
    gesture(node, _k, tiles, phone) {
      const box = node.getBoundingClientRect();
      const L = trioLayout(box);
      const { table } = phone.frames(Date.now()).at(-1) as unknown as TrioLiveState;
      for (const tile of tiles.slice(0, 3)) {
        const { x, y } = trioBox(L, table.indexOf(tile));
        tap(node, box.left + x + L.w / 2, box.top + y + L.h / 2);
      }
    },
  },
  {
    key: "thieflive@1", type: "wordthief", game: thiefLiveGame as unknown as AnyFieldGame, pick: "word", target: THIEF_LIVE_TUNING.target,
    bot: (_, seed, strong = true) => new ThiefLiveBot(seed, strong ? THIEF_EVEN : THIEF_WEAK) as unknown as AnyBot,
    gesture(node, _k, [a = 0, b = 0, of = 0], phone) {
      const at = thiefTable?.whereabouts();
      if (!at) return;
      const { layout: L, places, spots } = at;
      const { words, pool } = phone.frames(Date.now()).at(-1) as unknown as ThiefLiveState;
      const old = words.find((w) => w.id === of);
      const box = node.getBoundingClientRect();
      const press = (x: number, y: number) => tap(node, box.left + x, box.top + y);
      press(L.clear!.x + 20, L.clear!.y + 20);
      if (old) {
        const p = thiefWordAt(L, old.by === phone.seat + 1 ? 1 : 0, places.get(of) ?? 0);
        press(p.x + 10, p.y + 10);
      }
      const row = [...(old?.w ?? "")].map((c, i) => ({ c, x: L.from!.x + (L.from!.w - old!.w.length * L.letter) / 2 + (i + 0.5) * L.letter, y: L.from!.y + L.letter / 2 }));
      const loose = pool.map((l) => ({ c: l.c, x: thiefLetterAt(L, spots.get(l.id) ?? 0).x + L.letter / 2, y: thiefLetterAt(L, spots.get(l.id) ?? 0).y + L.letter / 2 }));
      for (const c of thiefSpelt(a, b)) {
        const from = row.some((x) => x.c === c) ? row : loose;
        const [l] = from.splice(from.findIndex((x) => x.c === c), 1);
        if (l) press(l.x, l.y);
      }
      press(L.enter!.x + 20, L.enter!.y + 20);
    },
  },
];
export const versusKit = (key: string): VersusKit => VERSUS.find((g) => g.key === key)!;
