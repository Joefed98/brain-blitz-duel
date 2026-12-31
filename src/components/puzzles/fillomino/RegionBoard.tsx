/**
 * Regions' board (signed December 2026): one moulded tile a square on the night ground, cream while blank and in its
 * number's colour once numbered (the givens a shade deeper with a heavier number), a gold line round every region of the
 * right size, a navy "=" badge on the linked squares. Shared by the play screen, the reveal, the intro still and the
 * tiles. Display only: the grid is the pointer's grid (useGridPointer maps the finger to a square from the grid's own
 * box, which the tiles sit inside). Look: src/polish-logic/fillomino.css.
 */
import { memo, useMemo, type CSSProperties, type ReactNode, type Ref } from "react";

import "@/polish-logic/fillomino.css";
import type { useGridPointer } from "@/components/puzzles/GridDrag";
import { fillominoGroups, fillominoNeighbours } from "@/lib/duel/fillomino";
import { regionLinkState } from "@/lib/duel/agreed/regionLinks";
import { RegionLinkBadge } from "@/puzzles/regionLinkMarks";

export type Tone = "given" | "entry" | "wrong";

/** The calm shades a finished region can take (display only; never "correct", just "the right size"). */
export const FILLOMINO_SHADES = 5;

/**
 * Finished regions' shades (display only): `shade[cell]` is 0…FILLOMINO_SHADES−1 for a cell in a group of exactly its
 * number, −1 elsewhere. Touching finished regions always get different shades. Deterministic: the regions are taken in
 * order of their smallest cell, each given the lowest shade its already-shaded neighbours leave free, with backtracking
 * when one is boxed in (the region map is planar, so 4 shades always exist; 5 leaves room). Pure; integers only.
 */
export function fillominoShades(size: number, values: readonly number[], shades = FILLOMINO_SHADES, groups = fillominoGroups(size, values)): number[] {
  const out = new Array<number>(size * size).fill(-1);
  const { group, cells } = groups;
  // Finished groups only, in order of their smallest cell (groups are found scanning cells in order, so already so).
  const done = cells.flatMap((members, id) => (members.length === values[members[0]!] ? [id] : []));
  if (!done.length) return out;
  const index = new Map<number, number>(done.map((id, i) => [id, i]));
  const adj: number[][] = done.map(() => []);
  done.forEach((id, i) => {
    const seen = new Set<number>();
    for (const c of cells[id]!) {
      for (const nb of fillominoNeighbours(size, c)) {
        const j = index.get(group[nb]!);
        if (j === undefined || j === i || seen.has(j)) continue;
        seen.add(j);
        adj[i]!.push(j);
      }
    }
  });
  const colour = new Array<number>(done.length).fill(-1);
  const place = (i: number): boolean => {
    if (i === done.length) return true;
    for (let k = 0; k < shades; k++) {
      if (adj[i]!.some((j) => colour[j] === k)) continue;
      colour[i] = k;
      if (place(i + 1)) return true;
    }
    colour[i] = -1;
    return false;
  };
  if (!place(0)) {
    // Unreachable on a grid (planar); kept total: fall back to the plain greedy pass, shades cycling.
    for (let i = 0; i < done.length; i++) {
      let k = 0;
      while (k < shades && adj[i]!.some((j) => colour[j] === k)) k++;
      colour[i] = k % shades;
    }
  }
  done.forEach((id, i) => {
    for (const c of cells[id]!) out[c] = colour[i]!;
  });
  return out;
}

/** A region's outline (display only), in cell units, as one SVG path; or only one square's share of it. */
function outline(size: number, members: readonly number[], only?: number): string {
  const set = new Set(members);
  let d = "";
  for (const cell of only === undefined ? members : [only]) {
    const r = Math.floor(cell / size);
    const c = cell % size;
    if (r === 0 || !set.has(cell - size)) d += `M${c} ${r}H${c + 1}`;
    if (r === size - 1 || !set.has(cell + size)) d += `M${c} ${r + 1}H${c + 1}`;
    if (c === 0 || !set.has(cell - 1)) d += `M${c} ${r}V${r + 1}`;
    if (c === size - 1 || !set.has(cell + 1)) d += `M${c + 1} ${r}V${r + 1}`;
  }
  return d;
}

/** The finish drawn on the board: the win's wave, or the loss's shaded squares. */
export type FillominoFinish = "win" | "loss" | null;

/** The groups on the board, by their first square, with how each stands. */
export function regionsOnBoard(size: number, values: readonly number[], groups = fillominoGroups(size, values)): { members: number[]; n: number; done: boolean; over: boolean }[] {
  return groups.cells
    .map((members) => {
      const n = values[members[0]!]!;
      return { members, n, done: members.length === n, over: members.length > n };
    })
    .sort((a, b) => Math.min(...a.members) - Math.min(...b.members));
}

/** One grouping for the edges, tiles, link badges, spoken status and effects of this board. */
export function regionDisplay(size: number, values: readonly number[], links?: readonly (readonly number[])[]) {
  const groups = fillominoGroups(size, values);
  const regions = regionsOnBoard(size, values, groups);
  const done = new Set<number>();
  const over = new Set<number>();
  const broken = new Set<number>();
  for (const r of regions) {
    if (!r.done && !r.over) continue;
    const set = r.done ? done : over;
    for (const c of r.members) set.add(c);
  }
  links?.forEach((link, i) => {
    if (regionLinkState(link, values, groups.group) === "broken") broken.add(i);
  });
  const shade = fillominoShades(size, values, FILLOMINO_SHADES, groups);
  return { group: groups.group, regions, done, over, broken, shade };
}

type Display = ReturnType<typeof regionDisplay>;
type Dressing = { over?: ReactNode; under?: ReactNode };

