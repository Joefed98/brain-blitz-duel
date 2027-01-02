/** The Divide live on the shared screens (docs/live/versus/divide.md). */
import type { VersusMoment, VersusSpec } from "../versus/spec";
import { DIVIDE_LIVE_H, DIVIDE_LIVE_W, divideLiveGame, divideLiveTurn, divideLiveTurnDir, type DivideLiveState } from "./game";
import { divideStill } from "./picture";
import { divideShare } from "./share";
import { DivideTable } from "./table";
import { DIVIDE_LIVE_TUNING } from "./tuning";

const { target, seconds, beacon } = DIVIDE_LIVE_TUNING;
const most = (s: DivideLiveState) => s.held.filter((h) => h === 1).length;
const theirs = (s: DivideLiveState) => s.held.filter((h) => h === 2).length;

function moments(was: DivideLiveState, now: DivideLiveState, rival: string): VersusMoment[] {
  const out: VersusMoment[] = [];
  for (const seat of [0, 1] as const) {
    const mine = seat === 0;
    const { claim, caught } = now.news[seat];
    if (claim && claim.t > was.tick) {
      const share = divideShare(claim.n);
      const stolen = divideShare(claim.stolen);
      out.push({
        tick: claim.t, mine, stop: share >= 3, text: mine ? `You claimed ${share}%` : `${rival} claimed ${share}%`,
        ...(stolen > 0 ? { word: mine ? { tone: "you" as const, text: `You took ${stolen}% of theirs` } : { tone: "them" as const, text: `${rival} took ${stolen}% of yours` } } : {}),
      });
    }
    if (caught && caught.t > was.tick) {
      const text = caught.by === 2 ? (mine ? "A spark burnt your wire" : `A spark burnt ${rival}’s wire`) : mine ? `${rival} cut your wire` : `You cut ${rival}’s wire`;
      out.push({ tick: caught.t, mine: !mine, stop: caught.by < 2, text, word: { tone: mine ? "them" : "you", text } });
    }
  }
  if (now.p[0].fire && !was.p[0].fire) out.push({ tick: now.tick, mine: false, stop: false, text: "Your wire was lit", word: { tone: "them", text: "Your wire’s alight", small: "Get home" } });
  return out.sort((a, b) => a.tick - b.tick);
}

export const divideSpec: VersusSpec<DivideLiveState> = {
  type: "divide",
  game: divideLiveGame,
  seconds,
  target,
  shown: divideShare,
  unit: "%",
  turn: divideLiveTurn,
  turnInput: (_k, [a = 0]) => [divideLiveTurnDir(a)],
  table: (rival, sounds) => new DivideTable(rival, sounds),
  widest: 0.62,
  tvSideways: true,
  still: { state: divideStill, caption: "You claim from the bottom, they claim from the top.", width: DIVIDE_LIVE_W, height: DIVIDE_LIVE_H, shownW: 210 },
  moments,
  why({ final: [me, them], won, end }, rival, name) {
    const winner = won ? (name ?? "You") : rival;
    const reached = Math.max(me, them) >= target;
    const by = Math.abs(me - them);
    if (won === null) return "Level on land to the square.";
    const left = seconds - Math.ceil(end / 60);
    if (reached) return `${winner} claimed ${divideShare(Math.max(me, them))}% of the field${left > 0 ? ` with ${left} ${left === 1 ? "second" : "seconds"} left` : ""}.`;
    return `${winner} held the most land after ${seconds} seconds, by ${by} ${by === 1 ? "square" : "squares"}.`;
  },
  nearly: ([me, them]) => (target - me <= 35 && me >= them ? "me" : target - them <= 35 ? "them" : null),
  extra: "Next claim wins",
  stats: ({ states, moments: all, final }) => {
    const end = states[states.length - 1]!;
    const biggest = (mine: boolean) => Math.max(0, ...all.filter((m) => m.mine === mine).map((m) => Number(/claimed (\d+)%/.exec(m.text)?.[1] ?? 0)));
    return [
      { label: "Land", mine: String(final[0] - beacon * most(end)), theirs: String(final[1] - beacon * theirs(end)) },
      { label: `Beacons, ${beacon} each`, mine: String(most(end)), theirs: String(theirs(end)) },
      { label: "Biggest claim", mine: `${biggest(true)}%`, theirs: `${biggest(false)}%` },
      { label: "Wires cut", mine: String(end.cuts[0]), theirs: String(end.cuts[1]) },
    ];
  },
  scoreNote: `${divideShare(target)}% of the field is 200`,
};
