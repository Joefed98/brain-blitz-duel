/**
 * Regions' equality links (fillominoRev 4, 22 Dec 2026): the cells of a link hold the same number and stand in different
 * regions. Pure, and free of imports so fillomino.ts can use it; shared by phone and server.
 */

/** What a link's cells say so far. */
export type RegionLinkState = "open" | "equal" | "broken";

/**
 * One link's state. `broken`: two of its cells hold different numbers, or two of them are joined in one region.
 * `group`: each cell's region of touching equal numbers (−1 on blanks), as fillominoGroups gives it.
 */
export function regionLinkState(link: readonly number[], values: readonly number[], group: readonly number[]): RegionLinkState {
  const set = link.filter((c) => values[c]);
  for (let i = 0; i < set.length; i++)
    for (let j = i + 1; j < set.length; j++) if (values[set[i]!] !== values[set[j]!] || group[set[i]!] === group[set[j]!]) return "broken";
  return set.length === link.length ? "equal" : "open";
}

export function regionLinksHold(links: readonly (readonly number[])[], values: readonly number[], group: readonly number[]): boolean {
  return links.every((l) => regionLinkState(l, values, group) === "equal");
}
