/**
 * Ranked story (30 Dec 2026; docs/rated/story.md; Joe's signed final set, PR 1010): rivals, mastery, seasons and best
 * moments, as the phone gets them, and the words and shapes drawn from them. Pure: no server, no React. Every number
 * comes from stored matches; a part with nothing stored behind it is null or left out, never made up.
 */
import type { NameplatePlayer } from "@/design/identity/nameplate";
import type { TierId, TierView } from "@/lib/data/ratings";
import type { MomentKind, StoryResult } from "@/lib/data/story.server";
import { isRegisteredType } from "@/lib/duel/arcadeGroups";
import { puzzleDef, puzzleName } from "@/lib/duel/catalogue";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import type { Json } from "@/lib/replay/replay.server";

import type { RatedGame, RatedResult } from "./backend";
import { clockText, countWord, gameOutcome, placeText } from "./career";
import { TIER_NAME, tierFromRating } from "./tiers";
import { ratingText } from "./tierDisplay";

export type { MomentKind, StoryResult };

/** How many Ranked meetings make a rival (Joe, 30 Dec 2026). Friendly challenges never count. */
export const RIVAL_MEETINGS = 3;
/** Scores an average needs, and the scores it is of. */
export const AVERAGE_FROM = 5;
export const AVERAGE_OF = 10;
/** A "Top N%" and "above N% of players" are shown from this many players (Joe, 30 Dec 2026). */
export const ENOUGH_PLAYERS = 100;
/** The score every star asks for, and the Ranked wins at it that make a Master. */
export const STAR_SCORE = 175;
export const MASTER_WINS = 3;

export const gameName = (type: string): string => puzzleName(type as PuzzleType);
const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/* ------------------------------------------------------------------ rivals */

export interface Tally {
  wins: number;
  losses: number;
}
export interface RivalRecord extends Tally {
  /** Their public id when their career may be opened. */
  playerId: string | null;
  them: NameplatePlayer;
  me: NameplatePlayer;
  played: number;
  /** The newest first. */
  latest: StoryResult[];
  seasons: (Tally & { name: string })[];
  /** The games each has won more of, the widest first. */
  mine: (Tally & { type: string })[];
  theirs: (Tally & { type: string })[];
}

/** "You lead 13–9", "They lead 9–6", "Level at 4–4": your number always comes first in it. */
export const leadText = ({ wins, losses }: Tally): string => (wins === losses ? `Level at ${wins}–${losses}` : `${wins > losses ? "You lead" : "You trail"} ${wins}–${losses}`);
/** "You lead by three", "You’re one behind", "All square". */
export function gapText({ wins, losses }: Tally): string {
  const gap = Math.abs(wins - losses);
  return gap === 0 ? "All square" : wins > losses ? `You lead by ${countWord(gap)}` : `You’re ${countWord(gap)} behind`;
}

/**
 * The game that swung a match: the last one when the match went to it, else the one its winner won by most. Null for a
 * match a player left, a draw, or one with no game won by its winner.
 */
export function swingOf(r: Pick<RatedResult, "games" | "outcome" | "myGames" | "theirGames" | "ending"> & { match: { bestOf: number } }): number | null {
  if (r.ending || r.outcome === "drawn") return null;
  const side = r.outcome === "won" ? "won" : "lost";
  const by = (g: RatedGame) => Math.abs(g.myScore - g.theirScore);
  const theirs = r.games.flatMap((g, i) => (gameOutcome(g) === side ? [i] : []));
  if (!theirs.length) return null;
  const last = r.games.length - 1;
  if (wentToTheLast(r) && theirs.includes(last)) return last;
  return theirs.reduce((a, b) => (by(r.games[b]!) >= by(r.games[a]!) ? b : a));
}
const wentToTheLast = (r: Pick<RatedResult, "games" | "myGames" | "theirGames">): boolean => r.games.length >= 3 && Math.abs(r.myGames - r.theirGames) === 1;

