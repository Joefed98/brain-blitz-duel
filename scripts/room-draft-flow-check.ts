/**
 * room-draft-flow-check (2 Jan 2027; docs/stage9-rooms-tournaments/draft.md): bans and picks through the real server functions against a
 * local PostgreSQL 16 with every migration applied (scripts/server-fn-harness.ts, as room-veto-check). The draft's switch is
 * on here by the check-only stand-in, the other room formats off as they ship. It proves:
 * - a room without a draft starts on Prepare to Duel, as today, with the switch on;
 * - a room of two: seven games held and none released, ban, ban, pick, pick in turn, a turn run out filled by the room,
 *   and the close keeping pick, pick, decider with their own held halves, the decider open to both;
 * - a room of five and of sixteen: everyone bans at once (changeable, then locked; only in the window, only a game in the
 *   draft), the reveal, everyone picks at once, the line-up; written once however many phones ask; the rounds that follow
 *   are the ones the rules give from the stored choices and the room's seed, each with its own held halves;
 * - who banned what: no phone can read it, and nothing keeps it once the draft ends;
 * - nobody doing anything, and somebody leaving, still ends in a whole room;
 * - the scouting: an average from three scores up at the room's own level, the same for every phone, never a single score;
 * - Play again opens a new draft.
 *
 * Needs the PostgreSQL 16 binaries (fails on CI without them, a NOTE locally). No browser.
 */
