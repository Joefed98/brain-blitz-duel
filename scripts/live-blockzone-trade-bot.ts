/** A scripted player of Blockzone live rev 2 (trade.ts) on a phone: live-blockzone-bot.ts's planner and thumb. A tool for the checks; not a check. */
import { FieldPhone } from "../src/lib/live/field/phone";
import { blockzoneTradeGame, type BlockzoneTradeState, type TradeSeat } from "../src/lib/live/games/blockzone/trade";
import type { FieldGame } from "../src/lib/live/field/game";
import { BotThumb, type BotSkill } from "./live-blockzone-bot";
import type { SimBot } from "./live-field-sim";

export class TradeBot implements SimBot<BlockzoneTradeState> {
  readonly phone: FieldPhone<BlockzoneTradeState>;
  /** Frames on which its own well, as drawn, had gone back on a piece placed or a row landed. */
  corrected = 0;
  private readonly thumb: BotThumb;
  private last: TradeSeat | null = null;
  private tick = 0;

  constructor(seed: number, skill: BotSkill, private readonly buzzer = 5400, game: FieldGame<BlockzoneTradeState> = blockzoneTradeGame) {
    this.phone = new FieldPhone(game);
    this.thumb = new BotThumb(seed * 7 + 1, skill);
  }

  frame(now: number): void {
    const { phone, last } = this;
    if (phone.phase !== "playing" || phone.seat < 0) return void (this.last = null);
    const s = phone.frames(now).at(-1)!;
    const mine = s.seats[phone.seat as 0 | 1];
    if (last && s.tick >= this.tick && (mine.well.pieces < last.well.pieces || mine.lane.landed < last.lane.landed || mine.well.lines < last.well.lines)) this.corrected++;
    this.last = mine;
    // One look a tick; nothing before tick 1, nor on the buzzer's own tick, whose play hangs on the other's news.
    if (s.tick < 1 || s.tick <= this.tick || s.tick === this.buzzer) return;
    this.tick = s.tick;
    const p = this.thumb.press(mine.well, s.tick);
    if (p) phone.input(p.k, [p.a], now);
  }
}
