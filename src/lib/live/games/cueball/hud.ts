/**
 * What Cue Ball live's screen says at a moment: the rail under the table (whose shot, what is left, why), the clock, the shot
 * clock and each player's balls still up. What every live game says is the kit's (../kit/hud.ts). Pure; a check can drive it.
 */
import { POOL_BLACK } from "@/lib/arcade/pool";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { MatchLineState } from "../../match/line";
import { LiveHud, WORD_MS, type StageHud } from "../kit/hud";
import type { TurnsView } from "../turnsView";
import { cueBallBlackOpen, cueBallDown, cueBallMine, cueBallSum, HAND_BAULK, HAND_NONE, type CueBallCall, type CueBallLiveState, type CueBallTable } from "./game";
import { lagOpen } from "./control";
import type { LagState } from "./lag";
import { CUE_BALL_LIVE_TUNING as T } from "./tuning";

export type CueBallView = TurnsView<LagState, CueBallTable>;
export interface Foot {
  title: string;
  small: string;
  tone: "plain" | "you" | "them" | "hot";
  /** The other player's face beside it: it is their turn. */
  face: boolean;
  /** The view button, the power and the tip: this player may shoot. */
  controls: boolean;
}
export interface Hud extends StageHud {
  foot: Foot;
  /** Each player's balls still to pot, as their own numbers, the black last; and whether only the black counts now. */
  up: readonly [readonly number[], readonly number[]];
  black: readonly [boolean, boolean];
  clock: string;
  last: boolean;
  /** Whose turn it is, and how much of the shot clock is left (0 to 1); null while nobody's is running. */
  turn: "me" | "them" | null;
  shot: number | null;
  hot: boolean;
}

const COUNTS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"];
const LAST_TICKS = (T.seconds - T.rollSeconds) * TICKS_PER_SECOND;
const EXTRA_TICKS = T.extraSeconds * TICKS_PER_SECOND;
/** The last shot can be struck this long into a match, ticks: what the clock counts down to. */
const stopTicks = (decider: boolean) => LAST_TICKS - (decider ? EXTRA_TICKS : 0);

export function clockOf(tick: number, decider: boolean): { text: string; left: number; extra: boolean } {
  const stop = stopTicks(decider);
  const left = Math.max(0, Math.ceil((stop - tick) / TICKS_PER_SECOND));
  if (decider && tick >= stop) return { text: `+${Math.max(1, Math.ceil((Math.min(tick, LAST_TICKS) - stop) / TICKS_PER_SECOND))}`, left: 0, extra: true };
  return { text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, left, extra: false };
}

/** What a player still has to do. */
export function toGo(table: CueBallTable, seat: number): string {
  const left = table.need - cueBallDown(table, seat);
  if (left <= 0) return "On the black";
  if (left === table.need) return `Any ${COUNTS[left]!.toLowerCase()}, then the black`;
  return `${COUNTS[left]} more, then the black`;
}
const FOULS: Partial<Record<CueBallCall, readonly [string, string]>> = {
  scratch: ["the white went in", "the white went in"],
  "wrong-ball": ["you hit the wrong ball first", "they hit the wrong ball first"],
  "no-ball": ["you hit nothing", "they hit nothing"],
  "their-ball": ["you potted theirs", "they potted yours"],
};
const seconds = (n: number) => `${n} ${n === 1 ? "second" : "seconds"}`;

export class CueBallHud extends LiveHud<CueBallLiveState> {
  private backAtRail = -Infinity;
  private meBackAt = -Infinity;
  private quietNow = false;
  private lostNow = false;
  private last: Hud | null = null;

  constructor(phone: ConstructorParameters<typeof LiveHud<CueBallLiveState>>[0], rival: string, private readonly name: string) {
    super(phone, rival);
  }

