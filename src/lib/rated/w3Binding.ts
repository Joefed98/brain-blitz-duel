/**
 * The rated screens' binding (wave 3, session W3c): W3a's and W3b's server functions behind `RatedBackend`
 * (backend.ts), the one place their shapes are read. Phone only; every call goes through their server functions,
 * which read and write the database through src/lib/data/ (W3a's ratings.server.ts, W3b's rated.server.ts).
 *
 * - Status: W3b's ratedStatusFn (open: testers only, or everyone once RATED_PLAY_FOR_EVERYONE is on; options) and W3a's
 *   getMyRatingsFn (placement, Joulz Rating, tier, pools, categories).
 * - Search: ratedQueueJoinFn, then ratedQueuePollFn about once a second (the band and wait for the range, "found" for
 *   the match), ratedQueueLeaveFn on Cancel.
 * - A match: ratedMatchFn (players, live or recorded with W3b's own age label), each card from A2's getPublicCard and
 *   C2's getCardBadges, each standing from W3a's getRatingsForFn. A seat whose account was forgotten
 *   (accounts.forget_user: "Deleted player", a fresh id with no card) shows as "Deleted player", with no card, rank or
 *   badges.
 * - The result: ratedSettleFn (W3b's settlement, carrying W3a's answer: this player's rating change, why nothing moved,
 *   placement, the reveal's tier, Joules), W3a's getMyRatingsFn and getTierLadderFn for the reveal.
 * - The header: ratedOpponentScoreFn (hidden by the server in the final 20 %), ratedProgressFn.
 */
import type { CardLook } from "@/design/identity";
import { DEFAULT_LOOK } from "@/design/identity";
import type { PlacementResult as W3aPlacementResult, PlayerRatings, PoolView, RatedPlayerChange, TierLadderRung } from "@/lib/data/ratings";
import { RATED_CATEGORIES } from "@/lib/data/ratings";
import type { Loadout } from "@/lib/identity/backend";
import { withAvatarItems } from "@/lib/identity/cardLook";

import type {
  BestOf,
  MatchOffer,
  SearchProgress,
  PlacementResult,
  CategoryRating,
  FrozenLine,
  MatchSize,
  OpponentScoreView,
  RatedBackend,
  RatedGame,
  RatedAborted,
  RatedMatch,
  RatedPlayer,
  RatedResult,
  RatedStatus,
  RevealSide,
  RematchAnswer,
  SideRating,
} from "./backend";
import { BAND_START, RECORDED_AFTER_MS, REMATCH_WINDOW_MS, type RatedFormat } from "./matchmaking";
import { afterLastSearch, searchUntilOver, type OfferedMatch } from "./searchLoop";
import { betterThan, tierMove, type RankView } from "./tierDisplay";

/** The name accounts.forget_user leaves on a removed account's seats and runs. */
export const DELETED_PLAYER = "Deleted player";

const busy = (x: unknown): x is { busy: true } => !!x && typeof x === "object" && (x as { busy?: unknown }).busy === true;
const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      resolve();
    });
  });

const BEST_OF: Partial<Record<RatedFormat, BestOf>> = { bo3: 3, bo5: 5, bo7: 7 };
const SIZE: Record<RatedFormat, MatchSize> = { bo3: 2, bo5: 2, bo7: 2, ffa4: 4, ffa8: 8 };

/** A card look from a saved loadout (the defaults where empty; the avatar's own colour on Captain Joulz). */
export function lookOf(loadout: Loadout | null | undefined, colour: number | null): CardLook {
  return {
    cardArt: loadout?.slots["card-art"] ?? DEFAULT_LOOK.cardArt,
    frame: loadout?.slots["frame"] ?? DEFAULT_LOOK.frame,
    nameColour: loadout?.slots["name-colour"] ?? null,
    avatar: withAvatarItems(loadout?.avatar ?? (colour !== null ? { id: "captain-joulz", colour, gem: null } : null), loadout?.slots),
  };
}

/** A pool or category's rating as the screens show it. */
export function sideOf(p: PoolView | null | undefined): SideRating {
  return p && p.status === "rated" ? { rating: p.rating, matches: p.matches } : { rating: null, matches: 0 };
}