/** "Level at 1–1, then you won the last game 200–188." */
export function swingLine(r: Parameters<typeof swingOf>[0]): string {
  const at = swingOf(r);
  if (at === null) return "";
  const g = r.games[at]!;
  const mine = r.outcome === "won";
  const score = `${g.myScore}–${g.theirScore}`;
  if (wentToTheLast(r) && at === r.games.length - 1) {
    const each = Math.min(r.myGames, r.theirGames);
    return `Level at ${each}–${each}, then ${mine ? "you" : "they"} won the last game ${score}.`;
  }
  const gap = Math.abs(g.myScore - g.theirScore);
  return `${mine ? "You" : "They"} won it ${score}${gap ? `, the match’s widest gap` : ""}.`;
}

/* ------------------------------------------------------------------ mastery */

export type Step = "easy" | "normal" | "hard" | "proven" | "master";
export const STEPS: readonly { id: Step; label: string }[] = [
  { id: "easy", label: "Easy" },
  { id: "normal", label: "Normal" },
  { id: "hard", label: "Hard" },
  { id: "proven", label: "Proven" },
  { id: "master", label: "Master" },
];

export interface GameFriend {
  them: NameplatePlayer;
  me: boolean;
  /** Null under five scores: listed after everyone with one. */
  average: number | null;
  earned: Step[];
}
export interface GameMastery {
  type: string;
  earned: Step[];
  /** The stars this game can give: a level it doesn't offer, or Ranked where it isn't dealt, is left out. */
  open: Step[];
  /** Whether Ranked deals it today (rankedRoster.ts). One that left keeps its stars, scores and average; nothing asks for more. */
  ranked: boolean;
  masterWins: number;
  /** Scores in the version dealt today. */
  count: number;
  average: number | null;
  /** Points on last week. */
  move: number | null;
  /** The last ten, the oldest first. */
  scores: number[];
  top: { place: number; players: number } | null;
  /** The player and their friends with an average or a star in it, best first; empty with no friend in it. */
  friends: GameFriend[];
}

export const starsOf = (g: Pick<GameMastery, "earned">): number => g.earned.length;
export const isMaster = (g: Pick<GameMastery, "earned">): boolean => g.earned.includes("master");

export interface NextStar {
  step: Step;
  title: string;
  how: string;
  /** How far round its ring: only a Master's wins count up. */
  part: number;
  /** Matches to it, at the fewest. */
  left: number;
  /** The Practice level to play, or null for Ranked. */
  level: "easy" | "normal" | "hard" | null;
}
/** The next star: the first still to earn, in the ladder's order. Null when none is left. */
export function nextStar(g: Pick<GameMastery, "type" | "earned" | "open" | "masterWins">): NextStar | null {
  const step = STEPS.find((s) => g.open.includes(s.id) && !g.earned.includes(s.id))?.id;
  if (!step) return null;
  if (step === "master") {
    const left = Math.max(1, MASTER_WINS - g.masterWins);
    return { step, title: `${left} ${left === 1 ? "win" : "wins"} to Master`, how: `Win ${gameName(g.type)} in Ranked with ${STAR_SCORE} or more`, part: Math.min(1, g.masterWins / MASTER_WINS), left, level: null };
  }
  if (step === "proven") return { step, title: "1 score to Proven", how: `Score ${STAR_SCORE} or more in Ranked, win or lose`, part: 0, left: 1, level: null };
  const left = g.open.filter((s) => (s === "easy" || s === "normal" || s === "hard") && !g.earned.includes(s)).length;
  const label = STEPS.find((s) => s.id === step)!.label;
  return { step, title: `${left} ${left === 1 ? "star" : "stars"} to finish Practice`, how: `Score ${STAR_SCORE} on ${label} in Practice`, part: 0, left: 1, level: step };
}

/** "Top 5%" from the stored place; null under 100 players. */
export function topText(top: GameMastery["top"]): string | null {
  return top && top.players >= ENOUGH_PLAYERS ? `Top ${Math.max(1, Math.ceil((top.place / top.players) * 100))}%` : null;
}
/** The player's place among their friends in a game, by average; null with no friend in it or no average yet. */
export function friendPlace(g: Pick<GameMastery, "friends">): number | null {
  const at = g.friends.findIndex((f) => f.me);
  return g.friends.length > 1 && at >= 0 && g.friends[at]!.average !== null ? at + 1 : null;
}
/** The small line under a game's average in the list. */
export function gameNote(g: GameMastery): string {
  if (g.average === null) return g.count && g.ranked ? `${g.count} of ${AVERAGE_FROM} scores` : "";
  const place = friendPlace(g);
  return topText(g.top) ?? (place ? `${placeText(place)} among friends` : "");
}
export const averageText = (n: number): string => n.toFixed(1);