  /** `pulling`: this player is drawing the cue back. `placing`: the other player is carrying the white. */
  read(state: MatchLineState, v: CueBallView | null, now: number, { pulling = false, placing = false }: { pulling?: boolean; placing?: boolean } = {}): Hud {
    const stage = this.stage(state, v && v.count, now, v?.opening);
    const seat = Math.max(0, this.phone.seat);
    const decider = this.phone.setup?.decider ?? false;
    if (this.quietNow && stage.quiet === null && stage.mode === "play") this.backAtRail = now;
    this.quietNow = stage.quiet !== null;
    if (this.lostNow && stage.mode === "play") this.meBackAt = now;
    this.lostNow = stage.mode === "lost" || (this.lostNow && stage.mode === "resume");
    const all = [1, 2, 3, 4, 5, 6, 7, POOL_BLACK];
    const start = clockOf(0, decider);
    const hud: Hud = { ...stage, foot: { title: this.name, small: `Any ${COUNTS[T.balls]!.toLowerCase()} of yours, then the black`, tone: "plain", face: false, controls: false }, up: [all, all.map((id) => (id === POOL_BLACK ? id : id + 8))], black: [false, false], clock: start.text, last: false, turn: null, shot: null, hot: false };
    if (!v) return stage.mode === "lost" && this.last ? { ...this.last, ...stage } : hud;
    const { table, turn, moving } = v.state.play;
    const clock = clockOf(v.state.tick, decider);
    hud.clock = clock.text;
    hud.last = clock.extra || clock.left <= 30;
    const up = (of: number) => cueBallMine(table.balls, of).filter((b) => !b.down && b.id >= 1 && b.id <= POOL_BLACK).map((b) => b.id).sort((a, b) => a - b);
    // Each player's own are 1 to 7 to them; to the other they are the stripes, 9 to 15.
    hud.up = [up(seat), up(1 - seat).map((id) => (id === POOL_BLACK ? id : id + 8))];
    hud.black = [cueBallBlackOpen(table, seat), cueBallBlackOpen(table, 1 - seat)];
    if (stage.mode === "count") return (this.last = hud);
    if (stage.mode === "over") {
      hud.foot = this.ended(v, seat);
      return (this.last = hud);
    }
    if (v.opening) {
      hud.foot = this.lag(v, seat);
      if (v.state.opener.first !== null) hud.turn = v.state.opener.first === seat ? "me" : "them";
      return (this.last = hud);
    }
    const mine = turn === seat;
    hud.turn = mine ? "me" : "them";
    if (v.clock !== null) hud.shot = Math.max(0, 1 - (v.state.play.tick - v.state.play.since) / (T.shotSeconds * TICKS_PER_SECOND));
    hud.hot = v.clock !== null && v.clock <= 3;
    hud.foot = mine ? this.ours(v, seat, moving, clock, pulling, now) : this.theirs(v, seat, moving, clock, placing, stage.quiet !== null, now);
    return (this.last = hud);
  }

  private lag({ state: { opener: o } }: CueBallView, seat: number): Foot {
    const foot: Foot = { title: "Who breaks?", small: "Up and back: nearest the foot", tone: "plain", face: false, controls: false };
    if (o.first !== null) {
      const [a, b] = [o.last![seat]!, o.last![1 - seat]!];
      const level = (a < 0 && b < 0) || (a >= 0 && b >= 0 && Math.abs(a - b) <= T.lagLevelPx * 256);
      const ours = o.first === seat;
      const why = level ? "Too close to call, so a toss decides" : ours ? (b < 0 ? "Theirs missed the far end" : "Yours is nearer the foot") : a < 0 ? "Yours missed the far end" : "Theirs is nearer the foot";
      return ours ? { ...foot, title: "You break", small: why, tone: "you" } : { ...foot, title: `${this.rival} breaks`, small: why, tone: "them", face: true };
    }
    if (o.last && o.tick < o.since) return { ...foot, title: "Level", small: "One more each" };
    return lagOpen(o, seat) ? { ...foot, small: "Pull back, push through: up and back" } : foot;
  }

