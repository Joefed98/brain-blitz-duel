/**
 * The scripted players of the rated checks (rated-play-check, rated-broken-log-check): testers with accounts who search,
 * press Ready, send real answers and tap Continue through the server functions a phone calls, on a local database
 * (server-fn-harness.ts), and what their rated screens then show (w3Binding.ts). Only the clock is hurried, by moving a
 * phase's stored start back.
 */
import { readFileSync } from "node:fs";

import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { honestRun, PHONE_LOGS, samePlayer } from "./honest-logs";
import { callServerFn as call, userToken } from "./server-fn-harness";

/** The player whose phone is speaking (the binding's session). */
let phone = "";
export const phoneToken = () => (phone ? userToken(phone) : null);

export type Check = (ok: boolean, label: string) => boolean;

/** A stored run's log as the phone that plays it sends it, checkpoints included (some were stored without them). */
const sentByPhone = (puzzle: PuzzleData, answer: string): string => (PHONE_LOGS[puzzle.type] ? honestRun(puzzle, samePlayer(puzzle, answer), []).at(-1)!.answer : answer);

export async function ratedPhones(name: string, q: (sql: string) => string, check: Check) {
  const fns = await import("../src/lib/rated/rated.functions");
  const duel = await import("../src/lib/duel/duel.functions");
  const { bindW3 } = await import("../src/lib/rated/w3Binding");
  const { buildRoomPuzzles } = await import("../src/lib/duel/generate.server");
  const { gameVersionOf } = await import("../src/lib/rated/matchmaking");
  const { dealtSignature } = await import("../src/lib/duel/dealSignature");
  const { splitPuzzle } = await import("../src/lib/duel/secrets");
  const { stampLogRev } = await import("../src/lib/duel/brokenLog");
  const { stampPlaceRev } = await import("../src/lib/duel/placeRule");
  const { stampFairRev } = await import("../src/lib/duel/fairRule");
  const { puzzleTimeLimitMs } = await import("../src/lib/duel/catalogue");
  const { perfectAnswer } = await import("./rated-play-answers");
  const { supabase } = await import("../src/integrations/supabase/client");

  /* ---------------------------------------------------------------- the phones */

  let made = 0;
  /** A new tester with an account. */
  const player = (): string => {
    const n = ++made;
    const id = `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    q(`INSERT INTO auth.users (id) VALUES ('${id}');
       SET session_replication_role = replica;
       INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number)
       VALUES ('${id}', 'Player_${n}', 'player_${n}', ${n % 32}, DATE '1990-01-01', ${n + 10});
       INSERT INTO shop.testers (user_id, note) VALUES ('${id}', '${name}')`);
    return id;
  };
  const auth = supabase.auth as unknown as { getSession: () => Promise<unknown> };
  auth.getSession = async () => ({ data: { session: phone ? { user: { id: phone }, access_token: userToken(phone) } : null }, error: null });
  (supabase as unknown as { rpc: (name: string) => Promise<unknown> }).rpc = async (name) =>
    name === "my_public_id" ? { data: q(`SELECT public.public_id_of('${phone}')`), error: null } : { data: null, error: { message: "not found" } };
  const screens = await bindW3();
  /** What this player's rated screens read. */
  const on = async <T>(who: string, read: () => Promise<T>): Promise<T> => {
    phone = who;
    try {
      return await read();
    } finally {
      phone = "";
    }
  };
  const resultOf = async (who: string, matchId: string) => {
    const r = await on(who, () => screens.result(matchId));
    return r && !("aborted" in r) ? r : null;
  };

  type Choice = "mixed" | "puzzles" | "arcade";
  /** Both search; the match both are found in. */
  const pair = async (a: string, b: string, choice: Choice = "mixed") => {
    for (const u of [a, b]) {
      const joined = await call(fns.ratedQueueJoinFn, { format: "bo3", choice }, userToken(u));
      if (!joined.ok) throw new Error(`the queue refused a player: ${joined.message}`);
    }
    const mine = await call(fns.ratedQueuePollFn, {}, userToken(a));
    const theirs = await call(fns.ratedQueuePollFn, {}, userToken(b));
    if (mine.state !== "found" || theirs.state !== "found" || mine.match.matchId !== theirs.match.matchId) throw new Error(`no pair (${mine.state}, ${theirs.state})`);
    // Everything about the match happened two minutes ago, so its first game's intro is behind it when it is hurried on.
    age(mine.match.matchId);
    return { id: mine.match.matchId as string, room: mine.match.roomId as string };
  };
  const age = (matchId: string) =>
    q(`UPDATE public.mm_matches SET created_at = created_at - interval '2 minutes', intro_at = intro_at - interval '2 minutes' WHERE id = '${matchId}'`);
  const hurry = (room: string, seconds = 600) => q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${seconds} seconds' WHERE id = '${room}'`);
  const phaseOf = (room: string) => {
    const [status, phase, round] = q(`SELECT status || ',' || phase || ',' || current_round FROM public.duels WHERE id = '${room}'`).split(",");
    return { status: status!, phase: phase!, round: Number(round) };
  };
  const beat = async (room: string, who: readonly string[]) => {
    for (const u of who) await call(duel.heartbeatFn, { roomId: room }, userToken(u));
  };
  /** The room moves on by its timers, everyone in `here` still on it, until `stop` (or it finishes). */
  const until = async (room: string, here: readonly string[], stop: (p: ReturnType<typeof phaseOf>) => boolean) => {
    for (let i = 0; i < 40; i++) {
      const p = phaseOf(room);
      if (p.status !== "in_progress" || stop(p)) return p;
      await beat(room, here);
      if (p.phase === "intro") for (const u of here) await call(duel.readyUpFn, { roomId: room, roundNumber: p.round }, userToken(u));
      hurry(room);
      await call(duel.advancePhaseFn, { roomId: room }, userToken(here[0]!));
    }
    return phaseOf(room);
  };
  const toPuzzle = async (room: string, round: number, here: readonly string[]) => {
    const p = await until(room, here, (x) => x.phase === "puzzle" && x.round === round);
    if (p.phase !== "puzzle" || p.round !== round) throw new Error(`game ${round} never started (${JSON.stringify(p)})`);
    // Two seconds of the game are left, so an answer's own times are all inside what the server has seen pass.
    const pub = JSON.parse(q(`SELECT puzzles_public->${round - 1} FROM public.duel_secrets WHERE duel_id = '${room}'`)) as PuzzleData;
    hurry(room, Math.max(4, Math.round(puzzleTimeLimitMs(pub) / 1000) - 2));
  };
  const answer = (room: string, round: number, who: string, text: string) =>
    call(duel.submitAnswerFn, { roomId: room, roundNumber: round, answer: text, msRemaining: 2_000 }, userToken(who));
  /** Both players answer game `round`; the room is left on that game's result. */
  const playGame = async (room: string, round: number, answers: readonly [who: string, text: string | null][]) => {
    const here = answers.map(([u]) => u);
    await toPuzzle(room, round, here);
    for (const [who, text] of answers) {
      if (text === null) continue;
      const sent = await answer(room, round, who, text);
      if (!sent.ok) throw new Error(`game ${round}: the answer was refused (${sent.message})`);
    }
    await until(room, here, (p) => p.phase === "result");
  };
  const scoreOf = (room: string, slot: number, round: number) =>
    Number(q(`SELECT coalesce(max(score), -1) FROM public.round_results WHERE duel_id = '${room}' AND player_slot = ${slot} AND round_number = ${round}`));

  /* ---------------------------------------------------------------- the games and real answers to them */

  const stored = (JSON.parse(readFileSync("scripts/fixtures/replay-runs.json", "utf8")) as { runs: { type: PuzzleType; puzzle: PuzzleData; answer: string; score: number }[] }).runs;
  type Deal = { puzzle: PuzzleData; answer: string; score: number | null };
  /** The games every scripted match plays unless it says otherwise: on Ranked's roster, or its recorded runs are no opponents. */
  const TRIO: PuzzleType[] = ["pinball", "breaker", "racing"];
  const deals = new Map<PuzzleType, Deal | null>();
  /** A deal of the game on today's stamp with a real answer to it: a stored run, or the fairness kits' play. */
  const dealOf = (type: PuzzleType): Deal | null => {
    if (!deals.has(type)) {
      const run = stored.find((r) => r.type === type && gameVersionOf(r.puzzle) === dealtSignature(type) && r.score > 0);
      if (run) deals.set(type, { puzzle: run.puzzle, answer: sentByPhone(run.puzzle, run.answer), score: run.score });
      else {
        const puzzle = buildRoomPuzzles({ seed: 20_261_224, roundOrder: [type], recent: [], recentBankKeys: new Set() }).puzzles[0]!;
        const text = perfectAnswer(puzzle);
        deals.set(type, text ? { puzzle, answer: text, score: null } : null);
      }
    }
    return deals.get(type) ?? null;
  };
  /** The match plays these games instead of its own deal, before its first game is shown (`old`: dealt before logRev and fairRev). */
  const setGames = (room: string, types: readonly PuzzleType[], old = false) => {
    const split = types.map((t) => stampPlaceRev(dealOf(t)!.puzzle)).map((p) => splitPuzzle(old ? p : stampFairRev(stampLogRev(p))));
    const json = (x: unknown) => `$j$${JSON.stringify(x)}$j$::jsonb`;
    q(`UPDATE public.duel_secrets SET puzzles_public = ${json(split.map((s) => s.pub))}, puzzles_private = ${json(split.map((s) => s.priv))} WHERE duel_id = '${room}';
       UPDATE public.duels SET round_order = ${json(types)} WHERE id = '${room}'`);
  };
  const good = (type: PuzzleType) => dealOf(type)!.answer;
  /** A player who does nothing: the empty answer a phone sends at the buzzer. */
  const idle = (_type: PuzzleType) => "";

  /* ---------------------------------------------------------------- ratings */

  type Ratings = Record<string, number>;
  const ratingsOf = (who: string): Ratings => JSON.parse(q(`SELECT coalesce(jsonb_object_agg(key, rating), '{}'::jsonb) FROM public.rated_ratings WHERE player_id = '${who}'`));
  const matchesOf = (who: string) => Number(q(`SELECT coalesce(max(matches), 0) FROM public.rated_profiles WHERE player_id = '${who}'`));
  const deltasOf = (matchId: string, who: string): { result: string; moved: boolean; changes: { key: string; before: number; after: number; delta: number }[] } | null => {
    const raw = q(`SELECT coalesce(outcome, 'null'::jsonb) FROM public.rated_matches WHERE match_id = '${matchId}'`);
    const out = raw ? (JSON.parse(raw) as { playerId: string }[] | null) : null;
    return (out?.find((p) => p.playerId === who) as never) ?? null;
  };
  const START = 1000;

  /** Both ratings after one match between two new players: up for the winner, down for the loser, level for a draw. */
  const ratedOnce = (label: string, matchId: string, a: string, b: string, want: "a" | "b" | "draw") => {
    const [ra, rb] = [ratingsOf(a), ratingsOf(b)];
    const keys = Object.keys(ra);
    // The pool's rating, and no category against it (two games of one category, won one each, leave that one level).
    const pools = (r: Ratings) => ["puzzles", "arcade"].filter((k) => k in r).map((k) => r[k]!);
    const up = (r: Ratings) => keys.length > 0 && pools(r).every((x) => x > START) && Object.values(r).every((x) => x > START - 0.001);
    const down = (r: Ratings) => keys.length > 0 && pools(r).every((x) => x < START) && Object.values(r).every((x) => x < START + 0.001);
    const level = (r: Ratings) => keys.length > 0 && pools(r).every((x) => Math.abs(x - START) < 0.001);
    const ok = want === "draw" ? level(ra) && level(rb) : want === "a" ? up(ra) && down(rb) : down(ra) && up(rb);
    check(ok && matchesOf(a) === 1 && matchesOf(b) === 1, `${label}: both ratings move for ${want === "draw" ? "a draw" : "the result"}, once (${JSON.stringify(ra)} v ${JSON.stringify(rb)})`);
    check(q(`SELECT status FROM public.mm_matches WHERE id = '${matchId}'`) === "settled", `${label}: the match is settled`);
  };
  /** The result screen's numbers are the stored ones, on both phones. */
  const shown = async (label: string, m: { id: string; room: string }, a: string, b: string, want: { a: "won" | "lost" | "drawn"; games: [number, number] }) => {
    const [va, vb] = [await resultOf(a, m.id), await resultOf(b, m.id)];
    if (!check(!!va && !!vb, `${label}: both phones get the result`)) return;
    const flip = { won: "lost", lost: "won", drawn: "drawn" } as const;
    check(va!.outcome === want.a && vb!.outcome === flip[want.a], `${label}: the result screens say ${want.a} and ${flip[want.a]} (${va!.outcome}, ${vb!.outcome})`);
    check(va!.myGames === want.games[0] && va!.theirGames === want.games[1] && vb!.myGames === want.games[1] && vb!.theirGames === want.games[0],
      `${label}: games won ${want.games.join("–")} on both (${va!.myGames}–${va!.theirGames}, ${vb!.myGames}–${vb!.theirGames})`);
    const same = va!.games.every((g, i) => g.myScore === Math.max(0, scoreOf(m.room, 1, i + 1)) && g.theirScore === Math.max(0, scoreOf(m.room, 2, i + 1)) && vb!.games[i]!.myScore === g.theirScore && vb!.games[i]!.theirScore === g.myScore);
    check(same, `${label}: each game's scores are the stored ones, on both`);
    const box = { won: "win", lost: "loss", drawn: "draw" } as const;
    check(deltasOf(m.id, a)?.result === box[va!.outcome] && deltasOf(m.id, b)?.result === box[vb!.outcome],
      `${label}: the result shown is the result rated (${va!.outcome} v ${deltasOf(m.id, a)?.result}, ${vb!.outcome} v ${deltasOf(m.id, b)?.result})`);
  };
  const free = async (label: string, who: string) => {
    const again = await call(fns.ratedQueueJoinFn, { format: "bo3", choice: "mixed" }, userToken(who));
    check(again.ok === true, `${label}: they can search again (${again.ok ? "ok" : again.message})`);
    await call(fns.ratedQueueLeaveFn, {}, userToken(who));
  };

  return { fns, duel, START, TRIO, age, answer, beat, dealOf, deltasOf, free, good, hurry, idle, matchesOf, on, pair, phaseOf, playGame, player, ratedOnce, ratingsOf, resultOf, scoreOf, screens, setGames, shown, stored, toPuzzle, until };
}
