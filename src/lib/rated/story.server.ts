/**
 * Ranked story's rules on the server (30 Dec 2026; docs/rated/story.md). Everything is read from stored matches and
 * nothing about a match is written: the only writes are a kept moment, its pin, its link, and a story shown.
 *
 * - Testers only while Ranked is (storyOpen); a shared link's page is the one part anyone can open.
 * - A rival is someone met three times or more in Ranked, both playing live. A block either way takes them out; a
 *   player hidden outside their rooms has nothing to open, as on the career page.
 * - Friends' averages and stars are read, never their single scores.
 * - Every player leaves by public id; no account id does. A shared link carries the sharer's name, colour and picture
 *   and nothing else of either account (the opponent's name only where the sharer chose it, and it was theirs to show).
 */
import { RATED_PLAY_FOR_EVERYONE } from "@/config/ratedConfig";
import type { NameplatePlayer } from "@/design/identity/nameplate";
import { readCareer } from "@/lib/data/career.server";
import type { Db } from "@/lib/data/db.server";
import { readAreFriends, readOverview } from "@/lib/data/friends.server";
import { readHiddenOutside } from "@/lib/data/plates.server";
import { readPlayers } from "@/lib/data/players.server";
import { readIsRatedTester } from "@/lib/data/rated.server";
import { readRoundResults } from "@/lib/data/results.server";
import { readRivalBlocked } from "@/lib/data/rivals.server";
import { readPrivatePuzzles, readRoom } from "@/lib/data/rooms.server";
import {
  keepMoments,
  linkMoment,
  markSeasonStorySeen,
  pinMoment,
  readJoulz,
  readMastery,
  readMatchRival,
  readMatchStars,
  readMatchRoom,
  readMoment,
  readMomentLink,
  readMoments,
  readRivalRecord,
  readSeasonFigures,
  readSeasonFinishes,
  readSeasonNow,
  type StoredFinish,
  type StoredMastery,
  type StoredMoment,
  type StoredRival,
} from "@/lib/data/story.server";
import { isRegisteredType } from "@/lib/duel/arcadeGroups";
import { ACTIVE_PUZZLE_TYPES, isDealt, RANKED_OUT_TYPES } from "@/lib/duel/catalogue";
import { mergePuzzle } from "@/lib/duel/secrets";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { isOnline } from "@/lib/friends/friends";
import { platesFor } from "@/lib/identity/plates.server";
import { publicIdOf, toPublic } from "@/lib/identity/publicIds.server";
import { offersLevel } from "@/lib/levels/gameLevels";
import { REPLAY_MAX_ANSWER_CHARS, replayRoundClosed } from "@/lib/replay/access";

import { CLIP_TYPES } from "./clipTypes.data";
import { GAME_VERSIONS } from "./gameVersions";
import { guestEnergyName } from "./guestName.server";
import { getRatingsFor } from "./ratings.server";
import {
  AVERAGE_FROM,
  bestOfMoments,
  ENOUGH_PLAYERS,
  MASTER_WINS,
  RIVAL_MEETINGS,
  weekOf,
  type ClipRun,
  type GameFriend,
  type GameMastery,
  type MatchStory,
  type Moment,
  type MomentDetail,
  type MyStory,
  type RivalRecord,
  type SeasonFinish,
  type SeasonNow,
  type SharedMoment,
  type Step,
} from "./story";
import { TIER_NAME, tierFor, tierRank } from "./tiers";

function must<T>(r: { data: T; error: { message: string } | null }, what: string): T {
  if (r.error) throw new Error(`story: ${what}: ${r.error.message}`);
  return r.data;
}

/** Whether the story is open to this player: with Ranked, testers only for now. */
export async function storyOpen(client: Db, userId: string): Promise<boolean> {
  return RATED_PLAY_FOR_EVERYONE || must(await readIsRatedTester(client, userId), "tester");
}

