/**
 * The line about you on the results screens (24 Dec 2026, the signed results mockups; presentation only). Every figure
 * comes from the rows the server's standings gave (scoring.ts, ranking.ts): places, totals or placing points, and the
 * times that broke a tie. Nothing here ranks, scores or picks a winner.
 */
import { ordinal } from "./ordinal";
import { placedOf, shownTotal } from "./resultPresentation";
import type { Standing } from "./scoring";
import { tieMarks } from "./tieDisplay";

export interface ResultsLine {
  /** "15 points behind Jo", "You lead Kit by 3", "Joint first". */
  headline: string;
  /** "4th place · Up 2 places", "One round left", "Level on 520 points"; null when there is nothing to add. */
  sub: string | null;
  /** Gold for your place, cyan for what is left to play. */
  tone: "you" | "live";
}

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const points = (n: number) => `${n} ${n === 1 ? "point" : "points"}`;

/** "Three rounds left", "One round left", or null after the last. */
export function roundsLeft(round: number, totalRounds: number): string | null {
  const left = totalRounds - round;
  if (left <= 0) return null;
  return `${WORDS[left] ?? left} ${left === 1 ? "round" : "rounds"} left`;
}

/** A gap in answer time to the millisecond, trailing zeroes dropped: "1.24 s", "0.001 s", "3 s". */
export function secondsGap(ms: number): string {
  return `${Number((Math.abs(Math.round(ms)) / 1000).toFixed(3))} s`;
}

/** "Up 2 places", "Down 1 place"; null in round one or when the place held. */
export function placesMoved(row: Pick<Standing, "position" | "previousPosition">): string | null {
  if (row.previousPosition === null || row.previousPosition === row.position) return null;
  const by = row.previousPosition - row.position;
  return `${by > 0 ? "Up" : "Down"} ${Math.abs(by)} ${Math.abs(by) === 1 ? "place" : "places"}`;
}

/** Past this many letters in the line the rival's name crowds it, so their place is written instead ("behind 3rd"). */
const HEADLINE_MAX = 26;
const withName = (line: (who: string) => string, name: string, place: string) => {
  const full = line(name);
  return full.length > HEADLINE_MAX ? line(place) : full;
};

/**
 * "0.4 s behind Jo" for a tie settled on time; "Behind Jo on score" for one a Placings room settles on the total score. That
 * gap was printed as "1 point behind 4th" over "Level on 10 points", which read as placing points (the room playthrough's
 * finding 8, Joe, 25 Dec 2026).
 */
function tieLine(mine: Standing, other: Standing, ahead: boolean): string {
  const rival = (who: string) => (ahead ? `ahead of ${who}` : `behind ${who}`);
  if (mine.points !== undefined && mine.total !== other.total) return withName((who) => `${ahead ? "Ahead of" : "Behind"} ${who} on score`, other.name, ordinal(other.position));
  return withName((who) => `${mine.answerMs !== other.answerMs ? secondsGap(mine.answerMs - other.answerMs) : "Just"} ${rival(who)}`, other.name, ordinal(other.position));
}

/** The standings' headline for this phone's player (null when they hold no row). */
export function standingsLine(rows: readonly Standing[], mySlot: number, round: number, totalRounds: number): ResultsLine | null {
  const mine = rows.find((r) => r.slot === mySlot);
  if (!mine) return null;
  const order = [...rows].sort((a, b) => a.position - b.position || a.slot - b.slot);
  const mark = tieMarks(rows.map(placedOf)).get(mySlot);
  const level = `Level on ${points(shownTotal(mine))}`;
  const left = roundsLeft(round, totalRounds);
  if (mine.position === 1) {
    if (mark?.shared) return { headline: "Joint first", sub: level, tone: "you" };
    const next = order.find((r) => r.position > 1);
    if (!next) return { headline: "You lead", sub: left, tone: "live" };
    const gap = shownTotal(mine) - shownTotal(next);
    if (gap > 0) return { headline: withName((who) => `You lead ${who} by ${gap}`, next.name, ordinal(next.position)), sub: left, tone: "live" };
    return { headline: tieLine(mine, next, true), sub: level, tone: "you" };
  }
  // The next place up (its first seat when several share it).
  const above = order.filter((r) => r.position < mine.position);
  const target = above.filter((r) => r.position === Math.max(...above.map((x) => x.position)))[0]!;
  const gap = shownTotal(target) - shownTotal(mine);
  if (gap > 0) {
    const moved = placesMoved(mine);
    const place = mark?.shared ? `Joint ${ordinal(mine.position)}` : ordinal(mine.position);
    return {
      headline: withName((who) => `${points(gap)} behind ${who}`, target.name, ordinal(target.position)),
      sub: moved ? `${place} place · ${moved}` : `${place} of ${rows.length}`,
      tone: "you",
    };
  }
  return { headline: tieLine(mine, target, false), sub: level, tone: "you" };
}

