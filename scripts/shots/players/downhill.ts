/** Downhill's clip player: one finger that slides to steer, flicks down to push and holds still to tuck (or the phone's tilt). */
import { DH_BEAT, DH_LEAN_MAX, type DownhillState } from "../../../src/lib/arcade/downhill";
import { DOWNHILL3_DEAL } from "../../../src/lib/duel/downhillDealV3.server";
import { downhillObjectives, cameraSeen, downhillPlan } from "../../downhill-oracle";
import type { Play } from "../play-lib";
import type { ClipPlayer } from "../sports-controls-clip";

const TILT = process.argv.includes("--tilt");
const memory = new Set<number>();
let plan = { lean: 0, tuck: false, push: false };
let finger: { x0: number; x: number; y: number; swipe: number } | null = null;
let deg = 0;

export const player: ClipPlayer = {
  puzzle: (level) => ({ type: "downhill", seed: DOWNHILL3_DEAL[level as "normal"][0], downhillRev: 3, timeLimitMs: 123_000, ...(level === "normal" ? {} : { level }) }),
  over: (s: DownhillState) => s.ended !== 0,
  async start(p: Play) {
    if (!TILT) return;
    await p.page.locator("[data-downhill-tilt]").tap();
    await p.tick(2);
    await tiltTo(p, 0);
  },
  async play(p, s: DownhillState, box) {
    const k = box.w / 390;
    if (s.tick % 4 === 0) plan = downhillPlan(s, cameraSeen(s, downhillObjectives(s), memory));
    if (TILT) {
      // The phone turns at most 3 degrees a tick; a finger rests on the screen to tuck.
      const want = plan.lean === 0 ? 0 : Math.sign(plan.lean) * (2 + (20 * Math.abs(plan.lean)) / DH_LEAN_MAX);
      deg += Math.max(-3, Math.min(3, want - deg));
      await tiltTo(p, deg);
      if (!finger) await p.down(box.x + 300 * k, box.y + 560 * k), (finger = { x0: 0, x: 0, y: 0, swipe: 0 });
      return;
    }
    if (!finger) {
      finger = { x0: box.x + box.w / 2, x: box.x + box.w / 2, y: box.y + 560 * k, swipe: 0 };
      await p.down(finger.x, finger.y);
      return;
    }
    const want = finger.x0 + (plan.lean * 70 * k) / DH_LEAN_MAX;
    const dx = Math.max(-16, Math.min(16, want - finger.x));
    if (finger.swipe > 0) {
      finger.y += 12;
      finger.swipe--;
      await p.move(finger.x, finger.y);
    } else if (s.flat > 0 && s.tuck === 0 && Math.abs(plan.lean) < 8 && s.flat % DH_BEAT === DH_BEAT - 6 && finger.y < box.y + 620 * k) {
      finger.swipe = 5;
    } else if (finger.y > box.y + 560 * k) {
      finger.y = Math.max(box.y + 560 * k, finger.y - 6);
      finger.x += dx;
      await p.move(finger.x, finger.y);
    } else if (Math.abs(dx) >= 1) {
      finger.x += dx;
      await p.move(finger.x, finger.y);
    }
  },
};

const tiltTo = (p: Play, gamma: number) => p.page.evaluate((g) => window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 0, beta: 40, gamma: g })), gamma).then(() => undefined);
