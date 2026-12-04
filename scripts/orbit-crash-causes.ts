/**
 * Diagnostic (not a check): every slip on today's Orbit deal (orbitRev 17, every level), its cause, and what was drawn
 * where at that moment. bun scripts/orbit-crash-causes.ts [--seeds=12]
 */
import { innerLobe, orbitBeltStart, orbitFlightBeltK, ORBIT_INPUT_TAP } from "../src/lib/arcade/orbit";
import { orbitXpSweep, type OrbitRev3State } from "../src/lib/arcade/orbitRev3";
import { orbitCamera, orbitCameraResetCache, ORBIT_CAM_VIEW_W } from "../src/lib/arcade/orbitCamera";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { GAME_BY_TYPE } from "./arcade-skill-bands/games";
import { Human, type SkillLevel } from "./arcade-skill-bands/human";
import { bot } from "./arcade-skill-bands/bots/orbit";
import { dealAt } from "./level-tune";
import type { Level } from "../src/lib/levels/levels";

const FP = 256;
const seeds = Number(process.argv.find((a) => a.startsWith("--seeds="))?.slice(8) ?? 12);
const LEVELS: Level[] = ["easy", "normal", "hard", "expert"];
const SKILLS: SkillLevel[] = ["weak", "average", "good", "great", "near", "elite"];
const spec = GAME_BY_TYPE.get("orbit")!;
type Row = { level: string; cause: string; camX: number; rocketX: number; beltDrawnX?: number };
const rows: Row[] = [];
const beltsPer: Record<string, number[]> = {};
let runs = 0;
for (const level of LEVELS) {
  for (let n = 0; n < seeds; n++) {
    const puzzle = dealAt("orbit", level, n) as unknown as Record<string, unknown>;
    const seed = Number(puzzle.seed);
    const rev = Number(puzzle.orbitRev);
    for (const sk of SKILLS) {
      const game = spec.gameForPuzzle!(puzzle as never);
      const out = bot({ game, seed, rev, human: new Human("orbit", seed, sk, null), fixes: true });
      const byTick = new Map((out.events ?? []).map((e: ArcadeInputEvent & { t: number }) => [e.t, e]));
      orbitCameraResetCache();
      let s = game.init(seed) as OrbitRev3State;
      if (sk === "weak") (beltsPer[level] ??= []).push(s.planets.filter((p) => p.hazard >= 0).length);
      runs++;
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const t = s.tick + 1;
        const inp = (byTick.get(t) ?? null) as ArcadeInputEvent | null;
        const cam = orbitCamera(s); // the frame on screen as this tick's input lands
        const p = s;
        const n2 = game.step(s, inp) as OrbitRev3State;
        const slipped = n2.ended === 2 || (n2.respawnTick === t && p.respawnTick !== t);
        if (slipped) {
          let cause = "other";
          const x1 = p.x + p.vx, y1 = p.y + p.vy;
          if (p.flying === 0 && !((p.hold ?? 0) > 0) && !((p.warp ?? 0) > 0) && inp?.k === ORBIT_INPUT_TAP && innerLobe(p.planets[p.cur]!, p.angle)) cause = "eight-crossing tap";
          else if (n2.dry === t) cause = "empty tank";
          else if (n2.lostTick === t) cause = "lost flight";
          else if (p.flying > 0) {
            const belt = p.planets.find((pl) => orbitFlightBeltK(pl, p.x, p.y, x1, y1, t) >= 0);
            if (belt) {
              cause = "belt";
              rows.push({ level, cause, camX: cam.x, rocketX: x1 / FP - cam.x, beltDrawnX: x1 / FP });
              s = n2;
              continue;
            }
            const hit = orbitXpSweep(p, p.x, p.y, x1, y1);
            if (hit.crashK >= 0) cause = (p.moons ?? []).length ? "rock or moon" : "rock";
          }
          rows.push({ level, cause, camX: cam.x, rocketX: x1 / FP - cam.x });
        }
        s = n2;
      }
    }
  }
}
console.log(`runs ${runs} (${seeds} deals × ${SKILLS.length} skill levels × ${LEVELS.length} levels)`);
for (const l of LEVELS) console.log(`belted planets per course, ${l}: ${(beltsPer[l] ?? []).join(" ")}`);
const by = new Map<string, Row[]>();
for (const r of rows) by.set(`${r.level} ${r.cause}`, [...(by.get(`${r.level} ${r.cause}`) ?? []), r]);
for (const [k, rs] of [...by].sort()) {
  const off = rs.filter((r) => Math.abs(r.camX) >= 4).length;
  const extra = rs[0]!.cause === "belt" ? `; drawn ≥ 4 px from where it is: ${off}; belt drawn off screen at the hit: ${rs.filter((r) => r.beltDrawnX! < 0 || r.beltDrawnX! > ORBIT_CAM_VIEW_W).length}; median camera x ${[...rs.map((r) => r.camX)].sort((a, b) => a - b)[rs.length >> 1]!.toFixed(0)}` : "";
  console.log(`${k}: ${rs.length}${extra}`);
}
void orbitBeltStart;
