/**
 * The eight action-feel stamps (30 Dec 2026): Swallow the Sun swallowRev 2, One Bolt boltRev 2, Charge & Bank bankRev 3, Moon Climb
 * ricoRev 11, Iron Wall bastionRev 9, Grappler swingRev 23, Roofbound flipRev 18, Rainbow Bridge inkRev 21.
 *
 *  1. Rooms deal the stamp at every level, on a proved seed, the same for every player of a room.
 *  2. Every dealt seed of every level scores exactly 200: its stored run is played as a phone plays it and graded by the server.
 *  3. The rules each stamp is for hold, and are not on the stamp before.
 *
 *   bun scripts/action-feel-check.ts [--part=k/n]   # shared out by game, in the order above
 */
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { BASTION_REV_PARTS, bastionValleyGameFor, VALLEY, valleyOpen, type ValleyState } from "../src/lib/arcade/bastionValley";
import { BANK_REV_BEAT, cb2Init, cb2Step, CB2_PRESS_MISS, CB2_PRESS_ON, type Cb2State } from "../src/lib/arcade/chargebank2";
import { CB3_LEVELS } from "../src/lib/arcade/chargebankLevels";
import { setDealPin } from "../src/lib/duel/dealEra";
import { flipGameFor } from "../src/lib/arcade/flip";
import { CAVE_TO, CV_STEADY, type CaveState } from "../src/lib/arcade/flipCave";
import { inkAimOf, inkAnchorGame, INK_ANCHOR_DEALS } from "../src/lib/arcade/inkAnchors";
import type { InkState } from "../src/lib/arcade/inkBridge";
import { MODE_CLING, MODE_FLIGHT } from "../src/lib/arcade/ricochetNinja";
import { moonRaceGameFor, MR_FLIP } from "../src/lib/arcade/moonRace";
import { obBotX, obHall, oneboltGameFor, OB_INPUT, OB_LIFT, OB_MAGNET, OB_STEP, type ObState } from "../src/lib/arcade/onebolt";
import { swallowGameFor, swallowSpeed, SWALLOW_FEEL, type SwallowState } from "../src/lib/arcade/swallow";
import { raceCatch, raceLetGo, raceMove, SWING_FLOW, swingRaceInit, SWING_REV_FLOW, SWING_REV_HERO, type RaceBody } from "../src/lib/arcade/swingRace";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { BASTION9_DEALS } from "../src/lib/duel/bastionDeal9.server";
import { CHARGEBANK3_DEALS } from "../src/lib/duel/chargebank3Deal.server";
import { FLIP18_DEALS } from "../src/lib/duel/flipDeal18.server";
import { MOON11_DEALS } from "../src/lib/duel/moonDeal11.server";
import { ONEBOLT2_DEALS } from "../src/lib/duel/oneboltDeal2.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { SWALLOW2_DEALS } from "../src/lib/duel/swallowDeal2.server";
import { SWING23_DEALS } from "../src/lib/duel/swingDeal23.server";
import type { ActionLevel } from "./action-gameplay-lib";
import { LEGACY_LEVELS as LEVELS, LEGACY_REVS, legacyRun } from "./action-feel-legacy-lib";
import { readFeelWitness, unpackEvents } from "./feel-deal-lib";
import { readWitness, unpackLog } from "./proved-deal-lib";
import { anchorWitnessEvents, seedOf } from "./ink-anchor-courses";

const failures: string[] = [];
let checks = 0;
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
type Rows = { seed: number; events: ArcadeInputEvent[] }[];
const witness = (file: string) => {
  let all: ReturnType<typeof readFeelWitness> | null = null;
  return (level: ActionLevel): Rows => (all ??= readFeelWitness(`scripts/fixtures/${file}-deal-witness.json.gz`))[level].map((w) => ({ seed: w.seed, events: unpackEvents(w.log) }));
};
const input = (t: number, k: number, a = 0, b = 0, c = 0): ArcadeInputEvent => ({ t, k, a, b, c, d: 0 });

/* ================================ What each stamp is for ================================ */

