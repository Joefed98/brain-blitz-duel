/**
 * Regions' equality links on screen (fillominoRev 4, 22 Dec 2026; the signed December look): a navy badge in the corner of
 * every linked square, "=" on a board with one link and the link's own shape where there are several, so each square shows
 * which others it matches. Red while the link cannot hold. Display only.
 */
import type { FillominoPuzzleData } from "@/lib/duel/types";
import { fillominoGroups } from "@/lib/duel/fillomino";
import { regionLinkState } from "@/lib/duel/agreed/regionLinks";

const SHAPES = [
  { name: "circle", path: "M9 4.9a4.1 4.1 0 1 0 0 8.2a4.1 4.1 0 0 0 0-8.2Z" },
  { name: "triangle", path: "M9 4.2 13.6 12.4H4.4Z" },
  { name: "diamond", path: "M9 3.9 14.1 9 9 14.1 3.9 9Z" },
] as const;

export function RegionLinkBadge({ link, of, broken = false }: { link: number; of: number; broken?: boolean }) {
  return (
    <svg aria-hidden="true" data-region-link={link} data-broken={broken ? "" : undefined} viewBox="0 0 18 18" className="rgn-link">
      <circle cx="9" cy="9" r="9" className="rgn-link-disc" />
      <path d={of > 1 ? SHAPES[link % SHAPES.length]!.path : "M4 6H14V8H4ZM4 10H14V12H4Z"} className="rgn-link-mark" />
    </svg>
  );
}

/** Every link in words ("circle: 4 = ?"), for screen readers: the badges show it on the board. */
export function regionLinkWords(
  puzzle: Pick<FillominoPuzzleData, "size" | "links">,
  values: readonly number[],
  group: readonly number[] = fillominoGroups(puzzle.size, values).group,
): string {
  const links = puzzle.links ?? [];
  return links
    .map((link, i) => {
      const broken = regionLinkState(link, values, group) === "broken";
      const differ = new Set(link.map((c) => values[c]).filter(Boolean)).size > 1;
      const name = links.length > 1 ? `${SHAPES[i % SHAPES.length]!.name}: ` : "Linked squares: ";
      return `${name}${link.map((c) => values[c] || "blank").join(" and ")}${broken ? (differ ? ", they differ" : ", they have joined") : ""}.`;
    })
    .join(" ");
}
