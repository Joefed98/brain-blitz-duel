/**
 * Home Run homerunRev 7 (comebacks build 2, 18 Dec 2026; docs/mockups/retired-return-dec-2026/homerun/design.md,
 * docs/arcade-standard/homerun.md "homerunRev 7"):
 *
 *  1. The proved deal: src/lib/duel/homerunDealV7.server.ts is what scripts/homerun-v7-deal.ts builds, and the flawless
 *     batter (scripts/homerun-v7-oracle.ts) reaches exactly 200 through the server's replay (encode + replayHomerunRun,
 *     the phone's checkpoints claimed) on every dealt seed at every level (Joe's standing rule: every dealt deal).
 *  2. No input scores 0 at every level; the parts sum to exactly 200 (100 + 30 + 30 + 20 + 20).
 *  3. Rooms deal homerunRev 7 at every level from that deal; the homerunPreV7 pin deals rev 5 / 6 as before.
 *  4. The design page's build fix and the bounds rule (CLAUDE.md rule 3): the sim's ball is HR7_BALL_R at the plate,
 *     the drawn ball's radius there within 2 px of it, and the zone called at the ball's edge: every dealt ball's edge
 *     clears the zone and every dealt strike's edge touches it.
 *  5. The levels as the design page lists them (pitch kinds, lens, ring, shift, tunnel, arm slot, climb), the lit-gap
 *     rule, and the climb only on Expert.
 */
import { homerunGameFor, homerunStdParts, HOMERUN_REV_5, HOMERUN_REV_7, HOMERUN_STD_SPEC_V7 } from "../src/lib/arcade/homerun";
import {
  hr5Contact,
  hr7InGap,
  hr7InZone,
  homerunInningsPlan,
  hrPlayLevel,
  HR_LEVELS,
  HR_LEVEL_SETTINGS,
  HR5_CUTOFF,
  HR5_HOMER,
  HR5_MODE_POWER,
  HR5_OUT_CAUGHT,
  HR5_PLAN_PITCHES,
  HR7_BALL_R,
  HR7_SHIFT_NAMES,
  type HrLevel,
} from "../src/lib/arcade/homerunInnings";
import { HOMERUN_ZONE_X0, HOMERUN_ZONE_X1, HOMERUN_ZONE_Y0, HOMERUN_ZONE_Y1 } from "../src/lib/arcade/homerun";
import { homerunV7DrawnBallR, hr7PitchR } from "../src/lib/arcade/homerun.renderer";
import { HOMERUN_DEAL_V7 } from "../src/lib/duel/homerunDealV7.server";
import { generateHomerun } from "../src/lib/duel/sports.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { withSeededRandom } from "../src/lib/duel/random";
import { buildDeal, storedScoreV7 } from "./homerun-v7-deal";
import { oracleRunV7, playLogV7 } from "./homerun-v7-oracle";

// 22 Dec 2026: rooms deal homerunRev 8; this check keeps proving homerunRev 7 under its pin (homerun-v8-check proves rev 8).
setDealPin("homerunPreV8", true);

let checks = 0;
const failures: string[] = [];
function check(ok: boolean, label: string) {
  checks++;
  if (!ok) {
    failures.push(label);
    console.log(`  ✗ ${label}`);
  }
}

// 1. The proved deal, every seed at every level.
for (const level of HR_LEVELS) {
  const built = buildDeal(level);
  check(JSON.stringify(built.seeds) === JSON.stringify(HOMERUN_DEAL_V7[level]), `${level}: the deal file is what homerun-v7-deal.ts builds`);
  let at200 = 0;
  for (const seed of HOMERUN_DEAL_V7[level]) {
    const log = oracleRunV7(seed, level);
    const score = log ? storedScoreV7(seed, log, level) : -1;
    if (score === 200) at200++;
    else check(false, `${level} seed ${seed}: the flawless batter scores ${score} through the server replay, not 200`);
  }
  check(at200 === HOMERUN_DEAL_V7[level].length && at200 > 0, `${level}: all ${HOMERUN_DEAL_V7[level].length} dealt seeds reach 200 through the server replay (${at200})`);
  console.log(`  - ${level}: ${at200} of ${HOMERUN_DEAL_V7[level].length} dealt seeds at 200 (dropped while building: ${built.dropped})`);
}

