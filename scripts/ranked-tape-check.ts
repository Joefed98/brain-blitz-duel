/**
 * ranked-tape-check (2 Jan 2027; docs/rated/tape.md): the tale of the tape's figures, and when it shows. The real server
 * functions and the real ratings engine on a local PostgreSQL 16 with every migration applied
 * (scripts/fixtures/reliabilityHarness.ts). No browser.
 *
 * What it proves:
 * - each player's record, win rate, best game and last five are the engine's own stored results, and the head to head is the
 *   same from both sides;
 * - a match that didn't count is in no record, a flagged run's score is nobody's best, and a first meeting says so;
 * - only the match's own two players are answered; a block shows nothing of the other; a recorded run's owner's figures show
 *   only where they aren't hidden outside rooms; no phone can run the function itself;
 * - a new match between two phones that know the accept step opens on the tape, four seconds on the room's clock; rivals keep
 *   their own page, and an older page's match, or an older room, keeps its six seconds;
 * - asking writes nothing.
 *
 *   bun scripts/ranked-tape-check.ts
 */
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("ranked-tape-check", "the tape shows the stored figures, to the two players alone, and only on matches made for it.", async ({ check, section, q }) => {
  const rated = await import("../src/lib/rated/rated.server");
  const ratings = await import("../src/lib/rated/ratings.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { setRatingsBackend } = await import("../src/lib/rated/ratingsAdapter.server");
  const { ratedTapeFn } = await import("../src/lib/rated/before.functions");
  const { hasTape, prepareMs, TAPE_MS } = await import("../src/lib/duel/momentTimings");
  const { DUEL_START_MS, ROUND_TITLE_MS } = await import("../src/lib/duel/startPresentation");
  const { dealtSignature } = await import("../src/lib/duel/dealSignature");
  const { better, recordText, winRate } = await import("../src/lib/rated/tape");
  const mt = await import("../src/lib/rated/match");
  const { RANKED_ROSTER } = await import("../src/lib/duel/rankedRoster");
  type Tape = import("../src/lib/rated/tape").Tape;
  const client = await adminDb();

  const PLAYERS = Array.from({ length: 24 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id, is_anonymous, email) SELECT u, false, 't' || n || '@example.com' FROM unnest(ARRAY[${PLAYERS.map((u) => `'${u}'`).join(",")}]::uuid[]) WITH ORDINALITY AS x(u, n)`);
  PLAYERS.forEach((u, i) => q(`SELECT public.create_profile('${u}', 'Tape_${i}', 2::smallint, DATE '1990-01-01', NULL)`));
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'ranked-tape-check' FROM unnest(ARRAY[${PLAYERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);
  const [A, B, C, D] = PLAYERS as [string, string, string, string];
  const [one, two] = [...RANKED_ROSTER].filter((t) => mt.gamePool(t) === "puzzles") as [never, never];

  let seq = 0;
  const DAY = 86_400_000;
  /** One finished match between two live players, `ago` days back, through the real engine. */
  async function play(a: string, b: string, scores: [number, number][], ago: number, type = one) {
    const matchId = `20000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
    const out = await ratings.recordRatedMatch(client, {
      matchId,
      format: { kind: "duel", bestOf: 3 },
      choice: "puzzles",
      players: [{ playerId: a, side: "live" }, { playerId: b, side: "live" }],
      games: scores.map(([x, y]) => ({ type, pool: mt.gamePool(type)!, category: mt.gameCategory(type)!, version: "classic", signature: dealtSignature(type), scores: { [a]: x, [b]: y } })),
    } as never, Date.now() - ago * DAY);
    if (!out.ok) throw new Error(`play: ${JSON.stringify(out)}`);
    return matchId;
  }
  /** A ranked 1v1 about to be played, as the tape is asked about. */
  const about = (a: string, b: string | null, owner: string | null = null) => {
    const id = `30000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
    q(`SET session_replication_role = replica; INSERT INTO public.mm_matches (id, kind, format, choice${owner ? ", recorded_owner, recorded_key" : ""}) VALUES ('${id}', '${owner ? "recorded" : "live"}', 'bo3', 'mixed'${owner ? `, '${owner}', 'run'` : ""});
       INSERT INTO public.mm_match_players (match_id, user_id, slot, rating_before, placement) VALUES ('${id}', '${a}', 1, 1500, false)${b ? `, ('${id}', '${b}', 2, 1500, false)` : ""}`);
    return id;
  };
  const ask = (u: string, id: string) => callServerFn(ratedTapeFn as never, { matchId: id } as never, accountToken(u)) as Promise<Tape | null>;
  const W: [number, number][] = [[150, 100], [140, 90]];
  const L: [number, number][] = [[100, 150], [90, 140]];

  await section("the figures", async () => {
    const first = about(A, B);
    const empty = await ask(A, first);
    check(!!empty && empty.me.record?.wins === 0 && recordText(empty.me.record) === "–" && empty.me.best === null && empty.me.last.length === 0 && empty.met?.latest.length === 0, "nothing played: dashes, and a first meeting");

    // A beats B, loses to B, beats B; and A beats C twice, once with the best score of all in another game.
    for (const [o, s, ago, t] of [[B, W, 6, one], [B, L, 5, one], [C, W, 4, one], [B, W, 3, one], [C, [[187, 20], [101, 30]], 2, two]] as [string, [number, number][], number, never][]) await play(A, o, s, ago, t);
    const id = about(A, B);
    const stored = q(`SELECT md5(string_agg(t::text, '|' ORDER BY t::text)) FROM public.rated_match_players t`);
    const [a, b] = [await ask(A, id), await ask(B, id)];
    check(!!a && a.me.last.join() === "win,loss,win,win,win", `the last five, newest last (${a?.me.last})`);
    check(a?.me.best?.type === two && a.me.best.score === 187, `the best game, by its stored score (${a?.me.best?.type} ${a?.me.best?.score})`);
    check(a?.them.best?.type === one && a.them.best.score === 150 && a.them.last.join() === "loss,win,loss", "and the other player's, from theirs");
    const counted = (u: string, r: string) => Number(q(`SELECT count(*) FROM public.rated_match_players WHERE player_id = '${u}' AND side = 'live' AND counted AND result = '${r}'`));
    check(a?.me.record?.wins === counted(A, "win") && a.me.record.losses === counted(A, "loss") && counted(A, "win") === 4, `the record is the counted results (${JSON.stringify(a?.me.record)})`);
    check(winRate(a!.me.record) === 80 && recordText(a!.me.record) === "4–1", "80 %, 4–1");
    check(a?.met?.wins === 2 && a.met.losses === 1 && a.met.latest.join() === "win,loss,win", `head to head 2–1 (${JSON.stringify(a?.met)})`);
    check(b?.met?.wins === 1 && b.met.losses === 2 && b.met.latest.join() === "loss,win,loss" && JSON.stringify(b.me) === JSON.stringify(a?.them) && JSON.stringify(b.them) === JSON.stringify(a?.me), "the same fight from the other side");
    check(better(winRate(a!.me.record), winRate(a!.them.record)) === "me" && better(5, 5) === null && better(null, 5) === null, "the better figure is the bright one; level or missing, neither");
    check(stored === q(`SELECT md5(string_agg(t::text, '|' ORDER BY t::text)) FROM public.rated_match_players t`), "asking changed no stored result");

    // One that didn't count, and one frozen for a flagged run.
    const extra = await play(A, D, L, 1);
    q(`SET session_replication_role = replica; UPDATE public.rated_match_players SET counted = false, frozen = 'flagged_run' WHERE match_id = '${extra}'`);
    q(`SET session_replication_role = replica; UPDATE public.rated_games SET scores = jsonb_build_object('${A}', 200, '${D}', 199) WHERE match_id = '${extra}'`);
    const after = await ask(A, id);
    check(JSON.stringify(after) === JSON.stringify(a), "a match that didn't count, or was frozen, is nowhere in it");
    const d = await ask(A, about(A, D));
    check(d?.them.best === null && d.met?.latest.length === 0, "nor in the other player's");
  });

  await section("who is told", async () => {
    const id = about(A, B);
    check((await ask(C, id)) === null, "nobody but the match's two players");
    q(`SET session_replication_role = replica; INSERT INTO public.player_blocks (blocker_id, blocked_id) VALUES ('${B}', '${A}')`);
    const blocked = await ask(A, id);
    check(blocked?.them.record === null && blocked.them.best === null && blocked.them.last.length === 0 && blocked.met === null && blocked.me.record?.wins === 4, "a block either way: nothing of them, all of mine");
    q(`SET session_replication_role = replica; DELETE FROM public.player_blocks WHERE blocker_id = '${B}'`);
    const run = about(A, null, B);
    const seen = await ask(A, run);
    check(seen?.them.best?.score === 150 && seen.met === null, "a recorded run's owner: their figures, and no head to head");
    check(q(`SELECT has_function_privilege('authenticated', 'public.rated_tape(uuid, uuid, timestamptz)', 'EXECUTE') OR has_function_privilege('anon', 'public.rated_tape(uuid, uuid, timestamptz)', 'EXECUTE')`) === "f", "no phone runs the function itself");
  });

  await section("when it shows", async () => {
    // The matches asked about above are not being played.
    q(`SET session_replication_role = replica; DELETE FROM public.mm_match_players; DELETE FROM public.mm_matches`);
    setRatingsBackend({ matchRating: async () => ({ rating: 1500, placement: false }), recordRatedMatch: async () => ({ ok: false, reason: "check" }) as never, startingRating: 1500, beginnerMax: 1500 });
    const room = async (a: string, b: string, accepts: boolean) => {
      q(`DELETE FROM public.mm_queue`);
      for (const u of [a, b]) {
        const j = await rated.joinQueue(client, u, { format: "bo3", choice: "mixed" }, Date.now() - 5_000, undefined, accepts ? { accepts: true } : {});
        if (!j.ok) throw new Error(j.message);
      }
      let p = await rated.pollQueue(client, a, Date.now());
      if (p.state === "offer") {
        await rated.pollQueue(client, b, Date.now());
        await rated.answerOfferedMatch(client, a, p.match.matchId, true, Date.now());
        p = await rated.answerOfferedMatch(client, b, p.match.matchId, true, Date.now());
      }
      if (p.state !== "found") throw new Error(`not found: ${p.state}`);
      const row = JSON.parse(q(`SELECT json_build_object('selected_categories', selected_categories, 'started', phase_started_at) FROM public.duels WHERE id = '${p.match.roomId}'`)) as { selected_categories: string[]; started: string };
      const intro = Date.parse(JSON.parse(q(`SELECT to_json(intro_at) FROM public.mm_matches WHERE id = '${p.match.matchId}'`)) as string);
      return { row: row as never, tape: hasTape(row as never), ms: prepareMs(row as never, 2), gap: intro - Date.parse(row.started) };
    };
    const fresh = await room(PLAYERS[10]!, PLAYERS[11]!, true);
    check(fresh.tape && fresh.ms === TAPE_MS && TAPE_MS === 4_000, `a match both accepted opens on the tape, four seconds (${fresh.ms})`);
    check(Math.abs(fresh.gap - TAPE_MS - ROUND_TITLE_MS) < 50, `and the first game's title and introduction follow it on the server's clock (${fresh.gap} ms)`);
    const old = await room(PLAYERS[12]!, PLAYERS[13]!, false);
    check(!old.tape && old.ms === DUEL_START_MS && Math.abs(old.gap - DUEL_START_MS - ROUND_TITLE_MS) < 50, `an older page's match keeps Prepare to Duel (${old.ms}, ${old.gap})`);
    const rivals = await room(A, B, true);
    check(!rivals.tape && rivals.ms === DUEL_START_MS, "rivals, who have met three times, keep their own page");
  });
});
