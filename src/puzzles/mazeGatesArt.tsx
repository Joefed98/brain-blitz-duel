/**
 * Labyrinth's rhythm gates on the board (mazeRev 7, the Attention redesign; Joe's gallery #719 round 3): two stone
 * gateposts in the hedge with a lantern on each. Open, the lanterns burn gold and throw a warm pool over the gravel;
 * shut, an iron grille (a beam with spear-topped bars) slides out of the first post across the gap and the lanterns sink
 * to embers. The grille starts sliding GATE_WARN_MS before the gate shuts. A thin arc round the second post runs down to
 * the next change; a gate the trail has passed keeps a gold sill. Drawn in the board's SVG from the round clock: display
 * only (the timing is mazeGates.ts's, the same rule the server reads).
 */
import { MAZE_E, MAZE_N, MAZE_S, MAZE_W } from "@/lib/duel/maze";
import { GATE_BEAT_MS, GATE_OPEN_MS, GATE_WARN_MS, gatePhase, type MazeGate } from "@/lib/duel/mazeGates";

/** How far the grille stands across the gap at round-clock `ms` (0 open, 1 shut). */
export function grilleShare(gate: MazeGate, ms: number): number {
  const p = gatePhase(gate, ms);
  if (p >= GATE_OPEN_MS) return 1;
  const left = GATE_OPEN_MS - p;
  return left < GATE_WARN_MS ? 1 - left / GATE_WARN_MS : 0;
}

export function MazeGatesLayer({
  gates,
  cells,
  cols,
  k,
  clockMs,
  passed,
}: {
  gates: readonly MazeGate[];
  cells: readonly number[];
  cols: number;
  k: number;
  /** The round clock (ms since the round's start). */
  clockMs: number;
  /** Gate cells the trail has walked through. */
  passed: ReadonlySet<number>;
}) {
  return (
    <g data-maze-gates="">
      <defs>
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
        const open = share === 0;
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
                <line x1={ax} y1={ay} x2={gx} y2={gy} stroke="#1b1d22" strokeWidth={0.12} strokeLinecap="round" />
                <line x1={ax} y1={ay} x2={gx} y2={gy} stroke="#5d6270" strokeWidth={0.05} strokeLinecap="round" />
                {Array.from({ length: bars }, (_, i) => {
                  const t = ((i + 1) / (bars + 1)) * share;
                  const px = ax + (bx - ax) * t;
                  const py = ay + (by - ay) * t;
                  return <circle key={i} cx={px} cy={py} r={0.06} fill="#9aa0ad" stroke="#1b1d22" strokeWidth={0.02} />;
                })}
              </g>
            ) : null}
            {[
              [ax, ay],
              [bx, by],
            ].map(([px, py], i) => (
              <g key={i}>
                <rect x={px! - 0.16} y={py! - 0.16} width={0.32} height={0.32} rx={0.05} fill="#8f8a80" stroke="#4a463f" strokeWidth={0.03} />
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
          </g>
        );
      })}
    </g>
  );
}
