/** Trio live on the shared screens (docs/live/versus/trio.md). */
import { TRIO_FEATURE_NAMES, trioFailedFeatures } from "@/lib/duel/trio";
import type { VersusMoment, VersusSpec } from "../versus/spec";
import { trioLiveGame, trioLiveTurn, type TrioLiveState, type TrioNews } from "./game";
import { trioStill } from "./picture";
import { TrioLiveTable } from "./table";
import { TRIO_LIVE_TUNING } from "./tuning";

const { target, seconds } = TRIO_LIVE_TUNING;
type S = TrioLiveState;
/** Why three tiles are no trio: "Two alike in colour, one not". */
export const trioWhy = (tiles: readonly number[]): string => `Two alike in ${TRIO_FEATURE_NAMES[trioFailedFeatures(tiles)[0] as 0] ?? "shape"}, one not`;

function moments(was: S, now: S, rival: string): VersusMoment[] {
  const out: VersusMoment[] = [];
  for (const seat of [0, 1] as const) {
    const mine = seat === 0;
    const who = mine ? "You" : rival;
    const { take, wrong, late } = now.news[seat];
    if (take && take.t > was.tick && (!take.both || mine)) {
      const full = take.points > 1;
      out.push({
        tick: take.t, mine, stop: true, text: take.both ? "Dead heat on a trio" : `${who} took a trio${full ? ", for 2" : ""}`,
        ...(take.both ? { word: { tone: "plain" as const, text: "Dead heat", small: "It counts for both of you" } } : full ? { word: { tone: mine ? ("you" as const) : ("them" as const), text: mine ? "All different, +2" : `${rival}, +2`, ...(mine ? {} : { small: "All different" }) } } : {}),
      });
    }
    if (wrong && wrong.t > was.tick) out.push({ tick: wrong.t, mine: !mine, stop: false, text: `${who} claimed a wrong one`, ...(mine ? { word: { tone: "them" as const, text: wrong.cost ? "Not a trio, −1" : "Not a trio", small: trioWhy(wrong.tiles) } } : {}) });
    if (mine && late && late.t > was.tick) out.push({ tick: late.t, mine: false, stop: false, text: "You were just too late", word: { tone: "them", text: "Too late", small: `${rival} was there first` } });
  }
  return out.sort((a, b) => a.tick - b.tick);
}
function tally<K extends keyof TrioNews>(states: readonly S[], seat: 0 | 1, kind: K): NonNullable<TrioNews[K]>[] {
  const out: NonNullable<TrioNews[K]>[] = [];
  for (const s of states) {
    const n = s.news[seat][kind];
    if (n && n.t !== out.at(-1)?.t) out.push(n as NonNullable<TrioNews[K]>);
  }
  return out;
}

export const trioSpec: VersusSpec<S> = {
  type: "trio",
  game: trioLiveGame,
  seconds,
  target,
  shown: (points) => points,
  turn: trioLiveTurn,
  turns: false,
  table: (rival, sounds) => new TrioLiveTable(rival, sounds),
  widest: 0.86,
  still: { state: trioStill, caption: "One table for both of you. The first to claim a trio has it.", width: 390, height: 480, shownW: 270 },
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
  extra: "Next trio wins",
  stats: ({ states }) => {
    const row = (label: string, of: (seat: 0 | 1) => string | number) => ({ label, mine: String(of(0)), theirs: String(of(1)) });
    const takes = [tally(states, 0, "take"), tally(states, 1, "take")] as const;
    return [
      row("Trios", (seat) => takes[seat].length),
      row("All different", (seat) => takes[seat].filter((n) => n.points > 1).length),
      row("Wrong claims", (seat) => tally(states, seat, "wrong").length),
      row("Just too late", (seat) => tally(states, seat, "late").length),
    ];
  },
  scoreNote: `${target} points is 200`,
};
