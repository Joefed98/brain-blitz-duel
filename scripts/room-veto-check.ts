/**
 * room-veto-check (stage 9 PR 2; docs/stage9-rooms-tournaments/README.md): the veto flow through the real server
 * functions (startRoomFn, castVetoFn, advancePhaseFn, setRoomSettingsFn) against a local PostgreSQL 16 with every
 * migration applied (scripts/server-fn-harness.ts, as server-functions-check).
 *
 * Room formats are switched off for real players (ROOM_FORMATS_ON); this check turns them on with the check-only
 * stand-in, and proves:
 * - while off, the server refuses a format;
 * - a veto room starts on its veto: the 8 shown games built and held, no round released, the format's seed kept
 *   server-side, phones reading format_state and never room_choices;
 * - casts: changeable until locked, never after, only a shown game, only inside the window; the locked count;
 * - the close: when everyone still in has locked in, or once the window has passed; the most-vetoed drop out, a tie
 *   at the cut goes to the wheel (the stored tie), the kept games stay in their dealt order with their held halves,
 *   the choices are deleted (who vetoed what is never kept), and nothing is released until round 1's intro;
 * - the reveal runs its fixed length, then Prepare to Duel, the round title and round 1's intro release the kept
 *   game's puzzle;
 * - Play again's return to waiting clears the format state.
 *
 * Needs the PostgreSQL 16 binaries (fails on CI without them, a NOTE locally). No browser.
 */

import { setCheckOverride } from "../src/lib/checkOverride";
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

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
}