const HIDDEN: NameplatePlayer = { kind: "hidden" };
const DELETED: NameplatePlayer = { kind: "hidden", deleted: true };
type Plates = Map<string, NameplatePlayer>;
const platesOf = (client: Db, viewer: string, ids: readonly string[], nowMs: number): Promise<Plates> =>
  platesFor(client, viewer, ids.map((id) => ({ userId: id, name: guestEnergyName(id) })), nowMs, { audience: "room" });

/* ------------------------------------------------------------------ rivals */

function recordOf(stored: StoredRival, me: NameplatePlayer, them: NameplatePlayer, playerId: string | null): RivalRecord {
  const games = stored.games.filter((g) => isRegisteredType(g.type));
  const by = (sign: 1 | -1) =>
    games
      .filter((g) => (g.wins - g.losses) * sign > 0)
      .sort((a, b) => (b.wins - b.losses - (a.wins - a.losses)) * sign || b.wins + b.losses - (a.wins + a.losses))
      .slice(0, 3);
  return { playerId, them, me, played: stored.played, wins: stored.wins, losses: stored.losses, latest: stored.latest, seasons: stored.seasons, mine: by(1), theirs: by(-1) };
}

/** The caller's record against one other, once they are rivals; null for a stranger, a block or a deleted account. */
async function rivalRecord(client: Db, userId: string, rival: string, nowMs: number): Promise<RivalRecord | null> {
  const [stored, blocked] = await Promise.all([readRivalRecord(client, userId, rival).then((r) => must(r, "rival")), readRivalBlocked(client, userId, [rival]).then((r) => must(r, "blocks"))]);
  if (!stored || stored.played < RIVAL_MEETINGS || blocked.has(rival)) return null;
  const [plates, hidden, friends, id] = await Promise.all([
    platesOf(client, userId, [userId, rival], nowMs),
    readHiddenOutside(client, [rival]).then((r) => must(r, "hidden")),
    readAreFriends(client, userId, rival).then((r) => must(r, "friends")),
    publicIdOf(client, rival),
  ]);
  const them = plates.get(rival) ?? HIDDEN;
  return recordOf(stored, plates.get(userId) ?? HIDDEN, them, them.kind === "card" && (!hidden.length || friends) ? id : null);
}

/* ------------------------------------------------------------------ mastery */

const LEVEL_STEP: Record<string, Step> = { easy: "easy", classic: "normal", hard: "hard" };
const ORDER: readonly Step[] = ["easy", "normal", "hard", "proven", "master"];
/** Whether Ranked deals the game today: its two stars can be earned. */
const inRanked = (type: string): boolean => isDealt(type as PuzzleType) && !RANKED_OUT_TYPES.has(type as PuzzleType);

const earnedOf = (g: StoredMastery): Step[] => {
  const got = new Set<Step>(g.levels.flatMap((l) => LEVEL_STEP[l] ?? []));
  if (g.proven) got.add("proven");
  if (g.masterWins >= MASTER_WINS) got.add("master");
  return ORDER.filter((s) => got.has(s));
};
const averageOf = (g: StoredMastery): number | null => (g.n >= AVERAGE_FROM && g.average !== null ? Math.round(g.average * 10) / 10 : null);

