/**
 * live-blockzone-check (docs/live/games/blockzone.md): Blockzone versus, the live way to play Blockzone.
 *
 *  1. The rules on their own (live-blockzone-rules.ts): sending, the warning, cancelling, landing, topping out, the buzzer,
 *     ranked and knockout matches, the same match whichever seat, and a well nobody attacks is Blockzone's own run, tick for tick.
 *  2. Two scripted players through the real server and phone code, on lines from 10 to 240 ms: one stored result for both,
 *     the server and the replay; tampering, drops, restarts, leaving, no-shows, watching (live-field-prove.ts). Matches that
 *     end level on points are stored as the lower stack's.
 *  3. Neither phone decides what the other receives: every row that landed came from the replay of the sender's own inputs,
 *     and a player on a fair line never sees their own well corrected, whatever the other's line does.
 *  4. The switches are off, nothing in the app imports it, and the rules have no clock, floats or loose randomness.
 *
 *   bun scripts/live-blockzone-check.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { LIVE_FIELD_ENABLED } from "../src/config/liveFieldConfig";
import { BF6_CORE_MAX } from "../src/lib/arcade/blockfall";
import { FIELD_SETUP, type FieldSetup } from "../src/lib/live/field/game";
import { fieldGameFor } from "../src/lib/live/field/games";
import { replayFieldRecord } from "../src/lib/live/field/record";
import { BLOCKZONE_LIVE_REV, blockzoneLiveGame as game, blockzoneLiveHeight, blockzoneLiveWith, waitingRows } from "../src/lib/live/games/blockzone/game";
import { BLOCKZONE_LIVE_ENABLED } from "../src/lib/live/games/blockzone/switch";
import { BLOCKZONE_LIVE_TUNING as T } from "../src/lib/live/games/blockzone/tuning";
import { BlockzoneLiveCamera } from "../src/lib/live/games/blockzone/view.renderer";
import { BlockzoneBot, BOT_SHARP, BOT_STEADY } from "./live-blockzone-bot";
import { checkRules } from "./live-blockzone-rules";
import { checker, proveFieldGame, proveMatch, same } from "./live-field-prove";
import { playSim } from "./live-field-sim";

const check = checker("live-blockzone-check");

/* 1. The rules. */

const lines: string[] = [];
checkRules(check, lines);
for (const l of lines) check.note(l);

/* 2. The standard proof. */

await proveFieldGame(check, { game, bot: (_, seed) => new BlockzoneBot(seed, BOT_STEADY) });
{
  // Ranked or knockout in a round that isn't the room's last level one; then friendly, in one that is.
  const setup: FieldSetup = { ...FIELD_SETUP, mustWin: true };
  const friendlySetup: FieldSetup = { ...FIELD_SETUP, decider: true };
  const line = { ms: 40, jitter: 10 };
  const brief = { ...T, seconds: 2 };
  const on = blockzoneLiveWith(brief);
  // A pace of its own: twins would clear the same rows on the same ticks, and nobody would be first.
  const other = { ...BOT_SHARP, react: BOT_SHARP.react + 3 };
  let extra = 0;
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const match = { game: on, seed, links: [line, line] as const };
    const bots = () => [new BlockzoneBot(seed, BOT_SHARP, brief), new BlockzoneBot(seed + 50, other, brief)] as const;
    const r = await playSim({ ...match, bots: bots(), setup });
    proveMatch(check, `a ranked match (${seed})`, on, setup, r);
    const { endTick, winner } = r.row.done!.result!;
    if (endTick === brief.seconds * 60) continue;
    extra++;
    const { seats, extra: from } = replayFieldRecord(on, seed, setup, r.row.done!.record!).state;
    const cleared = seats.map((p, seat) => p.well.lines - from![seat as 0 | 1]);
    check(winner !== null && cleared[winner]! > 0 && cleared[winner]! > cleared[1 - winner]!, `a ranked match (${seed}): the stored winner is the first to clear a row in extra time (${cleared.join("-")})`);
    // The same two players in a friendly match: the same play to the buzzer, and a draw.
    const friendly = await playSim({ ...match, bots: bots(), setup: friendlySetup });
    proveMatch(check, `the same match, friendly (${seed})`, on, friendlySetup, friendly);
    check(friendly.row.done!.result!.winner === null && friendly.row.done!.result!.endTick === brief.seconds * 60, `the same match, friendly (${seed}): stored as a draw at the buzzer`);
  }
  check(extra > 1, `a ranked match: some of these were level and played on, online (${extra} of 6)`);
  check.note(`ranked: ${extra} of 6 were level at the buzzer and went to the next row cleared; the same matches in a friendly room were draws`);
}

