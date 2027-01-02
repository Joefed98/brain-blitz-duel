/**
 * ranked-accept-check (2 Jan 2027; docs/rated/accept.md): Accept and Decline on a ranked 1v1. The real server functions on a
 * local PostgreSQL 16 with every migration applied (scripts/fixtures/reliabilityHarness.ts). No browser.
 *
 * What it proves:
 * - a pair is offered with nothing made: no room, no deal, no match, and no use of a recorded run, until both are in;
 * - both accepting makes exactly one match, however the two accepts land, and both players find the same one;
 * - a decline, or a ring that runs out, puts the other straight back to searching with the place and wait they had, takes
 *   whoever missed it out, and makes them wait, on the ladder set-up leaves are on, the first at a minute; nobody is held;
 * - a player whose phone never showed the offer is not charged for it, and the first set-up leave is still free;
 * - a page opened before this step is paired exactly as before; one side of a pair that doesn't know it counts as in;
 * - a recorded opponent is offered the same way, and the offer says nothing of how the run went;
 * - a match that can't be made sends both back with nothing counted;
 * - no phone can read or call any of it.
 *
 *   bun scripts/ranked-accept-check.ts
 */
import { clearFaults, fault } from "./fixtures/dbFaults";
import { runReliability, uid } from "./fixtures/reliabilityHarness";
import { accountToken, callServerFn } from "./server-fn-harness";

