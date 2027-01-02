import { BT2_INPUT_FIRE, BT2_INPUT_TAP, BT2_RELOAD_TICKS } from "../../../src/lib/arcade/bastionTank";
import { bastionValleyGamesOf, valleyCharge, valleyFlight, valleyOpen, valleySet, valleyTankRects, VALLEY_LENGTH, type ValleyRect, type ValleyTank } from "../../../src/lib/arcade/bastionValley";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { play, stampOf } from "../bands";
import { personFor, type Player, type Strength } from "../lib";

/**
 * Iron Wall's second pair of hands (2 Jan 2027), written apart from the first and with no look ahead in the sim: it sees where each
 * tank is and how it moved in the last quarter second, leads by what it reckons the shell's flight to be, and picks by eye.
 *   beginner  fires at whatever is nearest the wall, mostly at its middle, and breaks a part only now and then
 *   good      knows to open a tank up and to silence a cannon that is nearly charged, but is late to notice and misjudges the lead
 *   master    stops what would reach the wall, silences what would fire, opens every Medium and Heavy and finishes it through the gap
 */
const HANDS: Record<Strength, { shot: number; see: number; aim: number; lead: number; knows: number; tap: number }> = {
  beginner: { shot: 62, see: 45, aim: 11, lead: 0.5, knows: 0.35, tap: 0.4 },
  good: { shot: 46, see: 28, aim: 7, lead: 0.3, knows: 0.85, tap: 0.75 },
  master: { shot: 31, see: 15, aim: 3, lead: 0.1, knows: 1, tap: 0.97 },
};
type Part = "tracks" | "hull" | "turret";
const mid = (r: ValleyRect): [number, number] => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];

export const player: Player = (p, strength, level) => {
  const human = personFor("bastion2", p.seed, strength), h = HANDS[strength], rev = stampOf(p)!;
  const game = bastionValleyGamesOf(rev)[level], zoneW = valleySet(level, rev).zoneW;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - human.u())) * Math.cos(2 * Math.PI * human.u());
  let s = game.init(p.seed);
  const events: ArcadeInputEvent[] = [];
  /** Each tank as it was a quarter of a second ago, and when it was first seen. */
  const past: Map<number, ValleyTank>[] = [];
  const first = new Map<number, number>();
  let ready = 40, reload = -1, tapAt = -1, hitTap = false;
  const pick = (): { t: ValleyTank; part: Part } | null => {
    const due = (t: ValleyTank): number => {
      const walk = t.tracks ? (VALLEY_LENGTH[t.road]! * 256 - t.d) / Math.max(1, t.v) : 4000;
      const fire = t.gun && valleyCharge(s, t) > 60 ? t.fireAt - s.tick : 4000;
      return Math.min(walk, fire);
    };
    const coming = s.shells.length;
    const list = s.tanks.filter((t) => s.tick - first.get(t.i)! >= h.see && !(t.hp === 1 && coming > 0 && s.shells.some((x) => Math.abs(x.x - valleyTankRects(t).cx) < 30)));
    if (!list.length) return null;
    list.sort((a, b) => (strength === "beginner" ? valleyTankRects(a).z - valleyTankRects(b).z : due(a) - due(b) || a.hp - b.hp));
    const t = list[0]!;
    if (human.u() > h.knows) return { t, part: "hull" };
    if (valleyOpen(t, "tracks")) return t.gun && valleyCharge(s, t) > 150 && t.hp > 3 ? { t, part: "turret" } : { t, part: "tracks" };
    if (valleyOpen(t, "turret")) return t.tracks && t.hp > 3 && due(t) < 260 ? { t, part: "tracks" } : { t, part: "turret" };
    if (t.hp < 3) return { t, part: "hull" };
    return { t, part: t.gun && valleyCharge(s, t) > 60 ? "turret" : "tracks" };
  };
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    for (const q of s.tanks) if (!first.has(q.i)) first.set(q.i, s.tick);
    past.push(new Map(s.tanks.map((q) => [q.i, q])));
    if (past.length > 16) past.shift();
    let input: ArcadeInputEvent | null = null;
    if (s.reloadAt >= 0) {
      if (s.reloadAt !== reload) {
        reload = s.reloadAt;
        hitTap = human.u() < h.tap;
        tapAt = s.reloadAt + Math.round(((s.zone + zoneW * (hitTap ? 0.5 + gauss() * 0.15 : 1.8)) * BT2_RELOAD_TICKS) / 1000);
      }
      if (t >= tapAt && s.reloadTap === 0) input = { t, k: BT2_INPUT_TAP, a: 0, b: 0, c: 0, d: 0 };
    } else if (t >= ready && s.cool <= 1 && s.mag > 0) {
      const want = pick();
      ready = t + 8;
      if (want) {
        const now = mid(valleyTankRects(want.t)[want.part]);
        const old = past[0]!.get(want.t.i);
        const was = old ? mid(valleyTankRects(old)[want.part]) : now;
        const k = want.t.tracks ? (valleyFlight(now[1]) / Math.max(1, past.length - 1)) * (1 + gauss() * h.lead) : 0;
        const x = now[0] + (now[0] - was[0]) * k + gauss() * h.aim, y = now[1] + (now[1] - was[1]) * k + gauss() * h.aim;
        input = { t, k: BT2_INPUT_FIRE, a: Math.max(0, Math.min(390, Math.round(x))), b: Math.max(0, Math.min(720, Math.round(y))), c: 0, d: 0 };
        ready = t + Math.max(18, Math.round(h.shot * (1 + gauss() * 0.15)));
      }
    }
    if (input) events.push(input);
    s = game.step(s, input);
  }
  return play(p, { events });
};
