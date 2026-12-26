/**
 * bastion-big-check: Iron Wall's bastionRev 7 (the Action redesign review, 18 Dec 2026, Joe: "far tanks bigger, so they
 * read at a glance; keep the bounds rule"; docs/arcade-standard/bastion.md "bastionRev 7").
 *
 *  1. Legacy: every bastionRev 6 run recorded on main before this stamp (scripts/fixtures/bastion-big-legacy.json.gz,
 *     scripts/bastion-big-legacy-record.ts; the paced oracle's log and a ragged one at every level) replays exactly:
 *     score, flag, parts, final state and checkpoints.
 *  2. The size: bastionSize256 is 358 at the wall (review round 2), never smaller than the perspective scale and never
 *     smaller nearer the wall; far tanks are at least
 *     1.4× larger from 600 units out; a tank's lane, depth and ground line never move; bastionRev 6's rectangles are
 *     exactly today's (no `big` flag); bastionRev 7's states carry `big: 1` and rev 6's none.
 *  3. The bounds rule: every tank's drawn art sits within 2 px of its bastionRev 7 collision rectangles at every depth.
 *  4. Every dealt seed at every level (BASTION_DEAL_V5's 150 a level) scores exactly 200 through the server replay on
 *     bastionRev 7 with the paced oracle, unflagged.
 *  5. The deal: rooms deal bastionRev 7 at every level on the proved seeds; `bastionPreBig` deals bastionRev 6 exactly as
 *     before; gradeAnswer scores a bastionRev 7 log as the replay does.
 *
 *   bun scripts/bastion-big-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  bastionScale256,
  bastionSize256,
  BASTION_BIG_WALL_256,
  bastionTankGameFor,
  bastionTankRects,
  BASTION_LADDER_LEVELS,
  BASTION_REV_BIG,
  BASTION_REV_OC,
  BT2_FAR,
  BT2_HP,
  type BastionLadderLevel,
} from "../src/lib/arcade/bastionTank";
import { paintTank, BT2_PIP_BACK, BT2_PIP_EMPTY, BT2_PIP_FILL } from "../src/lib/arcade/bastionTank.renderer";
import { BASTION_DEAL_V5 } from "../src/lib/duel/bastionDealV5.server";
import { generateBastion, pinBastionPreValley } from "../src/lib/duel/arcade.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { bastionPacedRun } from "./bastion-ladder-oracle";
import { BASTION_BIG_LEGACY, BASTION_BIG_LEGACY_REV, bastionLegacyRow, type BastionLegacyRow } from "./bastion-big-legacy-record";

let failures = 0;
function ok(cond: boolean, msg: string): void {
  if (cond) console.log(`ok   ${msg}`);
  else {
    failures += 1;
    console.log(`FAIL ${msg}`);
  }
}

// ------------------------------------------------------------------------------------------------ 1. legacy
{
  const fx = JSON.parse(gunzipSync(readFileSync(BASTION_BIG_LEGACY)).toString("utf8")) as { recordedOn: string; runs: BastionLegacyRow[] };
  const bad: string[] = [];
  let same = 0;
  for (const r of fx.runs) {
    const kind = r.kind === "ragged" ? "ragged" : "paced oracle";
    const events = bastionPacedRun(r.seed, r.level, BASTION_BIG_LEGACY_REV);
    const now = bastionLegacyRow(BASTION_BIG_LEGACY_REV, r.level, r.seed, kind, kind === "ragged" ? events.filter((_, i) => i % 3 !== 1) : events);
    const match = now.raw === r.raw && now.score === r.score && now.flagged === r.flagged && now.parts === r.parts && now.state === r.state && now.checkpoints === r.checkpoints;
    if (match) same++;
    else bad.push(`${r.level} ${r.seed} ${r.kind}: ${now.score} vs ${r.score}`);
  }
  const scores = new Set(fx.runs.map((r) => r.score));
  ok(fx.runs.length === 48 && same === fx.runs.length, `legacy: ${same} of ${fx.runs.length} bastionRev 6 runs recorded on ${fx.recordedOn} replay exactly (log, score, flag, parts, final state, checkpoints)${bad.length ? `; ${bad.slice(0, 4).join("; ")}` : ""}`);
  ok(scores.size >= 4 && scores.has(200) && [...scores].some((s) => s < 150), `legacy: the runs cover full and ragged play (${scores.size} distinct scores)`);
}

// ------------------------------------------------------------------------------------------------ 2. the size
{
  let worst = Infinity;
  let shrinks = 0;
  // Changed with Joe's approval, 19 Dec 2026 (review round 2, "the mockup's lead tank size at the same depth"): the curve
  // grows to 358 (1.4×) at the wall instead of round 1's 256; still never below the perspective scale, and never smaller
  // nearer the wall.
  for (let s = 1; s <= 256; s++) {
    const b = bastionSize256(s);
    if (b < s || b < bastionSize256(s - 1) || b > BASTION_BIG_WALL_256) shrinks++;
  }
  ok(bastionSize256(256) === BASTION_BIG_WALL_256 && BASTION_BIG_WALL_256 === 358 && shrinks === 0, `size: 358 (1.4×) at the wall, never below the perspective scale, never smaller nearer the wall (${shrinks} out of range)`);
  for (const z of [600, 900, 1200, BT2_FAR]) {
    const d = bastionScale256(z * 256);
    worst = Math.min(worst, bastionSize256(d) / d);
  }
  ok(worst >= 1.4, `size: far tanks at least 1.4× larger from 600 units out (least ${worst.toFixed(2)}×)`);
  let moved = 0;
  let same6 = 0;
  let grown = 0;
  let n = 0;
  for (const kind of [0, 1, 2])
    for (let lane = 0; lane < 7; lane++)
      for (let z = 0; z <= BT2_FAR; z += 37) {
        const a = bastionTankRects(kind, lane, z * 256);
        const b = bastionTankRects(kind, lane, z * 256, 100, true);
        n++;
        if (a.cx !== b.cx || a.ground !== b.ground || b.hull[3] !== a.ground) moved++;
        if (JSON.stringify(a) === JSON.stringify(bastionTankRects(kind, lane, z * 256, 100, false))) same6++;
        if (b.hull[2] - b.hull[0] >= a.hull[2] - a.hull[0] && b.hull[3] - b.hull[1] >= a.hull[3] - a.hull[1]) grown++;
      }
  ok(moved === 0, `size: no tank's lane, ground line or depth moves (${moved} of ${n} moved)`);
  ok(same6 === n, `size: without the flag the rectangles are exactly today's (${same6} of ${n})`);
  ok(grown === n, `size: every bastionRev 7 hull is at least today's (${grown} of ${n})`);
  const at0 = BASTION_LADDER_LEVELS.every((lv) => bastionTankGameFor(BASTION_REV_BIG, lv).init(5).big === 1 && bastionTankGameFor(BASTION_REV_OC, lv).init(5).big === undefined);
  ok(at0, "state: bastionRev 7's runs carry big: 1 at every level, bastionRev 6's none");
}

// ------------------------------------------------------------------------------------------------ 3. bounds
{
  let bad = 0;
  let pts = 0;
  for (const kind of [0, 1, 2])
    for (const z of [0, 120, 400, 900, 1400, BT2_FAR]) {
      const r = bastionTankRects(kind, kind, z * 256, 100, true);
      let fill = "";
      const seen: [number, number][] = [];
      const note = (x: number, y: number) => {
        if (fill !== BT2_PIP_BACK && fill !== BT2_PIP_FILL && fill !== BT2_PIP_EMPTY) seen.push([x, y]);
      };
      const ctx = new Proxy(
        {},
        {
          get(_, k) {
            if (k === "fillRect") return (x: number, y: number, w: number, h: number) => (note(x, y), note(x + w, y + h));
            if (k === "moveTo" || k === "lineTo") return (x: number, y: number) => note(x, y);
            if (k === "arc") return (x: number, y: number, rr: number) => (note(x - rr, y - rr), note(x + rr, y + rr));
            if (k === "ellipse") return (x: number, y: number, rx: number, ry: number) => (note(x - rx, y - ry), note(x + rx, y + ry));
            if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
            return () => {};
          },
          set(_, k, v) {
            if (k === "fillStyle") fill = String(v);
            return true;
          },
        },
      ) as unknown as CanvasRenderingContext2D;
      paintTank(ctx, kind, kind, z * 256, BT2_HP[kind]!, 0, 0, true, z % 3 === 0, true, 0, 100, true);
      const x0 = Math.min(r.hull[0], r.turret[0]) - 2;
      const x1 = Math.max(r.hull[2], r.turret[2]) + 2;
      const y0 = r.turret[1] - 2;
      const y1 = r.hull[3] + 2;
      pts += seen.length;
      for (const [x, y] of seen) if (x < x0 || x > x1 || y < y0 || y > y1) bad++;
    }
  ok(pts > 100 && bad === 0, `bounds: every bastionRev 7 tank's drawn art sits within 2 px of its collision rectangles (${bad} of ${pts} points outside)`);
}

// ------------------------------------------------------------------------------------------------ 4. every deal to 200
{
  for (const level of BASTION_LADDER_LEVELS) {
    const list = BASTION_DEAL_V5[level];
    const bad: string[] = [];
    for (const seed of list) {
      const row = bastionLegacyRow(BASTION_REV_BIG, level, seed, "paced oracle", bastionPacedRun(seed, level, BASTION_REV_BIG));
      if (row.score !== 200 || row.flagged) bad.push(`${seed}: ${row.score}${row.flagged ? " flagged" : ""}`);
    }
    ok(list.length === 150 && bad.length === 0, `deal: ${list.length - bad.length} of ${list.length} ${level} seeds score exactly 200 on bastionRev 7 through the server replay${bad.length ? ` (${bad.slice(0, 4).join("; ")})` : ""}`);
  }
}

// ------------------------------------------------------------------------------------------------ 5. the deal
{
  const levels: BastionLadderLevel[] = [...BASTION_LADDER_LEVELS];
  let live = 0;
  let proved = 0;
  // bastionRev 8 (22 Dec 2026, River Valley) is dealt now; this pin deals bastionRev 7 as rooms did.
  pinBastionPreValley(true);
  for (let i = 0; i < 40; i++) {
    const level = levels[i % 4]!;
    const p = generateBastion(level === "normal" ? undefined : level);
    if (p.bastionRev === BASTION_REV_BIG) live++;
    if (BASTION_DEAL_V5[level].includes(p.seed)) proved++;
  }
  ok(live === 40 && proved === 40, `deal: rooms deal bastionRev 7 at every level (${live} of 40) on the proved seeds (${proved} of 40)`);
  pinBastionPreValley(false);
  setDealPin("bastionPreBig", true);
  let old = 0;
  for (let i = 0; i < 20; i++) if (generateBastion(levels[i % 4] === "normal" ? undefined : levels[i % 4]).bastionRev === BASTION_REV_OC) old++;
  setDealPin("bastionPreBig", false);
  ok(old === 20, `deal: bastionPreBig deals bastionRev 6 as before (${old} of 20)`);
  const seed = BASTION_DEAL_V5.normal[3]!;
  const row = bastionLegacyRow(BASTION_REV_BIG, "normal", seed, "paced oracle", bastionPacedRun(seed, "normal", BASTION_REV_BIG));
  const g = gradeAnswer({ type: "bastion", seed, bastionRev: BASTION_REV_BIG }, row.raw, 0);
  ok(g.score === row.score && row.score === 200, `grade: gradeAnswer scores a bastionRev 7 run ${g.score} (replay ${row.score})`);
}

if (failures) {
  console.log(`\nbastion-big-check: ${failures} FAIL`);
  process.exit(1);
}
console.log("\nbastion-big-check: all passed");
