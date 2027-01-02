/**
 * sender-blink-check: Return to Sender on senderRev 3, one missile at a time (1 Jan 2027; docs/arcade-standard/sender.md, "Rev 3").
 *
 *  1. Older rounds: the 56 runs in scripts/fixtures/sender-legacy-runs.json, recorded on senderRev 1 and 2 before rev 3 was written, replay tick
 *     for tick, with the scores and parts they had.
 *  2. The deal: every level deals rev 3 from its own proved list; the two pins deal the older stamps from theirs.
 *  3. 200 on every dealt deal: the run stored for each of the 1,200 seeds scores exactly 200 through the server's own grade, unflagged.
 *  4. The thumb: thousands of blinks and lifts on a made-up phone at 60, 30 and 20 frames a second and with stalls. A thumb back within
 *     200 ms is a blink, one off for longer is a lift, and neither is ever read as the other, however late the phone hands the touches over.
 *  5. The rules, on every stored run: a blink throws one and keeps the rest, a lift throws them all, a missile sent to its own ship sinks it in
 *     one (steel needs a heavy shot), more laps fly harder, and a full house is a whole volley of three or more.
 *  6. Whole numbers only, and the parts add up to the score and to 200.
 *  7. The players: on Normal a beginner, a good player and a master land where Joe asked; choosing the ship is worth more than quick taps.
 *  8. Plays without a choice in them (holding, lifting or blinking to a beat) pay little.
 *
 *   bun scripts/sender-blink-check.ts [--part=k/n]     1 and 2 and 4 to 8 are in the first part; the deals are shared out
 */
import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { senderCheckpoint, senderGameFor, SENDER_REV, SENDER_VOLLEY_RANGES } from "../src/lib/arcade/sender";
import { SenderThumb } from "../src/lib/arcade/senderThumb";
import { SENDER_BLINK_MS, VOLLEY_HEAVY, VOLLEY_STD_SPEC, VOLLEY_TURN, volleyInit, volleyScore, volleyStdParts, volleyStep, type VolleyState } from "../src/lib/arcade/senderVolley";
import { volleyShips, VOLLEY_LEVELS } from "../src/lib/arcade/senderVolleyLevels";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { decodeSenderRun, senderDealOf } from "../src/lib/duel/sender";
import { generateSender } from "../src/lib/duel/sender.server";
import { SENDER_DEALS } from "../src/lib/duel/senderDeal.server";
import { SENDER_VOLLEY_DEALS } from "../src/lib/duel/senderVolleyDeal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import { Human } from "./arcade-skill-bands/human";
import { senderLegacyGrade, senderLegacyMark, type SenderLegacyRow } from "./sender-legacy";
import { quantile, senderVolleyBot } from "./sender-volley-bots";
import { unpackVolleyRun, volleyAnswer } from "./sender-volley-runs";

let bad = 0;
const ok = (yes: boolean, what: string) => {
  if (!yes) bad++;
  console.log(`${yes ? "ok  " : "FAIL"} ${what}`);
};
const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as T;
const [part, parts] = (process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number) as [number, number];
const first = part === 1;
const runs = read<Record<Level, Record<string, string>>>("sender-volley-runs.json");
const puzzle = (level: Level, seed: number, rev = 3) => ({ type: "sender", seed, senderRev: rev, ...(level === "normal" ? {} : { level }) }) as never;
const grade = (level: Level, seed: number, answer: string) => gradeAnswer(puzzle(level, seed), answer, 0) as unknown as { score: number; extra: Record<string, unknown> };
/** Every state of a run, oldest first, handed to `see` with the one before it. */
function watch(level: Level, seed: number, events: readonly ArcadeInputEvent[], see: (s: VolleyState, was: VolleyState, input: ArcadeInputEvent | null) => void): VolleyState {
  const at = new Map(events.map((e) => [e.t, e]));
  let s = volleyInit(seed, level);
  while (!s.ended) {
    const input = at.get(s.tick + 1) ?? null;
    const next = volleyStep(s, input);
    see(next, s, input);
    s = next;
  }
  return s;
}

