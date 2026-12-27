/**
 * When a guard can't be read (security fixes, 26 Dec 2026; audit finding 5): on a throwaway PostgreSQL with the real
 * handlers, made-up players and each guard made to fail as an overloaded database fails (a statement timeout):
 *  1. The ban and mute record: nobody makes or joins a room, chats, reacts or starts a challenge until it reads again,
 *     and nothing is written. The answer can be tried again, and never says "banned".
 *  2. The counters: no new room, room code, start or sign-in email without them.
 *  3. Sign-in emails have a ceiling for the whole app each day and for each network, counted at once.
 *  4. A game already being played, and Practice, go on through all of it.
 *
 * Run: bun scripts/security-outage-check.ts
 */
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-outage-check", "new rooms, joins, chat, starts and emails wait for their guards; games being played and Practice don't.");
const { check, section, finish } = t;
const [HOST, MAY, SAM, NEW, SOLO] = [1, 2, 3, 4, 5].map(uid) as [string, string, string, string, string];
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "security-outage-check", [HOST, MAY, SAM, NEW, SOLO], async (h) => {
  const { q, call, token, duel } = h;
  const chat = (await import("../src/lib/duel/chat.functions")) as Any;
  const practice = (await import("../src/lib/duel/practice.functions")) as Any;
  const { DB_ERROR_MESSAGE } = (await import("../src/lib/duel/dbError")) as Any;
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const net = { "cf-connecting-ip": "198.51.100.5" };
  const ask = (fn: unknown, data: unknown, u: string, headers: Record<string, string> = net) =>
    call(fn, data, token(u), headers).then((r) => (r ?? {}) as Any, (e: Error) => ({ ok: false, threw: true, message: e.message }) as Any);
  /** Runs `body` while a database function fails with a timeout, then puts it back. */
  const down = async (name: string, args: string, body: () => Promise<void>) => {
    const returns = q(`SELECT pg_get_function_result('public.${name}(${args})'::regprocedure)`);
    q(`ALTER FUNCTION public.${name}(${args}) RENAME TO ${name}_away`);
    const named = q(`SELECT pg_get_function_arguments('public.${name}_away(${args})'::regprocedure)`);
    q(`CREATE FUNCTION public.${name}(${named}) RETURNS ${returns} LANGUAGE plpgsql AS $f$ BEGIN RAISE EXCEPTION 'canceling statement due to statement timeout' USING ERRCODE = '57014'; END $f$; NOTIFY pgrst, 'reload schema';`);
    try {
      await body();
    } finally {
      q(`DROP FUNCTION public.${name}(${args}); ALTER FUNCTION public.${name}_away(${args}) RENAME TO ${name}; NOTIFY pgrst, 'reload schema';`);
    }
  };
  const count = (table: string) => Number(q(`SELECT count(*) FROM public.${table}`));
  const retry = (r: Any) => r.ok !== true && r.banned !== true && r.muted !== true && !/banned|muted/i.test(String(r.message));

  const { roomId, roomCode } = await lobby(h, HOST, [MAY]);
  const running = await lobby(h, HOST, [SAM]);
  await call(duel.startRoomFn, { roomId: running.roomId }, token(HOST));
  q(`UPDATE public.duels SET current_round = 1, phase = 'puzzle', phase_started_at = now(), round_started_at = now() WHERE id = '${running.roomId}'`);

  const playGoesOn = async (what: string) => {
    q(`DELETE FROM public.round_results WHERE duel_id = '${running.roomId}'`);
    const sent = await ask(duel.submitAnswerFn, { roomId: running.roomId, roundNumber: 1, answer: "", msRemaining: 1000, extra: {} }, SAM);
    check(!sent.threw && q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${running.roomId}'`) === "1", `${what}: a round being played still takes its answer (${sent.message ?? "ok"})`);
    const beat = await ask(duel.heartbeatFn, { roomId: running.roomId }, SAM);
    check(beat.ok === true, `${what}: and its players are still there`);
    const deal = await ask(practice.practiceGenerateFn, { type: "sudoku" }, SOLO);
    check(!deal.threw && !!deal.sealed, `${what}: Practice still deals (${deal.message ?? "ok"})`);
  };

  await section("the ban and mute record", async () => {
    await down("moderation_status", "uuid", async () => {
      const [rooms, seats, messages] = [count("duels"), count("duel_players"), count("room_messages")];
      const made = await ask(duel.createRoomFn, { displayName: "New" }, NEW);
      check(retry(made) && count("duels") === rooms, `no room is made while it can't be read (${made.message ?? "made"})`);
      const joined = await ask(duel.joinRoomFn, { roomCode, displayName: "New", via: "code" }, NEW);
      check(retry(joined) && count("duel_players") === seats, `nor joined (${joined.message ?? "joined"})`);
      const said = await ask(chat.sendRoomMessageFn, { roomId, text: "gg" }, MAY);
      check(retry(said) && count("room_messages") === messages, `nothing is said (${said.message ?? "sent"})`);
      const reacted = await ask(chat.sendReactionFn, { roomId, emoji: (await import("../src/lib/duel/chatConstants")).ROOM_EMOJI[0] }, MAY);
      check(retry(reacted), `nor a reaction sent (${reacted.message ?? "sent"})`);
      check(joined.message === DB_ERROR_MESSAGE, "the answer is the one that can be tried again");
      await playGoesOn("with it down");
    });
    check((await ask(duel.joinRoomFn, { roomCode, displayName: "New", via: "code" }, NEW)).ok === true && (await ask(chat.sendRoomMessageFn, { roomId, text: "gg" }, MAY)).ok === true, "back again: joining and chat work at once");
  });

  await section("the banned networks", async () => {
    await down("moderation_network_banned", "uuid, uuid", async () => {
      const rooms = count("duels");
      const made = await ask(duel.createRoomFn, { displayName: "Sam" }, SOLO);
      check(retry(made) && count("duels") === rooms, `a caller whose network can't be checked makes no room (${made.message ?? "made"})`);
    });
  });

  await section("the counters", async () => {
    await down("take_rate_limit", "uuid, text, integer, integer", async () => {
      await down("rate_limit_full", "uuid, text, integer, integer", async () => {
        const rooms = count("duels");
        check((await ask(duel.createRoomFn, { displayName: "New" }, SOLO)).ok !== true && count("duels") === rooms, "no room is made without its counter");
        const joined = await ask(duel.joinRoomFn, { roomCode, displayName: "Solo", via: "code" }, SOLO);
        check(joined.ok !== true, `no room code is tried without its counter (${joined.message ?? "joined"})`);
        const preview = await ask(duel.roomPreviewFn, { roomCode }, SOLO);
        check(preview.found === undefined, "nor looked up");
        const started = await ask(duel.startRoomFn, { roomId }, HOST);
        check(started.ok !== true && q(`SELECT status FROM public.duels WHERE id = '${roomId}'`) === "waiting", `no game is dealt without its counter (${started.message ?? "started"})`);
        await playGoesOn("with the counters down");
      }).catch((e: Error) => check(false, `the wrong-code counter: ${e.message.slice(0, 80)}`));
    });
  });

  await section("sign-in emails", async () => {
    const { requestEmailCode } = await import("../src/lib/account/account.server");
    const limits = (await import("../src/lib/duel/rateLimit.server")) as Any;
    const realFetch = globalThis.fetch;
    let sent = 0;
    globalThis.fetch = (async (input: Any, init?: Any) => {
      if (String(input?.url ?? input).includes("/auth/v1/otp")) {
        sent++;
        return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
      }
      return realFetch(input, init);
    }) as typeof fetch;
    try {
      const send = (i: number) => requestEmailCode(client, "sign-in", `player${i}@example.test`, null);
      check((await send(1)).ok === true && sent === 1, "an ordinary day: the email goes");
      const cap = limits.MAIL_DAY_LIMIT;
      check(!!cap && cap.windowSeconds === 86_400 && cap.failClosed === true, "the whole app's emails have a daily ceiling");
      if (!cap) return;
      q(`UPDATE public.rate_limit_hits SET hits = ${cap.max - 1} WHERE bucket = '${cap.bucket}'`);
      const before = sent;
      const burst = await Promise.all([2, 3, 4, 5, 6].map(send));
      check(burst.filter((r) => r.ok).length === 1 && sent === before + 1, `one left and five ask at once: one goes (${sent - before})`);
      const over = (await send(7)) as Any;
      check(over.ok === false && sent === before + 1, `after that none does (${over.message})`);
      q(`UPDATE public.rate_limit_hits SET window_start = now() - interval '25 hours' WHERE bucket = '${cap.bucket}'`);
      check((await send(8)).ok === true, "the next day they go again");
      await down("take_rate_limit", "uuid, text, integer, integer", async () => {
        const now = sent;
        check((await send(9)).ok === false && sent === now, "and none goes while the count can't be kept");
      });
      check(limits.IP_MAIL_DAY_LIMIT?.failClosed === true && limits.IP_MAIL_DAY_LIMIT.max * 5 <= cap.max, "one network can't spend the day's emails for everyone");
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});

finish();
