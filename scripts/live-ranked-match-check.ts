/**
 * live-ranked-match-check (docs/rated/live-ranked.md): whole ranked matches between scripted players, from the search to the
 * result screen and the rating, with live Rally in them, played in real time at real sockets. The app as a live Ranked build
 * has it, on a local PostgreSQL 16 with every migration, and the live Worker in Cloudflare's own runtime (`wrangler dev`).
 *
 *  1. A match of three: a live game, an ordinary one and a live one. Every game counts as one game, the two kinds side by
 *     side; the rating moves once, by the games, and both result screens show what the server played and the app replayed.
 *  2. A player's line drops in a live game and is back inside ten seconds: the game goes on and is decided by its points.
 *  3. A player's line goes for good while they lead: the game is the other's after ten seconds, and the match after twenty more.
 *  4. A player presses Leave in a live game: the same, and nothing is won by it.
 *  5. A player never gets to the live game but is back in the room: they lose that game alone. One who doesn't come loses the match.
 *  6. A phone that can't play live: the match is today's, game for game, and nothing live is asked, opened or kept.
 *  7. The live server never answers: nobody scores that game, the ordinary ones decide. When every game was live, no result and no rating change.
 *  8. Accept and Decline: every match above is made by both players accepting. Until both have, and after a decline or a ring
 *     that runs out, there is no match and nothing live; the player who was let down is matched live with the next one.
 *
 * About a minute and a half; `--part=k/n` shares the matches. Nothing is deployed. Without PostgreSQL's programs it prints a
 * NOTE locally and fails on CI.
 *
 *   bun scripts/live-ranked-match-check.ts
 */
import "./live-ranked-build";
import { LIVE_SETTLE_PATH } from "../src/lib/live/field/settle";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import type { Player, RankedLive } from "./live-ranked-phones";
import { LocalWorker, sleep, until } from "./live-rooms-harness";
import { phoneToken } from "./rated-phones";
import { ANON_KEY, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer } from "./server-fn-harness";
import { partOf } from "./theme-screens";