function masteryOf(rows: readonly StoredMastery[], userId: string, plates: Plates): GameMastery[] {
  const active = new Set<string>(ACTIVE_PUZZLE_TYPES);
  const games = new Map<string, StoredMastery[]>();
  for (const r of rows) if (active.has(r.type)) games.set(r.type, [...(games.get(r.type) ?? []), r]);
  const out: GameMastery[] = [];
  for (const [type, all] of games) {
    const mine = all.find((r) => r.player === userId);
    // A game the player has never scored or earned anything in isn't theirs to list.
    if (!mine || (!mine.levels.length && !mine.n && !mine.proven && !mine.masterWins)) continue;
    const open = ORDER.filter((s) => (s === "proven" || s === "master" ? inRanked(type) : offersLevel(type, s)));
    const earned = earnedOf(mine);
    const average = averageOf(mine);
    const friends = all
      .map((r): GameFriend => ({ them: plates.get(r.player) ?? HIDDEN, me: r.player === userId, average: averageOf(r), earned: earnedOf(r) }))
      .filter((f) => f.me || (f.them.kind !== "hidden" && (f.average !== null || f.earned.length > 0)))
      .sort((a, b) => (b.average ?? -1) - (a.average ?? -1) || b.earned.length - a.earned.length || Number(b.me) - Number(a.me));
    out.push({
      type,
      earned,
      open: ORDER.filter((s) => open.includes(s) || earned.includes(s)),
      masterWins: mine.masterWins,
      count: mine.n,
      average,
      move: average !== null && mine.before !== null ? Math.round(average - mine.before) : null,
      scores: average === null ? [] : mine.scores.map(Math.round),
      top: average !== null && mine.place !== null && mine.players !== null ? { place: mine.place, players: mine.players } : null,
      friends: friends.length > 1 ? friends : [],
    });
  }
  return out.sort((a, b) => b.earned.length - a.earned.length || (b.average ?? -1) - (a.average ?? -1) || b.count - a.count || a.type.localeCompare(b.type));
}

/* ------------------------------------------------------------------ moments */

export function momentView(m: StoredMoment): Moment {
  const n = (k: string): number | undefined => (typeof m.detail[k] === "number" ? (m.detail[k] as number) : undefined);
  const [mine, theirs, run, before] = [n("mine"), n("theirs"), n("run"), n("before")];
  const tier = m.detail["tier"];
  return {
    id: m.id,
    matchId: m.matchId,
    type: m.type,
    kind: m.kind,
    ...(run === undefined ? {} : { run }),
    ...(mine === undefined || theirs === undefined ? {} : { behind: [mine, theirs] as [number, number] }),
    ...(typeof tier === "string" ? { tier: tier as NonNullable<Moment["tier"]> } : {}),
    ...(before === undefined ? {} : { before }),
    score: Math.round(m.score),
    timeMs: m.timeMs,
    won: m.won,
    gamesWon: m.gamesWon,
    gamesLost: m.gamesLost,
    game: m.idx + 1,
    games: m.games,
    atMs: m.atMs,
    pinned: m.pinned,
    clip: CLIP_TYPES.has(m.type),
  };
}

/**
 * The stored round a moment was in and its player's own stored run in it: only once the round has closed for everyone
 * (replayRoundClosed). Null when the room isn't kept any more or the run is too long to send.
 */
async function momentRun(client: Db, m: StoredMoment): Promise<{ run: ClipRun | null; standing: [number, number]; rival: string | null; duelId: string | null }> {
  const none = { run: null, standing: [0, 0] as [number, number], rival: null, duelId: null };
  const where = must(await readMatchRoom(client, m.matchId), "match room");
  const slot = where?.slots.get(m.userId);
  if (!where || slot === undefined) return none;
  const room = must(await readRoom(client, where.duelId), "room");
  const rival = [...where.slots.keys()].find((id) => id !== m.userId) ?? null;
  const round = m.idx + 1;
  const pub = room?.puzzles_public[m.idx];
  if (!room || !pub || !replayRoundClosed(room, round)) return { ...none, rival };
  const [players, results, secrets] = await Promise.all([
    readPlayers(client, room.id).then((r) => must(r, "players") ?? []),
    readRoundResults(client, room.id, round).then((r) => must(r, "results") ?? []),
    readPrivatePuzzles(client, room.id).then((r) => must(r, "puzzles")),
  ]);
  const seat = players.find((p) => p.user_id === m.userId)?.player_slot ?? slot;
  const row = results.find((r) => r.player_slot === seat);
  const standing = await standingBefore(client, room.id, m, seat);
  const answer = row?.answer && row.answer.length <= REPLAY_MAX_ANSWER_CHARS ? row.answer : null;
  return {
    run: answer && CLIP_TYPES.has(m.type) ? { puzzle: mergePuzzle(pub, secrets[m.idx]) as PuzzleData, answer, look: ((row as { look?: unknown }).look ?? null) as ClipRun["look"] } : null,
    standing,
    rival,
    duelId: room.id,
  };
}