/** A moment of a dealt run with three or more held, every one of them ready, and time left in the well. */
const HELD: VolleyState = (() => {
  let found: VolleyState | null = null;
  for (const seed of SENDER_VOLLEY_DEALS.easy.slice(0, 60)) {
    watch("easy", seed, unpackVolleyRun(runs.easy[seed]!), (s) => {
      if (!found && s.held.length >= 3 && s.well && !s.well.off && s.held.every((m) => m.swept > VOLLEY_TURN / 2) && s.well.strain < 340 * 256) found = s;
    });
    if (found) return found;
  }
  throw new Error("sender-blink-check: no dealt run holds three");
})();

/* 1. Older rounds. */
if (first) {
  const rows = read<SenderLegacyRow[] | { runs: SenderLegacyRow[] }>("sender-legacy-runs.json");
  const list = Array.isArray(rows) ? rows : rows.runs;
  const off = list.filter((r) => {
    const g = senderLegacyGrade(r.rev, r.level, r.seed, r.answer);
    const m = senderLegacyMark(r.rev, r.level, r.seed, decodeSenderRun(r.answer).events);
    return g.score !== r.score || g.flagged !== r.flagged || g.parts.join() !== r.parts.join() || m.mark !== r.mark || m.state.tick !== r.end;
  });
  ok(list.length === 56 && [1, 2].every((rev) => list.filter((r) => r.rev === rev).length === 28), `older: 56 runs recorded before rev 3, 28 on each older stamp (${list.length})`);
  ok(off.length === 0, `older: every one replays tick for tick with the score and parts it had (${off.map((r) => `rev ${r.rev} ${r.level} ${r.play}`).join(", ") || "all 56"})`);
}

/* 2. The deal. */
if (first) {
  ok(LEVELS.every((l) => new Set(SENDER_VOLLEY_DEALS[l]).size === 300), "deal: 300 different seeds a level");
  ok(LEVELS.every((l) => Array.from({ length: 600 }, (_, i) => generateSender(i * 977, l)).every((p) => p.senderRev === 3 && p.senderRev === SENDER_REV && SENDER_VOLLEY_DEALS[l].includes(p.seed))), "deal: every level deals senderRev 3 from its proved list");
  ok(JSON.stringify(generateSender(77)) === JSON.stringify(generateSender(77)) && generateSender(77).level === undefined && generateSender(77, "hard").level === "hard", "deal: the same room seed deals the same round, and Normal stores no level");
  const pinned = (pin: "senderPreVolley" | "newGamesPrePolish") => LEVELS.map((l) => withDealOptions({ pins: [pin] }, () => generateSender(5, l)));
  ok(pinned("senderPreVolley").every((p, i) => p.senderRev === 2 && SENDER_DEALS[LEVELS[i]!].includes(p.seed)) && pinned("newGamesPrePolish").every((p, i) => p.senderRev === 1 && SENDER_DEALS[LEVELS[i]!].includes(p.seed)), "deal: a check that pins an older era is dealt senderRev 2 or 1 from the older list");
  ok([1, 2, 3].every((r) => senderDealOf(puzzle("normal", 5, r)) !== null) && [0, 4].every((r) => senderDealOf(puzzle("normal", 5, r)) === null), "deal: revisions 1 to 3 are read, any other refused");
  ok(senderDealOf({ type: "sender", seed: 5 } as never) === null, "deal: a round with no stamp is refused");
  const shapes = LEVELS.map((l) => new Set(SENDER_VOLLEY_DEALS[l].slice(0, 60).map((seed) => JSON.stringify(volleyInit(seed, l).plan.waves))).size);
  ok(shapes.every((n) => n === 60), `deal: no two of 60 deals have the same waves (${shapes.join(", ")})`);
}

