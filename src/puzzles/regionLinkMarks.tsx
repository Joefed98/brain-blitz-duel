/**
 * Regions' equality links on screen (fillominoRev 4, 22 Dec 2026): the same small shape in the corner of every linked
 * square, and one line a link under the board, red while it cannot hold. Display only.
 */
import type { FillominoPuzzleData } from "@/lib/duel/types";
import { fillominoGroups } from "@/lib/duel/fillomino";
import { regionLinkState } from "@/lib/duel/agreed/regionLinks";

const SHAPES = [
  { name: "circle", path: "M5 1a4 4 0 1 0 0 8a4 4 0 0 0 0-8Z" },
  { name: "triangle", path: "M5 1 9.4 9H.6Z" },
  { name: "diamond", path: "M5 .4 9.6 5 5 9.6.4 5Z" },
] as const;

export function RegionLinkMark({ link, className, style }: { link: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden="true" data-region-link={link} viewBox="0 0 10 10" fill="currentColor" className={className} style={style}>
      <path d={SHAPES[link % SHAPES.length]!.path} />
    </svg>
  );
}

/** "● 4 = ?" for each link; red, with the reason, when its squares differ or have joined into one region. */
export function RegionLinkRow({ puzzle, values }: { puzzle: Pick<FillominoPuzzleData, "size" | "links">; values: readonly number[] }) {
  const { group } = fillominoGroups(puzzle.size, values);
  return (
    <ul data-region-links="" className="m-0 flex w-full list-none flex-wrap items-center justify-center gap-x-4 gap-y-1 p-0 text-sm font-bold">
      {(puzzle.links ?? []).map((link, i) => {
        const state = regionLinkState(link, values, group);
        const differ = new Set(link.map((c) => values[c]).filter(Boolean)).size > 1;
        const shown = link.map((c) => values[c] || "?");
        const why = state === "broken" ? (differ ? "differ" : "joined") : null;
        return (
          <li key={i} data-link-state={state} className={`flex items-center gap-1 ${why ? "text-[color:var(--jz-red)]" : ""}`}>
            <span className="sr-only">{SHAPES[i % SHAPES.length]!.name}</span>
            <RegionLinkMark link={i} style={{ width: 12, height: 12 }} />
            <span>{shown.join(why ? " ≠ " : " = ")}</span>
            {why ? <span className="font-normal">{why}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}
