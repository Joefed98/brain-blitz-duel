/**
 * outpost-valleys-check (2 Jan 2027): Outpost outpostRev 3, the forked valleys (docs/arcade-standard/outpost.md "outpostRev 3";
 * src/lib/arcade/outpostValleys.ts).
 *
 *  1. Older rounds: every stored run of outpostRev 2, outpostRev 1 and unstamped rounds replays and grades exactly as it was
 *     recorded before this stamp (scripts/outpost-legacy-record.ts).
 *  2. The deal: rooms deal outpostRev 3 from the proved list at every level; outpostPreValleys deals outpostRev 2 and
 *     outpostPreCrossing outpostRev 1.
 *  3. The proof: the stored witnesses replay to exactly 200 through the server at a person's pace, parts summing to 200 (every
 *     10th by default, all at full depth).
 *  4. The valleys: roads that fork and rejoin, a bridge and a ford; every kind has one way for the round, both the bridge and
 *     the ford used; the level registry and the shop.
 *  5. The routes the map draws are the routes they walk: on the bridge's way or, with it up, troops and bikes on the way round;
 *     heavy ones wait at the gate, the bridge tips what stands on it, flyers never care.
 *  6. The score: four parts of 100, 60, 20 and 20; nothing for no touch, little for one touch and leaving; a changed log is
 *     flagged or scores what it replays to; whole numbers only.
 *  7. The players: beginner, good and master in order at every level, Expert below Hard for a good player, and a master without
 *     upgrades, the forecast or the bridge scores less.
 *  8. The intro still is a proved deal in the middle of a fight, and the words say what the sim does.
 *   bun scripts/outpost-valleys-check.ts [--part=k/2]
 */
