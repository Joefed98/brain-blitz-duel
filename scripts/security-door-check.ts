/**
 * Leaving the room ends everything (security fixes, 26 Dec 2026; audit finding 3): on a throwaway PostgreSQL with the
 * real handlers and made-up players:
 *  1. A removed player's TV code stops at once: the view, the cards, the replay and the live feed.
 *  2. A removal locks the room, so the same person can't come straight back as a new guest with the same four letters;
 *     the host can open it again, and can lock it any time. Play again opens a removal's lock, as it lets a removed
 *     player back (13 Nov 2026).
 *  3. A player who leaves with the TV code can't watch from elsewhere; the TV already on in the room carries on.
 *  4. A TV code dies with its room: disbanded, emptied, or gone quiet for an hour.
 *  5. Guessing codes is counted per network, so new guests don't start again from nothing.
 * Friends' ordinary evening runs beside each: nothing is refused and nothing locks.
 *
 * Run: bun scripts/security-door-check.ts
 */
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-door-check", "a removal, a leave and a closed room end screens and codes with them, and friends notice nothing.");
const { check, section, finish } = t;
const [HOST, MAY, SAM, GONE, FRESH, TV, LAPTOP] = [1, 2, 3, 4, 5, 6, 7].map(uid) as [string, string, string, string, string, string, string];
const GUESSERS = Array.from({ length: 12 }, (_, i) => uid(50 + i));
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "security-door-check", [HOST, MAY, SAM, GONE, FRESH, TV, LAPTOP, ...GUESSERS], async (h) => {
  const { q, call, token, duel } = h;
  const tv = (await import("../src/lib/tv/tv.functions")) as Any;
  const codeFor = async (roomId: string, u: string) => ((await call(tv.tvCodeFn, { roomId }, token(u))) as Any)?.code as string | undefined;
  const view = async (code: string | undefined, u: string | null = TV) => (await call(tv.tvViewFn, { code: code ?? "XXXXXX" }, u ? token(u) : null)) as Any;
  const cards = async (code: string | undefined) => Object.keys((await call(tv.tvCardsFn, { code: code ?? "XXXXXX" }, token(TV))) as Any).length;
  const slot = (roomId: string, u: string) => Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${u}'`));
  const join = async (roomCode: string, u: string) => (await call(duel.joinRoomFn, { roomCode, displayName: "Newcomer", via: "code" }, token(u))) as Any;
  const remove = (roomId: string, u: string) => call(duel.removePlayerFn, { roomId, slot: slot(roomId, u) }, token(HOST));
  const locker = (duel as Any).lockRoomFn;
  const lock = async (roomId: string, locked: boolean, u: string) => (locker ? ((await call(locker, { roomId, locked }, token(u)).catch((e: Error) => ({ ok: false, message: e.message }))) as Any) : { ok: false, message: "no lock" });
  const liveAllowed = (roomId: string, u: string) =>
    q(`BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', true); SELECT set_config('request.jwt.claim.sub', '${u}', true); SELECT public.room_topic_allowed('room-live-${roomId}:1', false); COMMIT;`).split("\n").filter((l) => l === "t" || l === "f").at(-1) === "t";

  // The host has an account of their own, so the TV has a card to draw.
  q(`UPDATE auth.users SET is_anonymous = false, email = 'host@example.test' WHERE id = '${HOST}'`);
  q(`SELECT public.create_profile('${HOST}', 'HostTest', 3::smallint, DATE '1990-01-01', NULL)`);

  await section("a removal ends the TV code", async () => {
    const { roomId, roomCode } = await lobby(h, HOST, [MAY, GONE]);
    q(`UPDATE public.duels SET round_count = 3 WHERE id = '${roomId}'`);
    const code = await codeFor(roomId, GONE);
    check(!!code && (await view(code)).ok === true && (await cards(code)) > 0, "a seated player's TV shows the room");
    check(liveAllowed(roomId, TV), "and may read its live scores");
    await remove(roomId, GONE);
    const after = await view(code);
    check(after.ok === false, `a removed player's TV code opens nothing (${JSON.stringify(after).slice(0, 80)})`);
    check((await cards(code)) === 0, "nor the players' cards");
    check((await call(tv.tvReplayFn, { code, round: 1 }, token(TV))) === null, "nor a replay");
    check(!liveAllowed(roomId, TV), "nor the live scores");
    const next = await codeFor(roomId, MAY);
    check(!!next && next !== code && (await view(next)).ok === true, "a player still there gets a new code, which works");
    check((await codeFor(roomId, GONE)) === undefined, "the removed player gets none");

    const back = await join(roomCode, FRESH);
    check(back.ok === false, `a new guest can't walk in with the same letters after a removal (${back.message ?? "joined"})`);
    const preview = (await call(duel.roomPreviewFn, { roomCode }, token(FRESH))) as Any;
    check(preview.found === true && preview.locked === true, "the link says the room is locked");
    check((await join(roomCode, MAY)).ok === true, "a player with a seat still opens the room");
    check((await lock(roomId, false, MAY)).ok === false && (await lock(roomId, false, SAM)).ok === false, "only the host can open it again");
    check((await lock(roomId, false, HOST)).ok === true && (await join(roomCode, FRESH)).ok === true, "the host opens it, and a new player joins");
    check((await join(roomCode, GONE)).ok === false, "the removed player themself still can't join this game");
    await remove(roomId, FRESH);
    q(`UPDATE public.duels SET status = 'finished', phase = 'final' WHERE id = '${roomId}'`);
    check(((await call(duel.rematchFn, { roomId }, token(HOST))) as Any).ok === true && (await join(roomCode, FRESH)).ok === true, "Play again opens a room a removal locked");
    check((await lock(roomId, true, HOST)).ok === true && (await join(roomCode, SAM)).ok === false, "the host can lock the room any time");
    q(`UPDATE public.duels SET status = 'finished', phase = 'final' WHERE id = '${roomId}'`);
    await call(duel.rematchFn, { roomId }, token(HOST));
    check((await join(roomCode, SAM)).ok === false, "and the host's own lock stays on over Play again");
  });

  await section("leaving", async () => {
    const { roomId, roomCode } = await lobby(h, HOST, [MAY, SAM]);
    const code = await codeFor(roomId, SAM);
    check((await view(code, TV)).ok === true, "the TV in the room is on");
    await call(duel.leaveRoomFn, { roomId }, token(MAY));
    check((await view(code, LAPTOP)).ok === true && (await view(code, TV)).ok === true, "someone who never had the code leaves: it still works anywhere");
    check((await join(roomCode, MAY)).ok === true, "and a player who left comes back with the link: nothing locked");
    await call(duel.leaveRoomFn, { roomId }, token(SAM));
    check((await view(code, TV)).ok === true, "the player who had the code leaves: the TV already on carries on");
    check((await view(code, LAPTOP)).ok === false && (await view(code, null)).ok === false && (await view(code, SAM)).ok === false, "but the code opens nothing on any other screen");
    const fresh = await codeFor(roomId, MAY);
    check(!!fresh && fresh !== code && (await view(fresh, LAPTOP)).ok === true, "a player still there can get a new code");
    const own = await lobby(h, HOST, [MAY, SAM]);
    const mine = await codeFor(own.roomId, SAM);
    await view(mine, SAM);
    await call(duel.leaveRoomFn, { roomId: own.roomId }, token(SAM));
    check((await view(mine, SAM)).ok === false, "a player watching on their own device leaves: it stops for them");
  });

  await section("a closed room", async () => {
    const { roomId } = await lobby(h, HOST, [MAY]);
    const code = await codeFor(roomId, MAY);
    q(`UPDATE public.duel_players SET last_seen_at = now() - interval '50 minutes' WHERE duel_id = '${roomId}'`);
    q(`UPDATE public.duel_presence SET last_seen_at = now() - interval '50 minutes' WHERE duel_id = '${roomId}'`);
    q(`UPDATE public.duels SET created_at = now() - interval '5 hours' WHERE id = '${roomId}'`);
    check((await view(code)).ok === true, "phones put down for most of an hour: the TV stays");
    q(`UPDATE public.duel_players SET last_seen_at = now() - interval '61 minutes' WHERE duel_id = '${roomId}'`);
    q(`UPDATE public.duel_presence SET last_seen_at = now() - interval '61 minutes' WHERE duel_id = '${roomId}'`);
    check((await view(code)).ok === false && (await cards(code)) === 0, "a room nobody has opened for an hour: its TV code has ended");
    q(`UPDATE public.duel_players SET last_seen_at = now(), status = 'left' WHERE duel_id = '${roomId}'`);
    q(`UPDATE public.duel_presence SET last_seen_at = now() WHERE duel_id = '${roomId}'`);
    check((await view(code)).ok === false, "a room everyone has left: ended");
    const other = await lobby(h, HOST, [MAY]);
    const theirs = await codeFor(other.roomId, MAY);
    await call(duel.disbandRoomFn, { roomId: other.roomId }, token(HOST));
    check((await view(theirs)).ok === false && q(`SELECT count(*) FROM public.room_tv_codes WHERE duel_id = '${other.roomId}'`) === "0", "a disbanded room's code is gone");
  });

  await section("guessing codes", async () => {
    const { roomCode } = await lobby(h, HOST, [MAY]);
    const from = { "cf-connecting-ip": "203.0.113.77" };
    let refusedAt = 0;
    let n = 0;
    const alphabet = "ABCDEFGHJK";
    for (const g of GUESSERS) {
      for (let i = 0; i < 9 && !refusedAt; i++) {
        n++;
        const guess = `Z9${alphabet[Math.floor(n / 10) % 10]}${alphabet[n % 10]}`;
        const answer = (await call(duel.joinRoomFn, { roomCode: guess, displayName: "Guess", via: "code" }, token(g), from)) as Any;
        if (/lot of tries/.test(answer.message)) refusedAt = n;
      }
    }
    check(refusedAt > 40 && refusedAt <= 61, `wrong codes from one network are stopped, however many guests try (${refusedAt || `never, in ${n}`})`);
    const right = (await call(duel.joinRoomFn, { roomCode, displayName: "Guess", via: "code" }, token(GUESSERS[11]!), from)) as Any;
    check(right.ok === false, "and a right guess after that opens nothing either");
    const elsewhere = (await call(duel.joinRoomFn, { roomCode, displayName: "Friend", via: "code" }, token(SAM), { "cf-connecting-ip": "203.0.113.78" })) as Any;
    check(elsewhere.ok === true, "a friend on another network joins as always");
    let joined = 0;
    for (let i = 0; i < 70; i++) if (((await call(duel.roomPreviewFn, { roomCode }, token(GUESSERS[i % 12]!), { "cf-connecting-ip": "203.0.113.79" })) as Any).found) joined++;
    check(joined === 70, `right codes never count: a full house on one network opens the link 70 times (${joined})`);
  });
});

finish();
