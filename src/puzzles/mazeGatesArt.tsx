/**
 * Labyrinth's rhythm gates on the board (mazeRev 7, the Attention redesign; Joe's gallery #719 round 3): two stone
 * gateposts in the hedge with a lantern on each. Open, the lanterns burn gold and throw a warm pool over the gravel;
 * shut, an iron grille (a beam with spear-topped bars) slides out of the first post across the gap and the lanterns sink
 * to embers. The grille starts sliding GATE_WARN_MS before the gate shuts. A thin arc round the second post runs down to
 * the next change; a gate the trail has passed keeps a gold sill. Drawn in the board's SVG from the round clock: display
 * only (the timing is mazeGates.ts's, the same rule the server reads).
 */
import { MAZE_E, MAZE_N, MAZE_S, MAZE_W } from "@/lib/duel/maze";
import {
  GATE_BEAT_MS,
  GATE_OPEN_MS,
  GATE_WARN_MS,
  gateOpenAt,
  gatePhase,
  type MazeGate,
} from "@/lib/duel/mazeGates";

/** How far the grille stands across the gap at round-clock `ms` (0 open, 1 shut). */
export function grilleShare(gate: MazeGate, ms: number): number {
  const p = gatePhase(gate, ms);
  if (p >= GATE_OPEN_MS) return 1;
  const left = GATE_OPEN_MS - p;
  return left < GATE_WARN_MS ? 0.25 * (1 - left / GATE_WARN_MS) : 0;
}

