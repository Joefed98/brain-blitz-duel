/** Mockup page only: the signed deck on the signed baize, for the card games' scenes. */
import { drawBaize, drawSignedCard, signedCount, signedHalo, signedSlot } from "../../../../../../src/lib/arcade/cards/signedDeck.renderer";
import { cardOf } from "../../../../../../src/lib/arcade/cards/cards";
import { pieces, type C, type Env, type Key, type Spot } from "./kit";
const SUITS = "SHDC";
/** "H7" is the seven of hearts, "S1" the ace of spades, "S13" the king. */
export const card = (id: string) => cardOf(SUITS.indexOf(id[0]!), Number(id.slice(1)));
export const baize = (e: Env) => drawBaize(e.g, 390, e.size.height);
export function face(c: C, id: string, s: Partial<Spot> & { x: number; y: number }, w: number, h: number, extra: object = {}) {
  const d = s.down ?? 0, flip = Math.abs(Math.cos(Math.PI * d));
  c.save(); c.globalAlpha *= s.a ?? 1;
  drawSignedCard(c, id === "back" ? -1 : card(id), s.x, s.y, s.w || w, s.h || h, { down: d >= 0.5, flipW: Math.max(0.04, flip), glow: s.glow ?? 0, mint: s.mint ?? 0, dim: s.dim ?? 0, lift: s.lift ?? 0, turn: s.turn ?? 0, shade: s.shade ?? 0, index: 0.19, ...extra } as any);
  c.restore();
}
/** Lays the keyed cards for this moment; a gold light stands behind each lit one, as on the live table. */
export function deal(e: Env, keys: readonly Key[], w: number, h: number) {
  const all = pieces(keys, e.t, w, h);
  for (const { s } of all) if (s.glow > 0.02 && s.lift < 0.3) signedHalo(e.g, s.x, s.y, s.w || w, s.h || h, s.glow * 0.5 * s.a);
  for (const { id, s } of all) face(e.g, id.split("#")[0]!, { ...s, glow: s.glow * 0.55 }, w, h);
  return all;
}
export const count = signedCount;
export const slot = signedSlot;
/** x places for `n` cards of width `w` across a row, at most `step` apart. */
export const row = (n: number, w: number, step: number, y: number, mid = 195): { x: number; y: number }[] => { const st = Math.min(step, (374 - w) / Math.max(1, n - 1)); const left = mid - (st * (n - 1) + w) / 2; return Array.from({ length: n }, (_, i) => ({ x: left + i * st, y })); };
export const lay = (ids: string, w: number, step: number, y: number, more: Partial<Spot> = {}, mid = 195): Record<string, Partial<Spot>> => { const list = ids.split(" ").filter(Boolean), at = row(list.length, w, step, y, mid); return Object.fromEntries(list.map((id, i) => [id, { ...at[i]!, z: i, ...more }])); };
