/**
 * tv-check (stage 3, 4 Dec 2026): the room TV (src/lib/tv/). No browser.
 *
 *  1. The view's rules (buildTvView, pure): never an answer, an extra, an account id or a public id; the game only once
 *     its round has begun; who has finished from `submitted_round`; a round's scores and the standings only through
 *     rounds every player may read, so the final round is held until the winner reveal ("Scores are in" on the TV too);
 *     the podium from the winner reveal; the code rules.
 *  2. On a local PostgreSQL through the real server functions: a seated player gets the room's one code (the same for
 *     everyone who asks); someone outside the room gets none; the TV reads the room with it, a wrong code nothing; the
 *     view follows the room through a round; an old code and a disbanded room close it; Play again keeps it; phones
 *     can't read the codes table.
 *  3. The real TvScreen and TvSheet in happy-dom: each moment's markup, no score where the room keeps it back.
 *  4. The wiring: the lobby menu's "Show on a TV", the /tv route, the rate limits.
 *  6. The TV as the show (5 Dec 2026): a moment for each of the room's screens, the table before the last round, the
 *     category before the game, the attached TV on the database (its sound reaching every phone's heartbeat, never an
 *     outsider's), the phone's sound gate (the room's sounds to the TV, the game's kept), the cross-fades, the podium on
 *     stage 8's beats and every moment drawn.
 *  7. Joe's notes on the show (5 Dec 2026): the big moments fill the TV (the lineup and the 1v1 versus laid out for the
 *     screen, the winner's full card on the podium), the lobby's QR code (read back from the drawn path to the room's
 *     link, qrcode-generator on the TV page only), the round winner's replay only at the round's results (the server
 *     refuses it while anyone may still play), and live scores only where the room's race strip shows them (the view's
 *     live topic, the TV's read-only branch of public.room_topic_allowed, never a write, watch or Follow).
 *  5. The look pass (5 Dec 2026): the stage's layout rules (16 players fit, band names at 28 px or more at 1920 × 1080,
 *     nothing on the TV under 28 px), the players as stage 6's bands and chips, the backdrop's modes, the podium in
 *     stage 8's show kit, no "…" anywhere, and the cards' server read (an under-18 drawn on colour and initial).
 *
 *   bun scripts/tv-check.tsx
 */
import { readFileSync } from "node:fs";
import { Window } from "happy-dom";

import { roomCheck, lobby, phaseOf, uid, withRoomHarness } from "./room-checks-lib";

const t = roomCheck("tv-check", "the room TV: one code a room for its players, a read-only view under the room's rules (the final round held), its screens and wiring.");
const { check, section } = t;

const { buildTvView } = await import("../src/lib/tv/tv.server");
const { normaliseTvCode, tvCodeShown, TV_CODE_TTL_MS } = await import("../src/lib/tv/tv");
type DuelRow = import("../src/lib/duel/types").DuelRow;

/* ------------------------------------------------------------ 1. the view's rules */
const ROOM = "d0000000-0000-4000-8000-000000000001";
const player = (slot: number, name: string, submitted: number, status = "active") =>
  ({ id: `p${slot}`, duel_id: ROOM, player_slot: slot, display_name: name, user_id: `00000000-0000-4000-8000-00000000000${slot}`, public_id: `pub-${slot}`, ready_round: 0, intro_ready_round: 0, muted_by_host: false, last_reaction_at: null, last_seen_at: "", status, joined_at: "", colour: slot, icon: null, submitted_round: submitted }) as never;
const result = (slot: number, round: number, score: number) =>
  ({ id: `r${slot}-${round}`, duel_id: ROOM, player_slot: slot, round_number: round, score, is_correct: true, ms_remaining: 1000, reaction_avg_ms: null, correct_count: null, errors: null, extra: { secret: `extra-${slot}-${round}` }, answer: `answer-${slot}-${round}`, submitted_at: "" }) as never;
const room = (o: Partial<DuelRow>): DuelRow =>
  ({ id: ROOM, room_code: "ZK4P", status: "in_progress", current_round: 1, phase: "puzzle", phase_started_at: new Date(1_000_000).toISOString(), round_count: 3, disbanded_at: null, puzzles_public: [{ type: "breaker", seed: 1 }, { type: "hover", seed: 2 }, { type: "rally", seed: 3 }], selected_categories: [], ...o }) as unknown as DuelRow;
const PLAYERS = [player(1, "Me", 3), player(2, "Ali", 3), player(3, "Sam", 2)];
const RESULTS = [1, 2, 3].flatMap((r) => [result(1, r, 100 + r), result(2, r, 120 + r), ...(r < 3 ? [result(3, r, 90 + r)] : [])]);
{
  const leaks = (json: string) => /answer-|extra-|00000000-0000-4000-8000|pub-\d/.test(json);
  for (const status of ["waiting", "in_progress", "finished"] as const)
    for (const phase of ["starting", "round_title", "intro", "puzzle", "reveal", "result", "standings", "winner_reveal"])
      for (const r of [1, 2, 3]) {
        const json = JSON.stringify(buildTvView(room({ status, phase: phase as never, current_round: r }), PLAYERS, RESULTS, 2_000_000));
        if (leaks(json)) check(false, `${status} ${phase} round ${r}: the view carries an answer, extra or id`);
      }
  check(true, "no view, in any status, phase or round, carries an answer, an extra, an account id or a public id");
  const title = buildTvView(room({ current_round: 2, phase: "round_title" }), PLAYERS, RESULTS, 0);
  check(title.game === null, "the game isn't named before its round begins");
  const intro = buildTvView(room({ current_round: 2, phase: "intro" }), PLAYERS, RESULTS, 0);
  check(intro.game?.type === "hover" && intro.game.name.length > 0, "the round's game from its intro");
  const playing = buildTvView(room({ current_round: 2, phase: "puzzle" }), PLAYERS, RESULTS, 0);
  check(playing.roundScores === null && playing.standingsThrough === 1, `while round 2 plays: no round scores, standings after round 1 (${playing.standingsThrough})`);
  check(playing.players.map((p) => p.finished).join() === "false,false,true", "who has finished, from submitted_round");
  check(playing.timeLimitMs !== null && playing.phaseStartedAtMs === 1_000_000, "the round's clock");
  const r2 = buildTvView(room({ current_round: 2, phase: "result" }), PLAYERS, RESULTS, 0);
  check(r2.roundScores?.map((s) => `${s.slot}:${s.score}`).join() === "2:122,1:102,3:92" && r2.standingsThrough === 2, "round 2's results: its scores, highest first, and standings after it");
  for (const phase of ["puzzle", "reveal", "result"]) {
    const v = buildTvView(room({ current_round: 3, phase: phase as never }), PLAYERS, RESULTS, 0);
    check(v.roundScores === null && v.standingsThrough === 2, `the final round's ${phase}: held (no round scores; standings after round 2)`);
    check(v.finalHeld === (phase === "result"), `the final round's ${phase}: "Scores are in" only on its results screen`);
  }
  const reveal = buildTvView(room({ current_round: 3, phase: "winner_reveal" }), PLAYERS, RESULTS, 0);
  check(reveal.standingsThrough === 3 && reveal.roundScores !== null && !reveal.finalHeld, "the winner reveal: everything opens");
  const done = buildTvView(room({ status: "finished", current_round: 3, phase: "result" }), PLAYERS, RESULTS, 0);
  check(done.standingsThrough === 3 && done.standings[0]?.slot === 2, "a finished room: the final standings");
  const waiting = buildTvView(room({ status: "waiting", current_round: 0, phase: "starting" }), PLAYERS, [], 0);
  check(waiting.round === 0 && waiting.players.length === 3 && waiting.players.every((p) => !p.finished), "the lobby: the players, nothing finished");
  check(normaliseTvCode("abc-def") === "ABCDEF" && normaliseTvCode(" ab cd ef ") === "ABCDEF" && normaliseTvCode("ABCDE0") === null && normaliseTvCode("ABCDE") === null && normaliseTvCode(7) === null, "codes: case, spaces and dashes forgiven; never 0, 1, I, L or O; six characters");
  check(tvCodeShown("ABCDEF") === "ABC DEF", "shown in two halves");
}

