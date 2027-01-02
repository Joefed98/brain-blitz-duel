/**
 * Colour Flood's board (signed December 2026): every patch one moulded piece of paint on the dark tray, lit along its top
 * and left, shaded along its foot and right; Expert's stones are bolted slate. The two corners carry their fronts' letters
 * until the fronts are one. Display only: every piece stands inside its own squares. Look: src/polish-logic/flood.css.
 */
import { memo, useId, useMemo, type ReactNode } from "react";

import { ColourMark } from "@/components/puzzles/ColourMark";
import { useMoreContrast } from "@/lib/motion";
import { FLOOD_PAINTS } from "./paints";
import { floodPatches, floodPlan, floodStones } from "./floodPatches";

export interface FloodArtProps {
  grid: readonly number[];
  cols: number;
  w: number;
  h: number;
  /** floodRev 4: which front holds each square. */
  owner?: ArrayLike<number> | undefined;
  /** Steps from the paint before the last move to each square it took (-1 elsewhere); keyed by the move. */
  fresh?: ArrayLike<number> | null | undefined;
  freshKey?: number | undefined;
  /** The corners: their fronts' letters, the hollow they leave once joined ("" both), or the first corner only. */
  corners?: "letters" | "joined" | "first" | undefined;
  /** Expert: the squares along the edge the two fronts share, until they join. */
  contact?: readonly number[] | undefined;
  /** A still's letters stand smaller, so a one-square corner shows its paint. */
  small?: boolean | undefined;
}

