/**
 * What rooms dealt before bans and picks (2 Jan 2027), as digests, for room-draft-check. Recorded on the commit the change was
 * made from (claude/batch-dec30 18fdbb37b) into scripts/fixtures/room-draft-old-deals.json with
 *
 *   bun scripts/room-draft-old-deals.ts --record      (on that commit only: the file is never recorded again)
 *
 * Every call here is one that commit has too: nothing of the new draft is named.
 */
import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

import { setCheckOverride } from "../src/lib/checkOverride";
import { buildRoomPuzzles } from "../src/lib/duel/generate.server";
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
function steadily<T>(build: () => T): T {
  const [random, fill] = [Math.random, crypto.getRandomValues];
  let n = 1;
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
    return steadily(() => buildRoomPuzzles({ seed: d.seed, recent: [], categories: readRoomSettings(tokens).categories, unblockRow: null, recentBankKeys: [], roundOrder: d.types, level: roomLevelOf(d.settings) } as never));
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