/** The games won by each before the moment's: from the stored scores (a level one counts for neither). */
async function standingBefore(client: Db, roomId: string, m: StoredMoment, seat: number): Promise<[number, number]> {
  const out: [number, number] = [0, 0];
  for (let round = 1; round <= m.idx; round++) {
    const rows = must(await readRoundResults(client, roomId, round), "results") ?? [];
    const mine = rows.find((r) => r.player_slot === seat)?.score ?? 0;
    const theirs = Math.max(0, ...rows.filter((r) => r.player_slot !== seat).map((r) => r.score));
    if (mine !== theirs) out[mine > theirs ? 0 : 1] += 1;
  }
  return out;
}

/** Whether a name may go on something shared outside the app: an account, not hidden outside its rooms. */
async function namable(client: Db, userId: string): Promise<boolean> {
  return !(must(await readHiddenOutside(client, [userId]), "hidden").length > 0);
}

export async function momentDetail(client: Db, userId: string, id: string, nowMs: number): Promise<MomentDetail | null> {
  const stored = must(await readMoment(client, userId, { id }), "moment");
  if (!stored) return null;
  const [{ run, standing, rival }, ratings] = await Promise.all([momentRun(client, stored), getRatingsFor(client, userId, nowMs)]);
  const plates = await platesOf(client, userId, rival ? [userId, rival] : [userId], nowMs);
  const them = rival ? (plates.get(rival) ?? null) : null;
  const showable = rival && them && them.kind === "card" && (await namable(client, rival)) && !must(await readRivalBlocked(client, userId, [rival]), "blocks").has(rival);
  return { moment: momentView(stored), me: plates.get(userId) ?? HIDDEN, them: showable ? them : null, tier: ratings?.tier?.tier ?? null, standing, run };
}

const CODE = "abcdefghjkmnpqrstuvwxyz23456789";
/** Twelve letters and figures from the server's own random source: nothing in it says whose it is. */
function newCode(): string {
  return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => CODE[b % CODE.length]).join("");
}

/** The link to a moment (testers only, checked by the caller): made once for each choice. */
export async function shareMoment(client: Db, userId: string, q: { id: string; showName: boolean; pick: number }, nowMs: number): Promise<{ ok: true; code: string } | { ok: false; message: string }> {
  const detail = await momentDetail(client, userId, q.id, nowMs);
  if (!detail || detail.me.kind === "hidden") return { ok: false, message: "That moment can’t be shared." };
  const stored = must(await readMoment(client, userId, { id: q.id }), "moment")!;
  // The same deal to play, through the friend challenge's own path; a link without one still shows the moment.
  let challenge: string | null = null;
  try {
    const where = await readMatchRoom(client, stored.matchId);
    const room = where.data ? (await readRoom(client, where.data.duelId)).data : null;
    if (room) {
      const [{ createOneGameChallenge }, { roomResultRef }, { gameIndexOf }] = await Promise.all([
        import("@/lib/duel/oneGameChallenge.server"),
        import("@/lib/duel/oneGameChallenge"),
        import("@/lib/duel/betaRecord.server"),
      ]);
      const colour = detail.me.kind === "card" ? detail.me.card.colour : detail.me.colour;
      const made = await createOneGameChallenge(client, userId, { kind: "room", ref: roomResultRef(room.id, gameIndexOf(room), stored.idx + 1) }, { name: detail.me.name, colour, icon: null }, nowMs);
      challenge = made.ok ? made.code : null;
    }
  } catch (error) {
    console.warn(`[story] no challenge for a shared moment: ${error instanceof Error ? error.message : String(error)}`);
  }
  const code = must(await linkMoment(client, userId, { moment: q.id, code: newCode(), showName: q.showName && detail.them !== null, pick: q.pick, challenge }), "link");
  return code ? { ok: true, code } : { ok: false, message: "That moment can’t be shared." };
}

