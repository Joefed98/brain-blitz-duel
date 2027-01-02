/**
 * Two scripted players in ranked matches with live games in them (live-ranked-check, live-ranked-match-check): the app as it is
 * built for joulz.uk with live Ranked in it, on a local database, and the live Worker in Cloudflare's own runtime. The players
 * are rated-phones.ts's; a live game is played in real time by the app's own phone code, at a real socket. A tool, not a check.
 */
import "./live-ranked-build";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import type { LiveFieldExtra } from "../src/lib/live/field/round";
import type { MatchLineState } from "../src/lib/live/match/line";
import type { LiveSeat } from "../src/lib/live/match/seat.browser";
import type { Check } from "./rated-phones";
import { callServerFn as call, userToken } from "./server-fn-harness";
import { sleep, until as soon, type LocalWorker } from "./live-rooms-harness";


export interface Player {
  /** How well they play: px a tick their paddle moves. 12 gets to nearly every ball, 1 to few. */
  speed: number;
  /** They never come to this game. */
  absent?: boolean;
  /** From so long into play their line is down, for so long (for good when left out). */
  dropAt?: number;
  dropFor?: number;
  /** From so long into play they press Leave. */
  leaveAt?: number;
}

export async function rankedLive(name: string, q: (sql: string) => string, check: Check, worker: Pick<LocalWorker, "base">) {
  const { ratedPhones } = await import("./rated-phones");
  const phones = await ratedPhones(name, q, check);
  const { LIVE_FIELD_ENABLED } = await import("../src/config/liveFieldConfig");
  const { LIVE_RANKED_ENABLED } = await import("../src/config/liveRankedConfig");
  if (!LIVE_FIELD_ENABLED || !LIVE_RANKED_ENABLED) throw new Error("the switches of a live Ranked build aren't on here (live-ranked-build.ts)");
  const { rankedGamesHere } = await import("../src/lib/live/match/rankedWord");
  const { dealRankedLive } = await import("../src/lib/live/match/ranked.server");
  const { liveFieldOf } = await import("../src/lib/live/field/round");
  const { liveTicketFn } = await import("../src/lib/live/field/live.functions");
  const { takeLiveSeat } = await import("../src/lib/live/match/seat.browser");
  const { openMatchLine } = await import("../src/lib/live/match/line");
  const { matchUrl } = await import("../src/lib/live/match/matchLine.browser");
  const { RallyLiveCamera } = await import("../src/lib/live/games/rally/view");
  const { RallyBot } = await import("./live-rally-bot");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { mergePuzzle, splitPuzzle } = await import("../src/lib/duel/secrets");
  const { stampLogRev } = await import("../src/lib/duel/brokenLog");
  const { stampPlaceRev } = await import("../src/lib/duel/placeRule");
  const { stampFairRev } = await import("../src/lib/duel/fairRule");
  const client = await adminDb();
  const origin = worker.base.replace(/\/live$/, "");
  const { fns, duel } = phones;
  const { ratedOfferAnswerFn } = await import("../src/lib/rated/before.functions");

  const letIn = (...users: string[]) => void q(`INSERT INTO public.live_ranked_players (user_id) VALUES ${users.map((u) => `('${u}')`).join(", ")}`);
  const door = (open: boolean, ranked: boolean) => void q(`UPDATE public.live_door SET open = ${open}, ranked = ${ranked}`);
  /** What a phone here says it can play, having asked the live server and tried its line. */
  const word = () => rankedGamesHere({ origin, fetch, socket: WebSocket, now: () => performance.now() });

  type Words = readonly [string[] | undefined, string[] | undefined];
  /** Both search as a phone does, each with its word (undefined: it says nothing). `knows`: whether its page knows Accept and Decline. */
  const join = async (a: string, b: string, words: Words, knows: readonly boolean[], choice = "arcade") => {
    for (const [u, live, accepts] of [[a, words[0], knows[0]], [b, words[1], knows[1]]] as const) {
      const joined = await call(fns.ratedQueueJoinFn, { format: "bo3", choice, ...(accepts ? { accepts } : {}), ...(live ? { live } : {}) }, userToken(u));
      if (!joined.ok) throw new Error(`the queue refused a player: ${joined.message}`);
    }
  };
  const poll = (u: string, live?: string[]) => call(fns.ratedQueuePollFn, live ? { live } : undefined, userToken(u));
  const answer = (u: string, matchId: string, accept: boolean) => call(ratedOfferAnswerFn, { matchId, accept }, userToken(u));
  /** Two searching players, and the match both are offered. */
  const offered = async (a: string, b: string, words: Words, knows: readonly boolean[] = [true, true]) => {
    await join(a, b, words, knows);
    const [mine, theirs] = [await poll(a, words[0]), await poll(b, words[1])];
    if (mine.state !== "offer" || (knows[1] && (theirs.state !== "offer" || theirs.match.matchId !== mine.match.matchId))) throw new Error(`no offer (${mine.state}, ${theirs.state})`);
    return { id: mine.match.matchId as string, mine, theirs };
  };
  /** Both search, whoever is asked accepts, and the match they are found in. */
  const search = async (a: string, b: string, words: Words, knows: readonly boolean[] = [true, true]) => {
    if (knows.some(Boolean)) {
      const { id } = await offered(a, b, words, knows);
      for (const [i, u] of [a, b].entries()) if (knows[i]) await answer(u, id, true);
    } else await join(a, b, words, knows);
    const mine = await poll(a, words[0]);
    const theirs = await poll(b);
    if (mine.state !== "found" || theirs.state !== "found" || mine.match.matchId !== theirs.match.matchId) throw new Error(`no pair (${mine.state}, ${theirs.state})`);
    const m = { id: mine.match.matchId as string, room: mine.match.roomId as string };
    return { ...m, a, b };
  };
  type Match = Awaited<ReturnType<typeof search>>;
  /** The match's games as they are stored. */
  const games = (room: string): PuzzleData[] => {
    const [pub, priv] = JSON.parse(q(`SELECT json_build_array(puzzles_public, puzzles_private) FROM public.duel_secrets WHERE duel_id = '${room}'`)) as [PuzzleData[], unknown[]];
    return pub.map((p, i) => mergePuzzle(p, priv[i] as never));
  };
  /** The match plays these games, put through Ranked's own live deal as a new match's are. */
  const setGames = async (m: Match, types: readonly PuzzleType[]): Promise<PuzzleData[]> => {
    const plain = types.map((t) => stampLogRev(stampFairRev(stampPlaceRev(phones.dealOf(t)!.puzzle))));
    const dealt = await dealRankedLive(client, [m.a, m.b], plain, Date.now());
    const split = dealt.map((p) => splitPuzzle(p));
    const json = (x: unknown) => `$j$${JSON.stringify(x)}$j$::jsonb`;
    q(`UPDATE public.duel_secrets SET puzzles_public = ${json(split.map((s) => s.pub))}, puzzles_private = ${json(split.map((s) => s.priv))} WHERE duel_id = '${m.room}';
       UPDATE public.duels SET round_order = ${json(types)} WHERE id = '${m.room}'`);
    phones.age(m.id);
    return dealt;
  };

  /** A seat in a live game, with a line that can be cut: the app's own but for its address and its page. */
  const sit = async (m: Match, user: string, round: number, puzzle: PuzzleData) => {
    const states: MatchLineState[] = [];
    let blocked = false;
    const seat = (await takeLiveSeat({
      roomId: m.room, round, puzzle, onState: (state) => void states.push(state),
      // In a tunnel the app can't be asked either.
      ticket: async () => {
        if (blocked) throw new Error("no signal");
        return call(liveTicketFn, { roomId: m.room, round }, userToken(user));
      },
      open: (kind, deps) =>
        openMatchLine({
          ...deps,
          clock: { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as ReturnType<typeof setTimeout>) },
          open: (ticket, on) => {
            if (blocked) {
              const t = setTimeout(() => on.close(1006), 50);
              return { send: () => {}, close: () => clearTimeout(t) };
            }
            const ws = new WebSocket(matchUrl(kind, ticket).replace(/^wss:\/\/[^/]+\/live/, worker.base.replace(/^http/, "ws")));
            ws.onopen = () => blocked || on.open();
            ws.onmessage = (e) => blocked || on.message(String(e.data));
            ws.onclose = (e) => on.close(e.code);
            return { send: (text) => void (blocked || ws.send(text)), close: () => ws.close() };
          },
        }),
    })) as LiveSeat;
    return {
      seat, states,
      /** As a tunnel does: nothing gets through, either way, and nobody is told, until `back`. */
      drop: (): void => void (blocked = true),
      back: (): void => void (blocked = false),
    };
  };

  /** A live game, played to its end by both as told. The room's own heartbeats go on for whoever's phone is there. */
  const playLive = async (m: Match, round: number, puzzle: PuzzleData, who: readonly [Player, Player]) => {
    const users = [m.a, m.b];
    const here = [0, 1].filter((i) => !who[i]!.absent);
    const seats = await Promise.all(here.map((i) => sit(m, users[i]!, round, puzzle)));
    const bots = seats.map(({ seat }, n) => {
      const bot = new RallyBot(5 + here[n]!, { speed: who[here[n]!]!.speed, error: who[here[n]!]!.speed > 6 ? 30 : 60 } as never);
      return Object.assign(bot, { phone: seat.phone, camera: new RallyLiveCamera(seat.phone as never) }) as unknown as { frame(now: number, dt: number): void };
    });
    const gone = new Set<number>();
    let began = 0;
    let last = Date.now();
    let beatAt = 0;
    const plans = here.flatMap((i, n) => {
      const p = who[i]!;
      const at = (ms: number | undefined, run: () => void) => (ms === undefined ? [] : [{ ms, run }]);
      return [
        ...at(p.dropAt, () => (seats[n]!.drop(), void gone.add(i))),
        ...at(p.dropAt !== undefined && p.dropFor !== undefined ? p.dropAt + p.dropFor : undefined, () => (seats[n]!.back(), void gone.delete(i))),
        ...at(p.leaveAt, () => {
          gone.add(i);
          seats[n]!.seat.stop();
          void call(duel.leaveRoomFn, { roomId: m.room }, userToken(users[i]!));
        }),
      ];
    });
    const frames = setInterval(() => {
      const now = Date.now();
      if (!began && seats.every(({ seat }) => seat.phone.phase === "playing")) began = now;
      for (const plan of plans) if (began && now - began >= plan.ms) (plan.run(), (plan.ms = Infinity));
      bots.forEach((bot, n) => void (gone.has(here[n]!) || bot.frame(now, now - last)));
      last = now;
      if (now - beatAt > 4_000) {
        beatAt = now;
        for (const i of here) if (!gone.has(i)) void call(duel.heartbeatFn, { roomId: m.room }, userToken(users[i]!)).catch(() => {});
      }
    }, 17);
    const over = (n: number) => ["settled", "refused"].includes(seats[n]!.states.at(-1) ?? "") || gone.has(here[n]!);
    const ended = await soon(() => seats.every((_, n) => over(n)) && seats.some((_, n) => !gone.has(here[n]!) || here.length === 0), 150_000);
    clearInterval(frames);
    await sleep(50);
    return { ended, seats, stop: () => seats.forEach(({ seat }) => seat.stop()) };
  };

  const rows = (room: string, round: number) =>
    JSON.parse(q(`SELECT coalesce(json_agg(r ORDER BY player_slot), '[]') FROM (SELECT player_slot, score, answer, extra FROM public.round_results WHERE duel_id = '${room}' AND round_number = ${round}) r`)) as { player_slot: number; score: number; answer: string; extra: { live?: LiveFieldExtra } | null }[];
  const ended = (m: Match) => q(`SELECT status || ' ' || coalesce(ended, 'played') FROM public.mm_matches WHERE id = '${m.id}'`);
  const ratedTimes = (m: Match) => Number(q(`SELECT count(*) FROM public.rated_matches WHERE match_id = '${m.id}'`));
  /** The room, moved on to the play of this game (an earlier game's pages by their timers). */
  const toGame = async (m: Match, round: number, here: readonly string[] = [m.a, m.b]) => {
    const p = await phones.until(m.room, here, (x) => x.phase === "puzzle" && x.round === round);
    if (p.phase !== "puzzle" || p.round !== round) throw new Error(`game ${round} never started (${JSON.stringify(p)})`);
  };
  return { ...phones, client, letIn, door, word, offered, accept: answer, poll, search, games, setGames, sit, playLive, rows, ended, ratedTimes, toGame, liveFieldOf, origin };
}
export type RankedLive = Awaited<ReturnType<typeof rankedLive>>;
export type { LiveSeat };
