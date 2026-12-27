/**
 * live-off-compare (docs/live/audit-fixes-dec26.md "Switched off"): with every live switch off the app does what it did before the
 * live work. The same rooms and the same random results are put through this tree and through the commit it was built on, and
 * whatever either answers has to be the same, character for character. A tool, not a check: it needs the older commit.
 *
 *   bun scripts/live-off-compare.ts [commit]
 *
 * What is compared: every game's dealt puzzle on two fixed seeds; standings, places, points, winners, scenes, pips and the TV's view
 * over random older and placing-rule rooms; rated winners, clinches and group placings over random games; and whole rooms (Total
 * score, Placings and Knockout, two to five players) played to the end through the real server functions on a local PostgreSQL,
 * with what the database holds and what the TV and the phones are answered at every step.
 *
 * It makes the older tree as a git worktree in the system's temporary folder and takes it away again. Needs node_modules here.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = join(import.meta.dir, "..");
const BASE = "580bb7eef";

if (process.argv[2] === "--record") await record(process.argv[3]!);
else await compare(process.argv[2] ?? BASE);
process.exit(0);

async function compare(commit: string): Promise<void> {
  const dir = mkdtempSync(join(tmpdir(), "live-off-"));
  const old = join(dir, "tree");
  const git = (...args: string[]) => {
    const r = spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
    if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  };
  git("worktree", "add", "--detach", old, commit);
  let same = true;
  try {
    symlinkSync(join(ROOT, "node_modules"), join(old, "node_modules"));
    copyFileSync(import.meta.path, join(old, "scripts/live-off-compare.ts"));
    const out = ["now", "before"].map((n) => join(dir, `${n}.json`));
    await Promise.all([ROOT, old].map(async (cwd, i) => {
      const p = Bun.spawn(["bun", "scripts/live-off-compare.ts", "--record", out[i]!], { cwd, stdout: "inherit", stderr: "inherit" });
      if ((await p.exited) !== 0) throw new Error(`recording failed in ${cwd}`);
    }));
    const [now, before] = out.map((f) => JSON.parse(readFileSync(f, "utf8")) as Record<string, string[]>);
    for (const k of new Set([...Object.keys(now!), ...Object.keys(before!)])) {
      const [a = [], b = []] = [now![k], before![k]];
      const at = a.findIndex((line, i) => line !== b[i]);
      const ok = a.length === b.length && at < 0 && a.length > 0;
      same &&= ok;
      const hash = createHash("sha256").update(a.join("\n")).digest("hex").slice(0, 12);
      console.log(`  ${ok ? "same" : "DIFFERENT"}  ${k}: ${a.length} answers, ${a.join("").length} characters, ${hash}`);
      if (!ok) console.log(`    now:    ${(a[at] ?? "").slice(0, 600)}\n    before: ${(b[at] ?? "").slice(0, 600)}`);
    }
  } finally {
    git("worktree", "remove", "--force", old);
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`live-off-compare: ${same ? `PASS, switched off this tree answers as ${commit} does` : "FAIL"}`);
  if (!same) process.exit(1);
}

/** The same thing without what is never the same twice: ids, codes and the time. */
function plain(value: unknown): string {
  const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
  return JSON.stringify(value, (k, v) => {
    if (/(_at|Ms|At)$|^(id|room_code|roomCode|code|topic)$/.test(k) && k !== "timeLimitMs") return v === null ? null : "*";
    if (v instanceof Map) return [...v];
    if (typeof v === "string") return v.replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d[.\d]*(\+00(:00)?|Z)?/g, "T");
    return v;
  })?.replace(uuid, "U");
}

