/**
 * A scripted Blockzone versus player (docs/live/games/blockzone.md): it sees what the screen shows (its own well, the piece
 * and the reserve), picks a landing, and makes its presses one at a time at a person's pace. A tool for the checks, the
 * balance numbers and `?bot=1`; not a check.
 */
import { BF_INPUT_DROP, BF_INPUT_HOLD, BF_INPUT_MOVE, BF_INPUT_TURN, BF_ROWS, BF_W, bf6Resolve, bfApply, bfStackHeight, type BfState } from "../src/lib/arcade/blockfall";
import { rngBelow } from "../src/lib/arcade/engine";
import { FieldPhone } from "../src/lib/live/field/phone";
import { blockzoneLiveWith, type BlockzoneLiveState, type BlockzoneSeat } from "../src/lib/live/games/blockzone/game";
import { BLOCKZONE_LIVE_TUNING, type BlockzoneLiveTuning } from "../src/lib/live/games/blockzone/tuning";
import type { SimBot } from "./live-field-sim";

export interface Press {
  k: number;
  a: number;
}

export interface BotSkill {
  /** Ticks from a piece appearing to the first press, and between presses. */
  react: number;
  gap: number;
  /** In 100: how often it takes one of its worse landings. */
  slips: number;
  /** Keeps the right column open for fours. */
  fours: boolean;
  /** Clears one row when high up, and nothing else: for a match that has to stay level. */
  never?: boolean;
}
export const BOT_STEADY: BotSkill = { react: 24, gap: 9, slips: 6, fours: false };
export const BOT_SHARP: BotSkill = { react: 14, gap: 6, slips: 2, fours: true };
export const BOT_SLOW: BotSkill = { react: 42, gap: 14, slips: 15, fours: false };

function worth(s: BfState, fours: boolean): number {
  if (s.ended === 2) return -1e6;
  const h = new Array<number>(BF_W).fill(0);
  let holes = 0;
  for (let x = 0; x < BF_W; x++)
    for (let y = 0; y < BF_ROWS; y++) {
      if (s.board[y * BF_W + x]) h[x] ||= BF_ROWS - y;
      else if (h[x]) holes++;
    }
  const top = Math.max(...h);
  // High up, fours can wait.
  const open = fours && top < 11;
  let bump = 0;
  for (let x = 0; x + 1 < (open ? BF_W - 1 : BF_W); x++) bump += Math.abs(h[x]! - h[x + 1]!);
  return -8 * holes - 1.5 * bump - (top > 10 ? 6 * (top - 10) : 0) - h.reduce((a, b) => a + b, 0) * 0.5 - (open ? 6 * h[BF_W - 1]! : 0);
}

/** The presses of the landing it takes. */
export function botPlan(s: BfState, skill: BotSkill, rng: number): { presses: Press[]; rng: number } {
  const high = bfStackHeight(s.board) > 9;
  const all: { presses: Press[]; v: number }[] = [];
  const starts: { st: BfState; pre: Press[] }[] = [{ st: s, pre: [] }];
  if (!s.held) starts.push({ st: bfApply(s, { k: BF_INPUT_HOLD, a: 0 }), pre: [{ k: BF_INPUT_HOLD, a: 0 }] });
  for (const { st, pre } of starts) {
    if (st.ended) continue;
    for (const turns of [[], [1], [1, 1], [-1]]) {
      const spun = turns.reduce((t, a) => bfApply(t, { k: BF_INPUT_TURN, a }), st);
      for (let dx = -BF_W + 1; dx < BF_W; dx++) {
        const m = dx ? bfApply(spun, { k: BF_INPUT_MOVE, a: dx }) : spun;
        if (m.piece.x - spun.piece.x !== dx) continue;
        const after = bf6Resolve(bfApply(m, { k: BF_INPUT_DROP, a: 0 }));
        const rows = after.lines - s.lines;
        const gain = skill.fours ? [0, -4, 4, 14, 60][Math.min(4, rows)]! : rows * 4;
        all.push({ presses: [...pre, ...turns.map((a) => ({ k: BF_INPUT_TURN, a })), ...(dx ? [{ k: BF_INPUT_MOVE, a: dx }] : []), { k: BF_INPUT_DROP, a: 0 }], v: worth(after, skill.fours) + gain - (skill.never && rows && !(rows === 1 && high) ? 1e5 : 0) });
      }
    }
  }
  all.sort((p, q) => q.v - p.v);
  const slip = rngBelow(rng, 100);
  const which = rngBelow(slip.state, 6);
  const pick = all[slip.value < skill.slips ? Math.min(all.length - 1, 1 + which.value) : 0];
  return { presses: pick?.presses ?? [{ k: BF_INPUT_DROP, a: 0 }], rng: which.state };
}

/** Its thumb: call it once a tick with the well it sees; it answers with the press made on that tick, if any. */
export class BotThumb {
  private todo: Press[] = [];
  private pieces = -1;
  private next = 0;
  constructor(private rng: number, readonly skill: BotSkill) {}
  press(well: BfState, tick: number): Press | null {
    if (well.ended || well.chain) return null;
    if (well.pieces !== this.pieces) {
      this.pieces = well.pieces;
      const plan = botPlan(well, this.skill, this.rng);
      this.rng = plan.rng;
      this.todo = plan.presses;
      this.next = tick + this.skill.react;
    }
    if (tick < this.next || !this.todo.length) return null;
    this.next = tick + this.skill.gap;
    return this.todo.shift()!;
  }
}

/** The scripted player on a phone: it plays the well its own screen shows. */
export class BlockzoneBot implements SimBot<BlockzoneLiveState> {
  readonly phone: FieldPhone<BlockzoneLiveState>;
  /** Frames on which its own well, as drawn, had gone back on a piece placed or a row landed. */
  corrected = 0;
  private readonly thumb: BotThumb;
  private last: BlockzoneSeat | null = null;
  private tick = 0;
  private readonly buzzer: number;

  constructor(seed: number, skill: BotSkill, tuning: BlockzoneLiveTuning = BLOCKZONE_LIVE_TUNING) {
    this.buzzer = tuning.seconds * 60;
    this.phone = new FieldPhone(blockzoneLiveWith(tuning));
    this.thumb = new BotThumb(seed * 7 + 1, skill);
  }

  frame(now: number): void {
    const { phone, last } = this;
    if (phone.phase !== "playing" || phone.seat < 0) return void (this.last = null);
    const frames = phone.frames(now);
    const s = frames[frames.length - 1]!;
    const mine = s.seats[phone.seat as 0 | 1];
    if (last && s.tick >= this.tick && (mine.well.pieces < last.well.pieces || mine.landed < last.landed || mine.well.lines < last.well.lines)) this.corrected++;
    this.last = mine;
    // One look a tick; before tick 0 there is nothing to press.
    if (s.tick < 1 || s.tick <= this.tick) return;
    // Nothing on the buzzer's own tick: whether this phone thinks play goes on there hangs on what it has heard of the other.
    if (s.tick === this.buzzer) return;
    this.tick = s.tick;
    const p = this.thumb.press(mine.well, s.tick);
    if (p) phone.input(p.k, [p.a], now);
  }
}