  private ours({ state, clock: left }: CueBallView, seat: number, moving: boolean, clock: ReturnType<typeof clockOf>, pulling: boolean, now: number): Foot {
    const { table, tick, since } = state.play;
    const go = toGo(table, seat);
    const black = cueBallBlackOpen(table, seat);
    const say = (title: string, small: string, tone: Foot["tone"] = "you"): Foot => ({ title, small, tone, face: false, controls: !moving });
    const plain = black ? say("For the match", "Pot the black to win") : say("Your shot", go);
    if (moving) return plain;
    if (left !== null && left <= 3) return say(left > 0 ? seconds(left) : "Now!", `Shoot, or it’s ${this.rival}’s turn`, "hot");
    if (pulling) return say("Push to shoot", "Let go to think again");
    if (now - this.meBackAt < WORD_MS) return say("You’re back", black ? "Your shot, on the black" : `Your shot. ${go}`);
    const { call } = table;
    const fresh = tick - since < 1.8 * TICKS_PER_SECOND;
    const foul = call && call.seat !== seat ? FOULS[call.what] : undefined;
    if (table.hand !== HAND_NONE) {
      if (table.breaking || table.hand === HAND_BAULK) return say("Your break", "Drag the white anywhere behind the line");
      return say("Ball in hand", foul && tick - since < 3 * TICKS_PER_SECOND ? `Their foul: ${foul[1]}` : clock.extra ? "Next lead wins" : "Drag the white anywhere");
    }
    if (fresh && call?.what === "timeout" && call.seat !== seat) return say("Your shot", "They ran out of time");
    if (clock.extra) return say("Next lead wins", "Pot this and the match is yours");
    if (fresh && call?.what === "pot" && call.seat === seat) return say("In. You go again", black ? "Now the black" : go);
    if (clock.left <= 30 && !black) {
      const by = cueBallSum(table, seat) - cueBallSum(table, 1 - seat);
      return say(`${seconds(clock.left)} left`, by === 0 ? "Level. A pot puts you ahead" : by > 0 ? "You’re ahead on points" : "You’re behind on points");
    }
    return plain;
  }

  private theirs({ state, clock: left }: CueBallView, seat: number, moving: boolean, clock: ReturnType<typeof clockOf>, placing: boolean, quiet: boolean, now: number): Foot {
    const { table, tick, since } = state.play;
    const who = this.rival;
    const go = toGo(table, 1 - seat);
    const black = cueBallBlackOpen(table, 1 - seat);
    const say = (title: string, small: string): Foot => ({ title, small, tone: "them", face: true, controls: false });
    const plain = black ? say("For the match", `${who} is on the black`) : say(`${who}’s shot`, go);
    if (quiet) return say(`${who}’s gone quiet`, left === null ? "Their shot runs on without them" : "Their shot clock keeps running");
    if (now - this.meBackAt < WORD_MS) return say("You’re back", `It’s ${who}’s shot`);
    if (now - this.backAtRail < WORD_MS) return say(`${who}’s back`, "Still their shot");
    if (moving) return plain;
    const { call } = table;
    const age = tick - since;
    const foul = call?.seat === seat ? FOULS[call.what] : undefined;
    if (table.breaking) return say(`${who}’s break`, call?.what === "weak-break" ? "The pack didn’t open, so it’s racked again" : "From behind the line");
    if (table.hand !== HAND_NONE && (placing || age < 3 * TICKS_PER_SECOND)) return say(`${who} places the white`, foul ? `Your foul: ${foul[0]}` : "Anywhere on the table");
    if (age < 1.8 * TICKS_PER_SECOND) {
      if (call?.what === "pot" && call.seat !== seat) return say(`${who} pots one`, black ? "They go again, on the black" : `They go again. ${go}`);
      if (call?.what === "timeout") return say(`${who}’s shot`, "You ran out of time");
    }
    if (clock.extra) return say("Next lead wins", `${who}’s shot`);
    return plain;
  }

  private ended({ state }: CueBallView, seat: number): Foot {
    const { table } = state.play;
    const result = this.phone.done?.result;
    const winner = result ? result.winner : table.blackTo;
    const won = winner === null ? null : winner === seat;
    const say = (title: string, small: string): Foot => ({ title, small, tone: won === null ? "plain" : won ? "you" : "them", face: won === false, controls: false });
    const match = won === null ? "A draw" : won ? "The match is yours" : `${this.rival} wins the match`;
    if (result?.left.length) return say(result.left.includes(seat) ? "You were gone too long" : `${this.rival} has gone`, match);
    if (table.blackTo === null) return say("Time", won === null ? "Level on points" : won ? "You win on points" : `${this.rival} wins on points`);
    const mine = table.call?.seat === seat;
    if (table.call?.what === "black-lost") return say(mine ? "Your black went down wrongly" : "Their black went down wrongly", match);
    return say(mine ? "You pot the black" : `${this.rival} pots the black`, match);
  }
}
