/**
 * series-check (stage 8 PR 10, the friendly best of 3; src/lib/duel/series.ts): the rules, then the three server
 * functions (offerSeriesFn, answerSeriesFn, nextSeriesGameFn) through their real middleware against a local PostgreSQL
 * with every migration applied (scripts/server-fn-harness.ts, as server-functions-check).
 *
 * What it proves:
 * - fair to game 1's loser: only they make it count (a winner's offer leaves the start to them; their own offer carries
 *   it; a dead level starts level), first to two, a dead level replayed under the same number, at most five more games;
 * - the offer: either player of a finished two-player room, once at a time, 15 s to answer, only by the other player,
 *   Not now, run out, refused for three players and for anyone outside the room;
 * - accepted, the next game starts at once (the host's own Play again and Start), "Game n of 3", Play again held while
 *   the series is undecided, Next game recording each game once and ending the series at two wins;
 * - phones read the series with the room (its column granted) and can't write it.
 *
 * Needs the PostgreSQL 16 binaries (preinstalled on GitHub's ubuntu runners): without them it fails on CI and prints a
 * NOTE locally. No browser.
 */
import {
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
  type RestServer,
} from "./server-fn-harness";
import {
  acceptOffer,
  makeOffer,
  offerLeftMs,
  offerNeedsStart,
  offerOpen,
  readSeries,
  recordGame,
  SERIES_MAX_GAMES,
  SERIES_OFFER_MS,
  seriesGameLine,
  seriesPips,
  seriesScoreLine,
} from "../src/lib/duel/series";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

/* ------------------------------------------------------------------ 1. the rules */
{
  const NOW = 1_000_000;
  // Slot 1 won game 1 (index 0).
  const byWinner = makeOffer({ by: 1, to: 2, game: 0, firstWinner: 1, start: "counts", now: NOW });
  check(byWinner.counts === null, "rules: a winner's offer leaves the start to game 1's loser (whatever it sends)");
  check(!offerNeedsStart(1, 1) && offerNeedsStart(2, 1) && !offerNeedsStart(2, null), "rules: only game 1's loser picks the start in their own offer");
  const byLoserCounts = makeOffer({ by: 2, to: 1, game: 0, firstWinner: 1, start: "counts", now: NOW });
  const byLoserLevel = makeOffer({ by: 2, to: 1, game: 0, firstWinner: 1, start: "level", now: NOW });
  check(byLoserCounts.counts === true && byLoserLevel.counts === false, "rules: the loser's offer carries the start they picked");
  check(makeOffer({ by: 1, to: 2, game: 0, firstWinner: null, now: NOW }).counts === false, "rules: a dead level game 1 always starts level");
  check(offerOpen(byWinner, NOW + SERIES_OFFER_MS - 1) && !offerOpen(byWinner, NOW + SERIES_OFFER_MS), "rules: the offer is open for exactly 15 s");
  check(offerLeftMs(byWinner, NOW + 5_000) === 10_000 && offerLeftMs(byWinner, NOW + 20_000) === 0, "rules: the time left on an offer");

  const counts = acceptOffer(byWinner, "counts");
  check(counts.state === "active" && counts.counts === true && seriesScoreLine(counts, 1) === "1–0", "rules: game 1 counts: the series opens 1–0");
  check(seriesGameLine(counts, 1) === "Game 2 of 3", "rules: game 1 counts: the next game is game 2 of 3");
  const level = acceptOffer(byWinner, "level");
  check(seriesScoreLine(level, 1) === "0–0" && seriesGameLine(level, 1) === "Game 1 of 3", "rules: start level: 0–0, the next game is game 1 of 3");
  check(acceptOffer(byLoserLevel, "counts").counts === false, "rules: an offer whose start is set isn't changed by the answer");

  // 1–0, then slot 2 wins (1–1), then slot 1 wins: 2–1.
  let s = recordGame(counts, 1, 2);
  check(s.state === "active" && seriesScoreLine(s, 1) === "1–1" && seriesGameLine(s, 2) === "Game 3 of 3", "rules: 1–1 after game 2, game 3 next");
  check(recordGame(s, 1, 1) === s && recordGame(counts, 0, 2) === counts, "rules: a game is recorded once, and game 1 never again");
  s = recordGame(s, 2, 1);
  check(s.state === "done" && s.winner === 1 && seriesScoreLine(s, 1) === "2–1" && seriesScoreLine(s, 2) === "1–2", "rules: first to two takes it (2–1)");
  check(JSON.stringify(seriesPips(s, 1)) === "[true,false,true]" && JSON.stringify(seriesPips(s, 2)) === "[false,true,false]", "rules: the pips, gold for each game won");
  check(recordGame(s, 3, 2) === s, "rules: a decided series takes no more games");

  // A dead level doesn't count and is replayed under the same number.
  let d = recordGame(level, 1, null);
  check(seriesScoreLine(d, 1) === "0–0" && seriesGameLine(d, 2) === "Game 1 of 3", "rules: a dead level doesn't count and is replayed under the same number");
  for (let g = 2; g <= SERIES_MAX_GAMES; g++) d = recordGame(d, g, null);
  check(d.state === "done" && d.winner === null, `rules: after ${SERIES_MAX_GAMES} more games without a winner it ends level`);
  check(readSeries({ v: 2 }) === null && readSeries(null) === null && readSeries(s)?.winner === 1, "rules: only a stored series this code knows is read");
}

