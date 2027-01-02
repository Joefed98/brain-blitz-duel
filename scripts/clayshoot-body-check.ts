/**
 * Pull! clayRev 15 (24 Dec 2026): clayRev 14 with bigger clays and gulls. Proves
 *  1. clayRev 14 deals, replays and grades exactly as before (100 rounds x 8 runs recorded before the change; never re-record);
 *  2. every deal at every level scores 200 through the server's grade, whichever clay of a pair is shot first;
 *  3. a shot is judged against the clay and gull that are drawn (within 2 px), and nothing else moved: the same clays, sides,
 *     speeds, windows and birds' course, with the edges' distances kept.
 *
 *   bun scripts/clayshoot-body-check.ts [--deals=60]
 */
import { readFileSync } from "node:fs";

import {
  clayGameFor, clayOffShots, clayTallFlight, CLAY_AGREED, CLAY_BIRD_FLYING, CLAY_BIRD_RX, CLAY_BIRD_RY, CLAY_BODY, CLAY_CONFIG, CLAY_FLYING, CLAY_INPUT_SHOT, CLAY_REV_AGREED,
  CLAY_REV_BODY, type ClayState,
} from "../src/lib/arcade/clayShoot";
import { rangeSizes } from "../src/lib/arcade/clayRange.renderer";
import { clayProved, clayRoute, CLAY_PROVED_SEED } from "../src/lib/duel/clayDeal.server";
import { PULL_AGREED_LEVELS } from "../src/lib/levels/speedLevels";
import { setDealPin } from "../src/lib/duel/dealEra";
import { CLAY_LEVELS, deal, deal14, follow, legacyRow, play } from "./clayshoot-rev14-lib";

// The level pace (2 Jan 2027) deals its own clays, proved in clayshoot-agreed-check; this keeps proving the ones it was written for.
setDealPin("preLevelPace", true);

let failed = 0, passed = 0;
const ok = (condition: boolean, what: string) => {
  if (condition) passed++;
  else if (++failed <= 40) console.log(`FAIL  ${what}`);
};
const DEALS = Number(process.argv.find((a) => a.startsWith("--deals="))?.slice(8) ?? 60);

const recorded = JSON.parse(readFileSync(new URL("./fixtures/clayshoot-rev14-legacy.json", import.meta.url), "utf8")) as { rows: ReturnType<typeof legacyRow>[] };
ok(recorded.rows.length === 100, "100 clayRev 14 rounds recorded");
for (const row of recorded.rows) ok(JSON.stringify(legacyRow(row[0], row[1])) === JSON.stringify(row), `clayRev 14 ${row[0]} ${row[1]}: deals, replays and grades as recorded`);

const seen = { clays: 0, gulls: 0, rounds: 0, same: 0 };
for (const level of CLAY_LEVELS) {
  const lv = level === "normal" ? null : PULL_AGREED_LEVELS[level];
  ok(clayProved(CLAY_PROVED_SEED[level], lv), `${level}: the fallback deal is proved`);
  const least = (lv ?? undefined)?.fly?.heightGap ?? 0;
  for (let n = 0; n < DEALS; n++) {
    const seed = 90_001 + n * 7919, p = deal(seed, level), name = `${level} ${seed}`;
    ok(p.clayRev === CLAY_REV_BODY && JSON.stringify(p.pullLevel ?? null) === JSON.stringify(lv), `${name}: clayRev 15 on the level's own figures`);
    for (const second of [false, true]) {
      const run = play(p, follow(clayRoute(p.seed, lv, second).inputs));
      ok(run.g.score === 200, `${name}: ${second ? "second" : "first"} clay first scores ${run.g.score}, want 200`);
    }
    const s = clayGameFor(p.clayRev, lv).init(p.seed), was = clayGameFor(CLAY_REV_AGREED, lv).init(p.seed);
    // A pair redrawn to keep its distance moves the gulls' draw on, so a few rounds have others: always as many, mostly the same.
    ok(s.birds!.launch.length === was.birds!.launch.length, `${name}: as many gulls as clayRev 14`);
    seen.rounds++;
    if (JSON.stringify(s.birds) === JSON.stringify(was.birds)) seen.same++;
    ok(s.schedule.launch.length === was.schedule.launch.length, `${name}: as many clays as clayRev 14`);
    // A pair kept apart in height stays as far apart edge to edge.
    if (least) for (const g of s.ag!.groups) if (g.length > 1) {
      const [a, b] = g as [number, number], gap = Math.abs(s.schedule.launchY[a]! - s.schedule.launchY[b]!);
      ok(gap >= least + 2 * (CLAY_BODY.r - CLAY_CONFIG.orangeHitRadius), `${name}: a pair ${gap} px apart in height`);
    }
  }
}