import { setCheckOverride } from "../src/lib/checkOverride";
import { ANON_KEY, callServerFn, installServerFnPlugin, postgresBin, SERVICE_KEY, startLocalDb, startRestServer, userToken, type LocalDb, type RestServer } from "./server-fn-harness";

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
  if (/^\s*(FAIL|NOTE)|^room-draft-flow-check|^PASS/.test(args.map(String).join(" "))) quietLog(...args);
};
console.warn = () => {};
console.error = () => {};

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const PLAYERS = Array.from({ length: 16 }, (_, i) => ({ id: uid(i + 1), name: `Player ${i + 1}`, token: userToken(uid(i + 1)) }));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Two line-ups alike (the database keeps an object's keys in its own order). */
const sameLine = (a: unknown, b: unknown) => {
  const flat = (l: unknown) => (l as { game: string; by: number[]; drawn?: boolean }[]).map((r) => [r.game, r.by, r.drawn === true]);
  return same(flat(a), flat(b));
};

if (!postgresBin()) {
  console.log = quietLog;
  if (process.env["CI"]) {
    console.log("room-draft-flow-check: 0 passed, 1 failed\n  FAIL no PostgreSQL binaries on the CI runner\nFAIL");
    process.exit(1);
  }
  console.log("  NOTE no PostgreSQL binaries found: the draft's flow not run");
  console.log("room-draft-flow-check: skipped locally");
  process.exit(0);
}

let db: LocalDb | null = null;
let rest: RestServer | null = null;
try {
  db = startLocalDb("room-draft-flow-check-");
  check(db.failed === null, `all migrations apply in order${db.failed ? ` (${db.failed.file}: ${db.failed.error})` : ""}`);
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = ANON_KEY;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;
  db.psql(`INSERT INTO auth.users (id) VALUES ${PLAYERS.map((p) => `('${p.id}')`).join(", ")}`);
  await installServerFnPlugin();
  setCheckOverride("__DUELZ_ROOM_DRAFT__", true);
  await run(db, rest);
} catch (err) {
  check(false, `harness: ${err instanceof Error ? (err.stack ?? err.message).split("\n").slice(0, 3).join(" | ") : String(err)}`);
} finally {
  setCheckOverride("__DUELZ_ROOM_DRAFT__", undefined);
  await rest?.stop();
  db?.stop();
}
console.log = quietLog;
console.log(`room-draft-flow-check: ${passes} passed, ${failures.length} failed`);
console.log(failures.length ? "FAIL" : "PASS");
process.exit(failures.length ? 1 : 0);

async function run(db: LocalDb, rest: RestServer): Promise<void> {
  const duel = await import("../src/lib/duel/duel.functions");
  const draft = await import("../src/lib/duel/roomFormats/draft");
  const group = await import("../src/lib/duel/roomFormats/groupDraft");
  const { draftGames, groupBans, groupLineup } = await import("../src/lib/duel/roomFormats/rules");
  const { DUEL_START_MS } = await import("../src/lib/duel/startPresentation");
  const { createClient } = await import("@supabase/supabase-js");
  type Type = import("../src/lib/duel/types").PuzzleType;
  const call = callServerFn;
  const q = (sql: string) => {
    const out = db.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  const device = (token: string) =>
    createClient(rest.url, ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false, storage: undefined } });

  const PICKS = ["word", "pattern", "logic", "retro", "action"];
  const roomOf = async (size: number, settings: Record<string, unknown> | null) => {
    const made = await call(duel.createRoomFn, { displayName: PLAYERS[0]!.name }, PLAYERS[0]!.token);
    for (const p of PLAYERS.slice(1, size)) await call(duel.joinRoomFn, { roomCode: made.roomCode, displayName: p.name }, p.token);
    const id = made.roomId as string;
    if (settings) {
      const set = await call(duel.setRoomSettingsFn, { roomId: id, picks: PICKS, rounds: 6, mode: "classic", extras: ["draft"], ...settings }, PLAYERS[0]!.token);
      check(set.ok === true, `${size} players: the settings are stored (${JSON.stringify(set)})`);
    }
    return id;
  };
  const startRoom = async (id: string) => check((await call(duel.startRoomFn, { roomId: id }, PLAYERS[0]!.token)).ok === true, "the room starts");
  const json = (id: string, column: string) => JSON.parse(q(`SELECT ${column}::text FROM public.duels WHERE id = '${id}'`) || "null");
  const phaseOf = (id: string) => q(`SELECT status || ':' || coalesce(phase, '') FROM public.duels WHERE id = '${id}'`);
  const held = (id: string, half: "public" | "private") => JSON.parse(q(`SELECT puzzles_${half}::text FROM public.duel_secrets WHERE duel_id = '${id}'`)) as { type?: string }[];
  const seedOf = (id: string) => Number(q(`SELECT format_private ->> 'seed' FROM public.duel_secrets WHERE duel_id = '${id}'`));
  const released = (id: string) => Number(q(`SELECT count(*) FROM public.duel_round_puzzles WHERE duel_id = '${id}'`));
  const kept = (id: string) => Number(q(`SELECT count(*) FROM public.room_choices WHERE duel_id = '${id}'`));
  const elapse = (id: string, ms: number) =>
    q(`UPDATE public.duels SET phase_started_at = phase_started_at - interval '${ms} milliseconds', round_started_at = round_started_at - interval '${ms} milliseconds' WHERE id = '${id}'`);
  const advance = (id: string, n = 0) => call(duel.advancePhaseFn, { roomId: id }, PLAYERS[n]!.token);
  const cast = (id: string, n: number, game: string, lock?: boolean) => call(duel.castDraftFn, { roomId: id, game, ...(lock === undefined ? {} : { lock }) }, PLAYERS[n]!.token);
  const slotOf = (id: string, n: number) => Number(q(`SELECT player_slot FROM public.duel_players WHERE duel_id = '${id}' AND user_id = '${PLAYERS[n]!.id}'`));
  const gOf = (id: string) => group.groupDraftOf(json(id, "format_state"))!;
  const dOf = (id: string) => draft.draftStateOf(json(id, "format_state"))!;

  // ── 1. The switch on, a room without a draft: as today.
  {
    const id = await roomOf(3, { extras: [] });
    await startRoom(id);
    check(phaseOf(id) === "in_progress:starting" && json(id, "format_state") === null && json(id, "round_order").length === 6, `no draft: straight to Prepare to Duel (${phaseOf(id)})`);
    const refused = await call(duel.castDraftFn, { roomId: id, game: "sudoku" }, PLAYERS[0]!.token);
    check(refused.ok === false, "no draft: a ban is refused");
  }

  // ── 2. Two players: the signed draft.
  {
    const id = await roomOf(2, {});
    await startRoom(id);
    const s0 = dOf(id);
    check(phaseOf(id) === "in_progress:draft" && s0.rev === 2 && s0.pool.length === 7 && new Set(s0.pool).size === 7, `two: seven different games (${s0.pool})`);
    check(held(id, "public").map((p) => p.type).join() === s0.pool.join() && held(id, "private").length === 7 && released(id) === 0, "two: the seven are built and held, none released");
    const halves = new Map(held(id, "public").map((p, i) => [p.type!, JSON.stringify([p, held(id, "private")[i]])]));
    const nOf = (slot: number) => (slotOf(id, 0) === slot ? 0 : 1);
    const [first, second] = s0.seats.map(nOf) as [number, number];
    check((await cast(id, second, s0.pool[0]!)).ok === false, "two: only the player whose turn it is");
    check((await cast(id, first, s0.pool[0]!)).ok === true && dOf(id).banned.join() === s0.pool[0], "two: a ban lands at once");
    check((await cast(id, second, s0.pool[0]!)).ok === false, "two: a banned game is gone");
    elapse(id, draft.DUEL_TURN_MS);
    await advance(id);
    check(dOf(id).banned.length === 1, "two: a turn has its ten seconds and the grace");
    elapse(id, group.GROUP_CLOSE_AFTER_MS);
    await Promise.all([advance(id, 0), advance(id, 1)]);
    const s2 = dOf(id);
    check(s2.banned.length === 2 && same(s2.filled, [false, true]), `two: a turn run out is the room's, once (${s2.banned}; ${s2.filled})`);
    const open = draft.draftLeft(s2);
    check((await cast(id, first, open[1]!)).ok === true && (await cast(id, second, open[3]!)).ok === true, "two: both pick");
    const s4 = dOf(id);
    const games = draftGames(s4, seedOf(id))!;
    check(phaseOf(id) === "in_progress:draft_reveal" && s4.decider === games[2] && draft.draftLeft(s4).length === 3, `two: the decider is the seed's, of the three left, and shown (${s4.decider})`);
    check(same(json(id, "round_order"), games) && json(id, "round_count") === 3, "two: three open rounds: pick, pick, decider");
    check(held(id, "public").every((p, i) => p.type === games[i] && halves.get(p.type!) === JSON.stringify([p, held(id, "private")[i]])), "two: each round keeps the halves it was built with");
    check(json(id, "format_state").mystery === undefined, "two: no wheel before the decider");
    check((await cast(id, first, open[0]!)).ok === false, "two: no step once it has closed");
    await advance(id);
    check(phaseOf(id) === "in_progress:draft_reveal", "two: the line-up holds");
    elapse(id, draft.DUEL_LINEUP_MS);
    await advance(id, 1);
    check(phaseOf(id) === "in_progress:starting", `two: then Prepare to Duel (${phaseOf(id)})`);
  }

  // ── 3. Five players, everyone choosing; the scouting.
  {
    const id = await roomOf(5, {});
    // Ali has played ten rounds of two games in rooms that are over; Bo only two of one.
    const played = async (n: number, scores: [string, number, string?][]) => {
      const old = uid(900 + n);
      q(`INSERT INTO public.duels (id, room_code, host_user_id, status, round_order, selected_categories) VALUES ('${old}', 'OLD${n}AA', '${PLAYERS[n]!.id}', 'finished', '[]', '["word"]')`);
      q(`INSERT INTO public.duel_players (duel_id, user_id, player_slot, display_name) VALUES ('${old}', '${PLAYERS[n]!.id}', 1, 'P')`);
      for (const [i, [type, score, level]] of scores.entries()) {
        q(`INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle) VALUES ('${old}', 0, ${i + 1}, '${JSON.stringify({ type, ...(level ? { level } : {}) })}')`);
        q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ('${old}', 1, ${i + 1}, ${score}, true, 1)`);
      }
    };
    await startRoom(id);
    const peek = gOf(id).shown;
    q(`DELETE FROM public.duels WHERE id = '${id}'`);
    check(peek.length === 12, `five: twelve games shown (${peek.length})`);
    const { readDraftScout } = await import("../src/lib/data/roomChoices.server");
    const { supabaseAdmin } = await import("../src/integrations/supabase/client.server");
    await played(0, [["sudoku", 100], ["sudoku", 131], ["sudoku", 150], ["matchup", 180, "hard"], ["matchup", 190, "hard"], ["matchup", 200, "hard"], ["fences", 90], ["fences", 91]]);
    const scouted = await readDraftScout(supabaseAdmin as never, { users: [PLAYERS[0]!.id, PLAYERS[1]!.id], games: { sudoku: "normal", matchup: "normal", fences: "normal" }, least: 3, at: new Date().toISOString() });
    check(scouted.error === null && scouted.data.length === 1 && scouted.data[0]!.type === "sudoku" && scouted.data[0]!.user === PLAYERS[0]!.id && scouted.data[0]!.average === 127, `scouting: an average from three scores, at the level played, and nothing from two (${JSON.stringify(scouted)})`);
    const hard = await readDraftScout(supabaseAdmin as never, { users: [PLAYERS[0]!.id], games: { matchup: "hard" }, least: 1, at: new Date().toISOString() });
    check(hard.data[0]?.average === 190, `scouting: another level is its own average (${JSON.stringify(hard.data)})`);
    const one = await readDraftScout(supabaseAdmin as never, { users: [PLAYERS[0]!.id], games: { fences: "normal" }, least: 1, at: new Date().toISOString() });
    check(one.data[0]?.average === 91, `scouting: two scores make an average when asked for fewer (${JSON.stringify(one.data)})`);
    const phoneAsk = await device(PLAYERS[1]!.token).rpc("room_draft_scout" as never, { p_users: [PLAYERS[0]!.id], p_games: { sudoku: "normal" }, p_least: 3, p_now: new Date().toISOString() } as never);
    check(!!phoneAsk.error, "scouting: no phone can ask for it");
  }
  for (const size of [5, 16]) {
    const id = await roomOf(size, size === 16 ? { rounds: 9 } : {});
    // Every game a room could show, so this room's scouting has something to say whatever it deals.
    if (size === 5) {
      const { pickTypes } = await import("../src/lib/duel/roomSettings");
      const types = [...new Set(PICKS.flatMap((p) => pickTypes(p as never)))];
      for (let g = 0; g * 4 < types.length; g++) {
        const old = uid(950 + g);
        const some = types.slice(g * 4, g * 4 + 4);
        const rows = (row: (t: string, round: number, k: number) => string) => some.flatMap((t, i) => [1, 2, 3].map((k) => row(t, i * 3 + k, k))).join(",");
        q(`INSERT INTO public.duels (id, room_code, host_user_id, status, round_order, selected_categories) VALUES ('${old}', 'OLDZ${g}', '${PLAYERS[2]!.id}', 'finished', '[]', '["word"]')`);
        q(`INSERT INTO public.duel_players (duel_id, user_id, player_slot, display_name) VALUES ('${old}', '${PLAYERS[2]!.id}', 1, 'P')`);
        q(`INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle) VALUES ${rows((t, n) => `('${old}', 0, ${n}, '{"type":"${t}"}')`)}`);
        q(`INSERT INTO public.round_results (duel_id, player_slot, round_number, score, is_correct, ms_remaining) VALUES ${rows((_, n, k) => `('${old}', 1, ${n}, ${100 + 10 * k}, true, 1)`)}`);
      }
    }
    const t0 = performance.now();
    await startRoom(id);
    const tookMs = performance.now() - t0;
    check(tookMs < 8_000, `${size}: the deal is quick (${Math.round(tookMs)} ms)`);
    const s0 = gOf(id);
    const seed = seedOf(id);
    const built = held(id, "public").map((p) => p.type!);
    check(phaseOf(id) === "in_progress:draft" && s0.step === "ban" && s0.shown.length === 12 && released(id) === 0, `${size}: opens on twelve games, nothing released`);
    check(built.length === (size === 16 ? 15 : 12) && same(built.slice(0, 12), s0.shown), `${size}: the shown games are held, then the rounds the room draws for itself (${built.length})`);
    const halves = new Map(held(id, "public").map((p, i) => [p.type!, JSON.stringify([p, held(id, "private")[i]])]));
    if (size === 5) {
      const row = s0.scout?.[String(slotOf(id, 2))];
      check(row?.length === 12 && row.every((v) => v === 120), `5: the scouting is stored with the draft, for every phone (${JSON.stringify(row)})`);
      check(s0.scout?.[String(slotOf(id, 1))]?.every((v) => v === null) === true, "5: a new player has no figures");
    }
    // Bans: changeable, then locked.
    check((await cast(id, 0, "nope")).ok === false, `${size}: a game that isn't shown can't be banned`);
    check((await cast(id, 0, s0.shown[5]!)).ok === true && (await cast(id, 0, s0.shown[0]!, true)).ok === true, `${size}: a ban can change until it is locked`);
    check((await cast(id, 0, s0.shown[1]!)).ok === false, `${size}: never after`);
    check(same(gOf(id).in, [slotOf(id, 0)]), `${size}: everyone sees who has locked in`);
    const seen = JSON.stringify((await device(PLAYERS[1]!.token).from("duels").select("format_state").eq("id", id).single()).data);
    check(seen.includes('"in"') && !seen.includes("votes") && !/"ban":/.test(seen), `${size}: and nobody what they chose`);
    const peek = await device(PLAYERS[1]!.token).from("room_choices").select("*").eq("duel_id", id);
    check((peek.data ?? []).length === 0, `${size}: no phone can read the bans`);
    await advance(id);
    check(gOf(id).step === "ban", `${size}: the ban waits for the others`);
    // The rest: five ban three ways, all locked; sixteen leave four to the clock.
    const bans: Type[] = [s0.shown[0]!];
    for (let n = 1; n < (size === 16 ? 12 : size); n++) {
      const game = s0.shown[n % 5]!;
      bans.push(game);
      const r = await cast(id, n, game, size === 5 || n % 2 === 0);
      if (!r.ok) check(false, `${size}: player ${n + 1} bans (${JSON.stringify(r)})`);
    }
    if (size === 16) {
      elapse(id, group.GROUP_BAN_MS + group.GROUP_CLOSE_AFTER_MS);
      check((await cast(id, 14, s0.shown[2]!)).ok === false, "16: a ban after the time is refused");
    }
    await Promise.all(PLAYERS.slice(0, Math.min(size, 6)).map((_, n) => advance(id, n)));
    const s1 = gOf(id);
    const want = groupBans(s0.shown, bans, s0.bans, seed);
    check(s1.step === "out" && same(s1.counts, want.counts) && same(s1.out, want.dropped) && s1.in.length === 0, `${size}: the most-banned go, ties by the room's seed, decided once (${s1.out})`);
    check(s1.out!.length === 3 && !!s1.tie === !!want.tie, `${size}: three games out`);
    check((await cast(id, 2, s0.shown[7]!)).ok === false, `${size}: nothing can be chosen during the reveal`);
    elapse(id, group.groupOutMs(s1));
    await Promise.all([advance(id, 1), advance(id, 2)]);
    check(gOf(id).step === "pick", `${size}: then the picks`);
    check((await cast(id, 0, s1.out![0]!)).ok === false, `${size}: a banned game can't be picked`);
    const open = group.groupOpen(s1);
    const picks: { slot: number; game: Type }[] = [];
    const leaver = size === 5 ? 4 : -1;
    for (let n = 0; n < (size === 16 ? 13 : size); n++) {
      const game = open[(n * n) % 4]!;
      check((await cast(id, n, game, true)).ok === true, `${size}: player ${n + 1} picks`);
      if (n !== leaver) picks.push({ slot: slotOf(id, n), game });
    }
    if (size === 5) await call(duel.leaveRoomFn, { roomId: id }, PLAYERS[leaver]!.token);
    else elapse(id, group.GROUP_PICK_MS + group.GROUP_CLOSE_AFTER_MS);
    await Promise.all(PLAYERS.slice(0, 4).map((_, n) => advance(id, n)));
    const s2 = gOf(id);
    const line = [...built.slice(12).map((game) => ({ game, by: [], drawn: true })), ...groupLineup(open, picks, s0.rounds, seed)];
    check(phaseOf(id) === "in_progress:draft_reveal" && s2.step === "done" && sameLine(s2.lineup, line), `${size}: the line-up is the rules' own from the stored picks and the seed${size === 5 ? ", a leaver's pick gone with them" : ""} (${JSON.stringify(s2.lineup)})`);
    check(same(json(id, "round_order"), line.map((r) => r.game)) && json(id, "round_count") === (size === 16 ? 9 : 6), `${size}: the room plays exactly those rounds`);
    check(held(id, "public").every((p, i) => p.type === line[i]!.game && halves.get(p.type!) === JSON.stringify([p, held(id, "private")[i]])), `${size}: each round keeps the halves it was built with`);
    check(kept(id) === 0, `${size}: who banned and picked what is deleted`);
    check((await cast(id, 0, open[0]!)).ok === false && released(id) === 0, `${size}: closed, and still nothing released`);
    elapse(id, group.groupLineupMs(line.length));
    await advance(id);
    check(phaseOf(id) === "in_progress:starting", `${size}: then Prepare to Duel`);
    elapse(id, DUEL_START_MS + 2_000);
    await advance(id);
    elapse(id, 20_000);
    await advance(id);
    const first = q(`SELECT puzzle ->> 'type' FROM public.duel_round_puzzles WHERE duel_id = '${id}' AND round_number = 1`);
    check(first === line[0]!.game && released(id) === 1, `${size}: round 1 is the line-up's first (${first})`);
  }

  // ── 4. Nobody does anything; the same room again.
  {
    const id = await roomOf(3, { rounds: 3 });
    await startRoom(id);
    const seed = seedOf(id);
    for (const ms of [group.GROUP_BAN_MS + group.GROUP_CLOSE_AFTER_MS, group.groupOutMs({ tie: null } as never), group.GROUP_PICK_MS + group.GROUP_CLOSE_AFTER_MS]) {
      elapse(id, ms);
      await advance(id);
    }
    const s = gOf(id);
    check(s.step === "done" && same(s.out, []) && sameLine(s.lineup, groupLineup(s.shown, [], 3, seed)), `quiet: the seed fills every round (${JSON.stringify(s.lineup)})`);
    q(`UPDATE public.duels SET status = 'finished', phase = 'winner_reveal' WHERE id = '${id}'`);
    const again = await call(duel.rematchFn, { roomId: id }, PLAYERS[0]!.token).catch((e: Error) => ({ ok: false, message: e.message }));
    check(json(id, "format_state") === null && q(`SELECT status FROM public.duels WHERE id = '${id}'`) === "waiting", `again: the lobby forgets the last draft (${JSON.stringify(again)})`);
    await startRoom(id);
    check(gOf(id)?.step === "ban" && seedOf(id) !== seed, "again: a new draft from a new seed");
  }
}
