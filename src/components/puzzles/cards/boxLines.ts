/**
 * The card games' signed result lines, from the stored result alone (roundEnd.line, docs/build-dec-2026/README.md). A signed
 * line the server stores nothing for (the pair that cleared a Mahjong board, the row that made the best hand, how many suits
 * were started, how many runs a hand held) is not written: null keeps the reveal's own line.
 */
import type { StoredRun } from "@/lib/roundEnd/storedRun";

const COUNT = ["No", "One", "Two", "Three", "Four", "Five"] as const;

/** A stored count in words ("Two peaks"), or null when it is not a small whole number. */
function counted(value: unknown, one: string): string | null {
  const word = typeof value === "number" ? COUNT[value] : undefined;
  return word ? `${word} ${one}${value === 1 ? "" : "s"}` : null;
}

export function freecellBoxLine({ extra }: StoredRun): string | null {
  return extra["finished"] === true && typeof extra["moves"] === "number"
    ? `All four suits home in ${extra["moves"]} moves.`
    : null;
}

export function summitBoxLine({ extra }: StoredRun): string | null {
  if (extra["finished"] === true) return "All three peaks cleared.";
  const peaks = counted(extra["peaks"], "peak");
  return peaks && `${peaks} cleared.${extra["stockLeft"] === 0 ? " Stock empty." : ""}`;
}

/** A grid the clock caught. A finished grid keeps the reveal's sum, rows and named column together. */
export function fiveHandsBoxLine({ extra }: StoredRun): string | null {
  if (extra["finished"] !== false) return null;
  const rows = counted(extra["made"], "row");
  return rows && `${rows} scored in time.`;
}

export function rummyBoxLine({ extra }: StoredRun): string | null {
  return extra["out"] === true && typeof extra["turns"] === "number"
    ? `Out in ${extra["turns"]} turn${extra["turns"] === 1 ? "" : "s"}.`
    : null;
}
