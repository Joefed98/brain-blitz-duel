/**
 * live-reactions-check (stage 3 PR 6, 4 Dec 2026): reactions while others play.
 *
 *  1. The rules (src/lib/live/watchReactions.ts): the tray's four reactions (equipped emotes first, then the room's
 *     emoji), the "N reactions while you played" line, and a received reaction's checks (the room's roster, one a
 *     second per sender).
 *  2. The server on a real database (every migration applied to a local PostgreSQL 16, the app's real server functions
 *     through scripts/server-fn-harness.ts): in a round's puzzle phase a finished player's reaction goes on the round's
 *     private watch topic with the sender from the server's own row, never on the chat topic, and is counted; a player
 *     still playing is refused and nothing is sent; outside the puzzle phase the chat topic as before; the count
 *     answers only a finished player and starts again with Play again's next game; no phone role reaches the new
 *     table or functions.
 *  3. The real components (happy-dom): the tray's four buttons, a reaction rising from its sender's row with their
 *     name, the line, and nothing for a tap to hit in the floats.
 *  4. The wiring: the room screen hands the standings the tray, the floats and the line; the phone joins the watch
 *     topic through the live channels' private opener and never sends on it; reduced motion holds a float still.
 */
import { readFileSync } from "node:fs";

import { ROOM_EMOJI, WATCH_REACTION_PLAYING } from "../src/lib/duel/chatConstants";
import { takeWatchReaction, trayReactions, TRAY_SIZE, WATCH_FLOAT_MS, whilePlayingLine } from "../src/lib/live/watchReactions";
import {
  ANON_KEY,
  callServerFn,
  installServerFnPlugin,
  postgresBin,
  SERVICE_KEY,
  startLocalDb,
  startRestServer,
  userToken,
  type LocalDb,
  type RestServer,
} from "./server-fn-harness";

const failures: string[] = [];
let passes = 0;
const out = console.log;
function check(ok: boolean, message: string): void {
  if (ok) passes++;
  else failures.push(message);
  out(`  ${ok ? "ok" : "FAIL"} ${message}`);
}

/* ------------------------------------------------------------ 1. the rules */
{
  check(TRAY_SIZE === 4 && JSON.stringify(trayReactions([])) === JSON.stringify(ROOM_EMOJI.slice(0, 4)), "no packs equipped: the room's first four emoji");
  const two = trayReactions(["reaction.banter#0", "reaction.neon#0"]);
  check(two.length === 4 && two[0] === "reaction.banter#0" && two[1] === "reaction.neon#0" && two[2] === ROOM_EMOJI[0] && two[3] === ROOM_EMOJI[1], `equipped emotes first, then the room's emoji (${two.join(" ")})`);
  const many = trayReactions(["a#0", "b#0", "a#0", "c#0", "d#0", "e#0"]);
  check(many.join(",") === "a#0,b#0,c#0,d#0", "four at most, never twice");
  check(whilePlayingLine(null) === null && whilePlayingLine(0) === null, "no line when nobody reacted, or before the server answers");
  check(whilePlayingLine(1) === "1 reaction while you played" && whilePlayingLine(3) === "3 reactions while you played", "the line, one and several");
  check(WATCH_FLOAT_MS === 1_400, "a reaction rises for about 1.4 s");
  const roster = [
    { user_id: "u1", public_id: "p1", display_name: "Me", status: "active", muted_by_host: false },
    { user_id: "u2", public_id: "p2", display_name: "Ali", status: "active", muted_by_host: false },
    { user_id: "u3", public_id: "p3", display_name: "Sam", status: "left", muted_by_host: false },
    { user_id: "u4", public_id: "p4", display_name: "Kit", status: "active", muted_by_host: true },
  ];
  const lastAt = new Map<string, number>();
  const first = takeWatchReaction({ emoji: ROOM_EMOJI[0], playerId: "p2", name: "spoof" }, roster, lastAt, 10_000, "a");
  check(first?.name === "Ali" && first.userId === "p2" && first.emoji === ROOM_EMOJI[0], "a reaction from the room: named from the room's own list");
  check(takeWatchReaction({ emoji: ROOM_EMOJI[1], playerId: "p2", name: "Ali" }, roster, lastAt, 10_500, "b") === null, "one a second per sender");
  check(takeWatchReaction({ emoji: ROOM_EMOJI[1], playerId: "p2", name: "Ali" }, roster, lastAt, 11_000, "c") !== null, "the next second, taken");
  check(takeWatchReaction({ emoji: ROOM_EMOJI[0], playerId: "p3" }, roster, lastAt, 20_000, "d") === null && takeWatchReaction({ emoji: ROOM_EMOJI[0], playerId: "p4" }, roster, lastAt, 20_000, "e") === null, "a player who left, or one the host muted: nothing");
  check(takeWatchReaction({ emoji: "<img>", playerId: "p2" }, roster, lastAt, 30_000, "f") === null && takeWatchReaction({ emoji: ROOM_EMOJI[0], playerId: "nobody" }, roster, lastAt, 30_000, "g") === null, "a code outside the set, or a sender outside the room: nothing");
}

