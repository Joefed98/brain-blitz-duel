/**
 * Heave's room (the Pattern redesign, 14 Dec 2026; Joe's signed-off gallery #720, rounds 3 and 4, `heave.js`).
 * Presentation only, drawn in code: today's brick walls and cream floor given height and light (wall tops lifted with a
 * shaded brick face in front, soft cast shadows on the floor, bevelled tiles), wooden crates with steel corners, the
 * marks set in gold rings, a crate home ringed in gold, and the pusher: today's warehouse worker redrawn (Joe's option
 * 1: white hard hat with a ridge, orange hi-vis vest with reflective stripes, navy arms pushing, seen from above),
 * facing the way it last moved. Every piece is drawn inside its own cell (the board's cells are the rules' cells).
 * Nothing here reads or changes a move, a push, the clock or the grade.
 */
import { memo, useId } from "react";

import type { SlideDir } from "@/lib/duel/types";

/** One cell in SVG units (the same unit pushArt's floor uses). */
const U = 20;
/** How far a wall's top is lifted above its cell (the gallery's 0.22 of a square). */
const LIFT = U * 0.22;

const FACING_DEG: Partial<Record<SlideDir, number>> = { U: 0, R: 90, D: 180, L: 270 };

/* ------------------------------------------------------------------ the room: floor, marks, walls */