export { markSeasonStorySeen, pinMoment };
export { unlinkMoment } from "@/lib/data/story.server";

/** What a shared link shows anyone; null for a code that never was, was turned off, or whose account can't be shown. */
export async function sharedMoment(client: Db, code: string, nowMs: number): Promise<SharedMoment | null> {
  const link = must(await readMomentLink(client, code), "link");
  if (!link) return null;
  const { moment: stored } = link;
  if (!(await namable(client, stored.userId))) return null;
  const { run, standing, rival } = await momentRun(client, stored);
  const plates = await platesOf(client, stored.userId, rival ? [stored.userId, rival] : [stored.userId], nowMs);
  const me = plates.get(stored.userId);
  if (!me || me.kind !== "card") return null;
  const them = rival && link.showName && (await namable(client, rival)) ? plates.get(rival) : null;
  // Only what the page draws: no ids, no date, no card, and not the beaten player's tier (it is their account's).
  const { type, kind, run: losses, behind, before, score, timeMs, won, gamesWon, gamesLost, game, games, clip } = momentView(stored);
  return {
    moment: {
      type, kind, score, timeMs, won, gamesWon, gamesLost, game, games, clip: clip && run !== null,
      ...(losses === undefined ? {} : { run: losses }),
      ...(behind ? { behind } : {}),
      ...(before === undefined ? {} : { before }),
    },
    name: me.name,
    colour: me.card.colour,
    avatar: me.card.avatarId,
    opponent: them?.kind === "card" ? them.name : null,
    standing,
    pick: link.pick,
    run,
    challenge: link.challenge,
  };
}

/* ------------------------------------------------------------------ seasons */

function finishOf(f: StoredFinish, plates: Plates, blocked: ReadonlySet<string>, moments: readonly Moment[]): SeasonFinish {
  const rivalPlate = !f.rival ? null : !f.rival.id ? DELETED : blocked.has(f.rival.id) ? null : (plates.get(f.rival.id) ?? HIDDEN);
  return {
    id: f.season,
    name: f.name,
    startMs: f.startMs,
    tier: f.tier,
    label: heldLabel(f),
    rating: Math.round(f.rating),
    placedAt: f.placedAt === null ? null : Math.round(f.placedAt),
    placedLabel: f.placedAt === null ? null : tierFor(f.placedAt, null).label,
    above: f.finishers >= ENOUGH_PLAYERS ? Math.floor((f.below / f.finishers) * 100) : null,
    played: f.played,
    won: f.won,
    lost: f.lost,
    run: f.run && { n: f.run.n, week: weekOf(f.run.atMs, f.startMs) },
    rival: f.rival && rivalPlate ? { them: rivalPlate, wins: f.rival.wins, losses: f.rival.losses, played: f.rival.wins + f.rival.losses } : null,
    moment: bestOfMoments(moments, f.startMs, f.endMs),
    seen: f.seen,
  };
}
/** The label the season closed on: where a cap or a floor's grace held a tier, that tier's nearest division. */
function heldLabel(f: Pick<StoredFinish, "tier" | "rating">): string {
  if (f.tier === "top500") return "Top 500";
  const view = tierFor(f.rating, null);
  return view.tier === f.tier ? view.label : `${TIER_NAME[f.tier]} ${tierRank(view.tier) < tierRank(f.tier) ? "III" : "I"}`;
}

/* ------------------------------------------------------------------ the whole story */