/* Points level at the buzzer: at 0 in matches too short for a row, and at 200 in full ones between sharp players. */
for (const [name, seconds, first, want] of [["at 0", 2, BOT_STEADY, 0], ["at 200", T.seconds, BOT_SHARP, BF6_CORE_MAX]] as const) {
  const tuning = { ...T, seconds };
  const on = blockzoneLiveWith(tuning);
  let byStack = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const line = { ms: 40, jitter: 10 };
    const r = await playSim({ game: on, bots: [new BlockzoneBot(seed, first, tuning), new BlockzoneBot(seed + 50, BOT_SHARP, tuning)], seed, links: [line, line] });
    proveMatch(check, `level points ${name} (${seed})`, on, FIELD_SETUP, r);
    const { points, winner } = r.row.done!.result!;
    const { seats } = replayFieldRecord(on, seed, FIELD_SETUP, r.row.done!.record!).state;
    const [a, b] = seats.map(blockzoneLiveHeight) as [number, number];
    if (points.some((p) => p !== want) || seats.some((p) => p.well.ended === 2) || a === b) continue;
    byStack++;
    check(winner === (a < b ? 0 : 1), `level points ${name} (${seed}): the stored winner is the lower stack (${a} and ${b} high, seat ${winner})`);
  }
  check(byStack >= 2, `level points ${name}: some of these matches were decided by the stack (${byStack} of 6)`);
  check.note(`level points ${name}: ${byStack} of 6 matches went to the lower stack`);
}

/* 3. What each player receives, and what each phone shows. */

{
  let landed = 0;
  // The second player's line stalls for longer than the settling delay; the first's is good.
  for (const seed of [41, 42, 43]) {
    const bots = [new BlockzoneBot(seed, BOT_SHARP), new BlockzoneBot(seed + 50, BOT_SHARP)] as const;
    const r = await playSim({ game, bots, seed, links: [{ ms: 40, jitter: 10 }, { ms: 120, jitter: 40, stallEvery: 40, stallMs: 900 }] });
    proveMatch(check, `a stalling line (${seed})`, game, FIELD_SETUP, r);
    const { state } = replayFieldRecord(game, seed, FIELD_SETUP, r.row.done!.record!);
    check(state.seats.every((p, i) => state.seats[1 - i]!.sent === p.cancelled + p.landed + waitingRows(p)), `a stalling line (${seed}): every row a player met was sent by the other's own clears, in the server's replay`);
    check(bots[0].corrected === 0, `a stalling line (${seed}): the player on the good line never sees their own well corrected (${bots[0].corrected})`);
    landed += state.seats[0].landed;
    for (const bot of bots) {
      const v = new BlockzoneLiveCamera(bot.phone).view(1_800_000_000_000)!;
      const { points } = r.row.done!.result!;
      check(same(v.points, [points[bot.phone.seat], points[1 - bot.phone.seat]]), `a stalling line (${seed}): seat ${bot.phone.seat} is shown the stored points at the end`);
      check(same([v.mine, v.theirs], [state.seats[bot.phone.seat as 0 | 1], state.seats[bot.phone.seat ? 0 : 1]]), `a stalling line (${seed}): and both wells as they ended`);
    }
  }
  check(landed > 10, `rows landed on the player on the good line in those matches (${landed})`);
}
{
  let refused = false;
  try {
    blockzoneLiveWith({ ...T, warnTicks: 2 * T.delayTicks - 1 });
  } catch {
    refused = true;
  }
  check(refused, "tuning: a warning shorter than twice the settling delay is refused");
}

/* 4. Off, and whole numbers only. */

const ROOT = join(import.meta.dir, "..");
const read = (f: string): string => readFileSync(join(ROOT, f), "utf8");
check(BLOCKZONE_LIVE_ENABLED === false && LIVE_FIELD_ENABLED === false, "switch: its own and the framework's are off");
check(/"LIVE_FIELD": "off"/.test(read("workers/live/wrangler.jsonc")), "switch: the Worker's is off");
check(fieldGameFor("blockzonelive", BLOCKZONE_LIVE_REV) !== null, "registered: a ticket finds the game");
const users = readdirSync(join(ROOT, "src"), { recursive: true, encoding: "utf8" })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => /\.tsx?$/.test(f) && !f.startsWith("lib/live/games/blockzone/") && f !== "lib/live/field/games.ts")
  .filter((f) => /games\/blockzone|blockzonelive/i.test(read(join("src", f))));
check(same([...users].sort(), ["lib/live/match/deal.server.ts", "lib/live/match/gate.ts", "lib/live/match/screens.ts", "lib/live/match/tvGames.ts", "lib/live/match/words.ts"]), `switch: only the live lists name it (${users.join(", ")})`);
const sim = read("src/lib/live/games/blockzone/game.ts").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
check(!/Math\.random|Date|performance|setTimeout|\d\.\d/.test(sim), "rules: no clock, no loose randomness, no fractions");

check.report();