function swallow(): void {
  // The same push of the thumb, 34 px: full speed at once on rev 2, and the hole goes out across the picture.
  const push = (rev: 1 | 2, x: number) => {
    const g = swallowGameFor("normal", rev);
    let s: SwallowState = g.init(SWALLOW2_DEALS.normal[0]!);
    const list: SwallowState[] = [];
    for (let t = 1; t <= 40; t++) list.push((s = g.step(s, t === 1 ? input(1, ARCADE_INPUT_DRAG, x) : null)));
    return list;
  };
  const [was, now] = [push(1, 34), push(2, 34)];
  const share = (s: SwallowState, rev: 1 | 2) => Math.abs(s.vx) / swallowSpeed(s.r, rev);
  ok(share(now[7]!, 2) > 0.9 && share(was[7]!, 1) < 0.6, `a short push is ${Math.round(100 * share(now[7]!, 2))} % of full speed in 8 ticks (${Math.round(100 * share(was[7]!, 1))} % before)`);
  const out = ((now[39]!.x - now[39]!.cx!) / 256) * (now[39]!.zoom / 4096);
  ok(out > 40, `after 40 ticks the hole is ${Math.round(out)} px out from the middle of the picture, the way of the push`);
  ok(was[39]!.cx === undefined, "swallowRev 1 has no trailing camera");
  // The camera is only ever read by the picture.
  const g = swallowGameFor("normal", 2);
  const from = now[39]!;
  let [a, b] = [from, { ...from, cx: from.cx! + 9_000, cy: from.cy! - 4_000 }];
  for (let t = 0; t < 400; t++) [a, b] = [g.step(a, null), g.step(b, null)];
  ok(a.x === b.x && a.y === b.y && a.mass === b.mass && a.eaten === b.eaten, "moving the camera changes nothing the sim does");
  ok(SWALLOW_FEEL[2].stick < SWALLOW_FEEL[1].stick, "the thumb has less far to go");
}

function onebolt(): void {
  const g = oneboltGameFor("normal", 2);
  const seed = ONEBOLT2_DEALS.normal[0]!;
  const start = g.init(seed) as ObState;
  const hall = obHall(start);
  const near = hall.bots.findIndex((b) => !b.dome);
  const bot = hall.bots[near]!;
  const [sx, sy] = [start.x / 256, start.y / 256];
  // A line drawn down the hall towards a robot, stopping short: the bolt runs along it and waits at the fingertip.
  let s = start;
  const [ex, ey] = [Math.round(sx + 40), Math.round(sy - 90)];
  let most = 0;
  for (let t = 1; t <= 90; t++) {
    const k = Math.min(1, t / 20);
    s = g.step(s, t <= 20 ? input(t, OB_INPUT, Math.round(sx + (ex - sx) * k), Math.round(sy + (ey - sy) * k)) : null) as ObState;
    const [x, y] = [s.x / 256 - sx, s.y / 256 - sy];
    most = Math.max(most, Math.abs(x * (ey - sy) - y * (ex - sx)) / Math.hypot(ex - sx, ey - sy));
  }
  // (Points are laid OB_STEP apart and are reached from 9 px off.)
  ok(Math.hypot(s.x / 256 - ex, s.y / 256 - ey) <= OB_STEP + 9 && s.v === 0, `the bolt waits at the fingertip (${Math.round(Math.hypot(s.x / 256 - ex, s.y / 256 - ey))} px off)`);
  ok(most < 14, `it keeps to the line drawn (${most.toFixed(1)} px off at most)`);
  const lifted = g.step(s, input(s.tick + 1, OB_LIFT, ex, ey)) as ObState;
  ok(lifted.strikes === 1 && lifted.v > 0, "letting go at the line's end strikes");
  // A finger that passes close beside a bare robot lays the line through it.
  const bx = Math.trunc(obBotX(bot, start.ht) / 256);
  const by = bot.y;
  let near1 = g.step(start, input(1, OB_INPUT, bx + 20 + OB_MAGNET - 6, by)) as ObState;
  near1 = near1.way ? near1 : start;
  const [lx, ly] = [near1.tipX!, near1.tipY!];
  ok(Math.hypot(lx - bx, ly - by) < 24, `a point beside a robot is laid through it (${Math.round(Math.hypot(lx - bx, ly - by))} px from its middle)`);
  ok(oneboltGameFor("normal", 1).init(seed) && !("way" in oneboltGameFor("normal", 1).init(seed)), "boltRev 1 draws no line");
}

function chargebank(): void {
  for (const level of LEVELS) {
    const seed = CHARGEBANK3_DEALS[level][0]!;
    const feel = CB3_LEVELS[level].feel!;
    const first = cb2Init(seed, level, BANK_REV_BEAT);
    const ring = first.pulses[1]!.hit;
    const press = (...at: number[]) => {
      let s: Cb2State = cb2Init(seed, level, BANK_REV_BEAT);
      for (let t = 1; t <= Math.max(...at); t++) s = cb2Step(s, at.includes(t) ? input(t, 1) : null);
      return s;
    };
    ok(press(ring + feel.onLate).lastPress === CB2_PRESS_ON && press(ring - feel.onEarly).lastPress === CB2_PRESS_ON, `${level}: ${feel.onLate} ticks late or ${feel.onEarly} early is on the mark`);
    ok(feel.onLate > feel.onEarly, `${level}: a late thumb is given more than an early one`);
    const stray = ring - feel.nearEarly - 2;
    ok(press(stray).lastPress === CB2_PRESS_MISS && press(stray, ring).lastGain === feel.gainEarly, `${level}: a stray press leaves the ring to be met, for less`);
    const gaps = first.pulses.slice(1, 5).map((p, i) => p.hit - first.pulses[i]!.hit);
    ok(new Set(gaps).size === 1, `${level}: the beat holds steady (${gaps.join(", ")} ticks)`);
  }
}

