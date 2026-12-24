/** Home Run's clip player: one finger that flicks across the field as the pitch reaches the plate, and lets balls go by. */
import type { HomerunState } from "../../../src/lib/arcade/homerun";
import { HOMERUN_SWING_TICKS } from "../../../src/lib/arcade/homerun";
import { homerunInningsPlan, type HrLevel } from "../../../src/lib/arcade/homerunInnings";
import { HOMERUN_DEAL_V8 } from "../../../src/lib/duel/homerunDealV8.server";
import type { ClipPlayer } from "../sports-controls-clip";

/** Swing by swing: the way (px across for the flick's 150 up), how many steps it takes (fewer is faster), and how late. */
const FLICKS = [
  [-70, 9, 0],
  [40, 5, 0],
  [90, 5, 5],
  [-95, 4, 0],
] as const;
const todo: (() => Promise<void> | void)[] = [];
let swung = -1;
let n = 0;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "homerun", seed: HOMERUN_DEAL_V8[level as HrLevel][0]!, homerunRev: 9, timeLimitMs: 120_000, ...(level === "normal" ? {} : { level }) }),
  over: (s: HomerunState) => (s.inn?.endAt ?? 0) > 0,
  async start() {},
  async play(p, s: HomerunState, box) {
    if (todo.length) return void (await todo.shift()!());
    const inn = s.inn;
    if (!inn || inn.endAt > 0 || swung === inn.i) return;
    const pitch = homerunInningsPlan(s.seed, inn.level).pitches[inn.i]!;
    if (!pitch.zone) return;
    const [dx, steps, late] = FLICKS[n % FLICKS.length]!;
    // The finger lands two steps before the bat has to start.
    if (s.tick < inn.release + pitch.flight - HOMERUN_SWING_TICKS - 5 + late) return;
    swung = inn.i;
    n += 1;
    const k = box.w / 390;
    const at = (u: number) => [box.x + (215 + dx * u + 14 * Math.sin(Math.PI * u)) * k, box.y + (560 - 150 * u) * k] as const;
    await p.down(...at(0));
    for (let i = 1; i <= steps; i++) todo.push(() => p.move(...at(i / steps)));
    todo.push(() => p.up());
  },
};
