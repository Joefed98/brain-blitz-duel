/**
 * Don't Break the Chain's signed look (December 2026): where the charms hang and how big they are drawn. Display only: the
 * dealt places (percent of the board) are mapped to the field, then charms that would touch are eased apart. The server reads
 * a tap by its charm's number, never by a place.
 */
import { easeApart } from "@/components/puzzles/ascend/ascendField";

export interface ChainFieldPlaces {
  /** A gem across its rim (px). */
  size: number;
  places: { x: number; y: number }[];
}
/** The cycle and the chain take this share of the stage, the charms the rest (112 of 615 px, 144 of 792). */
export const chainHeadHeight = (stage: number) => Math.round(Math.min(168, Math.max(92, stage * 0.1819)));

export function chainField(nodes: readonly { x: number; y: number }[], w: number, h: number): ChainFieldPlaces {
  let size = Math.min(80, h < 503 ? (58 * h) / 503 : 58 + ((h - 503) * 12) / 145, (70 * w) / 390);
  for (let attempt = 0; ; attempt++) {
    const apart = size * 1.243, box = { l: size * 0.61, r: w - size * 0.61, t: size * 0.55 + h * 0.012, b: h - size * 0.84 };
    const places = nodes.map((n) => ({ x: Math.min(box.r, Math.max(box.l, w * (0.041 + (n.x / 100) * 0.918))), y: Math.min(box.b, Math.max(box.t, h * ((n.y / 100) * 1.11 - 0.0375))) }));
    let closest = 0;
    for (let i = 0; i < 240 && closest < apart - 0.5; i++) closest = easeApart(places, apart, box);
    if (closest >= size * 1.1 || attempt === 12) return { size, places };
    size *= 0.97;
  }
}

/** The win's necklace on a stage: an oval of the board's charms, from the top charm round to the right. */
export function chainNecklace(nodes: readonly { x: number; y: number }[], w: number, h: number) {
  const cx = w / 2, cy = h * 0.559, rx = Math.min(w * 0.3487, h * 0.24), ry = h * 0.347, n = nodes.length;
  const order = nodes.map((_, i) => i).sort((a, b) => nodes[a]!.y - nodes[b]!.y);
  const slot = new Array<number>(n);
  order.forEach((node, at) => (slot[node] = at));
  const at = (k: number) => ({ x: cx + rx * Math.sin((k / n) * 2 * Math.PI), y: cy - ry * Math.cos((k / n) * 2 * Math.PI) });
  return { cx, cy, at, places: nodes.map((_, i) => at(slot[i]!)), gem: Math.min(152, 102.8 + 0.0621 * h, w * 0.4) };
}

/**
 * The hanging gems' art overlaps in the empty corners of the old square
 * buttons. Never let paint order pick a neighbour. Include a little cloth
 * on a single press. A drag needs a deliberate landing inside the second
 * gem. The choice never depends on which charm is correct.
 */
export function chainHit(field: ChainFieldPlaces, x: number, y: number, lift = false) {
  const hit = Math.max(44, Math.round(field.size));
  let index = -1;
  let best = Infinity;
  for (const [i, at] of field.places.entries()) {
    const dx = at.x - x;
    const dy = at.y - y;
    const d = dx * dx + dy * dy;
    if (lift ? d > (hit * 0.47) ** 2 : Math.max(Math.abs(dx), Math.abs(dy)) > hit / 2 + 5) continue;
    if (d < best) {
      best = d;
      index = i;
    }
  }
  return index;
}
