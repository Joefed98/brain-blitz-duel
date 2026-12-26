/**
 * Who hears you in a room (security fixes, 26 Dec 2026; audit finding 1): on a throwaway PostgreSQL with the real
 * handlers, made-up accounts of every age, guests, friendships and blocks:
 *  1. A private room, joined by its code or link: everyone types, guests and under-18s included (Joe's decision).
 *  2. Each message is stored with who it is for, and delivered by that: a newcomer reads nothing typed before they came,
 *     a removed player and an unrelated account read nothing at all, and no message stored before the rule changes.
 *  3. Rated and tournament matches, where strangers meet: friends type; adults type when everyone there is an adult with
 *     an account; everyone else picks quick phrases. It is worked out on every message.
 *  4. When a match's company can't be worked out, nothing typed is sent; a quick phrase still is.
 *
 * Run: bun scripts/security-room-audience-check.ts
 */
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-room-audience-check", "private rooms type for everyone there; newcomers, removed players and strangers in matches get only what is theirs.");
const { check, section, finish } = t;
const [ANA, BEN, CAL, KID, GUEST, ODD] = [1, 2, 3, 4, 5, 6].map(uid) as [string, string, string, string, string, string];
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "security-room-audience-check", [ANA, BEN, CAL, KID, GUEST, ODD], async (h) => {
  const { q, call, token, duel } = h;
  const chat = (await import("../src/lib/duel/chat.functions")) as Any;
  const account = (u: string, name: string, born: string) => {
    q(`UPDATE auth.users SET is_anonymous = false, email = '${name.toLowerCase()}@example.test' WHERE id = '${u}'`);
    q(`SELECT public.create_profile('${u}', '${name}', 3::smallint, DATE '${born}', NULL)`);
  };
  account(ANA, "AnaTest", "1990-01-01");
  account(BEN, "BenTest", "1991-01-01");
  account(CAL, "CalTest", "1992-01-01");
  account(KID, "KidTest", "2011-06-01");
  account(ODD, "OddTest", "1993-01-01");
  const friends = (a: string, b: string) => q(`INSERT INTO public.friendships (user_low, user_high) VALUES (least('${a}'::uuid, '${b}'::uuid), greatest('${a}'::uuid, '${b}'::uuid)) ON CONFLICT DO NOTHING`);
  const unfriend = (a: string, b: string) => q(`DELETE FROM public.friendships WHERE user_low = least('${a}'::uuid, '${b}'::uuid) AND user_high = greatest('${a}'::uuid, '${b}'::uuid)`);
  friends(ANA, BEN);
  friends(ANA, KID);
  friends(BEN, KID);
  /** Sends with the gap between messages already past: a minute goes by for the room's messages and its players alike. */
  const say = async (roomId: string, u: string, text: string) => {
    q(`DELETE FROM public.rate_limit_hits WHERE bucket = 'chat-gap'`);
    q(`UPDATE public.room_messages SET created_at = created_at - interval '1 minute' WHERE duel_id = '${roomId}'`);
    q(`UPDATE public.duel_players SET joined_at = joined_at - interval '1 minute' WHERE duel_id = '${roomId}'`);
    return (await call(chat.sendRoomMessageFn, { roomId, text }, token(u))) as Any;
  };
  const mode = async (roomId: string, u: string) => (chat.roomChatModeFn ? ((await call(chat.roomChatModeFn, { roomId }, token(u))) as Any)?.mode : "none");
  const reads = async (roomId: string, u: string): Promise<string[]> => {
    const { data, error } = await h.device(u).from("room_messages").select("text").eq("duel_id", roomId).order("created_at");
    if (error) throw new Error(error.message);
    return (data as { text: string }[]).map((m) => m.text);
  };

  const { chatPolicy } = (await import("../src/lib/safety/chatPolicy")) as Any;
  const rated = (roomId: string) => q(`INSERT INTO public.mm_matches (id, format, choice, kind, duel_id) VALUES (gen_random_uuid(), 'bo3', 'mixed', 'live', '${roomId}')`);
  const audienceOf = (text: string) => q(`SELECT coalesce(audience, '-') FROM public.room_messages WHERE text = '${text}'`);

  await section("the rule", async () => {
    const adult = { isGuest: false, isUnder18: false };
    const teen = { isGuest: false, isUnder18: true };
    const guest = { isGuest: true, isUnder18: null };
    check([adult, teen, guest].every((p) => chatPolicy("room", p) === "type"), "a private room: everyone types");
    check(chatPolicy("rated", teen, { friends: true }) === "type" && chatPolicy("rated", guest, { friends: true }) === "quick_phrases", "a match: friends type, and a guest has no friends to prove");
    check(chatPolicy("rated", adult, { adults: false }) === "quick_phrases" && chatPolicy("rated", adult, { adults: true }) === "type", "a match: an adult types to strangers only when all of them are adults with accounts");
  });

  await section("a private room", async () => {
    const { roomId, roomCode } = await lobby(h, ANA, [BEN, KID]);
    check((await say(roomId, ANA, "same time next week?")).ok === true && (await say(roomId, KID, "yes please")).ok === true, "friends type");
    check((await say(roomId, BEN, "gg")).ok === true, "and pick phrases when they like");
    check(audienceOf("same time next week?") === "room" && audienceOf("Good game!") === "phrase", "each message says who it is for");
    await call(duel.joinRoomFn, { roomCode, displayName: "Someone", via: "link" }, token(GUEST));
    await call(duel.joinRoomFn, { roomCode, displayName: "CalTest", via: "code" }, token(CAL));
    for (const [u, who] of [[ANA, "the host"], [KID, "an under-18"], [GUEST, "a guest with the link"], [CAL, "an account nobody added, with the code"]] as const) check((await mode(roomId, u)) === "type", `${who} types`);
    check((await reads(roomId, GUEST)).join("|") === "Good game!", `the newcomer reads the phrase and nothing typed before they came (${(await reads(roomId, GUEST)).join("|")})`);
    check((await say(roomId, GUEST, "hi I am new")).ok === true && (await say(roomId, CAL, "me too")).ok === true && (await say(roomId, BEN, "welcome both")).ok === true, "their messages go, both ways");
    for (const u of [ANA, BEN, KID]) check((await reads(roomId, u)).length === 6, "those there from the start read all of it");
    for (const u of [GUEST, CAL]) check((await reads(roomId, u)).join("|") === "Good game!|hi I am new|me too|welcome both", "the newcomers read all of it since they came");
    check((await reads(roomId, ODD)).length === 0, "an account with nothing to do with the room reads nothing");
    const slot = Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${CAL}'`));
    const out = (await call(duel.removePlayerFn, { roomId, slot }, token(ANA))) as Any;
    check(out.ok === true && (await reads(roomId, CAL)).length === 0 && (await say(roomId, CAL, "let me back")).ok === false, "a removed player reads nothing and sends nothing from then on");
  });

  await section("delivery", async () => {
    const { roomId } = await lobby(h, ANA, [BEN]);
    await say(roomId, ANA, "typed before");
    q(`INSERT INTO public.duel_players (duel_id, player_slot, user_id, display_name, joined_at) VALUES ('${roomId}', 9, '${ODD}', 'Odd', now())`);
    q(`INSERT INTO public.room_messages (duel_id, sender_user_id, sender_name, text, created_at) VALUES ('${roomId}', '${ANA}', 'AnaTest', 'from before this rule', now() - interval '1 day')`);
    check((await reads(roomId, ODD)).length === 0, `someone seated any way at all reads nothing typed before they came (${(await reads(roomId, ODD)).join("|")})`);
    q(`UPDATE public.duel_players SET joined_at = now() - interval '2 days' WHERE duel_id = '${roomId}'`);
    check((await reads(roomId, ODD)).join("|") === "from before this rule|typed before", "those who were there read both, the message stored before this rule included");
    check(q(`SELECT text || '|' || coalesce(audience, '-') FROM public.room_messages WHERE duel_id = '${roomId}' ORDER BY created_at LIMIT 1`) === "from before this rule|-", "and no stored message is changed");
  });

  await section("friends in a match", async () => {
    const { roomId } = await lobby(h, CAL, [KID]);
    rated(roomId);
    const typed = await say(roomId, CAL, "hello there you");
    check(typed.ok === false && typed.phrases === true, "strangers, one of them under 18: phrases, and the phone is told why");
    q(`INSERT INTO public.friend_requests (from_user_id, to_user_id, via) VALUES ('${CAL}', '${KID}', 'search') ON CONFLICT DO NOTHING`);
    check((await mode(roomId, CAL)) === "quick_phrases", "a request nobody has accepted proves nothing");
    friends(CAL, KID);
    check((await mode(roomId, KID)) === "type" && (await say(roomId, KID, "now we are friends")).ok === true && audienceOf("now we are friends") === "friends", "accepted: they type, to friends only");
    q(`INSERT INTO public.player_blocks (blocker_id, blocked_id) VALUES ('${CAL}', '${KID}')`);
    check((await mode(roomId, KID)) === "quick_phrases" && (await say(roomId, KID, "why")).ok === false, "a block: phrases at once");
    check(!(await reads(roomId, CAL)).includes("now we are friends"), "and the typed messages stop being shown to the one who blocked");
    q(`DELETE FROM public.player_blocks WHERE blocker_id = '${CAL}'`);
    unfriend(CAL, KID);
    check((await mode(roomId, KID)) === "quick_phrases" && (await say(roomId, KID, "gg")).ok === true, "unfriended: phrases, which still go");
  });

  await section("matches between strangers", async () => {
    const { roomId } = await lobby(h, BEN, [CAL]);
    rated(roomId);
    check((await mode(roomId, BEN)) === "type" && (await say(roomId, BEN, "good luck out there")).ok === true, "a rated match of two adult accounts: they type, as before");
    check((await reads(roomId, CAL)).join("|") === "good luck out there", "and read each other");
    const young = await lobby(h, CAL, [KID]);
    rated(young.roomId);
    check((await mode(young.roomId, CAL)) === "quick_phrases" && (await say(young.roomId, CAL, "how old are you")).ok === false, "an adult matched with an under-18: phrases only, both ways");
    const guest = await lobby(h, CAL, [GUEST]);
    rated(guest.roomId);
    check((await say(guest.roomId, CAL, "add me somewhere")).ok === false, "nor to a guest, whose age nobody knows");
  });

  await section("when it can't be worked out", async () => {
    const { roomId } = await lobby(h, ANA, [BEN]);
    rated(roomId);
    q(`ALTER FUNCTION public.friends_are_friends(uuid, uuid) RENAME TO friends_are_friends_away`);
    const typed = await say(roomId, ANA, "is anyone there").catch((e: Error) => ({ ok: false, message: e.message }));
    const phrase = await say(roomId, ANA, "gg").catch((e: Error) => ({ ok: false, message: e.message }));
    q(`ALTER FUNCTION public.friends_are_friends_away(uuid, uuid) RENAME TO friends_are_friends`);
    check(typed.ok === false && q(`SELECT count(*) FROM public.room_messages WHERE text = 'is anyone there'`) === "0", "friendship unreadable: nothing typed is sent");
    check(phrase.ok === true, `a quick phrase still goes (${phrase.message ?? "ok"})`);
  });
});

finish();