const quietLog = console.log;
console.log = (...args: unknown[]) => {
  const line = args.map(String).join(" ");
  if (/^\s*(FAIL|NOTE)|^room-veto-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};
console.error = () => {};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ALI = uid(1);
const BO = uid(2);
const CY = uid(3);

if (!postgresBin()) {
  console.log = quietLog;
  if (process.env["CI"]) {
    console.log("room-veto-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL");
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the veto flow not run (CI runs it)");
  console.log("room-veto-check: skipped locally");
  process.exit(0);
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("room-veto-check-");
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  db.psql(`INSERT INTO auth.users (id) VALUES ('${ALI}'), ('${BO}'), ('${CY}')`);
  await installServerFnPlugin();
  await run(db, rest);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 3).join(" | ") : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}

async function run(db: LocalDb, rest: RestServer): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const veto = await import("../src/lib/duel/roomFormats/veto");
  const { DUEL_START_MS, ROUND_TITLE_MS } = await import("../src/lib/duel/startPresentation");
  const { createClient } = await import("@supabase/supabase-js");
  const tok = { ali: userToken(ALI), bo: userToken(BO), cy: userToken(CY) };
  const call = callServerFn;
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  const device = (token: string) =>
    createClient(rest.url, ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    });

  const VETO_SETTINGS = { picks: ["word", "pattern", "logic", "retro", "action"], rounds: 5, mode: "classic", extras: ["veto"] };

  /** A room of three (Ali hosting) with the veto set; its id. */
  const vetoRoom = async () => {
    const made = await call(duel.createRoomFn, { displayName: "Ali" }, tok.ali);
    await call(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Bo" }, tok.bo);
    await call(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Cy" }, tok.cy);
    return made.roomId as string;
  };
  const elapse = (roomId: string, ms: number) =>
    q(
      `UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds', round_started_at = round_started_at - interval '${ms} milliseconds' WHERE id = '${roomId}'`,
    );
  const phaseOf = (roomId: string) => q(`SELECT status || ':' || current_round || ':' || coalesce(phase, '') FROM public.duels WHERE id = '${roomId}'`);
  const stateOf = (roomId: string) => veto.vetoStateOf(JSON.parse(q(`SELECT format_state::text FROM public.duels WHERE id = '${roomId}'`) || "null"));
  const choices = (roomId: string) => Number(q(`SELECT count(*) FROM public.room_choices WHERE duel_id = '${roomId}'`));
  const released = (roomId: string) => Number(q(`SELECT count(*) FROM public.duel_round_puzzles WHERE duel_id = '${roomId}'`));
  const held = (roomId: string) => q(`SELECT string_agg(p ->> 'type', ',' ORDER BY n) FROM public.duel_secrets, jsonb_array_elements(puzzles_public) WITH ORDINALITY AS x(p, n) WHERE duel_id = '${roomId}'`);
  const heldPrivate = (roomId: string) => Number(q(`SELECT jsonb_array_length(puzzles_private) FROM public.duel_secrets WHERE duel_id = '${roomId}'`));
  const order = (roomId: string) => (JSON.parse(q(`SELECT round_order::text FROM public.duels WHERE id = '${roomId}'`)) as string[]).join(",");

  // ── 1. Switched off: the server refuses a format.
  {
    setCheckOverride("__DUELZ_ROOM_FORMATS__", false);
    const roomId = await vetoRoom();
    const off = await call(duel.setRoomSettingsFn, { roomId, ...VETO_SETTINGS }, tok.ali);
    check(off.ok === false && /aren’t available/.test(off.message), `formats off: a veto is refused (${JSON.stringify(off)})`);
    setCheckOverride("__DUELZ_ROOM_FORMATS__", true);
  }

  // ── 2. A veto room starts on its veto.
  const roomId = await vetoRoom();
  {
    const set = await call(duel.setRoomSettingsFn, { roomId, ...VETO_SETTINGS }, tok.ali);
    check(set.ok === true, `settings: the veto is stored (${JSON.stringify(set)})`);
    check(/extra:veto/.test(q(`SELECT selected_categories::text FROM public.duels WHERE id = '${roomId}'`)), "settings: extra:veto among the room's tokens");
    const started = await call(duel.startRoomFn, { roomId }, tok.ali);
    check(started.ok === true, "start: ok");
    check(phaseOf(roomId) === "in_progress:1:veto", `start: the room opens on its veto (${phaseOf(roomId)})`);
    const s = stateOf(roomId);
    check(!!s && s.shown.length === 8 && s.drops === 3 && s.locked === 0, `start: 8 shown, 3 to drop, none locked (${JSON.stringify(s)})`);
    check(order(roomId) === s?.shown.join(","), "start: the round order is the shown games during the veto");
    check(held(roomId) === s?.shown.join(",") && heldPrivate(roomId) === 8, "start: all 8 shown games built and held, public and private");
    check(released(roomId) === 0, "start: no round released during the veto");
    check(/"seed":\s*\d+/.test(q(`SELECT format_private::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`)), "start: the tie seed is kept server-side");
    check(q(`SELECT count(*) FROM public.room_events WHERE duel_id = '${roomId}' AND event = 'game_started'`) === "1", "start: one game_started event");
    const read = await device(tok.bo).from("duels").select("format_state").eq("id", roomId).maybeSingle();
    check(!read.error && !!(read.data as { format_state?: unknown } | null)?.format_state, "phones: a player reads the room's format_state");
    const secret = await device(tok.bo).from("room_choices").select("*").eq("duel_id", roomId);
    check(!!secret.error || (secret.data ?? []).length === 0, "phones: room_choices is never readable");
    const write = await device(tok.bo).from("room_choices").insert({ duel_id: roomId, game_index: 0, kind: "veto", user_id: BO, choice: "x" });
    check(!!write.error, "phones: room_choices can't be written by a phone");
  }

  // ── 3. Casts.
  const shown = stateOf(roomId)!.shown;
  {
    check((await call(duel.castVetoFn, { roomId, game: shown[1]!, lock: false }, tok.bo)).ok === true, "cast: a tap counts");
    check((await call(duel.castVetoFn, { roomId, game: shown[3]!, lock: false }, tok.bo)).ok === true, "cast: a tap can be changed");
    const unshown = await call(duel.castVetoFn, { roomId, game: "nope", lock: false }, tok.bo);
    check(unshown.ok === false, "cast: a game that wasn't shown is refused");
    check((await call(duel.castVetoFn, { roomId, game: shown[2]!, lock: true }, tok.cy)).ok === true, "cast: Lock in counts");
    const again = await call(duel.castVetoFn, { roomId, game: shown[0]!, lock: false }, tok.cy);
    check(again.ok === false && /locked in/.test(again.message), "cast: a locked veto can't change");
    check(stateOf(roomId)?.locked === 1, `cast: one locked in (${stateOf(roomId)?.locked})`);
    check(choices(roomId) === 2, "cast: one choice row a player");
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    check(phaseOf(roomId) === "in_progress:1:veto", "close: the veto stays open while players are still choosing");
    check((await call(duel.castVetoFn, { roomId, game: shown[2]!, lock: true }, tok.ali)).ok === true, "cast: the host's Lock in");
    check((await call(duel.castVetoFn, { roomId, game: shown[3]!, lock: true }, tok.bo)).ok === true, "cast: Bo locks in the changed tap");
    check(stateOf(roomId)?.locked === 3, "cast: all three locked in");
  }

  // ── 4. The close, once everyone has locked in.
  {
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    check(phaseOf(roomId) === "in_progress:1:veto_reveal", `close: everyone locked in closes the veto at once (${phaseOf(roomId)})`);
    const s = stateOf(roomId)!;
    check(veto.vetoRevealMs(s) > 0 && JSON.stringify(s.counts) === JSON.stringify(shown.map((_, i) => (i === 2 ? 2 : i === 3 ? 1 : 0))), `close: counts only, per game (${JSON.stringify(s.counts)})`);
    check(!!s.dropped?.includes(shown[2]!) && !!s.dropped?.includes(shown[3]!) && s.dropped.length === 3, `close: the two vetoed games and one more drop (${s.dropped})`);
    check(s.tie?.games.length === 6 && s.tie.stays.length === 5, `close: the six unvetoed games tied at the cut go to the wheel, which keeps five (${JSON.stringify(s.tie)})`);
    check(veto.vetoSpins(s) === 2 && veto.vetoSeededStays(s).length === 3, "close: at most two spins; the other three kept games are the room's draw");
    const kept = shown.filter((t) => !s.dropped!.includes(t));
    check(order(roomId) === kept.join(","), "close: the kept games become the rounds, in their dealt order");
    check(held(roomId) === kept.join(",") && heldPrivate(roomId) === 5, "close: the held halves follow the kept games");
    check(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`) === "5", "close: 5 rounds");
    check(choices(roomId) === 0, "close: who vetoed what is deleted");
    check(released(roomId) === 0, "close: still nothing released");
    const late = await call(duel.castVetoFn, { roomId, game: shown[0]!, lock: true }, tok.bo);
    check(late.ok === false && /closed/.test(late.message), "cast: refused once the veto has closed");
  }

  // ── 5. The reveal's fixed length, then Prepare to Duel, the round title and round 1's release.
  {
    const s = stateOf(roomId)!;
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    check(phaseOf(roomId) === "in_progress:1:veto_reveal", "reveal: holds for its length");
    elapse(roomId, veto.vetoRevealMs(s));
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    check(phaseOf(roomId) === "in_progress:1:starting", `reveal: then Prepare to Duel (${phaseOf(roomId)})`);
    elapse(roomId, DUEL_START_MS);
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    elapse(roomId, ROUND_TITLE_MS);
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    check(phaseOf(roomId) === "in_progress:1:intro", `rounds: round 1's intro (${phaseOf(roomId)})`);
    check(
      released(roomId) === 1 &&
        q(`SELECT puzzle ->> 'type' FROM public.duel_round_puzzles WHERE duel_id = '${roomId}' AND round_number = 1`) === order(roomId).split(",")[0],
      "rounds: round 1 releases the first kept game",
    );
  }

  // ── 6. The window: an unlocked tap counts, a cast after it is refused, the close waits for it.
  {
    const other = await vetoRoom();
    await call(duel.setRoomSettingsFn, { roomId: other, ...VETO_SETTINGS }, tok.ali);
    await call(duel.startRoomFn, { roomId: other }, tok.ali);
    const s = stateOf(other)!;
    check((await call(duel.castVetoFn, { roomId: other, game: s.shown[5]!, lock: false }, tok.cy)).ok === true, "window: an unlocked tap");
    elapse(other, veto.VETO_MS + veto.VETO_CAST_GRACE_MS + 100);
    const late = await call(duel.castVetoFn, { roomId: other, game: s.shown[6]!, lock: true }, tok.bo);
    check(late.ok === false && /closed/.test(late.message), "window: a cast after the window is refused");
    check(choices(other) === 1, "window: the late cast wrote nothing");
    await call(duel.advancePhaseFn, { roomId: other }, tok.bo);
    elapse(other, veto.VETO_CLOSE_MS);
    await call(duel.advancePhaseFn, { roomId: other }, tok.bo);
    check(phaseOf(other) === "in_progress:1:veto_reveal", `window: the veto closes when its window has passed (${phaseOf(other)})`);
    check(!!stateOf(other)?.dropped?.includes(s.shown[5]!), "window: the unlocked tap counted (its game is out)");
    // Play again's return to waiting clears the last game's format state.
    q(`UPDATE public.duels SET status = 'waiting', phase = 'starting' WHERE id = '${other}'`);
    check(q(`SELECT coalesce(format_state::text, 'null') FROM public.duels WHERE id = '${other}'`) === "null", "play again: back to waiting clears format_state");
  }
  // ── 7. Nobody vetoes: the window closes it, and there's no wheel (the room's draw, shown at once).
  {
    const quiet = await vetoRoom();
    await call(duel.setRoomSettingsFn, { roomId: quiet, ...VETO_SETTINGS }, tok.ali);
    await call(duel.startRoomFn, { roomId: quiet }, tok.ali);
    elapse(quiet, veto.VETO_CLOSE_MS);
    await call(duel.advancePhaseFn, { roomId: quiet }, tok.bo);
    const s = stateOf(quiet)!;
    check(phaseOf(quiet) === "in_progress:1:veto_reveal" && s.dropped?.length === 3, `no vetoes: the room still drops three (${phaseOf(quiet)})`);
    check(veto.vetoNoVotes(s) && veto.vetoSpins(s) === 0, "no vetoes: no wheel");
    check(veto.vetoRevealMs(s) === veto.vetoWheelAt(s) + veto.VETO_REVEAL_HOLD_MS, "no vetoes: the reveal is the tiles and the hold only");
  }
  setCheckOverride("__DUELZ_ROOM_FORMATS__", undefined);
}

console.log = quietLog;
console.log(`room-veto-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS");