export async function myStory(client: Db, userId: string, nowMs: number): Promise<MyStory | null> {
  must({ data: null, error: (await keepMoments(client, userId)).error }, "keep moments");
  const [career, ratings, season, finishes, moments, overview] = await Promise.all([
    readCareer(client, { userId, nowMs, matches: 1 }).then((r) => must(r, "career")),
    getRatingsFor(client, userId, nowMs),
    readSeasonNow(client, userId, nowMs).then((r) => must(r, "season")),
    readSeasonFinishes(client, userId).then((r) => must(r, "finishes")),
    readMoments(client, userId).then((r) => must(r, "moments")),
    readOverview(client, userId, 200).then((r) => must(r, "friends")),
  ]);
  if (!ratings) return null;
  const friends = (overview?.friends ?? []).slice(0, 60);
  const people = [userId, ...friends.map((f) => f.id)];
  const rivals = (career?.rivals ?? []).filter((r) => r.played >= RIVAL_MEETINGS).map((r) => r.id);
  const met = [...new Set([...rivals, ...finishes.flatMap((f) => (f.rival?.id ? [f.rival.id] : []))])];
  const [figures, mastery, joulz, blocked, plates] = await Promise.all([
    season ? readSeasonFigures(client, userId, season).then((r) => must(r, "figures")) : null,
    readMastery(client, people, GAME_VERSIONS, nowMs).then((r) => must(r, "mastery")),
    readJoulz(client, people).then((r) => must(r, "friends' ratings")),
    readRivalBlocked(client, userId, met).then((r) => must(r, "blocks")),
    platesOf(client, userId, [...new Set([...people, ...met])].slice(0, 100), nowMs),
  ]);
  const main = rivals.find((id) => !blocked.has(id));
  const rival = main ? await rivalRecord(client, userId, main, nowMs) : null;
  const friend = main ? friends.find((f) => f.id === main) : undefined;
  const pub = friend ? await toPublic(client, [friend.id]) : null;

  const rating = ratings.joulz;
  const ahead = rating === null ? [] : friends.flatMap((f) => (Math.round(joulz.get(f.id) ?? -1) > Math.round(rating) ? [{ id: f.id, rating: joulz.get(f.id)! }] : [])).sort((a, b) => a.rating - b.rating);
  const now: SeasonNow | null = season && {
    id: season.id,
    name: season.name,
    startMs: season.startMs,
    endMs: season.endMs,
    tier: ratings.tier,
    rating,
    placement: { played: ratings.placement.played, of: ratings.placement.of },
    played: figures?.played ?? 0,
    won: figures?.won ?? 0,
    lost: figures?.lost ?? 0,
    points: rating === null ? [] : (figures?.points ?? []),
    friend: ahead[0] ? { them: plates.get(ahead[0].id) ?? HIDDEN, rating: Math.round(ahead[0].rating), place: ahead.length } : null,
  };
  const kept = moments.map(momentView);
  return {
    me: plates.get(userId) ?? HIDDEN,
    rival,
    rivalOnline: !!friend && isOnline(friend.status),
    rivalFriend: friend && pub?.get(friend.id) ? { id: pub.get(friend.id)!, name: friend.username } : null,
    games: masteryOf(mastery, userId, plates),
    gameCount: ACTIVE_PUZZLE_TYPES.length,
    season: now,
    finishes: finishes.map((f) => finishOf(f, plates, blocked, kept)),
    moments: kept,
  };
}

/** One of the caller's own 1v1 matches: the record against that rival, and the match's moment once it is over. */
export async function matchStory(client: Db, userId: string, matchId: string, nowMs: number): Promise<MatchStory> {
  const rival = must(await readMatchRival(client, matchId, userId), "match rival");
  if (rival) must({ data: null, error: (await keepMoments(client, userId)).error }, "keep moments");
  const [record, moment, stars] = await Promise.all([
    rival ? rivalRecord(client, userId, rival, nowMs) : null,
    readMoment(client, userId, { matchId }).then((r) => must(r, "moment")),
    readMatchStars(client, userId, matchId).then((r) => must(r, "match stars")),
  ]);
  return { rival: record, moment: moment && momentView(moment), stars };
}
