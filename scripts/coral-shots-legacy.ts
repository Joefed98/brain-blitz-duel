/**
 * Coral Pop before bubbleRev 17: a digest of scripted runs on every older stamp and level, recorded on the tree before the
 * earned shots (claude/batch-dec30 at 18fdbb37b, 2 Jan 2027). coral-shots-check plays them again and compares.
 *
 *   bun scripts/coral-shots-legacy.ts --record   (only on a tree without bubbleRev 17: it refuses otherwise)
 */
import { readFileSync, writeFileSync } from "node:fs";
import * as B from "../src/lib/arcade/bubble";
import { rngBelow, type ArcadeInputEvent } from "../src/lib/arcade/engine";

export const LEGACY_FILE = new URL("./fixtures/coral-shots-legacy.json", import.meta.url);
const LEVELLED: Readonly<Record<number, readonly string[]>> = { 12: ["normal", "easy", "hard", "expert"], 13: ["normal", "easy", "hard", "expert"], 14: ["normal", "expert"], 15: ["normal", "easy", "hard", "expert"], 16: ["normal", "easy", "hard", "expert"] };
const SEEDS = 6;

const fold = (h: number, text: string): number => {
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
};
/** One run: seeded releases (and swaps, which older stamps refuse) as soon as the gun is free, every state folded in. */
function digest(rev: number | undefined, level: string, seed: number): string {
  const game = B.bubbleGameFor(rev, level);
  const ranges = B.bubbleInputRangesFor(rev);
  let rng = seed * 7919 + (rev ?? 1);
  const draw = (n: number) => {
    const d = rngBelow(rng, n);
    rng = d.state;
    return d.value;
  };
  let s = game.init(seed) as B.BubState;
  let h = fold(0x811c9dc5, JSON.stringify(s));
  while (!game.isOver(s)) {
    let e: ArcadeInputEvent | null = null;
    if (!s.flightColour && s.tick % 7 === 0)
      e = ranges.length > 1 && draw(5) === 0
        ? { t: s.tick + 1, k: B.BUB_INPUT_SWAP, a: 0, b: 0, c: 0, d: 0 }
        : { t: s.tick + 1, k: B.BUB_INPUT_SHOT, a: draw(2800) - 1400, b: -300 - draw(1200), c: ranges[0]!.c[1] ? draw(3) : 0, d: 0 };
    s = game.step(s, e) as B.BubState;
    if (s.tick % 60 === 0) h = fold(h, String(B.bubCheckpoint(s).checksum));
  }
  return `${game.score(s)}:${s.tick}:${s.shots}:${fold(h, JSON.stringify(s)).toString(16)}`;
}
export function legacyDigests(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rev of [undefined, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
    for (const level of LEVELLED[rev ?? 0] ?? ["normal"])
      for (let n = 0; n < SEEDS; n++) out[`${rev ?? "none"}/${level}/${n}`] = digest(rev, level, 1000 + n * 977);
  return out;
}
export const readLegacy = (): Record<string, string> => JSON.parse(readFileSync(LEGACY_FILE, "utf8")) as Record<string, string>;

if (import.meta.main) {
  if (!process.argv.includes("--record")) process.exit(0);
  if ("BUB_REV_SHOTS" in B) {
    console.log("coral-shots-legacy: this tree has bubbleRev 17; the record is only ever taken without it");
    process.exit(1);
  }
  writeFileSync(LEGACY_FILE, `${JSON.stringify(legacyDigests(), null, 1)}\n`);
  console.log("recorded");
}