/** The fixed room, drawn once per layout: cream tiles, wall shadows, the marks in gold rings, the walls standing up. */
export const RoomFloor = memo(function RoomFloor({
  walls,
  targets,
  goldTarget,
  cols,
  rows,
}: {
  walls: number[];
  targets: number[];
  goldTarget: number | undefined;
  cols: number;
  rows: number;
}) {
  const id = useId().replace(/:/g, "");
  const wall = new Set(walls);
  const isWall = (x: number, y: number) => x < 0 || y < 0 || x >= cols || y >= rows || wall.has(y * cols + x);
  const W = cols * U;
  const H = rows * U;
  const cells = Array.from({ length: cols * rows }, (_, cell) => ({ cell, x: cell % cols, y: Math.floor(cell / cols) }));
  const floor = cells.filter((c) => !wall.has(c.cell));
  const wallCells = cells.filter((c) => wall.has(c.cell));
  const ref = (name: string) => `url(#${id}-${name})`;
  // Today's brick as a pattern: three courses a square, joints staggered, warm mortar.
  const bw = U / 2;
  const ch = U / 3;
  const brickColours = ["#ab4b33", "#9b412a", "#b6573c", "#913c26"];
  const bricks: { x: number; y: number; fill: string }[] = [];
  let k = 0;
  for (const [row, off] of [
    [0, 0],
    [1, bw / 2],
  ] as const) {
    for (let x = -bw + off; x < U; x += bw) bricks.push({ x, y: row * ch, fill: brickColours[k++ % 4]! });
  }
  // A lit edge along every wall top that meets the floor (light from the top left).
  const edges: string[] = [];
  for (const { x, y } of wallCells) {
    const X = x * U;
    const Y = y * U - LIFT;
    if (!isWall(x, y - 1)) edges.push(`M ${X} ${Y} h ${U}`);
    if (!isWall(x - 1, y)) edges.push(`M ${X} ${Y} v ${U}`);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="push-floor push-room-floor absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="none">
      <defs>
        <pattern id={`${id}-brick`} patternUnits="userSpaceOnUse" width={U} height={(U * 2) / 3}>
          <rect width={U} height={(U * 2) / 3} fill="#c99a84" />
          {bricks.map((b, i) => (
            <g key={i}>
              <rect x={b.x + 0.3} y={b.y + 0.3} width={bw - 0.6} height={ch - 0.6} rx="0.4" fill={b.fill} />
              <rect x={b.x + 0.3} y={b.y + 0.3} width={bw - 0.6} height="1.1" fill="#fff" opacity="0.14" />
            </g>
          ))}
        </pattern>
        <linearGradient id={`${id}-wallLight`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
        <linearGradient id={`${id}-face`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a0c04" stopOpacity="0.45" />
          <stop offset="1" stopColor="#1a0602" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#f6ecd3" />
          <stop offset="1" stopColor="#e0d0ab" />
        </linearGradient>
        <radialGradient id={`${id}-room`} cx="0.45" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#fff6dc" stopOpacity="0.4" />
          <stop offset="0.7" stopColor="#fff6dc" stopOpacity="0" />
          <stop offset="1" stopColor="#3a2410" stopOpacity="0.16" />
        </radialGradient>
        <linearGradient id={`${id}-castDown`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2412" stopOpacity="0.38" />
          <stop offset="1" stopColor="#3b2412" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-castRight`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3b2412" stopOpacity="0.26" />
          <stop offset="1" stopColor="#3b2412" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-mark`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#6a6f7c" />
          <stop offset="1" stopColor="#363a45" />
        </radialGradient>
        {/* The gallery's gold glow (kit.js glow: the ring blurred a tenth of a square, at 1.5× strength, under the ring). */}
        <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={U * 0.1} result="b" />
          <feComponentTransfer in="b" result="b2">
            <feFuncA type="linear" slope="1.5" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={`${id}-goldMark`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fbe7a8" />
          <stop offset="1" stopColor="#b8862c" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#7a2f1e" />
      {/* Floor: today's cream tiles, bevelled, with grout. */}
      {floor.map(({ cell, x, y }) => (
        <g key={`f${cell}`}>
          <rect x={x * U} y={y * U} width={U + 0.2} height={U + 0.2} fill="#b9a780" />
          <rect x={x * U + 0.5} y={y * U + 0.5} width={U - 1} height={U - 1} rx="1" fill={ref("tile")} />
          <path d={`M ${x * U + 1} ${y * U + U - 1} V ${y * U + 1} H ${x * U + U - 1}`} stroke="#fff" strokeOpacity="0.6" fill="none" strokeWidth="0.5" />
        </g>
      ))}
      <rect width={W} height={H} fill={ref("room")} />
      {/* The walls' soft shadows on the floor (light from the top left). */}
      {floor.map(({ cell, x, y }) => (
        <g key={`c${cell}`}>
          {isWall(x, y - 1) ? <rect x={x * U} y={y * U} width={U} height={U * 0.34} fill={ref("castDown")} /> : null}
          {isWall(x - 1, y) ? <rect x={x * U} y={y * U} width={U * 0.26} height={U} fill={ref("castRight")} /> : null}
        </g>
      ))}
      {/* Homes: today's dark mark, set in a gold ring (the gold crate's mark is gold). */}
      {targets.map((cell) => {
        const cx = (cell % cols) * U + U / 2;
        const cy = Math.floor(cell / cols) * U + U / 2;
        const gold = cell === goldTarget;
        return (
          <g key={`t${cell}`} className={gold ? "push-marking push-marking-gold" : "push-marking"} data-push-mark={cell}>
            <circle cx={cx} cy={cy} r={U * 0.34} fill="none" stroke={gold ? "#F7D774" : "#E2C07A"} strokeWidth="1.4" filter={ref("glow")} />
            <rect
              x={cx - U * 0.17}
              y={cy - U * 0.17}
              width={U * 0.34}
              height={U * 0.34}
              rx={U * 0.05}
              fill={gold ? ref("goldMark") : ref("mark")}
              transform={`rotate(45 ${cx} ${cy})`}
            />
            <circle cx={cx} cy={cy} r={U * 0.06} fill={gold ? "#fff8dc" : "#d8dbe3"} />
          </g>
        );
      })}
      {/* Walls stand up: a shaded brick face where the floor is in front, then the lit brick top lifted. */}
      {wallCells.map(({ cell, x, y }) =>
        isWall(x, y + 1) ? null : (
          <g key={`wf${cell}`}>
            <rect x={x * U} y={y * U + U - LIFT} width={U + 0.2} height={LIFT} fill={ref("brick")} />
            <rect x={x * U} y={y * U + U - LIFT} width={U + 0.2} height={LIFT} fill={ref("face")} />
          </g>
        ),
      )}
      {wallCells.map(({ cell, x, y }) => (
        <g key={`w${cell}`}>
          <rect x={x * U} y={y * U - LIFT} width={U + 0.2} height={U + 0.2} fill={ref("brick")} />
          <rect x={x * U} y={y * U - LIFT} width={U + 0.2} height={U + 0.2} fill={ref("wallLight")} />
        </g>
      ))}
      <path d={edges.join(" ")} stroke="#ffd9c4" strokeOpacity="0.55" strokeWidth="0.7" fill="none" />
    </svg>
  );
});

/* ------------------------------------------------------------------ the crate */

/** A wooden crate with steel corners inside its cell (the gold crate gilded); a crate home sits in a gold ring. */
export const RoomCrate = memo(function RoomCrate({ home, gold = false }: { home: boolean; gold?: boolean }) {
  const id = useId().replace(/:/g, "");
  const p = U * 0.09;
  const s = U - 2 * p;
  const top = p - U * 0.06;
  const corner = U * 0.14;
  return (
    <span className="push-crate push-room-crate relative block h-full w-full" role="img" aria-label={home ? "Crate home" : "Crate"}>
      <svg viewBox={`0 0 ${U} ${U}`} className="push-room-svg" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-wood`} x1="0" y1="0" x2="0.2" y2="1">
            {gold ? (
              <>
                <stop offset="0" stopColor="#fff0b8" />
                <stop offset="0.45" stopColor="#e2b84e" />
                <stop offset="1" stopColor="#8a6418" />
              </>
            ) : (
              <>
                <stop offset="0" stopColor="#f1c27f" />
                <stop offset="0.45" stopColor="#c98a45" />
                <stop offset="1" stopColor="#7c4a1c" />
              </>
            )}
          </linearGradient>
          {/* The gallery's soft crate shadow (kit.js shadow: down 0.07 of a square, blurred 0.05, warm brown at half). */}
          <filter id={`${id}-shadow`} x="-40%" y="-40%" width="180%" height="200%">
            <feDropShadow dx="0" dy={U * 0.07} stdDeviation={U * 0.05} floodColor="#3b2412" floodOpacity="0.5" />
          </filter>
        </defs>
        <g filter={`url(#${id}-shadow)`}>
        <rect x={p} y={top} width={s} height={s} rx="1.6" fill={`url(#${id}-wood)`} stroke={gold ? "#6b4a0c" : "#5a3410"} strokeWidth="1" />
        <rect x={p + U * 0.08} y={p + U * 0.02} width={s - U * 0.16} height={s - U * 0.16} fill="none" stroke={gold ? "#7a5612" : "#6b3e14"} strokeWidth="0.7" opacity="0.8" />
        <path d={`M ${p + U * 0.1} ${p + U * 0.04} L ${p + s - U * 0.1} ${p + s - U * 0.18}`} stroke={gold ? "#7a5612" : "#6b3e14"} strokeWidth={U * 0.06} strokeLinecap="round" />
        {[
          [p, top],
          [p + s - corner, top],
          [p, top + s - corner],
          [p + s - corner, top + s - corner],
        ].map(([ax, ay], i) => (
          <rect key={i} x={ax} y={ay} width={corner} height={corner} rx="0.6" fill="#9aa3b6" stroke="#3d4456" strokeWidth="0.5" />
        ))}
        <rect x={p + 1.5} y={top + 1} width={s - 3} height="1" fill="#fff" opacity="0.45" />
        </g>
      </svg>
      {home ? <span className="push-room-ring" aria-hidden="true" /> : null}
    </span>
  );
});

/* ------------------------------------------------------------------ the pusher */

/**
 * Today's warehouse worker, redrawn (Joe's option 1): seen from above, white hard hat with a ridge front to back,
 * orange hi-vis vest with reflective stripes, navy arms reaching forward to push, hands, dark boots behind. Drawn
 * facing up and turned to the way it last moved; the hat's highlight stays at the top left whichever way it faces.
 */
export const RoomWorker = memo(function RoomWorker({ facing = "U" }: { facing?: SlideDir | undefined }) {
  const id = useId().replace(/:/g, "");
  const deg = FACING_DEG[facing] ?? 0;
  const c = U * 1.3;
  return (
    <svg viewBox={`${-U / 2} ${-U / 2} ${U} ${U}`} className="push-worker push-room-worker" role="img" aria-label="You" data-facing={facing}>
      <defs>
        <radialGradient id={`${id}-hat`} cx="0.36" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#f2f0ea" />
          <stop offset="1" stopColor="#b9b4a6" />
        </radialGradient>
        <linearGradient id={`${id}-vest`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#ff8a3d" />
          <stop offset="0.6" stopColor="#f06a1c" />
          <stop offset="1" stopColor="#b8480c" />
        </linearGradient>
        <linearGradient id={`${id}-arm`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a4f86" />
          <stop offset="1" stopColor="#1d2a4f" />
        </linearGradient>
      </defs>
      <ellipse cx={U * 0.05} cy={U * 0.08} rx={U * 0.34} ry={U * 0.3} fill="#3b2412" opacity="0.28" />
      <g transform={`rotate(${deg})`} className="push-room-body">
        {[-1, 1].map((sx) => (
          <ellipse key={`b${sx}`} cx={sx * c * 0.13} cy={c * 0.27} rx={c * 0.075} ry={c * 0.09} fill="#3a2418" />
        ))}
        {[-1, 1].map((sx) => (
          <g key={`a${sx}`}>
            <rect x={sx * c * 0.24 - c * 0.07} y={-c * 0.32} width={c * 0.14} height={c * 0.36} rx={c * 0.07} fill={`url(#${id}-arm)`} />
            <circle cx={sx * c * 0.24} cy={-c * 0.34} r={c * 0.065} fill="#e8a27c" stroke="#a8684a" strokeWidth="0.4" />
          </g>
        ))}
        <ellipse cx="0" cy={c * 0.05} rx={c * 0.25} ry={c * 0.19} fill={`url(#${id}-vest)`} stroke="#8a3608" strokeWidth="0.4" />
        {[0.12, 0.19].map((yy) => (
          <path
            key={yy}
            d={`M ${-c * 0.2} ${c * yy} Q 0 ${c * (yy + 0.03)} ${c * 0.2} ${c * yy}`}
            stroke="#f4f1e6"
            strokeWidth={c * 0.03}
            fill="none"
            strokeLinecap="round"
            opacity="0.9"
          />
        ))}
        <circle cx="0" cy={-c * 0.02} r={c * 0.165} fill="#c9c4b6" />
        <circle cx="0" cy={-c * 0.03} r={c * 0.14} fill={`url(#${id}-hat)`} />
        <path d={`M 0 ${-c * 0.15} V ${c * 0.09}`} stroke="#c9c4b6" strokeWidth={c * 0.035} strokeLinecap="round" />
        <g transform={`translate(0 ${-c * 0.03}) rotate(${-deg})`}>
          <ellipse cx={-c * 0.05} cy={-c * 0.06} rx={c * 0.05} ry={c * 0.03} fill="#fff" opacity="0.8" />
        </g>
      </g>
    </svg>
  );
});