/** Two players between rounds: "All square", "4 behind Maya", "You lead Maya by 4". */
export function duelLine(mine: Standing, other: Standing, round: number, totalRounds: number): ResultsLine {
  const gap = shownTotal(mine) - shownTotal(other);
  if (gap === 0 && mine.position !== other.position) {
    // Level on the shown figure, the place settled on time (or on score, in a Placings room), as the bigger rooms say it.
    return { headline: tieLine(mine, other, mine.position < other.position), sub: `Level on ${points(shownTotal(mine))}`, tone: "you" };
  }
  const headline =
    gap === 0 ? "All square" : gap > 0 ? withName((who) => `You lead ${who} by ${gap}`, other.name, "2nd") : withName((who) => `${points(-gap)} behind ${who}`, other.name, "1st");
  return { headline, sub: roundsLeft(round, totalRounds), tone: "live" };
}

/** A row's small line: how a tie on the shown figure was settled ("Faster", "More points") or shared ("Joint first"). */
export function tieWord(row: Standing, rows: readonly Standing[]): string | null {
  const mark = tieMarks(rows.map(placedOf)).get(row.slot);
  if (!mark?.note) return null;
  if (mark.shared) return `Joint ${row.position === 1 ? "first" : ordinal(row.position)}`;
  const level = rows.filter((r) => shownTotal(r) === shownTotal(row));
  const first = row.position === Math.min(...level.map((r) => r.position));
  const onScore = row.points !== undefined && level.some((r) => r.total !== row.total);
  return onScore ? (first ? "Higher score" : "Lower score") : first ? "Faster" : "Slower";
}

/** The slots with the round's best score (all of them when level; none when nobody scored). */
export function bestOfRound(rows: readonly Pick<Standing, "slot" | "roundScore">[]): ReadonlySet<number> {
  const best = Math.max(0, ...rows.map((r) => r.roundScore));
  return new Set(best > 0 ? rows.filter((r) => r.roundScore === best).map((r) => r.slot) : []);
}

/**
 * The two-player finish: "Maya wins by 3" / "3 behind Maya", a completed tie "A draw", a win on the tie-break "Faster".
 * The places are the outcome's; a game a player left says so in its own note.
 */
export function finishLine(rows: readonly Standing[], mine: Standing, left: boolean): { headline: string; sub: string | null; ties: ReadonlyMap<number, string> } {
  const [first, second] = [rows[0]!, rows[1]!];
  const gap = shownTotal(first) - shownTotal(second);
  const winner = first === mine ? "You win" : `${first.name} wins`;
  if (first.position === second.position) return { headline: `Level on ${points(shownTotal(first))}`, sub: "Joint first", ties: new Map(rows.map((r) => [r.slot, "Joint first"])) };
  if (left) return { headline: winner, sub: null, ties: new Map() };
  if (gap <= 0) {
    // Level on the shown figure: a Placings room falls back to the score, then (as every room) the time.
    const onScore = first.points !== undefined && first.total !== second.total;
    return { headline: `${winner} on ${onScore ? "score" : "time"}`, sub: `Level on ${points(shownTotal(first))}`, ties: new Map([[first.slot, onScore ? "Higher score" : "Faster"], [second.slot, onScore ? "Lower score" : "Slower"]]) };
  }
  return { headline: `${winner} by ${gap}`, sub: first === mine ? `${gap} ahead of ${second.name}` : `${gap} behind ${first.name}`, ties: new Map() };
}