/* ------------------------------------------------------------------ 2. the server */
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const [ALI, BO, CY, DEE] = [uid(1), uid(2), uid(3), uid(4)];

const quietLog = console.log;
const quietWarn = console.warn;
console.log = (...args: unknown[]) => {
  const line = args.map(String).join(" ");
  if (/^\s*(FAIL|NOTE)|^series-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};

let db: LocalDb | null = null;
let rest: RestServer | null = null;
if (!postgresBin()) {
  console.log = quietLog;
  if (process.env["CI"]) {
    console.log("series-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL");
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the server part not run (CI runs it)");
} else {
  try {
    db = startLocalDb("series-check-");
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    db.psql(`INSERT INTO auth.users (id) VALUES ('${ALI}'), ('${BO}'), ('${CY}'), ('${DEE}')`);
    await installServerFnPlugin();
    await server(db, rest);
  } catch (err) {
    check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 3).join(" | ") : String(err)}`);
  } finally {
    await rest?.stop();
    db?.stop();
  }
}

async function server(db: LocalDb, rest: RestServer): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { createClient } = await import("@supabase/supabase-js");
  const { PHONE_DUEL_COLUMNS } = await import("../src/lib/data/roomReads");
  const call = callServerFn;
  const tok = { ali: userToken(ALI), bo: userToken(BO), cy: userToken(CY), dee: userToken(DEE) };
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  const series = (roomId: string) => readSeries(JSON.parse(q(`SELECT coalesce(series::text, 'null') FROM public.duels WHERE id = '${roomId}'`)));
  const games = (roomId: string) => Number(q(`SELECT jsonb_array_length(tournament_history) FROM public.duels WHERE id = '${roomId}'`));
  const status = (roomId: string) => q(`SELECT status FROM public.duels WHERE id = '${roomId}'`);
  /** Ends the room's game as if played: every round's results stored, `winner` ahead, the room finished. */
  const finish = (roomId: string, winner: 1 | 2) => {
    const rounds = Number(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`));
    q(`DELETE FROM public.round_results WHERE duel_id = '${roomId}'`);
    for (let r = 1; r <= rounds; r++)
      for (const slot of [1, 2])
        q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ('${roomId}', ${slot}, ${r}, ${slot === winner ? 150 : 100}, true, 1000)`);
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal', current_round = ${rounds} WHERE id = '${roomId}'`);
  };
  const room = async (players: [string, string][]) => {
    const made = await call(duel.createRoomFn, { displayName: players[0]![0] }, players[0]![1]);
    for (const [name, token] of players.slice(1)) await call(duel.joinRoomFn, { roomCode: made.roomCode, displayName: name }, token);
    const started = await call(duel.startRoomFn, { roomId: made.roomId }, players[0]![1]);
    if (!started.ok) throw new Error(`start: ${started.message}`);
    return made.roomId as string;
  };

  // Ali (host, slot 1) beats Bo (slot 2) in game 1.
  const id = await room([["Ali", tok.ali], ["Bo", tok.bo]]);
  const early = await call(duel.offerSeriesFn, { roomId: id }, tok.ali);
  check(early.ok === false, "offer: refused while the game is being played");
  finish(id, 1);

  const loserBare = await call(duel.offerSeriesFn, { roomId: id }, tok.bo);
  check(loserBare.ok === false && /how it starts/.test(loserBare.message), "offer: game 1's loser has to say how it starts");
  check(await call(duel.offerSeriesFn, { roomId: id }, tok.dee).then(() => false, () => true), "offer: a device outside the room is refused");
  const made = await call(duel.offerSeriesFn, { roomId: id }, tok.ali);
  const offer = series(id);
  check(made.ok === true && offer?.state === "offered" && offer.by === 1 && offer.to === 2 && offer.counts === null, `offer: the winner offers; the loser will decide the start (${JSON.stringify(offer)})`);
  check(!!offer && offer.until - offer.at === 15_000 && offer.first.game === 0 && offer.first.winner === 1, "offer: 15 s to answer, game 1 and its winner stored");
  check((await call(duel.offerSeriesFn, { roomId: id }, tok.ali)).ok === true && series(id)?.at === offer?.at, "offer: offering again changes nothing");
  check((await call(duel.offerSeriesFn, { roomId: id, start: "level" }, tok.bo)).ok === false, "offer: the other player can't offer over an open offer");
  check((await call(duel.answerSeriesFn, { roomId: id, accept: true }, tok.ali)).ok === false, "answer: the offering player can't answer their own offer");
  const bare = await call(duel.answerSeriesFn, { roomId: id, accept: true }, tok.bo);
  check(bare.ok === false && /how it starts/.test(bare.message), "answer: the loser answering a winner's offer has to pick the start");

  // Phones: the series reads with the room; it can't be written from a phone.
  const bo = createClient(rest.url, ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${tok.bo}` } },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
  const read = await bo.from("duels").select(PHONE_DUEL_COLUMNS).eq("id", id).maybeSingle();
  check(!read.error && readSeries((read.data as { series?: unknown } | null)?.series)?.state === "offered", `phone: the series reads with the room (${read.error?.message ?? "ok"})`);
  await bo.from("duels").update({ series: null }).eq("id", id);
  check(series(id)?.state === "offered", "phone: a phone can't write the series");

  const accepted = await call(duel.answerSeriesFn, { roomId: id, accept: true, start: "counts" }, tok.bo);
  const active = series(id);
  check(accepted.ok === true && active?.state === "active" && active.counts === true, `answer: accepted, game 1 counts (${JSON.stringify(accepted)})`);
  check(status(id) !== "finished" && status(id) !== "waiting" && games(id) === 1, `accepted: the next game starts at once (${status(id)}, ${games(id)} archived)`);
  check(!!active && seriesGameLine(active, games(id)) === "Game 2 of 3", "accepted: the room plays game 2 of 3");

  // Game 2: Bo wins (1–1). Play again is held; Next game records it and starts game 3.
  finish(id, 2);
  const again = await call(duel.rematchFn, { roomId: id }, tok.ali);
  check(again.ok === false && /Next game/.test(again.message), "series: Play again is held while the series is undecided");
  const next = await call(duel.nextSeriesGameFn, { roomId: id }, tok.bo);
  const afterTwo = series(id);
  check(next.ok === true && afterTwo?.state === "active" && afterTwo.games.length === 1 && seriesScoreLine(afterTwo, 1) === "1–1", `next game: game 2 recorded, 1–1 (${JSON.stringify(afterTwo?.games)})`);
  check(games(id) === 2 && status(id) !== "finished" && seriesGameLine(afterTwo!, games(id)) === "Game 3 of 3", "next game: game 3 of 3 starts");

  // Game 3: Ali wins, 2–1.
  finish(id, 1);
  const last = await call(duel.nextSeriesGameFn, { roomId: id }, tok.ali);
  const done = series(id);
  check(last.ok === true && (last as { decided?: boolean }).decided === true, "next game: the deciding game ends the series");
  check(done?.state === "done" && done.winner === 1 && seriesScoreLine(done, 1) === "2–1" && status(id) === "finished", "next game: Ali wins 2–1 and the room stays on its final screen");
  check((await call(duel.nextSeriesGameFn, { roomId: id }, tok.ali)).ok === false && series(id)?.games.length === 2, "next game: nothing more once decided");

  // A new offer by the loser carries its start; Not now; an offer run out.
  const loser = await call(duel.offerSeriesFn, { roomId: id, start: "level" }, tok.bo);
  check(loser.ok === true && series(id)?.counts === false && series(id)?.by === 2, "offer: a decided series can be followed by a new offer, the loser's start kept");
  check((await call(duel.answerSeriesFn, { roomId: id, accept: false }, tok.ali)).ok === true && series(id)?.state === "declined", "answer: Not now");
  await call(duel.offerSeriesFn, { roomId: id }, tok.ali);
  q(`UPDATE public.duels SET series = jsonb_set(series, '{until}', to_jsonb((series->>'at')::bigint)) WHERE id = '${id}'`);
  const late = await call(duel.answerSeriesFn, { roomId: id, accept: true, start: "level" }, tok.bo);
  check(late.ok === false && /run out/.test(late.message) && status(id) === "finished", "answer: an offer past its 15 s can't be accepted");
  check((await call(duel.rematchFn, { roomId: id }, tok.ali)).ok === true, "Play again works again once the series isn't being played");

  // Three players: no best of 3.
  const three = await room([["Ali", tok.ali], ["Cy", tok.cy], ["Dee", tok.dee]]);
  finish(three, 1);
  const trio = await call(duel.offerSeriesFn, { roomId: three }, tok.ali);
  check(trio.ok === false && /two players/.test(trio.message), "offer: refused in a room of three");
}

console.log = quietLog;
console.warn = quietWarn;
console.log(`series-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS: the friendly best of 3 is fair to game 1's loser, offered and answered in 15 s, first to two, server-only writes.");
