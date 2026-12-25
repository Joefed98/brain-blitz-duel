/**
 * The career page and the match report (25 Dec 2026; docs/rated/career.md): what the phone gets, and the words and
 * shapes drawn from it. Pure: no server, no React. Nothing here works out a rating or a score: every number comes from
 * the server's stored matches, and one that isn't stored is null.
 */
import type { NameplatePlayer } from "@/design/identity/nameplate";
import type { PlacementStatus, RatedCategory, TierView } from "@/lib/data/ratings";
import { isRegisteredType } from "@/lib/duel/arcadeGroups";
import { puzzleDef } from "@/lib/duel/catalogue";
import type { PuzzleType } from "@/lib/duel/types";

import type { RatedGame, RatedResult } from "./backend";
import { TIER_DEFS } from "./tiers";

/** The newest matches the page lists. */
export const CAREER_MATCHES = 75;
/** The rows an overview shows before its "All". */
export const CAREER_RECENT = 5;
export const CAREER_BEST = 4;

export interface CareerMatch {
  id: string;
  atMs: number;
  result: "win" | "loss" | "draw";
  /** Who it was against (a 1v1); null for 4 and 8 players. */
  them: NameplatePlayer | null;
  /** 4 or 8, and the place taken; null for a 1v1. */
  players: number | null;
  place: number | null;
  /** Against a recorded run. */
  recorded: boolean;
  /** Games won and lost; null when a level game's winner isn't held any more. */
  score: { mine: number; theirs: number } | null;
  /** What it did to the Joulz Rating, in whole points; null in placement. */
  change: number | null;
  /** Its report can be opened. */
  report: boolean;
}

export interface CareerRival {
  /** Their public id when their career may be opened. */
  playerId: string | null;
  them: NameplatePlayer;
  wins: number;
  losses: number;
  played: number;
  latest: ("win" | "loss" | "draw")[];
}

export interface CareerCategory {
  category: RatedCategory;
  rating: number;
}

export interface MyCareer {
  kind: "mine";
  season: string | null;
  colour: number | null;
  placement: PlacementStatus;
  rating: number | null;
  tier: TierView | null;
  peak: number | null;
  week: number | null;
  played: number;
  wins: number;
  listed: number;
  points: number[];
  matches: CareerMatch[];
  categories: CareerCategory[];
  best: { type: string; score: number }[];
  rivals: CareerRival[];
}

/** Another player: what their card, their rating and the boards already show anyone, and the caller's own record with them. */
export interface TheirCareer {
  kind: "theirs";
  playerId: string;
  them: NameplatePlayer;
  rating: number | null;
  tier: TierView | null;
  puzzles: number | null;
  arcade: number | null;
  categories: CareerCategory[];
  /** The caller's own colour and matches against them. */
  colour: number | null;
  met: CareerRival | null;
}

export type Career = MyCareer | TheirCareer;
/** `unavailable`: no such player, a block either way, or a player hidden outside their rooms: always the same answer. */
export type CareerAnswer = { ok: true; career: Career } | { ok: false; reason: "unavailable" | "busy" | "error" };

/* ------------------------------------------------------------------ words */

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"] as const;
export const countWord = (n: number): string => COUNT[n] ?? String(n);

/** "You won the last two", "They won the last one", "You drew the last one". */
export function lastRunLine(latest: readonly ("win" | "loss" | "draw")[]): string {
  const first = latest[0];
  if (!first) return "";
  let n = 0;
  while (latest[n] === first) n++;
  return `${first === "win" ? "You won" : first === "loss" ? "They won" : "You drew"} the last ${countWord(n)}`;
}

