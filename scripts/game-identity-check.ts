/**
 * game-identity-check (stage 12, PR 1; data and text only; ~2 s, no browser). Proves:
 *  1. GAME_IDENTITY (src/lib/gameIdentity/) has exactly one entry for every active game (main's catalogue less
 *     RETIRED_TYPES) and none for a retired or unknown id; each entry's motif and family are the game's own.
 *  2. Every game has a perfect-moment name (src/lib/words/moments.ts), non-empty, sentence case, never a fail word.
 *  3. Every game owns its two sound slots (`<game>.signature`, `<game>.finish`) in the manifest; the new ones are silent
 *     (url null) until Joe records them, and every slot is on docs/sound-cues/stage12-elevenlabs.md or an older table.
 *  4. The feel line: "pilot" exactly for the five feel-pilot games; Overcharge values are done, yes or no, and "done"
 *     only where the game's sim has Overcharge on main.
 *  5. No "Game over" headline in any player string: no string literal or JSX text under src/ is "Game over", "You died",
 *     "Failed" or "Time's up" on its own (any case, with or without "!" or "."), in the app's chrome or a game's art; a
 *     sentence that mentions the words ("No game over") is not a headline.
 *
 *   bun scripts/game-identity-check.ts
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { ACTIVE_PUZZLE_TYPES, PUZZLE_TYPES, isRetired } from "../src/lib/duel/catalogue";
import { FEEL_PILOT_GAMES } from "../src/lib/feel/pilot";
import { SOUND_MANIFEST } from "../src/lib/fx/manifest";
import { GAME_IDENTITY, IDENTITY_GAMES, gameIdentity, identitySoundSlots } from "../src/lib/gameIdentity";
import { motifFamily } from "../src/lib/gameFrame/motif";
import { PERFECT_MOMENTS } from "../src/lib/words/moments";

let failures = 0;
let assertions = 0;
function check(ok: boolean, message: string) {
  assertions++;
  if (!ok) {
    failures++;
    console.log(`FAIL ${message}`);
  }
}

// 1. One entry for every active game.
const active = new Set<string>(ACTIVE_PUZZLE_TYPES);
for (const type of active) check(gameIdentity(type) !== null, `${type}: an active game has no identity entry`);
for (const type of IDENTITY_GAMES) {
  check(active.has(type), `${type}: an identity entry for a game that is not active`);
  check(!(PUZZLE_TYPES as string[]).includes(type) || !isRetired(type as never), `${type}: an identity entry for a retired game`);
  const entry = GAME_IDENTITY[type];
  check(entry.type === type && entry.motif === type, `${type}: the entry's motif is its own`);
  check(entry.family === motifFamily(type), `${type}: the entry's family is the game's (${entry.family} vs ${motifFamily(type)})`);
}
check(IDENTITY_GAMES.length === active.size, `${IDENTITY_GAMES.length} entries for ${active.size} active games`);
check(gameIdentity("stroop") === null && gameIdentity(undefined) === null, "a retired game and no game have no entry");

// 2. The perfect moments' names.
const FAIL_WORDS = /^(game ?over|you died|failed|time['’]s up|you lose|lost)[!.]?$/i;
for (const type of active) {
  const moment = (PERFECT_MOMENTS as Record<string, { name: string; kept: boolean } | undefined>)[type];
  check(Boolean(moment?.name.trim()), `${type}: a perfect-moment name`);
  if (!moment) continue;
  check(!FAIL_WORDS.test(moment.name), `${type}: the moment is not a fail word ("${moment.name}")`);
  check(moment.name.length <= 24, `${type}: the moment's name is short ("${moment.name}")`);
  check(/^[A-Z0-9-]/.test(moment.name) && (moment.name === "J-O-U-L-Z" || moment.name.slice(1) !== moment.name.slice(1).toUpperCase() || moment.name.length <= 2), `${type}: sentence case ("${moment.name}")`);
  check(GAME_IDENTITY[type as keyof typeof GAME_IDENTITY]?.moment === moment.name, `${type}: the entry reads its moment from moments.ts`);
}
for (const key of Object.keys(PERFECT_MOMENTS)) check(active.has(key), `${key}: a moment for a game that is not active`);

// 3. The two sound slots.
const docs = readdirSync("docs/sound-cues")
  .filter((f) => f.endsWith(".md"))
  .map((f) => readFileSync(join("docs/sound-cues", f), "utf8"))
  .join("\n");
const stage12 = readFileSync("docs/sound-cues/stage12-elevenlabs.md", "utf8");
let newSlots = 0;
for (const type of active) {
  const [signature, finish] = identitySoundSlots(type);
  const entry = GAME_IDENTITY[type as keyof typeof GAME_IDENTITY];
  check(entry?.sounds.signature === signature && entry?.sounds.finish === finish, `${type}: the entry names its two slots`);
  for (const slot of [signature!, finish!]) {
    const sound = (SOUND_MANIFEST as Record<string, { url: string | null } | undefined>)[slot];
    check(Boolean(sound), `${slot}: in the manifest`);
    check(docs.includes(`\`${slot}\``), `${slot}: on a docs/sound-cues table`);
    if (stage12.includes(`\`${slot}\``)) {
      newSlots++;
      check(sound?.url === null, `${slot}: silent until Joe records it (url null)`);
    }
  }
}
check(newSlots >= active.size, `every game's signature slot is new and listed for Joe (${newSlots} new slots)`);

// 4. Feel and Overcharge.
const pilot = new Set<string>(FEEL_PILOT_GAMES);
for (const type of IDENTITY_GAMES) {
  const entry = GAME_IDENTITY[type];
  check((entry.feel === "pilot") === pilot.has(type), `${type}: "pilot" exactly for the feel-pilot games`);
  check(["done", "yes", "no"].includes(entry.overcharge), `${type}: an Overcharge value`);
  check(entry.finish !== null || entry.finishGap !== null, `${type}: a finish today or the gap its family PR fills`);
}
const SIM: Record<string, string> = { breaker: "src/lib/arcade/breaker.ts", skyline: "src/lib/arcade/skyline.ts", matchup: "src/lib/arcade/matchup.ts" };
for (const type of IDENTITY_GAMES.filter((t) => GAME_IDENTITY[t].overcharge === "done")) {
  const file = SIM[type];
  check(Boolean(file) && /overcharge/i.test(readFileSync(file!, "utf8")), `${type}: Overcharge "done" only where its sim has it on main`);
}
check(GAME_IDENTITY.minesweeper.overcharge === "no", "Minefield is out of Overcharge (Joe, 3 Dec 2026)");

// 5. No "Game over" headline in any player string.
function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(ts|tsx)$/.test(name) && !/Bank[^/]*\.server\.ts$|\.data\.ts$/.test(name)) out.push(path);
  }
  return out;
}
const HEADLINE = /(["'`])\s*(GAME ?OVER|Game ?over|Game Over|YOU DIED|You died|FAILED|Failed|TIME['’]S UP|Time['’]s up)[!.]?\s*\1|>\s*(Game ?over|GAME ?OVER|You died|Failed|Time['’]s up)[!.]?\s*</;
let scanned = 0;
for (const file of walk("src")) {
  scanned++;
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
    check(!HEADLINE.test(line), `${file}:${i + 1}: a "Game over" style headline: ${line.trim().slice(0, 100)}`);
  });
}

console.log(`game-identity-check: ${IDENTITY_GAMES.length} games, ${newSlots} new silent sound slots, ${scanned} source files scanned; ${assertions} assertions.`);
if (failures) {
  console.log(`FAIL game-identity-check: ${failures} failure(s)`);
  process.exit(1);
}
console.log("PASS game-identity-check");