/** The line under a game in the match report: the new star and what's next, else its standing. */
export function reportNote(g: GameMastery, fresh: boolean): string {
  if (!fresh) return gameNote(g);
  const last = g.earned[g.earned.length - 1];
  const label = STEPS.find((s) => s.id === last)?.label ?? "";
  const next = nextStar(g);
  return next ? `${label}, ${next.title.replace(/^./, (c) => c.toLowerCase())}` : label;
}

/* ------------------------------------------------------------------ seasons */

export interface SeasonPoint {
  atMs: number;
  rating: number;
}
export interface SeasonNow {
  id: string;
  name: string;
  startMs: number;
  endMs: number | null;
  tier: TierView | null;
  /** Null in placement. */
  rating: number | null;
  placement: { played: number; of: number };
  played: number;
  won: number;
  lost: number;
  points: SeasonPoint[];
  /** The next friend up, with their rating and the place passing them takes. */
  friend: { them: NameplatePlayer; rating: number; place: number } | null;
}

const DAY = 86_400_000;
const WEEK = 7 * DAY;
/** The season's week a time is in, from 1. */
export const weekOf = (atMs: number, startMs: number): number => Math.max(1, Math.floor((atMs - startMs) / WEEK) + 1);
/** Whole days left, today included; null with no end set. */
export const daysLeft = (s: Pick<SeasonNow, "endMs">, nowMs: number): number | null => (s.endMs === null ? null : Math.max(0, Math.ceil((s.endMs - nowMs) / DAY)));
export function leftText(s: Pick<SeasonNow, "endMs">, nowMs: number): string | null {
  const d = daysLeft(s, nowMs);
  return d === null ? null : d <= 0 ? "Ended" : d === 1 ? "Last day" : `${d} days left`;
}
export const bestOf = (s: Pick<SeasonNow, "points">): SeasonPoint | null => s.points.reduce<SeasonPoint | null>((a, p) => (a && Math.round(a.rating) >= Math.round(p.rating) ? a : p), null);

export type SeasonGoal =
  | { kind: "tier"; title: string; line: string; points: number; tier: TierId }
  | { kind: "best"; title: string; line: string; points: number }
  | { kind: "friend"; title: string; line: string; points: number; them: NameplatePlayer };

