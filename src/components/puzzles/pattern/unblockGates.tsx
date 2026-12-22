/**
 * Gridlock's gates and marked cars (unblockRev 6, 22 Dec 2026; docs/gameplay/games/unblock.md), drawn plainly: each marked
 * car carries a sign and an outline, and its gate, at the end of its own lane, the same sign and line. Display only.
 */
import { gateHome, gatePosition } from "@/lib/duel/unblock";
import { lotOf, type UnblockGate, type UnblockLotArg, type UnblockVehicle } from "@/lib/duel/types";

const SIGN_NAMES = ["circle", "triangle", "square"] as const;
const LINES = ["solid", "dashed", "double"] as const;

/** A marked car's sign: circle (the gold car), triangle, square. */
function Sign({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className="unblock-sign">
      <circle cx="10" cy="10" r="9.5" className="unblock-sign-back" />
      {index === 0 ? <circle cx="10" cy="10" r="4.6" /> : index === 1 ? <path d="M10 4.6 15.4 14H4.6Z" /> : <rect x="5.6" y="5.6" width="8.8" height="8.8" />}
    </svg>
  );
}

/** The sign and outline on a marked car (drawn inside its own box). */
export function UnblockMark({ index }: { index: number }) {
  return (
    <span className="unblock-mark" data-unblock-mark={SIGN_NAMES[index]} style={{ borderStyle: LINES[index] ?? "solid" }}>
      <Sign index={index} />
    </span>
  );
}

/** Every gate, at the end of its car's lane; lit while its car stands there. */
export function UnblockGates({ vehicles, gates, lot }: { vehicles: readonly UnblockVehicle[]; gates: readonly UnblockGate[]; lot: UnblockLotArg }) {
  const { cols, rows } = lotOf(lot);
  return (
    <>
      {gates.map((g, i) => {
        const v = vehicles.find((x) => x.id === g.id);
        if (!v) return null;
        const home = gateHome(vehicles, g, lot);
        const end = gatePosition(v, g.side, lot) + (g.side === 1 ? v.len : 0);
        const along = v.axis === "h";
        return (
          <span
            key={g.id}
            className="unblock-gate"
            role="img"
            aria-label={`${SIGN_NAMES[i] ?? "marked"} gate${home ? ", car home" : ""}`}
            data-unblock-gate={g.id}
            data-axis={v.axis}
            data-side={g.side}
            data-home={home ? "" : undefined}
            style={
              along
                ? { left: `${(end * 100) / cols}%`, top: `${(v.row * 100) / rows}%`, height: `${100 / rows}%` }
                : { top: `${(end * 100) / rows}%`, left: `${(v.col * 100) / cols}%`, width: `${100 / cols}%` }
            }
          >
            <Sign index={i} />
          </span>
        );
      })}
    </>
  );
}
