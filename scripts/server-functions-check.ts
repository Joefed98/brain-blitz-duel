/**
 * server-functions-check (7 Nov 2026; docs/audit-nov-2026/build-health.md items 3 and 4): runs the real room,
 * daily, async-room, challenge and chat server functions, through their real `requireSupabaseAuth` middleware
 * and real supabase-js clients, against a local PostgreSQL 16 with every migration applied in order
 * (scripts/server-fn-harness.ts: the Start server split, the request context and a PostgREST / GoTrue stand-in
 * that applies roles, RLS and column grants as Supabase does). It is the safety net for the Supabase move: it
 * fails the day a migration, policy or client call drifts from what the handlers expect.
 *
 * What it proves:
 * - auth: no token, a forged token and a token for an unknown user are refused by the middleware;
 * - the core room flow in duel.functions.ts: create, preview, join (and joining again), settings, remove, start
 *   (host only, dealt once under racing starts, answers kept in duel_secrets), ready, every phase through the
 *   timers, submit (racing duplicate submits give one row, one row per active player per round, the stored score
 *   equals practice's grade of the stored answer, input_type written), reveal (refused before the round ends),
 *   continue, the winner reveal and finish, Play again (host only; results cleared, winner archived, players
 *   kept), leave (a leaving host disbands), heartbeat, the stale-host RPC and disband (host only);
 * - heartbeats (Speed fix 3): stored in duel_presence, outside the realtime publication, the room's last-seen times in
 *   the reply (members only), the stale-host RPC reading both columns, and the player-row write before the migration;
 * - RLS through a device's own client: no direct writes to rooms or results, no reading duel_secrets;
 * - chat: send (members only, the gap rule), report (read through the caller's RLS), host-only mute, reactions;
 * - the daily: status, start (one attempt per device), board;
 * - async rooms: attempt, round start, submit (input_type written), reveal, until finished;
 * - a friend challenge: create, play, info from a friend's device, start, roster, round board, final board;
 * - a one-game challenge (stage 8 PR 8): made from a room round (once, by its own player, never from a flagged run), a
 *   guest opening its link and playing with no sign-up, one attempt per device, challenging back, a Daily round only
 *   once its day closes;
 * - recordInputType's failures are logged and returned, never swallowed, and never fail a submission.
 *
 * Needs the PostgreSQL 16 binaries (preinstalled on GitHub's ubuntu runners). Without them it fails on CI and
 * prints a NOTE locally. No browser.
 */

import { befriend } from "./befriend-fixture";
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
async function section(name: string, body: () => Promise<void>): Promise<void> {
  try {
    await body();
  } catch (err) {
    check(
      false,
      `${name}: threw ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 3).join(" | ") : String(err)}`,
    );
  }
}
async function rejects(promise: Promise<unknown>, pattern: RegExp): Promise<boolean> {
  try {
    await promise;
    return false;
  } catch (err) {
    return pattern.test(err instanceof Error ? err.message : String(err));
  }
}

// The handlers log room selection and stale-version notes; keep the output to the check's own lines.
const quietLog = console.log;
const quietWarn = console.warn;
const quietError = console.error;
const captured: string[] = [];
console.log = (...args: unknown[]) => {
  const line = args.map(String).join(" ");
  if (/^\s*(FAIL|NOTE)|^server-functions-check|^PASS/.test(line)) quietLog(...args);
};
console.warn = () => {};
console.error = (...args: unknown[]) => {
  captured.push(args.map(String).join(" "));
};
const restore = () => {
  console.log = quietLog;
  console.warn = quietWarn;
  console.error = quietError;
};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ALI = uid(1);
const BO = uid(2);
const CY = uid(3);
const DEE = uid(4);
const GHOST = uid(99); // never in auth.users

let db: LocalDb | null = null;
let rest: RestServer | null = null;