/* ------------------------------------------------------------ 2. on the database */
const ALI = uid(1);
const BO = uid(2);
const OUT = uid(3);
const ELSE = uid(4);
await withRoomHarness(t, "tv-check", [ALI, BO, OUT, ELSE], async (h) => {
  const { q, call, token, duel } = h;
  const fns = await import("../src/lib/tv/tv.functions");
  let roomId = "";
  let code = "";
  await section("codes", async () => {
    const made = await lobby(h, ALI, [BO], 3);
    roomId = made.roomId;
    const a = (await call(fns.tvCodeFn, { roomId }, token(ALI))) as { code: string } | null;
    const b = (await call(fns.tvCodeFn, { roomId }, token(BO))) as { code: string } | null;
    const out = await call(fns.tvCodeFn, { roomId }, token(OUT));
    code = a?.code ?? "";
    check(!!normaliseTvCode(code), `a seated player gets a code (${code})`);
    check(b?.code === code, "the same code for every player who asks: one a room");
    check(out === null, "someone outside the room gets none");
    const { error } = await h.device(ALI).from("room_tv_codes").select("code");
    const { data } = await h.device(ALI).from("room_tv_codes").select("code");
    check(!!error || (data ?? []).length === 0, "phones can't read the codes table");
  });
  await section("the players' cards", async () => {
    const born = (years: number) => new Date(Date.UTC(new Date().getUTCFullYear() - years, 0, 15)).toISOString().slice(0, 10);
    q(`SET session_replication_role = replica; INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number) VALUES
      ('${ALI}', 'Ali_Gold', 'ali_gold', 7, DATE '${born(30)}', 52), ('${BO}', 'Bo_Kid', 'bo_kid', 12, DATE '${born(15)}', 53)`);
    for (const [item, slot] of [["card-art.grid", "card-art"], ["frame.gold", "frame"]] as const) {
      q(`SELECT public.economy_grant_item('${ALI}', '${item}', 'grant')`);
      q(`SELECT public.economy_equip('${ALI}', '${slot}', '${item}')`);
    }
    const cards = (await call(fns.tvCardsFn, { code }, token(OUT))) as Record<string, { card?: { cardArt?: string; frame?: string } }>;
    const aliSlot = q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${ALI}'`);
    check(Object.keys(cards).join() === aliSlot && cards[aliSlot]?.card?.cardArt === "card-art.grid" && cards[aliSlot]?.card?.frame === "frame.gold", `the adult's card, keyed by seat slot, with their art and frame (${JSON.stringify(cards).slice(0, 160)})`);
    check(!Object.keys(cards).includes(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${BO}'`)), "an under-18 has no card on the TV (drawn on colour and initial, the room's rule for anything outside it)");
    check(!/[0-9a-f]{8}-[0-9a-f]{4}-/.test(JSON.stringify(cards)), "the cards carry no account or public id");
    check(JSON.stringify(await call(fns.tvCardsFn, { code: code === "ABCDEF" ? "ABCDEG" : "ABCDEF" }, token(OUT))) === "{}", "a wrong code reads no cards");
    check(JSON.stringify(await call(fns.tvCardsFn, { code: "!!" }, token(OUT))) === "{}", "junk reads no cards");
  });
  await section("the TV's view", async () => {
    const v = (await call(fns.tvViewFn, { code: code.toLowerCase() }, token(OUT))) as { ok: boolean; roomCode?: string; status?: string; players?: unknown[] };
    check(v.ok && v.status === "waiting" && (v.players ?? []).length === 2, `a TV (any device) reads the lobby with the code (${JSON.stringify(v).slice(0, 120)})`);
    const wrong = (await call(fns.tvViewFn, { code: "ABCDEF" === code ? "ABCDEG" : "ABCDEF" }, token(OUT))) as { ok: boolean; reason?: string };
    check(!wrong.ok && wrong.reason === "code", "a wrong code reads nothing");
    const junk = (await call(fns.tvViewFn, { code: "!!" }, token(OUT))) as { ok: boolean };
    check(!junk.ok, "junk reads nothing");
    await call(duel.startRoomFn, { roomId }, token(ALI));
    q(`UPDATE public.duels SET current_round = 1, phase = 'intro' WHERE id = '${roomId}'`);
    const intro = (await call(fns.tvViewFn, { code }, token(OUT))) as { game?: { type: string } | null; round?: number };
    check(intro.round === 1 && !!intro.game, `the view follows the room: round 1's game from its intro (${JSON.stringify(intro.game)})`);
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, ms_remaining, is_correct, answer) VALUES ('${roomId}', 1, 3, 140, 1000, true, 'secret-a'), ('${roomId}', 2, 3, 150, 1000, true, 'secret-b')`);
    q(`UPDATE public.duels SET current_round = 3, phase = 'result' WHERE id = '${roomId}'`);
    const held = (await call(fns.tvViewFn, { code }, token(OUT))) as { roundScores?: unknown; finalHeld?: boolean };
    check(held.roundScores === null && held.finalHeld === true && !JSON.stringify(held).includes("secret"), "the final round's results screen: held, no answers");
    q(`UPDATE public.duels SET phase = 'winner_reveal' WHERE id = '${roomId}'`);
    const open = (await call(fns.tvViewFn, { code }, token(OUT))) as { roundScores?: { score: number }[] | null };
    check((open.roundScores ?? []).map((r) => r.score).join() === "150,140", "the winner reveal: the round's scores");
  });
  await section("the TV as the show: a TV attached with its sound on", async () => {
    const beat = async (user: string) => (await call(duel.heartbeatFn, { roomId }, token(user))) as { ok: boolean; seen?: unknown; tv?: boolean };
    check((await beat(ALI)).tv === false, "a TV polling with its sound off: the phones keep every sound");
    await call(fns.tvViewFn, { code, sound: true }, token(OUT));
    check((await beat(ALI)).tv === true && (await beat(BO)).tv === true, "Sound on: every phone in the room hears that the TV takes the room's sounds");
    const row = q(`SELECT sound_on || ',' || (last_seen_at IS NOT NULL) FROM public.room_tv_codes WHERE duel_id = '${roomId}'`);
    check(row === "true,true", `the TV's poll and its sound are noted (${row})`);
    q(`UPDATE public.room_tv_codes SET last_seen_at = now() - interval '11 seconds' WHERE duel_id = '${roomId}'`);
    check((await beat(ALI)).tv === false, "a TV that stopped asking (over 10 s): the phones play every sound again");
    await call(fns.tvViewFn, { code, sound: true }, token(OUT));
    check((await beat(ALI)).tv === true, "back again");
    await call(fns.tvViewFn, { code, sound: false }, token(OUT));
    check((await beat(ALI)).tv === false, "the TV's sound off reaches the phones at once (a change is always noted)");
    const outsider = await beat(OUT);
    check(outsider.tv === undefined && outsider.seen === undefined, "someone outside the room hears nothing about its TV");
    const before = q(`SELECT last_seen_at FROM public.room_tv_codes WHERE duel_id = '${roomId}'`);
    await call(fns.tvViewFn, { code, sound: false }, token(OUT));
    check(q(`SELECT last_seen_at FROM public.room_tv_codes WHERE duel_id = '${roomId}'`) === before, "polls within 5 s with the same sound write nothing");
  });
  await section("the TV's replays and live scores on the database", async () => {
    // Replays: only the current round, only once its results are open to everyone.
    q(`UPDATE public.duels SET current_round = 1, phase = 'puzzle', phase_started_at = now() WHERE id = '${roomId}'`);
    check((await call(fns.tvReplayFn, { code, round: 1 }, token(OUT))) === null, "a replay is refused while the round is played");
    check((await call(fns.tvReplayFn, { code, round: 2 }, token(OUT))) === null, "and for any round but the current one");
    q(`UPDATE public.duels SET current_round = 3, phase = 'result' WHERE id = '${roomId}'`);
    check((await call(fns.tvReplayFn, { code, round: 3 }, token(OUT))) === null, "the final round's results (held): no replay");
    // The live topic: a round of a game whose stage sends its live score, never the last.
    const rounds = Number(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`));
    const hovers = JSON.stringify(Array.from({ length: rounds }, (_, i) => ({ type: "hover", seed: i + 1 })));
    q(`UPDATE public.duels SET current_round = 1, phase = 'puzzle', phase_started_at = now(), puzzles_public = '${hovers}'::jsonb WHERE id = '${roomId}'`);
    const lv = (await call(fns.tvViewFn, { code, sound: true }, token(OUT))) as { live?: { topic: string; scoreMax: number } | null };
    check(lv.live?.topic === `room-live-${roomId}:1` && lv.live.scoreMax === 200, `round 1 of an arcade game that sends live scores: the view names the room's live topic (${JSON.stringify(lv.live)})`);
    check(q(`SELECT watcher_user_id FROM public.room_tv_codes WHERE duel_id = '${roomId}'`) === OUT, "the device polling the code is noted as the room's watcher");
    const as = (u: string, topic: string, sql: string) =>
      q(`BEGIN; SELECT set_config('request.jwt.claims', '{"sub":"${u}","role":"authenticated"}', true); SELECT set_config('realtime.topic', '${topic}', true); SET LOCAL ROLE authenticated; ${sql}; ROLLBACK;`);
    const probe = (topic: string) => q(`INSERT INTO realtime.messages (topic, extension, payload, event, private) VALUES ('${topic}', 'broadcast', '{}', 'probe', true)`);
    const canRead = (u: string, topic: string) => {
      try {
        const lines = as(u, topic, `SELECT count(*) FROM realtime.messages WHERE topic = '${topic}'`).split("\n").map((l) => l.trim()).filter(Boolean);
        return lines[lines.length - 1] === "1";
      } catch {
        return false;
      }
    };
    const canSend = (u: string, topic: string) => {
      try {
        as(u, topic, `INSERT INTO realtime.messages (topic, extension, payload, event, private) VALUES ('${topic}', 'broadcast', '{}', 'live', true)`);
        return true;
      } catch {
        return false;
      }
    };
    const live1 = `room-live-${roomId}:1`;
    const watch1 = `room-watch-${roomId}:1`;
    const follow1 = `room-follow-${roomId}:1:1`;
    const liveLast = `room-live-${roomId}:${rounds}`;
    for (const tp of [live1, watch1, follow1, liveLast]) probe(tp);
    check(canRead(OUT, live1), "the room's TV (its watcher, asked just now) reads the live topic");
    check(!canSend(OUT, live1), "but never sends on it");
    check(!canRead(OUT, watch1) && !canRead(OUT, follow1) && !canSend(OUT, follow1), "nor reads a watch or Follow topic");
    check(!canRead(OUT, liveLast), "the final round is dark for the TV too");
    check(!canRead(ELSE, live1), "another device outside the room reads nothing");
    check(canRead(ALI, live1) && canSend(ALI, live1), "the room's players keep their own rule");
    q(`UPDATE public.room_tv_codes SET last_seen_at = now() - interval '11 seconds' WHERE duel_id = '${roomId}'`);
    check(!canRead(OUT, live1), "a TV that stopped asking (over 10 s) reads nothing");
    await call(fns.tvViewFn, { code, sound: true }, token(ELSE));
    check(q(`SELECT watcher_user_id FROM public.room_tv_codes WHERE duel_id = '${roomId}'`) === ELSE && canRead(ELSE, live1) && !canRead(OUT, live1), "the watcher is the device that polls: a new one takes over, the old one is out");
    // The rule itself keeps a rated or tournament room's live scores off the TV (not only the server's view).
    q(`INSERT INTO public.mm_matches (id, format, choice, kind, duel_id) VALUES ('${uid(90)}', 'bo3', 'mixed', 'live', '${roomId}')`);
    check(!canRead(ELSE, live1) && canRead(ALI, live1), "a rated room: the TV is refused the live-score feed by the rule itself (its players keep theirs)");
    q(`DELETE FROM public.mm_matches WHERE id = '${uid(90)}'`);
    q(`SET session_replication_role = replica; INSERT INTO public.tournament_arena_duels (id, event_id, a_user, b_user, duel_id) VALUES ('${uid(91)}', 'arena:test', '${ALI}', '${BO}', '${roomId}')`);
    check(!canRead(ELSE, live1), "a tournament room (an Arena duel): refused too");
    q(`DELETE FROM public.tournament_arena_duels WHERE id = '${uid(91)}'`);
    q(`SET session_replication_role = replica; INSERT INTO public.tournament_matches (id, event_id, stage, round, slot, duel_id) VALUES ('${uid(92)}', 'cup:test', 'swiss', 1, 1, '${roomId}')`);
    check(!canRead(ELSE, live1), "a Category Cup or Championship match: refused too");
    q(`DELETE FROM public.tournament_matches WHERE id = '${uid(92)}'`);
    check(canRead(ELSE, live1), "an ordinary room again: the TV reads it");
    q(`UPDATE public.duels SET current_round = ${rounds} WHERE id = '${roomId}'`);
    const last = (await call(fns.tvViewFn, { code, sound: true }, token(ELSE))) as { live?: unknown };
    check(last.live === null, "the final round: no live topic in the view");
    q(`UPDATE public.duels SET current_round = 1, phase = 'result' WHERE id = '${roomId}'`);
    const res = (await call(fns.tvViewFn, { code, sound: true }, token(ELSE))) as { live?: unknown };
    check(res.live === null, "the round's results: no live topic");
    q(`UPDATE public.duels SET current_round = 3, phase = 'winner_reveal' WHERE id = '${roomId}'`);
  });
  await section("Play again, an old code, a disbanded room", async () => {
    q(`UPDATE public.duels SET status = 'finished' WHERE id = '${roomId}'`);
    await call(duel.rematchFn, { roomId }, token(ALI));
    const again = (await call(fns.tvViewFn, { code }, token(OUT))) as { ok: boolean; status?: string };
    check(again.ok && again.status === "waiting" && phaseOf(h, roomId).startsWith("waiting"), "Play again keeps the code: the TV shows the next lobby");
    q(`UPDATE public.room_tv_codes SET created_at = now() - interval '${Math.round(TV_CODE_TTL_MS / 1000) + 60} seconds' WHERE duel_id = '${roomId}'`);
    const old = (await call(fns.tvViewFn, { code }, token(OUT))) as { ok: boolean; reason?: string };
    check(!old.ok && old.reason === "ended", "an old code closes");
    const fresh = (await call(fns.tvCodeFn, { roomId }, token(BO))) as { code: string } | null;
    check(!!fresh && fresh.code !== code, "asking again makes a new code");
    q(`UPDATE public.duels SET disbanded_at = now(), status = 'finished' WHERE id = '${roomId}'`);
    const gone = (await call(fns.tvViewFn, { code: fresh?.code ?? "" }, token(OUT))) as { ok: boolean; reason?: string };
    check(!gone.ok && gone.reason === "ended", "a disbanded room closes its code");
    check((await call(fns.tvCodeFn, { roomId }, token(BO))) === null, "no code for a disbanded room");
  });
});

/* ------------------------------------------------------------ 3. the screens */
const win = new Window({ url: "https://joulz.uk/tv" });
for (const key of ["window", "document", "navigator", "HTMLElement", "Element", "Node", "Event", "localStorage", "sessionStorage", "location", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "CustomEvent"] as const) {
  const value = (win as unknown as Record<string, unknown>)[key];
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: typeof value === "function" && !["HTMLElement", "Element", "Node", "Event", "MutationObserver", "CustomEvent"].includes(key) ? (value as (...a: unknown[]) => unknown).bind(win) : value });
}
{
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { TvScreen } = await import("../src/components/tv/TvScreen");
  const draw = (o: Partial<DuelRow>) => renderToStaticMarkup(React.createElement(TvScreen, { view: buildTvView(room(o), PLAYERS, RESULTS, 1_030_000), nowMs: 1_030_000 }));
  const lobbyHtml = draw({ status: "waiting", current_round: 0, phase: "starting" });
  check(/data-tv-moment="lobby"/.test(lobbyHtml) && /data-tv-room-code[^>]*>ZK4P</.test(lobbyHtml), "the lobby: the room code to join and the players");
  const live = draw({ current_round: 2, phase: "puzzle" });
  check(/data-tv-moment="round-live"/.test(live) && /data-tv-clock/.test(live) && (live.match(/data-finished/g) ?? []).length === 1, "a round in play: the clock and one finished player");
  const held = draw({ current_round: 3, phase: "result" });
  check(/data-tv-moment="held"/.test(held) && /Scores are in/.test(held) && !/data-tv-round-score/.test(held), "the final round's results: Scores are in, no round scores");
  check(!/>103<|>123</.test(held), "no final-round score anywhere on the TV while held");
  const r2 = draw({ current_round: 2, phase: "result" });
  check(/data-tv-moment="round"/.test(r2) && (r2.match(/data-tv-round-score/g) ?? []).length === 3, "round 2's results: three scores");
  const podium = draw({ current_round: 3, phase: "winner_reveal" });
  check(/data-tv-moment="podium"/.test(podium) && (podium.match(/data-tv-podium=/g) ?? []).length === 3, "the winner reveal: the podium");
  check(/class="game-screen tv-screen"/.test(live), "a game screen: dark in the light theme");
}

