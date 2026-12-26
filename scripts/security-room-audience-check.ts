/**
 * Who hears you in a room (security fixes, 26 Dec 2026; audit finding 1): on a throwaway PostgreSQL with the real
 * handlers, made-up accounts of every age, guests, friendships and blocks:
 *  1. The server decides who may type. Free text goes only between accounts who are each other's friends; everyone else
 *     picks quick phrases. A public room, a link, a code or a shared screen proves nothing.
 *  2. It is worked out on every message: one stranger joining, a block or an unfriending changes it at once.
 *  3. Delivery follows the same rule: a friend's typed message is read only by the sender's friends, whatever they were
 *     when it was sent, and a newcomer reads nothing said before they came.
 *  4. Rated and tournament rooms: adults type only when everyone there is an adult with an account.
 *  5. When it can't be worked out, nothing typed is sent; a quick phrase still is.
 *
 * Run: bun scripts/security-room-audience-check.ts
 */
import { lobby, roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("security-room-audience-check", "typed messages pass only between friends; strangers, guests and newcomers get the quick phrases.");
const { check, section, finish } = t;
const [ANA, BEN, CAL, KID, GUEST, ODD] = [1, 2, 3, 4, 5, 6].map(uid) as [string, string, string, string, string, string];
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

await withRoomHarness(t, "security-room-audience-check", [ANA, BEN, CAL, KID, GUEST, ODD], async (h) => {
  const { q, call, token, duel } = h;
  const chat = (await import("../src/lib/duel/chat.functions")) as Any;
  const { chatPolicy } = (await import("../src/lib/safety/chatPolicy")) as Any;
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
  /** Sends with the gap between messages already past. */
  const say = async (roomId: string, u: string, text: string) => {
    q(`DELETE FROM public.rate_limit_hits WHERE bucket = 'chat-gap'`);
    q(`UPDATE public.room_messages SET created_at = created_at - interval '1 minute' WHERE duel_id = '${roomId}'`);
    return (await call(chat.sendRoomMessageFn, { roomId, text }, token(u))) as Any;
  };
  const mode = async (roomId: string, u: string) => (chat.roomChatModeFn ? ((await call(chat.roomChatModeFn, { roomId }, token(u))) as Any)?.mode : "none");
  const reads = async (roomId: string, u: string): Promise<string[]> => {
    const { data, error } = await h.device(u).from("room_messages").select("text").eq("duel_id", roomId).order("created_at");
    if (error) throw new Error(error.message);
    return (data as { text: string }[]).map((m) => m.text);
  };

  await section("the rule", async () => {
    const adult = { isGuest: false, isUnder18: false };
    check(chatPolicy("room", adult) === "quick_phrases", "a room alone is not a group of friends");
    check(chatPolicy("room", adult, { friends: true }) === "type" && chatPolicy("room", { isGuest: false, isUnder18: true }, { friends: true }) === "type", "friends type, under-18s included");
    check(chatPolicy("room", { isGuest: true, isUnder18: null }, { friends: true }) === "quick_phrases", "a guest has no friends to prove");
    check(chatPolicy("rated", adult, { adults: false }) === "quick_phrases" && chatPolicy("rated", adult, { adults: true }) === "type", "an adult types to strangers only when all of them are adults with accounts");
  });

  await section("friends", async () => {
    const { roomId } = await lobby(h, ANA, [BEN, KID]);
    check((await mode(roomId, ANA)) === "type" && (await mode(roomId, KID)) === "type", "three friends in a private room: everyone types");
    check((await say(roomId, ANA, "same time next week?")).ok === true && (await say(roomId, KID, "yes please")).ok === true, "and their messages go");
    for (const u of [ANA, BEN, KID]) check((await reads(roomId, u)).join("|") === "same time next week?|yes please", "each of them reads both");
  });

  await section("strangers", async () => {
    const { roomId, roomCode } = await lobby(h, ANA, [BEN]);
    check((await say(roomId, ANA, "just us two")).ok === true, "two friends type");
    await call(duel.joinRoomFn, { roomCode, displayName: "Someone", via: "link" }, token(GUEST));
    check((await mode(roomId, ANA)) === "quick_phrases" && (await mode(roomId, GUEST)) === "quick_phrases", "a guest joins with the link: phrases for everyone at once");
    const typed = await say(roomId, GUEST, "what school do you go to");
    check(typed.ok === false, `the guest can't type to them (${typed.message ?? "sent"})`);
    const back = await say(roomId, BEN, "my number is");
    check(back.ok === false && back.phrases === true, "nor can the friends type while they are there, and the phone is told why");
    check((await say(roomId, GUEST, "gg")).ok === true && (await say(roomId, BEN, "Nice one!")).ok === true, "quick phrases go, by id or by their words");
    const seen = await reads(roomId, GUEST);
    check(seen.join("|") === "Good game!|Nice one!", `the newcomer reads the phrases and nothing the friends typed before (${seen.join("|")})`);
    check((await reads(roomId, BEN)).length === 3, "the friends still read it all");
    await call(duel.leaveRoomFn, { roomId }, token(GUEST));
    check((await mode(roomId, ANA)) === "type" && (await say(roomId, ANA, "gone now")).ok === true, "the guest leaves: the friends type again");
  });

  await section("nearly friends", async () => {
    const { roomId } = await lobby(h, ANA, [CAL]);
    check((await say(roomId, CAL, "hello there you")).ok === false && (await say(roomId, ANA, "who is this")).ok === false, "two adults with accounts who aren't friends: phrases, whoever has the code");
    q(`INSERT INTO public.friend_requests (from_user_id, to_user_id, via) VALUES ('${CAL}', '${ANA}', 'search') ON CONFLICT DO NOTHING`);
    check((await mode(roomId, CAL)) === "quick_phrases", "a request nobody has accepted proves nothing");
    friends(ANA, CAL);
    check((await mode(roomId, CAL)) === "type" && (await say(roomId, CAL, "now we are friends")).ok === true, "accepted: they type");
    q(`INSERT INTO public.player_blocks (blocker_id, blocked_id) VALUES ('${ANA}', '${CAL}')`);
    check((await mode(roomId, CAL)) === "quick_phrases" && (await say(roomId, CAL, "why")).ok === false, "a block: phrases at once");
    check(!(await reads(roomId, ANA)).includes("now we are friends"), "and the typed messages stop being shown to the one who blocked");
    q(`DELETE FROM public.player_blocks WHERE blocker_id = '${ANA}'`);
    unfriend(ANA, CAL);
    check((await mode(roomId, CAL)) === "quick_phrases", "unfriended: phrases");
  });

  await section("delivery", async () => {
    const { roomId } = await lobby(h, ANA, [BEN]);
    await say(roomId, ANA, "typed to a friend");
    q(`INSERT INTO public.duel_players (duel_id, player_slot, user_id, display_name, joined_at) VALUES ('${roomId}', 9, '${ODD}', 'Odd', now())`);
    q(`INSERT INTO public.room_messages (duel_id, sender_user_id, sender_name, text, created_at) VALUES ('${roomId}', '${ANA}', 'AnaTest', 'from before this rule', now() - interval '1 day')`);
    check((await reads(roomId, ODD)).length === 0, `a stranger seated any way at all reads nothing typed before they came (${(await reads(roomId, ODD)).join("|")})`);
    q(`UPDATE public.duel_players SET joined_at = now() - interval '2 days' WHERE duel_id = '${roomId}'`);
    check((await reads(roomId, ODD)).join("|") === "from before this rule", "a message stored before this rule is still read by those who were there");
    check(q(`SELECT text FROM public.room_messages WHERE duel_id = '${roomId}' ORDER BY created_at LIMIT 1`) === "from before this rule", "and no stored message is changed");
  });

  await section("matches between strangers", async () => {
    const { roomId } = await lobby(h, BEN, [CAL]);
    q(`INSERT INTO public.mm_matches (id, format, choice, kind, duel_id) VALUES (gen_random_uuid(), 'bo3', 'mixed', 'live', '${roomId}')`);
    check((await mode(roomId, BEN)) === "type" && (await say(roomId, BEN, "good luck out there")).ok === true, "a rated match of two adult accounts: they type, as before");
    check((await reads(roomId, CAL)).join("|") === "good luck out there", "and read each other");
    const young = await lobby(h, CAL, [KID]);
    q(`INSERT INTO public.mm_matches (id, format, choice, kind, duel_id) VALUES (gen_random_uuid(), 'bo3', 'mixed', 'live', '${young.roomId}')`);
    check((await mode(young.roomId, CAL)) === "quick_phrases" && (await say(young.roomId, CAL, "how old are you")).ok === false, "an adult matched with an under-18: phrases only, both ways");
    const guest = await lobby(h, CAL, [GUEST]);
    q(`INSERT INTO public.mm_matches (id, format, choice, kind, duel_id) VALUES (gen_random_uuid(), 'bo3', 'mixed', 'live', '${guest.roomId}')`);
    check((await say(guest.roomId, CAL, "add me somewhere")).ok === false, "nor to a guest, whose age nobody knows");
  });

  await section("when it can't be worked out", async () => {
    const { roomId } = await lobby(h, ANA, [BEN]);
    q(`ALTER FUNCTION public.friends_are_friends(uuid, uuid) RENAME TO friends_are_friends_away`);
    const typed = await say(roomId, ANA, "is anyone there").catch((e: Error) => ({ ok: false, message: e.message }));
    const phrase = await say(roomId, ANA, "gg").catch((e: Error) => ({ ok: false, message: e.message }));
    q(`ALTER FUNCTION public.friends_are_friends_away(uuid, uuid) RENAME TO friends_are_friends`);
    check(typed.ok === false && q(`SELECT count(*) FROM public.room_messages WHERE text = 'is anyone there'`) === "0", "friendship unreadable: nothing typed is sent");
    check(phrase.ok === true, `a quick phrase still goes (${phrase.message ?? "ok"})`);
  });
});

finish();
