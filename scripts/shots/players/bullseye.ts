/** Flightpath's clip player (bullRev 12): a thumb that presses low on the screen, drags the dot to the gold, waits for the ring and lifts. */
import { FP_DRAW, FP_DRAW_MAX, FP_READY, fpBossAt, fpReticle, type FpState } from "../../../src/lib/arcade/flight10";
import { FP_AIM_GAIN } from "../../../src/lib/arcade/flightLayout";
import { FLIGHT12_DEAL } from "../../../src/lib/duel/flightDealV12.server";
import type { ClipPlayer } from "../sports-controls-clip";

const LEVEL = (process.argv.find((a) => a.startsWith("--level="))?.slice(8) ?? "normal") as "normal";
const SEED = FLIGHT12_DEAL[LEVEL][Number(process.argv.find((a) => a.startsWith("--deal="))?.slice(7) ?? 3)]!;
/** How far off the gold this hand settles, arrow by arrow (cm). */
const HAND = [[0.6, -0.8], [-1.2, 0.4], [4.5, 3], [0.2, 0.6], [-1, -1.4], [0.8, 0.2]] as const;
let down: { x: number; y: number; arrow: number; at: number; aimX: number; aimY: number } | null = null;
let to = { x: 0, y: 0 };
let calm = 0;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "bullseye", seed: SEED, winds: [], bullRev: 12, timeLimitMs: 63_000, ...(level === "normal" ? {} : { level }) }),
  over: (s: FpState) => s.ended !== 0,
  async start() {},
  async play(p, s: FpState, box) {
    if (!down) {
      if (s.phase !== FP_READY || s.tick - s.phaseTick < 14) return;
      down = { x: box.x + box.w * 0.46, y: box.y + box.h * 0.72, arrow: s.arrowIndex, at: s.tick, aimX: s.aimX, aimY: s.aimY };
      to = { x: down.x, y: down.y };
      calm = 0;
      return void (await p.down(down.x, down.y));
    }
    if (s.phase !== FP_DRAW) return;
    const boss = fpBossAt(s.setup.arrows[s.arrowIndex]!, s.tick);
    const w = fpReticle(s);
    const off = HAND[s.arrowIndex % HAND.length]!;
    // Finger px that would put the middle of the ring on the gold.
    const k = 390 / box.w;
    const want = { x: down.x + (s.aimX + (boss.x - w.cx) / 64 + off[0] * 4 - down.aimX) / FP_AIM_GAIN / k, y: down.y - (s.aimY + (boss.y - w.cy) / 64 + off[1] * 4 - down.aimY) / FP_AIM_GAIN / k };
    const e = s.tick - down.at < 34 ? 0.13 : 0.2;
    const next = { x: to.x + (want.x - to.x) * e, y: to.y + (want.y - to.y) * e };
    if (Math.hypot(next.x - to.x, next.y - to.y) > 0.25) (to = next), await p.move(to.x, to.y);
    if (s.breath === 1 && s.drawV >= FP_DRAW_MAX && ++calm > 26) (down = null), await p.up();
  },
};