/* ------------------------------------------------------------ 5. the look pass (5 Dec 2026) */
{
  const L = await import("../src/lib/tv/tvLayout");
  let worst = Infinity;
  for (const kind of ["lobby", "live", "scores", "standings"] as const)
    for (let n = 1; n <= 16; n++) {
      const b = L.tvBoardLayout(n, kind);
      const w = b.cols * b.colW + (b.cols - 1) * L.TV_COL_GAP;
      if (b.rows * b.cols < n || b.height > L.TV_BOARD_H + 0.5 || w > L.TV_BOARD_W + 0.5) check(false, `${kind}, ${n} players: the board leaves the stage (${w}×${b.height})`);
      worst = Math.min(worst, L.tvNamePx(b));
      // The band keeps at least its narrowest width beside the row's place, status and score.
      if (b.nativeColW < L.TV_BAND_MIN_W + L.TV_ROW_EXTRAS[kind] - 0.5) check(false, `${kind}, ${n} players: the band is squeezed (${b.nativeColW})`);
    }
  check(true, "every board, 1 to 16 players, fits the stage under the header with no scroll, its band never squeezed");
  check(worst >= 28, `band names at ${worst.toFixed(1)} px or more at 1920 × 1080 (16 players included)`);
  check(L.tvBoardLayout(16, "standings").cols === 2 && L.tvBoardLayout(8, "standings").cols === 1, "one tall column up to 8 players, two for 9 to 16");
  check(L.TV_PODIUM_NATIVE_W * L.TV_PODIUM_SCALE <= L.TV_BOARD_W + 0.5 && L.TV_PODIUM_NATIVE_H * L.TV_PODIUM_SCALE <= L.TV_BOARD_H + 0.5, "the podium fits the stage");
  check(L.tvStageScale(1920, 1080) === 1 && Math.abs(L.tvStageScale(1280, 720) - 2 / 3) < 1e-9 && L.tvStageScale(1280, 1024) === 1280 / 1920, "the stage scales whole to the window, the same picture at any size");

  // Every font size on the TV, times the scale it's drawn at, is 28 px or more at 1920 × 1080.
  const css = readFileSync("src/components/tv/tv.css", "utf8");
  const minBoard = Math.min(...(["lobby", "live", "scores", "standings"] as const).flatMap((k) => Array.from({ length: 16 }, (_, i) => L.tvBoardLayout(i + 1, k).scale)));
  const onBoard = [".tv-place", ".tv-score", ".tv-tick", ".jzcard-name", ".jzcard-chip-name"];
  const onPodium = [".tv-podium-total"];
  const entry = /\.tv-entry|\.tv-sheet/;
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1]!.replace(/\/\*[\s\S]*?\*\//g, "").trim();
    const px = /font-size:\s*(\d+(?:\.\d+)?)px/.exec(m[2]!)?.[1];
    if (!px || entry.test(selector)) continue;
    const scale = onBoard.some((c) => selector.includes(c)) ? minBoard : onPodium.some((c) => selector.includes(c)) ? L.TV_PODIUM_SCALE : 1;
    if (Number(px) * scale < 27.9) check(false, `${selector}: ${px} px × ${scale.toFixed(2)} is under 28 px`);
  }
  check(true, `every type size on the stage is 28 px or more at 1920 × 1080 (boards drawn at ${minBoard.toFixed(2)}× or more)`);
  check(!/text-overflow:\s*ellipsis/.test(css), "the TV's styles never cut a name with an ellipsis");
  const outside = css.slice(css.lastIndexOf("}\n\n/* Stage 6") + 1);
  check(/\.jzcard-guest-tag, \.jzcard-mini-title, \.jzcard-mini-sig, \.jzcard-mini \.jzcard-pill, \.jzcard-mini-pins\) \{\s*display: none;/.test(outside) && /font-size: 16px/.test(outside), "the cards' small lines are left to the phones, outside the layer (as card.css is, so the rule wins)");
  check(/\.jz-code\s*\{[^}]*repeat\(6/.test(css) && /zoom: 2;/.test(css), "the code entry: six wells, drawn twice as large on a TV-sized screen");

  // The screens with cards: bands for accounts, colour and initial for the rest, the backdrop, the show kit, no "…".
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { TvScreen } = await import("../src/components/tv/TvScreen");
  const card = { avatarId: "captain-joulz", colour: 7, gem: null, cardArt: "card-art.grid", frame: "frame.gold", nameColour: null, badges: [], title: "rookie" };
  const CARDS = { "2": { card, playerNumber: 52, tier: "volt" } };
  const draw = (o: Partial<DuelRow>, players = PLAYERS) => renderToStaticMarkup(React.createElement(TvScreen, { view: buildTvView(room(o), players, RESULTS, 1_030_000), nowMs: 1_030_000, cards: CARDS }));
  const shots: [string, string][] = [
    ["lobby", draw({ status: "waiting", current_round: 0, phase: "starting" })],
    ["live", draw({ current_round: 2, phase: "puzzle" })],
    ["round", draw({ current_round: 2, phase: "result" })],
    ["standings", draw({ current_round: 2, phase: "standings" })],
    ["held", draw({ current_round: 3, phase: "result" })],
    ["podium", draw({ current_round: 3, phase: "winner_reveal" })],
  ];
  for (const [name, html] of shots) {
    check(!html.includes("…"), `${name}: no "…" anywhere`);
    if (name !== "podium") check((html.match(/data-card-size="band"/g) ?? []).length === 1 && (html.match(/data-card-size="chip"/g) ?? []).length === 2, `${name}: the account drawn as its card band, the two guests on colour and initial`);
  }
  const html = Object.fromEntries(shots);
  check(/data-tv-moment="standings"/.test(html["standings"]!) && (html["standings"]!.match(/data-tv-standing=/g) ?? []).length === 3, "the standings screen: every player's row");
  check(/data-jz="stage-backdrop" data-mode="spotlight"/.test(html["live"]!) && /data-jz="stage-backdrop" data-mode="versus"/.test(html["round"]!) && /data-jz="stage-backdrop" data-mode="versus"/.test(html["standings"]!) && /data-jz="stage-backdrop" data-mode="spotlight"/.test(html["podium"]!), "the stage backdrop: a spotlight in rounds and at the podium, the leaders' colours at the results");
  check((html["podium"]!.match(/data-jz="card-slot"/g) ?? []).length === 3 && /data-jz="gold-rule"/.test(html["podium"]!), "the podium: stage 8's card slots and gold rule");
  check((html["podium"]!.match(/data-blank=""/g) ?? []).length === 3 && !/data-landed/.test(html["podium"]!), "the winner reveal opens on three blank cards; the names land last");
  check(L.TV_PODIUM_LAND_MS[3] < L.TV_PODIUM_LAND_MS[2] && L.TV_PODIUM_LAND_MS[2] < L.TV_PODIUM_LAND_MS[1], "the names land 3rd, 2nd, then 1st");
  const done = draw({ status: "finished", current_round: 3, phase: "result" });
  check((done.match(/data-landed=""/g) ?? []).length === 3 && !/data-blank=""/.test(done), "a finished room's TV shows the podium landed");
  const many = Array.from({ length: 16 }, (_, i) => player(i + 1, i === 7 ? "Bartholomew_Smit" : `P${i + 1}`, 2));
  const big = renderToStaticMarkup(React.createElement(TvScreen, { view: buildTvView(room({ current_round: 2, phase: "standings" }), many, RESULTS, 1_030_000), nowMs: 1_030_000 }));
  check((big.match(/data-tv-standing=/g) ?? []).length === 16 && /data-tv-board="standings"/.test(big) && !big.includes("…"), "16 players: every row on the one board, no \"…\"");
}

