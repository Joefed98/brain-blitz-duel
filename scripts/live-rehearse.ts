/**
 * Rehearse on the live server (docs/live/go-live.md): scripted players play whole matches on it, in rooms that don't exist, and
 * everything that must agree is compared. No player sees any of it and nothing is stored as a result: the main app has never
 * heard of the rooms, so it puts each match aside (`live_quarantine`, "no such room") and says so in its signed receipt.
 *
 *   bun scripts/live-rehearse.ts --at=https://test.joulz.uk      one of each, on the test copy
 *   bun scripts/live-rehearse.ts --at=https://joulz.uk           on the real one
 *   … --rounds=5                                                 five of each
 *   … --only=rally,race-16                                       some of them
 *   … --only=races                                               the eight live races, five racers each (or hover, apex-16 …)
 *
 * `--at` is always said: there is no copy it takes by itself. That copy's secret is read from its file in ~/.joulz
 * (live-real.ts), and is never printed. Each match adds a line to
 * ~/.joulz/rehearsals.jsonl, and the total so far is printed at the end.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { askLine, askServer, copyAt, liveSecret, stop } from "./live-real";
import { crowdTickets, fieldTickets, LIVE_RACE_NAMES, liveRaceTickets, madeUpRoom, newSeed, partyPuzzleOf, partyTickets, racePuzzle, rehearseField, rehearseLiveRace, rehearseParty, rehearseRace, ROOM_GAMES, TWO_SEAT, type Rehearsed, type RoomGame, type TwoSeat } from "./live-rehearsal";

const LOG_FILE = join(homedir(), ".joulz", "rehearsals.jsonl");
const RACES = { "race-3": 3, "race-8": 8, "race-16": 16 } as const;
/** The live races (docs/live/races.md), played only when they are named: `hover` is five racers, `hover-16` sixteen, `races` all eight. */
const LIVE_RACES: Record<string, { type: string; n: number }> = Object.fromEntries(Object.entries(LIVE_RACE_NAMES).flatMap(([type, name]) => {
  const key = name.toLowerCase().replace(" ", "-");
  return [[key, { type, n: 5 }], ...[2, 3, 8, 16].map((n) => [`${key}-${n}`, { type, n }])];
}));
/** The games a whole room plays at one table: "trio-room-8" and the like. */
const TABLES = new Map(Object.keys(ROOM_GAMES).flatMap((key) => [3, 8, 16].map((n) => [`${key}-${n}`, [key as RoomGame, n]] as const)));

const options = new Map(process.argv.slice(2).map((arg) => [/^--([a-z]+)=/.exec(arg)?.[1] ?? stop(`Unknown option ${arg}.`), arg.slice(arg.indexOf("=") + 1)]));
for (const name of options.keys()) if (!["at", "rounds", "only"].includes(name)) stop(`Unknown option --${name}. The options: --at, --rounds, --only.`);
const { at, what } = copyAt(options.get("at"));
console.log(`POINTED AT: ${what}, ${at}`);
const rounds = Math.min(50, Math.max(1, Math.round(Number(options.get("rounds") ?? 1)) || 1));
const all = [...Object.keys(TWO_SEAT), ...Object.keys(RACES), ...TABLES.keys()];
const races = Object.keys(LIVE_RACES).filter((name) => LIVE_RACES[name]!.n === 5);
const only = options.get("only")?.split(",").flatMap((name) => (name === "races" ? races : [name])) ?? all;
for (const name of only) if (!all.includes(name) && !(name in LIVE_RACES)) stop(`There is no "${name}". There are: ${[...all, "races", ...races].join(", ")}.`);
const secret = liveSecret(at);
for (const kind of ["field", "crowd"] as const) {
  const needed = only.some((name) => kind === "field" ? name in TWO_SEAT : !(name in TWO_SEAT));
  const why = needed ? ((await askServer(at, kind)) ?? (await askLine(at, kind))) : null;
  if (why) stop(why);
}

const one = async (name: string): Promise<Rehearsed> => {
  const place = madeUpRoom();
  const seed = newSeed();
  if (name in TWO_SEAT) return rehearseField(`${at}/live`, name as TwoSeat, place, seed, await fieldTickets(name as TwoSeat, place, seed, secret));
  const race = LIVE_RACES[name];
  if (race) return rehearseLiveRace(`${at}/live`, race.type, race.n, place, await liveRaceTickets(race.type, race.n, place, secret));
  const table = TABLES.get(name);
  if (table) {
    const puzzle = partyPuzzleOf(table[0], seed);
    return rehearseParty(`${at}/live`, ...table, place, puzzle, await partyTickets(...table, place, puzzle, secret));
  }
  const n = RACES[name as keyof typeof RACES];
  const puzzle = racePuzzle(seed);
  return rehearseRace(`${at}/live`, n, place, puzzle, await crowdTickets(n, place, puzzle, secret));
};
console.log(`Playing ${rounds * only.length} matches on ${at}. A round takes up to four minutes.`);
let bad = 0;
for (let round = 1; round <= rounds; round++)
  await Promise.all(only.map(async (name) => {
    const r = await one(name);
    // The main app has no such room: anything but "held" would mean it had stored something, or not answered.
    if (r.kept !== "held" && r.record !== null) r.wrong.push(r.kept === "pending" ? "the main app hasn't answered (is its LIVE switch on, and its secret the same?)" : `the main app said "${r.kept}" of a room that isn't there`);
    if (r.wrong.length) bad++;
    const slowest = Math.max(...r.rtts);
    console.log(`${r.wrong.length ? "FAIL" : "ok  "} ${r.name}: ${r.points.length <= 2 ? `${r.points.join("-")}, ` : ""}${r.seconds} s, slowest line ${slowest} ms${r.wrong.length ? `\n     ${r.wrong.join("\n     ")}` : ""}`);
    appendFileSync(LOG_FILE, `${JSON.stringify({ when: new Date().toISOString(), at, name: r.name, wrong: r.wrong, points: r.points, seconds: r.seconds, rtts: r.rtts })}\n`, { mode: 0o600 });
  }));
const kept = readFileSync(LOG_FILE, "utf8").trim().split("\n").map((l) => JSON.parse(l) as { when: string; at: string; wrong: string[] }).filter((l) => l.at === at);
console.log(`${bad ? `${bad} WRONG` : "All agreed"}. Since ${kept[0]!.when.slice(0, 10)}: ${kept.length} matches here, ${kept.filter((l) => l.wrong.length).length} wrong.`);
process.exit(bad ? 1 : 0);