// 2. No input is 0; the parts.
for (const level of HR_LEVELS) {
  const seed = HOMERUN_DEAL_V7[level][0]!;
  check(storedScoreV7(seed, [], level) === 0, `${level}: no input scores 0`);
}
check(HOMERUN_STD_SPEC_V7.parts.reduce((t, p) => t + p.max, 0) === 200, "the parts sum to 200");
check(HOMERUN_STD_SPEC_V7.parts.map((p) => `${p.key}:${p.max}`).join() === "core:100,homers:30,gaps:30,eye:20,perfect:20", "the parts are runs 100, home runs 30, gap hits 30, good eye 20, perfect contact 20");
{
  const seed = HOMERUN_DEAL_V7.normal[0]!;
  const s = playLogV7(seed, oracleRunV7(seed, "normal")!, "normal");
  const parts = homerunStdParts(s)!;
  check(parts.every((p) => p.points === p.max), "the flawless innings fills every part");
  check(s.inn!.level === "normal7" && s.rev === HOMERUN_REV_7, "rev 7's Normal plays its own settings (normal7)");
}

// 3. Rooms deal rev 7 at every level; the pin deals as before.
for (const level of HR_LEVELS) {
  for (let n = 0; n < 6; n++) {
    const p = withSeededRandom(7000 + HR_LEVELS.indexOf(level) * 100 + n, () => generateHomerun(level));
    check(p.homerunRev === HOMERUN_REV_7 && HOMERUN_DEAL_V7[level].includes(p.seed), `${level} deal ${n}: homerunRev 7 from the proved deal`);
    check(level === "normal" ? !("level" in p) : p.level === level, `${level} deal ${n}: Normal carries no level field, the others their level`);
  }
}
setDealPin("homerunPreV7", true);
for (const level of HR_LEVELS) {
  const p = withSeededRandom(7900 + HR_LEVELS.indexOf(level), () => generateHomerun(level));
  check(p.homerunRev === (level === "normal" ? HOMERUN_REV_5 : 6), `pinned homerunPreV7, ${level}: deals homerunRev ${level === "normal" ? 5 : 6} as before (got ${p.homerunRev})`);
}
setDealPin("homerunPreV7", false);
check(hrPlayLevel("normal", HOMERUN_REV_5) === "normal" && hrPlayLevel("hard", 6) === "hard6" && hrPlayLevel("hard", HOMERUN_REV_7) === "hard7", "each stamp plays its own level settings (rev 5 normal, rev 6 hard6, rev 7 hard7)");

// 4. The ball's size, drawn and called.
check(hr7PitchR(1) === HR7_BALL_R, `the drawn ball reaches the sim's HR7_BALL_R (${HR7_BALL_R} px) at the plate`);
let worstR = 0;
for (let y = HOMERUN_ZONE_Y0 - HR7_BALL_R - 30; y <= HOMERUN_ZONE_Y1 + HR7_BALL_R + 30; y++) worstR = Math.max(worstR, Math.abs(homerunV7DrawnBallR(y) - HR7_BALL_R));
check(worstR <= 2, `the drawn ball's radius at the plate is within 2 px of the sim's (worst ${worstR.toFixed(2)} px)`);
let balls = 0;
let strikes = 0;
for (const level of HR_LEVELS) {
  const L = HR_LEVEL_SETTINGS[hrPlayLevel(level, HOMERUN_REV_7)];
  for (const seed of HOMERUN_DEAL_V7[level]) {
    const plan = homerunInningsPlan(seed, hrPlayLevel(level, HOMERUN_REV_7));
    for (const p of plan.pitches) {
      const dx = Math.max(HOMERUN_ZONE_X0 - p.plateX, 0, p.plateX - HOMERUN_ZONE_X1);
      const dy = Math.max(HOMERUN_ZONE_Y0 - p.plateY, 0, p.plateY - HOMERUN_ZONE_Y1);
      // The ball's edge against the zone: a strike when it touches (Chebyshev, as the sim's box), a ball when it clears.
      const gap = Math.max(dx, dy) - HR7_BALL_R;
      if (p.zone) {
        strikes++;
        if (gap > 0) check(false, `${level} seed ${seed}: a strike whose ball does not touch the zone`);
      } else {
        balls++;
        if (gap < L.ballOff![0]) check(false, `${level} seed ${seed}: a ball whose edge is ${gap} px from the zone (under ${L.ballOff![0]})`);
      }
      if (p.zone !== hr7InZone(p.plateX, p.plateY)) check(false, `${level} seed ${seed}: the stored call is the edge rule's`);
    }
  }
}
check(balls > 0 && strikes > 0, `every dealt pitch's call is the ball's edge against the zone (${balls} balls clear by the level's margin, ${strikes} strikes touch)`);

