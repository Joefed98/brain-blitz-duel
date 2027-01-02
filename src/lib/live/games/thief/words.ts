/**
 * Which words count in live Word Thief (docs/live/versus/thief.md): a fingerprint of each, never the words themselves. Made from
 * the solo game's own list by scripts/live-thief-words.ts, and held to it by live-thief-check.
 */
import { THIEF_WORD_PRINTS } from "./words.data";

/** One whole number for a word in capitals. */
export function thiefPrint(word: string): number {
  let h = 0x9e3779b9 ^ word.length;
  for (let i = 0; i < word.length; i++) {
    h = Math.imul(h ^ word.charCodeAt(i), 0x85ebca6b);
    h ^= h >>> 15;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 13;
  }
  return (h ^ (h >>> 16)) >>> 0;
}
export function thiefPack(words: readonly string[]): string {
  const all = [...new Set(words.map(thiefPrint))].sort((a, b) => a - b);
  let bytes = "";
  let was = 0;
  for (const n of all) {
    for (let d = n - was; ; d = Math.floor(d / 128)) {
      bytes += String.fromCharCode((d % 128) + (d >= 128 ? 128 : 0));
      if (d < 128) break;
    }
    was = n;
  }
  return btoa(bytes);
}
let known: Set<number> | null = null;
export function thiefKnows(word: string): boolean {
  if (!known) {
    known = new Set();
    const bytes = atob(THIEF_WORD_PRINTS);
    let [at, d, place] = [0, 0, 1];
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes.charCodeAt(i);
      d += (b % 128) * place;
      place *= 128;
      if (b >= 128) continue;
      at += d;
      known.add(at);
      [d, place] = [0, 1];
    }
  }
  return known.has(thiefPrint(word));
}
