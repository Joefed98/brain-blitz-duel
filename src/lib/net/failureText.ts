/**
 * Never show a raw error to a player (journeys fixes, Dec 2026, B6). The server's own refusals are whole plain
 * sentences ("That room is full (16 players)."); a library's or the network's own text ("Invariant failed",
 * "Failed to fetch", "Load failed") is not, and goes by its plain fallback instead.
 */
const TECHNICAL =
  /invariant|failed to fetch|load failed|networkerror|network error|fetch|typeerror|referenceerror|syntaxerror|unexpected|undefined|\bnull\b|\bjson\b|abort|timeout|timed out|[{}<>[\]]|\bat \S+\.\S+|status|\bhttp|\b[45]\d\d\b|\bstack\b|\bexception\b/i;

/** True for a sentence of ours that a player can be shown as it is. */
export function isPlainSentence(message: unknown): message is string {
  if (typeof message !== "string") return false;
  const text = message.trim();
  if (text.length < 8 || text.length > 160) return false;
  if (!/^[A-Z]/.test(text) || !/[.?!)]$/.test(text) || !text.includes(" ")) return false;
  return !TECHNICAL.test(text);
}

/** What to tell the player about a caught error: its own plain sentence, else `fallback`. */
export function plainFailure(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return isPlainSentence(message) ? message : fallback;
}