/** "Today", "Yesterday", "3 days ago", "Last week", "3 Dec", on the UK day. */
export function whenLine(atMs: number, nowMs: number): string {
  const day = (ms: number) => new Date(ms).toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const days = Math.round((Date.parse(day(nowMs)) - Date.parse(day(atMs))) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 14) return "Last week";
  const sameYear = day(atMs).slice(0, 4) === day(nowMs).slice(0, 4);
  return new Date(atMs).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

export const placeText = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
export const winRate = (wins: number, played: number): string => (played ? `${Math.round((wins * 100) / played)}%` : "–");

/** "3 more matches to your rating" and the line under it. */
export function placementLines(p: Pick<PlacementStatus, "played" | "of">): { title: string; body: string } {
  const left = Math.max(1, p.of - p.played);
  const last = p.of === 3 ? "third" : "fifth";
  return {
    title: `${left} more ${left === 1 ? "match" : "matches"} to your rating`,
    body: p.played
      ? `You’ve played ${p.played} of ${p.of}. Your rating, tier and chart all start after the ${last}.`
      : `Play ${p.of} ranked matches. Your rating, tier and chart all start after the ${last}.`,
  };
}

/* ------------------------------------------------------------------ the line */

export interface CareerLine {
  points: { x: number; y: number; rating: number }[];
  path: string;
  area: string;
  /** The tier divisions the line crosses or nears. */
  steps: { y: number; label: string }[];
  /** The peak's index; null when the last point is the peak (its dot is the end's). */
  peak: number | null;
}

/** The stored ratings as a line `w` by `h` (the right 56 are the labels'). One stored rating is one point: no line. */
export function careerLine(ratings: readonly number[], w: number, h: number): CareerLine {
  const all = ratings.map(Math.round);
  if (!all.length) return { points: [], path: "", area: "", steps: [], peak: null };
  // Room round the line, and never so close in that one match looks like a cliff.
  const min = Math.min(...all);
  const max = Math.max(...all);
  const spare = Math.max(30, (200 - (max - min)) / 2);
  const lo = min - spare;
  const hi = max + spare;
  const y = (r: number) => h - 6 - ((r - lo) / (hi - lo)) * (h - 14);
  const x = (i: number) => (all.length === 1 ? w - 62 : 4 + (i / (all.length - 1)) * (w - 66));
  const points = all.map((rating, i) => ({ x: x(i), y: y(rating), rating }));
  const path = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
  const steps: CareerLine["steps"] = [];
  for (const def of TIER_DEFS)
    def.at.forEach((at, i) => {
      if (at > lo && at < hi) steps.push({ y: y(at), label: `${def.name} ${["III", "II", "I"][i]!}` });
    });
  // Labels never touch: past four, tiers only; then any closer than 14 to the one before goes.
  const shown = (steps.length > 4 ? steps.filter((s) => s.label.endsWith(" III")) : steps).filter((s, i, a) => i === 0 || a[i - 1]!.y - s.y >= 14);
  const top = all.lastIndexOf(max);
  const last = points[points.length - 1]!;
  return {
    points,
    path,
    area: points.length > 1 ? `${path}L${last.x.toFixed(1)} ${h}L${points[0]!.x.toFixed(1)} ${h}Z` : "",
    steps: shown,
    peak: top === all.length - 1 ? null : top,
  };
}

/* ------------------------------------------------------------------ the report */

const wonBy = (g: RatedGame) => (g.winner ? g.winner === "me" : g.myScore > g.theirScore);
const lostBy = (g: RatedGame) => (g.winner ? g.winner === "them" : g.myScore < g.theirScore);
export const gameOutcome = (g: RatedGame): "won" | "lost" | "level" => (wonBy(g) ? "won" : lostBy(g) ? "lost" : "level");

/** "0:41". */
export const clockText = (ms: number): string => `${Math.floor(Math.round(ms / 1000) / 60)}:${String(Math.round(ms / 1000) % 60).padStart(2, "0")}`;

/** Games that end when they are solved, and the score a finish starts at (docs/scoring-standard.md). */
const SOLVED = new Set(["word", "number", "pattern", "logic"]);
const FINISH = 150;
function solvedIn(g: RatedGame): string | null {
  if (!g.myTimeMs || g.myScore < FINISH) return null;
  return isRegisteredType(g.type) && SOLVED.has(puzzleDef(g.type as PuzzleType).category) ? clockText(g.myTimeMs) : null;
}

/**
 * The best moment, from the stored games alone: in a match you won, the game that won it; otherwise the game you won by
 * most. Null with no game won.
 */
export function bestMoment(r: Pick<RatedResult, "games" | "outcome" | "myGames" | "theirGames"> & { match: { bestOf: number }; ending?: unknown }): { type: string; line: string } | null {
  const mine = r.games.flatMap((g, i) => (wonBy(g) ? [i] : []));
  if (!mine.length) return null;
  const by = (i: number) => r.games[i]!.myScore - r.games[i]!.theirScore;
  const need = Math.floor(r.match.bestOf / 2) + 1;
  const decided = r.outcome === "won" && !r.ending && r.myGames >= need;
  const at = decided ? mine[mine.length - 1]! : mine.reduce((a, b) => (by(b) > by(a) ? b : a));
  const g = r.games[at]!;
  const solved = solvedIn(g);
  const margin = by(at) > 0 ? ` by ${by(at)}` : "";
  // After this game the match was level with one to play: it forced the decider.
  const before = r.games.slice(0, at + 1);
  const forced = !decided && at === r.match.bestOf - 2 && r.games.length === r.match.bestOf && before.filter(wonBy).length === before.filter(lostBy).length;
  const end = decided ? `to win it${margin}` : forced ? `to force a ${ORDINAL[r.match.bestOf] ?? "deciding"} game` : "";
  if (solved) return { type: g.type, line: `solved in ${solved}${decided ? ` ${end}` : ` and won${margin}${end ? ` ${end}` : ""}`}` };
  if (decided) return { type: g.type, line: `won${margin} to win the match` };
  return { type: g.type, line: `won${margin}${end ? ` ${end}` : ""}` };
}
const ORDINAL: Record<number, string> = { 3: "third", 5: "fifth", 7: "seventh" };
