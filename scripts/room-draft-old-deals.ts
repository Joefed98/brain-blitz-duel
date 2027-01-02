/**
 * What rooms dealt before bans and picks (2 Jan 2027), as digests, for room-bans-check. Recorded on the commit the change was
 * made from (claude/batch-dec30 18fdbb37b) into scripts/fixtures/room-draft-old-deals.json with
 *
 *   bun scripts/room-draft-old-deals.ts --record      (on that commit only: the file is never recorded again)
 *
 * Every call here is one that commit has too: nothing of the new draft is named.
 */
import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

import { setCheckOverride } from "../src/lib/checkOverride";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { buildRoomPuzzles, generatePuzzle } from "../src/lib/duel/generate.server";
import { dealRoomRounds } from "../src/lib/duel/roomDeal";
import { formatStartFor } from "../src/lib/duel/roomFormats/veto.server";
import { readRoomSettings, roomLevelOf } from "../src/lib/duel/roomSettings";

const ALL = ["word", "number", "speed", "attention", "pattern", "logic", "retro", "sports", "cards", "action", "strategy"];
const MIXED = ["word", "pattern", "logic", "retro", "action"];
const PLAIN: [string, string[]][] = [
  ["everything, 6 rounds", [...ALL, "rounds:6"]],
  ["everything, 12 rounds, no Joulz", [...ALL, "rounds:12", "joulz:off"]],
  ["mixed, 5 rounds, hard", [...MIXED, "rounds:5", "level:hard"]],
  ["puzzles, 3 rounds", ["word", "number", "logic", "rounds:3"]],
];
const FORMATS: [string, string[]][] = [
  ["knockout", [...MIXED, "rounds:6", "format:knockout"]],
  ["veto", [...MIXED, "rounds:5", "extra:veto"]],
  ["veto, underdog and mystery", [...ALL, "rounds:6", "extra:veto", "extra:underdog", "extra:mystery"]],
  ["knockout, veto and mystery", [...ALL, "rounds:9", "format:knockout", "extra:veto", "extra:mystery"]],
];
/** The draft as it was: two players only, from six; any other room with it on plays without. */
const DRAFTS: [string, string[]][] = [
  ["draft", [...MIXED, "rounds:6", "extra:draft"]],
  ["draft and veto", [...ALL, "rounds:5", "extra:veto", "extra:draft"]],
];
const SIZES = [2, 3, 7, 16];
const SEEDS = 60;
const seedOf = (i: number) => (Math.imul(i + 1, 0x9e37_79b1) ^ 0x2545_f491) >>> 0;
const digest = (parts: unknown[]) => createHash("sha256").update(JSON.stringify(parts)).digest("hex");

/** A build's own chance numbers (a puzzle's `seed` is a fresh one each time) from a fixed stream, so two builds compare. */
function steadily<T>(build: () => T, from = 0): T {
  const [random, fill] = [Math.random, crypto.getRandomValues];
  let n = (1 + Math.imul(from, 0x6d2b_79f5)) | 0;
  // mulberry32
  const next = () => {
    n = (n + 0x6d2b_79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) >>> 0;
  };
  Math.random = () => next() / 2 ** 32;
  crypto.getRandomValues = ((a: Uint8Array) => {
    for (let i = 0; i < a.length; i++) a[i] = next();
    return a;
  }) as never;
  try {
    return build();
  } finally {
    Math.random = random;
    crypto.getRandomValues = fill;
  }
}

/** What a start deals for these settings: the format's opening, or the room's rounds. */
function dealt(tokens: string[], players: number, i: number) {
  const { settings } = readRoomSettings(tokens);
  const seed = seedOf(i);
  const recent = i % 3 ? [["matchup", "sudoku", "racing"], ["strikeout", "fences"]] : [];
  const start = formatStartFor(settings, { seed, players, slots: Array.from({ length: players }, (_, s) => s + 1), recent: recent as never });
  return { seed, settings, start, types: start ? start.build : dealRoomRounds(settings, { seed, recent: recent as never }).types };
}