/* ------------------------------------------------------------ 2. the server on a real database */
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const HOST = uid(61);
const ALI = uid(62);
const SAM = uid(63);
let db: LocalDb | null = null;
let rest: RestServer | null = null;
if (!postgresBin()) {
  if (process.env["CI"]) check(false, "no PostgreSQL binaries on the CI runner");
  else out("  NOTE no PostgreSQL binaries found: the database part didn't run (CI runs it)");
} else {
  const quiet = { log: console.log, warn: console.warn, error: console.error };
  console.log = () => {};
  console.warn = () => {};
  console.error = () => {};
  try {
    db = startLocalDb("live-reactions-check-");
    check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
    rest = await startRestServer(db.socketDir);
    process.env["SUPABASE_URL"] = rest.url;
    process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
    process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
    await installServerFnPlugin();
    await runDb(db);
  } catch (err) {
    check(false, `harness: ${err instanceof Error ? err.stack ?? err.message : String(err)}`);
  } finally {
    await rest?.stop();
    db?.stop();
    Object.assign(console, quiet);
  }
}

async function runDb(db: LocalDb): Promise<void> {
  const q = (sql: string) => {
    const r = db.psql(sql);
    if (!r.ok) throw new Error(`psql: ${r.err}`);
    return r.out.trim();
  };
  const duel = await import("../src/lib/duel/duel.functions");
  const chat = await import("../src/lib/duel/chat.functions");
  const tok = (u: string) => userToken(u);
  q(`INSERT INTO auth.users (id) VALUES ('${HOST}'), ('${ALI}'), ('${SAM}')`);
  const made = await callServerFn(duel.createRoomFn, { displayName: "Host" }, tok(HOST));
  const roomId: string = made.roomId;
  for (const [u, n] of [[ALI, "Ali"], [SAM, "Sam"]] as const) {
    const joined = await callServerFn(duel.joinRoomFn, { roomCode: made.roomCode, displayName: n }, tok(u));
    check(joined.ok === true, `${n} joins`);
  }
  const slotOf = (u: string) => Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${u}'`));
  const publicIdOf = (u: string) => q(`SELECT public_id FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${u}'`);
  const messages = (topic: string) => Number(q(`SELECT count(*) FROM realtime.messages WHERE topic = '${topic}'`));
  const chatTopic = `room-chat-${roomId}`;
  const watch1 = `room-watch-${roomId}:1`;
  const again = () => q(`UPDATE public.duel_players SET last_reaction_at = NULL WHERE duel_id = '${roomId}'`);

  // Round 1's puzzle phase: Ali has finished (a stored result), Sam still plays.
  q(`UPDATE public.duels SET status = 'in_progress', phase = 'puzzle', current_round = 1, round_count = 6, phase_started_at = now() WHERE id = '${roomId}'`);
  q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score)
     VALUES ('${roomId}', ${slotOf(ALI)}, 1, '', true, 20000, 118)`);
  const chatBefore = messages(chatTopic);

  const sent = await callServerFn(chat.sendReactionFn, { roomId, emoji: ROOM_EMOJI[2] }, tok(ALI));
  check(sent.ok === true, "a finished player's reaction in the round is sent");
  const row = q(`SELECT event || '|' || private::text || '|' || payload::text FROM realtime.messages WHERE topic = '${watch1}' ORDER BY id DESC LIMIT 1`);
  const [event, priv, payloadText] = row.split("|");
  const payload = JSON.parse(payloadText ?? "{}") as Record<string, unknown>;
  check(event === "reaction" && priv === "true", `it goes on the round's private watch topic (${event}, private ${priv})`);
  check(payload["playerId"] === publicIdOf(ALI) && payload["name"] === "Ali" && payload["slot"] === slotOf(ALI) && payload["emoji"] === ROOM_EMOJI[2] && !("userId" in payload), `the sender from the server's own row, by public id (${payloadText})`);
  check(messages(chatTopic) === chatBefore, "nothing goes on the chat topic, which players still playing hear");

  const playing = await callServerFn(chat.sendReactionFn, { roomId, emoji: ROOM_EMOJI[0] }, tok(SAM));
  check(playing.ok === false && playing.message === WATCH_REACTION_PLAYING, `a player still playing is refused (${playing.message})`);
  check(messages(watch1) === 1 && messages(chatTopic) === chatBefore, "and nothing is sent anywhere");

  again();
  await callServerFn(chat.sendReactionFn, { roomId, emoji: ROOM_EMOJI[3] }, tok(ALI));
  const count = await callServerFn(chat.watchReactionsSentFn, { roomId, round: 1 }, tok(ALI));
  check(count.sent === 2, `the round's reactions are counted (${count.sent})`);
  const notYet = await callServerFn(chat.watchReactionsSentFn, { roomId, round: 1 }, tok(SAM));
  check(notYet.sent === 0, "the count answers only a player whose own result is stored");
  q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, score)
     VALUES ('${roomId}', ${slotOf(SAM)}, 1, '', true, 5000, 90)`);
  const samDone = await callServerFn(chat.watchReactionsSentFn, { roomId, round: 1 }, tok(SAM));
  check(samDone.sent === 2, `once Sam finishes: "${whilePlayingLine(samDone.sent)}"`);

  // Between rounds: the chat topic as before.
  again();
  q(`UPDATE public.duels SET phase = 'reveal' WHERE id = '${roomId}'`);
  const between = await callServerFn(chat.sendReactionFn, { roomId, emoji: ROOM_EMOJI[1] }, tok(SAM));
  check(between.ok === true && messages(chatTopic) === chatBefore + 1 && messages(watch1) === 2, "outside the puzzle phase: the chat topic as before, nothing counted");

  // Play again: the next game's round 1 counts from 0.
  q(`UPDATE public.duels SET tournament_history = '[{"x":1}]'::jsonb WHERE id = '${roomId}'`);
  const next = await callServerFn(chat.watchReactionsSentFn, { roomId, round: 1 }, tok(ALI));
  check(next.sent === 0, "Play again's next game counts from 0");

  // No phone role reaches any of it.
  const roles = q(`SELECT string_agg(r || ':' || has_function_privilege(r, 'public.room_watch_reaction(uuid, integer, jsonb)', 'EXECUTE')::text || ':' || has_function_privilege(r, 'public.room_watch_reactions_sent(uuid, integer)', 'EXECUTE')::text || ':' || has_table_privilege(r, 'public.room_watch_reaction_counts', 'SELECT')::text, ',') FROM unnest(ARRAY['anon', 'authenticated']) AS r`);
  check(roles === "anon:false:false:false,authenticated:false:false:false", `no phone role runs the functions or reads the counts (${roles})`);
  check(q(`SELECT count(*) FROM realtime.messages WHERE NOT private`) === "0", "nothing ever goes on a public topic");
}

/* ------------------------------------------------------------ 3. the real components */
{
  const { Window } = await import("happy-dom");
  const win = new Window({ url: "https://joulz.uk/duel/ABCD" });
  for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "localStorage", "sessionStorage", "location", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "CustomEvent"] as const) {
    const value = (win as unknown as Record<string, unknown>)[key];
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "MutationObserver", "CustomEvent"].includes(key) ? (value as (...a: unknown[]) => unknown).bind(win) : value });
  }
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  const React = await import("react");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { LiveStandings } = await import("../src/components/live/LiveStandings");
  const { ReactionTray } = await import("../src/components/live/ReactionTray");
  const { ReactionFloats } = await import("../src/components/live/ReactionFloat");
  const player = (slot: number, name: string, submitted: number | null) => ({ player_slot: slot, display_name: name, status: "active", submitted_round: submitted, public_id: `p${slot}` });
  const players = [player(1, "Me", 2), player(2, "Ali", 2), player(3, "Sam", 1)];
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host as unknown as HTMLElement);
  const sentCodes: string[] = [];
  const float = { id: "f1", emoji: ROOM_EMOJI[3]!, name: "Ali", userId: "p2", at: 0 };
  const mine = { id: "f2", emoji: ROOM_EMOJI[0]!, name: "Me", userId: "p1", at: 0 };
  await act(async () => {
    root.render(
      React.createElement(LiveStandings, {
        players: players as never,
        round: 2,
        mySlot: 1,
        myScore: 118,
        msLeft: 20_000,
        looks: new Map(),
        tray: React.createElement(ReactionTray, { myKey: null, onReact: (code: string) => sentCodes.push(code) }),
        floats: React.createElement(ReactionFloats, { reactions: [float, mine], slotOf: (key: string) => players.find((p) => p.public_id === key)?.player_slot, youKey: "p1" }),
        reactionsLine: whilePlayingLine(3),
      }),
    );
    await new Promise((r) => setTimeout(r, 20));
  });
  const buttons = [...host.querySelectorAll("[data-reaction-tray] button")];
  check(buttons.length === 4 && buttons.every((b) => /^React /.test(b.getAttribute("aria-label") ?? "")), `the tray: four reaction buttons, each named (${buttons.map((b) => b.getAttribute("aria-label")).join(", ")})`);
  await act(async () => (buttons[2] as unknown as { click(): void }).click());
  check(sentCodes.join() === ROOM_EMOJI[2], "a tap sends that reaction");
  const floatNames = [...host.querySelectorAll("[data-reaction-float] .live-reaction-name")].map((e) => e.textContent);
  check(floatNames.join() === "Ali,You", `a reaction shows with its sender's name, your own as "You" (${floatNames.join()})`);
  check(host.querySelector('[data-live-slot="2"]') !== null && host.querySelector("[data-reaction-floats]")?.getAttribute("aria-hidden") === "true", "it rises from its sender's row (each row marked by its seat), hidden from screen readers");
  check(host.querySelector("[data-live-reactions-line]")?.textContent === "3 reactions while you played", "the line under the header");
  await act(async () => root.unmount());
}

