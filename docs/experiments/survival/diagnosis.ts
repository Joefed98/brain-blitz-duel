// Retrospective only. The player never sees this analysis.
import {
  hoverGapTop,
  hoverBottom,
  hoverScrollOf,
  HOVER_DISC_X,
  HOVER_PILLAR_W,
  HOVER_SHIELD_R,
  type HoverState,
} from "../../../src/lib/arcade/hover";
type Band = [number, number];
// Over-approximate every vertical position at each exact speed and tap cooldown.
// Filling the holes between reachable positions can only add possible routes.
export function diagnosis(states: HoverState[], taps: number[]) {
  const end = states.at(-1)!;
  if (!end.crashed) return "alive";
  const p = end.pillars[end.gates],
    r = end.discR!;
  if (!p || end.y <= r || end.y >= hoverBottom(end) - r) return "boundary";
  const reveal = states.findIndex((s) => p.x0 - s.distance < 359.85 * 256);
  const a = states[reveal + 15];
  if (reveal < 0 || !a || a.shield || a.invuln || a.gates !== end.gates) return "other";
  const through = p.x0 + HOVER_PILLAR_W + r;
  if (
    a.pickups?.some(
      (u, i) =>
        !a.pickupsTaken?.includes(i) &&
        u.x0 >= a.distance + HOVER_DISC_X - HOVER_SHIELD_R - r &&
        u.x0 <= through + r + HOVER_SHIELD_R,
    )
  )
    return "pickup";
  let d = a.distance;
  const last = taps.filter((t) => t <= a.tick).at(-1) ?? -100;
  let layer = new Map<number, Band>([[a.vy * 10 + Math.min(9, a.tick + 1 - last), [a.y, a.y]]]);
  for (let tick = a.tick + 1; tick <= 3600; tick++) {
    d += hoverScrollOf(a, a.gates);
    if (d + HOVER_DISC_X >= through) break;
    const bands: Band[] = [];
    if (p.x0 - d >= HOVER_DISC_X + r) bands.push([r + 1, hoverBottom(a) - r - 1]);
    else {
      const main = hoverGapTop(p, tick);
      bands.push([main + r, main + p.gapH - r]);
      if (p.tightTop !== undefined) bands.push([p.tightTop + r, p.tightTop + p.tightH! - r]);
      if (p.gap2Top !== undefined) bands.push([p.gap2Top + r, p.gap2Top + p.gap2H! - r]);
    }
    const next = new Map<number, Band>();
    for (const [key, [lo, hi]] of layer) {
      const speed = Math.floor(key / 10),
        gap = key - 10 * speed;
      for (let tap = 0; tap <= (gap === 9 ? 1 : 0); tap++) {
        const v = tap ? -1664 : Math.min(2304, speed + 90),
          k = v * 10 + (tap ? 1 : Math.min(9, gap + 1));
        for (const [low, high] of bands) {
          const x = Math.max(low, lo + v),
            y = Math.min(high, hi + v);
          if (x > y) continue;
          const old = next.get(k);
          next.set(k, old ? [Math.min(x, old[0]), Math.max(y, old[1])] : [x, y]);
        }
      }
    }
    if (!next.size) return "blocked";
    layer = next;
  }
  return "open";
}
