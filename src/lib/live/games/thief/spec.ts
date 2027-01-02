/** Word Thief live on the shared screens (docs/live/versus/thief.md). */
import type { VersusMoment, VersusSpec } from "../versus/spec";
import { thiefLiveGame, thiefLiveTurn, type ThiefLiveState, type ThiefNews } from "./game";
import { thiefStill } from "./picture";
import { ThiefTable } from "./table";
import { THIEF_LIVE_TUNING } from "./tuning";

const { target, seconds } = THIEF_LIVE_TUNING;
type S = ThiefLiveState;

function moments(was: S, now: S, rival: string): VersusMoment[] {
  const out: VersusMoment[] = [];
  for (const seat of [0, 1] as const) {
    const mine = seat === 0;
    const who = mine ? "You" : rival;
    const { made, bad, late } = now.news[seat];
    if (made && made.t > was.tick) {
      const { of, w } = made;
      const stolen = of && of.by !== seat + 1;
      const text = !of ? `${who} made ${w}` : stolen ? `${who} stole ${of.w} for ${w}` : `${who} grew ${of.w} to ${w}`;
      out.push({ tick: made.t, mine, stop: true, text, ...(stolen ? { word: { tone: mine ? ("you" as const) : ("them" as const), text: mine ? `${of.w} is yours` : `${rival} stole ${of.w}`, small: `Now it is ${w}` } } : {}) });
    }
    if (bad && bad.t > was.tick) out.push({ tick: bad.t, mine: !mine, stop: false, text: `${who} tried ${bad.w}` });
    if (mine && late && late.t > was.tick) out.push({ tick: late.t, mine: false, stop: false, text: `You were just too late for ${late.w}` });
  }
  return out.sort((a, b) => a.tick - b.tick);
}
function made(states: readonly S[], seat: 0 | 1): NonNullable<ThiefNews["made"]>[] {
  const out: NonNullable<ThiefNews["made"]>[] = [];
  for (const s of states) {
    const n = s.news[seat].made;
    if (n && n.t !== out.at(-1)?.t) out.push(n);
  }
  return out;
}

export const thiefSpec: VersusSpec<S> = {
  type: "wordthief",
  game: thiefLiveGame,
  seconds,
  target,
  shown: (points) => points,
  turn: thiefLiveTurn,
  table: (rival, sounds) => new ThiefTable(rival, sounds),
  widest: 0.72,
  still: { state: thiefStill, caption: "Use all of a word and one letter more, mixed up, and it is yours.", width: 390, height: 500, shownW: 270 },
  moments,
  why({ final: [me, them], won, end }, rival, name) {
    const winner = won ? (name ?? "You") : rival;
    const [high, low] = [Math.max(me, them), Math.min(me, them)];
    if (won === null) return `Level on ${me} after ${seconds} seconds.`;
    const left = seconds - Math.ceil(end / 60);
    if (high >= target) return `${winner} got to ${target} points${left > 0 ? ` with ${left} ${left === 1 ? "second" : "seconds"} left` : ""}.`;
    return `${winner} led ${high}–${low} after ${seconds} seconds.`;
  },
  nearly: ([me, them]) => (target - me <= 2 && me >= them ? "me" : target - them <= 2 ? "them" : null),
  extra: "First ahead wins",
  stats: ({ states }) => {
    const row = (label: string, of: (seat: 0 | 1) => string | number) => ({ label, mine: String(of(0)), theirs: String(of(1)) });
    const all = [made(states, 0), made(states, 1)] as const;
    const best = (seat: 0 | 1) => all[seat].reduce((a, n) => (n.w.length > a.length ? n.w : a), "") || "None";
    return [
      row("Words made", (seat) => all[seat].length),
      row("Stolen", (seat) => all[seat].filter((n) => n.of && n.of.by !== seat + 1).length),
      row("Longest", best),
      row("Left at the end", (seat) => states.at(-1)!.words.filter((w) => w.by === seat + 1).length),
    ];
  },
  scoreNote: `${target} points is 200`,
  // Each box of words says whose it is, and both players see all of them.
  turns: false,
};
