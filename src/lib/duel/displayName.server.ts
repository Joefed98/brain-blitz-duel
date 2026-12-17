/**
 * One cleaner for every name a player sets (rooms' create and join, the daily and
 * challenge starts, a room's names copied onto a challenge board) and the same character strip for chat.
 *
 * - NFKC, so full-width and styled letters read as their plain forms;
 * - control and format characters dropped (`\p{Cc}`, `\p{Cf}`: right-to-left overrides, zero-width joiners and
 *   spaces, soft hyphens), and lone surrogates (`\p{Cs}`);
 * - whitespace runs collapsed, then cut by code point (never half an emoji);
 * - refused when offensive (boardName.server.ts, checked on the name with accents and Cyrillic / Greek look-alikes
 *   folded to Latin letters, so "fυck" and "f\u200Buck" don't pass) or reserved (the app's own name, staff words).
 *
 * Server-only. Names already stored are never rewritten (rule 4); this applies to new names only. Since 10 Nov 2026
 * (accounts) the filter, reserved and look-alike rules are the shared names module's (src/lib/names/), and the length
 * is a guest name's 16 code points.
 */
import { cleanDisplayText, cutCodePoints, foldForCheck } from "@/lib/names/fold";
import { isOffensiveName, isReservedName, nameProblem } from "@/lib/names/names.server";
import { GUEST_NAME_MAX } from "@/lib/names/username";

import { NAME_REFUSED_MESSAGE } from "./boardName.server";
import { censor } from "./profanity.server";

export { cleanDisplayText, cutCodePoints, foldForCheck };

/**
 * The longest name, in code points: a guest name's 16 (src/lib/names/username.ts, 10 Nov 2026; 14 before). Rooms,
 * the daily and challenges all keep it.
 */
export const DISPLAY_NAME_MAX = GUEST_NAME_MAX;

export const NAME_RESERVED_MESSAGE = "That name is taken by the app. Pick another.";

/** A name ready to store: cleaned and cut to DISPLAY_NAME_MAX code points ("" when nothing is left). */
export function cleanDisplayName(raw: unknown): string {
  return cutCodePoints(cleanDisplayText(raw), DISPLAY_NAME_MAX);
}

/**
 * True when a name stands for the app or its staff (the shared list, src/lib/names/reserved.ts, read with
 * look-alikes folded: src/lib/names/names.server.ts).
 */
export function reservedName(name: string): boolean {
  return isReservedName(name);
}

/** Why a cleaned name can't be used, or null when it can (the shared check, src/lib/names/names.server.ts). */
export function nameRefusal(name: string): { message: string; reason: "offensive" | "reserved" } | null {
  const problem = nameProblem(name);
  if (problem === "offensive") return { message: NAME_REFUSED_MESSAGE, reason: "offensive" };
  if (problem === "reserved") return { message: NAME_RESERVED_MESSAGE, reason: "reserved" };
  return null;
}

/** A name copied from somewhere already stored (a room's players onto a challenge board): cleaned, else "Player". */
export function copiedDisplayName(raw: unknown): string {
  const name = cleanDisplayName(raw);
  return name && !nameRefusal(name) ? name : "Player";
}

/** Chat text: the same strip as names, whitespace collapsed, cut by code point. */
export function cleanChatText(raw: unknown, max: number): string {
  return cutCodePoints(cleanDisplayText(raw), max);
}

const CHAT_MASK = "★★★";

/** Neighbouring words read together: two of any length, or up to this many short ones ("fu ck", "ni gg er"). */
const CHAT_JOIN_MAX = 4;
const SHORT_PIECE = 3;

/**
 * Chat's mask: the room's word list (profanity.server.ts `censor`), then the one name test (names.server.ts
 * `isOffensiveName`: look-alikes, accents, "v" for "u", flag letters and backwards spellings) on every word, and
 * (L3, Dec 2026) on words read together, so a word spaced out letter by letter ("f u c k") or split across two
 * ("fu ck", "kill yourself") is masked too. A run of masked words becomes one mask; every other word is kept as typed.
 */
export function censorChat(text: string): string {
  const parts = censor(text).split(/(\s+)/);
  const at: number[] = []; // indices of the words in parts
  parts.forEach((part, i) => {
    if (part && !/^\s+$/.test(part)) at.push(i);
  });
  const words = at.map((i) => parts[i]!);
  const masked = words.map((word) => word === CHAT_MASK || isOffensiveName(word));
  const len = (word: string) => Array.from(word).length;

  // Letters typed one at a time: the whole run, read as one word.
  for (let i = 0; i < words.length; ) {
    let j = i;
    while (j < words.length && !masked[j] && len(words[j]!) === 1) j++;
    if (j - i >= 2 && isOffensiveName(words.slice(i, j).join(""))) for (let k = i; k < j; k++) masked[k] = true;
    i = Math.max(j, i + 1);
  }
  // A word split across neighbours: any two, or up to CHAT_JOIN_MAX short pieces, none already masked.
  for (let i = 0; i < words.length; i++) {
    for (let n = 2; n <= CHAT_JOIN_MAX && i + n <= words.length; n++) {
      const piece = words.slice(i, i + n);
      if (masked.slice(i, i + n).some(Boolean)) break;
      if (n > 2 && !piece.every((w) => len(w) <= SHORT_PIECE)) break;
      if (isOffensiveName(piece.join(""))) {
        for (let k = i; k < i + n; k++) masked[k] = true;
        break;
      }
    }
  }

  // Rebuild: each run of masked words (with the spaces between them) becomes one mask.
  const out: string[] = [];
  let w = 0;
  for (let i = 0; i < parts.length; i++) {
    const isWord = at[w] === i;
    if (!isWord) {
      const prev = w - 1;
      const between = prev >= 0 && w < words.length && masked[prev] && masked[w];
      if (!between) out.push(parts[i]!);
      continue;
    }
    if (masked[w]) {
      if (!(w > 0 && masked[w - 1] && at[w - 1] !== undefined)) out.push(CHAT_MASK);
    } else out.push(parts[i]!);
    w++;
  }
  return out.join("");
}