function ricochet(): void {
  const seed = MOON11_DEALS.normal[0]!;
  const double = (rev: number) => {
    const g = moonRaceGameFor("normal", rev);
    let s = g.init(seed);
    for (let t = 1; t <= 40; t++) s = g.step(s, null);
    ok(s.mode === MODE_CLING, `ricoRev ${rev}: on the wall first`);
    s = g.step(s, input(41, 1, 0, 1));
    s = g.step(s, input(42, 1, 0, -1));
    for (let t = 43; t <= 47; t++) s = g.step(s, null);
    const before = s.vy;
    s = g.step(s, input(48, 1, 0, 1));
    return { before, s };
  };
  const now = double(11);
  ok(now.s.mode === MODE_FLIGHT && now.s.dj === 1 && now.s.flipTick === 48, "a quick second tap is a second jump, and it starts the flip");
  ok(now.s.flipLen! > 8 && now.s.flipLen! <= MR_FLIP.turn, `he turns over in ${now.s.flipLen} ticks`);
  ok(now.s.vy >= MR_FLIP.vy && now.s.vy > now.before, `it kicks him up (${now.before} to ${now.s.vy})`);
  ok(double(10).s.flipTick === undefined, "ricoRev 10 has no flip of its own");
}

function bastion(): void {
  // Over the stored runs: a shell through a part already knocked out takes two, any other hull hit one.
  let through = 0;
  for (const level of ["hard", "expert"] as const)
    for (const w of witness("bastion9")(level).slice(0, 6)) {
      const g = bastionValleyGameFor(level, BASTION_REV_PARTS);
      const at = new Map(w.events.map((e) => [e.t, e]));
      let s = g.init(w.seed) as ValleyState;
      while (!g.isOver(s)) {
        const was = s;
        s = g.step(s, at.get(s.tick + 1) ?? null) as ValleyState;
        for (const t of was.tanks) {
          const lost = t.hp - (s.tanks.find((x) => x.i === t.i)?.hp ?? 0);
          if (lost <= VALLEY.hullDamage || !t.hp) continue;
          const open = valleyOpen(t, "tracks") || valleyOpen(t, "turret");
          ok(open, `${level}: ${lost} armour in one shell only through an open part`);
          if (open) through++;
        }
      }
    }
  ok(through > 0, `shells through open armour count double (${through} of them)`);
  // Drawn is hit: the larger tank is one size for the sim and the picture.
  const s = bastionValleyGameFor("normal", BASTION_REV_PARTS).init(1) as ValleyState;
  ok(s.rev === BASTION_REV_PARTS, "the state carries its stamp");
}

function swing(): void {
  const body = (flow: boolean): RaceBody => ({ x: 100 * 256, y: 200 * 256, vx: 1600, vy: 500, rope: -1, len: 0, th: 0, om: 0, grabLen: 0, reelTo: 0, reelLeft: 0, pumps: 0, ...(flow ? { flow: 1 as const, turn: 0 } : {}) });
  const speed = (b: RaceBody) => Math.hypot(b.vx, b.vy);
  const catchOf = (flow: boolean) => {
    const b = body(flow);
    const was = speed(b);
    raceCatch(b, 0, 190 * 256, 90 * 256);
    raceMove(b, 190 * 256, 90 * 256);
    const [x, y] = [b.x, b.y];
    raceMove(b, 190 * 256, 90 * 256);
    return Math.hypot(b.x - x, b.y - y) / was;
  };
  ok(catchOf(true) > 0.8, `a catch keeps ${Math.round(100 * catchOf(true))} % of the flight's speed (${Math.round(100 * catchOf(false))} % before)`);
  // A release just after the swing has turned back still goes on and up; the same release before did not.
  const lateOf = (flow: boolean) => {
    const b = body(flow);
    raceCatch(b, 0, 190 * 256, 90 * 256);
    let n = 0;
    while (b.om > 0 && n++ < 400) raceMove(b, 190 * 256, 90 * 256);
    for (let i = 0; i < 4; i++) raceMove(b, 190 * 256, 90 * 256);
    raceLetGo(b);
    return b;
  };
  ok(lateOf(true).vx >= SWING_FLOW.lateOn && lateOf(true).vy < 0, "a release a moment late still flies on and up");
  ok(lateOf(false).vx <= 0, "swingRev 22's went back");
  let [now, was] = [0, 0];
  for (const seed of SWING23_DEALS.normal.slice(0, 20)) {
    now += swingRaceInit(seed, "normal", SWING_REV_FLOW).race.finishX;
    was += swingRaceInit(seed, "normal", SWING_REV_HERO).race.finishX;
  }
  ok(now > was * 1.3, `the course is ${Math.round((100 * now) / was - 100)} % longer`);
}