/* ------------------------------------------------------------ 6. the TV as the show (5 Dec 2026) */
{
  const S = await import("../src/lib/tv/tvShow");
  const at = (o: Partial<DuelRow>) => buildTvView(room(o), PLAYERS, RESULTS, 1_030_000);
  const moments: [Partial<DuelRow>, string][] = [
    [{ status: "waiting", current_round: 0, phase: "starting" }, "lobby"],
    [{ current_round: 1, phase: "starting" }, "prepare"],
    [{ current_round: 2, phase: "round_title" }, "title"],
    [{ current_round: 2, phase: "intro" }, "intro"],
    [{ current_round: 2, phase: "puzzle" }, "live"],
    [{ current_round: 2, phase: "reveal" }, "reveal"],
    [{ current_round: 2, phase: "result" }, "round"],
    [{ current_round: 2, phase: "standings" }, "standings"],
    [{ current_round: 3, phase: "result" }, "held"],
    [{ current_round: 3, phase: "winner_reveal" }, "winner"],
    [{ status: "finished", current_round: 3, phase: "result" }, "podium"],
  ];
  for (const [o, want] of moments) check(S.tvMomentOf(at(o)) === want, `${o.status ?? "in_progress"} ${o.phase} round ${o.current_round}: the TV shows ${want} (${S.tvMomentOf(at(o))})`);
  check(Object.keys(S.TV_BEDS).length === 12 && S.TV_BEDS.draft === "lobby_loop" && S.TV_BEDS.lobby === "lobby_loop" && S.TV_BEDS.round === "standings_loop" && S.TV_BEDS.podium === "podium_loop" && S.TV_BEDS.live === null, "each moment's bed is the room's own (round music in the live round)");
  const title = at({ current_round: 2, phase: "round_title" });
  check(title.game === null && title.category === "arcade", "the round title: its category as the phones show it, still no game");
  check(at({ current_round: 1, phase: "starting" }).category === null, "Prepare to Duel names no round's category");
  const st = at({ current_round: 2, phase: "standings" });
  check(st.previousStandings.length === 3 && st.previousStandings.map((s) => s.total).join() === "121,101,91", `the standings carry the table after the round before, for the count-up and slide (${JSON.stringify(st.previousStandings)})`);
  check(at({ current_round: 1, phase: "standings" }).previousStandings.length === 0, "after round 1 there is no table before");
  check(at({ current_round: 3, phase: "result" }).previousStandings.every((s) => s.total < 300) && at({ current_round: 3, phase: "result" }).ending === null, "while the final round is held: no table through it, no ending");
  const end = at({ current_round: 3, phase: "winner_reveal" }).ending;
  check(!!end && end.sharedFirst === false && typeof end.photoFinish === "boolean", "from the winner reveal: how it ended, for the closing line");
  check(at({ status: "waiting", current_round: 0, phase: "starting" }).picks === "Mixed", "the picks line for Prepare to Duel");

  // Attached: a recent poll with the sound on.
  const iso = (ms: number) => new Date(ms).toISOString();
  check(S.tvSounding({ last_seen_at: iso(100_000), sound_on: true }, 105_000) && !S.tvSounding({ last_seen_at: iso(100_000), sound_on: false }, 101_000) && !S.tvSounding({ last_seen_at: iso(100_000), sound_on: true }, 100_000 + S.TV_ATTACHED_MS + 1) && !S.tvSounding(null, 0), "attached only with the sound on and a poll within 10 s");
  check(S.tvSeenDue({ last_seen_at: null, sound_on: false }, false, 0) && S.tvSeenDue({ last_seen_at: iso(0), sound_on: false }, true, 1) && !S.tvSeenDue({ last_seen_at: iso(0), sound_on: true }, true, 4_999) && S.tvSeenDue({ last_seen_at: iso(0), sound_on: true }, true, 5_000), "a poll is noted on the first, a sound change, or every 5 s");
  const room_ = ["prepareToDuel", "music_prepare", "room.prepare", "room.round.3", "room.finalRound", "crowd.murmur", "crowd.swell", "shared.tier.lightning", "shared.roundResults", "shared.celebrate.victory", "winner_drumroll", "winner_crash", "podium_fanfare", "round_won", "player_joined"];
  const game = ["rally.hit", "correct", "wrong", "lock", "tick", "warning_tick", "arc_combo", "pz_place", "shared.reject", "shared.ui.tap"];
  const { SOUND_MANIFEST } = await import("../src/lib/fx/manifest");
  const channel = (id: string) => (SOUND_MANIFEST as Record<string, { channel?: string }>)[id]?.channel;
  for (const id of room_) if (!S.isRoomLevelSound(id, channel(id))) check(false, `${id} should play from the TV`);
  for (const id of game) if (S.isRoomLevelSound(id, channel(id))) check(false, `${id} is the player's own game sound`);
  check(S.isRoomLevelSound("voice.newLeader", "voice") && S.isRoomLevelSound("music_word_1", "music"), "every voice line and every music track is the room's");
  check(true, "the room's sounds go to the TV; a game's own sounds stay on the phone");
  const { TV_SOUND_CUES } = await import("../src/components/tv/useTvSound");
  const missing = TV_SOUND_CUES.filter((c) => !/[<–N]/.test(c) && !(c in (SOUND_MANIFEST as object)));
  check(missing.length === 0, `every cue the TV plays is in the sound manifest (${missing.join(", ") || "all"})`);

  // The phone's gate: the heartbeat's flag, read by the sound module before every room sound.
  const sound = readFileSync("src/lib/sound.ts", "utf8");
  check(/export function playSound[\s\S]{0,300}if \(tvTakes\(cue\)\) return 0;/.test(sound), "playSound (and so every voice line and cue) checks the gate first");
  check(/export function startMusic[\s\S]{0,200}if \(roomSoundsOnTv\(\)\) return;/.test(sound) && /function startRoundTrack[\s\S]{0,160}if \(roomSoundsOnTv\(\)\) return;/.test(sound), "no bed or round music on a phone while the TV plays them");
  check(/export function ensureLoop[\s\S]{0,120}tvTakes\(id\)/.test(sound) && /onRoomSoundsOnTv\(\(on\) => \{[\s\S]{0,200}stopMusic\(\);[\s\S]{0,80}haltRoundMusic/.test(sound), "the crowd's loops too, and what was playing stops when the TV takes over");
  const api = readFileSync("src/lib/duel/api.ts", "utf8");
  const useDuel = readFileSync("src/lib/duel/useDuel.ts", "utf8");
  check(/setRoomSoundsOnTv\(reply\?\.tv === true\)/.test(api) && /useEffect\(\(\) => \(\) => setRoomSoundsOnTv\(false\), \[\]\)/.test(useDuel), "the heartbeat sets the gate; leaving the room clears it");
  const { roomSoundsOnTv, setRoomSoundsOnTv } = await import("../src/lib/tv/tvSoundGate");
  setRoomSoundsOnTv(true);
  const was = roomSoundsOnTv();
  setRoomSoundsOnTv(false);
  check(was && !roomSoundsOnTv(), "the gate's switch");

  // The screens: every moment drawn, the hand-over, nothing under 28 px, no game named before its intro.
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { TvScreen } = await import("../src/components/tv/TvScreen");
  const draw = (o: Partial<DuelRow>, extra: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(TvScreen, { view: at(o), nowMs: 1_030_000, ...extra }));
  const titleHtml = draw({ current_round: 2, phase: "round_title" });
  check(/data-tv-moment="title"/.test(titleHtml) && />ROUND 2</.test(titleHtml) && />ARCADE</.test(titleHtml) && !/Hover/.test(titleHtml), "the round title: ROUND 2 and its category, the game not named");
  check(/FINAL ROUND/.test(draw({ current_round: 3, phase: "round_title" })), "the final round's title");
  const introHtml = draw({ current_round: 2, phase: "intro" });
  check(/data-tv-moment="intro"/.test(introHtml) && /class="tv-intro-goal"/.test(introHtml) && (introHtml.match(/<li>/g) ?? []).length >= 1 && /data-tv-clock="intro"/.test(introHtml), "the intro: its goal, how to play, the still's frame and the time to the start");
  const prepareHtml = draw({ current_round: 1, phase: "starting" });
  check(/data-tv-full="prepare" data-seats="3"/.test(prepareHtml) && /data-show="lineup"/.test(prepareHtml) && /data-tv-moment="prepare"/.test(prepareHtml), "Prepare to Duel: stage 8's lineup over the whole screen");
  const revealHtml = draw({ current_round: 2, phase: "reveal" });
  // Changed with Joe's approval, 6 Dec 2026 (stage 12's rule, no "Game over" style headline: the TV's reveal says "At the buzzer").
  check(/data-tv-reveal=""/.test(revealHtml) && /At the buzzer/.test(revealHtml) && !/data-tv-round-score/.test(revealHtml), "time's up: who finished, no scores yet");
  const roundHtml = draw({ current_round: 2, phase: "result" });
  check((roundHtml.match(/--rail-share:/g) ?? []).length === 3, "the round's scores on their 0–200 rails");
  const stHtml = draw({ current_round: 2, phase: "standings" });
  // Sam (slot 3) takes round 2 with 200 and climbs from 3rd to 1st.
  const climb = [...RESULTS.filter((r) => !((r as { player_slot: number; round_number: number }).player_slot === 3 && (r as { round_number: number }).round_number === 2)), result(3, 2, 200)];
  const climbHtml = renderToStaticMarkup(React.createElement(TvScreen, { view: buildTvView(room({ current_round: 2, phase: "standings" }), PLAYERS, climb, 1_030_000), nowMs: 1_030_000 }));
  const samRow = /<li[^>]*data-tv-standing="3"[^>]*>/.exec(climbHtml)?.[0] ?? "";
  check((stHtml.match(/--dx:/g) ?? []).length === 3 && /data-moved="up"/.test(samRow) && /--dy:120px/.test(samRow) && /data-moved="down"/.test(climbHtml), `the standings: every row slides from its place after the round before (Sam up two rows: ${samRow.slice(0, 160)})`);
  check(/data-tv-sound="off"/.test(draw({ current_round: 2, phase: "puzzle" }, { onSoundOn: () => {} })) && !/data-tv-sound/.test(draw({ current_round: 2, phase: "puzzle" }, { onSoundOn: () => {}, soundOn: true })), "Sound on until it's tapped, then gone");
  check(/data-tv-sound="off"/.test(draw({ current_round: 1, phase: "starting" }, { onSoundOn: () => {} })), "Sound on over Prepare to Duel too");
  for (const [o] of moments) if (draw(o).includes("…")) check(false, `${o.phase}: a "…"`);
  check(true, "no \"…\" in any moment");
  const screen = readFileSync("src/components/tv/TvScreen.tsx", "utf8");
  check(S.TV_MOMENT_FADE_MS >= 400 && /el\.animate\(frames, \{ duration: TV_MOMENT_FADE_MS/.test(screen) && /const motion = reduced \? ""/.test(screen), "every hand-over a cross-fade through the Web Animations API (reduced motion: the fade alone, never a cut)");
  const L = await import("../src/lib/tv/tvLayout");
  const { scenePlan } = await import("../src/lib/fx/showTimings");
  for (const n of [2, 3, 6, 16]) {
    const land = L.tvPodiumLandMs(n, false);
    const plan = scenePlan(n, false);
    if (!(land[3] <= land[2] && land[2] < land[1] && land[1] === plan.winnerName && land[1] < plan.end)) check(false, `${n} players: the podium's names land off the scene's beats`);
  }
  check(true, "the podium's names land on stage 8's scene for the room's size, the winner after the held silence and before the reveal ends");
}

/* ------------------------------------------------------------ 7. Joe's notes on the show (5 Dec 2026) */
{
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { TvScreen } = await import("../src/components/tv/TvScreen");
  const L = await import("../src/lib/tv/tvLayout");
  const P = await import("../src/components/moments/show/ShowPrepare");
  const Q = await import("./qr-decode-lib");
  const { tvJoinLink } = await import("../src/components/tv/TvJoinQr");
  const { roomInvite } = await import("../src/lib/duel/roomLink");
  const { APP_URL } = await import("../src/config/appUrl");
  const card = { avatarId: "captain-joulz", colour: 7, gem: null, cardArt: "card-art.grid", frame: "frame.gold", nameColour: null, badges: [], title: "rookie" };
  const CARDS = { "1": { card, playerNumber: 51, tier: "volt" }, "2": { card, playerNumber: 52, tier: "volt" }, "3": { card, playerNumber: 53, tier: "volt" } };
  const draw = (o: Partial<DuelRow>, players = PLAYERS) => renderToStaticMarkup(React.createElement(TvScreen, { view: buildTvView(room(o), players, RESULTS, 1_030_000), nowMs: 1_030_000, cards: CARDS }));

  // 1. The big moments fill the TV.
  const { miniWidthFor } = await import("../src/design/identity/card/rules");
  for (const [w, h] of [[1920, 1080], [1280, 720], [3840, 2160]] as const) {
    const cardH = P.tvVersusCardH(w, h);
    const cardW = (cardH / 150) * miniWidthFor(150);
    // The cards are as large as the screen allows: as wide as the row beside the VS (they are wide cards), or 42 % of its height.
    const fillsWidth = 2 * cardW + 260 >= w * 0.9 * 0.97;
    if (!(fillsWidth || cardH >= Math.round(h * 0.42)) || 2 * cardW + 260 > w * 0.9 + 2) check(false, `${w}×${h}: the versus cards (${cardH} px tall, ${Math.round(cardW)} wide) don't fill the screen or leave it`);
    for (let n = 3; n <= 16; n++) {
      const l = P.tvLineupLayout(n, w, h);
      const rows = Math.ceil(n / l.cols);
      const lw = l.cols * (l.cardH / 150) * miniWidthFor(150) + (l.cols - 1) * 16;
      if (rows * l.cardH + (rows - 1) * 16 > h * 0.6 + 1 || lw > w * 0.88 + 1) check(false, `${w}×${h}, ${n} players: the lineup leaves the screen`);
      if (n <= 6 && l.cardH < h * 0.17) check(false, `${w}×${h}, ${n} players: the lineup's cards are small (${l.cardH} px)`);
    }
  }
  check(true, "Prepare to Duel on a TV: the 1v1 cards filling the screen's width beside the VS and the lineup laid out for the screen (3 to 16 players), never leaving it, at 720p, 1080p and 4K");
  const twoSeats = [player(1, "Me", 1), player(2, "Ali", 1)];
  const prep2 = renderToStaticMarkup(React.createElement(TvScreen, { view: buildTvView(room({ current_round: 1, phase: "starting" }), twoSeats, [], 1_030_000), nowMs: 1_030_000, cards: CARDS }));
  check(/data-show="versus"[^>]*data-tv=""|data-tv=""[^>]*data-show="versus"/.test(prep2) || (/data-show="versus"/.test(prep2) && /data-tv=""/.test(prep2)), "the 1v1 versus is laid out for the TV (its own sizes, never a zoom)");
  const css = readFileSync("src/components/tv/tv.css", "utf8");
  check(!/\.jz-show-screen[^{]*\{[^}]*zoom:/.test(css), "no zoom on the show's screens");
  const winner = draw({ current_round: 3, phase: "winner_reveal" });
  check((winner.match(/data-card-size="full"/g) ?? []).length === 1 && /data-card-blank=""/.test(winner) && (winner.match(/data-jz="card-slot"/g) ?? []).length === 3, "the winner reveal: the winner's place a full card (blank until it lands), the other two beside it");
  const podium = draw({ status: "finished", current_round: 3, phase: "result" });
  const winnerAt = podium.indexOf('data-winner=""');
  const winnerLi = podium.slice(winnerAt, podium.indexOf("data-tv-podium=", winnerAt) > 0 ? podium.indexOf("data-tv-podium=", winnerAt) : undefined);
  check((podium.match(/data-card-size="full"/g) ?? []).length === 1 && /data-card-size="full"/.test(winnerLi) && /Ali/.test(winnerLi) && (podium.match(/data-card-size="mini"/g) ?? []).length === 2, "the podium: the winner (Ali) on the full player card, the others' cards beside it");
  check(/data-tv-winner-name="">Ali</.test(podium) && !/data-tv-winner-name/.test(winner), "the winner's name in the room's size on the plinth, only once it has landed");
  check(L.TV_WINNER_CARD_H * L.TV_PODIUM_SCALE >= 500 && L.TV_PODIUM_SIDE_H * L.TV_PODIUM_SCALE >= 150, `the winner's card ${Math.round(L.TV_WINNER_CARD_H * L.TV_PODIUM_SCALE)} px tall, the others ${Math.round(L.TV_PODIUM_SIDE_H * L.TV_PODIUM_SCALE)} px, at 1920 × 1080`);

  check(L.TV_PODIUM_SCALE === 1 && L.TV_WINNER_CARD_W >= 440 && L.TV_PODIUM_NATIVE_H <= L.TV_BOARD_H, `the winner's whole card drawn at the TV's scale, ${L.TV_WINNER_CARD_W} × ${L.TV_WINNER_CARD_H} px (its name line ${Math.round((25 * L.TV_WINNER_CARD_W) / 320)} px), the podium unscaled on the stage`);
  check(/\.tv-podium \.jzcard-full :is\(\.jzcard-full-title, \.jzcard-full-sig, \.jzcard-full-plate \.jzcard-pill, \.jzcard-full-con\) \{\s*font-size: max\(28px,/.test(css) && /\.tv-podium \.jzcard-full \.jzcard-number \{\s*font-size: max\(28px,/.test(css), "inside it, the title, mastery line, tier pill, contents and player number at 28 px or more");
  const cardCss = readFileSync("src/design/identity/card/PlayerCards.tsx", "utf8");
  check(/<span className="jzcard-line jzcard-full-name" data-fit-room="">/.test(cardCss) && /roomOf="marked" \/>\}/.test(cardCss), "the full card's name fits its own line (#625's change), so it draws at the card's size, not 12 px");
  const replayRules: [string, RegExp][] = [
    ["the heading", /\.tv-replay-panel \[data-replay-panel\] > header > span,\s*\.tv-replay-panel :is\(\[data-replay-skip\], \[data-replay-watch\]\) \{\s*font-size: (\d+)px/],
    ["the caption", /\.tv-replay-panel \[data-replay-caption\] \{\s*font-size: (\d+)px/],
    ["the REPLAY strip", /\.tv-replay-panel \.replay-broadcast-row \{[^}]*font-size: (\d+)px/],
    ["the REPLAY tag", /\.tv-replay-panel \.replay-broadcast-row \.jz-live \{[^}]*font-size: (\d+)px/],
    ["the final card", /\.tv-replay-panel \.replay-final \{\s*font-size: (\d+)px/],
  ];
  for (const [what, re] of replayRules) if (!(Number(re.exec(css)?.[1] ?? 0) >= 28)) check(false, `the replay panel: ${what} under 28 px`);
  check(true, "the replay panel's heading, Skip, caption, REPLAY strip and tag and final card at 28 px or more");

  // 2. The QR code: read back from what's drawn.
  const lobbyHtml = draw({ status: "waiting", current_round: 0, phase: "starting" });
  const link = /data-tv-qr="([^"]+)"/.exec(lobbyHtml)?.[1] ?? "";
  const d = /class="tv-qr-dark" d="([^"]+)"|d="([^"]+)" class="tv-qr-dark"/.exec(lobbyHtml);
  const box = Number(/class="tv-qr-code"[^>]*viewBox="0 0 (\d+)/.exec(lobbyHtml)?.[1] ?? /viewBox="0 0 (\d+) \d+"[^>]*class="tv-qr-code"/.exec(lobbyHtml)?.[1] ?? 0);
  const matrix = Q.qrMatrixFromPath(d?.[1] ?? d?.[2] ?? "", box);
  check(link === roomInvite("ZK4P", APP_URL.replace(/\/$/, "")).link && link === tvJoinLink("ZK4P") && link.startsWith(APP_URL.replace(/\/$/, "")), `the lobby's QR carries the room's join link on the app's address (${link})`);
  check(Q.qrFindersOk(matrix) && Q.qrReadings(matrix).join("|") === link, `the drawn code reads back as that link, under exactly one mask (${Q.qrReadings(matrix).join("|")})`);
  for (const code of ["ABCD", "JULZ", "Z9Q2", "XY7K"]) {
    const html = draw({ status: "waiting", current_round: 0, phase: "starting", room_code: code });
    const dd = /class="tv-qr-dark" d="([^"]+)"|d="([^"]+)" class="tv-qr-dark"/.exec(html);
    const bb = Number(/viewBox="0 0 (\d+)/.exec(html.slice(html.indexOf("tv-qr-code") - 200))?.[1] ?? 0);
    if (Q.qrReadings(Q.qrMatrixFromPath(dd?.[1] ?? dd?.[2] ?? "", bb)).join("|") !== tvJoinLink(code)) check(false, `${code}: the drawn QR doesn't read as its link`);
  }
  check(true, "four more room codes' QR codes read back as their links");
  check(new RegExp(`class="tv-qr-code" width="${L.TV_QR_PX}"`).test(lobbyHtml) && L.TV_QR_PX >= 360 && />Scan to join</.test(lobbyHtml) && />ZK4P</.test(lobbyHtml), `big beside the room code: ${L.TV_QR_PX} px at 1920 × 1080, "Scan to join", the code below`);
  check(Number(/\.tv-qr-label\s*\{[^}]*font-size:\s*(\d+)px/.exec(css)?.[1] ?? 0) >= 48, "\"Scan to join\" at 48 px or more");
  check(/\.tv-qr-light\s*\{[^}]*fill:/.test(css) && /\.tv-qr-dark\s*\{[^}]*fill:/.test(css), "dark modules on a light tile with the quiet zone");
  let worstLobby = Infinity;
  for (let n = 1; n <= 16; n++) {
    const b = L.tvBoardLayout(n, "lobby", L.TV_LOBBY_BOARD_W);
    const w = b.cols * b.colW + (b.cols - 1) * L.TV_COL_GAP;
    if (b.rows * b.cols < n || b.height > L.TV_BOARD_H + 0.5 || w > L.TV_LOBBY_BOARD_W + 0.5) check(false, `the lobby beside the QR, ${n} players: the board leaves its space`);
    worstLobby = Math.min(worstLobby, L.tvNamePx(b));
  }
  check(L.TV_LOBBY_BOARD_W + L.TV_QR_PANEL_W <= L.TV_BOARD_W && worstLobby >= 28, `the lobby's board beside the QR fits 16 players, names at ${worstLobby.toFixed(1)} px or more`);
  const pkg = JSON.parse(readFileSync("package.json", "utf8")) as { dependencies: Record<string, string> };
  const lock = readFileSync("bun.lock", "utf8");
  check(pkg.dependencies["qrcode-generator"] === "2.0.4" && lock.includes(`"qrcode-generator": ["qrcode-generator@2.0.4", "", {}, "sha512-mZSiP6RnbHl4xL2Ap5HfkjLnmxfKcPWpWe/c+5XxCuetEenqmNFf1FH/ftXPCtFG5/TDobjsjz6sSNL0Sr8Z9g=="]`), "qrcode-generator 2.0.4, pinned, its integrity in bun.lock");
  const { execSync } = await import("node:child_process");
  const importers = execSync(`grep -rln "qrcode-generator" src || true`, { encoding: "utf8" }).trim().split("\n").filter(Boolean);
  check(importers.join() === "src/components/tv/TvJoinQr.tsx", `the TV page alone imports it (${importers.join()})`);
  const tvRoute = readFileSync("src/routes/tv.tsx", "utf8");
  check(!/TvJoinQr|qrcode/.test(readFileSync("src/routes/duel.$code.tsx", "utf8")) && /TvScreen/.test(tvRoute), "never on the phone's room screens");

  // 3. Replays only at the round's results; live scores only where the room shows them.
  const screen = readFileSync("src/components/tv/TvScreen.tsx", "utf8");
  check(/const want = !!loadReplay && !!view\.roundScores && view\.players\.length <= TV_REPLAY_UPTO \? view\.round : 0;/.test(screen) && /if \(moment === "round"\) return <RoundScores/.test(screen), "the TV asks for the round winner's replay only on the round's results, once its scores are open");
  const server = readFileSync("src/lib/tv/tv.server.ts", "utf8");
  check(/if \(!room \|\| room\.current_round !== round\) return null;/.test(server) && /loadRoundReplayForTv/.test(server), "the server answers only the current round's");
  const replaySrc = readFileSync("src/lib/replay/replay.server.ts", "utf8");
  check(/export async function loadRoundReplayForTv[\s\S]{0,600}replayRoundClosed\(room, roundNumber\)/.test(replaySrc), "and only once the round has closed for everyone (the results screen's own rule)");
  const T = await import("../src/lib/tv/tv.server");
  const at = (o: Partial<DuelRow>, match = false) => buildTvView(room(o), PLAYERS, RESULTS, 1_030_000, match);
  check(at({ current_round: 2, phase: "puzzle" }).live?.topic === `room-live-${ROOM}:2`, "a round of an arcade game whose stage sends its live score: the live topic");
  for (const [o, why] of [
    [{ current_round: 3, phase: "puzzle" }, "the final round"],
    [{ current_round: 2, phase: "intro" }, "the intro"],
    [{ current_round: 2, phase: "reveal" }, "time's up"],
    [{ current_round: 2, phase: "result" }, "the results"],
    [{ status: "finished", current_round: 2, phase: "puzzle" }, "a finished room"],
    [{ current_round: 2, phase: "puzzle", puzzles_public: [{ type: "breaker", seed: 1 }, { type: "gridlock", seed: 2 }, { type: "rally", seed: 3 }] as never }, "a puzzle (puzzles never send a score)"],
  ] as [Partial<DuelRow>, string][])
    if (at(o).live !== null) check(false, `${why}: a live topic`);
  check(at({ current_round: 2, phase: "puzzle" }, true).live === null, "a rated or tournament room: no live scores on the TV (its hidden finish)");
  check(true, "no live topic in the final round, outside the puzzle phase, in a finished room or for a puzzle");
  check(T.tvLiveRound(room({ current_round: 2, phase: "puzzle" }))?.endMs === 1_000_000 + (await import("../src/lib/duel/catalogue")).puzzleTimeLimitMs({ type: "hover", seed: 2 } as never), "the round's own clock bounds the packets the TV keeps");

  const V = await import("../src/lib/tv/tvLive");
  const { STALE_MS } = await import("../src/lib/live/budget");
  const heard = new Map([
    ["1", { packet: { k: "1", t: 1, sc: 40 }, at: 1000 }],
    ["2", { packet: { k: "2", t: 1, sc: 90 }, at: 1000 }],
    ["3", { packet: { k: "3", t: 1, sc: 70 }, at: 1000 - STALE_MS }],
  ]);
  check(JSON.stringify(V.tvLiveScores(heard, new Set([1, 3]), 1000)) === '{"1":40}', "a finished player's live score is never shown (their stored score opens at the results); a silent one drops off");
  let opened: { topic: string; options: unknown } | null = null;
  let sent = 0;
  let deliver: ((m: { payload?: unknown }) => void) | null = null;
  let closed = false;
  const opener = {
    open(topic: string, options: unknown) {
      opened = { topic, options };
      const ch = {
        on: (_t: string, _f: unknown, cb: (m: { payload?: unknown }) => void) => ((deliver = cb), ch),
        subscribe: (cb?: (s: string) => void) => cb?.("SUBSCRIBED"),
        send: async () => ((sent += 1), "ok"),
      };
      return ch;
    },
    close: () => {
      closed = true;
    },
  };
  let nowMs = 0;
  const timers: { at: number; fn: () => void }[] = [];
  const clock = { now: () => nowMs, setTimeout: (fn: () => void, ms: number) => (timers.push({ at: nowMs + ms, fn }), timers.length), clearTimeout: () => undefined };
  const shown: Record<number, number>[] = [];
  const liveInfo = { topic: `room-live-${ROOM}:2`, scoreMax: 200, startMs: 0, endMs: 90_000 };
  const stop = V.startTvLive(liveInfo, [1, 2, 3], () => new Set([1, 2]), { opener: opener as never, clock, publish: (s) => shown.push(s) });
  deliver!({ payload: { k: "1", t: 5_000, sc: 55 } });
  deliver!({ payload: { k: "2", t: 5_000, sc: 999 } });
  deliver!({ payload: { k: "9", t: 5_000, sc: 10 } });
  deliver!({ payload: { k: "3", t: 5_000, sc: 80 } });
  nowMs = 250;
  timers.find((x) => x.at <= nowMs)?.fn();
  stop();
  const o = opened as { topic: string; options: { private?: boolean } } | null;
  check(o?.topic === liveInfo.topic && o.options.private === true, "the TV joins the room's private live topic");
  check(JSON.stringify(shown[shown.length - 2]) === '{"1":55}', `only genuine packets from players still playing (a score past the maximum, a stranger's seat and a finished player's left out): ${JSON.stringify(shown)}`);
  check(sent === 0 && closed && JSON.stringify(shown[shown.length - 1]) === "{}", "it never sends, and leaving the round closes the channel and clears the scores");
  check(/moment === "live" && !p\.finished && liveScores\[p\.slot\] !== undefined/.test(screen) && /data-tv-live=\{p\.slot\}/.test(screen), "LIVE n on a still-playing player's row in the live round only");
  const fnsSrc = readFileSync("src/lib/tv/tv.functions.ts", "utf8");
  check(/tvViewFor\(client, code, Date\.now\(\), data\.sound, context\.userId\)/.test(fnsSrc), "the polling device is the watcher (its own signed-in id, never one it names)");
  const mig = readFileSync("supabase/migrations/20261205110000_room_tv_live.sql", "utf8");
  const before = readFileSync("supabase/migrations/20261130120000_live_channels.sql", "utf8");
  const body = (sql: string) => sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION"));
  const added = body(mig).split("\n").filter((l) => !body(before).split("\n").includes(l));
  check(added.every((l) => /TV|watcher|room_tv_codes|last_seen_at|created_at|disbanded_at|NOT EXISTS \(SELECT 1 FROM public\.(mm_matches|tournament_arena_duels|tournament_matches) |tournament room|RETURN m\[1\] = 'live'|IF my_slot IS NULL THEN|IF r < 1 OR r > last_round THEN|^\s*\);$|^\s*END IF;$|asked within|Never a write/.test(l)), `the topic rule is the 30 Nov 2026 function plus the TV's branch alone (${added.length} lines added)`);
  check(/NOT EXISTS \(SELECT 1 FROM public\.mm_matches mm WHERE mm\.duel_id = d\.id\)/.test(mig) && /public\.tournament_arena_duels/.test(mig) && /public\.tournament_matches/.test(mig), "the TV's branch refuses rated and tournament rooms in the rule itself");
}

/* ------------------------------------------------------------ 4. the wiring */
{
  const route = readFileSync("src/routes/duel.$code.tsx", "utf8");
  check(/\{ label: "Show on a TV", onSelect: \(\) => setTvOpen\(true\) \}/.test(route) && /<TvSheet roomId=\{duel\.id\}/.test(route), "the lobby menu's Show on a TV opens the sheet, for every player");
  check(/lazy\(\(\) => import\("@\/components\/tv\/TvSheet"\)/.test(route), "the sheet loads lazily");
  const tvRoute = readFileSync("src/routes/tv.tsx", "utf8");
  check(/createFileRoute\("\/tv"\)/.test(tvRoute) && /TV_POLL_MS/.test(tvRoute) && /createTvSession\(\)/.test(tvRoute), "the /tv route polls the view");
  // 8 Dec 2026: the route no longer waits for the guest sign-in (tvSession.ts runs ensureSession, best effort).
  check(/ensureSession/.test(readFileSync("src/lib/tv/tvSession.ts", "utf8")) && !/await ensureSession\(\)/.test(tvRoute), "the TV's guest sign-in is best effort: the route never awaits ensureSession");
  const limits = readFileSync("src/lib/duel/rateLimit.server.ts", "utf8");
  check(/TV_VIEW_LIMIT[^\n]*failClosed: true/.test(limits) && /IP_TV_VIEW_LIMIT[^\n]*failClosed: true/.test(limits) && /TV_CODE_LIMIT[^\n]*failClosed: true/.test(limits), "views and codes are rate limited, closed on failure");
  const fns = readFileSync("src/lib/tv/tv.functions.ts", "utf8");
  check(/withinRateLimit\(client, context\.userId, TV_VIEW_LIMIT\)/.test(fns) && /withinIpRateLimit\(IP_TV_VIEW_LIMIT, client\)/.test(fns), "each view is counted per device and per network");
}

/* ------------------------------------------------------------ 8. no silent hang (8 Dec 2026) */
{
  const { createTvSession } = await import("../src/lib/tv/tvSession");
  const { TV_CONNECT_LINE, TV_FAILS_BEFORE_LINE, TV_SIGN_IN_RETRY_MS, TV_SIGN_IN_WAIT_MS } = await import("../src/lib/tv/tv");
  const never = () => new Promise<never>(() => undefined);
  const instant = () => Promise.resolve();
  // A sign-in that never answers (Turnstile's script stuck on an old TV): the first poll waits its limit, then goes on.
  const waits: number[] = [];
  const stuck = createTvSession({ signIn: never, sleep: (ms) => (waits.push(ms), instant()) });
  check((await stuck.settle(TV_SIGN_IN_WAIT_MS)) === false && waits[0] === TV_SIGN_IN_WAIT_MS, "a sign-in that never answers lets the first poll go ahead after TV_SIGN_IN_WAIT_MS, unsigned");
  // A sign-in the server refuses: false at once, never thrown.
  const refused = createTvSession({ signIn: () => Promise.reject(new Error("Couldn’t get started on this device. Try again.")), sleep: never });
  check((await refused.settle(TV_SIGN_IN_WAIT_MS)) === false, "a refused sign-in answers false and never throws");
  const ok = createTvSession({ signIn: () => Promise.resolve("user-id"), sleep: never });
  check((await ok.settle(TV_SIGN_IN_WAIT_MS)) === true, "a sign-in that works answers true");
  // One attempt at a time, tried again only after TV_SIGN_IN_RETRY_MS, and never again while one is still under way.
  let calls = 0;
  let clock = 1_000;
  const flaky = createTvSession({ signIn: () => (calls++, Promise.reject(new Error("no"))), now: () => clock, sleep: never });
  await flaky.settle(TV_SIGN_IN_WAIT_MS);
  await flaky.settle(TV_SIGN_IN_WAIT_MS);
  check(calls === 1, "polls share one sign-in attempt");
  clock += TV_SIGN_IN_RETRY_MS - 1;
  flaky.retryIfDue();
  check(calls === 1, "no new attempt before TV_SIGN_IN_RETRY_MS");
  clock += 1;
  flaky.retryIfDue();
  await new Promise<void>((r) => setTimeout(r, 0)); // the attempt starts a microtask later
  check(calls === 2, "a failed sign-in is tried again after TV_SIGN_IN_RETRY_MS");
  let stuckCalls = 0;
  clock = 5_000;
  const underway = createTvSession({ signIn: () => (stuckCalls++, never()), now: () => clock, sleep: instant });
  await underway.settle(1);
  clock += 10 * TV_SIGN_IN_RETRY_MS;
  underway.retryIfDue();
  check(stuckCalls === 1, "a sign-in still under way is never started again");
  // The line: plain words, what to do, and when it shows.
  check(TV_FAILS_BEFORE_LINE >= 2 && TV_FAILS_BEFORE_LINE <= 5, `the line waits for a few failed polls (${TV_FAILS_BEFORE_LINE}), not the first`);
  check(/couldn’t connect/.test(TV_CONNECT_LINE) && /another browser/.test(TV_CONNECT_LINE) && !/…|\.\.\./.test(TV_CONNECT_LINE) && TV_CONNECT_LINE.length <= 80, `the line says it plainly: ${TV_CONNECT_LINE}`);
  const route = readFileSync("src/routes/tv.tsx", "utf8");
  check(/data-tv-connect/.test(route) && /fails >= TV_FAILS_BEFORE_LINE/.test(route) && /setFails\(0\)/.test(route), "the entry shows the line after TV_FAILS_BEFORE_LINE failed polls and clears it on an answer (tv-connect-check draws it)");
}

t.finish();