/** What is still to play for, the nearest tier first: only what can still happen, each with the points to it. */
export function seasonGoals(s: SeasonNow, nameOf: (p: NameplatePlayer) => string): SeasonGoal[] {
  if (s.rating === null) return [];
  const now = Math.round(s.rating);
  const out: SeasonGoal[] = [];
  const next = s.tier?.next;
  if (next && next.at > now) {
    const points = next.at - now;
    out.push({ kind: "tier", title: next.label, line: winsAway(s, points), points, tier: tierFromRating(next.at).tier });
  }
  const best = bestOf(s);
  if (best) {
    const top = Math.round(best.rating);
    out.push({ kind: "best", title: "A new best", line: top > now ? `Your best is ${ratingText(top)}, in week ${weekOf(best.atMs, s.startMs)}` : "You’re at your best now", points: Math.max(1, top + 1 - now) });
  }
  if (s.friend) out.push({ kind: "friend", title: `Pass ${nameOf(s.friend.them)}`, line: `${upper(PLACE_WORD[s.friend.place] ?? placeText(s.friend.place))} of your friends`, points: Math.max(1, Math.round(s.friend.rating) + 1 - now), them: s.friend.them });
  return out;
}
const PLACE_WORD: Record<number, string> = { 1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth" };

/** "About two wins away", from what this player's own wins have been worth this season. */
function winsAway(s: SeasonNow, points: number): string {
  const ups = s.points.flatMap((p, i) => (i && p.rating > s.points[i - 1]!.rating ? [p.rating - s.points[i - 1]!.rating] : [])).slice(-10);
  if (!ups.length) return "Your next tier";
  const wins = Math.max(1, Math.ceil(points / (ups.reduce((a, b) => a + b, 0) / ups.length)));
  return `About ${countWord(wins)} ${wins === 1 ? "win" : "wins"} away`;
}
/** The nearest goal in one line: "5 more points for a new best", "10 more points for Surge III". */
export function seasonTarget(goals: readonly SeasonGoal[], short = false): string | null {
  const near = goals.filter((g) => g.kind !== "friend").sort((a, b) => a.points - b.points)[0];
  if (!near) return null;
  const what = near.kind === "best" ? "a new best" : near.title;
  return short ? `${near.points} more for ${what}` : `${near.points} more ${near.points === 1 ? "point" : "points"} for ${what}`;
}

/** A finished season, as it was kept at its close. */
export interface SeasonFinish {
  id: string;
  name: string;
  startMs: number;
  tier: TierId;
  /** "Volt I", "Top 500". */
  label: string;
  rating: number;
  placedAt: number | null;
  placedLabel: string | null;
  /** The share of players below, in whole percent; null when under 100 finished. */
  above: number | null;
  played: number;
  won: number;
  lost: number;
  run: { n: number; week: number } | null;
  rival: (Tally & { them: NameplatePlayer; played: number }) | null;
  moment: Moment | null;
  seen: boolean;
}
export type StoryPage = "climb" | "run" | "moment" | "rival" | "finish";
/** The story's pages for a season: one with nothing behind it is left out. */
export const storyPages = (f: SeasonFinish): StoryPage[] => [
  ...(f.placedAt !== null && f.played ? (["climb"] as const) : []),
  ...(f.run && f.run.n >= 2 ? (["run"] as const) : []),
  ...(f.moment ? (["moment"] as const) : []),
  ...(f.rival ? (["rival"] as const) : []),
  "finish",
];
/** Points since placement: "+172", "−40", "0". */
export function sinceText(f: Pick<SeasonFinish, "rating" | "placedAt">): string | null {
  if (f.placedAt === null) return null;
  const d = Math.round(f.rating) - Math.round(f.placedAt);
  return d > 0 ? `+${ratingText(d)}` : d < 0 ? `−${ratingText(-d)}` : "0";
}
/** The climb page's two lines. */
export function climbWords(f: SeasonFinish): { title: string; body: string } {
  const d = Math.round(f.rating) - Math.round(f.placedAt ?? f.rating);
  const n = `${f.played} ${f.played === 1 ? "match" : "matches"}`;
  const moved = f.placedLabel && f.placedLabel !== f.label ? `From ${f.placedLabel} to ${f.label}, ` : `${f.label}, `;
  if (d > 0) return { title: `${n} took you up`, body: `${moved}${d} points since placement` };
  return { title: `${n} this season`, body: d ? `You finished in ${f.label}, ${-d} points under where you were placed` : `You finished in ${f.label}, right where you were placed` };
}
/** The words a finish is shared with: never the rival's name. */
export function finishShareLines(f: SeasonFinish): string[] {
  return [
    `${f.name}: ${f.label}, ${ratingText(f.rating)} points`,
    ...(f.above === null ? [] : [`Above ${f.above}% of players`]),
    `${f.won} won, ${f.lost} lost${f.run && f.run.n >= 2 ? `, best run ${f.run.n} wins` : ""}`,
  ];
}

/* ------------------------------------------------------------------ best moments */

export interface Moment {
  id: string;
  matchId: string;
  type: string;
  kind: MomentKind;
  /** The kind's own facts: a losing run's length, the score behind, the tier beaten, the best before. */
  run?: number;
  behind?: [number, number];
  tier?: TierId;
  before?: number;
  score: number;
  timeMs: number | null;
  won: boolean;
  gamesWon: number;
  gamesLost: number;
  /** The game's number in the match, from 1, and the games played. */
  game: number;
  games: number;
  atMs: number;
  pinned: boolean;
  /** It can be drawn again as a clip; otherwise it is a result card. */
  clip: boolean;
}

type Said = Pick<Moment, "type" | "kind" | "score" | "timeMs" | "won" | "gamesWon" | "gamesLost" | "game" | "games" | "run" | "behind" | "tier" | "before">;
const SOLVED = new Set(["word", "number", "pattern", "logic"]);
/** Games that end when they are solved: the time is worth saying. */
export const isSolved = (type: string): boolean => isRegisteredType(type) && SOLVED.has(puzzleDef(type as PuzzleType).category);

/** Why it mattered: a moment's title. */
export function momentTitle(m: Said): string {
  switch (m.kind) {
    case "first200":
      return `First 200 in ${gameName(m.type)}`;
    case "ended_run":
      return `Ended a run of ${countWord(m.run ?? 3)} losses`;
    case "comeback":
      return m.behind ? `Won it from ${m.behind[0]}–${m.behind[1]} down` : "Won it from behind";
    case "higher_tier":
      return m.tier ? `Beat a ${TIER_NAME[m.tier]} player` : "Beat a higher tier";
    case "best":
      return "New personal best";
    case "fastest":
      return m.timeMs ? `Your fastest yet, in ${clockText(m.timeMs)}` : "Your fastest yet";
    case "swing":
      return `${gameName(m.type)} swung it`;
  }
}
/** "and it won the match", when the game it was in is the one that did. */
export const wonTheMatch = (m: Said): boolean => m.won && m.game === m.games;
/** The line under the title. */
export function momentLine(m: Said): string {
  const what = isSolved(m.type) && m.score >= 150 && m.timeMs ? `Solved in ${clockText(m.timeMs)}` : `Scored ${Math.round(m.score)}`;
  return wonTheMatch(m) ? `${what}, and it won the match` : m.won ? `${what} on the way to winning the match` : what;
}
/** The report's one line. */
export const momentReportLine = (m: Said): string => `${momentTitle(m)}${wonTheMatch(m) ? ", and it won the match" : ""}`;
/** The shared page's line: "Won 2–1 with a perfect 200 on the last game". */
export function momentMatchLine(m: Said): string {
  const with_ = m.score === 200 ? "a perfect 200" : `${Math.round(m.score)}`;
  const at = m.game === m.games ? "the last game" : `game ${m.game}`;
  return `${m.won ? "Won" : "Lost"} ${m.gamesWon}–${m.gamesLost} with ${with_} on ${at}`;
}

/** A clip's own words as part of a sentence; null for a shout of one word ("TARGET!"), which says nothing there. */
export function captionWords(caption: string): string | null {
  const said = caption.replace(/[!.\s]+$/, "");
  if (!said.includes(" ")) return null;
  return /[a-z]/.test(said) ? said : upper(said.toLowerCase());
}

/** What a match's moments are worth against each other: the week's best and a season's one are the lowest. */
const KIND_ORDER: readonly MomentKind[] = ["first200", "ended_run", "comeback", "higher_tier", "best", "fastest", "swing"];
export function bestOfMoments(all: readonly Moment[], fromMs: number, toMs = Infinity): Moment | null {
  const rank = (m: Moment) => KIND_ORDER.indexOf(m.kind);
  return all.filter((m) => m.atMs >= fromMs && m.atMs < toMs).sort((a, b) => rank(a) - rank(b) || b.score - a.score || b.atMs - a.atMs)[0] ?? null;
}
export type MomentFilter = "newest" | "pinned" | "season" | "firsts";
export function filterMoments(all: readonly Moment[], by: MomentFilter, seasonStartMs: number | null): Moment[] {
  if (by === "pinned") return all.filter((m) => m.pinned);
  if (by === "season") return all.filter((m) => seasonStartMs !== null && m.atMs >= seasonStartMs);
  if (by === "firsts") return all.filter((m) => m.kind === "first200" || m.kind === "best" || m.kind === "fastest");
  return [...all];
}

/** "Today", "Yesterday", "23 December". */
export function momentWhen(atMs: number, nowMs: number): string {
  const day = (t: number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Europe/London" });
  const days = Math.round((Date.parse(day(nowMs)) - Date.parse(day(atMs))) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  const year = day(atMs).slice(0, 4) !== day(nowMs).slice(0, 4);
  return new Date(atMs).toLocaleDateString("en-GB", { timeZone: "Europe/London", day: "numeric", month: "long", ...(year ? { year: "numeric" } : {}) });
}

/** What a clip is drawn from: the stored round and this player's own stored run. */
export interface ClipRun {
  puzzle: PuzzleData;
  answer: string;
  look: Json | null;
}
export interface MomentDetail {
  moment: Moment;
  me: NameplatePlayer;
  /** Null when the opponent's name can't be put on a clip. */
  them: NameplatePlayer | null;
  tier: TierId | null;
  /** The games won by each before this one. */
  standing: [number, number];
  run: ClipRun | null;
}
/** The public page of a shared moment: the clip, the sharer's name and disc, and the opponent's name only when chosen. */
export interface SharedMoment {
  moment: Said & { clip: boolean };
  name: string;
  colour: number | null;
  avatar: string | null;
  opponent: string | null;
  standing: [number, number];
  pick: number;
  run: ClipRun | null;
  /** The same deal to play (/c/<code>), or null when it can't be played any more. */
  challenge: string | null;
}

/** What a shared link asks you to do: the button and the line under it. */
export function sameDealWords(type: string): { button: string; line: string } {
  if (type === "freekick") return { button: "Take the same kicks", line: "The same ten kicks, dealt again for you. No account needed." };
  return { button: "Play the same game", line: "The same game, dealt again for you. No account needed." };
}

/* ------------------------------------------------------------------ the whole story */

export interface MyStory {
  me: NameplatePlayer;
  /** The rivals met three times or more, the most met first; the first's whole record. */
  rival: RivalRecord | null;
  rivalOnline: boolean;
  /** Set when they are a friend, for Challenge: the friend's public id and name. */
  rivalFriend: { id: string; name: string } | null;
  games: GameMastery[];
  /** Every game that can be mastered. */
  gameCount: number;
  season: SeasonNow | null;
  finishes: SeasonFinish[];
  /** The newest first, 300 at most. */
  moments: Moment[];
}
export type StoryAnswer = { ok: true; story: MyStory } | { ok: false; reason: "closed" | "busy" | "error" };
export interface MatchStory {
  rival: RivalRecord | null;
  moment: Moment | null;
  /** The stars this match brought, by game. */
  stars: Record<string, "proven" | "master">;
}

export type HomeStrip =
  | { kind: "rival"; rival: RivalRecord; friend: { id: string; name: string } | null }
  | { kind: "season"; season: SeasonNow; target: string }
  | { kind: "star"; game: GameMastery; next: NextStar }
  | { kind: "moment"; moment: Moment };
/**
 * Home's one strip (Joe, 30 Dec 2026): a rival online, the season's final week, one step from a star, the moment of the
 * week, in that order; null with none of them.
 */
export function homeStrip(s: MyStory, nowMs: number, weekStartMs: number, nameOf: (p: NameplatePlayer) => string): HomeStrip | null {
  if (s.rival && s.rivalOnline) return { kind: "rival", rival: s.rival, friend: s.rivalFriend };
  const left = s.season ? daysLeft(s.season, nowMs) : null;
  if (s.season && left !== null && left > 0 && left <= 7) {
    const target = seasonTarget(seasonGoals(s.season, nameOf));
    if (target) return { kind: "season", season: s.season, target };
  }
  // Nearest a Master first, then by average; a star two wins away or nearer, on a game already started in Ranked.
  const near = s.games
    .flatMap((game) => {
      const next = nextStar(game);
      return next && next.left <= 2 && (next.step === "proven" ? game.count > 0 : next.step === "master" && game.masterWins > 0) ? [{ game, next }] : [];
    })
    .sort((a, b) => a.next.left - b.next.left || starsOf(b.game) - starsOf(a.game) || (b.game.average ?? 0) - (a.game.average ?? 0))[0];
  if (near) return { kind: "star", ...near };
  const moment = bestOfMoments(s.moments, weekStartMs);
  return moment ? { kind: "moment", moment } : null;
}

/** Ranked story's own pages, over the career page: /career?season=now | all | <a finished season's key>, ?game=<type>, ?moments, ?moment=<id>. */
export interface StorySearch {
  season?: string;
  /** The finished season told as its story again (Home opens it so once). */
  told?: true;
  game?: string;
  moments?: true;
  moment?: string;
}
export const finishKey = (f: Pick<SeasonFinish, "id" | "startMs">): string => `${f.id}.${f.startMs}`;
export const isStoryPage = (s: StorySearch): boolean => !!(s.season || s.game || s.moments || s.moment);