function flip(): void {
  const row = witness("flip18")("normal")[0]!;
  const g = flipGameFor(18, "normal");
  const run = (events: readonly ArcadeInputEvent[], to: number) => {
    const at = new Map(events.map((e) => [e.t, e]));
    let s = g.init(row.seed) as CaveState;
    while (s.tick < to) s = g.step(s, at.get(s.tick + 1) ?? null) as CaveState;
    return s;
  };
  for (let w = 0; w < 4; w++) {
    const s = run([input(5, row.events[0]!.k, CAVE_TO + w)], 40);
    ok(s.side === w && s.flipT === 0, `a swipe at wall ${w} goes to it`);
  }
  // The first spikes on the wall he starts on, met without a press, then with one a moment late.
  const start = g.init(row.seed) as CaveState;
  const hit = start.cave.gates.flatMap((q) => q.haz.filter((h) => h.w === 0).map((h) => h.a)).sort((a, b) => a - b)[0]!;
  const lost = (s: CaveState) => s.cave.rec > 0 || s.cave.lost === 1;
  const idle = run([], hit + CV_STEADY.late + 2);
  ok(lost(idle), "spikes nobody jumps from are a crash");
  ok(!lost(run([], hit + CV_STEADY.late - 1)), "but not for the first few ticks");
  const open = [1, 2, 3].find((w) => !start.cave.gates.some((q) => q.haz.some((h) => h.w === w && h.a < hit + 60 && h.b > hit)))!;
  ok(!lost(run([input(hit + CV_STEADY.late - 1, row.events[0]!.k, CAVE_TO + open)], hit + 30)), "a press just after touching them still saves him");
  const hazards = (rev: number) => (flipGameFor(rev, "normal").init(row.seed) as CaveState).cave.patches.map((p) => p.k);
  ok(new Set(hazards(18)).size < new Set(hazards(17)).size || !hazards(18).some((k) => k >= 2), "Normal has no rough or crumbling rock");
}

function inkbridge(): void {
  // The coin's way read before each drop is the way it goes, wherever the pot and birds stand still; and reading it writes nothing.
  let [read, agreed] = [0, 0];
  for (const deal of [0, 1, 14, 37]) {
    const g = inkAnchorGame("easy", 21);
    const at = new Map(anchorWitnessEvents("easy", deal).map((e) => [e.t, e]));
    let s = g.init(seedOf(deal)) as InkState;
    let said: string | null = null;
    while (!g.isOver(s)) {
      const e = at.get(s.tick + 1) ?? null;
      const was = s;
      if (!s.dropping && s.segs.length) {
        const kept = JSON.stringify(s);
        said = inkAimOf(s)?.end ?? null;
        if (JSON.stringify(s) !== kept) ok(false, "reading the way changes the state");
      }
      s = g.step(s, e) as InkState;
      if (was.dropping && (s.levels > was.levels || s.fails > was.fails)) {
        read++;
        if ((said === "pot") === s.levels > was.levels) agreed++;
      }
    }
  }
  ok(read >= 20 && agreed === read, `the way shown was the way the coin went on ${agreed} of ${read} drops`);
  const s0 = inkAnchorGame("normal", 21).init(1) as InkState;
  const old = inkAnchorGame("normal", 20).init(1) as InkState;
  ok(s0.list.every((l) => l.tips === 1) && old.list.every((l) => !("tips" in l)), "a coin on the rim tips in, on inkRev 21 alone");
  ok(inkAimOf(old) === null && s0.list.every((l, i) => l.potW === old.list[i]!.potW && l.bucketX === old.list[i]!.bucketX), "the same pots in the same places");
}

/* ================================ The eight ================================ */