/** A cursor step changes only the squares the cursor leaves and reaches. */
const RegionCell = memo(function RegionCell({
  cell, value, given, shade, wrong, picked, ghost, link, linkCount, broken, worn,
}: {
  cell: number;
  value: number;
  given: boolean;
  shade: number;
  wrong: boolean;
  picked: boolean;
  ghost: number;
  link: number;
  linkCount: number;
  broken: boolean;
  worn: Dressing | null | undefined;
}) {
  return (
    <div
      data-cell={cell}
      data-fm-cell={cell}
      data-shade={shade >= 0 ? shade : undefined}
      data-missed={ghost ? "" : undefined}
      data-size={value || undefined}
      data-given={given ? "" : undefined}
      className={`rgn-cell${shade >= 0 ? " fillomino-done" : ""}${wrong ? " fillomino-over" : ""}${picked ? " rgn-picked" : ""}`}
    >
      {worn?.under}
      <span className="rgn-tile">
        {value ? <span className="rgn-num">{value}</span> : ghost ? <span className="rgn-num rgn-ghost">{ghost}</span> : null}
        {link >= 0 ? <RegionLinkBadge link={link} of={linkCount} broken={broken} /> : null}
        {worn?.over}
      </span>
    </div>
  );
});

export function FillominoBoard({
  size,
  values,
  tones,
  selected,
  small = false,
  fill = false,
  pointer,
  checks = true,
  display,
  ghosts,
  finish = null,
  boardRef,
  links,
  dress,
}: {
  size: number;
  values: readonly number[];
  tones: readonly Tone[];
  selected?: number | null;
  small?: boolean;
  /** The play screen: the board takes its frame's height too, so its squares may stand taller than wide. */
  fill?: boolean;
  pointer?: ReturnType<typeof useGridPointer>;
  /** Edge finished regions in gold and flag oversized groups (the live board; the reveal colours by the solution). */
  checks?: boolean;
  /** In play the stage already has these groups for the sounds and effects. */
  display?: Display;
  /** Reveal: the solution; a blank square shows its number faintly in a dashed ring. */
  ghosts?: readonly number[] | undefined;
  /** The round's finish, drawn on the board. */
  finish?: FillominoFinish;
  /** The board (effects find the squares inside it). */
  boardRef?: Ref<HTMLDivElement>;
  /** fillominoRev 4: the linked squares, a badge in the corner of each. */
  links?: readonly (readonly number[])[] | undefined;
  /** The finish's own pieces on a square. */
  dress?: ((cell: number) => Dressing | null) | undefined;
}) {
  const state = useMemo(
    () => checks ? display ?? regionDisplay(size, values, links) : null,
    [checks, display, size, values, links],
  );
  // The pointer handlers must always see the current tool. The tiles need not run on a tool or clock change.
  const tiles = useMemo(() => values.map((value, cell) => {
    const link = links?.findIndex((l) => l.includes(cell)) ?? -1;
    return (
      <RegionCell
        key={cell}
        cell={cell}
        value={value}
        given={tones[cell] === "given"}
        shade={state?.shade[cell] ?? -1}
        wrong={tones[cell] === "wrong" || !!state?.over.has(cell)}
        picked={cell === selected}
        ghost={value ? 0 : ghosts?.[cell] ?? 0}
        link={link}
        linkCount={links?.length ?? 0}
        broken={!!state?.broken.has(link)}
        worn={dress?.(cell)}
      />
    );
  }), [values, links, tones, state, selected, ghosts, dress]);
  return (
    <div ref={boardRef} data-fillomino-tray="" data-finish={finish ?? undefined} className={`rgn-board${small ? " rgn-small" : ""}${fill ? " rgn-fill" : ""}`} style={{ "--n": size } as CSSProperties}>
      <div
        ref={pointer?.ref}
        {...(pointer ? pointer.handlers : {})}
        data-fillomino-board=""
        className="rgn-grid select-none"
        data-logic2="fillomino"
        style={{
          ...(pointer?.handlers.style ?? {}),
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`,
        }}
      >
        {tiles}
      </div>
      {state ? <RegionEdges size={size} display={state} finish={finish} /> : null}
    </div>
  );
}

const RegionEdges = memo(function RegionEdges({ size, display, finish }: { size: number; display: Display; finish: FillominoFinish }) {
  const edged = display.regions.filter((r) => r.done || r.over);
  if (!edged.length) return null;
  return (
    <svg aria-hidden="true" className="rgn-edges" viewBox={`0 0 ${size} ${size}`} preserveAspectRatio="none">
      {(finish === "win" ? edged.flatMap((r) => r.members.map((c) => ({ r, c }))) : []).map(({ r, c }) => {
        // The win's wave moves every square by itself, so each brings its own share of its region's line.
        const d = outline(size, r.members, c);
        return d ? (
          <g key={c} data-rim={c} style={{ transformOrigin: `0px ${Math.floor(c / size)}px` }}>
            <path d={d} className="rgn-edge-seat" vectorEffect="non-scaling-stroke" />
            <path d={d} className="rgn-edge" vectorEffect="non-scaling-stroke" />
          </g>
        ) : null;
      })}
      {(finish === "win" ? [] : [...edged]).sort((a, b) => Number(a.over) - Number(b.over)).map((r) => {
        const d = outline(size, r.members);
        return (
          <g key={r.members[0]} data-fm-edge={r.over ? "over" : "done"}>
            <path d={d} className="rgn-edge-seat" vectorEffect="non-scaling-stroke" />
            <path d={d} className="rgn-edge" vectorEffect="non-scaling-stroke" />
          </g>
        );
      })}
    </svg>
  );
});