/** The drawing alone, at w x h px. */
export const FloodArt = memo(function FloodArt({ grid, cols, w, h, owner, fresh, freshKey = 0, corners, contact, small }: FloodArtProps) {
  const marked = useMoreContrast();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const rows = Math.max(1, Math.round(grid.length / cols));
  const plan = useMemo(() => floodPlan(cols, rows, w, h), [cols, rows, w, h]);
  const patches = useMemo(() => floodPatches(grid, plan, owner), [grid, plan, owner]);
  const { px, py, tw, th } = plan;
  const url = (id: string) => `url(#${uid}${id})`;
  const all = patches.map((p) => p.path).join("");
  const badge = small ? Math.min(tw, th) * 0.33 : Math.min(12, th / 2 + 0.5, tw / 2);
  const taken = fresh ? grid.flatMap((_, i) => ((fresh[i] ?? -1) > 0 ? [i] : [])) : [];
  const corner = (key: string, x: number, y: number, letter: string) =>
    corners === "letters" ? (
      <g key={key} className="fld-badge">
        <circle cx={x} cy={y} r={badge} />
        <text x={x} y={y} dy="0.36em" style={{ fontSize: Math.max(10.2, badge * 1.12) }}>
          {letter}
        </text>
      </g>
    ) : (
      <g key={key} className="fld-hollow">
        <circle cx={x} cy={y} r={badge} />
        <path d={`M${x - badge * 0.1} ${y + badge}A${badge} ${badge} 0 0 1 ${x + badge * 0.5} ${y - badge * 0.86}`} />
      </g>
    );
  return (
    <svg className="fld-art" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        {FLOOD_PAINTS.map((paint, k) => (
          <linearGradient key={k} id={`${uid}p${k}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={paint.top} />
            <stop offset="0.54" stopColor={paint.mid} />
            <stop offset="1" stopColor={paint.low} />
          </linearGradient>
        ))}
        <linearGradient id={`${uid}top`} className="fld-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopOpacity="0.44" />
          <stop offset="0.12" stopOpacity="0.93" />
          <stop offset="0.21" stopOpacity="0.74" />
          <stop offset="0.3" stopOpacity="0.46" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}left`} className="fld-lit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopOpacity="0.1" />
          <stop offset="0.2" stopOpacity="0.26" />
          <stop offset="1" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}right`} className="fld-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopOpacity="0" />
          <stop offset="1" stopOpacity="0.36" />
        </linearGradient>
        <linearGradient id={`${uid}foot`} className="fld-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopOpacity="0" />
          <stop offset="0.82" stopOpacity="0.52" />
          <stop offset="1" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`${uid}stone`} className="fld-slate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" />
          <stop offset="0.42" />
          <stop offset="0.78" />
          <stop offset="0.84" />
          <stop offset="1" />
        </linearGradient>
        <clipPath id={`${uid}clip`}>
          <path d={all} />
        </clipPath>
      </defs>
      {patches.map((p) => (
        <path key={p.cells[0]} d={p.path} fill={url(`p${p.colour % FLOOD_PAINTS.length}`)} />
      ))}
      <g clipPath={url("clip")}>
        {patches.flatMap((p) => p.edges.map((e, i) => <rect key={`${p.cells[0]}-${i}`} x={e.x} y={e.y} width={e.w} height={e.h} fill={url(e.side)} />))}
      </g>
      <g className="fld-glints">
        {patches.flatMap((p) => p.glints.map(([x, y], i) => <ellipse key={`${p.cells[0]}-${i}`} cx={x + Math.min(7, tw * 0.2)} cy={y + Math.min(4, th * 0.18)} rx={Math.min(4, tw * 0.12)} ry={Math.min(2, th * 0.09)} />))}
      </g>
      {floodStones(grid).map((i) => {
        const x = (i % cols) * px;
        const y = Math.floor(i / cols) * py;
        const r = Math.min(3.4, th * 0.16);
        return (
          <g key={`s${i}`} data-flood-blocked="">
            <rect x={x} y={y} width={tw} height={th + 1} rx={Math.min(4, th * 0.2)} fill={url("stone")} />
            <path className="fld-stone-lit" d={`M${x + 0.8} ${y + th - 3}V${y + 4.6}L${x + 4.6} ${y + 0.8}H${x + tw - 3}`} />
            <circle className="fld-bolt" cx={x + tw / 2} cy={y + th * 0.48} r={r} />
            <path className="fld-slot" d={`M${x + tw / 2 - r * 0.66} ${y + th * 0.48 + r * 0.5}L${x + tw / 2 + r * 0.66} ${y + th * 0.48 - r * 0.5}`} />
          </g>
        );
      })}
      {taken.length ? (
        // The last move's paint arriving, nearest first: each new square lights as the paint reaches it.
        <g key={freshKey} className="fld-fresh" clipPath={url("clip")}>
          {taken.map((i) => (
            <rect key={i} x={(i % cols) * px - 1} y={Math.floor(i / cols) * py - 1.5} width={px + 0.5} height={py + 0.5} style={{ animationDelay: `${Math.min(520, (fresh![i]! - 1) * 38)}ms` }} />
          ))}
        </g>
      ) : null}
      {marked
        ? patches.flatMap((p) =>
            // One mark a square, so a patch reads the same however it is cut; the lettered corners keep their letters.
            p.cells.flatMap((i) => (corners === "letters" && (i === 0 || i === grid.length - 1) ? [] : [<ColourMark key={`m${i}`} of={p.colour % FLOOD_PAINTS.length} x={((i % cols) + 0.5) * px} y={(Math.floor(i / cols) + 0.5) * py} size={Math.min(tw, th) * 0.5} />])),
          )
        : null}
      {corners ? corner("a", tw / 2, th / 2, "A") : null}
      {corners && corners !== "first" ? corner("b", w - tw / 2, h - th / 2, "B") : null}
      {contact?.map((i) => (
        <circle key={`j${i}`} data-flood-join="" className="fld-join" cx={((i % cols) + 0.5) * px} cy={(Math.floor(i / cols) + 0.5) * py} r={Math.min(4, th * 0.2)} />
      ))}
    </svg>
  );
});

/** The board on its tray at a fixed drawing size, scaled to the width it is given (the intro still, the answer). */
export function FloodStill({ cell = 24, wide = 1, square = false, children, ...art }: Omit<FloodArtProps, "w" | "h"> & { cell?: number; /** A square's width over its height, as the live board stretches a tall grid. */ wide?: number; square?: boolean; children?: ReactNode }) {
  const rows = Math.max(1, Math.round(art.grid.length / art.cols));
  return (
    <div className="fld-tray" data-still={square ? "fluid" : "fixed"}>
      <FloodArt {...art} small w={art.cols * cell * wide} h={rows * cell} />
      {children}
    </div>
  );
}