/** W3a's placement results (in order, 1 first) as the boxes draw them: a win a tick, a loss a cross, a draw a dash. */
export function placementBoxesOf(results: readonly W3aPlacementResult[] | undefined): PlacementResult[] {
  return [...(results ?? [])]
    .sort((a, b) => a.n - b.n)
    .map((r) => (r.result === "win" ? "won" : r.result === "loss" ? "lost" : "drawn"));
}

/** W3a's ratings as the player's standing. */
export function standingOf(r: PlayerRatings): RatedStatus["standing"] {
  if (!r.placement.done || r.joulz === null || !r.tier)
    return {
      state: "placement",
      results: placementBoxesOf(r.placement.results),
      puzzles: { rating: null, matches: 0 },
      arcade: { rating: null, matches: 0 },
    };
  const categories: CategoryRating[] = [];
  for (const c of RATED_CATEGORIES) {
    const v = r.categories?.[c];
    if (v && v.status === "rated") categories.push({ pick: c, rating: v.rating, matches: v.matches });
  }
  return {
    state: "placed",
    rank: { ...r.tier, rating: r.joulz },
    puzzles: sideOf(r.pools?.puzzles),
    arcade: sideOf(r.pools?.arcade),
    categories,
  };
}

/**
 * The placement reveal as it was when placement ended (R11, 26 Dec 2026). A side this match moved is its stored rating
 * after the match; today's ratings and the ladder's shares join only while the rating is still the one this match left:
 * after another match or a standings run they would describe some other moment, so they are left out.
 */
export function revealOf(
  change: RatedPlayerChange,
  now: PlayerRatings | null,
  rungs: TierLadderRung[] | null,
  score: { won: number | null; lost: number | null },
): RatedResult["reveal"] {
  if (!change.tier.after || change.joulz.after === null) return null;
  // The rating shown now is a whole number (ratings.server.ts).
  const still = now?.joulz === Math.round(change.joulz.after);
  const side = (key: "puzzles" | "arcade"): RevealSide | null => {
    if (still) return sideOf(now?.pools?.[key]);
    const c = change.changes.find((x) => x.key === key);
    return c ? { rating: c.after, matches: null } : null;
  };
  return {
    rank: { ...change.tier.after, rating: change.joulz.after },
    betterThan: still && rungs ? betterThan(change.tier.after.tier, rungs) : null,
    puzzles: side("puzzles"),
    arcade: side("arcade"),
    ...score,
  };
}

/** W3a's reason a match moved nothing, as the result's line (null: it moved, or the reason isn't this player's to see). */
export function frozenLineOf(change: Pick<RatedPlayerChange, "frozen" | "flagged" | "moved"> | null | undefined): FrozenLine | null {
  if (!change || change.moved) return null;
  if (change.frozen === "flagged_run") return "under_review";
  if (change.frozen === "same_opponent_today") return "same_opponent_today";
  if (change.flagged) return "under_review";
  return null;
}

/** W3b's head-to-head (wins, losses, draws from the caller's side) as the VS line's record. */
export function headToHeadOf(h: { wins: number; losses: number; draws: number; played: number }): { won: number; lost: number; drawn: number } {
  return { won: h.wins, lost: h.losses, drawn: h.draws };
}

/** The game closest to the player's practice best, 1 to NEAR_MISS_MAX below it (C1a's bests, Classic). */
/**
 * Challenge on the result (Joe, 11 Nov 2026): only when the opponent is an actual friend (B1's friendships). Never for
 * a recorded run, a guest on either side, a deleted player or anyone B1 doesn't answer "friends" for.
 */
export function challengeAllowed(
  match: Pick<RatedMatch, "source"> & { me: Pick<RatedPlayer, "guest">; them: Pick<RatedPlayer, "userId" | "guest" | "deleted"> },
  relation: string | null,
): boolean {
  if (match.source.kind !== "live") return false;
  if (match.me.guest || match.them.guest || match.them.deleted || !match.them.userId) return false;
  return relation === "friends";
}