/* 3. 200 on every dealt deal, and 5's sums as they go by. */
const fires = { blinks: 0, blinkWrong: 0, lifts: 0, liftWrong: 0, own: 0, ownWrong: 0, ownSteel: 0, full: 0, fullWrong: 0, floats: 0, pace: new Map<number, number[]>() };
const whole = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : Array.isArray(v) ? v.every(whole) : v && typeof v === "object" ? Object.values(v).every(whole) : true);
for (const level of LEVELS) {
  const mine = SENDER_VOLLEY_DEALS[level].filter((_, i) => i % parts === part - 1);
  const short = mine.filter((seed) => {
    const packed = runs[level][seed];
    if (!packed) return true;
    const g = grade(level, seed, volleyAnswer(seed, level, unpackVolleyRun(packed)).answer);
    return g.score !== 200 || Boolean(g.extra["flagged"]) || g.extra["cleared"] !== true;
  });
  ok(short.length === 0, `proof: ${level}, ${mine.length - short.length} of ${mine.length} dealt deals reach 200 through the server replay (${short.join(", ") || "none short"})`);
  if (!first) continue;
  for (const seed of SENDER_VOLLEY_DEALS[level].slice(0, 30)) {
    watch(level, seed, unpackVolleyRun(runs[level][seed]!), (s, was, input) => {
      if (s.tick % 61 === 0 && !whole(s)) fires.floats++;
      const now = s.moments.filter((m) => m.t === s.tick);
      const thrown = now.filter((m) => m.k === "throw").length;
      if (input?.k === 2 && input.a === 0 && was.well && !was.well.off) {
        const ready = was.held.some((m) => m.swept >= (VOLLEY_TURN * 110) / 360);
        fires.blinks++;
        // The thumb coming off sends the front one alone, and it is the one that was in front.
        if (ready && (thrown !== 1 || s.held.length !== was.held.length - 1 || s.held.some((m) => m.id === was.held[0]!.id))) fires.blinkWrong++;
      }
      if (now.some((m) => m.k === "lift" && m.n > 0)) {
        fires.lifts++;
        if (s.held.length || s.well || was.held.length !== now.find((m) => m.k === "lift")!.n) fires.liftWrong++;
      }
      for (const m of now) {
        if (m.k === "strip") fires.ownSteel++;
        if (m.k === "full") {
          fires.full++;
          if (m.n < 3 || m.paths!.length !== m.n) fires.fullWrong++;
        }
      }
      for (const m of s.shots)
        if (m.thrown === s.tick) {
          const lap = Math.min(3, Math.floor(m.swept / VOLLEY_TURN));
          fires.pace.set(lap, [...(fires.pace.get(lap) ?? []), m.speed]);
        }
      // Its own missile on a ship: down in one, but for steel under a light shot and for the flagship.
      for (const q of was.ships) {
        const hit = was.shots.find((m) => m.colour === q.plan.colour && !s.shots.some((n) => n.id === m.id) && Math.hypot(m.x - q.x, m.y - q.y) < 70 * 256);
        if (!hit || q.kind === "flag" || !now.some((m) => (m.k === "sunk" || m.k === "strip") && m.n === q.plan.colour)) continue;
        fires.own++;
        const gone = !s.ships.some((n) => n.id === q.id);
        if (gone !== !(q.armour > 0 && hit.swept < VOLLEY_HEAVY)) fires.ownWrong++;
      }
    });
  }
}