export function MazeGatesLayer({
  gates,
  cells,
  cols,
  k,
  clockMs,
  passed,
  showNext = false,
}: {
  gates: readonly MazeGate[];
  cells: readonly number[];
  cols: number;
  k: number;
  /** The round clock (ms since the round's start). */
  clockMs: number;
  /** Gate cells the trail has walked through. */
  passed: ReadonlySet<number>;
  /** mazeRev 8: a shut gate shows the seconds until it opens. */
  showNext?: boolean;
}) {
  return (
    <g data-maze-gates="">
      <defs>
        <linearGradient id="maze-gate-stone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C9C1B2" />
          <stop offset="0.5" stopColor="#8F887C" />
          <stop offset="1" stopColor="#57524B" />
        </linearGradient>
        <radialGradient id="maze-gate-pool">
          <stop offset="0" stopColor="var(--jz-gold)" stopOpacity="0.5" />
          <stop offset="1" stopColor="var(--jz-gold)" stopOpacity="0" />
        </radialGradient>
      </defs>
      {gates.map((gate) => {
        const col = gate.cell % cols;
        const row = Math.floor(gate.cell / cols);
        const mask = cells[gate.cell] ?? 0;
        // The way through: up and down when the cell opens north and south (or only one of them), else across.
        const vertical = (mask & MAZE_N && mask & MAZE_S) || (!(mask & MAZE_E && mask & MAZE_W) && (mask & MAZE_N || mask & MAZE_S));
        const share = grilleShare(gate, clockMs);
        const open = gateOpenAt(gate, clockMs);
        const phase = gatePhase(gate, clockMs);
        const toChange = phase < GATE_OPEN_MS ? (GATE_OPEN_MS - phase) / GATE_OPEN_MS : (GATE_BEAT_MS - phase) / (GATE_BEAT_MS - GATE_OPEN_MS);
        const cx = col + 0.5;
        const cy = (row + 0.5) * k;
        // The posts stand on either side of the way through, in the hedge's line.
        const [ax, ay, bx, by] = vertical ? [col + 0.04, cy, col + 0.96, cy] : [cx, row * k + 0.04, cx, (row + 1) * k - 0.04];
        const gx = ax + (bx - ax) * share;
        const gy = ay + (by - ay) * share;
        const bars = 4;
        const r = 0.13;
        const arc = 2 * Math.PI * 0.2;
        return (
          <g key={gate.cell} data-maze-gate={open ? "open" : "shut"}>
            {open ? <ellipse cx={cx} cy={cy} rx={0.7} ry={0.7 * Math.min(1.4, k)} fill="url(#maze-gate-pool)" /> : null}
            {passed.has(gate.cell) ? (
              <line x1={ax} y1={ay} x2={bx} y2={by} stroke="var(--jz-gold)" strokeWidth={0.07} strokeLinecap="round" opacity={0.85} data-maze-gate-passed="" />
            ) : null}
            {share > 0 ? (
              <g data-maze-grille="">
                {/* The gallery's grille (round 3): an iron beam with spear-topped bars across it, sliding out of the
                    first post. */}
                <line x1={ax} y1={ay} x2={gx} y2={gy} stroke="#16171B" strokeWidth={0.2} strokeLinecap="round" />
                <line x1={ax} y1={ay} x2={gx} y2={gy} stroke="#33353C" strokeWidth={0.14} strokeLinecap="round" />
                {Array.from({ length: 5 }, (_, i) => {
                  const t = (i + 0.5) / 5;
                  if (t > share) return null;
                  const px = ax + (bx - ax) * t;
                  const py = ay + (by - ay) * t;
                  // Each bar stands across the beam: along the way through.
                  const [nx, ny] = vertical ? [0, 0.3] : [0.3, 0];
                  const tip = 0.4;
                  return (
                    <g key={i}>
                      <line x1={px - nx} y1={py - ny} x2={px + nx} y2={py + ny} stroke="#33353C" strokeWidth={0.07} strokeLinecap="round" />
                      <path
                        d={`M${px - nx * (tip / 0.3)} ${py - ny * (tip / 0.3)} L${px - nx + ny * 0.2} ${py - ny + nx * 0.2} L${px - nx - ny * 0.2} ${py - ny - nx * 0.2}Z M${px + nx * (tip / 0.3)} ${py + ny * (tip / 0.3)} L${px + nx + ny * 0.2} ${py + ny + nx * 0.2} L${px + nx - ny * 0.2} ${py + ny - nx * 0.2}Z`}
                        fill="#B9BCC6"
                      />
                    </g>
                  );
                })}
                <line x1={ax} y1={ay} x2={gx} y2={gy} stroke="rgba(255,255,255,0.28)" strokeWidth={0.02} transform={vertical ? "translate(0 -0.05)" : "translate(-0.05 0)"} />
              </g>
            ) : null}
            {[
              [ax, ay],
              [bx, by],
            ].map(([px, py], i) => (
              <g key={i}>
                <rect x={px! - 0.19} y={py! - 0.19} width={0.38} height={0.38} rx={0.07} fill="url(#maze-gate-stone)" stroke="rgba(40,36,32,0.6)" strokeWidth={0.025} />
                <circle cx={px} cy={py} r={open ? r * 1.8 : r * 1.1} fill={open ? "url(#maze-gate-pool)" : "none"} />
                <circle cx={px} cy={py} r={r * 0.7} fill={open ? "#ffd772" : "#7a2c12"} stroke={open ? "#fff2c4" : "#3a1408"} strokeWidth={0.02} />
              </g>
            ))}
            {/* The countdown to the next change, round the second post. */}
            <circle
              cx={bx}
              cy={by}
              r={0.2}
              fill="none"
              stroke={open ? "var(--jz-gold)" : "#b0482a"}
              strokeWidth={0.035}
              strokeDasharray={`${arc * toChange} ${arc}`}
              transform={`rotate(-90 ${bx} ${by})`}
              opacity={0.9}
            />
            {showNext && !open ? (
              <text x={cx} y={cy} dominantBaseline="central" textAnchor="middle" fontSize={0.72} fontWeight={800} fill="var(--jz-ink, #fff)" stroke="var(--jz-bg)" strokeWidth={0.18} paintOrder="stroke" data-maze-gate-next="">
                {(Math.ceil((GATE_BEAT_MS - phase) / 100) / 10).toFixed(1)}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
