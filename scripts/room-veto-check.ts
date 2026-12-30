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
 * - Play again's return to waiting clears the format state;
 * - the underdog's pick (PR 3): last place chooses from three held options in 10 s (else the wheel's seeded fallback),
 *   the choice becomes the final round; the Mystery round's game is masked in the round order until its reveal;
 * - knockout rooms (PR 4): the drop after each round (a tie on the line goes to time used), written once; a knocked-out
 *   player's answer refused and never waited for; final places from the shared ranking with the round out first;
 * - the 1v1 draft (PR 5): a room of two opens on its draft with a pool of six held, nothing released; ban, ban, pick,
 *   pick in turn (only the player whose turn it is, only an open game, only inside the turn), a missed turn filled by
 *   the room's seed, written once; the close keeps pick, pick, decider with their held halves; the reveal, then
 *   Prepare to Duel; the best of three stops once one player has won two, and ranks by games won.
 *
 * Needs the PostgreSQL 16 binaries (fails on CI without them, a NOTE locally). No browser.
 */

import { PACE_TITLE_MS } from "../src/lib/duel/momentTimings";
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
  const { STANDINGS_MS } = await import("../src/lib/duel/types");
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
    elapse(roomId, PACE_TITLE_MS);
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
  // ── 8. The underdog's pick and the Mystery round (stage 9 PR 3).
  {
    const extras = await import("../src/lib/duel/roomFormats/extras");
    const XSETTINGS = { picks: ["word", "pattern", "logic", "retro", "action"], rounds: 5, mode: "classic", extras: ["underdog", "mystery"] };
    const fsOf = (id: string) => JSON.parse(q(`SELECT coalesce(format_state::text, 'null') FROM public.duels WHERE id = '${id}'`)) as Record<string, any> | null;
    const finals = (id: string) => (JSON.parse(q(`SELECT coalesce(format_private -> 'final' -> 'types', '[]')::text FROM public.duel_secrets WHERE duel_id = '${id}'`)) as string[]);
    const slotOf = (id: string, user: string) => Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${id}' AND user_id = '${user}'`));
    /** Jumps a room to a round's standings, its timer run out, with Ali ahead of Bo ahead of Cy. */
    const toStandings = (id: string, round: number) => {
      for (let r = 1; r <= round; r++)
        for (const [user, score] of [[ALI, 120], [BO, 90], [CY, 20]] as const)
          q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct) VALUES ('${id}', ${slotOf(id, user)}, ${r}, ${score}, true) ON CONFLICT DO NOTHING`);
      q(`UPDATE public.duels SET current_round = ${round}, phase = 'standings', phase_started_at = now() - interval '${STANDINGS_MS + 1_000} milliseconds' WHERE id = '${id}'`);
    };
    const xRoom = async () => {
      const id = await vetoRoom();
      const set = await call(duel.setRoomSettingsFn, { roomId: id, ...XSETTINGS }, tok.ali);
      check(set.ok === true, `extras: the underdog and the Mystery round are stored (${JSON.stringify(set)})`);
      check((await call(duel.startRoomFn, { roomId: id }, tok.ali)).ok === true, "extras: start ok");
      return id;
    };

    const x = await xRoom();
    const fs0 = fsOf(x)!;
    const m = fs0["mystery"]?.round as number;
    check(phaseOf(x) === "in_progress:1:starting", `extras: no veto, so the room opens on Prepare to Duel (${phaseOf(x)})`);
    check(q(`SELECT round_count FROM public.duels WHERE id = '${x}'`) === "5" && order(x).split(",").length === 4, "extras: 5 rounds, the underdog's final not yet in the order");
    check(finals(x).length === 3 && Array.isArray(fs0["underdog"]?.backs) && fs0["underdog"].backs.length === 3, "extras: three options held server-side, phones see only their categories");
    check(!fs0["underdog"]?.chooser && !fs0["underdog"]?.chosen, "extras: nobody chooses until the final round");
    check(JSON.stringify(fs0["underdog"]?.backs) === JSON.stringify(finals(x).map((t) => extras.familyOf(t as never))), "extras: each back shows its game's arcade group, else its category");
    check(heldPrivate(x) === 4 && held(x).split(",").length === 4, "extras: four rounds held; the options' halves stay apart");
    check(Number.isInteger(m) && m >= 2 && m <= 4, `mystery: a middle round (${m})`);
    const real = held(x).split(",")[m - 1]!;
    check(order(x).split(",")[m - 1] === extras.MYSTERY_TOKEN, `mystery: the round order hides its game (${order(x)})`);
    const phone = await device(tok.bo).from("duels").select("round_order").eq("id", x).maybeSingle();
    check(((phone.data as { round_order?: string[] } | null)?.round_order ?? [])[m - 1] === extras.MYSTERY_TOKEN, "mystery: phones read the masked order");
    check(!JSON.stringify(fs0).includes(`"game"`), "mystery: format_state names no game before the reveal");

    // The Mystery reveal from the round before's standings.
    toStandings(x, m - 1);
    await call(duel.advancePhaseFn, { roomId: x }, tok.bo);
    check(phaseOf(x) === `in_progress:${m}:mystery_reveal`, `mystery: standings lead to the Mystery reveal (${phaseOf(x)})`);
    const mys = fsOf(x)!["mystery"];
    check(mys?.revealed === true && mys.game === real, `mystery: the reveal names the dealt game (${mys?.game} vs ${real})`);
    check(Array.isArray(mys?.wheel) && mys.wheel.length === 3 && mys.wheel.includes(real) && new Set(mys.wheel).size === 3, `mystery: a wheel of three, the game among them (${mys?.wheel})`);
    check(order(x).split(",")[m - 1] === real, "mystery: the round order shows the game once revealed");
    check(q(`SELECT count(*) FROM public.duel_round_puzzles WHERE duel_id = '${x}' AND round_number = ${m}`) === "0", "mystery: its round isn't released during the reveal");
    await call(duel.advancePhaseFn, { roomId: x }, tok.bo);
    check(phaseOf(x) === `in_progress:${m}:mystery_reveal`, "mystery: the reveal holds for its length");
    elapse(x, extras.WHEEL_REVEAL_MS);
    await call(duel.advancePhaseFn, { roomId: x }, tok.bo);
    check(phaseOf(x) === `in_progress:${m}:round_title`, `mystery: then the round's title (${phaseOf(x)})`);

    // The underdog's pick from round 4's standings.
    toStandings(x, 4);
    await call(duel.advancePhaseFn, { roomId: x }, tok.bo);
    check(phaseOf(x) === "in_progress:5:underdog", `underdog: the last standings lead to the pick (${phaseOf(x)})`);
    const ud = fsOf(x)!["underdog"];
    check(ud?.chooser === slotOf(x, CY), `underdog: last place chooses (${ud?.chooser})`);
    const options = finals(x);
    const mine = await call(duel.underdogOptionsFn, { roomId: x }, tok.cy);
    check(JSON.stringify(mine.options) === JSON.stringify(options), "underdog: the chooser's phone gets the three options");
    const theirs = await call(duel.underdogOptionsFn, { roomId: x }, tok.bo);
    check(theirs.options === null, "underdog: nobody else gets them");
    const notMe = await call(duel.pickUnderdogFn, { roomId: x, game: options[0]! }, tok.bo);
    check(notMe.ok === false && /last place/.test(notMe.message), "underdog: only last place may pick");
    const bad = await call(duel.pickUnderdogFn, { roomId: x, game: "nope" }, tok.cy);
    check(bad.ok === false, "underdog: a game outside the three is refused");
    check(q(`SELECT count(*) FROM public.duel_round_puzzles WHERE duel_id = '${x}' AND round_number = 5`) === "0", "underdog: the final round isn't released during the pick");
    const picked = await call(duel.pickUnderdogFn, { roomId: x, game: options[1]! }, tok.cy);
    check(picked.ok === true, `underdog: the chooser picks (${JSON.stringify(picked)})`);
    check(phaseOf(x) === "in_progress:5:underdog_reveal", `underdog: the pick closes at once (${phaseOf(x)})`);
    const done = fsOf(x)!["underdog"];
    check(done?.chosen === options[1] && done.by === "player" && JSON.stringify(done.wheel) === JSON.stringify(options), "underdog: the choice, by the player, on a wheel of the three");
    check(order(x).split(",").length === 5 && order(x).split(",")[4] === options[1], "underdog: the chosen game becomes round 5");
    check(held(x).split(",")[4] === options[1] && heldPrivate(x) === 5, "underdog: its halves join the held rounds");
    const twice = await call(duel.pickUnderdogFn, { roomId: x, game: options[0]! }, tok.cy);
    check(twice.ok === false, "underdog: a second pick is refused");
    elapse(x, extras.WHEEL_REVEAL_MS);
    await call(duel.advancePhaseFn, { roomId: x }, tok.bo);
    check(phaseOf(x) === "in_progress:5:round_title", `underdog: then the final round's title (${phaseOf(x)})`);

    // The 10 s run out: the wheel's seeded fallback.
    const y = await xRoom();
    toStandings(y, 4);
    await call(duel.advancePhaseFn, { roomId: y }, tok.bo);
    check(phaseOf(y) === "in_progress:5:underdog", "fallback: the pick opens");
    await call(duel.advancePhaseFn, { roomId: y }, tok.bo);
    check(phaseOf(y) === "in_progress:5:underdog", "fallback: the pick waits its 10 s");
    elapse(y, extras.UNDERDOG_CLOSE_MS);
    const late = await call(duel.pickUnderdogFn, { roomId: y, game: finals(y)[0]! }, tok.cy);
    check(late.ok === false, "fallback: a pick after the window is refused");
    await call(duel.advancePhaseFn, { roomId: y }, tok.bo);
    const fb = fsOf(y)!["underdog"];
    check(phaseOf(y) === "in_progress:5:underdog_reveal" && fb?.by === "wheel" && finals(y).includes(fb.chosen), `fallback: the wheel chooses one of the three (${JSON.stringify(fb)})`);
    check(order(y).split(",")[4] === fb?.chosen, "fallback: the wheel's game becomes round 5");
  }

  // ── 9. Knockout rooms (stage 9 PR 4): the drop after each round, a tie on the line, watchers, final places.
  {
    const { standings } = await import("../src/lib/duel/scoring");
    const { roomKnockout, knockoutStateOf } = await import("../src/lib/duel/roomFormats/knockout");
    const { NEXT_ROUND_AUTO_MS } = await import("../src/lib/duel/types");
    const KO = { picks: ["word", "pattern", "logic", "retro", "action"], rounds: 5, mode: "knockout", extras: [] as string[] };
    const ko = await vetoRoom();
    const set = await call(duel.setRoomSettingsFn, { roomId: ko, ...KO }, tok.ali);
    check(set.ok === true, `knockout: stored (${JSON.stringify(set)})`);
    check((await call(duel.startRoomFn, { roomId: ko }, tok.ali)).ok === true, "knockout: start ok");
    check(phaseOf(ko) === "in_progress:1:starting", `knockout: opens on Prepare to Duel (${phaseOf(ko)})`);
    check(q(`SELECT round_count FROM public.duels WHERE id = '${ko}'`) === "2", "knockout: three players play two rounds (one out each)");
    const stateKo = () => knockoutStateOf(JSON.parse(q(`SELECT format_state::text FROM public.duels WHERE id = '${ko}'`)));
    check(JSON.stringify(stateKo()) === JSON.stringify({ out: [] }), "knockout: nobody out at the start");
    const slot = (user: string) => Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${ko}' AND user_id = '${user}'`));
    const result = (user: string, round: number, score: number, msLeft: number) =>
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ('${ko}', ${slot(user)}, ${round}, ${score}, true, ${msLeft})`);
    const toResult = (round: number) =>
      q(`UPDATE public.duels SET current_round = ${round}, phase = 'result', phase_started_at = now() - interval '${NEXT_ROUND_AUTO_MS + 1_000} milliseconds' WHERE id = '${ko}'`);

    // Round 1: Bo and Cy level on 80 at the line; Cy used more time, so Cy goes out.
    result(ALI, 1, 120, 30_000);
    result(BO, 1, 80, 20_000);
    result(CY, 1, 80, 5_000);
    toResult(1);
    await call(duel.advancePhaseFn, { roomId: ko }, tok.bo);
    check(phaseOf(ko) === "in_progress:1:standings", `knockout: the results lead to the standings (${phaseOf(ko)})`);
    check(JSON.stringify(stateKo()?.out) === JSON.stringify([{ slot: slot(CY), round: 1 }]), `knockout: a tie on the line goes to time used: the slower one is out (${JSON.stringify(stateKo()?.out)})`);
    toResult(1);
    await call(duel.advancePhaseFn, { roomId: ko }, tok.bo);
    check(stateKo()?.out.length === 1, "knockout: the drop is written once a round");

    // Round 2: Cy watches. Their answer is refused; the room waits only for Ali and Bo.
    q(`UPDATE public.duels SET current_round = 2, phase = 'puzzle', phase_started_at = now(), round_started_at = now() WHERE id = '${ko}'`);
    const watch = await call(duel.submitAnswerFn, { duelId: ko, roomId: ko, roundNumber: 2, answer: "", msRemaining: 0 }, tok.cy);
    check(watch.ok === false && /knockout/.test(watch.message ?? ""), `knockout: a knocked-out player's answer is refused (${JSON.stringify(watch)})`);
    result(ALI, 2, 100, 20_000);
    q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ('${ko}', ${slot(BO)}, 2, 0, false, 0)`);
    await call(duel.advancePhaseFn, { roomId: ko }, tok.ali);
    check(phaseOf(ko) === "in_progress:2:reveal", `knockout: everyone still in answered closes the round (${phaseOf(ko)})`);

    // The last round: Bo out, Ali the last one standing; the winner reveal follows.
    toResult(2);
    await call(duel.advancePhaseFn, { roomId: ko }, tok.ali);
    check(JSON.stringify(stateKo()?.out.map((o) => [o.round])) === JSON.stringify([[1], [2]]) && stateKo()?.out[1]?.slot === slot(BO), "knockout: the last round leaves one player");
    check(phaseOf(ko) === "in_progress:2:winner_reveal", `knockout: then the winner reveal (${phaseOf(ko)})`);

    // Final places come from the shared ranking with the round out first: Bo (out in round 2) above Cy (round 1),
    // though both total 80 and Cy used less time, which would put Cy above Bo in a classic room.
    const room = JSON.parse(q(`SELECT row_to_json(d)::text FROM public.duels d WHERE id = '${ko}'`));
    const players = JSON.parse(q(`SELECT json_agg(p)::text FROM public.duel_players p WHERE duel_id = '${ko}'`));
    const rows = JSON.parse(q(`SELECT json_agg(r)::text FROM public.round_results r WHERE duel_id = '${ko}'`));
    const table = standings(players, rows, 2, undefined, undefined, "total", roomKnockout(room));
    const place = (user: string) => table.find((t) => t.slot === slot(user))?.position;
    check(place(ALI) === 1 && place(BO) === 2 && place(CY) === 3, `knockout: final places by the round out (${table.map((t) => `${t.slot}:${t.position}`)})`);
    const classic = standings(players, rows, 2, undefined, undefined, "total");
    check((classic.find((t) => t.slot === slot(CY))?.position ?? 0) < (classic.find((t) => t.slot === slot(BO))?.position ?? 0), "knockout: (a classic room would rank Cy above Bo on time)");
    check(table.find((t) => t.slot === slot(CY))?.outRound === 1 && table.find((t) => t.slot === slot(ALI))?.outRound === undefined, "knockout: each row carries the round out");
  }

  // ── 10. The 1v1 draft (stage 9 PR 5): ban, ban, pick, pick, the seeded fill, the close, the best of three.
  {
    const draft = await import("../src/lib/duel/roomFormats/draft");
    const extras2 = await import("../src/lib/duel/roomFormats/extras");
    const { standings } = await import("../src/lib/duel/scoring");
    const { roomScoringMode } = await import("../src/lib/duel/scoringMode");
    const { NEXT_ROUND_AUTO_MS } = await import("../src/lib/duel/types");
    const DRAFT = { picks: ["word", "pattern", "logic", "retro", "action"], rounds: 6, mode: "classic", extras: ["draft"] };
    const pairRoom = async () => {
      const made = await call(duel.createRoomFn, { displayName: "Ali" }, tok.ali);
      await call(duel.joinRoomFn, { roomCode: made.roomCode, displayName: "Bo" }, tok.bo);
      const id = made.roomId as string;
      const set = await call(duel.setRoomSettingsFn, { roomId: id, ...DRAFT }, tok.ali);
      check(set.ok === true, `draft: stored (${JSON.stringify(set)})`);
      return id;
    };
    const dOf = (id: string) => draft.draftStateOf(JSON.parse(q(`SELECT format_state::text FROM public.duels WHERE id = '${id}'`) || "null"));
    const tokOf = (id: string, slotNo: number) =>
      q(`SELECT user_id FROM public.duel_players WHERE duel_id = '${id}' AND player_slot = ${slotNo}`) === ALI ? tok.ali : tok.bo;

    const d = await pairRoom();
    check((await call(duel.startRoomFn, { roomId: d }, tok.ali)).ok === true, "draft: start ok");
    check(phaseOf(d) === "in_progress:1:draft", `draft: a room of two opens on its draft (${phaseOf(d)})`);
    const s0 = dOf(d)!;
    check(s0.pool.length === 6 && new Set(s0.pool).size === 6, `draft: a pool of six different games (${s0.pool})`);
    check(held(d) === s0.pool.join(",") && heldPrivate(d) === 6 && order(d) === s0.pool.join(","), "draft: the pool's six built and held, in the round order");
    check(released(d) === 0, "draft: nothing released during the draft");
    const slots = q(`SELECT string_agg(player_slot::text, ',' ORDER BY player_slot) FROM public.duel_players WHERE duel_id = '${d}'`).split(",").map(Number);
    check([...s0.seats].sort().join(",") === slots.join(",") && s0.banned.length + s0.picked.length === 0, `draft: both seats, nothing taken yet (${s0.seats})`);
    const phone = await device(tok.bo).from("duels").select("format_state").eq("id", d).single();
    check(!!(phone.data?.format_state as { draft?: unknown } | null)?.draft, "draft: phones read the draft's state");
    check(roomScoringMode(JSON.parse(q(`SELECT row_to_json(x)::text FROM public.duels x WHERE id = '${d}'`))) === "placings", "draft: the match ranks as games won (Placings)");

    const first = s0.seats[0];
    const second = s0.seats[1];
    const wrongTurn = await call(duel.castDraftFn, { roomId: d, game: s0.pool[0]! }, tokOf(d, second));
    check(wrongTurn.ok === false && /not your turn/.test(wrongTurn.message), `draft: only the player whose turn it is (${JSON.stringify(wrongTurn)})`);
    const notOpen = await call(duel.castDraftFn, { roomId: d, game: "nope" }, tokOf(d, first));
    check(notOpen.ok === false && /isn’t open/.test(notOpen.message), "draft: a game outside the pool is refused");
    const ban1 = await call(duel.castDraftFn, { roomId: d, game: s0.pool[0]! }, tokOf(d, first));
    check(ban1.ok === true && JSON.stringify(dOf(d)!.banned) === JSON.stringify([s0.pool[0]]), `draft: the first player bans (${JSON.stringify(ban1)})`);
    const again = await call(duel.castDraftFn, { roomId: d, game: s0.pool[1]! }, tokOf(d, first));
    check(again.ok === false && /not your turn/.test(again.message), "draft: then it's the other player's turn");
    const banTaken = await call(duel.castDraftFn, { roomId: d, game: s0.pool[0]! }, tokOf(d, second));
    check(banTaken.ok === false, "draft: a banned game can't be taken again");

    // The second ban's 15 s run out: the room's seed fills it from the open games, written once.
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(dOf(d)!.banned.length === 1, "draft: a turn waits its 15 s");
    elapse(d, draft.DRAFT_FILL_MS);
    const late = await call(duel.castDraftFn, { roomId: d, game: s0.pool[1]! }, tokOf(d, second));
    check(late.ok === false && /closed/.test(late.message), "draft: a choice after the turn's window is refused");
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    await call(duel.advancePhaseFn, { roomId: d }, tok.bo);
    const s2 = dOf(d)!;
    check(s2.banned.length === 2 && s2.picked.length === 0 && !s0.banned.includes(s2.banned[1]!) && s2.pool.includes(s2.banned[1]!), `draft: the missed ban filled once, from the open games (${s2.banned})`);
    check(JSON.stringify(s2.filled) === "[false,true]", `draft: the fill is marked as the room's (${JSON.stringify(s2.filled)})`);
    check(phaseOf(d) === "in_progress:1:draft", "draft: still drafting");

    // The picks: first, then second; the fourth closes the draft.
    const open2 = draft.draftLeft(s2);
    check((await call(duel.castDraftFn, { roomId: d, game: open2[2]! }, tokOf(d, first))).ok === true, "draft: the first player picks");
    check((await call(duel.castDraftFn, { roomId: d, game: open2[0]! }, tokOf(d, second))).ok === true, "draft: the second player picks");
    check(phaseOf(d) === "in_progress:1:draft_reveal", `draft: the fourth step closes the draft (${phaseOf(d)})`);
    const s4 = dOf(d)!;
    const left = s2.pool.filter((g) => !s4.banned.includes(g) && !s4.picked.includes(g));
    check(JSON.stringify(s4.picked) === JSON.stringify([open2[2], open2[0]]), "draft: the picks in turn");
    check(JSON.stringify(s4.left) === JSON.stringify(left), `draft: the two games left, for both phones (${s4.left})`);
    const mysteryOf = (id: string) => JSON.parse(q(`SELECT format_state::text FROM public.duels WHERE id = '${id}'`))?.mystery;
    check(JSON.stringify(mysteryOf(d)) === JSON.stringify({ round: 3, wheel: left, decider: true }), `draft: the decider is round 3's masked Mystery round, its wheel the two left (${JSON.stringify(mysteryOf(d))})`);
    const decider = held(d).split(",")[2]!;
    check(left.includes(decider) && held(d) === [open2[2], open2[0], decider].join(",") && heldPrivate(d) === 3, `draft: the held halves are pick, pick, decider (${held(d)})`);
    check(order(d) === [open2[2], open2[0], "mystery"].join(","), `draft: phones see the two picks and a masked decider (${order(d)})`);
    const phoneOrder = await device(tok.bo).from("duels").select("round_order, format_state").eq("id", d).single();
    const phoneFs = phoneOrder.data?.format_state as { mystery?: { game?: unknown }; draft?: Record<string, unknown> } | null;
    check(
      (phoneOrder.data?.round_order as string[])[2] === "mystery" && phoneFs?.mystery?.game === undefined && !("decider" in (phoneFs?.draft ?? {})),
      "draft: no phone read says which of the two left is the decider",
    );
    check(q(`SELECT round_count FROM public.duels WHERE id = '${d}'`) === "3", "draft: three rounds");
    check(released(d) === 0, "draft: nothing released during the reveal");
    const after = await call(duel.castDraftFn, { roomId: d, game: left[0]! }, tokOf(d, first));
    check(after.ok === false, "draft: no step once it has closed");
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:1:draft_reveal", "draft: the reveal holds for its length");
    elapse(d, draft.DRAFT_REVEAL_MS);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:1:starting", `draft: then Prepare to Duel (${phaseOf(d)})`);
    elapse(d, DUEL_START_MS);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    elapse(d, PACE_TITLE_MS);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:1:intro" && released(d) === 1, `draft: round 1's intro releases the first pick (${phaseOf(d)})`);
    check(q(`SELECT puzzle ->> 'type' FROM public.duel_round_puzzles WHERE duel_id = '${d}' AND round_number = 1`) === open2[2], "draft: round 1 is the first player's pick");

    // The best of three stops once one player has won two.
    const result = (slotNo: number, round: number, score: number) =>
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ('${d}', ${slotNo}, ${round}, ${score}, true, 10000)`);
    const toResult = (round: number) =>
      q(`UPDATE public.duels SET current_round = ${round}, phase = 'result', phase_started_at = now() - interval '${NEXT_ROUND_AUTO_MS + 1_000} milliseconds' WHERE id = '${d}'`);
    result(first, 1, 120);
    result(second, 1, 100);
    toResult(1);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:1:standings", `draft: one game won goes on (${phaseOf(d)})`);
    result(first, 2, 90);
    result(second, 2, 90);
    toResult(2);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:2:standings", `draft: a level game counts for nobody, so 1–0 goes on (${phaseOf(d)})`);
    elapse(d, STANDINGS_MS + 1_000);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:3:mystery_reveal", `draft: the decider's wheel (${phaseOf(d)})`);
    const shown = mysteryOf(d);
    check(shown?.game === decider && shown.revealed === true && JSON.stringify(shown.wheel) === JSON.stringify(left), `draft: the wheel over the two left lands on the decider (${JSON.stringify(shown)})`);
    check(order(d).split(",")[2] === decider, "draft: the round order shows the decider once revealed");
    elapse(d, extras2.WHEEL_REVEAL_MS);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:3:round_title", `draft: then the decider's title (${phaseOf(d)})`);
    result(first, 3, 60);
    result(second, 3, 180);
    toResult(3);
    await call(duel.advancePhaseFn, { roomId: d }, tok.ali);
    check(phaseOf(d) === "in_progress:3:winner_reveal", `draft: after the decider, the winner reveal (${phaseOf(d)})`);
    const room = JSON.parse(q(`SELECT row_to_json(x)::text FROM public.duels x WHERE id = '${d}'`));
    const players = JSON.parse(q(`SELECT json_agg(p)::text FROM public.duel_players p WHERE duel_id = '${d}'`));
    const rows = JSON.parse(q(`SELECT json_agg(r)::text FROM public.round_results r WHERE duel_id = '${d}'`));
    // 1–1 in games won (the level game a point each): the higher total takes it (330 against 370).
    const table = standings(players, rows, 3, undefined, undefined, roomScoringMode(room));
    check(table[0]?.slot === second, `draft: level on games won, the higher total wins (${table.map((t) => `${t.slot}:${t.position}`)})`);

    // Two straight wins stop it after game 2.
    const e = await pairRoom();
    await call(duel.startRoomFn, { roomId: e }, tok.ali);
    const se = dOf(e)!;
    for (let step = 0; step < 4; step++) {
      const turn = draft.draftTurn(dOf(e)!)!;
      const r = await call(duel.castDraftFn, { roomId: e, game: draft.draftLeft(dOf(e)!)[0]! }, tokOf(e, turn.slot));
      check(r.ok === true, `straight: step ${step + 1} (${JSON.stringify(r)})`);
    }
    check(phaseOf(e) === "in_progress:1:draft_reveal", "straight: the draft closes");
    const resultE = (slotNo: number, round: number, score: number) =>
      q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ('${e}', ${slotNo}, ${round}, ${score}, true, 10000)`);
    const toResultE = (round: number) =>
      q(`UPDATE public.duels SET status = 'in_progress', current_round = ${round}, phase = 'result', phase_started_at = now() - interval '${NEXT_ROUND_AUTO_MS + 1_000} milliseconds' WHERE id = '${e}'`);
    resultE(se.seats[1], 1, 150);
    resultE(se.seats[0], 1, 100);
    toResultE(1);
    await call(duel.advancePhaseFn, { roomId: e }, tok.ali);
    resultE(se.seats[1], 2, 140);
    resultE(se.seats[0], 2, 139);
    toResultE(2);
    await call(duel.advancePhaseFn, { roomId: e }, tok.ali);
    check(phaseOf(e) === "in_progress:2:winner_reveal", `straight: 2–0 stops the best of three after game 2 (${phaseOf(e)})`);
    check(order(e).split(",")[2] === "mystery" && !mysteryOf(e)?.revealed, "straight: the decider is never shown");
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
