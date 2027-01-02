/** Common Ground live on the shared screens (docs/live/versus/common.md). */
import { commonGroundGlyphName } from "@/lib/duel/commonGroundSymbols";
import type { VersusMoment, VersusSpec } from "../versus/spec";
import { commonLiveGame, commonLiveTurn, type CommonLiveState, type CommonNews } from "./game";
import { commonStill } from "./picture";
import { CommonTable } from "./table";
import { COMMON_LIVE_TUNING } from "./tuning";

const { target, seconds } = COMMON_LIVE_TUNING;
type S = CommonLiveState;
const the = (pic: number) => `the ${commonGroundGlyphName(pic).toLowerCase()}`;

function moments(was: S, now: S, rival: string): VersusMoment[] {
  const out: VersusMoment[] = [];
  for (const seat of [0, 1] as const) {
    const mine = seat === 0;
    const who = mine ? "You" : rival;
    const { take, wrong, late } = now.news[seat];
    if (take && take.t > was.tick && (!take.both || mine)) {
      const gold = take.points > 1;
      out.push({
        tick: take.t, mine, stop: true, text: take.both ? `Dead heat on ${the(take.pic)}` : `${who} found ${the(take.pic)}${gold ? ", for 2" : ""}`,
        ...(take.both ? { word: { tone: "plain" as const, text: "Dead heat", small: "It counts for both of you" } } : gold ? { word: { tone: mine ? ("you" as const) : ("them" as const), text: mine ? "Gold card, +2" : `${rival} took the gold` } } : {}),
      });
    }
    if (wrong && wrong.t > was.tick) out.push({ tick: wrong.t, mine: !mine, stop: false, text: `${who} tapped a wrong one`, ...(mine ? { word: { tone: "them" as const, text: wrong.cost ? "Wrong one, −1" : "Wrong one", small: "It isn’t on any card" } } : {}) });
    if (mine && late && late.t > was.tick) out.push({ tick: late.t, mine: false, stop: false, text: "You were just too late", word: { tone: "them", text: "Too late", small: `${rival} was there first` } });
  }
  return out.sort((a, b) => a.tick - b.tick);
}
function tally<K extends keyof CommonNews>(states: readonly S[], seat: 0 | 1, kind: K): NonNullable<CommonNews[K]>[] {
  const out: NonNullable<CommonNews[K]>[] = [];
  for (const s of states) {
    const n = s.news[seat][kind];
    if (n && n.t !== out.at(-1)?.t) out.push(n as NonNullable<CommonNews[K]>);
  }
  return out;
}

export const commonSpec: VersusSpec<S> = {
  type: "commonground",
  game: commonLiveGame,
  seconds,
  target,
  shown: (points) => points,
  turn: commonLiveTurn,
  turns: false,
  table: (rival, sounds) => new CommonTable(rival, sounds),
  widest: 0.8,
  still: { state: commonStill, caption: "Each small card shares one picture with the big one.", width: 390, height: 480, shownW: 270 },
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
  extra: "Next card wins",
  stats: ({ states }) => {
    const row = (label: string, of: (seat: 0 | 1) => string | number) => ({ label, mine: String(of(0)), theirs: String(of(1)) });
    const takes = [tally(states, 0, "take"), tally(states, 1, "take")] as const;
    return [
      row("Cards found", (seat) => takes[seat].length),
      row("Gold cards", (seat) => takes[seat].filter((n) => n.points > 1).length),
      row("Wrong taps", (seat) => tally(states, seat, "wrong").length),
      row("Just too late", (seat) => tally(states, seat, "late").length),
    ];
  },
  scoreNote: `${target} points is 200`,
};