/** B1's relation to the opponent (its friend profile), asked only when nothing else rules Challenge out. */
export async function friendRelation(match: RatedMatch): Promise<string | null> {
  if (!challengeAllowed(match, "friends") || !match.them.userId) return null;
  const { friendsApi } = await import("@/lib/friends/friendsApi");
  const answer = await friendsApi.profile(match.them.userId).catch(() => null);
  return answer && answer.ok ? answer.profile.relation : null;
}

/** Leavers' names as the screens show them: the opponent's username, never yours (you're told "you"). */
function leaverNamesOf(ids: readonly string[], match: Pick<RatedMatch, "them">, me: string): string[] {
  return ids.filter((id) => id !== me).map((id) => (id === match.them.userId ? match.them.username : "A player"));
}

/** W3b's abort (`{ state: "aborted", leavers }`) as the screens get it. */
export function abortedOf(leaverIds: readonly string[], match: Pick<RatedMatch, "id" | "pick" | "format" | "them">, me: string): RatedAborted {
  return { aborted: true, matchId: match.id, pick: match.pick, format: match.format, leaverNames: leaverNamesOf(leaverIds, match, me), youLeft: leaverIds.includes(me) };
}

/** W3b's forfeit (`result.ending`'s leavers) as the result's `ending`, or null for a match played out. */
export function endingOf(leaverIds: readonly string[], match: Pick<RatedMatch, "them">, me: string): RatedResult["ending"] {
  return leaverIds.length > 0 ? { kind: "forfeit", leaverNames: leaverNamesOf(leaverIds, match, me), youLeft: leaverIds.includes(me) } : null;
}

export const NEAR_MISS_MAX = 15;
export function nearMissOf(games: readonly RatedGame[], bestOf: (type: string) => number | null): { type: string; offBest: number } | null {
  let pick: { type: string; offBest: number } | null = null;
  for (const g of games) {
    const best = bestOf(g.type);
    if (best === null) continue;
    const off = best - g.myScore;
    if (off >= 1 && off <= NEAR_MISS_MAX && (!pick || off < pick.offBest)) pick = { type: g.type, offBest: off };
  }
  return pick;
}