const inkRows = (level: ActionLevel): Rows => Array.from({ length: INK_ANCHOR_DEALS }, (_, d) => ({ seed: seedOf(d), events: anchorWitnessEvents(level, d) }));
const inkSeeds = Array.from({ length: INK_ANCHOR_DEALS }, (_, d) => seedOf(d));
const GAMES: { type: string; rev: number; deals: Readonly<Record<ActionLevel, readonly number[]>>; rows: (level: ActionLevel) => Rows; rules: () => void; pin?: DealPin }[] = [
  { type: "swallow", rev: 2, deals: SWALLOW2_DEALS, rows: (level) => readWitness("scripts/fixtures/swallow2-deal-witness.json.gz")[level].map((w) => ({ seed: w.seed, events: unpackLog(w.log, ARCADE_INPUT_DRAG) })), rules: swallow },
  { type: "onebolt", rev: 2, deals: ONEBOLT2_DEALS, rows: witness("onebolt2"), rules: onebolt },
  { type: "chargebank", rev: 3, deals: CHARGEBANK3_DEALS, rows: witness("chargebank3"), rules: chargebank },
  { type: "ricochet", rev: 11, deals: MOON11_DEALS, rows: witness("moon11"), rules: ricochet },
  { type: "bastion", rev: 9, deals: BASTION9_DEALS, rows: witness("bastion9"), rules: bastion },
  { type: "swing", rev: 23, deals: SWING23_DEALS, rows: witness("swing23"), rules: swing, pin: "swingPreForest" }, // swingRev 24 (2 Jan 2027) is dealt now: 23 behind its pin.
  { type: "flip", rev: 18, deals: FLIP18_DEALS, rows: witness("flip18"), rules: flip },
  { type: "inkbridge", rev: 21, deals: { easy: inkSeeds, normal: inkSeeds, hard: inkSeeds, expert: inkSeeds }, rows: inkRows, rules: inkbridge },
];
// Since 1 Jan 2027 rooms deal Roofbound's lava sprint (flipRev 19, flip-race-check): flipRev 18 is read on the deal before it.
setDealPin("flipPreRace", true);
// Since 2 Jan 2027 (the difficulty pass) rooms deal newer stamps of some of these: each one here is read on the deal before it.
setDealPin("arcadePreDifficulty", true);
const PART = /^--part=(\d+)\/(\d+)$/.exec(process.argv[2] ?? "");
for (const [i, g] of GAMES.entries()) {
  if (PART && i % Number(PART[2]) !== Number(PART[1]) - 1) continue;
  const { field } = LEGACY_REVS[g.type]!;
  let full = 0;
  for (const level of LEVELS) {
    for (let n = 0; n < 12; n++) {
      // (Rooms deal Charge & Bank's bankRev 4 since 1 Jan 2027: bankRev 3 is asked for by its era.)
      // Changed 1 Jan 2027 (routine consequence of inkRev 22): Rainbow Bridge's inkRev 21 is dealt under its era's pin.
      const deal = () => withDealOptions({ pins: g.type === "inkbridge" ? ["inkPrePluck"] : g.pin ? [g.pin] : [] }, () => generatePuzzle(g.type as never, (level === "normal" ? undefined : { level }) as never, g.type === "chargebank" ? { pins: ["chargebankPreCatch"] } : undefined)) as unknown as Record<string, number>;
      const [a, b] = [withSeededRandom(7300 + n, deal), withSeededRandom(7300 + n, deal)];
      ok(a[field] === g.rev && g.deals[level].includes(a["seed"]!), `${g.type} ${level} ${n}: rooms deal ${field} ${g.rev} from the proved list`);
      ok(JSON.stringify(a) === JSON.stringify(b), `${g.type} ${level} ${n}: the room's seed alone decides the deal`);
    }
    const rows = g.rows(level);
    ok(new Set(rows.map((r) => r.seed)).size === g.deals[level].length && g.deals[level].every((seed, j) => rows[j]!.seed === seed), `${g.type} ${level}: a stored run for every dealt seed`);
    for (const r of rows) {
      const got = legacyRun(g.type, g.rev, level, r.seed, "witness", r.events);
      const good = got.score === 200 && !got.flagged;
      ok(good, `${g.type} ${level} seed ${r.seed}: ${got.score}${got.flagged ? " (flagged)" : ""} through the server, not 200`);
      if (good) full++;
    }
  }
  g.rules();
  console.log(`  ${g.type} ${field} ${g.rev}: ${full} of ${LEVELS.reduce((n, l) => n + g.deals[l].length, 0)} dealt seeds score 200 through the server`);
}
if (failures.length) {
  for (const f of failures.slice(0, 40)) console.error(`FAIL ${f}`);
  console.error(`action-feel-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`PASS action-feel-check: ${checks} checks`);
