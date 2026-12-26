/**
 * live-show-app-check (docs/live/server-plan.md sections 13 and 15): the app's side of the show channel, and party rooms' last
 * round, on a local PostgreSQL 16 with every migration (server-fn-harness.ts) and the app's own server functions.
 *
 *  1. Tickets: a TV's for a code in use, a player's for their own room; nobody else's. Off, the phones and the TV are told so.
 *  2. The ask: signed, it is answered with exactly the view the TV gets by asking today, and whether anything live may go with
 *     it: never in a dark last round, a rated room or outside play. Refused: unsigned, old, another room's code.
 *  3. Switched off, a heartbeat and a reaction say nothing new. A pack's emote has a receipt too; and how long a TV on the
 *     channel keeps the room's sounds from a phone that has no line.
 *  4. Party rooms: refused while off; on, the last round is shown unless the host turned that off; never carried to a new room.
 *  5. The database: public.room_topic_allowed answers as it did before for every other room, player and topic, and opens a
 *     party room's last round unless its host turned that off, never in a rated room.
 *
 * Without PostgreSQL's programs this prints a NOTE locally and fails on CI.
 *
 *   bun scripts/live-show-app-check.ts
 */
import { readFileSync } from "node:fs";
import type { PuzzleData } from "../src/lib/duel/types";
import { generateSprintLive } from "../src/lib/duel/sprint.server";
import { setCheckOverride } from "../src/lib/checkOverride";
import type { AnyCrowdGame } from "../src/lib/live/crowd/game";
import { openToken, verifyCrowdTicket } from "../src/lib/live/crowd/protocol";
import { dealtCrowd } from "../src/lib/live/crowd/round";
import { sprintLiveGame } from "../src/lib/live/games/sprint/race";
import { LIVE_SIGNATURE_HEADER, signBody } from "../src/lib/live/match/sign";
import { SHOW_ASK_IDLE_MS, verifyShowTicket } from "../src/lib/live/show/host";
import { emoteOf } from "../src/design/identity/cosmetics";
import { TV_ATTACHED_PUSHED_MS } from "../src/lib/tv/tvShow";
import type { ShowAnswer } from "../src/lib/live/show/protocol";
import { checker, same } from "./live-field-prove";
import { SIM_SECRET } from "./live-field-sim";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb } from "./server-fn-harness";

const check = checker("live-show-app-check");
const quiet = { log: console.log, warn: console.warn, error: console.error };
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL programs on the CI runner");
  else console.log("  NOTE no PostgreSQL programs found: nothing run (CI runs it)");
} else {
  const db = startLocalDb("live-show-");
  let rest: Awaited<ReturnType<typeof startRestServer>> | null = null;
  try {
    check(db.failed === null, `every migration applies (${db.failed?.file ?? "ok"})`);
    rest = await startRestServer(db.socketDir);
    Object.assign(process.env, { SUPABASE_URL: rest.url, SUPABASE_PUBLISHABLE_KEY: ANON_KEY, SUPABASE_SERVICE_ROLE_KEY: SERVICE_KEY });
    await installServerFnPlugin();
    console.log = console.warn = console.error = () => {};
    await inRooms(db);
  } catch (error) {
    check(false, `threw ${error instanceof Error ? error.stack?.split("\n").slice(0, 3).join(" | ") : String(error)}`);
  } finally {
    Object.assign(console, quiet);
    await rest?.stop();
    db.stop();
  }
}
check.report();
process.exit(0);

