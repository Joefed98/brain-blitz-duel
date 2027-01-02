/**
 * live-door-check (docs/live/go-live.md; docs/live/server-plan.md section 20): on joulz.uk live rounds are for the rooms one account hosts,
 * and for nobody else; and one switch shuts them for everybody. Joulz's own server functions on a local PostgreSQL 16 with every
 * migration, and the real scripts/live-server.sh with a stand-in for Supabase that runs its words on that database. Nothing leaves this machine.
 *
 *  1. The repo has every switch off. Only a build that is asked to has live Rally in it, and that build has nothing else on.
 *  2. The door starts shut with nobody on it, and no phone can read it.
 *  3. The switch: a host is taken from a room they have open, never a guest's or an old one; it opens for nobody when no host is set.
 *  4. Only the host's rooms: their phones are told so, say what they play, and are dealt live Rally. In every other room, and in every
 *     room while it is shut, a phone is told nothing, asks the live server nothing, and is dealt exactly what was drawn.
 *  5. Stop: the next room is dealt as ever, and no seat is given in a live round that was dealt before.
 *
 *   bun scripts/live-door-check.ts
 */
import { readFileSync } from "node:fs";
import { LIVE_FIELD_ENABLED } from "../src/config/liveFieldConfig";
import { LIVE_CROWD_ENABLED, SHOW_CHANNEL_ENABLED } from "../src/config/liveRoomConfig";
import { LIVE_PUCK_RUSH_ENABLED } from "../src/config/livePuckRushConfig";
import { LIVE_RALLY_ENABLED } from "../src/config/liveRallyConfig";
import { setCheckOverride } from "../src/lib/checkOverride";
import type { PuzzleData } from "../src/lib/duel/types";
import { liveFieldOf } from "../src/lib/live/field/round";
import { BLOCKZONE_LIVE_ENABLED } from "../src/lib/live/games/blockzone/switch";
import { liveDealing, type LiveDealing } from "../src/lib/live/match/dealing";
import { liveInvited, liveWordFor, liveWordIn, liveWordReady } from "../src/lib/live/match/phoneWord";
import { checker, same } from "./live-field-prove";
import { HOSTS_SWITCHES, hostsSource, liveHostsPlugin } from "./live-hosts/plugin";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-door-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
const RALLY = "rallylive@1";
/** What a hosts build's liveDealing() says. */
const HOSTS: LiveDealing = { field: true, crowd: false, stages: [RALLY], door: true };

/* 1. */
const switches = { LIVE_FIELD_ENABLED, LIVE_RALLY_ENABLED, LIVE_CROWD_ENABLED, SHOW_CHANNEL_ENABLED, LIVE_PUCK_RUSH_ENABLED, BLOCKZONE_LIVE_ENABLED };
check(Object.values(switches).every((on) => !on) && liveDealing() === null, `in the repo every live switch is off (${Object.keys(switches).length})`);
check(same(Object.values(HOSTS_SWITCHES).sort(), ["BLOCKZONE_LIVE_ENABLED", "LIVE_CIRCUIT_ENABLED", "LIVE_COMMON_ENABLED", "LIVE_COMMON_ROOM_ENABLED", "LIVE_CROWD_ENABLED", "LIVE_CUE_BALL_ENABLED", "LIVE_CURL_CHAMP_ENABLED", "LIVE_DIVIDE_ENABLED", "LIVE_FIELD_ENABLED", "LIVE_PUCK_RUSH_ENABLED", "LIVE_RALLY_ENABLED", "LIVE_STORM_ENABLED", "LIVE_THIEF_ENABLED", "LIVE_TRIO_ENABLED", "LIVE_TRIO_ROOM_ENABLED", "PARTY_BLAST_MAZE_ENABLED", "PARTY_BLUFF_ENABLED", "PARTY_BRINK_ENABLED", "PARTY_DEAD_STILL_ENABLED", "PARTY_DECOYS_ENABLED", "PARTY_DEFLECT_ENABLED", "PARTY_GOING_UP_ENABLED", "PARTY_GOLD_GRAB_ENABLED", "PARTY_HOT_POTATO_ENABLED", "PARTY_JUMP_START_ENABLED", "PARTY_LAST_FLOOR_ENABLED", "PARTY_OFF_BALANCE_ENABLED", "PARTY_RING_OUT_ENABLED", "PARTY_SPITFIRE_ENABLED", "PARTY_STORM_ENABLED"]), "a hosts build has two-player matches, their eleven games, a room's Common Ground and Trio and the fifteen party games on, and nothing else");
for (const [file, name] of Object.entries(HOSTS_SWITCHES)) {
  const text = readFileSync(file, "utf8");
  const built = hostsSource(file, text);
  check(text.includes(`${name}: boolean = false;`) && built === text.replace(`${name}: boolean = false;`, `${name}: boolean = true;`), `${file}: that one word changes, and only in the build`);
}
let refused = false;
try {
  hostsSource("src/config/liveRallyConfig.ts", "export const SOMETHING = 1;");
} catch {
  refused = true;
}
check(refused && liveHostsPlugin(false) === false && /liveHostsPlugin\(process\.env\["JOULZ_LIVE_HOSTS"\] === "1"\)/.test(readFileSync("vite.config.ts", "utf8")), "no build gets it without being asked, and none is half made");
check(/LIVE_RALLY_ENABLED \? \["rallylive@1"\] : \[\]/.test(readFileSync("src/lib/live/match/gate.ts", "utf8")) && /stages: LIVE_STAGES, door: true \}/.test(readFileSync("src/lib/live/match/dealing.ts", "utf8")), "the app itself never deals live without the door");
for (const file of ["src/lib/live/field/live.functions.ts", "src/lib/live/crowd/crowd.functions.ts"]) {
  const text = readFileSync(file, "utf8");
  check(text.indexOf("doorOpen(client)") > 0 && text.indexOf("doorOpen(client)") < text.indexOf("askForSeat(client"), `${file}: a shut door gives no seat`);
}