import {
  BIKE, FIGHT, FOOT, HELI, MEDIC, PLAN, SHIELD, TANK, vyAdvance, vyCanRaise, vyDeal, vyGameFor, vyLevelSettings, vyLineOf, vyParts, vyPoints, vyPrice, vyScore, vyStart, VY_BASE, VY_BRIDGE, VY_BUILD,
  VY_FOES, VY_GO, VY_INPUT, VY_LEVELS, VY_RULES, VY_RUN_TICKS, VY_SPOTS, VY_STD, VY_TOWERS, VY_TWISTS, VY_WAVES, N_TIP, N_TURN, OUTPOST_REV_VALLEYS, type VyLevel, type VyState,
} from "../src/lib/arcade/outpostValleys";
import { vyAt, VY_U, VY_VALLEYS } from "../src/lib/arcade/outpostValleysMap";
import { VY_STILL, vyStill } from "../src/lib/arcade/outpostValleys.renderer";
import { decodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { decodeValleysRun, encodeValleysRun, replayValleysRun } from "../src/lib/duel/outpostValleys";
import { OUTPOST_DEAL_VALLEYS } from "../src/lib/duel/outpostDealValleys.server";
import { OUTPOST_DEAL_CROSSING } from "../src/lib/duel/outpostDealCrossing.server";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { GAME_LEVELS } from "../src/lib/levels/gameLevels";
import { FULL_DEPTH } from "./check-depth";
import { replayOutpostLegacy } from "./outpost-legacy-record";
import { OUTPOST_VALLEYS_BANK, valleysRunString } from "./outpost-valleys-deal";
import { runJobs, type Job } from "./outpost-valleys-player";
import { BANK_LEVELS, candidateSeed, checkBank, readWitnesses } from "./strategy-deal-lib";

let checks = 0;
const failures: string[] = [];
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const json = JSON.stringify;
const part = process.argv.find((a) => a.startsWith("--part="))?.slice(7) ?? "";
if (part && !/^[12]\/2$/.test(part)) {
  console.log(`FAIL outpost-valleys-check: bad --part=${part}`);
  process.exit(1);
}
const first = part !== "2/2", second = part !== "1/2";
/** Every number in a state, however deep, is whole. */
const ints = (v: unknown): boolean => (typeof v === "number" ? Number.isInteger(v) : v && typeof v === "object" ? Object.values(v).every(ints) : true);
const ev = (t: number, a: number, b = 0, c = 0): ArcadeInputEvent => ({ t, k: VY_INPUT, a, b, c, d: 0 });

if (first) {
  console.log("1. Older rounds");
  const old = replayOutpostLegacy();
  for (const p of old.problems.slice(0, 20)) ok(false, p);
  ok(old.runs >= 132 && old.revs.length === 3, `${old.runs} stored runs of ${old.revs.join(", ")}`);
  console.log(`  ${old.runs} runs of ${old.revs.join(", ")} replay and grade as recorded`);

  console.log("2. The deal");
  for (const level of BANK_LEVELS)
    for (let n = 0; n < 8; n++) {
      const deal = () => generatePuzzle("outpost", level === "normal" ? undefined : ({ level } as never)) as unknown as { seed: number; outpostRev: number; level?: string };
      const at = (...pins: DealPin[]) => withSeededRandom(2300 + n, () => withDealOptions({ pins }, deal));
      const now = at();
      ok(now.outpostRev === OUTPOST_REV_VALLEYS && OUTPOST_DEAL_VALLEYS[level].includes(now.seed), `${level} ${n}: rooms deal outpostRev 3 from its proved list`);
      ok(now.level === (level === "normal" ? undefined : level), `${level} ${n}: the level is stamped off Normal only`);
      ok(now.seed === at().seed, `${level} ${n}: the room seed alone decides the deal`);
      const two = at("outpostPreValleys");
      ok(two.outpostRev === 2 && OUTPOST_DEAL_CROSSING[level].includes(two.seed), `${level} ${n}: outpostPreValleys deals outpostRev 2 from its own list`);
      ok(at("outpostPreCrossing").outpostRev === 1, `${level} ${n}: outpostPreCrossing deals outpostRev 1`);
    }

  console.log("3. The proof");
  const r = checkBank(OUTPOST_VALLEYS_BANK, FULL_DEPTH ? 1 : 10);
  for (const p of r.problems) ok(false, p);
  ok(r.replayed >= 48, `stored runs were replayed (${r.replayed})`);
  console.log(`  ${r.replayed} of ${r.stored} witnesses replayed to exactly 200`);

  console.log("4. The valleys");
  for (const level of VY_LEVELS) {
    const valleys = new Set<string>(), kinds = new Set<number>(), shops = new Set<string>(), twists = new Set<number>();
    let bridged = 0, split = 0, waves = 0;
    for (const seed of OUTPOST_DEAL_VALLEYS[level]) {
      const d = vyDeal(seed, level), ground = d.map.ways;
      valleys.add(`${d.map.id}${d.map.flip}`);
      shops.add(d.shop.join());
      twists.add(d.twist.id);
      ok(d.spots.length === VY_SPOTS && d.shop.length === VY_RULES[level].shop && new Set(d.shop).size === d.shop.length, `${level} ${seed}: six spots, ${VY_RULES[level].shop} different towers`);
      ok(d.waves.length === VY_WAVES && d.weight === d.waves.reduce((t, w) => t + w.units.reduce((n, u) => n + VY_FOES[u.k]!.weight, 0), 0), `${level} ${seed}: six waves, their weight the deal's`);
      for (const w of d.waves) {
        ok(w.mix.every(([k, n]) => w.units.filter((u) => u.k === k).length === n) && w.mix.reduce((n, [, c]) => n + c, 0) === w.units.length, `${level} ${seed}: the strip shows the wave's true numbers`);
        w.mix.forEach(([k]) => kinds.add(k));
        waves++;
        if (w.mix.some(([k]) => k !== HELI && ground[d.way[k]!]!.gate >= 0)) bridged++;
        if (new Set(w.mix.map(([k]) => (k === HELI ? "air" : d.way[k]))).size > 1) split++;
      }
      // Each valley: a way over the bridge with a way round by the ford, parting and ending at the same base.
      const over = ground.filter((w) => w.gate >= 0 && w.up);
      ok(over.length > 0 && over.every((w) => w.turn < w.gate && w.wadeUp[0] >= 0), `${level} ${seed}: a road over the bridge forks to the ford before it`);
      const ends = ground.flatMap((w) => [w.down, ...(w.up ? [w.up] : [])]).map((l) => { const q = { x: 0, y: 0 }; vyAt(l, l.len, 0, q); return q; });
      ok(ends.every((q) => Math.hypot(q.x - d.map.base.x, q.y - d.map.base.y) < 30 * VY_U), `${level} ${seed}: every road ends at the base`);
    }
    ok(valleys.size === 2 * VY_VALLEYS, `${level}: all ${VY_VALLEYS} valleys are dealt, both ways round (${valleys.size})`);
    ok(json([...kinds].sort()) === json([...VY_RULES[level].kinds].sort()), `${level}: every kind of its own comes, and no other`);
    ok(shops.size >= (level === "easy" ? 25 : 20), `${level}: the shop differs (${shops.size})`);
    ok(twists.size >= 8, `${level}: the twist differs (${twists.size} of ${VY_TWISTS.length})`);
    ok(bridged >= waves * 0.6, `${level}: the bridge is on the way of most waves (${bridged} of ${waves})`);
    ok(level === "easy" || split > 0, `${level}: some waves come by two ways at once (${split} of ${waves})`);
    if (level !== "normal") ok(json(GAME_LEVELS["outpost"]!.levels[level]!.settings) === json(vyLevelSettings(level)), `${level}: the level registry is the sim's own settings`);
  }

  console.log("5. The routes");
  {
    /** Every raider stands on the line its kind is drawn with: its own way, or (light ones only) the way round. */
    let walked = 0, off = 0, turned = 0, tipped = 0, waited = 0, passed = 0;
    for (const level of VY_LEVELS)
      for (const w of readWitnesses(OUTPOST_VALLEYS_BANK.witness).witnesses.filter((q) => q.level === level).slice(0, FULL_DEPTH ? 24 : 5)) {
        const d = vyDeal(candidateSeed(w.i), level), run = new Map(decodeInputEvents(w.log).map((e) => [e.t, e])), s = vyStart(d);
        while (!s.ended) {
          vyAdvance(d, s, run.get(s.tick + 1) ?? null);
          for (const n of s.notes) if (n[0] === s.tick) n[1] === N_TURN ? turned++ : n[1] === N_TIP ? tipped++ : 0;
          if (s.tick % 10) continue;
          for (const f of s.foes) {
            walked++;
            if (f.up && !VY_FOES[f.k]!.light) off++;
            const q = { x: 0, y: 0 };
            vyAt(vyLineOf(d, f), f.d, f.lane, q);
            if (Math.abs(q.x - f.x) > 1 || Math.abs(q.y - f.y) > 1) off++;
            if (f.k === HELI) { passed++; continue; }
            const way = d.map.ways[d.way[f.k]!]!;
            if (vyLineOf(d, f) !== (f.up ? way.up : way.down)) off++;
            // The bridge right up: nobody past the gate who was before it.
            if (s.up && s.lift >= 24 && !f.up && way.gate >= 0 && f.d > way.gate - 24 * VY_U && f.d <= way.gate + 2 * VY_U) waited++;
          }
        }
      }
    ok(off === 0 && walked > 5000, `every enemy is on the way drawn for its kind (${off} of ${walked} were not)`);
    ok(turned > 20, `a raised bridge turns the light ones to the ford (${turned})`);
    ok(tipped > 20, `a rising bridge tips what stands on it into the river (${tipped})`);
    ok(waited > 20, `heavy ones wait at the gate (${waited})`);
    ok(passed > 100, `flyers keep their own line (${passed})`);
    ok([FOOT, BIKE].every((k) => VY_FOES[k]!.light) && [TANK, HELI, SHIELD, MEDIC].every((k) => !VY_FOES[k]!.light), "troops and bikes are the light ones");
  }
}

if (second) {
  console.log("6. The score");
  {
    ok(json(VY_STD.parts.map((p) => p.max)) === json([100, 60, 20, 20]), "the parts are 100, 60, 20 and 20, 200 in all");
    const seed = OUTPOST_DEAL_VALLEYS.normal[0]!, d = vyDeal(seed, "normal");
    ok(replayValleysRun(seed, valleysRunString(seed, "normal", []), "normal").score === 0, "an untouched round is 0");
    const one = [ev(40, VY_BUILD, 0, d.shop[0]!)];
    const all = replayValleysRun(seed, valleysRunString(seed, "normal", one), "normal");
    ok(all.score >= 1 && all.score < 60, `one tower and nothing more is a low score (${all.score})`);
    // Leaving after the first touch: the log ends there.
    const sent = decodeValleysRun(valleysRunString(seed, "normal", one));
    const left = replayValleysRun(seed, encodeValleysRun({ seed, claimedScore: 0, events: one, endTick: 200, checkpoints: sent.checkpoints.filter((c) => c.tick <= 200) } as never), "normal");
    ok(left.score <= 1, `one touch and leaving pays nothing for a base nobody had reached (${left.score})`);
    for (const level of VY_LEVELS) {
      const w = readWitnesses(OUTPOST_VALLEYS_BANK.witness).witnesses.find((q) => q.level === level)!, at = candidateSeed(w.i), events = decodeInputEvents(w.log);
      const s: VyState = vyStart(vyDeal(at, level)), run = new Map(events.map((e) => [e.t, e]));
      const g = vyGameFor(level);
      let copy = g.init(at), whole = true, same = true;
      while (!s.ended) {
        const e = run.get(s.tick + 1) ?? null;
        vyAdvance(vyDeal(at, level), s, e);
        const before = s.tick % 400 ? "" : json(copy);
        const next = g.step(copy, e);
        if (before) same &&= json(copy) === before;
        copy = next;
        if (s.tick % 97 === 0) whole &&= ints(s);
      }
      ok(whole, `${level}: every number in the state is whole`);
      ok(same && json({ ...copy, notes: 0 }) === json({ ...s, notes: 0 }), `${level}: a step leaves the state it was given alone, and both ways of stepping agree`);
      const parts = vyParts(s);
      ok(parts.reduce((n, p) => n + p.points, 0) === 200 && vyScore(s) === 200, `${level}: its parts are 200`);
      // A log changed on the way: the server scores what it replays to, never the claim.
      // Only its first two towers stand.
      const two = new Set(events.filter((e) => e.a === VY_BUILD).slice(0, 2)), raw = valleysRunString(at, level, events.filter((e) => e.a !== VY_BUILD || two.has(e)));
      const less = replayValleysRun(at, raw, level);
      const claimed = decodeValleysRun(raw);
      const lie = replayValleysRun(at, encodeValleysRun({ ...claimed, claimedScore: 200 } as never), level);
      ok(less.score < 200 && lie.score === less.score && lie.flagged && !less.flagged, `${level}: a claimed 200 scores what it replays to, flagged (${less.score})`);
    }
    // Health, waves and the buzzer.
    const base = vyStart(d), state = (q: Partial<VyState>): VyState => ({ ...base, acts: 1, ...q });
    const six = Array.from({ length: VY_WAVES }, () => [0, 0] as const);
    ok(vyPoints(state({ hp: 100, ended: 1, out: six })).base === 100 && vyPoints(state({ hp: 57, ended: 1, out: six })).base === 57 && vyPoints(state({ hp: 0, ended: 2, out: six.slice(3) })).base === 0, "a point for each health left");
    ok(vyPoints(state({ hp: 90, ended: 3, out: six.slice(1) })).base === 90 && vyPoints(state({ hp: 90, out: six.slice(3) })).base === 45, "the buzzer with the base standing pays it in full; before that, by the waves seen off");
    ok(vyPoints(state({ coins: 500, ended: 2 })).coins === 0 && vyPoints(state({ coins: 65, ended: 1, out: six })).coins === 10 && VY_RULES.normal.keep === 130, "coins pay only when the last wave is held");
  }
  {
    // Refused touches change nothing: too dear, a taken spot, the bridge before the wave, a raise with no hold left.
    const seed = OUTPOST_DEAL_VALLEYS.normal[1]!, d = vyDeal(seed, "normal"), g = vyGameFor("normal"), dear = [...d.shop].sort((a, b) => VY_TOWERS[b]!.cost - VY_TOWERS[a]!.cost)[0]!;
    let s = g.init(seed);
    ok(!vyCanRaise(s) && g.step(s, ev(1, VY_BRIDGE, 0, 1)).up === 0, "the bridge stays down between waves");
    for (let i = 0; i < 4; i++) s = g.step(s, ev(s.tick + 1, VY_BUILD, i, dear));
    ok(s.coins >= 0 && s.guns.filter(Boolean).length < 4 && s.rejects > 0 && vyPrice(d, s, dear) > s.coins, "nothing is bought without the coins");
    const was = s.coins;
    s = g.step(s, ev(s.tick + 1, VY_GO));
    ok(s.phase === FIGHT && s.coins > was && s.early > 0, "Go starts the wave and pays for the time given up");
    s = g.step(s, ev(s.tick + 1, VY_BRIDGE, 0, 1));
    ok(s.up === 1 && s.raises === 1, "a raise in the fight takes");
    let hold = 0;
    while (s.up && hold < 5000) { s = g.step(s, null); hold++; }
    ok(hold > 200 && s.winch <= 0 && !vyCanRaise(s), `the bridge comes down by itself when its hold is spent (${(hold / 60).toFixed(1)} s)`);
    ok(VY_RUN_TICKS === 7200 && g.init(seed).phase === PLAN, "a round is at most 120 s");
  }

  console.log("7. The players");
  {
    const who = ["beginner", "good", "master", "master, never upgrades", "master, ignores the next wave", "master, never uses the bridge"];
    const n = FULL_DEPTH ? 60 : 20, jobs: Job[] = [];
    for (const level of VY_LEVELS) for (const w of who) for (let i = 0; i < n; i++) jobs.push([OUTPOST_DEAL_VALLEYS[level][Math.trunc((i * OUTPOST_DEAL_VALLEYS[level].length) / n)]!, level, w]);
    const rows = await runJobs(jobs);
    const of = (level: VyLevel, w: string) => rows.filter((q) => q.level === level && q.who === w);
    const mean = (level: VyLevel, w: string) => of(level, w).reduce((t, q) => t + q.total, 0) / n;
    for (const level of VY_LEVELS) {
      const m = who.map((w) => mean(level, w));
      console.log(`  ${level.padEnd(7)} ${who.map((w, i) => `${w} ${m[i]!.toFixed(0)}`).join(" · ")}`);
      ok(m[0]! + 15 < m[1]! && m[1]! + 15 < m[2]!, `${level}: a beginner, a good player and a master are well apart`);
      for (const i of [3, 4, 5]) ok(m[i]! < m[2]!, `${level}: a ${who[i]} scores less than a master`);
      ok(of(level, "beginner").filter((q) => q.last).length >= n * 0.8, `${level}: a beginner usually sees the last wave`);
    }
    ok(mean("normal", "beginner") >= 60 && mean("normal", "beginner") <= 100, "Normal: a beginner is 60 to 100");
    ok(mean("normal", "good") >= 130 && mean("normal", "good") <= 165, "Normal: a good player is 130 to 165");
    ok(mean("normal", "master") >= 185, "Normal: a master is 185 to 200");
    ok(mean("expert", "good") <= mean("hard", "good") - 8, `Expert is clearly harder than Hard for a good player (${mean("expert", "good").toFixed(0)} against ${mean("hard", "good").toFixed(0)})`);
    ok(mean("easy", "good") > mean("normal", "good") && mean("normal", "good") > mean("hard", "good"), "each level is harder than the one before for a good player");
  }

  console.log("8. The still");
  {
    const s = vyStill(VY_STILL.seed, "normal", VY_STILL.ticks, VY_STILL.run);
    ok(OUTPOST_DEAL_VALLEYS.normal.includes(VY_STILL.seed) && s.tick === VY_STILL.ticks && !s.ended, "the intro still is a proved deal");
    ok(s.hp === VY_BASE && s.guns.filter(Boolean).length >= 4 && s.foes.length >= 8 && s.rejects === 0, "the still shows towers, a wave on the road and a whole base");
  }
}

if (failures.length) {
  for (const f of failures.slice(0, 60)) console.log(`  FAIL ${f}`);
  console.log(`FAIL outpost-valleys-check: ${failures.length} of ${checks} failed`);
  process.exit(1);
}
console.log(`PASS outpost-valleys-check${part ? ` (part ${part})` : ""}: ${checks} checks`);
