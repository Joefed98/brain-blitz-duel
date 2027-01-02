/** A stored match of The Storm live, read back for its result, its replay and the TV: every state, every moment worth showing, and what to say of it. */
import { stormIsOut, stormSeconds, stormSurvived, STORM_THREE_TICKS } from "@/lib/arcade/storm";
import { liveScores, type LiveFieldExtra } from "../../field/round";
import { replayFieldRecord } from "../../field/record";
import { inStrikesWay, stormLiveGame, stormLiveSwap, type StormLiveState } from "./game";

/** `gold`: a cell from a strike's way was taken. `sent` and `off`: what it did. `landed`: strikes came down. `hit`: by the storm; `struck`: by the other's lightning. `out`: of this storm. */
export type StormMark = { tick: number; mine: boolean; kind: "gold" | "sent" | "off" | "landed" | "hit" | "struck" | "out"; n: number };
export interface StormMatch {
  /** One a tick, this player first. */
  states: StormLiveState[];
  marks: StormMark[];
  end: number;
  final: readonly [number, number];
  won: boolean | null;
  scores: readonly [number, number];
  left: "me" | "them" | "both" | null;
}

/** What happened to a seat between two ticks. */
export function marksOf(was: StormLiveState, now: StormLiveState): StormMark[] {
  const out: StormMark[] = [];
  now.seats.forEach((b, i) => {
    const a = was.seats[i]!;
    const mark = (kind: StormMark["kind"], n: number): void => void (n > 0 && out.push({ tick: now.tick, mine: i === 0, kind, n }));
    const took = b.run.got & ~a.run.got;
    mark("gold", b.run.plan.cells.filter((_, c) => inStrikesWay(c) && took & (1 << c)).length);
    mark("off", b.lane.answered - a.lane.answered);
    mark("sent", b.lane.sent - a.lane.sent);
    mark("landed", b.lane.landed - a.lane.landed);
    const struck = b.struck - a.struck;
    mark("struck", struck);
    mark("hit", b.run.hits - a.run.hits - struck);
    mark("out", (stormIsOut(b.run) && !stormIsOut(a.run)) || (b.run.ended === 2 && a.run.ended === 0) ? 1 : 0);
  });
  return out;
}

export function stormMatchOf(seed: number, live: LiveFieldExtra, record: string): StormMatch {
  const game = stormLiveGame;
  const { logs } = replayFieldRecord(game, seed, live.setup, record);
  const byTick = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  const mine = (s: StormLiveState): StormLiveState => (live.seat === 1 ? stormLiveSwap(s) : s);
  let s = game.init(seed, live.setup);
  const states = [mine(s)];
  const marks: StormMark[] = [];
  while (s.tick < live.endTick && !game.isOver(s)) {
    const t = s.tick + 1;
    s = game.step(s, byTick.map((m) => m.get(t) ?? null));
    const now = mine(s);
    marks.push(...marksOf(states[states.length - 1]!, now));
    states.push(now);
  }
  const [me, them] = [live.seat, 1 - live.seat];
  const scores = liveScores(game, live);
  return {
    states, marks, end: live.endTick, final: [live.points[me]!, live.points[them]!], won: live.winner === null ? null : live.winner === me, scores: [scores[me]!, scores[them]!],
    left: live.left.length > 1 ? "both" : live.left.length ? (live.left[0] === me ? "me" : "them") : null,
  };
}

const total = (marks: readonly StormMark[], mine: boolean, kind: StormMark["kind"]): number => marks.reduce((n, m) => n + (m.mine === mine && m.kind === kind ? m.n : 0), 0);
const storms = (n: number): string => (n === 3 ? "all three storms" : n === 2 ? "two storms" : n === 1 ? "one storm" : "no storm");

/** One line on how it was won, from the match itself. */
export function stormWhy({ states, marks, final, won, left }: Pick<StormMatch, "states" | "marks" | "final" | "won" | "left">, rival: string): string {
  if (left === "them") return `${rival} was gone for ten seconds, so the game is yours.`;
  if (left === "me") return `You were gone for ten seconds, so the game goes to ${rival}.`;
  if (won === null) return "The same points, and the same time in the storms.";
  const last = states[states.length - 1]!.seats;
  const lasted = last.map((s) => stormSurvived(s.run));
  const [top, low] = won ? [0, 1] : [1, 0];
  if (final[0] === final[1]) return `Level on points, and ${stormSeconds(lasted[top]! - lasted[low]!)} longer in the storms.`;
  const outlasted = last.map((s) => (s.run.lived ?? []).filter((t) => t >= STORM_THREE_TICKS).length);
  if (outlasted[top]! > outlasted[low]!) return `Outlasted ${storms(outlasted[top]!)}, to ${outlasted[low] ? storms(outlasted[low]!) : "none"}.`;
  const struck = total(marks, !won, "struck");
  if (struck && last[low]!.run.hits === struck) return struck === 1 ? "One strike that was sent made the difference." : "Strikes that were sent made the difference.";
  const gold = last.map((s) => s.run.cells);
  if (gold[top]! > gold[low]!) return `${gold[top]} gold to ${gold[low]}.`;
  if (!last[top]!.run.hits) return "Not hit once.";
  return `${stormSeconds(lasted[top]! - lasted[low]!)} longer in the storms.`;
}

/** What each side sent, for the chart's words. */
export const sentBy = (marks: readonly StormMark[], mine: boolean): number => total(marks, mine, "sent");

/** The moments the replay's buttons go to, oldest first: a hit, a volley or somebody out, one for what happens together. */
export function keyMoments({ marks }: Pick<StormMatch, "marks">): StormMark[] {
  const rank = { out: 3, struck: 2, hit: 1, landed: 0 } as Record<StormMark["kind"], number>;
  const out: StormMark[] = [];
  for (const m of marks) {
    if (!(m.kind in rank)) continue;
    const last = out[out.length - 1];
    if (last && m.tick - last.tick < 30) {
      if (rank[m.kind] > rank[last.kind]) out[out.length - 1] = m;
    } else out.push(m);
  }
  return out;
}

const NAMES = ["first", "second", "third"];
export function momentWords(match: Pick<StormMatch, "marks">, tick: number, rival: string): string {
  const at = keyMoments(match).filter((m) => m.tick <= tick).pop();
  const storm = `The ${NAMES[Math.min(2, Math.floor(tick / STORM_THREE_TICKS))]} storm`;
  if (!at || tick - at.tick > 240) return storm;
  const who = at.mine ? "You’re" : `${rival}’s`;
  if (at.kind === "out") return `${who} out`;
  if (at.kind === "struck") return at.mine ? `${rival}’s lightning hits you` : `You hit ${rival}`;
  if (at.kind === "hit") return `${who} hit`;
  return at.mine ? `${rival}’s lightning lands` : "Your lightning lands";
}