export async function bindW3(): Promise<RatedBackend> {
  const rated = await import("./rated.functions");
  const ratings = await import("./ratings.functions");
  const { currentUserId } = await import("@/lib/duel/session");
  const { accountNow, refreshAccount } = await import("@/lib/account/accountApi");
  const { identityBackend } = await import("@/lib/identity/backend");
  const { titleName } = await import("@/lib/badges/catalogue");

  // This phone's public id (Security C3): the rated answers name every player by public id. A server that can't
  // answer it (a check's stand-in) leaves the account id, which its own answers carry.
  const myId = async () => {
    const userId = await currentUserId();
    if (!userId) return "";
    const { myPublicId } = await import("@/lib/duel/seatKey");
    return (await myPublicId(userId)) ?? userId;
  };

  /** One player's card: look (A2), badges and title (C2), standing (W3a); a forgotten account as "Deleted player". */
  async function cardFor(
    userId: string | null,
    name: string,
    guest: boolean,
    rank: RankView | null | "ask",
  ): Promise<RatedPlayer> {
    const deleted = !guest && (name === DELETED_PLAYER || !userId);
    if (deleted)
      return { userId, username: DELETED_PLAYER, playerNumber: null, look: DEFAULT_LOOK, title: null, badges: [], rank: null, guest: false, deleted: true };
    const id = await identityBackend();
    const [card, badgeRows, standing] = await Promise.all([
      !guest && userId && id ? id.getPublicCard(userId).catch(() => null) : Promise.resolve(null),
      !guest && userId
        ? import("@/lib/badges/badges.functions").then((m) => m.getCardBadges({ data: { playerIds: [userId] } })).catch(() => null)
        : Promise.resolve(null),
      rank === "ask" && userId
        ? ratings.getRatingsForFn({ data: { playerId: userId } }).catch(() => null)
        : Promise.resolve(null),
    ]);
    const badges = Array.isArray(badgeRows) ? (badgeRows.find((b) => b.playerId === userId) ?? null) : null;
    const theirs = standing && !busy(standing) && standing.placement.done && standing.tier && standing.joulz !== null ? { ...standing.tier, rating: standing.joulz } : null;
    const loadout = card?.loadout ?? null;
    return {
      userId,
      username: card?.username ?? name,
      playerNumber: card?.playerNumber ?? null,
      look: lookOf(loadout as Loadout | null, loadout?.avatar?.colour ?? null),
      title: guest ? null : badges ? titleName(badges.title) : null,
      badges: badges?.badges.slice(0, 3) ?? [],
      rank: rank === "ask" ? theirs : rank,
      guest,
      deleted: false,
    };
  }

  async function myRatings(): Promise<PlayerRatings | null> {
    const r = await ratings.getMyRatingsFn();
    return busy(r) ? null : r;
  }

  type View = NonNullable<Awaited<ReturnType<typeof rated.ratedMatchFn>>>;

  async function toMatch(view: View): Promise<RatedMatch> {
    const me = await myId();
    const mine = view.players.find((p) => p.playerId === me) ?? view.players[0];
    const other = view.players.find((p) => p.playerId !== mine?.playerId) ?? null;
    const mineR = await myRatings();
    const myRank = mineR && mineR.placement.done && mineR.tier && mineR.joulz !== null ? { ...mineR.tier, rating: mineR.joulz } : null;
    const [meCard, themCard] = await Promise.all([
      cardFor(me, mine?.displayName ?? "", mine?.guest ?? false, myRank),
      view.kind === "recorded" && view.recorded
        ? cardFor(view.recorded.ownerId, view.recorded.ownerName, view.recorded.ownerGuest, "ask")
        : cardFor(other?.playerId || null, other?.displayName ?? DELETED_PLAYER, other?.guest ?? false, "ask"),
    ]);
    return {
      id: view.matchId,
      pick: view.choice,
      format: view.format,
      bestOf: BEST_OF[view.format] ?? 3,
      roomCode: view.roomCode,
      me: meCard,
      them: themCard,
      source: view.kind === "recorded" && view.recorded ? { kind: "recorded", label: view.recorded.label } : { kind: "live" },
      // W3b's record against a live opponent (recorded runs never count: their owner never played you).
      headToHead: view.kind === "live" && themCard.userId ? await headToHeadWith(themCard.userId) : null,
      placement: mine?.placement && mineR ? Math.min(5, mineR.placement.played + 1) : null,
      // Phase 2 step 3 (Joe, 14 Nov 2026): the server's stakes for this match; none in placement.
      // (A match only on offer has none yet.)
      stakes: mine?.placement || view.status === "offer" ? null : await rated.ratedStakesFn({ data: { matchId: view.matchId } }).catch(() => null),
      ...(view.kind === "recorded" && view.recorded ? { recordedGames: view.recorded.results } : {}),
      opens: opensOf(view),
    };
  }

  /** When its room opens, for the moment before it. */
  function opensOf(view: View): { atMs: number; rematch: boolean } | null {
    return view.startsAtMs === null || view.startsAtMs === undefined ? null : { atMs: view.startsAtMs, rematch: view.rematchOf !== null };
  }

  async function headToHeadWith(opponentId: string): Promise<RatedMatch["headToHead"]> {
    const h = await rated.ratedHeadToHeadFn({ data: { opponentId } }).catch(() => null);
    return h ? headToHeadOf(h) : null;
  }

  async function ladder(): Promise<TierLadderRung[] | null> {
    const r = await ratings.getTierLadderFn();
    return busy(r) ? null : r;
  }

  /** What this phone can play live, once the server has said this account is let in (docs/rated/live-ranked.md). Null for everybody else: nothing is loaded, asked or said. */
  let live: typeof import("@/lib/live/match/rankedWord") | null = null;
  async function letIn(yes: boolean): Promise<void> {
    live = yes ? (live ?? (await import("@/lib/live/match/rankedWord").catch(() => null))) : null;
    live?.rankedWordDue();
  }

  return {
    async status() {
      const s = await rated.ratedStatusFn();
      await letIn(s.live === true);
      if (!s.open) return null;
      const me = await myId();
      const r = await myRatings();
      if (!r) return null;
      const account = accountNow().kind === "unknown" ? await refreshAccount() : accountNow();
      const guest = !s.account;
      const standing = standingOf(r);
      const name = account.kind === "account" ? account.username : "Guest";
      const card = await cardFor(me, name, guest, standing.state === "placed" ? standing.rank : null);
      const bestOf = s.options.formats.map((f) => BEST_OF[f]).filter((n): n is BestOf => n !== undefined);
      const sizes = [...new Set(s.options.formats.map((f) => SIZE[f]))];
      return {
        open: true,
        guest,
        me: card,
        options: { picks: s.options.choices, formats: s.options.formats, bestOf, sizes },
        season: null,
        standing,
        activeMatchId: s.activeMatchId,
        cooldown: s.cooldown ?? null,
      } satisfies RatedStatus;
    },

    search: (pick, format, progress, signal) => afterLastSearch(async () => {
      const word = live && (await live.rankedWordReady());
      const joined = await rated.ratedQueueJoinFn({ data: { format, choice: pick, accepts: true, ...(word ? { live: word } : {}) } });
      if (!joined.ok) {
        if (joined.reason === "in_match") {
          const s = await rated.ratedStatusFn();
          const v = s.activeMatchId ? await rated.ratedMatchFn({ data: { matchId: s.activeMatchId } }) : null;
          if (v) return toMatch(v);
        }
        return { ok: false, message: joined.message };
      }
      // A match on offer (docs/rated/accept.md): its cards are read once, and each answer only says who is in by now.
      let last: SearchProgress = { elapsedMs: 0, range: BAND_START, recordedAfterMs: RECORDED_AFTER_MS };
      let held: { id: string; match: RatedMatch | null; standing: Omit<MatchOffer, "match"> } | null = null;
      const say = (p: SearchProgress) => {
        // Searching again after an offer: the same page, which says so until the next one.
        last = { ...p, ...(last.fellThrough ? { fellThrough: last.fellThrough } : {}) };
        // (A connection lost while a match is on offer leaves the offer up: its ring is still running.)
        if (held?.match) return tell();
        progress(last);
      };
      const tell = () => {
        if (held?.match && !signal.aborted) progress({ ...last, offer: { match: held.match, ...held.standing } });
      };
      const offer = (o: OfferedMatch<View> | null) => {
        if (!o) {
          last = { ...last, fellThrough: { name: held?.standing.theyAccepted ? null : (held?.match?.them.username ?? "Your opponent") } };
          held = null;
          return;
        }
        const standing = { endsAtMs: o.endsAtMs, iAccepted: o.iAccepted, theyAccepted: o.theyAccepted };
        if (held?.id === o.match.matchId) {
          held.standing = standing;
          return tell();
        }
        const mine = (held = { id: o.match.matchId, match: null as RatedMatch | null, standing });
        void toMatch(o.match).then((match) => {
          mine.match = match;
          if (held === mine) tell();
        }, () => undefined);
      };
      const over = await searchUntilOver(
        {
          offer,
          poll: async () => {
            const say = live?.rankedWordDue();
            const poll = await (say ? rated.ratedQueuePollFn({ data: { live: say } }) : rated.ratedQueuePollFn());
            if (busy(poll)) return "busy";
            // Accept also polls the queue. If that call collected the match first,
            // the ordinary poll sees an empty queue. Only recover the offered
            // match when the server confirms this player has a seat in it.
            if (poll.state === "idle" && held && !signal.aborted) {
              const match = await rated.ratedMatchFn({ data: { matchId: held.id } });
              if (match) return { state: "found" as const, match };
            }
            return poll;
          },
          leave: () => rated.ratedQueueLeaveFn(),
          sleep: (ms) => sleep(ms, signal),
          now: () => Date.now(),
        },
        say,
        signal,
      );
      if (!over || !("match" in over)) return over;
      const known = (held as { id: string; match: RatedMatch | null } | null)?.match;
      // The match they both accepted, with its room: the cards are already up.
      return known && known.id === over.match.matchId ? { ...known, roomCode: over.match.roomCode, opens: opensOf(over.match) } : toMatch(over.match);
    }, signal),

    async answerOffer(matchId, accept) {
      const now = await (await import("./before.functions")).ratedOfferAnswerFn({ data: { matchId, accept } });
      return now.state === "found" || (now.state === "offer" && now.match.matchId === matchId && now.iAccepted);
    },

    async match(matchId) {
      const v = await rated.ratedMatchFn({ data: { matchId } });
      return v ? toMatch(v) : null;
    },

    async result(matchId) {
      // A rematch may come next, and its deal wants this phone's word: it is asked for now, and nothing waits for it.
      live?.rankedWordDue();
      const settled = await rated.ratedSettleFn({ data: { matchId } });
      if (settled.state === "aborted") {
        // W3b's abort (someone left before the first game's intro): no result; the players who stayed search again.
        const view = await rated.ratedMatchFn({ data: { matchId } });
        if (!view) return null;
        const me = await myId();
        const match = await toMatch(view);
        const aborted = abortedOf(settled.leavers.map((l) => l.playerId), match, me);
        if (settled.unplayed) return { ...aborted, unplayed: true };
        return aborted.youLeft && settled.youDropped ? { ...aborted, youLeft: "dropped" } : aborted;
      }
      if (settled.state !== "settled") return null;
      const s = settled.result;
      const view = await rated.ratedMatchFn({ data: { matchId } });
      if (!view) return null;
      const me = await myId();
      const match = await toMatch(view);
      // W3b's forfeit (a player away past the 20 s grace once the games began): the leavers by name, and whether it was you.
      const left = endingOf(s.ending?.kind === "forfeit" ? s.ending.leavers : [], match, me);
      const ending = left && { ...left, youDropped: s.ending?.youDropped === true };
      const mine = s.players.find((p) => p.playerId === me) ?? s.players[0]!;
      const other = s.players.find((p) => p.playerId !== mine.playerId) ?? null;
      const mySide = mine.slot === 1 ? "a" : "b";
      const theirScores = other?.scores ?? s.recorded?.scores ?? [];
      const games: RatedGame[] = s.games.map((g, i) => {
        const [myScore, theirScore] = [mine.scores[i] ?? 0, theirScores[i] ?? 0];
        const winner = g.winner === "draw" ? "draw" : g.winner === mySide ? "me" : "them";
        const byScore = myScore === theirScore ? "draw" : myScore > theirScore ? "me" : "them";
        return { type: g.type, myScore, theirScore, ...(winner === byScore ? {} : { winner }), ...(mine.timesMs?.[i] ? { myTimeMs: mine.timesMs[i] } : {}) } satisfies RatedGame;
      });
      const myGames = s.games.filter((g) => g.winner === mySide).length;
      const theirGames = s.games.filter((g) => g.winner !== mySide && g.winner !== "draw").length;
      const change = s.ratings && s.ratings.ok ? (s.ratings.players.find((p) => p.playerId === me) ?? null) : null;
      // As it was rated: level on games is a draw, where the stored winner breaks it on points (rated audit F4).
      const outcome = change
        ? ({ win: "won", loss: "lost", draw: "drawn" } as const)[change.result]
        : s.winner === mySide ? "won" : s.winner === "draw" ? "drawn" : "lost";

      const placing = change ? !change.placement.done || change.placement.justFinished : match.placement !== null;
      // W3a's own results for every placement match so far, this one included (the same on every device).
      const placementSoFar = placing && change ? placementBoxesOf(change.placement.results) : null;

      const moveOf = (key: "puzzles" | "arcade") => {
        const c = change?.changes.find((x) => x.key === key);
        return c ? { rating: c.after, change: c.delta } : null;
      };
      const rating =
        change && change.moved && !placing && change.tier.after && change.joulz.after !== null
          ? {
              after: { ...change.tier.after, rating: change.joulz.after },
              change: change.joulz.before !== null ? Math.round(change.joulz.after) - Math.round(change.joulz.before) : 0,
              puzzles: moveOf("puzzles"),
              arcade: moveOf("arcade"),
            }
          : null;

      let reveal: RatedResult["reveal"] = null;
      if (change?.placement.justFinished && change.tier.after && change.joulz.after !== null) {
        const [now, rungs] = await Promise.all([myRatings(), ladder().catch(() => null)]);
        const known = placementSoFar ?? [];
        const all = known.length === change.placement.of;
        reveal = revealOf(change, now, rungs, {
          won: all ? known.filter((x) => x === "won").length : null,
          lost: all ? known.filter((x) => x === "lost").length : null,
        });
      }

      const { practiceProgressNow } = await import("@/lib/practice/useProgress");
      const progress = practiceProgressNow();
      const nearMiss = nearMissOf(games, (type) => progress?.games[type]?.classic?.best ?? null);
      const finishedMs = Date.parse(s.finishedAt);
      return {
        match,
        games,
        myGames,
        theirGames,
        outcome,
        rating,
        frozen: s.ratings && !s.ratings.ok ? "not_rated" : frozenLineOf(change),
        placementResults: placing ? placementSoFar : null,
        ...(placing && change ? { placementOf: change.placement.of } : {}),
        reveal,
        joules: change && (change.joules > 0 || change.joulesOwed) ? { amount: change.joules, passLevel: null, ...(change.joulesOwed ? { owed: true } : {}) } : null,
        // C1a's stars are earned by Practice runs only: a rated game earns none, so there is never one to show here.
        star: null,
        nearMiss,
        // B1's friendships: Challenge shows only for a live opponent who is a friend (challengeAllowed).
        friend: challengeAllowed(match, await friendRelation(match)),
        // A forfeit leaves no rematch (W3b answers "closed").
        rematchUntil: s.kind === "live" && !ending && Number.isFinite(finishedMs) ? new Date(finishedMs + REMATCH_WINDOW_MS).toISOString() : null,
        moved: change?.changes.map((c) => c.key) ?? [],
        ending,
        // Stage 7 PR 3: the tier moment, from W3a's tier before and after (only once placed and a rating moved).
        tierMove: rating && change ? tierMove(change.tier.before, change.tier.after) : null,
        ...(change?.heldBefore ? { tierHeld: true } : {}),
      } satisfies RatedResult;
    },

    async rematch(matchId): Promise<RematchAnswer> {
      const say = live?.rankedWordDue();
      const r = await rated.ratedRematchFn({ data: { matchId, ...(say ? { live: say } : {}) } });
      if (r.state === "agreed") return { state: "agreed", match: await toMatch(r.match) };
      return r;
    },

    async challenge(matchId) {
      const v = await rated.ratedMatchFn({ data: { matchId } });
      if (!v?.roomId) return { ok: false, message: "That match can’t be sent as a challenge." };
      // Asked again here: only a friend (a live opponent B1 calls a friend) is ever sent one.
      const match = await toMatch(v);
      if (!challengeAllowed(match, await friendRelation(match)) || !match.them.userId)
        return { ok: false, message: "You can challenge friends only." };
      // The existing friend challenge flow: the room's games as a challenge, sent to the friend (B1's sendChallenge).
      const { challengeFromRoom } = await import("@/lib/duel/challengeApi");
      const made = await challengeFromRoom(v.roomId);
      if (!made.ok) return { ok: false, message: made.message };
      const { friendsApi } = await import("@/lib/friends/friendsApi");
      await friendsApi.challenge(match.them.userId, made.code).catch(() => null);
      return { ok: true, code: made.code };
    },

    ladder,

    async stakesEstimate(format, pick) {
      return rated.ratedStakesEstimateFn({ data: { format, choice: pick } }).catch(() => null);
    },

    async roomMatch(roomId) {
      const info = await rated.ratedRoomFn({ data: { roomId } }).catch(() => null);
      return info ? { matchId: info.matchId, format: info.format } : null;
    },

    async opponentScore(matchId): Promise<OpponentScoreView | null> {
      const r = await rated.ratedOpponentScoreFn({ data: { matchId } });
      if (!r || busy(r)) return null;
      return { round: r.round, score: r.score, hidden: r.hidden, finished: r.finished };
    },

    async opponentGhost(matchId) {
      const r = await rated.ratedGhostFn({ data: { matchId } }).catch(() => null);
      if (!r || busy(r) || !("track" in r)) return null;
      return { round: r.round, track: r.track };
    },
    async opponentRun(matchId) {
      const r = await rated.ratedGhostFn({ data: { matchId, whole: true } }).catch(() => null);
      return !r || busy(r) || !("run" in r) ? null : { round: r.round, run: r.run };
    },

    async progress(matchId, round, score) {
      await rated.ratedProgressFn({ data: { matchId, round, score } }).catch(() => null);
    },
  };
}