/* ------------------------------------------------------------ 4. the wiring */
{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/const watchReactions = useWatchReactions\(duel\?\.id \?\? null, round, finishedWatching, players\);/.test(route), "the room listens to the watch topic only while this player watches the round");
  check(/tray=\{<ReactionTray myKey=\{myKey\} onReact=\{\(code\) => void chat\.react\(code\)\} \/>\}/.test(route) && /floats=\{<ReactionFloats reactions=\{watchReactions\.reactions\}[^\n]*youKey=\{myKey\} \/>\}/.test(route) && /reactionsLine=\{whilePlayingLine\(watchReactions\.sentWhilePlaying\)\}/.test(route), "the standings get the tray, the floats and the line");
  const hook = readFileSync("src/lib/live/useWatchReactions.ts", "utf8");
  check(!/\.channel\(/.test(hook) && /supabaseOpener/.test(hook) && /opener\.open\(topic, \{ private: true, self: false \}\)/.test(hook), "the phone joins the watch topic through the live channels' private opener");
  check(!/\.send\(/.test(hook), "the phone never sends on the watch topic");
  const fn = readFileSync("src/lib/duel/chat.functions.ts", "utf8");
  const send = fn.slice(fn.indexOf("export const sendReactionFn"), fn.indexOf("export const watchReactionsSentFn"));
  check(send.indexOf("sendWatchReaction(") > 0 && send.indexOf("sendWatchReaction(") < send.indexOf("broadcastRoomReaction(await admin()"), "the server routes each reaction before the chat topic is ever used");
  const css = readFileSync("src/polish-layout/live-standings.css", "utf8");
  check(/@media \(prefers-reduced-motion: reduce\) \{\s*\.live-reaction-float \{\s*animation: none !important;/.test(css), "reduced motion: a reaction shows still beside its row");
  check(/\.live-reaction-floats \{[^}]*pointer-events: none/.test(css), "the floats take no taps");
}

out(`live-reactions-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  out(`FAIL: ${failures.join("; ")}`);
  process.exit(1);
}
out("PASS: reactions while others play: the tray, the watch topic for finished players only, the count while you played, the floats and the wiring");
process.exit(0);