if (!postgresBin()) {
  restore();
  if (process.env["CI"]) {
    console.log(
      "server-functions-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL",
    );
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: server functions not run (CI runs them)");
  console.log("server-functions-check: skipped locally");
  process.exit(0);
}

try {
  db = startLocalDb("server-fn-check-");
  check(
    db.failed === null,
    `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""} (${db.applied.length} applied)`,
  );
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  db.psql(`INSERT INTO auth.users (id) VALUES ('${ALI}'), ('${BO}'), ('${CY}'), ('${DEE}')`);
  await installServerFnPlugin();
  await runAll(db, rest);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? err.message : String(err)}`);
} finally {
  await rest?.stop();
  db?.stop();
}

async function runAll(db: LocalDb, rest: RestServer): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const presence = await import("../src/lib/duel/presence.server");
  const chat = await import("../src/lib/duel/chat.functions");
  const daily = await import("../src/lib/duel/daily.functions");
  const asyncFns = await import("../src/lib/duel/asyncRoom.functions");
  const challenge = await import("../src/lib/duel/challenge.functions");
  const replay = await import("../src/lib/replay/replay.functions");
  const share = await import("../src/lib/duel/share.functions");
  const terms = await import("../src/lib/beta/terms.functions");
  const { supabaseAdmin } = await import("../src/integrations/supabase/client.server");
  const { createClient } = await import("@supabase/supabase-js");
  const { mergePuzzle } = await import("../src/lib/duel/secrets");
  const { gradeAnswer } = await import("../src/lib/duel/generate.server");
  const { recordInputType } = await import("../src/lib/duel/inputType.server");
  const types = await import("../src/lib/duel/types");
  const { puzzleTimeLimitMs } = await import("../src/lib/duel/registry");
  const { GAMES } = await import("./arcade-skill-bands/games");
  const { Human } = await import("./arcade-skill-bands/human");
  const { LIVE_BANDS } = await import("../src/lib/arcade/liveBands");
  const { appendClientCounters, arcadeCounters } = await import("../src/lib/arcade/diagnostics");
  const { existsSync } = await import("node:fs");
  type SkillBot = import("./arcade-skill-bands/bot").SkillBot;

  /**
   * A real input log for a dealt arcade round: the skill-band bot at the good level plays the stored seed on the
   * stored stamp, encoded as the phone sends it (the bands tool's path). "" for a game with no bot.
   */
  const botAnswer = async (puzzle: Record<string, unknown>): Promise<string> => {
    const type = String(puzzle["type"]);
    const spec = GAMES.find((g) => g.type === type);
    const botFile = new URL(`./arcade-skill-bands/bots/${type}.ts`, import.meta.url);
    if (!spec || type === "balltrack" || !existsSync(botFile)) return "";

    const { bot } = (await import(botFile.href)) as { bot: SkillBot };
    const seed = Number(puzzle["seed"]);
    const field = (LIVE_BANDS as Record<string, { field: string } | undefined>)[type]?.field;
    const rev = field && typeof puzzle[field] === "number" ? (puzzle[field] as number) : null;
    let game: ReturnType<typeof spec.gameFor>;
    try {
      game = spec.gameFor(rev, seed);
    } catch {
      return ""; // a game whose bands spec needs a bank course the stored seed doesn't name (Orbit): an empty run
    }
    const out = bot({ game, seed, rev, human: new Human(type, seed, "good"), fixes: true });
    const events = out.events ?? [];
    const taps = out.taps ?? [];
    const byTick = new Map(events.map((e) => [e.t, e]));
    const tapSet = new Set(taps);
    let state = game.init(seed);
    const checkpoints: unknown[] = [];
    while (!game.isOver(state) && state.tick < game.runTicks) {
      const t = state.tick + 1;
      state = game.step(state, spec.taps ? tapSet.has(t) : (byTick.get(t) ?? null));
      if (state.tick % 300 === 0) checkpoints.push(spec.checkpoint(state));
    }
    const score = game.score(state);
    const body = {
      seed,
      claimedScore: score,
      events,
      inputs: taps,
      taps: [],
      endTick: state.tick,
      checkpoints,
    };
    return appendClientCounters(spec.encode(body, rev, seed), arcadeCounters(type, state, score));
  };
  let nonZeroRounds = 0;

  const tok = { ali: userToken(ALI), bo: userToken(BO), cy: userToken(CY), dee: userToken(DEE) };
  const call = callServerFn;
  /** One SQL value (psql -tA). */
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  /** A device's own supabase-js client (what the phone holds): RLS and grants apply. */
  const deviceClient = (token: string) =>
    createClient(rest.url, ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    });

  /* --------------------------------------------------------------- auth */
  await section("auth", async () => {
    check(
      await rejects(
        call(duel.createRoomFn, { displayName: "Nobody" }, null),
        /No authorization header/,
      ),
      "auth: no token is refused by requireSupabaseAuth",
    );
    const forged = `${tok.ali.split(".").slice(0, 2).join(".")}.c2lnbmF0dXJl`;
    check(
      await rejects(call(duel.createRoomFn, { displayName: "Forger" }, forged), /Invalid token/),
      "auth: a token with a forged signature is refused",
    );
    check(
      await rejects(
        call(duel.createRoomFn, { displayName: "Ghost" }, userToken(GHOST)),
        /Invalid token/,
      ),
      "auth: a token for a user not in auth.users is refused",
    );
    check(
      await rejects(call(duel.createRoomFn, { displayName: "Odd" }, "not-a-jwt"), /Invalid token/),
      "auth: a malformed token is refused",
    );
    check(
      Number(q(`SELECT count(*) FROM public.duels`)) === 0,
      "auth: refused calls wrote nothing",
    );
  });

  /* ---------------------------------------------------- the core room flow */
  let roomId = "";
  let roomCode = "";
  await section("create/join", async () => {
    const made = await call(duel.createRoomFn, { displayName: "Ali" }, tok.ali);
    roomId = made.roomId;
    roomCode = made.roomCode;
    check(
      /^[0-9a-f-]{36}$/.test(roomId) && /^[A-Z0-9]{4}$/.test(roomCode),
      `create: returns the room's id and a four-character code (${roomCode})`,
    );
    check(
      q(
        `SELECT status || ',' || host_user_id || ',' || current_round FROM public.duels WHERE id = '${roomId}'`,
      ) === `waiting,${ALI},0`,
      "create: the room is waiting, hosted by the caller, at round 0",
    );
    check(
      q(
        `SELECT player_slot || ',' || display_name || ',' || status FROM public.duel_players WHERE duel_id = '${roomId}'`,
      ) === "1,Ali,active",
      "create: the host is slot 1, active",
    );
    check(
      q(`SELECT count(*) FROM public.room_joins WHERE duel_id = '${roomId}' AND via = 'host'`) ===
        "1",
      "create: the host's join is recorded (room_joins)",
    );

    const preview = await call(duel.roomPreviewFn, { roomCode: roomCode.toLowerCase() }, tok.dee);
    check(
      preview.found === true &&
        preview.playerCount === 1 &&
        preview.state === "lobby" &&
        !("players" in preview),
      `preview: an outsider sees the room joinable with 1 player and no names (${JSON.stringify(preview)})`,
    );
    check(
      (await call(duel.roomPreviewFn, { roomCode: "ZZZZ" }, tok.dee)).found === false,
      "preview: an unknown code is not found",
    );

    const bad = await call(duel.joinRoomFn, { roomCode: "ZZZZ", displayName: "Bo" }, tok.bo);
    check(bad.ok === false && /No room/.test(bad.message), "join: an unknown code is refused");
    const bo = await call(duel.joinRoomFn, { roomCode, displayName: "Bo", via: "code" }, tok.bo);
    check(bo.ok === true && bo.roomId === roomId, "join: a second device joins by code");
    const again = await call(duel.joinRoomFn, { roomCode, displayName: "Bo again" }, tok.bo);
    check(
      again.ok === true &&
        q(
          `SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${BO}'`,
        ) === "1",
      "join: joining again keeps the one player row",
    );
    const cy = await call(duel.joinRoomFn, { roomCode, displayName: "Cy", via: "link" }, tok.cy);
    check(cy.ok === true, "join: a third device joins by link");
    check(
      q(
        `SELECT string_agg(player_slot::text || display_name, ',' ORDER BY player_slot) FROM public.duel_players WHERE duel_id = '${roomId}'`,
      ) === "1Ali,2Bo,3Cy",
      "join: slots 1-3 in join order",
    );
    check(
      q(`SELECT count(DISTINCT colour) FROM public.duel_players WHERE duel_id = '${roomId}'`) ===
        "3",
      "join: every player gets their own colour (unique per room)",
    );
  });

  await section("lobby", async () => {
    const notHost = await call(
      duel.setRoomSettingsFn,
      { roomId, picks: ["retro"], rounds: 3 },
      tok.bo,
    );
    check(notHost.ok === false, "settings: a non-host is refused");
    // Arcade groups only, three rounds: every round's stored score is a replay of the stored input log.
    const set = await call(
      duel.setRoomSettingsFn,
      { roomId, picks: ["retro"], rounds: 3 },
      tok.ali,
    );
    check(
      set.ok === true,
      `settings: the host saves Retro only, 3 rounds (${JSON.stringify(set)})`,
    );
    check(
      /rounds:3/.test(
        q(`SELECT selected_categories::text FROM public.duels WHERE id = '${roomId}'`),
      ),
      "settings: stored in selected_categories with the rounds token",
    );
    const look = await call(duel.setPlayerLookFn, { roomId, colour: 5 }, tok.bo);
    check(
      look.ok !== false,
      `look: a player changes colour in the lobby (${JSON.stringify(look)})`,
    );

    const kick = await call(duel.removePlayerFn, { roomId, slot: 3 }, tok.bo);
    check(
      kick.ok === false && /Only the host/.test(kick.message),
      "remove: a non-host can't remove a player",
    );
    const self = await call(duel.removePlayerFn, { roomId, slot: 1 }, tok.ali);
    check(
      self.ok === true &&
        q(
          `SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}' AND player_slot = 1`,
        ) === "1",
      "remove: the host can't remove themselves",
    );
    const removed = await call(duel.removePlayerFn, { roomId, slot: 3 }, tok.ali);
    check(
      removed.ok === true &&
        q(
          `SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${CY}'`,
        ) === "0",
      "remove: the host removes slot 3",
    );
  });

  await section("rls", async () => {
    const bo = deviceClient(tok.bo);
    const secrets = await bo.from("duel_secrets").select("*").eq("duel_id", roomId);
    check(
      !!secrets.error || (secrets.data ?? []).length === 0,
      `rls: a player can't read duel_secrets (${secrets.error?.code ?? "no rows"})`,
    );
    const write = await bo.from("duels").update({ status: "finished" }).eq("id", roomId);
    check(
      !!write.error && q(`SELECT status FROM public.duels WHERE id = '${roomId}'`) === "waiting",
      `rls: a player can't update a room directly (${write.error?.code})`,
    );
    const insert = await bo
      .from("round_results")
      .insert({ duel_id: roomId, player_slot: 2, round_number: 1, score: 200, is_correct: true });
    check(!!insert.error, `rls: a player can't insert a result directly (${insert.error?.code})`);
    const own = await bo.from("duels").select("id, status").eq("id", roomId);
    check(
      !own.error && (own.data ?? []).length === 1,
      `rls: a player reads their room (${own.error?.message ?? "ok"})`,
    );
    const msg = await bo
      .from("room_messages")
      .insert({ duel_id: roomId, sender_user_id: BO, sender_name: "Bo", text: "hi" });
    check(!!msg.error, `rls: a player can't insert a chat message directly (${msg.error?.code})`);
  });

  /** Moves the room's phase stamp into the past: the room's clock running on by `ms`. */
  const elapse = (ms: number) =>
    q(
      `UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds', round_started_at = round_started_at - interval '${ms} milliseconds' WHERE id = '${roomId}'`,
    );
  const phaseOf = () =>
    q(
      `SELECT status || ':' || current_round || ':' || coalesce(phase, '') FROM public.duels WHERE id = '${roomId}'`,
    );
  /** Calls advancePhaseFn once the phase's own timer has run out; the phase it reaches. */
  const advanceAfter = async (ms: number) => {
    elapse(ms);
    await call(duel.advancePhaseFn, { roomId }, tok.bo);
    return phaseOf();
  };

  let rounds = 0;
  await section("start", async () => {
    const notHost = await call(duel.startRoomFn, { roomId }, tok.bo);
    check(
      notHost.ok === false && /Only the host/.test(notHost.message),
      "start: a non-host can't start",
    );
    check(
      phaseOf() === "waiting:0:" || phaseOf().startsWith("waiting:0"),
      "start: the room is still waiting after the refusal",
    );
    const [a, b] = await Promise.all([
      call(duel.startRoomFn, { roomId }, tok.ali),
      call(duel.startRoomFn, { roomId }, tok.ali),
    ]);
    check(a.ok === true && b.ok === true, "start: two racing starts both answer ok");
    rounds = Number(q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`));
    check(
      rounds === 3 && phaseOf() === "in_progress:1:starting",
      `start: in progress at round 1, starting, 3 rounds (${phaseOf()}, ${rounds})`,
    );
    check(
      q(
        // Changed with Joe's approval, 13 Nov 2026: read from the server's held copy: a new room's public halves are held in duel_secrets until each round is released (Security C1a).
        `SELECT jsonb_array_length(puzzles_public)::text || ',' || jsonb_array_length(puzzles_private) FROM public.duel_secrets WHERE duel_id = '${roomId}'`,
      ) === "3,3",
      "start: 3 public puzzles and 3 private halves stored, dealt once",
    );
    const types = q(
      // Changed with Joe's approval, 13 Nov 2026: the types from the server's held copy: a new room's public halves are held in duel_secrets until each round is released (Security C1a).
      `SELECT string_agg(p ->> 'type', ',') FROM public.duel_secrets, jsonb_array_elements(puzzles_public) p WHERE duel_id = '${roomId}'`,
    ).split(",");
    const { puzzleDef } = await import("../src/lib/duel/registry");
    check(
      types.every((t) => puzzleDef(t as never)?.category === "arcade"),
      `start: the Retro-only settings dealt arcade games (${types.join(", ")})`,
    );
    check(
      q(
        `SELECT count(*) FROM public.room_events WHERE duel_id = '${roomId}' AND event = 'game_started'`,
      ) === "1",
      "start: one game_started event under racing starts",
    );
    const priv = JSON.stringify(
      q(`SELECT puzzles_private::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`),
    );
    check(priv.length > 10, "start: the private half is stored server-side");
  });

  await section("phases", async () => {
    check(
      (await call(duel.advancePhaseFn, { roomId }, tok.bo)).ok === true &&
        phaseOf() === "in_progress:1:starting",
      "advance: nothing moves before Prepare to Duel's time",
    );
    check(
      await rejects(call(duel.advancePhaseFn, { roomId }, tok.cy), /not part of this room/),
      "advance: a removed player is refused",
    );
    check(
      (await advanceAfter(types.INTRO_MS * 0 + 60_000)) === "in_progress:1:round_title",
      "advance: starting → round_title after its time",
    );
    check(
      (await advanceAfter(60_000)) === "in_progress:1:intro",
      "advance: round_title → intro after its time",
    );
  });

  /** Plays one round: both ready, the puzzle, answers, reveal, results and standings. */
  const playRound = async (round: number) => {
    await call(duel.heartbeatFn, { roomId }, tok.ali);
    await call(duel.heartbeatFn, { roomId }, tok.bo);
    await call(duel.readyUpFn, { roomId, roundNumber: round }, tok.ali);
    await call(duel.readyUpFn, { roomId, roundNumber: round }, tok.bo);
    check(
      q(
        `SELECT min(intro_ready_round) FROM public.duel_players WHERE duel_id = '${roomId}' AND status = 'active'`,
      ) === String(round),
      `round ${round}: both READY taps stored`,
    );
    const reached = await advanceAfter(types.INTRO_MS + 1_000);
    check(reached === `in_progress:${round}:puzzle`, `round ${round}: intro → puzzle (${reached})`);
    const early = await call(duel.revealAnswerFn, { roomId, roundNumber: round }, tok.ali);
    check(early.ok === false, `round ${round}: the answer can't be revealed while the round runs`);
    const wrongRound = await call(
      duel.submitAnswerFn,
      { roomId, roundNumber: round + 1, answer: "", msRemaining: 1000 },
      tok.ali,
    );
    check(wrongRound.ok === false, `round ${round}: an answer for another round is refused`);
    check(
      await rejects(
        call(
          duel.submitAnswerFn,
          { roomId, roundNumber: round, answer: "", msRemaining: 1000 },
          tok.cy,
        ),
        /not part of this room/,
      ),
      `round ${round}: a removed player's answer is refused`,
    );

    // Ali's phone sends the same answer (a good player's real input log) twice at once: a retried send racing the first.
    const pub = JSON.parse(
      // Changed with Joe's approval, 13 Nov 2026: the round's public half from the server's held copy: a new room's public halves are held in duel_secrets until each round is released (Security C1a).
      q(`SELECT (puzzles_public -> ${round - 1})::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`),
    );
    const priv = JSON.parse(
      q(
        `SELECT (puzzles_private -> ${round - 1})::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`,
      ),
    );
    const puzzle = mergePuzzle(pub, priv);
    const ms = Math.floor(puzzleTimeLimitMs(puzzle) / 2);
    const aliAnswer = await botAnswer(puzzle as unknown as Record<string, unknown>);
    const [first, second] = await Promise.all([
      call(
        duel.submitAnswerFn,
        { roomId, roundNumber: round, answer: aliAnswer, msRemaining: ms, inputType: "touch" },
        tok.ali,
      ),
      call(
        duel.submitAnswerFn,
        { roomId, roundNumber: round, answer: aliAnswer, msRemaining: ms, inputType: "touch" },
        tok.ali,
      ),
    ]);
    check(
      first.ok === true && second.ok === true,
      `round ${round}: racing duplicate submits both answer ok`,
    );
    check(
      q(
        `SELECT count(*) FROM public.round_results WHERE duel_id = '${roomId}' AND round_number = ${round} AND player_slot = 1`,
      ) === "1",
      `round ${round}: racing duplicate submits store one row`,
    );
    check(
      phaseOf() === `in_progress:${round}:puzzle`,
      `round ${round}: the round waits for the other active player`,
    );
    const bo = await call(
      duel.submitAnswerFn,
      {
        roomId,
        roundNumber: round,
        answer: "",
        msRemaining: ms,
        inputType: "mouse+keyboard",
        clientVersion: "old-build",
      },
      tok.bo,
    );
    check(bo.ok === true, `round ${round}: the second player's answer is taken`);
    check(
      phaseOf() === `in_progress:${round}:reveal`,
      `round ${round}: the last answer ends the round (reveal)`,
    );
    check(
      q(
        `SELECT count(*) FROM public.room_events WHERE duel_id = '${roomId}' AND round_number = ${round} AND event = 'round_ended' AND reason = 'all_answered'`,
      ) === "1",
      `round ${round}: one round_ended (all_answered) event`,
    );
    const rows = JSON.parse(
      q(
        `SELECT json_agg(r ORDER BY player_slot)::text FROM public.round_results r WHERE duel_id = '${roomId}' AND round_number = ${round}`,
      ),
    ) as {
      player_slot: number;
      score: number;
      is_correct: boolean;
      answer: string | null;
      input_type: string | null;
    }[];
    check(
      rows.length === 2 && rows.map((r) => r.player_slot).join() === "1,2",
      `round ${round}: one result row per active player`,
    );
    // Each stored score is the server's replay of the stored input log, exactly as practice grades it.
    const graded = rows.map((r) => gradeAnswer(puzzle, r.answer ?? "", ms, undefined));
    check(
      rows.every((r, i) => r.score === graded[i]!.score && r.is_correct === graded[i]!.isCorrect),
      `round ${round}: each stored score equals practice's replay of the stored log (${pub.type}: ${rows.map((r) => r.score).join("/")} vs ${graded.map((g) => g.score).join("/")})`,
    );
    if (rows[0]!.score > 0) nonZeroRounds++;
    check(
      rows[0]!.input_type === "touch" && rows[1]!.input_type === "mouse+keyboard",
      `round ${round}: input_type written beside each result (${rows.map((r) => r.input_type).join(", ")})`,
    );
    const late = await call(
      duel.submitAnswerFn,
      { roomId, roundNumber: round, answer: "x", msRemaining: 0 },
      tok.ali,
    );
    check(
      late.ok === true && "alreadySubmitted" in late && late.alreadySubmitted === true,
      `round ${round}: a second answer after storing is "already submitted"`,
    );

    const reveal = await call(duel.revealAnswerFn, { roomId, roundNumber: round }, tok.ali);
    check(reveal.ok === true, `round ${round}: the reveal is served once the round has ended`);
    const reached2 = await advanceAfter(60_000);
    check(
      reached2 === `in_progress:${round}:result`,
      `round ${round}: reveal → result after the reveal's time (${reached2})`,
    );
    await call(duel.continueFn, { roomId, roundNumber: round, phase: "result" }, tok.ali);
    check(
      phaseOf() === `in_progress:${round}:result`,
      `round ${round}: one Continue doesn't move the results on`,
    );
    await call(duel.continueFn, { roomId, roundNumber: round, phase: "result" }, tok.bo);
    const last = round === rounds;
    check(
      phaseOf() === `in_progress:${round}:${last ? "winner_reveal" : "standings"}`,
      `round ${round}: everyone's Continue → ${last ? "winner_reveal" : "standings"} (${phaseOf()})`,
    );
    if (!last) {
      await call(duel.continueFn, { roomId, roundNumber: round, phase: "standings" }, tok.ali);
      await call(duel.continueFn, { roomId, roundNumber: round, phase: "standings" }, tok.bo);
      check(
        phaseOf() === `in_progress:${round + 1}:round_title`,
        `round ${round}: standings → round ${round + 1}'s title (${phaseOf()})`,
      );
      check(
        (await advanceAfter(60_000)) === `in_progress:${round + 1}:intro`,
        `round ${round + 1}: round_title → intro`,
      );
    }
  };

  await section("rounds", async () => {
    for (let round = 1; round <= rounds; round++) await playRound(round);
    check(
      nonZeroRounds >= 1,
      `rounds: the good bot's runs scored above 0 in at least 1 of ${rounds} rounds, so the replay comparison is not all zeros (${nonZeroRounds})`,
    );
    check(
      (await advanceAfter(60_000)) === `finished:${rounds}:winner_reveal`,
      `finish: the winner reveal's time ends the game (${phaseOf()})`,
    );
    check(
      q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${roomId}'`) ===
        String(rounds * 2),
      `finish: ${rounds * 2} results stored (2 players × ${rounds} rounds)`,
    );
    check(
      q(
        `SELECT count(*) FROM public.room_events WHERE duel_id = '${roomId}' AND event = 'game_ended' AND reason = 'completed'`,
      ) === "1",
      "finish: one game_ended (completed) event",
    );
  });

  // The typed data layer (architecture audit B2, src/lib/data): the server functions no other section reaches, each
  // on the finished room (replays, its challenge) or a second room (modes, Finish now, word and move checks).
  await section("data layer coverage", async () => {
    const games = await call(replay.gameReplaysFn, { roomId }, tok.ali);
    check(
      games.ok === true && games.data.length >= 1 && games.data.length <= rounds,
      `replay: a player gets the finished game's replays (${games.ok ? games.data.length : games.message})`,
    );
    const one = await call(replay.roundReplayFn, { roomId, roundNumber: 1 }, tok.bo);
    check(one.ok === true, `replay: a player gets round 1's replay (${one.ok ? "ok" : one.message})`);
    const outside = await call(replay.gameReplaysFn, { roomId }, tok.dee);
    check(outside.ok === false, "replay: a device outside the room gets none");

    const fromRoom = await call(challenge.challengeFromRoomFn, { duelId: roomId }, tok.bo);
    check(
      fromRoom.ok === true && fromRoom.created === true && /^[A-Z0-9]{6}$/.test(fromRoom.code),
      `challenge from room: a player makes the finished game's challenge (${JSON.stringify(fromRoom).slice(0, 160)})`,
    );
    if (fromRoom.ok) {
      check(
        q(`SELECT source || ',' || source_game_index FROM public.challenges WHERE code = '${fromRoom.code}'`) === "room,0",
        "challenge from room: stored with its source room and game",
      );
      check(
        q(`SELECT count(*) || ',' || count(finished_at) FROM public.async_attempts WHERE room_id = '${fromRoom.roomId}'`) === "2,2",
        "challenge from room: both players' results copied as finished attempts",
      );
      check(
        q(`SELECT count(*) FROM public.async_results WHERE room_id = '${fromRoom.roomId}'`) === String(rounds * 2),
        `challenge from room: every stored round copied (${rounds * 2})`,
      );
      const again = await call(challenge.challengeFromRoomFn, { duelId: roomId }, tok.ali);
      check(
        again.ok === true && again.created === false && again.code === fromRoom.code,
        "challenge from room: a second ask gets the same challenge",
      );
      const pings = await call(challenge.challengePingsFn, { roomId: fromRoom.roomId, roundNumber: 1 }, tok.dee);
      check(Array.isArray(pings) && pings.length === 0, "challenge pings: a device without an attempt gets none");
    }
    const outsider = await call(challenge.challengeFromRoomFn, { duelId: roomId }, tok.dee);
    check(outsider.ok === false, "challenge from room: a device outside the room is refused");
    const followup = await call(challenge.challengeFollowupFn, { kind: "room", code: null }, tok.cy);
    check(followup.ok === true, "challenge follow-up: recorded (best effort)");

    // A second room: Cy hosts, Dee joins.
    const second = await call(duel.createRoomFn, { displayName: "Cy" }, tok.cy);
    const joined = await call(duel.joinRoomFn, { roomCode: second.roomCode, displayName: "Dee" }, tok.dee);
    check(joined.ok === true, "second room: Dee joins Cy's room");
    const modesGuest = await call(duel.setRoomModesFn, { roomId: second.roomId, categories: ["word"] }, tok.dee);
    check(modesGuest.ok === false, "modes: a guest can't choose the categories");
    const modes = await call(duel.setRoomModesFn, { roomId: second.roomId, categories: ["word", "logic"] }, tok.cy);
    check(
      modes.ok === true &&
        q(`SELECT selected_categories::text FROM public.duels WHERE id = '${second.roomId}'`) === '["logic", "word"]',
      `modes: the host's categories are stored (${q(`SELECT selected_categories::text FROM public.duels WHERE id = '${second.roomId}'`)})`,
    );
    const started = await call(duel.startRoomFn, { roomId: second.roomId }, tok.cy);
    check(started.ok === true, "second room: started");
    const word = await call(
      duel.checkWordFn,
      { roomId: second.roomId, roundNumber: 1, word: "test", found: [] },
      tok.dee,
    );
    check(word.valid === false && word.reason === "That round is over.", "check word: refused outside the puzzle phase");
    const moves = await call(duel.checkMovesFn, { roomId: second.roomId, roundNumber: 1, moves: "" }, tok.dee);
    check(moves === null, "check moves: nothing outside the puzzle phase");
    const notAlone = await call(duel.finishNowFn, { roomId: second.roomId }, tok.cy);
    check(notAlone.ok === false, "finish now: refused while another player is here");
    await call(duel.leaveRoomFn, { roomId: second.roomId }, tok.dee);
    const finished = await call(duel.finishNowFn, { roomId: second.roomId }, tok.cy);
    check(
      finished.ok === true &&
        q(`SELECT status || ',' || phase FROM public.duels WHERE id = '${second.roomId}'`) === "finished,starting",
      `finish now: the last player here ends the game (${q(`SELECT status || ',' || phase FROM public.duels WHERE id = '${second.roomId}'`)})`,
    );
    check(
      q(`SELECT count(*) FROM public.room_events WHERE duel_id = '${second.roomId}' AND event = 'game_ended' AND reason = 'finish_now'`) === "1",
      "finish now: one game_ended (finish_now) event",
    );

    const shared = await call(
      share.recordShareEventFn,
      { event: "share_tap", duelId: roomId, gameIndex: 0, roomCode, place: 1, players: 2, rounds, method: "copy" },
      tok.ali,
    );
    check(
      shared.ok === true &&
        q(`SELECT count(*) FROM public.share_events WHERE user_id = '${ALI}' AND event = 'share_tap' AND duel_id = '${roomId}'`) === "1",
      "share: a Share tap is recorded",
    );
    const agreed = await call(terms.recordTermsAgreedFn, { version: 1, agreedAt: new Date().toISOString() }, tok.bo);
    check(
      agreed.ok === true && q(`SELECT count(*) FROM public.terms_events WHERE user_id = '${BO}'`) === "1",
      "terms: an agreement is recorded once",
    );
  });

  // The room's results refetch (8 Nov 2026, the performance audit's item 4; api.ts fetchResults): the named
  // columns without the stored answers, then this device's own answers by row id, through a device's own client
  // (RLS and grants apply), give the same rows as select("*") with only the other players' answers left out.
  await section("results refetch", async () => {
    const { ROOM_RESULT_COLUMNS, OwnAnswers } = await import("../src/lib/duel/roomResults");
    const ali = deviceClient(tok.ali);
    const all = await ali.from("round_results").select("*").eq("duel_id", roomId);
    const slim = await ali.from("round_results").select(ROOM_RESULT_COLUMNS).eq("duel_id", roomId);
    check(!all.error && !slim.error, `results refetch: both reads served (${all.error?.message ?? slim.error?.message ?? "ok"})`);
    const full = (all.data ?? []) as Record<string, unknown>[];
    const rows = (slim.data ?? []) as unknown as import("../src/lib/duel/roomResults").RoomResultRow[];
    check(rows.length === full.length && rows.length === rounds * 2, `results refetch: every row (${rows.length} of ${full.length})`);
    check(rows.every((r) => !("answer" in r)), "results refetch: no stored answer in the refetch");
    const own = new OwnAnswers();
    const missing = own.missing(rows, 1);
    check(missing.length === rounds, `results refetch: Ali's own ${rounds} answers asked for (${missing.length})`);
    const mine = await ali.from("round_results").select("id, answer").in("id", missing);
    check(!mine.error && (mine.data ?? []).length === rounds, `results refetch: own answers served by id (${mine.error?.message ?? (mine.data ?? []).length})`);
    own.remember((mine.data ?? []) as { id: string; answer: string | null }[]);
    const attached = own.attach(rows, 1);
    const byId = new Map(full.map((r) => [r["id"] as string, r]));
    const same = attached.every((r) => {
      const f = byId.get(r.id)!;
      const { input_type: _drop, ...rest } = f;
      const expect = { ...rest, answer: r.player_slot === 1 ? f["answer"] : null };
      return JSON.stringify(Object.keys(expect).sort().map((k) => [k, expect[k]])) ===
        JSON.stringify(Object.keys(r).sort().map((k) => [k, (r as Record<string, unknown>)[k]]));
    });
    check(same, "results refetch: the same rows as select(\"*\"), other players' answers null");
    check(own.missing(rows, 1).length === 0, "results refetch: the next refetch asks for no answer again");
    const bytes = (v: unknown) => Buffer.byteLength(JSON.stringify(v));
    console.log(
      `NOTE results refetch: ${rows.length} rows, select("*") ${bytes(full)} bytes, named columns ${bytes(rows)} bytes, own answers once ${bytes(mine.data)} bytes`,
    );
  });

  await section("chat", async () => {
    const outsider = await call(chat.sendRoomMessageFn, { roomId, text: "hello" }, tok.dee);
    check(
      outsider.ok === false && /not in this room/.test(outsider.message),
      "chat: an outsider can't send",
    );
    const typist = befriend(q, BO, q(`SELECT string_agg(user_id::text, ',') FROM public.duel_players WHERE duel_id = '${roomId}'`).split(","));
    const sent = await call(chat.sendRoomMessageFn, { roomId, text: "  good   game  " }, tok.bo);
    check(
      sent.ok === true &&
        q(
          `SELECT text || ',' || sender_name FROM public.room_messages WHERE duel_id = '${roomId}'`,
        ) === "good game,Bo",
      "chat: a player's message is stored, spaces collapsed",
    );
    const fast = await call(chat.sendRoomMessageFn, { roomId, text: "again" }, tok.bo);
    check(
      fast.ok === false && /Slow down/.test(fast.message),
      "chat: a second message straight after is refused",
    );
    typist.undo();
    const messageId = q(`SELECT id FROM public.room_messages WHERE duel_id = '${roomId}' LIMIT 1`);
    const report = await call(chat.reportMessageFn, { roomId, messageId }, tok.ali);
    check(
      report.ok === true &&
        q(
          `SELECT count(*) FROM public.room_reports WHERE message_id = '${messageId}' AND reporter_user_id = '${ALI}'`,
        ) === "1",
      "chat: a member reports a message (read through their own RLS)",
    );
    const foreign = await call(chat.reportMessageFn, { roomId, messageId: uid(777) }, tok.ali);
    check(foreign.ok === false, "chat: a message not in the room can't be reported");
    const muteByGuest = await call(chat.setPlayerMutedFn, { roomId, slot: 1, muted: true }, tok.bo);
    check(
      muteByGuest.ok === false && /Only the host/.test(muteByGuest.message),
      "chat: a non-host can't mute",
    );
    const muted = await call(chat.setPlayerMutedFn, { roomId, slot: 2, muted: true }, tok.ali);
    q(
      `UPDATE public.room_messages SET created_at = created_at - interval '1 minute' WHERE duel_id = '${roomId}'`,
    );
    const silenced = await call(
      chat.sendRoomMessageFn,
      { roomId, text: "can you hear me" },
      tok.bo,
    );
    check(
      muted.ok === true && silenced.ok === false && /muted/.test(silenced.message),
      "chat: the host mutes a player, whose next message is refused",
    );
    const { ROOM_EMOJI } = await import("../src/lib/duel/chatConstants");
    const unknown = await call(chat.allowReactionFn, { roomId, emoji: "not-an-emoji" }, tok.ali);
    check(
      unknown.ok === false && /That reaction doesn.t exist/.test(unknown.message),
      "chat: an unknown reaction is refused",
    );
    // Reaction packs (wave 2 E2): only a catalogue emote code, of a pack the sender has equipped by the server's record.
    const badIds = await Promise.all(
      ["reaction.nope#0", "reaction.banter#9", "https://example.com/a.png", "<img src=x>"].map((emoji) =>
        call(chat.allowReactionFn, { roomId, emoji }, tok.ali),
      ),
    );
    check(
      badIds.every((r) => r.ok === false && /That reaction doesn.t exist/.test(r.message)),
      "chat: an unknown emote id, a URL or markup is refused",
    );
    const unowned = await call(chat.allowReactionFn, { roomId, emoji: "reaction.banter#0" }, tok.ali);
    check(
      unowned.ok === false && /Equip that reaction/.test(unowned.message) &&
        q(`SELECT last_reaction_at IS NULL FROM public.duel_players WHERE duel_id = '${roomId}' AND player_slot = 1`) === "t",
      "chat: an emote of a pack the sender hasn't equipped is refused (and uses no reaction)",
    );
    const allowed = await call(chat.allowReactionFn, { roomId, emoji: ROOM_EMOJI[0] }, tok.ali);
    check(
      allowed.ok === true &&
        allowed.name === "Ali" &&
        q(
          `SELECT last_reaction_at IS NOT NULL FROM public.duel_players WHERE duel_id = '${roomId}' AND player_slot = 1`,
        ) === "t",
      "chat: a reaction is allowed and its time stored",
    );
    const tooSoon = await call(chat.allowReactionFn, { roomId, emoji: ROOM_EMOJI[0] }, tok.ali);
    check(
      tooSoon.ok === false && /One reaction a second/.test(tooSoon.message),
      "chat: a second reaction within the second is refused",
    );
  });

  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 8: one-game challenges).
  // One-game challenges (stage 8 PR 8): any graded result becomes a challenge to play the same deal (here a room round,
  // before Play again clears the room's results); "one-game link" below has a guest open it and play with no sign-up.
  let oneGame: { code: string; roomId: string; score: string } | null = null;
  await section("one-game challenge", async () => {
    const ref = `${roomId}:0:1`;
    const made = await call(challenge.challengeFromResultFn, { kind: "room", ref, displayName: "Ali" }, tok.ali);
    check(
      made.ok === true && made.created === true && /^[A-Z0-9]{6}$/.test(made.code),
      `one-game: a player makes a challenge from their own room round (${JSON.stringify(made).slice(0, 160)})`,
    );
    if (!made.ok) return;
    const stored = q(
      `SELECT c.source || ',' || c.result_kind || ',' || c.round_count || ',' || c.challenger_score FROM public.challenges c WHERE c.code = '${made.code}'`,
    );
    const theirs = q(
      `SELECT r.score FROM public.round_results r JOIN public.duel_players p ON p.duel_id = r.duel_id AND p.player_slot = r.player_slot WHERE r.duel_id = '${roomId}' AND r.round_number = 1 AND p.user_id = '${ALI}'`,
    );
    check(stored === `result,room,1,${theirs}`, `one-game: one round, the challenger's stored score fixed (${stored}; stored ${theirs})`);
    check(
      q(`SELECT count(*) || ',' || count(finished_at) FROM public.async_attempts WHERE room_id = '${made.roomId}'`) === "1,1" &&
        q(`SELECT score FROM public.async_results WHERE room_id = '${made.roomId}'`) === theirs,
      "one-game: the challenger's result copied as their finished attempt, never regraded",
    );
    check(
      q(`SELECT (puzzles_public->0->>'type') = (SELECT round_order->>0 FROM public.duels WHERE id = '${roomId}') FROM public.async_rooms WHERE id = '${made.roomId}'`) === "t",
      "one-game: the same game as the room's round",
    );
    const again = await call(challenge.challengeFromResultFn, { kind: "room", ref, displayName: "Ali" }, tok.ali);
    check(again.ok === true && again.created === false && again.code === made.code, "one-game: a second ask gets the same challenge");
    // The check's other bot sends runs the server replay flags (extra.flagged): never a challenge.
    const flaggedRun = q(
      `SELECT r.extra->>'flagged' FROM public.round_results r JOIN public.duel_players p ON p.duel_id = r.duel_id AND p.player_slot = r.player_slot WHERE r.duel_id = '${roomId}' AND r.round_number = 1 AND p.user_id = '${BO}'`,
    );
    const flagged = await call(challenge.challengeFromResultFn, { kind: "room", ref, displayName: "Bo" }, tok.bo);
    check(flaggedRun !== "true" || flagged.ok === false, "one-game: a run the server flagged is refused");
    const outsider = await call(challenge.challengeFromResultFn, { kind: "room", ref, displayName: "Dee" }, tok.dee);
    check(outsider.ok === false, "one-game: a device outside the room is refused");
    const malformed = await call(challenge.challengeFromResultFn, { kind: "room", ref: "not-a-ref", displayName: "Ali" }, tok.ali);
    check(malformed.ok === false, "one-game: a malformed result is refused");
    oneGame = { code: made.code, roomId: made.roomId, score: theirs };
  });

  await section("play again", async () => {
    const notHost = await call(duel.rematchFn, { roomId }, tok.bo);
    check(notHost.ok === false, "play again: a non-host is refused");
    const again = await call(duel.rematchFn, { roomId }, tok.ali);
    check(
      again.ok === true && again.roomCode === roomCode,
      `play again: the host restarts the same room (${JSON.stringify(again)})`,
    );
    check(
      phaseOf().startsWith("waiting:0"),
      `play again: the room is waiting at round 0 (${phaseOf()})`,
    );
    check(
      q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${roomId}'`) === "0",
      "play again: the room's results are cleared",
    );
    check(
      Number(
        q(
          `SELECT jsonb_array_length(coalesce(tournament_history, '[]'::jsonb)) FROM public.duels WHERE id = '${roomId}'`,
        ),
      ) === 1,
      "play again: the finished game is archived in tournament_history",
    );
    check(
      q(
        `SELECT string_agg(player_slot::text || status, ',' ORDER BY player_slot) FROM public.duel_players WHERE duel_id = '${roomId}'`,
      ) === "1active,2active",
      "play again: both players stay, active",
    );
    check(
      q(
        `SELECT count(*) FROM public.duel_players WHERE duel_id = '${roomId}' AND (submitted_round IS NOT NULL AND submitted_round > 0)`,
      ) === "0",
      "play again: the finished pings are cleared",
    );
    check(
      /rounds:3/.test(
        q(`SELECT selected_categories::text FROM public.duels WHERE id = '${roomId}'`),
      ),
      "play again: the room keeps its settings",
    );
  });

  /* Speed fix 3 (9 Nov 2026): heartbeats go to duel_presence (no realtime) and come back in the reply. */
  await section("heartbeat presence", async () => {
    const seenOf = (user: string) =>
      q(`SELECT last_seen_at FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${user}'`);
    // Security C1b: a player's public id, how the heartbeat's reply keys its times for a phone.
    const seatOf = (user: string) => q(`SELECT public_id FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${user}'`);
    check(
      q(`SELECT count(*) FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'duel_presence'`) === "0" &&
        q(`SELECT count(*) FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'duel_players'`) === "1",
      "presence: duel_presence is not in the realtime publication (duel_players still is)",
    );
    const rowBefore = seenOf(BO);
    const beat = (await call(duel.heartbeatFn, { roomId }, tok.bo)) as { ok: boolean; seen?: Record<string, string> };
    check(
      // Changed with Joe's approval, 13 Nov 2026: the reply is keyed by public id (Security C1b: no account id reaches a phone).
      beat.ok === true && !!beat.seen?.[seatOf(BO)] && !!beat.seen?.[seatOf(ALI)] &&
        q(`SELECT count(*) FROM public.duel_presence WHERE duel_id = '${roomId}' AND user_id = '${BO}'`) === "1",
      "heartbeat: stored in duel_presence; the reply carries the room's last-seen times",
    );
    check(seenOf(BO) === rowBefore, "heartbeat: the player row (realtime-published) is not written");
    const outsider = (await call(duel.heartbeatFn, { roomId }, tok.dee)) as { ok: boolean; seen?: unknown };
    check(
      outsider.ok === true && outsider.seen === undefined &&
        q(`SELECT count(*) FROM public.duel_presence WHERE user_id = '${DEE}'`) === "0",
      "heartbeat: an outsider stores nothing and is told nothing",
    );
    const read = await deviceClient(tok.bo).from("duel_presence").select("*");
    check(!!read.error || (read.data ?? []).length === 0, "presence: a device can't read duel_presence");
    // The stale-host RPC reads the later of the two columns: an old player row with a fresh heartbeat stays open.
    const hostRow = seenOf(ALI);
    q(`UPDATE public.duel_players SET last_seen_at = now() - interval '10 minutes' WHERE duel_id = '${roomId}' AND user_id = '${ALI}'`);
    await call(duel.heartbeatFn, { roomId }, tok.ali);
    check(
      (await call(duel.checkHostPresenceFn, { roomId }, tok.bo)).ok === true && phaseOf().startsWith("waiting"),
      "host presence: a host seen through duel_presence keeps the room open",
    );
    q(`UPDATE public.duel_players SET last_seen_at = '${hostRow}' WHERE duel_id = '${roomId}' AND user_id = '${ALI}'`);
    // Before the migration (no table): the heartbeat writes the player row as it always did.
    q(`ALTER TABLE public.duel_presence RENAME TO duel_presence_off`);
    presence.resetPresenceCache();
    try {
      const old = (await call(duel.heartbeatFn, { roomId }, tok.bo)) as { ok: boolean; seen?: Record<string, string> };
      check(
        // Changed with Joe's approval, 13 Nov 2026: the reply is keyed by public id (Security C1b: no account id reaches a phone).
        old.ok === true && !!old.seen?.[seatOf(BO)] && seenOf(BO) !== rowBefore,
        "heartbeat without duel_presence: the player row is written and the reply carries its times",
      );
      const out = (await call(duel.heartbeatFn, { roomId }, tok.dee)) as { ok: boolean; seen?: unknown };
      check(out.ok === true && out.seen === undefined, "heartbeat without duel_presence: an outsider is told nothing");
    } finally {
      q(`ALTER TABLE public.duel_presence_off RENAME TO duel_presence`);
      presence.resetPresenceCache();
    }
  });

  await section("leave/disband", async () => {
    check((await call(duel.heartbeatFn, { roomId }, tok.bo)).ok === true, "heartbeat: answers ok");
    check(
      (await call(duel.checkHostPresenceFn, { roomId }, tok.bo)).ok === true &&
        phaseOf().startsWith("waiting"),
      "host presence: the stale-host RPC runs and leaves a live host's room open",
    );
    check(
      await rejects(call(duel.checkHostPresenceFn, { roomId }, tok.dee), /not part of this room/),
      "host presence: an outsider is refused",
    );
    const bo = await call(duel.leaveRoomFn, { roomId }, tok.bo);
    check(
      bo.ok === true &&
        q(
          `SELECT status FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${BO}'`,
        ) === "left" &&
        phaseOf().startsWith("waiting"),
      "leave: a guest leaving is stored as left; the room stays open",
    );
    const back = await call(duel.joinRoomFn, { roomCode, displayName: "Bo" }, tok.bo);
    check(
      back.ok === true &&
        q(
          `SELECT status FROM public.duel_players WHERE duel_id = '${roomId}' AND user_id = '${BO}'`,
        ) === "active",
      "leave: a guest who left rejoins the lobby",
    );
    const disbandByGuest = await call(duel.disbandRoomFn, { roomId }, tok.bo);
    check(
      disbandByGuest.ok === false &&
        q(`SELECT disbanded_at IS NULL FROM public.duels WHERE id = '${roomId}'`) === "t",
      "disband: a non-host can't disband",
    );
    const host = await call(duel.leaveRoomFn, { roomId }, tok.ali);
    check(
      host.ok === true &&
        q(
          `SELECT status || ',' || (disbanded_at IS NOT NULL) FROM public.duels WHERE id = '${roomId}'`,
        ) === "finished,true",
      "leave: the host leaving disbands the room",
    );
    const joinDead = await call(duel.joinRoomFn, { roomCode, displayName: "Dee" }, tok.dee);
    check(
      joinDead.ok === false && /disbanded/.test(joinDead.message),
      "join: a disbanded room can't be joined",
    );
    const other = await call(duel.createRoomFn, { displayName: "Bo" }, tok.bo);
    const disbanded = await call(duel.disbandRoomFn, { roomId: other.roomId }, tok.bo);
    check(
      disbanded.ok === true &&
        q(`SELECT disbanded_at IS NOT NULL FROM public.duels WHERE id = '${other.roomId}'`) === "t",
      "disband: the host disbands their room",
    );
  });

  /* ------------------------------------------------- async rooms and the daily */
  /** Plays every round of an async room on `token`'s device with empty answers; the attempt's view at the end. */
  const playAsync = async (asyncRoomId: string, token: string, label: string) => {
    const roomRounds = Number(
      q(`SELECT round_count FROM public.async_rooms WHERE id = '${asyncRoomId}'`),
    );
    for (let round = 1; round <= roomRounds; round++) {
      const started = await call(
        asyncFns.asyncRoundStartFn,
        { roomId: asyncRoomId, roundNumber: round },
        token,
      );
      if (!started.ok) {
        check(false, `${label} round ${round}: start (${JSON.stringify(started).slice(0, 200)})`);
        return null;
      }
      const sent = await call(
        asyncFns.asyncSubmitFn,
        {
          roomId: asyncRoomId,
          roundNumber: round,
          answer: "",
          msRemaining: 1000,
          inputType: "keyboard",
        },
        token,
      );
      if (!sent.ok) {
        check(false, `${label} round ${round}: submit (${JSON.stringify(sent).slice(0, 200)})`);
        return null;
      }
      const reveal = await call(
        asyncFns.asyncRevealFn,
        { roomId: asyncRoomId, roundNumber: round },
        token,
      );
      if (!reveal.ok) {
        check(false, `${label} round ${round}: reveal (${JSON.stringify(reveal).slice(0, 200)})`);
        return null;
      }
    }
    return {
      rounds: roomRounds,
      attempt: await call(asyncFns.asyncAttemptFn, { roomId: asyncRoomId }, token),
    };
  };

  await section("daily", async () => {
    const status = await call(daily.dailyStatusFn, undefined, tok.ali);
    check(
      status.available === true,
      `daily: status is available with the tables applied (${JSON.stringify(status).slice(0, 120)})`,
    );
    const noName = await call(daily.dailyStartFn, { kind: "puzzle", displayName: "  " }, tok.ali);
    check(noName.ok === false, "daily: a blank name is refused");
    const start = await call(daily.dailyStartFn, { kind: "puzzle", displayName: "Ali" }, tok.ali);
    check(
      start.ok === true && start.created === true,
      `daily: the first start deals today's puzzle daily and the attempt (${JSON.stringify(start).slice(0, 160)})`,
    );
    if (!start.ok) return;
    const again = await call(daily.dailyStartFn, { kind: "puzzle", displayName: "Ali" }, tok.ali);
    check(
      again.ok === true && again.roomId === start.roomId && again.created === false,
      "daily: starting again returns the same attempt (one per device)",
    );
    check(
      q(
        `SELECT count(*) FROM public.async_attempts WHERE room_id = '${start.roomId}' AND user_id = '${ALI}'`,
      ) === "1",
      "daily: one attempt row",
    );
    const before = await call(daily.dailyBoardFn, { kind: "puzzle", day: "today" }, tok.bo);
    check(
      Array.isArray(before.rows) && before.rows.length === 0,
      "daily: the board shows nobody before anyone finishes",
    );

    // Async rooms: the daily's rounds go through the async-room calls.
    const notMine = await call(asyncFns.asyncAttemptFn, { roomId: start.roomId }, tok.bo);
    check(notMine.ok === false, "async: a device without an attempt is refused");
    const view = await call(asyncFns.asyncAttemptFn, { roomId: start.roomId }, tok.ali);
    check(view.ok === true, "async: the attempt's view is served");
    const tooFar = await call(
      asyncFns.asyncRoundStartFn,
      { roomId: start.roomId, roundNumber: 3 },
      tok.ali,
    );
    check(tooFar.ok === false, "async: a round can't start before the ones ahead of it");
    const played = await playAsync(start.roomId, tok.ali, "daily");
    if (!played) return;
    check(
      played.attempt.ok === true &&
        q(
          `SELECT finished_at IS NOT NULL FROM public.async_attempts WHERE room_id = '${start.roomId}' AND user_id = '${ALI}'`,
        ) === "t",
      `async: all ${played.rounds} rounds played finish the attempt`,
    );
    check(
      q(
        `SELECT count(*) FROM public.async_results WHERE room_id = '${start.roomId}' AND user_id = '${ALI}'`,
      ) === String(played.rounds),
      "async: one result per round",
    );
    check(
      q(
        `SELECT count(*) FROM public.async_results WHERE room_id = '${start.roomId}' AND input_type = 'keyboard'`,
      ) === String(played.rounds),
      "async: input_type written beside every async result",
    );
    const board = await call(daily.dailyBoardFn, { kind: "puzzle", day: "today" }, tok.ali);
    check(
      Array.isArray(board.rows) && board.rows.length === 1 && board.me !== null,
      `daily: the finished player sees the board with their row (${JSON.stringify(board).slice(0, 160)})`,
    );
  });

  await section("challenge", async () => {
    const status = await call(challenge.challengeStatusFn, undefined, tok.ali);
    check(status.available === true, "challenge: available with the tables applied");
    const made = await call(
      challenge.createChallengeFn,
      { categories: ["word", "number", "pattern"], rounds: 3, displayName: "Ali" },
      tok.ali,
    );
    check(
      made.ok === true,
      `challenge: the creator makes a 3-round challenge (${JSON.stringify(made).slice(0, 200)})`,
    );
    if (!made.ok) return;
    const challengeRoom = made.roomId as string;
    const code = q(`SELECT code FROM public.challenges WHERE room_id = '${challengeRoom}'`);
    check(/^[A-Z0-9]{6}$/.test(code), `challenge: a six-character code is stored (${code})`);
    const mine = await playAsync(challengeRoom, tok.ali, "challenge creator");
    if (!mine) return;
    check(mine.attempt.ok === true, "challenge: the creator plays every round first");
    const info = await call(
      challenge.challengeInfoFn,
      { code: code.toLowerCase(), opened: true },
      tok.bo,
    );
    check(
      info.found === true && info.isCreator === false,
      `challenge: a friend's device opens the link (${JSON.stringify(info).slice(0, 160)})`,
    );
    check(
      q(
        `SELECT count(*) FROM public.challenge_events WHERE code = '${code}' AND event = 'link_opened'`,
      ) === "1",
      "challenge: the link opening is recorded",
    );
    const friend = await call(challenge.startChallengeFn, { code, displayName: "Bo" }, tok.bo);
    check(friend.ok === true && friend.roomId === challengeRoom, "challenge: the friend starts it");
    const roster = await call(challenge.challengeRosterFn, { roomId: challengeRoom }, tok.bo);
    check(roster !== null, "challenge: the friend's roster is served");
    const early = await call(
      challenge.challengeRoundBoardFn,
      { roomId: challengeRoom, roundNumber: 1 },
      tok.bo,
    );
    check(early.ok === false, "challenge: the round board waits for the friend's own result");
    const theirs = await playAsync(challengeRoom, tok.bo, "challenge friend");
    if (!theirs) return;
    const board = await call(
      challenge.challengeRoundBoardFn,
      { roomId: challengeRoom, roundNumber: 1 },
      tok.bo,
    );
    const parsed = board.ok
      ? (JSON.parse(board.json) as { players: unknown[]; results: { round_number: number }[] })
      : null;
    check(
      !!parsed &&
        parsed.players.length === 2 &&
        parsed.results.filter((r) => r.round_number === 1).length === 2,
      `challenge: round 1's board is served once the friend has played it, with both players (${board.ok ? "" : board.message})`,
    );
    const final = await call(challenge.challengeFinalFn, { roomId: challengeRoom }, tok.bo);
    check(final.ok === true, "challenge: the final board is served");
    const outsider = await call(challenge.challengeRosterFn, { roomId: challengeRoom }, tok.dee);
    check(outsider === null, "challenge: a device without an attempt gets no roster");
    const list = await call(challenge.myChallengesFn, { codes: [code] }, tok.ali);
    check(
      Array.isArray(list) ? list.length >= 1 : !!list,
      "challenge: the creator's list includes it",
    );
  });

  // B1 (journeys audit, Dec 2026): a 15–16-letter guest name or username plays the Daily and a challenge link.
  // L15 (load and safety audit, Joe's decision of 11 Dec 2026): the Daily's place line counts accounts only; a guest
  // sees where their own score would sit and is counted for nobody else.
  await section("daily accounts only", async () => {
    const [g1, g2, acc] = [uid(71), uid(72), uid(73)];
    q(`INSERT INTO auth.users (id) VALUES ('${g1}'), ('${g2}'), ('${acc}')`);
    q(`INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number)
         VALUES ('${acc}', 'DailyAccount', 'dailyaccount', 5, '1990-01-01', 99073)`);
    const toks = { g1: userToken(g1), g2: userToken(g2), acc: userToken(acc) };
    let room = "";
    for (const [key, name] of [["g1", "Guest One"], ["g2", "Guest Two"], ["acc", "DailyAccount"]] as const) {
      const started = await call(daily.dailyStartFn, { kind: "arcade", displayName: name }, toks[key]);
      if (!started.ok) return check(false, `daily accounts only: ${key} starts (${JSON.stringify(started).slice(0, 120)})`);
      room = started.roomId;
      if (!(await playAsync(room, toks[key], `daily accounts only ${key}`))) return;
    }
    // Distinct totals: the first guest above the account, the second below.
    q(`UPDATE public.async_attempts SET total_score = CASE user_id WHEN '${g1}' THEN 300 WHEN '${acc}' THEN 200 ELSE 100 END
        WHERE room_id = '${room}' AND user_id IN ('${g1}', '${g2}', '${acc}')`);
    const line = async (key: keyof typeof toks) =>
      (await call(daily.dailyBoardFn, { kind: "arcade", day: "today" }, toks[key])) as { me: { rank: number | null } | null; rows: unknown[] };
    const accLine = await line("acc");
    check(accLine.me?.rank === 1, `daily accounts only: a guest's score above an account's takes no place on its line (${JSON.stringify(accLine.me)})`);
    const g2Line = await line("g2");
    check(g2Line.me?.rank === 2, `daily accounts only: a guest sees where their own score sits among the accounts (${JSON.stringify(g2Line.me)})`);
    const g1Line = await line("g1");
    check(g1Line.me?.rank === 1 && g1Line.rows.length <= 1, `daily accounts only: the higher guest sees its own place, and only its own row (${JSON.stringify(g1Line.me)})`);
  });

  await section("long names", async () => {
    const { GUEST_NAME_MAX } = await import("../src/lib/names/username");
    const { NAME_TOO_LONG_MESSAGE } = await import("../src/lib/duel/asyncRoom.server");
    const bound = q(
      `SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'async_attempts_display_name_check'`,
    );
    check(
      new RegExp(`<= ${GUEST_NAME_MAX}\\)`).test(bound),
      `long names: the attempts table takes GUEST_NAME_MAX (${GUEST_NAME_MAX}) code points (${bound})`,
    );
    q(`INSERT INTO auth.users (id) VALUES ('${uid(41)}'), ('${uid(42)}'), ('${uid(43)}')`);
    const longName = "Radiant Starry61"; // 16, as generatedGuestName() makes
    const eve = userToken(uid(41));
    const daily16 = await call(daily.dailyStartFn, { kind: "puzzle", displayName: longName }, eve);
    check(daily16.ok === true, `long names: a 16-letter guest name starts the Daily (${JSON.stringify(daily16).slice(0, 160)})`);
    check(
      q(`SELECT display_name FROM public.async_attempts WHERE user_id = '${uid(41)}'`) === longName,
      "long names: the Daily stores the whole 16-letter name",
    );
    if (oneGame) {
      const fay = userToken(uid(42));
      const link = await call(challenge.startChallengeFn, { code: (oneGame as { code: string }).code, displayName: "Abcdefghijk02753" }, fay);
      check(link.ok === true, `long names: a 16-letter name starts a challenge link (${JSON.stringify(link).slice(0, 160)})`);
    }
    // A database still on the old 14 check: the refusal is the name's, said plainly, never "Can't reach us".
    q(`ALTER TABLE public.async_attempts DROP CONSTRAINT async_attempts_display_name_check;
       ALTER TABLE public.async_attempts ADD CONSTRAINT async_attempts_display_name_check CHECK (char_length(display_name) BETWEEN 1 AND 14) NOT VALID`);
    try {
      const gus = await call(daily.dailyStartFn, { kind: "puzzle", displayName: longName }, userToken(uid(43)));
      check(
        gus.ok === false && gus.message === NAME_TOO_LONG_MESSAGE,
        `long names: an older table's refusal says the name is too long (${JSON.stringify(gus).slice(0, 160)})`,
      );
    } finally {
      q(`ALTER TABLE public.async_attempts DROP CONSTRAINT async_attempts_display_name_check;
         ALTER TABLE public.async_attempts ADD CONSTRAINT async_attempts_display_name_check CHECK (char_length(display_name) BETWEEN 1 AND ${GUEST_NAME_MAX})`);
    }
  });

  // L6 (load and safety audit, Dec 2026): a ban follows the banned player's network to a fresh guest, for guests only.
  await section("banned network", async () => {
    const { BANNED_MESSAGE, NETWORK_BANNED_MESSAGE } = await import("../src/lib/safety/reports");
    const [banned, fresh, other, account] = [uid(51), uid(52), uid(53), uid(54)];
    q(`INSERT INTO auth.users (id) VALUES ('${banned}'), ('${fresh}'), ('${other}'), ('${account}')`);
    q(`INSERT INTO public.profiles (user_id, username, username_key, colour, date_of_birth, player_number)
         VALUES ('${account}', 'NetAccount', 'netaccount', 3, '1990-01-01', 99051)`);
    q(`INSERT INTO moderation.player_state (user_id, banned_until) VALUES ('${banned}', now() + interval '30 days')`);
    const homeNet = { "cf-connecting-ip": "203.0.113.7" };
    const elsewhere = { "cf-connecting-ip": "198.51.100.9" };
    await rejects(call(duel.createRoomFn, { displayName: "Banned" }, userToken(banned), homeNet), new RegExp(BANNED_MESSAGE.slice(0, 30)));
    const noted = q(`SELECT count(*) || ',' || bool_and(until <= now() + interval '7 days 1 minute') FROM moderation.banned_networks WHERE user_id = '${banned}'`);
    check(noted === "1,true", `banned network: the banned player's network key is noted, for 7 days at most (${noted})`);
    check(
      q(`SELECT network_key::text FROM moderation.banned_networks WHERE user_id = '${banned}'`) === q(`SELECT public.network_key('203.0.113.7')::text`),
      "banned network: the key is the new-guest limit's hashed key, never the address",
    );
    check(
      await rejects(call(duel.createRoomFn, { displayName: "Fresh" }, userToken(fresh), homeNet), new RegExp(NETWORK_BANNED_MESSAGE.slice(0, 30))),
      "banned network: a fresh guest on that network can't make a room",
    );
    const joinRefused = await call(duel.joinRoomFn, { roomCode: "ABCD", displayName: "Fresh" }, userToken(fresh), homeNet);
    check(joinRefused.ok === false && joinRefused.message === NETWORK_BANNED_MESSAGE, "banned network: nor join one");
    if (oneGame) {
      const link = await call(challenge.startChallengeFn, { code: (oneGame as { code: string }).code, displayName: "Fresh" }, userToken(fresh), homeNet);
      check(link.ok === false && link.message === NETWORK_BANNED_MESSAGE, "banned network: nor play a challenge");
    }
    const away = await call(duel.createRoomFn, { displayName: "Other" }, userToken(other), elsewhere);
    check(!!away?.roomCode, "banned network: a guest on another network is unaffected");
    check(
      q(`SELECT public.moderation_network_banned('${account}', public.network_key('203.0.113.7'))`) === "f",
      "banned network: an account on that network is never refused by it",
    );
    q(`SELECT moderation.unban('${banned}')`);
    const after = await call(duel.createRoomFn, { displayName: "Fresh" }, userToken(fresh), homeNet);
    check(!!after?.roomCode, "banned network: an unban lifts it at once");
  });

  // Changed with Joe's approval, 4 Dec 2026 (stage 8 PR 8: one-game challenges).
  await section("one-game link", async () => {
    if (!oneGame) return check(false, "one-game link: no challenge was made from the room round");
    const made = oneGame as { code: string; roomId: string; score: string };
    const theirs = made.score;
    // Cy has no account (an anonymous guest): opens the link, plays at once with a generated name, no sign-up.
    const info = await call(challenge.oneGameInfoFn, { code: made.code, opened: true }, tok.cy);
    check(
      info.found === true && info.state === "play" && info.isCreator === false && String(info.score) === theirs &&
        info.challenger?.name === "Ali",
      `one-game: a guest opens the link (${JSON.stringify(info).slice(0, 200)})`,
    );
    check(
      info.found === true && Object.keys(info).sort().join(",") === "challenger,code,expiresAt,found,isCreator,level,myScore,roomId,score,state,type",
      `one-game: the link sends the game and the score, never the deal (${Object.keys(info).sort().join(",")})`,
    );
    const started = await call(challenge.startChallengeFn, { code: made.code, displayName: "Cy" }, tok.cy);
    check(started.ok === true && started.roomId === made.roomId, "one-game: the guest starts it with no sign-up");
    const played = await playAsync(made.roomId, tok.cy, "one-game guest");
    if (!played) return;
    const done = await call(challenge.oneGameInfoFn, { code: made.code }, tok.cy);
    check(
      done.found === true && done.state === "done" && done.myScore !== null,
      `one-game: the guest's result is stored (${JSON.stringify(done).slice(0, 160)})`,
    );
    const twice = await call(challenge.startChallengeFn, { code: made.code, displayName: "Cy" }, tok.cy);
    check(twice.ok === true && twice.created === false, "one-game: one attempt per device");
    check(
      q(`SELECT count(*) FROM public.async_attempts WHERE room_id = '${made.roomId}' AND user_id = '${CY}'`) === "1",
      "one-game: one attempt row for the guest",
    );

    // Challenge them back: a player's own result on a one-game challenge, as a new challenge. The guest's empty run here
    // is one the server replay flags, so it is refused; the challenger's own copied result makes one.
    const flaggedBack = await call(challenge.challengeFromResultFn, { kind: "challenge", ref: made.roomId, displayName: "Cy" }, tok.cy);
    check(
      q(`SELECT extra->>'flagged' FROM public.async_results WHERE room_id = '${made.roomId}' AND user_id = '${CY}'`) !== "true" || flaggedBack.ok === false,
      "one-game: a flagged run can't be sent back",
    );
    const back = await call(challenge.challengeFromResultFn, { kind: "challenge", ref: made.roomId, displayName: "Ali" }, tok.ali);
    check(back.ok === true && back.created === true && back.code !== made.code, "one-game: a finished player's result on it becomes a new challenge");
    const friendRoom = q(`SELECT room_id FROM public.challenges WHERE source = 'play' LIMIT 1`);
    const notOne = await call(challenge.challengeFromResultFn, { kind: "challenge", ref: friendRoom, displayName: "Bo" }, tok.bo);
    check(notOne.ok === false, "one-game: a friend challenge's set isn't a challenge-back source");

    // A Daily round: only once the day has closed.
    const dailyRoom = q(`SELECT a.room_id FROM public.async_attempts a JOIN public.async_rooms r ON r.id = a.room_id WHERE r.kind = 'daily_puzzle' AND a.user_id = '${ALI}'`);
    const early = await call(challenge.challengeFromResultFn, { kind: "daily", ref: `${dailyRoom}:1`, displayName: "Ali" }, tok.ali);
    check(early.ok === false, "one-game: today's Daily isn't a challenge until the day closes");
    q(`UPDATE public.async_rooms SET opens_at = now() - interval '2 days', closes_at = now() - interval '1 minute' WHERE id = '${dailyRoom}'`);
    const late = await call(challenge.challengeFromResultFn, { kind: "daily", ref: `${dailyRoom}:1`, displayName: "Ali" }, tok.ali);
    check(late.ok === true && late.created === true, `one-game: a closed Daily round becomes a challenge (${JSON.stringify(late).slice(0, 160)})`);
    const notFound = await call(challenge.oneGameInfoFn, { code: q(`SELECT code FROM public.challenges WHERE room_id = '${friendRoom}'`) }, tok.cy);
    check(notFound.found === false, "one-game: a friend challenge's code isn't a one-game link");
  });

  // L9 (load and safety audit, Dec 2026): a practice deal is graded with one answer; a retry of that answer still works.
  await section("practice deal once", async () => {
    const practice = await import("../src/lib/duel/practice.functions");
    const dealt = await call(practice.practiceGenerateFn, { type: "tilegrid" }, tok.dee);
    const first = await call(practice.practiceGradeFn, { puzzle: dealt.puzzle, sealed: dealt.sealed, answer: "", msRemaining: 1_000 }, tok.dee);
    check(typeof first.score === "number", "practice once: the first answer is graded");
    const retry = await call(practice.practiceGradeFn, { puzzle: dealt.puzzle, sealed: dealt.sealed, answer: "", msRemaining: 1_000 }, tok.dee);
    check(retry.score === first.score, "practice once: the same answer again (a retry) is graded as before");
    check(
      await rejects(
        call(practice.practiceGradeFn, { puzzle: dealt.puzzle, sealed: dealt.sealed, answer: "AAAA", msRemaining: 59_000 }, tok.dee),
        new RegExp(practice.PRACTICE_GRADED.slice(0, 20)),
      ),
      "practice once: a different answer on a graded deal is refused (no second try with the solution in hand)",
    );
    const queuedOther = await call(practice.practiceGradeQueuedFn, { puzzle: dealt.puzzle, sealed: dealt.sealed, answer: "AAAA", msRemaining: 59_000 }, tok.dee);
    check(queuedOther.status === "rejected" && queuedOther.reason === "graded", "practice once: nor down the offline queue");
    const queuedSame = await call(practice.practiceGradeQueuedFn, { puzzle: dealt.puzzle, sealed: dealt.sealed, answer: "", msRemaining: 1_000 }, tok.dee);
    check(queuedSame.status === "graded" && queuedSame.score === first.score, "practice once: an offline run sent again is graded as before");
    const other = await call(practice.practiceGradeFn, { puzzle: dealt.puzzle, sealed: dealt.sealed, answer: "", msRemaining: 1_000 }, tok.ali);
    check(other.score === first.score, "practice once: the deal's own answer from another device is still the same grade");
    check(
      q(`SELECT count(*) FROM public.practice_graded_deals`) !== "0" &&
        q(`SELECT bool_and(char_length(deal_key) = 64 AND char_length(answer_key) = 64) FROM public.practice_graded_deals`) === "t",
      "practice once: only digests are kept, never the token or the answer",
    );
    const fresh = await call(practice.practiceGenerateFn, { type: "tilegrid" }, tok.dee);
    const again = await call(practice.practiceGradeFn, { puzzle: fresh.puzzle, sealed: fresh.sealed, answer: "AAAA", msRemaining: 1_000 }, tok.dee);
    check(typeof again.score === "number", "practice once: a new deal is graded with any answer");
  });

  // L11 (load and safety audit, Dec 2026): reads that need no sign-in are counted per network, an IPv6 network is its
  // /64, and reports are counted per network as well as per account.
  await section("network limits", async () => {
    const limits = await import("../src/lib/duel/rateLimit.server");
    const economyFns = await import("../src/lib/economy/economy.functions");
    const fill = async (address: string, limit: { bucket: string; max: number }) =>
      q(`INSERT INTO public.rate_limit_hits (user_id, bucket, window_start, hits)
           VALUES ('${await limits.addressKey(address)}', '${limit.bucket}', now(), ${limit.max})
           ON CONFLICT (user_id, bucket) DO UPDATE SET window_start = now(), hits = ${limit.max}`);
    const from = (address: string) => ({ "cf-connecting-ip": address });
    const asked = (p: Promise<unknown>) => p.then((r) => ({ ok: true as const, r }), (e: Error) => ({ ok: false as const, message: e.message }));

    const fine = await asked(callServerFn(economyFns.getCatalogue, undefined, undefined, from("2001:db8:77:1::5")));
    check(fine.ok && Array.isArray(fine.r) && fine.r.length > 0, "network limits: the catalogue is read within the limit");
    await fill("2001:db8:77:1::5", limits.IP_PUBLIC_READ_LIMIT);
    const sameNet = await asked(callServerFn(economyFns.getCatalogue, undefined, undefined, from("2001:db8:77:1:aaaa:bbbb:cccc:dddd")));
    check(
      !sameNet.ok && sameNet.message === limits.PUBLIC_READ_BUSY,
      `network limits: another address in the same IPv6 /64 is the same network, refused with a retryable message (${JSON.stringify(sameNet).slice(0, 120)})`,
    );
    const nextNet = await asked(callServerFn(economyFns.getCatalogue, undefined, undefined, from("2001:db8:77:2::5")));
    check(nextNet.ok, "network limits: the next /64 is counted on its own");
    const status = await callServerFn(challenge.challengeStatusFn, undefined, undefined, from("2001:db8:77:1::9"));
    check(status.available === false, "network limits: over the limit a status read answers 'not available', as on a failure");
    const noAddress = await asked(call(economyFns.getCatalogue, undefined, undefined));
    check(noAddress.ok, "network limits: a call with no address isn't counted (fails open)");

    // Reports: the account's own limit and the network's.
    const messageId = q(`SELECT id FROM public.room_messages WHERE duel_id = '${roomId}' LIMIT 1`);
    const before = q(`SELECT count(*) FROM public.room_reports WHERE message_id = '${messageId}'`);
    await fill("198.51.100.77", limits.IP_REPORT_LIMIT);
    const busy = await callServerFn(chat.reportMessageFn, { roomId, messageId }, tok.bo, from("198.51.100.77"));
    check(
      busy.ok === false && q(`SELECT count(*) FROM public.room_reports WHERE message_id = '${messageId}'`) === before,
      "network limits: a network past its report limit files nothing, whichever account reports",
    );
    q(`DELETE FROM public.rate_limit_hits WHERE bucket IN ('${limits.IP_PUBLIC_READ_LIMIT.bucket}', '${limits.IP_REPORT_LIMIT.bucket}')`);
  });

  // L12 (load and safety audit, Dec 2026): a failing database or sign-in server is said as retryable, never as final.
  await section("honest errors", async () => {
    const { DB_ERROR_MESSAGE } = await import("../src/lib/duel/dbError");
    const { AUTH_UNAVAILABLE_MESSAGE, authUnavailable } = await import("../src/integrations/supabase/auth-middleware");
    check(
      authUnavailable({ name: "AuthRetryableFetchError", status: 0 }) && authUnavailable({ name: "AuthApiError", status: 503 }) &&
        authUnavailable({ name: "AuthApiError", status: 429 }) && !authUnavailable({ name: "AuthApiError", status: 401 }) &&
        !authUnavailable({ name: "AuthInvalidJwtError", status: 400 }),
      "honest errors: a failing sign-in server is unavailable; a bad token stays invalid",
    );
    const saved = process.env["SUPABASE_URL"];
    process.env["SUPABASE_URL"] = "http://127.0.0.1:9"; // nothing listens: the sign-in check can't be made
    try {
      check(
        await rejects(call(duel.setPlayerLookFn, { roomId, colour: 2 }, tok.ali), new RegExp(AUTH_UNAVAILABLE_MESSAGE.slice(0, 20))),
        "honest errors: an unreachable sign-in server answers 'try again', never 'Invalid token'",
      );
    } finally {
      process.env["SUPABASE_URL"] = saved;
    }
    q(`REVOKE SELECT ON public.duel_players FROM service_role`);
    try {
      check(
        await rejects(call(duel.setPlayerLookFn, { roomId, colour: 2 }, tok.ali), new RegExp(DB_ERROR_MESSAGE.slice(0, 20))),
        "honest errors: a failed read of the room's players is retryable, never 'You are not part of this room'",
      );
      const chatted = await call(chat.sendRoomMessageFn, { roomId, text: "hello" }, tok.ali).then(
        (r: { message?: string }) => r.message ?? "",
        (e: Error) => e.message,
      );
      check(chatted === DB_ERROR_MESSAGE, `honest errors: nor "You're not in this room" from chat (${chatted})`);
    } finally {
      q(`GRANT SELECT ON public.duel_players TO service_role`);
    }
    const back = await call(duel.setPlayerLookFn, { roomId, colour: 2 }, tok.ali).then(() => "ok", (e: Error) => e.message);
    check(!/part of this room|try again|another go/i.test(back), `honest errors: the room works again once the database answers (${back})`);
  });

  /* --------------------------------------------- recordInputType's failures */
  await section("input type", async () => {
    captured.length = 0;
    const none = await recordInputType(
      supabaseAdmin,
      "round_results",
      { duel_id: uid(500) },
      undefined,
    );
    check(
      none.ok === true && none.inputType === null && captured.length === 0,
      "input type: nothing sent stores nothing and logs nothing",
    );
    const missing = await recordInputType(
      supabaseAdmin,
      "round_results",
      { duel_id: uid(500), player_slot: 1, round_number: 1 },
      "touch",
    );
    check(
      missing.ok === false &&
        /no stored result/.test(missing.error) &&
        captured.some((l) => /\[input-type\].*no stored result/.test(l)),
      "input type: an update that matches no result is returned and logged",
    );
    const broken = await recordInputType(
      supabaseAdmin,
      "round_results",
      { no_such_column: 1 },
      "mouse",
    );
    check(
      broken.ok === false &&
        /no_such_column|does not exist/.test(broken.error) &&
        captured.some((l) => /\[input-type\]/.test(l)),
      `input type: a database error is returned and logged (${broken.ok ? "" : broken.error})`,
    );
    const throwing = {
      from: () => {
        throw new Error("client down");
      },
    };
    const thrown = await recordInputType(
      throwing,
      "async_results",
      { attempt_id: uid(1) },
      "keyboard",
    );
    check(
      thrown.ok === false && thrown.error === "client down",
      "input type: a throwing client is returned and logged, never thrown",
    );

    // A database without the column (migration 20261031170000 not applied): the submission still succeeds and stores its
    // result, and the missing column is logged instead of vanishing.
    const room = await call(duel.createRoomFn, { displayName: "Ali" }, tok.ali);
    await call(duel.joinRoomFn, { roomCode: room.roomCode, displayName: "Dee" }, tok.dee);
    await call(
      duel.setRoomSettingsFn,
      { roomId: room.roomId, picks: ["retro"], rounds: 3 },
      tok.ali,
    );
    await call(duel.startRoomFn, { roomId: room.roomId }, tok.ali);
    q(
      `UPDATE public.duels SET phase = 'puzzle', phase_started_at = now() WHERE id = '${room.roomId}'`,
    );
    q(`ALTER TABLE public.round_results RENAME COLUMN input_type TO input_type_moved`);
    captured.length = 0;
    try {
      const sent = await call(
        duel.submitAnswerFn,
        { roomId: room.roomId, roundNumber: 1, answer: "", msRemaining: 1000, inputType: "touch" },
        tok.dee,
      );
      check(
        sent.ok === true &&
          q(`SELECT count(*) FROM public.round_results WHERE duel_id = '${room.roomId}'`) === "1",
        "input type: without the column the answer is still stored",
      );
      check(
        captured.some((l) => /\[input-type\] round_results/.test(l) && /input_type/.test(l)),
        `input type: without the column the failure is logged (${captured.join(" | ").slice(0, 160)})`,
      );
    } finally {
      q(`ALTER TABLE public.round_results RENAME COLUMN input_type_moved TO input_type`);
    }
  });

  /* ---------------------------------------------------- the room TV with no sign-in (8 Dec 2026) */
  await section("room TV without a sign-in", async () => {
    const tv = await import("../src/lib/tv/tv.functions");
    const { tvCodeKey } = await import("../src/lib/duel/rateLimit.server");
    const room = await call(duel.createRoomFn, { displayName: "Ali" }, tok.ali);
    await call(duel.joinRoomFn, { roomCode: room.roomCode, displayName: "Bo" }, tok.bo);
    const made = (await call(tv.tvCodeFn, { roomId: room.roomId }, tok.ali)) as { code: string } | null;
    const code = made?.code ?? "";
    check(/^[A-Z0-9]{6}$/.test(code), `TV: a seated player makes the room's code (${code})`);
    check(
      await rejects(call(tv.tvCodeFn, { roomId: room.roomId }, null), /No authorization header/),
      "TV: making a code is still the phone's, signed in (no token is refused)",
    );
    const watcherOf = () => q(`SELECT coalesce(watcher_user_id::text, '') FROM public.room_tv_codes WHERE code = '${code}'`);
    type Seen = { ok: boolean; roomCode?: string; players?: unknown[]; live?: unknown; reason?: string };
    const bare = (await call(tv.tvViewFn, { code }, null)) as Seen;
    check(
      bare.ok === true && bare.roomCode === room.roomCode && bare.players?.length === 2,
      "TV with no token: reads the room by its code alone",
    );
    check(bare.live === null && watcherOf() === "", "TV with no token: no live topic sent, no watcher noted");
    await call(tv.tvViewFn, { code, sound: true }, null);
    check(q(`SELECT sound_on FROM public.room_tv_codes WHERE code = '${code}'`) === "t", "TV with no token: its sound is noted");
    const signed = (await call(tv.tvViewFn, { code, sound: true }, tok.dee)) as Seen;
    check(signed.ok === true && watcherOf() === DEE, "TV signed in: the device is the watcher, as before (its own id from its token)");
    const forged = `${tok.dee.split(".").slice(0, 2).join(".")}.c2lnbmF0dXJl`;
    for (const [label, bad] of [["a forged token", forged], ["a malformed token", "not-a-jwt"], ["a token for no user", userToken(GHOST)]] as const) {
      const v = (await call(tv.tvViewFn, { code }, bad)) as Seen;
      check(v.ok === true && watcherOf() === DEE, `TV with ${label}: read as no sign-in, never refused, never the watcher`);
    }
    const wrong = (await call(tv.tvViewFn, { code: code === "ABCDEF" ? "ABCDEG" : "ABCDEF" }, null)) as Seen;
    const junk = (await call(tv.tvViewFn, { code: "!!" }, null)) as Seen;
    check(wrong.ok === false && wrong.reason === "code" && junk.ok === false && junk.reason === "code", "TV with no token: a wrong or junk code reads nothing");
    const cards = await call(tv.tvCardsFn, { code }, null);
    check(cards !== null && typeof cards === "object", "TV with no token: the players' cards are read");
    check(JSON.stringify(await call(tv.tvCardsFn, { code: wrong.ok ? "" : "ABCDEF" }, null)) === "{}", "TV with no token: a wrong code reads no cards");
    check((await call(tv.tvReplayFn, { code, round: 1 }, null)) === null, "TV with no token: the replay answers none while the lobby is open, never an error");
    // The per-code limit stands in for the per-device one (the network limit is not in play here: no address).
    const key = await tvCodeKey(code);
    q(
      `INSERT INTO public.rate_limit_hits (user_id, bucket, window_start, hits) VALUES ('${key}', 'tv-code-view', now(), 1500)
       ON CONFLICT (user_id, bucket) DO UPDATE SET window_start = now(), hits = 1500`,
    );
    const full = (await call(tv.tvViewFn, { code }, null)) as Seen;
    const fullSigned = (await call(tv.tvViewFn, { code }, tok.dee)) as Seen;
    check(full.ok === false && full.reason === "busy" && fullSigned.ok === false && fullSigned.reason === "busy", "TV: a code past its per-code limit is busy, signed in or not");
    const other = (await call(tv.tvViewFn, { code: code === "ABCDEF" ? "ABCDEG" : "ABCDEF" }, null)) as Seen;
    check(other.ok === false && other.reason === "code", "TV: another code's limit is its own");
  });

  const unsupported = rest.log.filter((entry) =>
    /server-fn harness: unsupported/.test(entry.error ?? ""),
  );
  check(
    unsupported.length === 0,
    `every query the handlers made is one the stand-in serves (${unsupported
      .map((e) => `${e.method} ${e.path}: ${e.error}`)
      .slice(0, 3)
      .join("; ")})`,
  );
}

restore();
console.log(`server-functions-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log(
  "PASS: the room, chat, daily, async-room and challenge server functions run against every migration, with auth, host rules, RLS and input_type.",
);