const check = checker("live-ranked-match-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
const RALLY = "rallylive@1";
const GOOD: Player = { speed: 12 };
const POOR: Player = { speed: 1 };
/** What the live Worker has handed in. */
const posts: string[] = [];

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no match was played");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-ranked-match-");
  const worker = new LocalWorker();
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  let app: ReturnType<typeof Bun.serve> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, VITE_SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, VITE_SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY, LIVE_HMAC_KEY: SIM_SECRET });
    await installServerFnPlugin({ phoneToken });
    const { handleLiveSettle } = await import("../src/lib/live/field/settle.server");
    app = Bun.serve({
      hostname: "127.0.0.1", port: 0,
      async fetch(req) {
        if (new URL(req.url).pathname !== LIVE_SETTLE_PATH) return new Response("not found", { status: 404 });
        posts.push(await req.clone().text());
        return handleLiveSettle(req, { secret: SIM_SECRET });
      },
    });
    if (!process.env["SAY"]) console.log = console.warn = console.error = () => {};
    await worker.start([`LIVE_HMAC_KEY:${SIM_SECRET}`, `APP_SETTLE_URL:http://127.0.0.1:${app.port}${LIVE_SETTLE_PATH}`, "LIVE_FIELD:on"]);
    const q = (sql: string): string => {
      const out = db.psql(sql);
      if (!out.ok) throw new Error(`psql: ${out.err}`);
      return out.out.trim();
    };
    const { rankedLive } = await import("./live-ranked-phones");
    await matches(await rankedLive("live-ranked-match-check", q, (ok, label) => (check(ok, label), ok), worker), q);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 5).join(" | ") : String(error)}`);
  } finally {
    await worker.end();
    app?.stop(true);
    await rest?.stop();
    db.stop();
    Object.assign(console, quiet);
  }
}
check.report();
process.exit(0);

async function matches(p: RankedLive, q: (sql: string) => string): Promise<void> {
  const { rallyMatchOf } = await import("../src/lib/live/games/rally/match");
  const { settleMatch, reviewRatedRoom } = await import("../src/lib/rated/rated.server");
  p.door(true, true);
  type Match = Awaited<ReturnType<RankedLive["search"]>>;
  /** The phones' own screens are read one player at a time, and each pair searches alone: others would be paired with them. */
  let turn: Promise<unknown> = Promise.resolve();
  const oneAtATime = <T>(run: () => Promise<T>): Promise<T> => {
    const mine = turn.then(run, run);
    turn = mine.catch(() => {});
    return mine;
  };
  /** Two new players who are let in and whose phones can play live, in a match of these games. */
  const found = (types: Parameters<RankedLive["setGames"]>[1], able = [true, true], knows = [true, true]) => oneAtATime(async () => {
    const [a, b] = [p.player(), p.player()];
    p.letIn(a, b);
    const word = await p.word();
    const m = await p.search(a, b, [able[0] ? word : [], able[1] ? word : []], knows);
    return { m, a, b, word, games: await p.setGames(m, types) };
  });
  const kinds = (games: readonly unknown[]) => games.map((g) => (p.liveFieldOf(g as never) ? `live ${(g as { type: string }).type}` : (g as { type: string }).type)).join(", ");
  /** So many seconds go by: whoever is `here` was heard all along. */
  const pass = async (m: Match, seconds: number, here: readonly string[]) => {
    const by = `- interval '${seconds} seconds'`;
    const away = `duel_id = '${m.room}' AND user_id NOT IN (${here.map((u) => `'${u}'`).join(", ")})`;
    q(`UPDATE public.duel_players SET last_seen_at = last_seen_at ${by}, joined_at = joined_at ${by} WHERE ${away};
       UPDATE public.duel_presence SET last_seen_at = last_seen_at ${by} WHERE ${away};
       UPDATE public.mm_match_players SET left_at = left_at ${by} WHERE match_id = '${m.id}' AND left_at IS NOT NULL;
       UPDATE public.live_attempts SET settled_at = settled_at ${by} WHERE duel_id = '${m.room}' AND settled_at IS NOT NULL`);
    await p.beat(m.room, here);
    await reviewRatedRoom(p.client, m.room, Date.now());
  };
  const wins = (m: Match, round: number) => p.rows(m.room, round).map((r) => (r.extra?.live ? r.extra.live.winner === r.extra.live.seat : null));
  const unmoved = (...users: string[]) => users.every((u) => p.matchesOf(u) === 0 && Object.values(p.ratingsOf(u)).every((n) => n === p.START));

  /* 1. */
  const whole = async (): Promise<void> => {
    const { m, a, b, word, games } = await found(["rally", "pinball", "rally"]);
    check(same(word, [RALLY]), `1. each phone asks the live server, tries its line and says it can play Rally live (${word.join()})`);
    check(kinds(games) === "live rally, pinball, live rally", `1. the match mixes live games and an ordinary one (${kinds(games)})`);
    await p.toGame(m, 1);
    const first = await p.playLive(m, 1, games[0]!, [GOOD, POOR]);
    const setup = first.seats[0]!.seat.phone as unknown as { setup: { decider: boolean; mustWin?: boolean }; seat: number; done: { kept: string } | null; desyncs: number };
    check(first.ended && first.seats.every(({ seat, states }) => states.at(-1) === "settled" && (seat.phone as unknown as typeof setup).done?.kept === "stored" && (seat.phone as unknown as typeof setup).desyncs === 0), `1. both play the live game to its end and hear that it is stored (${first.seats.map((s) => s.states.join(">")).join(" | ")})`);
    check(setup.setup.decider && setup.setup.mustWin === true, "1. the first game of a ranked match is already played to a winner: level at time, the next point wins");
    first.stop();
    const stored = p.rows(m.room, 1);
    const seed = (games[0] as unknown as { seed: number }).seed;
    const replay = stored.map((r) => rallyMatchOf(seed, r.extra!.live!, r.answer));
    check(stored.length === 2 && replay[0]!.won === true && replay[1]!.won === false && same(stored.map((r) => r.score), replay[0]!.scores) && stored[0]!.score > stored[1]!.score, `1. the scores are the stored record's own, replayed on the seed dealt: 40 a point, the winner higher (${stored.map((r) => r.score).join(" and ")})`);
    check(unmoved(a, b), "1. no rating has moved yet");
    await p.playGame(m.room, 2, [[a, p.idle("pinball")], [b, p.good("pinball")]]);
    check(p.scoreOf(m.room, 2, 2) > p.scoreOf(m.room, 1, 2), "1. the ordinary game goes to the other player: one each");
    await p.toGame(m, 3);
    const last = await p.playLive(m, 3, games[2]!, [GOOD, POOR]);
    last.stop();
    check(last.ended && same(wins(m, 3), [true, false]), "1. and the last, live, decides it");
    await p.until(m.room, [a, b], () => false);
    await oneAtATime(async () => {
      await p.shown("1. the whole match", m, a, b, { a: "won", games: [2, 1] });
      p.ratedOnce("1. the whole match", m.id, a, b, "a");
      const before = JSON.stringify([p.ratingsOf(a), p.ratingsOf(b)]);
      await settleMatch(p.client, m.id, Date.now());
      await p.resultOf(a, m.id);
      check(p.ratedTimes(m) === 1 && JSON.stringify([p.ratingsOf(a), p.ratingsOf(b)]) === before, "1. settled again, nothing moves twice");
      check(q(`SELECT count(*) FROM public.mm_runs WHERE match_id = '${m.id}'`) === "0", "1. a live match is never kept as a recorded opponent");
      await p.free("1. the whole match", a);
    });
  };

  /* 2. */
  const back = async (): Promise<void> => {
    const { m, a, b, games } = await found(["rally", "pinball", "racing"]);
    await p.toGame(m, 1);
    const played = await p.playLive(m, 1, games[0]!, [{ ...GOOD, dropAt: 4_000, dropFor: 5_000 }, POOR]);
    played.stop();
    const [live] = p.rows(m.room, 1).map((r) => r.extra!.live!);
    check(played.seats[0]!.states.includes("lost") && played.seats[0]!.states.filter((s) => s === "live").length >= 2, `2. their line went and came back (${played.seats[0]!.states.join(">")})`);
    check(!!live && live.left.length === 0 && live.winner === 0, `2. the game went on, nobody is counted as gone, and the better player still won it on points (${live?.points.join("–")})`);
    await p.playGame(m.room, 2, [[a, p.good("pinball")], [b, p.idle("pinball")]]);
    await p.until(m.room, [a, b], () => false);
    await oneAtATime(() => p.shown("2. a drop and back", m, a, b, { a: "won", games: [2, 0] }));
    check(p.phaseOf(m.room).round === 2, "2. two games to nothing ends the match, a live one counted as any other");
  };

  /* 3 and 4. */
  const gone = async (n: number, how: Partial<Player>, label: string): Promise<void> => {
    const { m, a, b, games } = await found(["rally", "pinball", "racing"]);
    await p.toGame(m, 1);
    const played = await p.playLive(m, 1, games[0]!, [POOR, { ...GOOD, ...how }]);
    played.stop();
    const live = p.rows(m.room, 1)[0]?.extra?.live;
    check(!!live && live.winner === 0 && same(live.left, [1]) && same(wins(m, 1), [true, false]), `${n}. ${label}: ten seconds gone and the game is the other player's, whatever the points (${live?.points.join("–")})`);
    check(p.ended(m) === "playing played" && unmoved(a, b), `${n}. ${label}: the match itself isn't over yet`);
    await pass(m, 22, [a]);
    await p.until(m.room, [a], () => false);
    await oneAtATime(async () => {
      const [won, lost] = [await p.resultOf(a, m.id), await p.resultOf(b, m.id)];
      check(p.ended(m) === "settled forfeit" && won?.outcome === "won" && lost?.outcome === "lost", `${n}. ${label}: twenty seconds away and the match is lost (${p.ended(m)}; ${won?.outcome}, ${lost?.outcome})`);
      check((p.deltasOf(m.id, b)?.changes ?? []).some((c) => c.delta < 0) && (p.deltasOf(m.id, a)?.changes ?? []).some((c) => c.delta > 0) && p.ratedTimes(m) === 1, `${n}. ${label}: it costs rating, as losing does`);
      check((won?.games.length ?? 0) >= 1 && won!.games[0]!.myScore === Math.max(0, p.scoreOf(m.room, 1, 1)), `${n}. ${label}: the report has the live game as it was stored`);
    });
  };

  /* 5. */
  const late = async (comes: boolean): Promise<void> => {
    const { m, a, b, games } = await found(["rally", "pinball", "racing"]);
    const label = comes ? "5. missed the start, back in time" : "5. never came";
    await p.toGame(m, 1);
    const played = await p.playLive(m, 1, games[0]!, [GOOD, { ...POOR, absent: true }]);
    played.stop();
    const live = p.rows(m.room, 1)[0]?.extra?.live;
    check(!!live && live.endTick === 0 && live.winner === 0 && same(live.left, [1]), `${label}: after fifteen seconds the game goes to the one who was there`);
    check(q(`SELECT count(*) FROM public.mm_match_players WHERE match_id = '${m.id}' AND left_at IS NOT NULL`) === "1", `${label}: and their twenty seconds run`);
    const stay = (u: string) => p.on(u, () => p.fns.ratedStayFn({ data: { roomId: m.room } }));
    if (!comes) {
      await pass(m, 22, [a, b]);
      await oneAtATime(async () => {
        check((await stay(b)).stays === false && p.ended(m).endsWith("forfeit"), `${label}: a phone that is only on in a pocket isn't them, and too late is too late (${p.ended(m)})`);
        check((await p.resultOf(a, m.id))?.outcome === "won", `${label}: the match is lost`);
      });
      return;
    }
    await pass(m, 12, [a, b]);
    await oneAtATime(async () => check((await stay(b)).stays, `${label}: their page says they are here`));
    // The live server tells a result again when it never heard the answer, and a page may speak before the mark is made.
    const { noShowsLeft } = await import("../src/lib/live/attempt/attempt.server");
    const gone = () => q(`SELECT count(*) FROM public.mm_match_players WHERE match_id = '${m.id}' AND left_at IS NOT NULL`);
    await noShowsLeft(p.client, { room: m.room, gi: 0, round: 1 }, [2], Date.now());
    check(gone() === "0", `${label}: and the same news, told again, doesn't mark them as gone`);
    await pass(m, 15, [a, b]);
    check(p.ended(m) === "playing played", `${label}: the match goes on`);
    await p.playGame(m.room, 2, [[a, p.idle("pinball")], [b, p.good("pinball")]]);
    await p.playGame(m.room, 3, [[a, p.idle("racing")], [b, p.good("racing")]]);
    await p.until(m.room, [a, b], () => false);
    await oneAtATime(async () => {
      await p.shown(label, m, a, b, { a: "lost", games: [1, 2] });
      p.ratedOnce(label, m.id, a, b, "b");
    });
  };
  /** A Leave pressed is for good, whatever the phone says after. */
  const left = async (): Promise<void> => {
    const { m, b, games } = await found(["rally", "pinball", "racing"]);
    await p.toGame(m, 1);
    const played = await p.playLive(m, 1, games[0]!, [GOOD, { ...POOR, leaveAt: 2_500 }]);
    played.stop();
    const said = await oneAtATime(() => p.on(b, () => p.fns.ratedStayFn({ data: { roomId: m.room } })));
    check(said.stays === false && q(`SELECT count(*) FROM public.mm_match_players WHERE match_id = '${m.id}' AND left_at IS NOT NULL`) === "1", "4. Leave can't be taken back by saying one is here");
  };

  /* 6. */
  const plain = async (): Promise<void> => {
    const calls = posts.length;
    const { m, a, b, games } = await found(["rally", "pinball", "racing"], [true, false], [true, false]);
    check(kinds(games) === "rally, pinball, racing" && same(games[0], (await ordinary("rally"))), "6. a phone that can't play live: the match is dealt exactly as it would be today");
    await p.playGame(m.room, 1, [[a, p.good("rally")], [b, p.idle("rally")]]);
    await p.playGame(m.room, 2, [[a, p.good("pinball")], [b, p.idle("pinball")]]);
    await p.until(m.room, [a, b], () => false);
    await oneAtATime(async () => {
      await p.shown("6. an ordinary match", m, a, b, { a: "won", games: [2, 0] });
      p.ratedOnce("6. an ordinary match", m.id, a, b, "a");
    });
    check(q(`SELECT count(*) FROM public.live_attempts WHERE duel_id = '${m.room}'`) === "0" && posts.slice(calls).every((t) => !t.includes(m.room)), "6. and nothing live was opened, asked or kept for it");
  };
  const ordinary = async (type: "rally") => {
    const [{ stampLogRev }, { stampPlaceRev }, { stampFairRev }] = [await import("../src/lib/duel/brokenLog"), await import("../src/lib/duel/placeRule"), await import("../src/lib/duel/fairRule")];
    return stampLogRev(stampFairRev(stampPlaceRev(p.dealOf(type)!.puzzle)));
  };

  /* 7. */
  const down = async (all: boolean): Promise<void> => {
    const label = all ? "7. no live server, every game live" : "7. no live server";
    const { m, a, b, games } = await found(all ? ["rally", "rally", "rally"] : ["rally", "pinball", "racing"]);
    for (let round = 1; round <= (all ? 3 : 1); round++) {
      await p.toGame(m, round);
      // Both phones ask for the game and get their tickets; nothing there ever answers.
      const { liveTicketFn } = await import("../src/lib/live/field/live.functions");
      const { callServerFn, userToken } = await import("./server-fn-harness");
      const tickets = await Promise.all([a, b].map((u) => callServerFn(liveTicketFn, { roomId: m.room, round }, userToken(u))));
      if (!tickets.every((t) => t.ok)) check(false, `${label}: no ticket (${JSON.stringify(tickets).slice(0, 120)})`);
      q(`UPDATE public.live_attempts SET join_by = join_by - interval '1 hour', play_by = play_by - interval '1 hour' WHERE duel_id = '${m.room}' AND round_number = ${round}`);
      await p.beat(m.room, [a, b]);
      const { advancePhaseFn } = p.duel;
      await callServerFn(advancePhaseFn, { roomId: m.room }, userToken(a));
      check(p.phaseOf(m.room).phase !== "puzzle" && p.rows(m.room, round).length === 0, `${label}: game ${round} ends by itself and nobody scores (${p.phaseOf(m.room).phase})`);
    }
    void games;
    if (!all) {
      await p.playGame(m.room, 2, [[a, p.good("pinball")], [b, p.idle("pinball")]]);
      await p.playGame(m.room, 3, [[a, p.good("racing")], [b, p.idle("racing")]]);
    }
    await p.until(m.room, [a, b], () => false);
    await oneAtATime(async () => {
      if (!all) {
        await p.shown(label, m, a, b, { a: "won", games: [2, 0] });
        await p.ratedOnce(label, m.id, a, b, "a");
        // Rated again from one start, with that game and without it: nobody's rating knows it was there.
        const { applyMatch, newProfileState } = await import("../src/lib/rated/match");
        const input = JSON.parse(q(`SELECT result FROM public.rated_matches WHERE match_id = '${m.id}'`)) as Parameters<typeof applyMatch>[0];
        check(input.games[0]!.noResult === true && input.games.slice(1).every((g) => !g.noResult), `${label}: the game nobody scored is stored as one with no result`);
        const moves = (match: typeof input) => {
          const pre = () => ({ profile: newProfileState(), ratings: {}, recentGames: { puzzles: 0, arcade: 0 }, standing: null });
          const out = applyMatch(match, Date.now(), { [a]: pre(), [b]: pre() }, { nowMs: Date.now(), pairCounts: {}, runUsesToday: {}, rematchLosses: {} });
          return out.players.map(({ change }) => change.changes.map((c) => `${c.key} ${Math.round(c.delta * 1e6)}`).join());
        };
        const [as, without, drawn] = [input, { ...input, games: input.games.slice(1) }, { ...input, games: input.games.map(({ noResult: _none, ...g }) => g) }].map((x) => moves(x as typeof input));
        check(same(as, without) && !same(as, drawn), `${label}: it moves no rating, where a drawn game would`);
        return;
      }
      const said = await p.on(a, () => p.screens.result(m.id));
      check(!!said && "aborted" in said && said.unplayed === true && said.leaverNames.length === 0, `${label}: both are told the match couldn't be played (${JSON.stringify(said).slice(0, 160)})`);
      check(unmoved(a, b) && p.ratedTimes(m) === 0, `${label}: no result, no rating change`);
      await p.free(label, a);
    });
  };

  /* 8. */
  const asked = () => oneAtATime(async () => {
    const [a, b, c] = [p.player(), p.player(), p.player()];
    p.letIn(a, b, c);
    const word = await p.word();
    const calls = posts.length;
    const nothing = (id: string) =>
      q(`SELECT (SELECT count(*) FROM public.mm_matches WHERE id = '${id}') + (SELECT count(*) FROM public.mm_match_players WHERE user_id IN ('${a}', '${b}', '${c}')) + (SELECT count(*) FROM public.duel_players WHERE user_id IN ('${a}', '${b}', '${c}'))`) === "0" && posts.length === calls;
    const one = await p.offered(a, b, [word, word]);
    await p.accept(a, one.id, true);
    check(nothing(one.id), "8. one of the two has accepted: no match, no room and nothing live");
    const no = await p.accept(b, one.id, false);
    const on = await p.poll(a, word);
    check(no.state === "idle" && on.state === "searching" && nothing(one.id), `8. declined: nothing was made, and the other is searching again (${no.state}, ${on.state})`);
    q("DELETE FROM public.rate_limit_hits");
    const again = await callJoin(c, word);
    const two = await p.poll(a, word);
    check(again && two.state === "offer", `8. and is offered the next player (${two.state})`);
    if (two.state !== "offer") return;
    await p.accept(a, two.match.matchId, true);
    await p.poll(c, word);
    q(`UPDATE public.mm_offers SET ends_at = clock_timestamp() - interval '2 seconds' WHERE match_id = '${two.match.matchId}'`);
    const [after, missed] = [await p.poll(a, word), await p.poll(c, word)];
    check(after.state === "searching" && missed.state === "idle" && nothing(two.match.matchId), `8. the ring runs out: the same, and whoever missed it is out of the search (${after.state}, ${missed.state})`);
    const d = p.player();
    p.letIn(d);
    await callJoin(d, word);
    const three = await p.poll(a, word);
    if (three.state !== "offer") return void check(false, `8. no third offer (${three.state})`);
    await p.accept(a, three.match.matchId, true);
    const made = await p.accept(d, three.match.matchId, true);
    const m = made.state === "found" ? { id: made.match.matchId, room: made.match.roomId!, a, b: d } : null;
    const games = m ? await p.setGames(m, ["rally", "pinball", "rally"]) : [];
    check(kinds(games) === "live rally, pinball, live rally", `8. both accept at last: their match is live (${made.state}; ${kinds(games)})`);
    if (!m) return;
    // The first game's opening page is the two players side by side, and the live game waits for it.
    const before = p.phaseOf(m.room);
    check(before.phase !== "puzzle" && q(`SELECT count(*) FROM public.live_attempts WHERE duel_id = '${m.room}'`) === "0", `8. it opens on its first page, with the live game still to come (${before.phase})`);
  });
  /** The phone's own search page, from Play to the match it is sent into: `last` says who of the two accepts last. */
  const page = (last: "me" | "them") => oneAtATime(async () => {
    const [me, them] = [p.player(), p.player()];
    p.letIn(me, them);
    const word = await p.word();
    q("DELETE FROM public.rate_limit_hits");
    await callJoin(them, word);
    const label = `8. accepting ${last === "me" ? "last" : "first"}, on the page itself`;
    await p.on(me, async () => {
      let id = "";
      const over = p.screens.search("arcade", "bo3", (now) => void (id = now.offer?.match.id ?? id), new AbortController().signal);
      if (!(await until(() => id !== "", 8_000))) return void check(false, `${label}: no offer came`);
      const mine = () => p.screens.answerOffer!(id, true);
      const theirs = () => p.accept(them, id, true);
      for (const say of last === "me" ? [theirs, mine] : [mine, theirs]) await say();
      const match = await Promise.race([over, sleep(8_000)]);
      check(!!match && "roomCode" in match && match.id === id && !!match.roomCode, `${label}: the match, with its room (${match && "message" in match ? match.message : JSON.stringify(match)?.slice(0, 80)})`);
    });
  });
  const callJoin = async (u: string, live: string[]) => {
    const { callServerFn, userToken } = await import("./server-fn-harness");
    return (await callServerFn(p.fns.ratedQueueJoinFn, { format: "bo3", choice: "arcade", accepts: true, live }, userToken(u))).ok;
  };

  const jobs: (() => Promise<void>)[] = [
    () => whole(),
    () => back(),
    () => gone(3, { dropAt: 9_000 }, "a line gone for good"),
    () => gone(4, { leaveAt: 6_000 }, "Leave pressed in a live game"),
    () => late(true),
    () => late(false),
    () => left(),
    () => plain(),
    () => down(false),
    () => down(true),
    () => asked(),
    () => page("me"),
    () => page("them"),
  ];
  await Promise.all(
    partOf(jobs, process.argv.slice(2)).map(async (job) => {
      const from = Date.now();
      await job().catch((error: Error) => check(false, `${String(job).slice(6)} threw ${error.stack?.split("\n").slice(0, 5).join(" | ")}`));
      if (process.env["SAY_TIMES"]) quiet.log(String(job).slice(6), `${Date.now() - from} ms`);
    }),
  );
}