await runReliability("ranked-accept-check", "a ranked match is made only once both players accept, and nobody is left waiting.", async ({ check, section, q }) => {
  const rated = await import("../src/lib/rated/rated.server");
  const { setRatingsBackend } = await import("../src/lib/rated/ratingsAdapter.server");
  const { adminDb } = await import("../src/lib/data/db.server");
  const before = await import("../src/lib/rated/before.functions");
  const { RATED_MISS_WAIT_MS, RATED_ABORT_COOLDOWN } = await import("../src/config/ratedConfig");
  const { ACCEPT_HEAR_MS, ACCEPT_MS } = await import("../src/lib/rated/matchmaking");
  const client = await adminDb();

  const PLAYERS = Array.from({ length: 60 }, (_, i) => uid(i + 1));
  q(`INSERT INTO auth.users (id) VALUES ${PLAYERS.map((u) => `('${u}')`).join(", ")}`);
  q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
    ${PLAYERS.map((u, i) => `('${u}', 'Seat${i}', 'seat${i}', ${i % 32}, DATE '1990-01-01', ${i + 40})`).join(", ")}`);
  q(`INSERT INTO shop.testers (user_id, note) SELECT u, 'ranked-accept-check' FROM unnest(ARRAY[${PLAYERS.map((u) => `'${u}'`).join(",")}]::uuid[]) AS u ON CONFLICT DO NOTHING`);
  setRatingsBackend({ matchRating: async () => ({ rating: 1500, placement: false }), recordRatedMatch: async () => ({ ok: false, reason: "check" }) as never, startingRating: 1500, beginnerMax: 1500 });

  let next = 0;
  const fresh = () => PLAYERS[next++]!;
  const BO3 = { format: "bo3", choice: "mixed" } as const;
  const join = async (u: string, at: number, accepts = true) => {
    const j = await rated.joinQueue(client, u, BO3, at, undefined, accepts ? { accepts: true } : {});
    if (!j.ok) throw new Error(`join: ${j.message}`);
  };
  /** Two searching players who both know the step, offered to each other: `a` has seen it, `b` too unless told not. */
  async function offered({ bSees = true, aKnows = true, bKnows = true, waited = 5_000 } = {}) {
    const [a, b] = [fresh(), fresh()];
    const t = Date.now();
    await join(b, t - waited, bKnows);
    await join(a, t - waited, aKnows);
    const pa = await rated.pollQueue(client, a, Date.now());
    const pb = bSees ? await rated.pollQueue(client, b, Date.now()) : null;
    return { a, b, pa, pb, id: q(`SELECT match_id FROM public.mm_queue WHERE user_id = '${a}'`), joined: t - waited };
  }
  const made = () => Number(q(`SELECT (SELECT count(*) FROM public.mm_matches) + (SELECT count(*) FROM public.duels)`));
  const inQueue = (u: string) => q(`SELECT count(*) FROM public.mm_queue WHERE user_id = '${u}'`) === "1";
  const free = (u: string) => q(`SELECT count(*) FROM public.mm_queue WHERE user_id = '${u}' AND match_id IS NULL`) === "1";
  const clear = () => q(`DELETE FROM public.mm_queue`);
  const late = (id: string) => q(`UPDATE public.mm_offers SET ends_at = clock_timestamp() - interval '2 seconds' WHERE match_id = '${id}'`);
  const say = (u: string, id: string, yes: boolean) => rated.answerOfferedMatch(client, u, id, yes, Date.now());

  await section("an offer makes nothing", async () => {
    const was = made();
    const { a, b, pa, pb, id } = await offered();
    check(pa.state === "offer" && pb?.state === "offer" && pa.match.matchId === pb.match.matchId, `both are offered the same match (${pa.state}, ${pb?.state})`);
    if (pa.state !== "offer" || pb?.state !== "offer") return;
    check(made() === was && pa.match.roomCode === null && pa.match.roomId === null, "no match, no room and no deal yet");
    const left = pa.endsAtMs - Date.now();
    check(left > ACCEPT_MS - 1_500 && left <= ACCEPT_MS + ACCEPT_HEAR_MS, `a ten second ring (${left} ms left)`);
    check(!pa.iAccepted && !pa.theyAccepted, "nobody is in yet");
    const names = (p: typeof pa) => p.match.players.map((x) => x.displayName).join();
    check(names(pa) === names(pb) && !JSON.stringify([pa, pb]).includes(a) && !JSON.stringify([pa, pb]).includes(b), "each sees who the other is, never an account id");
    const again = await rated.joinQueue(client, a, BO3, Date.now(), undefined, { accepts: true });
    check(again.ok && (await rated.pollQueue(client, a, Date.now())).state === "offer", "opening the page again finds the offer still up");
    const stranger = await callServerFn(before.ratedOfferAnswerFn as never, { matchId: id, accept: true } as never, accountToken(fresh()));
    check((stranger as { state: string }).state === "idle" && q(`SELECT count(*) FROM public.mm_offer_players WHERE match_id = '${id}' AND accepted_at IS NOT NULL`) === "0", "a stranger's answer does nothing");
    clear();
  });

  await section("both accept", async () => {
    const was = made();
    const { a, b, id } = await offered();
    const one = (await callServerFn(before.ratedOfferAnswerFn as never, { matchId: id, accept: true } as never, accountToken(a))) as Awaited<ReturnType<typeof say>>;
    check(one.state === "offer" && one.iAccepted && !one.theyAccepted && made() === was, "one in: still nothing made, and they wait for the other");
    const other = await rated.pollQueue(client, b, Date.now());
    check(other.state === "offer" && other.theyAccepted && !other.iAccepted, "the other sees they're in");
    const two = await say(b, id, true);
    const mine = await rated.pollQueue(client, a, Date.now());
    check(two.state === "found" && mine.state === "found" && two.match.matchId === id && mine.match.matchId === id && !!mine.match.roomCode, `both in: the same match, with its room (${two.state}, ${mine.state})`);
    // The last to accept was told by that Accept and has left the queue; their search page's next poll must still find it.
    const next = await rated.pollQueue(client, b, Date.now());
    check(next.state === "found" && next.match.matchId === id && !!next.match.roomCode, `the last to accept finds it on their next poll too (${next.state})`);
    check(q(`SELECT count(*) FROM public.mm_matches WHERE id = '${id}'`) === "1" && q(`SELECT count(*) FROM public.mm_queue WHERE user_id IN ('${a}', '${b}')`) === "0", "made once, and both out of the queue");

    for (let i = 0; i < 4; i++) {
      const p = await offered();
      const said = await Promise.all([say(p.a, p.id, true), say(p.b, p.id, true), say(p.a, p.id, true)]);
      const rooms = q(`SELECT count(*) FROM public.mm_matches WHERE id = '${p.id}'`);
      const both = [await rated.pollQueue(client, p.a, Date.now()), await rated.pollQueue(client, p.b, Date.now())];
      const found = (u: 0 | 1) => both[u]!.state === "found" || said.some((s, k) => (k === 1 ? 1 : 0) === u && s.state === "found");
      check(rooms === "1" && found(0) && found(1), `accepted at the same moment: one match, and both find it (${said.map((s) => s.state)}; ${both.map((s) => s.state)})`);
      const after = [await rated.pollQueue(client, p.a, Date.now()), await rated.pollQueue(client, p.b, Date.now())];
      check(after.every((s) => s.state === "found" && s.match.matchId === p.id), `and each finds it on every poll after (${after.map((s) => s.state)})`);
    }
  });

  await section("a decline", async () => {
    const was = made();
    const { a, b, id, joined } = await offered();
    await say(a, id, true);
    const no = await say(b, id, false);
    check(no.state === "idle" && !inQueue(b), "the player who declined is out of the search");
    const on = await rated.pollQueue(client, a, Date.now());
    check(on.state === "searching" && free(a) && made() === was, `the other, who had accepted, is searching again (${on.state})`);
    check(on.state === "searching" && on.waitedMs >= Date.now() - joined - 1_000, "with the wait they had, so the same range");
    const back = await rated.joinQueue(client, b, BO3, Date.now(), undefined, { accepts: true });
    check(!back.ok && back.reason === "cooldown" && Math.abs((back.retryAtMs ?? 0) - Date.now() - RATED_MISS_WAIT_MS) < 5_000, "the first decline waits a minute");
    check(!back.ok && !/left|leaving/i.test(back.message), `and says why in its own words (${back.ok ? "" : back.message})`);
    check((await say(b, id, true)).state === "idle" && made() === was, "accepting after declining does nothing");
    // The one who was let down can be matched at once.
    const c = fresh();
    await join(c, Date.now() - 5_000);
    check((await rated.pollQueue(client, c, Date.now())).state === "offer", "the other can be offered the next player at once");
    clear();
    // The ladder: the second in a day waits as the second set-up leave does.
    q(`UPDATE public.mm_offer_players SET missed_at = missed_at - interval '10 minutes' WHERE user_id = '${b}'`);
    await join(b, Date.now() - 5_000);
    const d = fresh();
    await join(d, Date.now() - 5_000);
    await rated.pollQueue(client, b, Date.now());
    await say(b, q(`SELECT match_id FROM public.mm_queue WHERE user_id = '${b}'`), false);
    const twice = await rated.joinQueue(client, b, BO3, Date.now(), undefined, { accepts: true });
    check(!twice.ok && Math.abs((twice.retryAtMs ?? 0) - Date.now() - RATED_ABORT_COOLDOWN.waitsMs[1]) < 5_000, "a second in a day waits two minutes, as a second set-up leave does");
    clear();
  });

  await section("running out", async () => {
    const was = made();
    const one = await offered();
    await say(one.a, one.id, true);
    late(one.id);
    const on = await rated.pollQueue(client, one.a, Date.now());
    check(on.state === "searching" && free(one.a) && !inQueue(one.b) && made() === was, "the ring runs out on one: the other is searching again, and they are out");
    const wait = await rated.joinQueue(client, one.b, BO3, Date.now(), undefined, { accepts: true });
    check(!wait.ok && wait.reason === "cooldown", "letting it run out waits as a decline does");
    clear();
    const both = await offered();
    late(both.id);
    await rated.pollQueue(client, both.a, Date.now());
    check(!inQueue(both.a) && !inQueue(both.b), "neither answered: neither is left in the queue, whoever asks first");
    check(q(`SELECT count(*) FROM public.mm_offer_players WHERE match_id = '${both.id}' AND missed = 'ran_out'`) === "2", "and both missed it");
    clear();
    const unseen = await offered({ bSees: false });
    await say(unseen.a, unseen.id, true);
    late(unseen.id);
    check((await rated.pollQueue(client, unseen.a, Date.now())).state === "searching" && !inQueue(unseen.b), "a phone that never came back: the other searches on, and isn't offered them again");
    check((await rated.joinQueue(client, unseen.b, BO3, Date.now(), undefined, { accepts: true })).ok, "and its player, never shown the offer, waits for nothing");
    clear();
    // Cancel during the ring is a decline by another name.
    const left = await offered();
    await rated.leaveQueue(client, left.b);
    check((await rated.pollQueue(client, left.a, Date.now())).state === "searching", "cancelling the search in the ring frees the other at once");
    const dodge = await rated.joinQueue(client, left.b, BO3, Date.now(), undefined, { accepts: true });
    check(!dodge.ok && dodge.reason === "cooldown", "and waits as a decline does");
    clear();
    check((await say(one.b, one.id, true)).state === "idle" && made() === was, "an answer to an offer long over does nothing");
  });

  await section("older pages", async () => {
    const was = made();
    const both = await offered({ aKnows: false, bKnows: false });
    check(both.pa.state === "found" && both.pb?.state === "found" && made() === was + 2, "two older pages are matched at once, as before");
    const one = await offered({ bKnows: false });
    check(one.pa.state === "offer" && one.pa.theyAccepted && one.pb?.state === "searching", "an older page's player counts as in, and keeps searching meanwhile");
    const found = await say(one.a, one.id, true);
    check(found.state === "found" && (await rated.pollQueue(client, one.b, Date.now())).state === "found", "the one accept makes the match, and the older page finds it");
  });

  await section("a recorded opponent", async () => {
    // A finished live match whose two runs join the pool.
    const live = await offered({ aKnows: false, bKnows: false });
    if (live.pa.state !== "found") throw new Error("no live match");
    const room = live.pa.match.roomId!;
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer)
       SELECT '${room}', s, r, 100 + 10 * s + r, 1000, true, 'x' FROM generate_series(1, 2) s, generate_series(1, 3) r`);
    q(`UPDATE public.duels SET status = 'finished', phase = 'finished', current_round = round_count, phase_started_at = now() WHERE id = '${room}'`);
    await rated.settleMatch(client, live.pa.match.matchId, Date.now());
    clear();
    const me = fresh();
    const was = made();
    await join(me, Date.now() - 9_000);
    const p = await rated.pollQueue(client, me, Date.now());
    check(p.state === "offer" && p.match.kind === "recorded" && p.theyAccepted && !p.iAccepted, `a recorded run is offered too, already in (${p.state})`);
    if (p.state !== "offer") return;
    check(/^Recorded run · /.test(p.match.recorded?.label ?? "") && p.match.recorded!.results.length === 0 && !/"(run|score|rounds|timeline)"/.test(JSON.stringify(p)), "labelled as recorded, with nothing of how it went");
    check(made() === was && q(`SELECT count(*) FROM public.mm_run_uses`) === "0", "nothing made, and the run not used");
    await say(me, p.match.matchId, false);
    const wait = await rated.joinQueue(client, me, BO3, Date.now(), undefined, { accepts: true });
    check(!wait.ok && wait.reason === "cooldown" && made() === was, "declining a recorded run counts the same");
    const you = fresh();
    await join(you, Date.now() - 9_000);
    const o = await rated.pollQueue(client, you, Date.now());
    const found = o.state === "offer" ? await say(you, o.match.matchId, true) : o;
    check(found.state === "found" && found.match.kind === "recorded" && !!found.match.roomCode, `accepting makes the match against the run (${found.state})`);
    check(q(`SELECT count(*) FROM public.mm_offers WHERE run IS NOT NULL`) === "0", "no finished offer keeps its run");
    clear();
  });

  await section("a match that can't be made", async () => {
    const { a, b, id } = await offered();
    await say(a, id, true);
    const was = made();
    fault({ on: "duels", method: "POST" });
    const thrown = await say(b, id, true).then(() => false, () => true);
    clearFaults();
    check(thrown && made() === was && free(a) && free(b), "both are searching again");
    check(q(`SELECT count(*) FROM public.mm_offer_players WHERE match_id = '${id}' AND missed IS NOT NULL`) === "0", "and neither missed anything");
    clear();
  });

  await section("closed to phones", async () => {
    const can = (role: string, what: string, right: string) => q(`SELECT has_table_privilege('${role}', 'public.${what}', '${right}')`) === "t";
    check(["anon", "authenticated"].every((r) => ["mm_offers", "mm_offer_players"].every((t) => !can(r, t, "SELECT") && !can(r, t, "UPDATE"))), "no phone reads or writes an offer");
    const open = q(`SELECT string_agg(p.proname, ',') FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' AND (p.proname LIKE 'mm_offer%' OR p.proname = 'mm_recent_misses')
      AND (has_function_privilege('anon', p.oid, 'EXECUTE') OR has_function_privilege('authenticated', p.oid, 'EXECUTE'))`);
    check(open === "", `nor calls its functions (${open})`);
  });
});