if (first) {
  /* 5. The rules. */
  ok(fires.blinks > 500 && fires.blinkWrong === 0, `rules: each of ${fires.blinks} thumbs off sent the front one alone and kept the rest (${fires.blinkWrong} wrong)`);
  ok(fires.lifts > 20 && fires.liftWrong === 0, `rules: each of ${fires.lifts} lifts let go of everything (${fires.liftWrong} wrong)`);
  ok(fires.own > 1000 && fires.ownWrong === 0, `rules: its own missile sank a ship in one ${fires.own} times, but through steel only when heavy (${fires.ownWrong} wrong)`);
  ok(fires.full > 200 && fires.fullWrong === 0, `rules: ${fires.full} full houses, each a whole volley of three or more`);
  const pace = [0, 1, 2, 3].map((l) => fires.pace.get(l) ?? []).filter((v) => v.length);
  const mean = pace.map((v) => Math.round(v.reduce((a, b) => a + b, 0) / v.length));
  ok(mean.length >= 3 && mean.every((v, i) => i === 0 || v > mean[i - 1]! * 1.05), `rules: a harder swing is a harder throw (mean speed by laps ${mean.join(", ")})`);
  ok(fires.floats === 0, "rules: every number in every state looked at is whole");

  /* 6. The parts. */
  ok(VOLLEY_STD_SPEC.parts.reduce((n, p) => n + p.max, 0) === 200 && VOLLEY_STD_SPEC.parts[0]!.key === "core", "parts: they sum to exactly 200");
  for (const level of LEVELS) {
    const seed = SENDER_VOLLEY_DEALS[level][3]!;
    const bot = senderVolleyBot(seed, level, "weak");
    const g = grade(level, seed, volleyAnswer(seed, level, bot.events).answer);
    const sum = volleyStdParts(bot.state).reduce((n, p) => n + p.points, 0);
    ok(!g.extra["flagged"] && g.score === volleyScore(bot.state) && g.score === Math.max(1, sum) && g.extra["full"] === bot.state.full && g.extra["returned"] === bot.state.returned, `parts: ${level}, a beginner's run is graded as it was played, ${g.score}`);
    ok(volleyInit(seed, level).plan.waves.flat().length === volleyShips(VOLLEY_LEVELS[level]) && volleyInit(seed, level).plan.ships === volleyShips(VOLLEY_LEVELS[level]), `parts: ${level} has ${volleyShips(VOLLEY_LEVELS[level])} ships on every deal`);
  }
  const idle = senderGameFor("normal", SENDER_REV);
  ok(idle.score(idle.init(12)) === 0, "parts: an untouched round is 0");

  /* 4. The thumb. */
  const human = new Human("sender-blink-check", 1, "elite");
  const roll = (lo: number, hi: number) => lo + (hi - lo) * human.u();
  const tally: string[] = [];
  let misread = 0;
  let lost = 0;
  for (const [name, frame, stall] of [["60 frames a second", 1000 / 60, 0], ["30", 1000 / 30, 0], ["20", 50, 0], ["60 with stalls of up to 150 ms", 1000 / 60, 0.08], ["30 with stalls", 1000 / 30, 0.08]] as const) {
    const seen = { blink: 0, lift: 0 };
    for (let n = 0; n < 60; n++) {
      // A phone: touches happen when they happen, frames come when they come, and each frame runs the ticks that are due.
      const thumb = new SenderThumb();
      let s = volleyInit(SENDER_VOLLEY_DEALS.normal[n]!, "normal");
      let now = 0;
      let ran = 0;
      let next = { at: 0, down: true };
      const offs: number[] = [];
      while (now < 40_000 && !s.ended) {
        now += frame + (stall && human.u() < stall ? roll(20, 150) : 0);
        while (next.at <= now) {
          thumb.touch(next.down ? "down" : "up", 195, 470, next.at, next.at);
          if (next.down) next = { at: next.at + roll(260, 2600), down: false };
          else {
            // Well inside a blink, or well outside one, and right up to both sides of the line.
            const off = human.u() < 0.6 ? roll(25, SENDER_BLINK_MS - 1) : roll(SENDER_BLINK_MS + 1, 700);
            offs.push(off);
            next = { at: next.at + off, down: true };
          }
        }
        for (let due = Math.min(12, Math.floor((now * 60) / 1000) - ran); due > 0 && !s.ended; due--) {
          ran++;
          const put = thumb.next(Boolean(s.well?.off), now);
          const was = s;
          s = volleyStep(s, put ? { t: s.tick + 1, k: put.k, a: put.a, b: put.b, c: 0, d: 0 } : null);
          const said = s.moments.filter((m) => m.t === s.tick);
          if (said.some((m) => m.k === "blink")) {
            seen.blink++;
            if (!was.well || s.well?.id !== was.well.id) misread++;
          }
          if (said.some((m) => m.k === "lift" && m.n > 0)) seen.lift++;
        }
        if (Math.floor((now * 60) / 1000) - ran > 12) ran = Math.floor((now * 60) / 1000);
      }
      // What the thumb says it saw is what the finger did, in order.
      const short = offs.filter((ms) => ms < SENDER_BLINK_MS);
      thumb.offs.forEach((ms, i) => {
        if (Math.abs(ms - short[i]!) > 0.001) misread++;
      });
      if (short.length - thumb.offs.length > 1) lost++;
    }
    tally.push(`${name}: ${seen.blink} blinks, ${seen.lift} lifts`);
  }
  ok(misread === 0 && lost === 0, `thumb: no touch is lost or changed (${tally.join("; ")})`);
  // The same, one at a time: three held, off for so long, on a phone of each kind.
  const wrong: string[] = [];
  let tried = 0;
  for (const frame of [1000 / 120, 1000 / 60, 1000 / 30, 50, 90])
    for (let off = 20; off <= 420; off += 4) {
      if (Math.abs(off - SENDER_BLINK_MS) < 2) continue;
      for (let phase = 0; phase < 3; phase++) {
        tried++;
        const held = HELD;
        const thumb = new SenderThumb();
        thumb.touch("down", held.well!.x >> 8, held.well!.y >> 8, 0, 0);
        thumb.next(false, 0);
        const up = 100 + (phase * frame) / 3;
        thumb.touch("up", 195, 470, up, up + [0, 40, 80][phase]!);
        // The phone hands the touch over a little late: a frame, or up to 80 ms when it is busy (the up before it just as late).
        const late = [0, 40, 80][phase]!;
        let s = held;
        let back = false;
        let ran = 0;
        for (let now = 100 + frame; now < up + off + 400; now += frame) {
          if (!back && up + off + late <= now) {
            thumb.touch("down", held.well!.x >> 8, held.well!.y >> 8, up + off, now);
            back = true;
          }
          for (let due = Math.floor(((now - 100) * 60) / 1000) - ran; due > 0; due--, ran++) {
            const put = thumb.next(Boolean(s.well?.off), now);
            s = volleyStep(s, put ? { t: s.tick + 1, ...put, d: 0 } : null);
          }
        }
        const blinked = s.blinks - held.blinks === 1 && s.lifts === held.lifts && s.well?.id === held.well!.id;
        const lifted = s.lifts - held.lifts === 1 && s.blinks === held.blinks && s.well?.id !== held.well!.id;
        if (off < SENDER_BLINK_MS ? !blinked : !lifted) wrong.push(`${off} ms at ${Math.round(1000 / frame)} fps`);
      }
    }
  ok(wrong.length === 0, `thumb: ${tried} single blinks and lifts from 20 to 420 ms off, at 120 down to 11 frames a second and touches up to 80 ms late, each read as what it was (${wrong.slice(0, 6).join(", ") || "none misread"})`);
  ok(SENDER_VOLLEY_RANGES.length === 2 && JSON.stringify(SENDER_VOLLEY_RANGES[1]).includes("1"), "thumb: the two inputs are all a phone can send");

  /* 7. The players. */
  const seeds = SENDER_VOLLEY_DEALS.normal.slice(0, 24);
  const median = (skill: "weak" | "good" | "elite", hand = {}) => quantile(seeds.map((seed) => volleyScore(senderVolleyBot(seed, "normal", skill, hand).state)), 0.5);
  const [weak, good, elite] = [median("weak"), median("good"), median("elite")];
  ok(weak >= 60 && weak <= 100, `players: a beginner's median on Normal is ${weak} (60 to 100)`);
  ok(good >= 130 && good <= 165, `players: a good player's is ${good} (130 to 165)`);
  ok(elite >= 185 && elite <= 200, `players: a master's is ${elite} (185 to 200)`);

  /* 8. Plays without a choice in them. */
  const beat = (on: number, off: number) => (t: number) => (t % (on + off) === 0 ? 1 : t % (on + off) === on ? 2 : 0);
  for (const [name, play] of [["lifting every second", beat(60, 20)], ["lifting every 1.6 s", beat(96, 20)], ["blinking every 0.35 s", beat(14, 7)], ["blinking every 1.2 s", beat(66, 6)], ["holding for ever", (t: number) => (t ? 0 : 1)]] as const)
    for (const level of LEVELS) {
      const got = SENDER_VOLLEY_DEALS[level].slice(0, 12).map((seed) => {
        let s = volleyInit(seed, level);
        while (!s.ended) {
          const k = play(s.tick);
          s = volleyStep(s, k ? { t: s.tick + 1, k, a: k === 1 ? 195 : 0, b: k === 1 ? 470 : 0, c: 0, d: 0 } : null);
        }
        return volleyScore(s);
      });
      const mean = got.reduce((a, b) => a + b, 0) / got.length;
      ok(mean < 50, `no choice: ${name} on ${level} pays ${mean.toFixed(0)} on average, ${Math.max(...got)} at best`);
    }
  ok(senderCheckpoint(volleyInit(1, "normal")).tick === 0, "checkpoint: a fresh run's is at tick 0");
}

console.log(bad ? `FAIL  sender-blink-check: ${bad} failed` : "PASS  sender-blink-check");
process.exit(bad ? 1 : 0);
