// Helpers for the per-game picture lists in src/shots/.
export const LEVELS = ["easy", "normal", "hard", "expert"];
export const levels = (g, caps, page = g) => LEVELS.map((l, i) => ({ game: g, name: `${g}-${i + 1}-${l}`, url: `${page}.html?s=${l}`, cap: caps[i] }));
export const today = (g, page = g) => ({ game: g, name: `${g}-0-today-vs-proposed`, url: `compare.html?g=${g}${page !== g ? "&p=" + page : ""}`, cap: "Today (from the audit, PR 704) beside the proposal, both Normal." });
