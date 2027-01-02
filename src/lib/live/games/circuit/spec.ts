/** Circuit Duel live on the shared screens (docs/live/versus/circuit.md). */
import type { VersusMoment, VersusSpec } from "../versus/spec";
import { CIRCUIT_LIVE_TAP, circuitLiveGame, circuitLiveTurn, CL_BROKEN, CL_CLASH, CL_EDGE, CL_TRAPPED, CL_WIRE, clTurnCell, type CircuitLiveState, type ClNews } from "./game";
import { circuitStill } from "./picture";
import { CircuitTable } from "./table";
import { CIRCUIT_LIVE_TUNING } from "./tuning";

const { target, seconds } = CIRCUIT_LIVE_TUNING;
type S = CircuitLiveState;
const WHY: Readonly<Record<number, string>> = { [CL_EDGE]: "Off the board", [CL_BROKEN]: "Broken wire", [CL_WIRE]: "Into live wire", [CL_CLASH]: "Both on one tile", [CL_TRAPPED]: "Caught in a loop" };

function moments(was: S, now: S, rival: string): VersusMoment[] {
  const out: VersusMoment[] = [];
  for (const seat of [0, 1] as const) {
    const mine = seat === 0;
    const who = mine ? "You" : rival;
    const tone = mine ? ("you" as const) : ("them" as const);
    const { gold, loop, burn } = now.news[seat];
    if (gold && gold.t > was.tick) out.push({ tick: gold.t, mine, stop: true, text: `${who} took a terminal` });
    if (loop && loop.t > was.tick && loop.points > 0) {
      const small = loop.trapped ? "With their spark inside" : loop.held ? "Round live wire" : loop.golds ? "With a terminal inside" : null;
      out.push({ tick: loop.t, mine, stop: true, text: `${who} closed a loop for ${loop.points}`, word: { tone, text: mine ? `Loop, +${loop.points}` : `${rival}’s loop, +${loop.points}`, ...(mine && small ? { small } : {}) } });
    }
    if (burn && burn.t > was.tick) {
      out.push({ tick: burn.t, mine: !mine, stop: false, text: `${who} burnt out`, word: mine ? { tone: "them", text: "Burnt out", small: WHY[burn.why]! } : { tone: "you", text: `${rival} burnt out`, small: WHY[burn.why]! } });
    }
  }
  return out.sort((a, b) => a.tick - b.tick);
}
/** How often, and how much at most, something happened to a seat over the match. */
function tally<K extends keyof ClNews>(states: readonly S[], seat: 0 | 1, kind: K, worth: (n: NonNullable<ClNews[K]>) => number): number[] {
  const out: number[] = [];
  let last: ClNews[K] | null = null;
  for (const s of states) {
    const n = s.news[seat][kind];
    if (n && n.t !== last?.t) out.push(worth(n as NonNullable<ClNews[K]>));
    last = n;
  }
  return out;
}

export const circuitSpec: VersusSpec<S> = {
  type: "circuit",
  game: circuitLiveGame,
  seconds,
  target,
  shown: (points) => points,
  turn: circuitLiveTurn,
  turnInput: (k, [a = 0]) => (k === CIRCUIT_LIVE_TAP ? [clTurnCell(a)] : [a]),
  table: (rival, sounds) => new CircuitTable(rival, sounds),
  widest: 0.66,
  tvSideways: true,
  still: { state: circuitStill, caption: "Yours is the blue wire. Turn any tile, theirs as well.", width: 390, height: 772, shownW: 210 },
  moments,
  why({ final: [me, them], won, end }, rival, name) {
    const winner = won ? (name ?? "You") : rival;
    const [high, low] = [Math.max(me, them), Math.min(me, them)];
    if (won === null) return `Level on ${me} after ${seconds} seconds.`;
    const left = seconds - Math.ceil(end / 60);
    if (high >= target) return `${winner} got to ${target} points${left > 0 ? ` with ${left} ${left === 1 ? "second" : "seconds"} left` : ""}.`;
    return `${winner} led ${high}–${low} after ${seconds} seconds.`;
  },
  nearly: ([me, them]) => (target - me === 1 && me >= them ? "me" : target - them === 1 ? "them" : null),
  extra: "Next point wins",
  stats: ({ states }) => {
    const row = (label: string, of: (seat: 0 | 1) => number) => ({ label, mine: String(of(0)), theirs: String(of(1)) });
    const loops = (seat: 0 | 1) => tally(states, seat, "loop", (n) => n.points).filter((n) => n > 0);
    return [
      row("Terminals", (seat) => tally(states, seat, "gold", () => 1).length),
      row("Loops", (seat) => loops(seat).length),
      row("Biggest loop", (seat) => Math.max(0, ...loops(seat))),
      row("Burnt out", (seat) => tally(states, seat, "burn", () => 1).length),
    ];
  },
  scoreNote: `${target} points is 200`,
};