async function record(file: string): Promise<void> {
  const out: Record<string, string[]> = {};
  const add = (kind: string, value: unknown): void => void (out[kind] ??= []).push(plain(value) ?? "undefined");
  const { rng, playerRow, resultRow, roomRow } = await import("./place-rule-legacy");
  const { generatePuzzle } = await import("../src/lib/duel/generate.server");
  const { withSeededRandom } = await import("../src/lib/duel/random");
  const { GAME_DISPLAY_NAMES } = await import("../src/lib/duel/gameNames");
  const { stampPlaceRev, stampPlaceSeats } = (await import("../src/lib/duel/placeRule")) as unknown as { stampPlaceRev(p: unknown): never; stampPlaceSeats(p: unknown, seats: number): never };
  const { standings, duelOutcome, duelPlacings, roundBreakdown, duelRoundPlaces } = await import("../src/lib/duel/scoring");
  const { roundTopSlots, survivalRank, roundAhead } = await import("../src/lib/duel/roundRank");
  const { roundPlaces } = await import("../src/lib/duel/tieDisplay");
  const { roomTieRounds } = await import("../src/lib/duel/tieBreak");
  const { winnerScene } = await import("../src/lib/duel/winnerScene");
  const { buildTvView } = await import("../src/lib/tv/tv.server");
  const { gamePlaces, gameWinner, matchClinched, matchOutcome } = await import("../src/lib/rated/matchmaking");
  const { gamePlacings } = await import("../src/lib/rated/multi/rules");

  /* The deals. */
  const types = Object.keys(GAME_DISPLAY_NAMES).sort();
  for (const type of types) for (const seed of [11, 12]) {
    let dealt: unknown;
    try {
      dealt = await withSeededRandom(seed, () => generatePuzzle(type as never));
    } catch (e) {
      dealt = `threw ${(e as Error).message}`;
    }
    add("the deals", [type, dealt]);
  }

  /* Random rooms and rated games, whose results say nothing of a live match. */
  for (let n = 1; n <= 1_500; n++) {
    const r = rng(n * 31 + 7);
    const [size, rounds] = [r.pick([2, 2, 3, 4, 8, 16]), r.pick([1, 3, 6])];
    const rule = r.int(3);
    const puzzles = Array.from({ length: rounds }, () => {
      const p = { type: r.pick(["sudoku", "wordhunt", "snake", "hover", "racing", "storm", "slipstream"]), seed: r.int(1e6), timeLimitMs: 90_000, tieRev: 1 };
      return rule === 0 ? p : rule === 1 ? stampPlaceRev(p) : stampPlaceSeats(p, size);
    }) as never[];
    const players = Array.from({ length: size }, (_, i) => playerRow(i + 1));
    const results = puzzles.flatMap((_, i) => players.flatMap((p) => {
      if (r.int(12) === 0) return [];
      const score = r.pick([0, 0, 90, 120, 150, 200, 200, r.int(201)]);
      const extra = r.pick<Record<string, unknown> | null>([null, null, { finishTick: r.int(5000) }, { stormRev: 2, survived: r.pick([900, 5400, r.int(5401)]) }, { place: 1 + r.int(8), finishTick: r.int(5000) }, { placeFact: { ms: r.int(9_000), done: r.int(2) === 1 } }]);
      return [resultRow(p.player_slot, i + 1, score, r.pick([0, 20_000, 40_000, r.int(90_000)]), extra)];
    }));
    const tie = roomTieRounds(puzzles);
    for (const mode of ["total", "placings"] as const) {
      const table = standings(players, results, rounds, undefined, tie, mode);
      add("standings and places", [table, roundTopSlots(table as never), roundPlaces(table, new Map())]);
      add("two-player results", [duelOutcome(results, 1, 2, tie, mode, rounds), duelPlacings(results, 1, 2, rounds), roundBreakdown(results, 1, 2, rounds), duelRoundPlaces(results, 1, 2, 1, tie)]);
      add("the winner's scene", winnerScene(players, results, rounds, mode));
      for (const [status, phase] of [["finished", "result"], ["in_progress", "reveal"], ["in_progress", "puzzle"]] as const)
        add("the TV's view", buildTvView(roomRow({ status, phase, round_count: rounds, current_round: rounds, puzzles_public: puzzles, scoring_mode: mode }), players, results, 1_001_000));
    }
    const rows = results.filter((x) => x.round_number === 1).map((x) => ({ score: x.score, survived: survivalRank(x as never) }));
    const ahead = roundAhead(rows as never);
    add("who is ahead in a round", rows.map((a) => rows.map((b) => Math.sign(ahead(a as never, b as never)))));
    const pairs = Array.from({ length: rounds }, (_, i) => [1, 2].map((slot) => results.find((x) => x.player_slot === slot && x.round_number === i + 1)));
    const games = pairs.map(([a, b]) => ({ a: a?.score ?? 0, b: b?.score ?? 0, aTimeMs: r.int(9_000), bTimeMs: r.int(9_000), ...gamePlaces(a?.extra, b?.extra) }));
    add("rated matches", [games.map(gameWinner), matchOutcome(games), matchClinched(games, 3), matchClinched(games, 5)]);
    add("rated groups", gamePlacings(4, ["a", "b", "c", "d"], ["a", "b", "c", "d"].map((seatId) => ({ seatId, score: r.pick([0, 90, 150, 200, r.int(201)]) }))));
  }

  /* Whole rooms, through the server functions. */
  const { advanceAfter, phaseOf, roomCheck, uid, withRoomHarness } = await import("./room-checks-lib");
  const log = process.stdout.write.bind(process.stdout);
  const t = roomCheck("live-off-compare", "");
  const problems: string[] = [];
  const users = Array.from({ length: 5 }, (_, i) => uid(i + 1));
  await withRoomHarness({ ...t, check: (ok, label) => void (ok || problems.push(label)) }, "live-off", users, async (h) => {
    const { tvCodeFn, tvViewFn } = await import("../src/lib/tv/tv.functions");
    const rows = (sql: string): unknown => JSON.parse(h.q(`SELECT coalesce(json_agg(t), '[]') FROM (${sql}) t`));
    const plans = [
      { name: "two, Total score", size: 2, scoring: "total", rule: 0 }, { name: "two, Placings", size: 2, scoring: "placings", rule: 2 }, { name: "four, Total score", size: 4, scoring: "total", rule: 2 },
      { name: "four, Placings", size: 4, scoring: "placings", rule: 2 }, { name: "four, the older placing rule", size: 4, scoring: "placings", rule: 1 }, { name: "five, Knockout", size: 5, scoring: "total", rule: 2, mode: "knockout" },
    ];
    for (const [n, { name, size, scoring, rule, mode }] of plans.entries()) {
      const kind = `a room of ${name}`;
      const r = rng(900 + n);
      const [host, ...guests] = users.slice(0, size) as [string, ...string[]];
      const { roomId, roomCode } = (await h.call(h.duel.createRoomFn, { displayName: "P1" }, h.token(host))) as { roomId: string; roomCode: string };
      for (const [i, g] of guests.entries()) await h.call(h.duel.joinRoomFn, { roomCode, displayName: `P${i + 2}`, via: "code" }, h.token(g));
      add(kind, await h.call(h.duel.setRoomSettingsFn, { roomId, picks: ["retro"], rounds: 4, scoring, ...(mode ? { mode, extras: [] } : {}) }, h.token(host)));
      add(kind, await h.call(h.duel.roomPreviewFn, { roomCode }, h.token(guests[0]!)));
      const tv = (await h.call(tvCodeFn, { roomId }, h.token(host))) as { code?: string };
      add(kind, await h.call(h.duel.startRoomFn, { roomId }, h.token(host)));
      if (/"(live|crowd)Field"/.test(h.q(`SELECT puzzles_public::text FROM public.duel_secrets WHERE duel_id = '${roomId}'`))) problems.push(`${name}: a live round was dealt`);
      // The room's own deal is random: the same fixed rounds take its place in both trees.
      const count = Number(h.q(`SELECT round_count FROM public.duels WHERE id = '${roomId}'`));
      const fixed = Array.from({ length: count }, (_, i) => {
        const p = { type: "breaker", seed: 100 + i, timeLimitMs: 60_000, tieRev: 1 };
        return rule === 0 ? p : rule === 1 ? stampPlaceRev(p) : stampPlaceSeats(p, size);
      });
      h.q(`UPDATE public.duels SET round_order = '${JSON.stringify(fixed.map((p) => (p as { type: string }).type))}'::jsonb WHERE id = '${roomId}'; UPDATE public.duel_secrets SET puzzles_public = $J$${JSON.stringify(fixed)}$J$::jsonb, puzzles_private = '${JSON.stringify(fixed.map(() => ({})))}'::jsonb WHERE duel_id = '${roomId}'`);
      const played = new Set<string>();
      for (let step = 0; step < 60; step++) {
        const at = phaseOf(h, roomId);
        const [status, round, phase] = at.split(":") as [string, string, string];
        if (phase === "puzzle" && !played.has(round)) {
          played.add(round);
          for (const u of users.slice(0, size)) add(kind, await h.call(h.duel.submitAnswerFn, { roomId, roundNumber: Number(round), answer: "", msRemaining: 30_000 }, h.token(u)));
          // No two alike in a knockout: a level one there goes to the room's own draw, which its random id decides.
          const pool = [200, 170, 150, 120, 90, 40, 0].sort(() => r.int(2) - 0.5);
          for (let slot = 1; slot <= size; slot++)
            h.q(`UPDATE public.round_results SET score = ${mode ? pool[slot]! : r.pick([200, 200, 150, 90, 0])}, ms_remaining = ${r.pick([10_000, 20_000, 30_000])} WHERE duel_id = '${roomId}' AND round_number = ${round} AND player_slot = ${slot}`);
        }
        add(kind, at);
        for (const table of ["duels WHERE id", "duel_players WHERE duel_id", "round_results WHERE duel_id"]) add(kind, rows(`SELECT * FROM public.${table} = '${roomId}' ORDER BY ${table.startsWith("duels") ? "1" : table.startsWith("duel_players") ? "player_slot" : "round_number, player_slot"}`));
        add(kind, await h.call(tvViewFn, { code: tv.code }, h.token(host)));
        add(kind, await h.call(h.duel.heartbeatFn, { roomId }, h.token(guests[0]!)));
        if (status === "finished") break;
        await advanceAfter(h, roomId, host, 400_000);
      }
      if (phaseOf(h, roomId).split(":")[0] !== "finished") problems.push(`${name}: never finished (${phaseOf(h, roomId)})`);
      add(kind, await h.call(h.duel.rematchFn, { roomId }, h.token(host)));
      add(kind, phaseOf(h, roomId).split(":")[0]);
    }
  });
  if (problems.length) {
    log(`  ${problems.join("\n  ")}\n`);
    process.exit(1);
  }
  writeFileSync(file, JSON.stringify(out));
}