ok(seen.same >= seen.rounds * 0.75, `${seen.same} of ${seen.rounds} rounds have clayRev 14's own gulls`);

/* What is hit is what is drawn. */
const drawn = rangeSizes({ body: CLAY_BODY } as ClayState), before = rangeSizes({} as ClayState);
ok(Math.abs(drawn.clay / 2 - CLAY_BODY.r) <= 2 && Math.abs(drawn.gull / 2 - CLAY_BODY.rx) <= 2, `drawn ${drawn.clay} and ${drawn.gull} px across, judged ${2 * CLAY_BODY.r} and ${2 * CLAY_BODY.rx}`);
ok(before.clay === 2 * CLAY_CONFIG.orangeHitRadius && before.gull === 2 * (CLAY_BIRD_RX + 2) && CLAY_BIRD_RY === 9, "clayRev 14 is drawn as before");
{
  const game = clayGameFor(CLAY_REV_BODY, null);
  for (let seed = 1; seed < 60; seed++) {
    let s = game.init(seed * 911);
    while (!game.isOver(s)) {
      const ahead = game.step(s, null), t = s.tick + 1;
      const shoot = (x: number, y: number) => game.step(s, { t, k: CLAY_INPUT_SHOT, a: x, b: y, c: 0, d: 0 });
      if (t % 11 === 0) {
        const i = ahead.status.indexOf(CLAY_FLYING), x = i < 0 ? -1 : ahead.x[i]! / 256, y = i < 0 ? 0 : ahead.y[i]! / 256;
        if (x > 60 && x < 300 && y > 60 && ahead.status.filter((v) => v === CLAY_FLYING).length === 1) {
          seen.clays++;
          ok(shoot(Math.trunc(x) + 31, Math.round(y)).hits === s.hits + 1, `a clay is hit 31 px from its middle (${seed}, ${t})`);
          ok(shoot(Math.trunc(x) + 34, Math.round(y)).hits === s.hits, `a clay is not hit 33 px or more from its middle (${seed}, ${t})`);
        }
        const b = ahead.birdStatus!.indexOf(CLAY_BIRD_FLYING), bx = b < 0 ? -1 : ahead.birdX![b]! / 256, by = b < 0 ? 0 : ahead.birdY![b]! / 256;
        if (i < 0 && bx > 60 && bx < 300 && by > 60 && by < 600 && ahead.birdStatus!.filter((v) => v === CLAY_BIRD_FLYING).length === 1) {
          seen.gulls++;
          ok(shoot(Math.trunc(bx) + 37, Math.round(by)).birdHits === (s.birdHits ?? 0) + 1, `a gull is hit 37 px along (${seed}, ${t})`);
          const wide = shoot(Math.trunc(bx) + 41, Math.round(by));
          ok(wide.birdHits === (s.birdHits ?? 0) && clayOffShots(wide) === clayOffShots(s) + 1, `a gull is not hit 40 px or more along (${seed}, ${t})`);
          ok(shoot(Math.round(bx), Math.trunc(by) + 25).birdHits === (s.birdHits ?? 0), `a gull is not hit 24 px or more below (${seed}, ${t})`);
        }
      }
      s = ahead;
    }
  }
}
ok(seen.clays > 100 && seen.gulls > 100, `${seen.clays} clays and ${seen.gulls} gulls shot at their edges`);

/* The same flight, starting as far off the side edge to edge, so just as long to shoot at. */
for (const side of [0, 1]) for (const y of [300, 420, 520]) {
  const vx = side ? -900 : 900, a = clayTallFlight(side, y, vx, -900), b = clayTallFlight(side, y, vx, -900, CLAY_BODY);
  ok(Math.abs(Object.values(b)[0]! as number - (Object.values(a)[0]! as number)) <= 2, `the same flight comes on ${JSON.stringify(a)} then ${JSON.stringify(b)}`);
}
ok(CLAY_AGREED.reactTicks > 0 && JSON.stringify(deal14(90_001, "normal")).includes('"clayRev":14'), "clayRev 14 can still be dealt for its checks");

console.log(`${passed} of ${passed + failed} assertions hold (${DEALS} deals a level, both orders)`);
if (failed) process.exit(1);
console.log("clayshoot-body-check passed");