// 5. The levels.
const kinds = (l: HrLevel) => [...new Set(HR_LEVEL_SETTINGS[hrPlayLevel(l, HOMERUN_REV_7)].kinds)].sort().join();
check(kinds("easy") === "0,3", "Easy: fastballs and changeups only");
check(kinds("normal") === "0,1,3", "Normal: curveballs join");
check(kinds("hard") === "0,1,3,4", "Hard: sliders join");
check(kinds("expert") === "0,1,3,4,5", "Expert: the splitter joins");
const S = (l: HrLevel) => HR_LEVEL_SETTINGS[hrPlayLevel(l, HOMERUN_REV_7)];
check(!!S("easy").lens && !!S("normal").lens && !S("hard").lens && !S("expert").lens, "the lens on Easy and Normal only");
check(!!S("easy").ring && !S("normal").ring && !S("hard").ring && !S("expert").ring, "the timing ring on Easy only");
check(S("easy").shift === 0 && S("normal").shift === 1 && S("hard").shift === 1 && S("expert").shift === 2, "no shift on Easy, a shift per batter from Normal, deeper on Expert");
check(!S("easy").tunnel && !S("normal").tunnel && !!S("hard").tunnel && !!S("expert").tunnel, "tunnels from Hard");
check(!S("hard").slot && !!S("expert").slot && !S("hard").climb && !!S("expert").climb, "the arm slot and the climbing centre fielder on Expert only");
check(S("easy").winContact >= S("normal").winContact && S("normal").winContact >= S("hard").winContact && S("easy").perfect > S("normal").perfect, "Easy's wide perfect window, narrowing with the levels");
for (const level of HR_LEVELS) {
  const plan = homerunInningsPlan(HOMERUN_DEAL_V7[level][0]!, hrPlayLevel(level, HOMERUN_REV_7));
  check(plan.shift?.length === HR5_PLAN_PITCHES && plan.fielders.length === HR5_PLAN_PITCHES, `${level}: a shift and fielders for every batter`);
  check(plan.shift!.every((s) => s >= 0 && s < HR7_SHIFT_NAMES.length) && (level !== "easy" || plan.shift!.every((s) => s === 0)), `${level}: every shift is a named one (Easy straight up)`);
}
// The lit-gap rule: a gap is a fair line with no outfielder within HR5_CUTOFF.
{
  const plan = homerunInningsPlan(HOMERUN_DEAL_V7.normal[0]!, "normal7");
  let ok = true;
  for (const f of plan.fielders) for (let sp = -460; sp <= 460; sp += 5) if (hr7InGap(f, sp) !== (Math.abs(sp) <= 450 && !f.some((x) => x.out && Math.abs(sp - x.spray) <= HR5_CUTOFF))) ok = false;
  check(ok, "a lit gap is a fair line with no outfielder within the cutoff");
}
// The climb: on Expert a ball that only just clears the wall within the centre fielder's reach is caught; never below.
{
  let climbs = 0;
  let homersElsewhere = 0;
  for (const level of HR_LEVELS) {
    for (const seed of HOMERUN_DEAL_V7[level].slice(0, 20)) {
      const pl = hrPlayLevel(level, HOMERUN_REV_7);
      const plan = homerunInningsPlan(seed, pl);
      for (let i = 0; i < 10; i++) {
        const p = plan.pitches[i]!;
        if (!p.zone) continue;
        const cf = plan.fielders[i]![1]!;
        const o = hr5Contact(plan, pl, i, 100, 100 + p.flight - 6, cf.spray, HR5_MODE_POWER, i);
        if (o.out === HR5_OUT_CAUGHT && o.c === 1 && o.feet > 380) {
          climbs++;
          if (level !== "expert") check(false, `${level}: a ball over the wall caught (the climb is Expert's only)`);
        }
        if (o.out === HR5_HOMER && level !== "expert") homersElsewhere++;
      }
    }
  }
  check(climbs > 0, `Expert's centre fielder climbs the wall for a perfect Power swing straight at him (${climbs} caught)`);
  check(homersElsewhere > 0, `below Expert the same swing is a home run (${homersElsewhere})`);
}

console.log(
  failures.length
    ? `FAIL homerun-v7-check: ${failures.length} of ${checks} checks failed`
    : `PASS homerun-v7-check: ${checks} checks — the proved deal (every dealt seed at 200 through the server replay at every level), no input 0, five parts to 200, rooms on rev 7 (the pin as before), the grown ball drawn and called at its edge, the levels, the gaps and the climb`,
);
if (failures.length) process.exit(1);
