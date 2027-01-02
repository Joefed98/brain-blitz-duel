/** What a live Blockzone's screen says at a moment (trade.ts, tradeView.ts): everything but the wells. What every live game says is the kit's (../kit/hud.ts, ../kit/attackWords.ts). A check can drive it. */
import { bfStackHeight } from "@/lib/arcade/blockfall";
import type { MatchLineState } from "../../match/line";
import { attackFlash } from "../kit/attackLook.renderer";
import type { AttackMoment } from "../kit/attackWatch";
import { ATTACK_WORD_MS, said, standing, type AttackTongue } from "../kit/attackWords";
import { LiveHud, WORD_MS, type StageHud } from "../kit/hud";
import { BLOCKZONE_TRADE, type BlockzoneTradeState } from "./trade";
import type { TradeView } from "./tradeView";

export interface TradeHudRead extends StageHud {
  points: readonly [number, number];
  seconds: number;
  extra: number;
  flash: "me" | "them" | null;
  /** A well has filled up: whose. */
  full: "me" | "them" | "both" | null;
}

/** A rival's stack this high is worth saying, and it must come down this far to be said again. */
const NEARLY = 16;
const EASED = 12;

export class TradeHud extends LiveHud<BlockzoneTradeState> {
  /** The words stand in a narrow column. */
  tight = false;
  private seen = new WeakSet<AttackMoment>();
  private wasExtra = false;
  private warned = false;

  private get tongue(): AttackTongue {
    return { rival: this.rival, unit: ["row", "rows"], answer: "Clear 2 to cancel", again: this.tight ? "next +1" : "Clear again: +1", tight: this.tight };
  }

  read(state: MatchLineState, v: TradeView | null, moments: readonly AttackMoment[], now: number): TradeHudRead {
    const hud: TradeHudRead = { ...this.stage(state, v && v.count, now), points: v?.points ?? [0, 0], seconds: v?.seconds ?? BLOCKZONE_TRADE.seconds, extra: v?.extra ?? 0, flash: null, full: null };
    const playing = v !== null && !v.over && hud.mode !== "lost" && hud.mode !== "elsewhere";
    if (v) {
      const [a, b] = [v.mine.well.ended === 2, v.theirs.well.ended === 2];
      hud.full = a && b ? "both" : a ? "me" : b ? "them" : null;
    }
    if (playing) {
      if (hud.extra > 0 && !this.wasExtra) this.say({ tone: "plain", text: "Next row wins", small: "Extra time" }, now, 2 * WORD_MS);
      this.wasExtra = hud.extra > 0;
      const high = bfStackHeight(v.theirs.well.board);
      if (high >= NEARLY && !this.warned) this.say({ tone: "you", text: "Nearly full", small: this.tight ? this.rival : `${this.rival}’s well` }, now, ATTACK_WORD_MS);
      this.warned = high >= NEARLY || (this.warned && high > EASED);
      hud.flash = attackFlash(moments, now);
    }
    for (const m of moments) {
      if (this.seen.has(m)) continue;
      this.seen.add(m);
      if (playing && !this.catchingUp(now)) this.say(said(m, this.tongue), now, ATTACK_WORD_MS);
    }
    this.finish(hud, now);
    // A quiet rival's word is the kit's own, said shorter for the gap it stands in.
    if (hud.quiet !== null && hud.word) hud.word = { tone: "plain", text: "Quiet", small: "Play on" };
    else if (hud.word && hud.word.text === `${this.rival}’s back`) hud.word = { tone: "them", text: this.rival, small: "is back" };
    else if (hud.mode === "play" && !hud.word && v && !hud.full) hud.word = standing(v.mine.lane, v.tick, this.tongue) ?? (hud.extra > 0 ? { tone: "plain", text: "Next row wins" } : null);
    return hud;
  }
}
