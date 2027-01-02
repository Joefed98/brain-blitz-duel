/**
 * room-kinds-check (2 Jan 2027, docs/rooms-tv-jan2.md): the kind of room, on a real database. No browser.
 *
 *  1. Settings: each kind is stored and read back, and a room made without one reads and stores as it always did.
 *  2. The door: no kind but by a host let in, and no Party or Mixed room until a party game is built.
 *  3. A room of each kind starts with a round for every round it says it has, and the same seed deals the same rounds as without a kind.
 *
 *   bun scripts/room-kinds-check.ts
 */
import { setCheckOverride } from "../src/lib/checkOverride";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { encodeRoomSettings, readRoomSettings, ROOM_PICKS, roundCap, type RoomSettings } from "../src/lib/duel/roomSettings";
import { asKind, kindSettingsLine, mixedSplit, ROOM_KINDS, roomKind, type RoomKind } from "../src/lib/party/kind";
import { roomCheck, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("room-kinds-check", "Kinds of room: chosen only where its host is let in and its games are built, and a room made the old way is the old room.");
const { check, section } = t;

/* ------------------------------------------------------------ 1. settings */
{
  const old = ["word", "retro", "rounds:6", "groups:2", "joulz:final"];
  const plain = readRoomSettings(old).settings;
  check(roomKind(plain) === null && JSON.stringify(encodeRoomSettings(plain)) === JSON.stringify(old), "a room made without one has no kind, and is stored word for word as before");
  for (const kind of ROOM_KINDS) {
    const stored = encodeRoomSettings(asKind(plain, kind));
    check(roomKind(readRoomSettings(stored).settings) === kind, `${kind} is stored and read back (${stored.at(-1)})`);
    check(JSON.stringify(encodeRoomSettings(readRoomSettings(stored).settings)) === JSON.stringify(stored), `${kind} is stored the same way again`);
    const back = asKind(readRoomSettings(stored).settings, "classic");
    check(JSON.stringify(encodeRoomSettings(back)) === JSON.stringify(encodeRoomSettings(asKind(plain, "classic"))), `${kind} turned back to Classic keeps nothing of it`);
  }
  check([3, 6, 7, 12].every((n) => mixedSplit(n).phones + mixedSplit(n).tv === n && mixedSplit(n).phones >= mixedSplit(n).tv), "Mixed shares the rounds out");
  check(kindSettingsLine(asKind({ ...plain, rounds: 7 }, "mixed"), "mixed") === "4 on phones, 3 on the TV", "and says so");
  let short = 0;
  let moved = 0;
  for (const pick of ROOM_PICKS)
    for (const rounds of [3, 6, 12])
      for (const kind of ROOM_KINDS) {
        const settings: RoomSettings = asKind({ picks: [pick], rounds: kind === "classic" ? Math.min(rounds, roundCap([pick], false)) : rounds, joulz: false }, kind);
        if (settings.rounds < 1) continue;
        const deal = (s: RoomSettings) => dealRoomRounds(s, { seed: 41 + rounds }).types;
        if (deal(settings).length !== settings.rounds) short++;
        if (roundCap([pick], false) >= settings.rounds && deal(settings).join() !== deal({ picks: [pick], rounds: settings.rounds, joulz: false }).join()) moved++;
      }
  check(short === 0, `whatever is picked, every round has a game (${short} short)`);
  check(moved === 0, `and a kind changes nothing of what a seed draws where the picks are enough (${moved} changed)`);
}

/* ------------------------------------------------------------ 2 and 3. on the database */
const [JOE, BO, ELSE] = [uid(1), uid(2), uid(3)];
await withRoomHarness(t, "room-kinds-check", [JOE, BO, ELSE], async (h) => {
  const { q, call, token, duel } = h;
  const make = (by: string, kind?: RoomKind) => call(duel.createRoomFn, { displayName: "Host", ...(kind ? { kind } : {}) }, token(by)).then((a) => a as { roomId: string; roomCode: string }, (e: Error) => e.message);
  const stored = (roomId: string) => JSON.parse(q(`SELECT selected_categories FROM public.duels WHERE id = '${roomId}'`)) as string[];
  const set = async (roomId: string, more: Record<string, unknown>) => (await call(duel.setRoomSettingsFn, { roomId, picks: ["retro"], rounds: 6, ...more } as never, token(JOE))) as { ok: boolean; message?: string };
  const said = (a: unknown) => (typeof a === "string" ? a : "made");

  await section("shut", async () => {
    const room = await make(JOE);
    check(typeof room === "object" && roomKind(readRoomSettings(stored(room.roomId)).settings) === null, "without a kind a room is made as it always was");
    check(said(await make(JOE, "classic")) !== "made", "the switch off: no kind can be asked for");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", ["kinds"]);
    setCheckOverride("__DUELZ_PARTY_ROOMS__", true);
    check(said(await make(JOE, "classic")) !== "made", "the switch on and the door shut: nor then");
    q(`UPDATE public.room_features SET open = true WHERE feature = 'kinds'`);
    q(`UPDATE public.live_door SET hosts = ARRAY['${JOE}']::uuid[]`);
    check(said(await make(JOE, "classic")) !== "made", "nor while the live games' own door is shut: it is the one off switch");
    q(`UPDATE public.live_door SET open = true`);
    check(said(await make(ELSE, "classic")) !== "made", "nor by any other host");
  });

  await section("the door open", async () => {
    const room = await make(JOE, "classic");
    check(typeof room === "object" && roomKind(readRoomSettings(stored(room.roomId)).settings) === "classic", "Classic can be made");
    const no = await make(JOE, "party");
    check(typeof no === "string" && /ready yet/.test(no), `Party can't, with no party game built (${String(no).slice(0, 60)})`);
    if (typeof room !== "object") return;
    const turned = await set(room.roomId, { kind: "mixed" });
    check(!turned.ok && roomKind(readRoomSettings(stored(room.roomId)).settings) === "classic", "nor can a room be turned into one");
    setCheckOverride("__DUELZ_PARTY_GAMES__", ["offbalance"]);
    for (const kind of ["party", "mixed"] as const) {
      const party = await make(JOE, kind);
      if (typeof party !== "object") {
        check(false, `${kind} can be made once one is: ${party}`);
        continue;
      }
      check(roomKind(readRoomSettings(stored(party.roomId)).settings) === kind, `${kind} can be made once one is`);
      await call(duel.joinRoomFn, { roomCode: party.roomCode, displayName: "Guest", via: "code" }, token(BO));
      check((await set(party.roomId, { kind, rounds: 12 })).ok, `${kind} of 12 rounds, one category picked`);
      await call(duel.startRoomFn, { roomId: party.roomId }, token(JOE));
      check(q(`SELECT status || ':' || round_count || ':' || jsonb_array_length(to_jsonb(round_order)) FROM public.duels WHERE id = '${party.roomId}'`) === "in_progress:12:12", `${kind} starts, with a game under every round`);
    }
    check((await set(room.roomId, { kind: "mixed" })).ok && roomKind(readRoomSettings(stored(room.roomId)).settings) === "mixed", "and a room can be turned into one");
    check((await set(room.roomId, { kind: "classic" })).ok && roomKind(readRoomSettings(stored(room.roomId)).settings) === "classic", "and back");
    const next = await make(JOE);
    check(typeof next === "object" && roomKind(readRoomSettings(stored(next.roomId)).settings) === null, "a new room made without one doesn't take the last room's kind");
    setCheckOverride("__DUELZ_ROOM_FEATURES__", []);
    check(said(await make(JOE, "party")) !== "made" && !(await set(room.roomId, { kind: "party" })).ok, "switched off again, no kind is taken");
  });
  for (const key of ["__DUELZ_ROOM_FEATURES__", "__DUELZ_PARTY_ROOMS__", "__DUELZ_PARTY_GAMES__"] as const) setCheckOverride(key, undefined);
});
t.finish();
