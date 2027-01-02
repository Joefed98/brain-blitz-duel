/**
 * Return to Sender's lazy plays (senderRev 1; Codex's review of the idea, 27 Dec 2026): dragging instead of aiming, which must not pay.
 * The deal builder leaves out any seed one of them takes to SENDER_LAZY_MOST, and sender-check plays them.
 *
 *  - drag: catches a missile, waits until it is yours and pushes the well at its ship, never letting go.
 *  - nudge: carries it as near its ship as the well goes, then lets go with an average hand's lag and timing.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { SENDER_INPUT_HOLD, SENDER_INPUT_LIFT, SENDER_LEVELS, SENDER_REV_FIRST, SENDER_SHIP_R, SENDER_WELL_BOTTOM, SENDER_WELL_TOP, senderGameFor, type SenderRev, type SenderState } from "../src/lib/arcade/sender";
import type { Level } from "../src/lib/levels/levels";
import { Human } from "./arcade-skill-bands/human";

export const SENDER_LAZY = ["drag", "nudge"] as const;
export type SenderLazy = (typeof SENDER_LAZY)[number];
/** No dealt seed lets a lazy play score this much. */
export const SENDER_LAZY_MOST = 190;

const U = 256;
const clamp = (v: number, lo: number, hi: number) => Math.round(Math.max(lo, Math.min(hi, v)));
export function senderLazyRun(seed: number, level: Level, play: SenderLazy, rev: SenderRev = SENDER_REV_FIRST): SenderState {
  const game = senderGameFor(level, rev);
  const human = new Human("sender", seed, "average");
  let s = game.init(seed);
  let release = 0;
  while (!game.isOver(s)) {
    const send = (k: number, a = 0, b = 0): ArcadeInputEvent => ({ t: s.tick + 1, k, a, b, c: 0, d: 0 });
    let ev: ArcadeInputEvent | null = null;
    if (!s.well) {
      release = 0;
      const m = s.cool ? undefined : s.missiles.filter((q) => !q.yours && q.y > 180 * U && q.y < 640 * U).sort((a, b) => b.y - a.y)[0];
      if (m) {
        // Beside its path, a little way on.
        const a = (m.angle / 65536) * Math.PI * 2;
        const x = m.x / U + Math.cos(a) * 55;
        const side = x < 195 ? 46 : -46;
        ev = send(SENDER_INPUT_HOLD, clamp(x - Math.sin(a) * side, 12, 378), clamp(m.y / U + Math.sin(a) * 55 + Math.cos(a) * side, SENDER_WELL_TOP, 680));
      }
    } else if (release) {
      if (s.tick >= release) {
        ev = send(SENDER_INPUT_LIFT);
        release = 0;
      }
    } else {
      const well = s.well;
      const held = s.missiles.filter((m) => m.caught && m.yours);
      const m = held.find((h) => s.ships.some((q) => q.id === h.from));
      const ship = m && s.ships.find((q) => q.id === m.from);
      if (m && ship) {
        const dx = (ship.x - m.x) / U;
        const dy = (ship.y - m.y) / U;
        const a = (m.angle / 65536) * Math.PI * 2;
        const near = Math.hypot(dx, dy) < SENDER_SHIP_R[ship.kind] + 60 || well.y <= (SENDER_WELL_TOP + 2) * U || well.t > SENDER_LEVELS[level].hold * 0.6;
        const points = dx * Math.cos(a) + dy * Math.sin(a) > 0 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < SENDER_SHIP_R[ship.kind];
        if (play === "nudge" && near && points) release = s.tick + Math.max(1, human.lagTicks() + human.timingTicks(1));
        ev = send(SENDER_INPUT_HOLD, clamp(ship.x / U, 10, 380), clamp(ship.y / U + (play === "nudge" ? 70 : 25), SENDER_WELL_TOP, SENDER_WELL_BOTTOM));
      } else if (held.length || (!s.missiles.some((q) => q.caught) && well.t > 60)) ev = send(SENDER_INPUT_LIFT);
    }
    s = game.step(s, ev);
  }
  return s;
}
/** The best any lazy play does on a seed. */
export const senderLazyBest = (seed: number, level: Level, rev: SenderRev = SENDER_REV_FIRST): number => Math.max(...SENDER_LAZY.map((p) => senderGameFor(level).score(senderLazyRun(seed, level, p, rev))));