/**
 * A build on the stamps dealt when this was recorded. A game with a newer one (2 Jan 2027: High Rise, Grappler, Outpost, Coral Pop,
 * Swerve) is dealt again under its pin from the very chance number it drew in this build: the one that gives its dealt seed. (Pinning
 * the whole build would change other games too: dealEra.ts.) A game that did not come from that number leaves the digest wrong.
 */
const NEWER: Partial<Record<string, DealPin>> = { skyline: "skylinePreThrow", swing: "swingPreForest", outpost: "outpostPreValleys", bubble: "bubblePreShots", swerve: "swervePreSight" };
type Dealt = { type: string; seed?: number };
function asRecorded<B extends { puzzles: Dealt[] }>(build: () => B): B {
  const now = steadily(() => withDealOptions({ pins: ["preLevelPace"] }, build));
  let from = 0;
  for (const [i, p] of now.puzzles.entries()) {
    const pin = NEWER[p.type];
    if (!pin) continue;
    const deal = () => generatePuzzle(p.type as never) as Dealt;
    while (from < 100_000 && steadily(() => withDealOptions({ pins: ["preLevelPace"] }, deal), from).seed !== p.seed) from++;
    const { seed, ...then } = steadily(() => withDealOptions({ pins: [pin, "preLevelPace"] }, deal), from) as Dealt & Record<string, unknown>;
    const stamp = Object.keys(then).find((k) => k.endsWith("Rev") && k in p && k !== "puzzleScoreRev")!;
    now.puzzles[i] = Object.fromEntries(Object.entries(p).map(([k, v]) => [k, k === "seed" ? seed : k === stamp ? then[k] : v])) as never;
  }
  return now;
}

/** Digests of every old kind of room: `formats` with the formats switched on, `drafts` the draft before this one. */
export function oldRoomDeals(
  which: "plain" | "formats" | "drafts",
  /** Round the choice of games alone (the check pins the era there: pinning any era turns other games' newest deals off too). */
  around: <T>(choose: () => T) => T = (choose) => choose(),
): Record<string, string> {
  const out: Record<string, string> = {};
  setCheckOverride("__DUELZ_ROOM_FORMATS__", which !== "plain");
  for (const [name, tokens] of which === "plain" ? PLAIN : which === "formats" ? FORMATS : DRAFTS)
    for (const players of SIZES) {
      const rows = Array.from({ length: SEEDS }, (_, i) => {
        const d = around(() => dealt(tokens, players, i));
        return [d.types, d.start];
      });
      out[`${which}: ${name}, ${players} players`] = digest(rows);
    }
  // Whole rounds, built (their puzzles, stamps and all), for a few seeds.
  const [name, tokens] = which === "plain" ? PLAIN[0]! : which === "formats" ? FORMATS[2]! : DRAFTS[0]!;
  const built = [0, 1, 2].map((i) => {
    const d = around(() => dealt(tokens, 2, i));
    return asRecorded(() => buildRoomPuzzles({ seed: d.seed, recent: [], categories: readRoomSettings(tokens).categories, unblockRow: null, recentBankKeys: [], roundOrder: d.types, level: roomLevelOf(d.settings) } as never));
  });
  out[`${which}: ${name}, the puzzles built`] = digest(built);
  setCheckOverride("__DUELZ_ROOM_FORMATS__", undefined);
  return out;
}

if (import.meta.main && process.argv.includes("--record")) {
  const file = "scripts/fixtures/room-draft-old-deals.json";
  if (existsSync(file)) throw new Error(`${file} is recorded already, from the code before bans and picks`);
  writeFileSync(file, `${JSON.stringify({ ...oldRoomDeals("plain"), ...oldRoomDeals("formats"), ...oldRoomDeals("drafts") }, null, 2)}\n`);
  console.log(`recorded ${file}`);
}