async function inRooms(db: LocalDb): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const { sendReactionFn } = await import("../src/lib/duel/chat.functions");
  const { tvCodeFn } = await import("../src/lib/tv/tv.functions");
  const { tvAttachedFor, tvViewFor } = await import("../src/lib/tv/tv.server");
  const { showTicketFn, tvShowTicketFn } = await import("../src/lib/live/show/show.functions");
  const { handleShowAsk, phoneShowTicket, showReceipt, showWanted, tvShowTicket } = await import("../src/lib/live/show/app.server");
  const { rememberedSettings } = await import("../src/lib/duel/roomSettings.server");
  const { readRoomSettings } = await import("../src/lib/duel/roomSettings");
  const { adminDb } = await import("../src/lib/data/db.server");
  const client = await adminDb();
  const uid = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const [one, two, outsider, watcher] = [uid(1), uid(2), uid(3), uid(4)] as const;
  const q = (sql: string): string => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  q(`INSERT INTO auth.users (id) VALUES ${[one, two, outsider, watcher].map((u) => `('${u}')`).join(", ")}`);
  const json = (v: unknown): string => `$J$${JSON.stringify(v)}$J$::jsonb`;
  const arcade = [1, 2, 3].map((seed) => ({ type: "breaker", seed, timeLimitMs: 60_000 }));

  /** A room of two in play, with a TV's code. */
  async function room(round: number, extra: string[] = [], puzzles: unknown[] = arcade): Promise<{ id: string; code: string }> {
    const made = await callServerFn(duel.createRoomFn, { displayName: "One" }, userToken(one));
    const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Two" }, userToken(two));
    if (!joined.ok) throw new Error(`join: ${JSON.stringify(joined)}`);
    const tv = (await callServerFn(tvCodeFn, { roomId: made.roomId }, userToken(one))) as { code?: string };
    q(`UPDATE public.duels SET status = 'in_progress', phase = 'puzzle', current_round = ${round}, round_count = 3, puzzles_public = ${json(puzzles)}, phase_started_at = now(), round_started_at = now(), selected_categories = selected_categories || ${json(extra)} WHERE id = '${made.roomId}';
       INSERT INTO public.duel_secrets (duel_id, puzzles_private) VALUES ('${made.roomId}', '[{},{},{}]'::jsonb) ON CONFLICT (duel_id) DO UPDATE SET puzzles_private = EXCLUDED.puzzles_private`);
    if (!tv.code) throw new Error(`no TV code: ${JSON.stringify(tv)}`);
    return { id: made.roomId as string, code: tv.code };
  }
  const rate = (id: string) => q(`INSERT INTO public.mm_matches (id, duel_id, format, choice, kind) VALUES (gen_random_uuid(), '${id}', 'bo3', 'arcade', 'live')`);
  const PARTY = ["party:room"];
  const PARTY_DARK = ["party:room", "party:dark"];

  /* 1. Tickets */
  const first = await room(1);
  const now = Date.now();
  const read = async (t: { room: string; ticket: string } | null) => t && (await verifyShowTicket(t.ticket, t.room, SIM_SECRET, now));
  const tv = await read(await tvShowTicket(client, first.code, now, SIM_SECRET));
  check(tv?.role === "tv" && tv.room === first.id && tv.code === first.code, "a TV's ticket: its room and code, no seat");
  const phone = await read(await phoneShowTicket(client, first.id, two, now, SIM_SECRET));
  check(phone?.role === "phone" && phone.slot === 2 && phone.code === "", "a player's: their own seat, and never the TV's code");
  check((await phoneShowTicket(client, first.id, outsider, now, SIM_SECRET)) === null, "an outsider gets none");
  check((await tvShowTicket(client, "ZZZZZZ", now, SIM_SECRET)) === null && (await tvShowTicket(client, first.code, now + 13 * 3_600_000, SIM_SECRET)) === null, "nor does a wrong code or one that has run out");
  check((await callServerFn(showTicketFn, { roomId: first.id }, userToken(one))) === "off" && (await callServerFn(tvShowTicketFn, { code: first.code }, userToken(watcher))) === "off", "switched off, both are told so");

  /* 2. The ask */
  type Over = { signature?: string; at?: number; now?: number; sound?: boolean; crowdOn?: boolean };
  const ask = async (id: string, code: string, { signature, at = Date.now(), now: when, sound = false, crowdOn }: Over = {}): Promise<{ status: number; body: ShowAnswer }> => {
    const body = JSON.stringify({ v: 1, kind: "show", at, room: id, code, sound });
    const request = new Request("https://joulz.uk/api/live/show", { method: "POST", body, headers: { [LIVE_SIGNATURE_HEADER]: signature ?? (await signBody(body, SIM_SECRET)) } });
    const response = await handleShowAsk(request, { client, secret: SIM_SECRET, ...(when ? { now: when } : {}), ...(crowdOn === undefined ? {} : { crowdOn }) });
    return { status: response.status, body: (await response.json()) as ShowAnswer };
  };
  const got = await ask(first.id, first.code, { sound: true });
  const polled = await tvViewFor(client, first.code, Date.now(), true);
  const still = (v: object) => ({ ...v, serverNowMs: 0 });
  check(got.status === 200 && got.body.answer.ok && same(still(got.body.answer), still(polled)), "the answer is exactly the view a TV gets by asking");
  check(got.body.lit && got.body.answer.ok && got.body.answer.live !== null && got.body.crowd === null, "live things may be shown in an ordinary round");
  check((await showWanted(client, first.id, Date.now())) && !(await showWanted(client, first.id, Date.now() + 80_000)), "the phones hear of a TV while it is there");
  check(q(`SELECT sound_on FROM public.room_tv_codes WHERE code = '${first.code}'`) === "t", "and the app keeps its sound");
  const other = await room(1);
  const wrong = await ask(first.id, other.code);
  check(!wrong.body.answer.ok && !wrong.body.lit, "another room's code opens nothing");
  check((await ask(first.id, first.code, { signature: "x" })).status === 401 && (await ask(first.id, first.code, { at: Date.now() - 120_000 })).status === 401, "an unsigned or an old ask is refused");
  const shown = async (round: number, extra: string[] = [], rated = false): Promise<string> => {
    const r = await room(round, extra);
    if (rated) rate(r.id);
    const { body } = await ask(r.id, r.code);
    return `${body.lit ? "lit" : "dark"} ${body.answer.ok && body.answer.live ? "live" : "nothing"}`;
  };
  check((await shown(3)) === "dark nothing", "an ordinary last round is dark");
  check((await shown(3, PARTY_DARK)) === "dark nothing" && (await shown(3, ["party:dark"])) === "dark nothing", "as is a party room's whose host turned it off");
  check((await shown(3, PARTY)) === "lit live", "any other party room's is lit");
  check((await shown(3, PARTY, true)) === "dark nothing" && (await shown(1, [], true)) === "dark nothing", "a rated room never is, in any round");
  q(`UPDATE public.duels SET phase = 'result' WHERE id = '${other.id}'`);
  check(!(await ask(other.id, other.code)).body.lit, "nothing is live outside play");
  const together = await room(1, [], [1, 2, 3].map((n) => dealtCrowd(generateSprintLive(n) as unknown as PuzzleData, sprintLiveGame as unknown as AnyCrowdGame)));
  const race = (await ask(together.id, together.code, { crowdOn: true })).body.crowd;
  const watch = race ? await verifyCrowdTicket(race, SIM_SECRET, Date.now()) : null;
  check(watch?.ok === true && watch.ticket.role === "tv" && watch.ticket.round === 1, "a round on one field comes with the TV's ticket to it");
  check((await ask(together.id, together.code)).body.crowd === null, "and without one while rooms' matches are off");
  q(`UPDATE public.duels SET disbanded_at = now() WHERE id = '${other.id}'`);
  const closed = (await ask(other.id, other.code)).body.answer;
  check(!closed.ok && closed.reason === "ended", "a closed room says it has ended");

  /* 3. Off */
  const beat = (await callServerFn(duel.heartbeatFn, { roomId: first.id }, userToken(one))) as object;
  check("seen" in beat && !("show" in beat), "off: a heartbeat says nothing of a show, though a TV is there");
  q(`UPDATE public.duels SET phase = 'result' WHERE id = '${first.id}'`);
  const reacted = (await callServerFn(sendReactionFn, { roomId: first.id, emoji: "🔥" }, userToken(one))) as object;
  check(!("show" in reacted), `off: nor does a reaction (${JSON.stringify(reacted)})`);
  check(typeof (await showReceipt(first.id, 1, "🔥", now, SIM_SECRET)).show === "string" && same(await showReceipt(first.id, 1, "🔥", now, ""), {}), "an emoji's receipt can be signed, and without the secret there is none");
  const emote = (await openToken((await showReceipt(first.id, 1, "reaction.retro-arcade#0", now, SIM_SECRET)).show!, SIM_SECRET)) as { code?: string } | null;
  check(emote?.code === "reaction.retro-arcade#0" && emoteOf(emote.code) !== null, "a pack's emote travels by its own name, which the TV can draw");
  q(`UPDATE public.room_tv_codes SET sound_on = true, last_seen_at = now() - interval '30 seconds' WHERE code = '${first.code}'`);
  const attached = (after: number, pushed: boolean) => tvAttachedFor(client, first.id, Date.now() + after, pushed);
  check((await attached(0, true)) && !(await attached(0, false)) && !(await attached(15_000, true)), "a TV on the channel asks every 30 s: a phone without a line leaves it the room's sounds between two, and has them back soon after it is gone");
  check(TV_ATTACHED_PUSHED_MS >= SHOW_ASK_IDLE_MS + 5_000, "with time to spare");

  /* 4. Party rooms */
  const made = await callServerFn(duel.createRoomFn, { displayName: "One" }, userToken(one));
  const settings = (over: object) => callServerFn(duel.setRoomSettingsFn, { roomId: made.roomId, picks: ["word", "retro"], rounds: 3, ...over }, userToken(one)) as Promise<{ ok: boolean; message?: string }>;
  const stored = (): string[] => JSON.parse(q(`SELECT selected_categories FROM public.duels WHERE id = '${made.roomId}'`)) as string[];
  const refused = await settings({ party: true, showLastRound: true });
  check(!refused.ok && refused.message === "Party rooms aren’t available yet." && !stored().some((v) => v.startsWith("party:")), "party rooms are refused while they are off, and nothing is stored");
  await settings({});
  const ordinary = stored();
  check(!ordinary.some((v) => v.startsWith("party:")), "an ordinary room stores what it always has");
  setCheckOverride("__DUELZ_PARTY_ROOMS__", true);
  check((await settings({ party: true, showLastRound: false })).ok && same(stored(), [...ordinary, ...PARTY_DARK]) && readRoomSettings(stored()).settings.party?.showLastRound === false, "on: a party room whose host turned its last round off");
  check((await settings({ party: true })).ok && same(stored(), [...ordinary, ...PARTY]) && readRoomSettings(stored()).settings.party?.showLastRound === true, "and shown when they say nothing");
  check(same(rememberedSettings(stored()), ordinary), "a host's next room is an ordinary one again");
  check((await settings({ showLastRound: true })).ok && same(stored(), ordinary), "showing the last round means nothing outside a party room");
  setCheckOverride("__DUELZ_PARTY_ROOMS__", undefined);

  /* 5. The database's rule, beside the one before it */
  const old = readFileSync("supabase/migrations/20261205110000_room_tv_live.sql", "utf8");
  q(old.slice(old.indexOf("CREATE OR REPLACE FUNCTION")).replaceAll("room_topic_allowed", "room_topic_before"));
  const rooms = { ordinary: await room(3), "party, dark": await room(3, PARTY_DARK), "not a party": await room(3, ["party:dark"]), "party, shown": await room(3, PARTY), "rated party": await room(3, PARTY) };
  rate(rooms["rated party"].id);
  q(`UPDATE public.room_tv_codes SET watcher_user_id = '${watcher}', last_seen_at = now();
     INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct) SELECT id, 2, 3, 100, true FROM public.duels WHERE status = 'in_progress'`);
  // Asked in one go for each player, with the TV just seen: the rule only counts a TV that was there moments ago.
  const answers = (id: string): Record<string, [string, string]> => {
    const out: Record<string, [string, string]> = {};
    const topics = [1, 2, 3, 4].flatMap((r) => [`room-live-${id}:${r}`, `room-watch-${id}:${r}`, `room-follow-${id}:${r}:1`, `room-follow-${id}:${r}:2`]).concat(`room-chat-${id}`, `race-ghosts-${id}:2`);
    q("UPDATE public.room_tv_codes SET last_seen_at = now()");
    for (const [who, user] of Object.entries({ playing: one, finished: two, outsider, TV: watcher })) {
      const asked = topics.flatMap((topic) => [false, true].map((write) => ({ topic, write })));
      const lines = q(`SELECT set_config('request.jwt.claims', '{"sub":"${user}","role":"authenticated"}', false); ${asked.map(({ topic, write }) => `SELECT public.room_topic_before('${topic}', ${write}) || ' ' || public.room_topic_allowed('${topic}', ${write});`).join(" ")}`).trim().split("\n").slice(-asked.length);
      asked.forEach(({ topic, write }, n) => (out[`${who} ${write ? "sends on" : "reads"} ${topic.replace(`-${id}`, "")}`] = lines[n]!.split(" ") as [string, string]));
    }
    return out;
  };
  // The one answer that did change (26 Dec 2026): Racing's ghosts in the last round, which the app never joins.
  const ghosts = (id: string, user: string, write: boolean): string[] => q(`SELECT set_config('request.jwt.claims', '{"sub":"${user}","role":"authenticated"}', false); SELECT public.room_topic_before('race-ghosts-${id}:3', ${write}) || ' ' || public.room_topic_allowed('race-ghosts-${id}:3', ${write})`).trim().split("\n").at(-1)!.split(" ");
  const last = Object.values(rooms).flatMap(({ id }) => [one, two, outsider, watcher].flatMap((user) => [false, true].map((write) => ghosts(id, user, write))));
  check(last.length === 40 && last.every(([, now]) => now === "false") && last.filter(([before]) => before === "true").length === 20, "the database: nobody reads or sends on race-ghosts in the last round, in any room, where both its players could before");
  for (const [name, { id }] of Object.entries(rooms)) {
    const all = answers(id);
    const changed = Object.entries(all).filter(([, [a, b]]) => a !== b).map(([k, [, b]]) => `${k}: ${b}`);
    const want = name === "party, shown" ? ["playing reads room-live:3: true", "playing sends on room-live:3: true", "playing sends on room-follow:3:1: true", "finished reads room-live:3: true", "finished sends on room-live:3: true", "finished reads room-follow:3:1: true", "TV reads room-live:3: true"] : [];
    check(same(changed.sort(), want.sort()) && Object.values(all).some(([a]) => a === "true"), `the database, ${name}: ${want.length ? "only its last round opens, to those who may look on" : `as before, all ${Object.keys(all).length} answers`} (${changed.join("; ") || "no change"})`);
  }
}