if (!postgresBin()) {
  check.note("NOTE: no PostgreSQL programs here: no room was dealt");
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
} else {
  const db = startLocalDb("live-door-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  const supabase = Bun.serve({
    hostname: "127.0.0.1", port: 0,
    async fetch(req) {
      const { query } = (await req.json()) as { query: string };
      const out = db.psql(/^\s*SELECT/.test(query) ? `SELECT coalesce(json_agg(r), '[]') FROM (${query}) r` : `WITH r AS (${query}) SELECT coalesce(json_agg(r), '[]') FROM r`);
      return out.ok ? new Response(out.out) : Response.json({ message: out.err }, { status: 400 });
    },
  });
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    await rooms(db, `http://127.0.0.1:${supabase.port}`);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 4).join(" | ") : String(error)}`);
  } finally {
    setCheckOverride("__DUELZ_LIVE_DEAL__", undefined);
    void supabase.stop(true);
    await rest?.stop();
    db.stop();
    Object.assign(console, quiet);
  }
}
check.report();
process.exit(0);

async function rooms(db: LocalDb, api: string): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { adminDb } = await import("../src/lib/data/db.server");
  const { doorOpen } = await import("../src/lib/live/match/door.server");
  const client = await adminDb();
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out.trim();
  };
  const door = (): string => q("SELECT open || ':' || cardinality(hosts) FROM public.live_door");
  const live = async (words: string, typed = "joulz.uk\n") => {
    const p = Bun.spawn(["bash", "scripts/live-server.sh", "joulz.uk", ...words.split(" ")], {
      env: { ...process.env, LIVE_CLOUDFLARE_STANDIN: api, SUPABASE_ACCESS_TOKEN: "token-never-shown", SUPABASE_PROJECT_REF: "abcdefghijklmnopqrst" }, stdin: new Blob([typed]), stdout: "pipe", stderr: "pipe",
    });
    const [out, err, code] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text(), p.exited]);
    if (/token-never-shown|[0-9a-f]{8}-[0-9a-f]{4}-/.test(out + err)) check(false, `${words}: a key or an account was printed`);
    return { code, said: out + err };
  };

  /* 2. */
  check(door() === "false:0", "the door starts shut, with nobody on its list");
  for (const role of ["anon", "authenticated"]) check(!db.psql(`SET ROLE ${role}; SELECT * FROM public.live_door`).ok && !db.psql(`SET ROLE ${role}; UPDATE public.live_door SET open = true`).ok, `${role}: a phone can neither read it nor open it`);
  check(!db.psql("INSERT INTO public.live_door (only_row) VALUES (false)").ok, "there is only ever the one row");

  /* Rooms. */
  let people = 0;
  const person = (guest = false): string => {
    const id = `00000000-0000-4000-8000-${String(++people).padStart(12, "0")}`;
    q(`INSERT INTO auth.users (id, is_anonymous) VALUES ('${id}', ${guest})`);
    return id;
  };
  interface Room {
    id: string;
    code: string;
    users: string[];
  }
  const as = (room: Room, i: number, fn: Parameters<typeof callServerFn>[0], data: object = {}) => callServerFn(fn, { roomId: room.id, ...data }, userToken(room.users[i]!));
  const lobby = async (host: string): Promise<Room> => {
    const other = person(true);
    // The check makes more rooms in a minute than a person may in an hour.
    q("DELETE FROM public.rate_limit_hits");
    const made = await callServerFn(duel.createRoomFn, { displayName: "Joe" }, userToken(host));
    await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Marlowe" }, userToken(other));
    const room = { id: made.roomId as string, code: made.roomCode as string, users: [host, other] };
    await as(room, 0, duel.setRoomSettingsFn, { picks: ["retro"], rounds: 3 });
    return room;
  };
  /** Rooms of this host until one has Rally in it. Both phones say they can play it, whatever they have been told. */
  const dealt = async (host: string): Promise<{ room: Room; told: boolean[]; rally: PuzzleData; others: PuzzleData[] }> => {
    for (let i = 0; i < 60; i++) {
      const room = await lobby(host);
      const told = (await Promise.all([0, 1].map((seat) => as(room, seat, duel.heartbeatFn, { live: [RALLY] })))).map((r) => (r as { live?: true }).live === true);
      const said = await as(room, 0, duel.startRoomFn);
      if (!said.ok) throw new Error(`start: ${JSON.stringify(said)}`);
      const puzzles = JSON.parse(q(`SELECT puzzles_public FROM public.duel_secrets WHERE duel_id = '${room.id}'`)) as PuzzleData[];
      const rally = puzzles.find((p) => p.type === "rally");
      if (rally) return { room, told, rally, others: puzzles.filter((p) => p !== rally) };
    }
    throw new Error("no room was dealt Rally in sixty");
  };
  /** A heartbeat's answer about the door holds for five seconds. */
  const settle = () => new Promise((done) => setTimeout(done, 5_100));
  console.log = console.warn = console.error = () => {};

  /* 3. */
  const joe = person();
  const stranger = person();
  const visitor = person(true);
  const his = await lobby(joe);
  const asGuest = await lobby(visitor);
  check((await live("open")).code === 1 && door() === "false:0", "with no host set it can't be opened");
  check((await live(`host ${asGuest.code}`)).code === 1 && door() === "false:0", "a guest's room: refused, with what to do");
  check((await live("host ZZZZZZ")).code === 1 && (await live("host")).code === 1 && (await live(`host ${his.code}`, "yes\n")).code === 1 && door() === "false:0", "no such room, no code, or anything typed but joulz.uk: nothing changed");
  const dryHost = await live(`host ${his.code} --dry-run`, "");
  check(dryHost.code === 0 && /hosted by: Joe/.test(dryHost.said) && door() === "false:0", "a dry run says whose room it is, and changes nothing");
  const hosted = await live(`host ${his.code}`);
  check(hosted.code === 0 && /Live rounds: shut/.test(hosted.said) && q("SELECT hosts[1] FROM public.live_door") === joe && door() === "false:1", "the room's host is let in, and it is still shut");

  /* 4. Shut. */
  setCheckOverride("__DUELZ_LIVE_DEAL__", HOSTS);
  const before = await dealt(joe);
  check(!liveFieldOf(before.rally) && before.told.every((t) => !t), "shut: even his own room is told nothing, and dealt an ordinary Rally");
  const opened = await live("open");
  check(opened.code === 0 && /OPEN, for rooms one account hosts and no others/.test(opened.said) && door() === "true:1" && /OPEN/.test((await live("who", "")).said), "opened, and it says for whom");
  await settle();
  const mine = await dealt(joe);
  check(!!liveFieldOf(mine.rally) && mine.told.every(Boolean), "open: both phones in his room are told, and its Rally is live");
  check(mine.others.length === 2 && mine.others.every((p) => !liveFieldOf(p)), "and its other rounds are as ever");
  const theirs = await dealt(stranger);
  check(!liveFieldOf(theirs.rally) && theirs.told.every((t) => !t), "a stranger's room at the same moment: told nothing, and dealt an ordinary Rally, even if its phones say they could");
  const guestInHis = await lobby(stranger);
  q(`UPDATE public.duel_players SET user_id = '${joe}' WHERE duel_id = '${guestInHis.id}' AND player_slot = 2`);
  const said = await as({ ...guestInHis, users: [stranger, joe] }, 1, duel.heartbeatFn);
  check(said.ok && !("live" in said), "nor is a room he only joins");

  /* The phone: nothing is asked of the live server before the room says so. */
  let asked = 0;
  const fetched = globalThis.fetch;
  globalThis.fetch = (async () => (asked++, Response.json({ v: 1, on: true, games: [RALLY] }))) as unknown as typeof fetch;
  liveWordFor("room", true);
  const first = [liveWordIn("room"), await liveWordReady(), liveInvited("room", false), asked];
  const invited = [liveInvited("room", true), liveInvited("room", true), await liveWordReady(), liveWordIn("room"), asked];
  liveInvited("room", false);
  const after = liveWordIn("room");
  globalThis.fetch = fetched;
  check(same(first, [null, false, false, 0]), "a phone that is told nothing says nothing, and never asks the live server");
  check(same(invited, [true, false, true, [RALLY], 1]) && after === null, "one that is told asks once and says what it plays, until it is told no more");

  /* 5. */
  const stopped = await live("stop");
  check(stopped.code === 0 && /shut, for everybody/.test(stopped.said) && door() === "false:1" && !(await doorOpen(client)), "stop: shut for everybody, by one row of the database");
  const next = await dealt(joe);
  check(!liveFieldOf(next.rally), "the very next room is dealt an ordinary Rally, before any phone has heard");
  await settle();
  check(!("live" in (await as(mine.room, 0, duel.heartbeatFn))) && (await dealt(joe)).told.every((t) => !t), "and his phones are told nothing again");
  q("DROP TABLE public.live_door");
  const gone = await dealt(joe);
  check(!liveFieldOf(gone.rally) && !(await doorOpen(client)), "a door that can't be read is shut, and rooms still start");
}
