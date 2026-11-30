import { createContext, useContext, type CSSProperties } from "react";

import {
  hasRaceStrip,
  raceOrder,
  raceStripLabel,
  raceStripShows,
  type RaceStripRacer,
} from "@/lib/gameFrame/raceStrip";

import "./race-strip.css";

/**
 * The race strip (stage 2a PR 4, 29 Nov 2026): under the header of a racing game, a thin track from the start line to a
 * finish flag with one dot a racer, yours larger and ringed. Layout and slot only: nothing feeds it for players until stage 3
 * (the context's default is nobody), and with fewer than two racers it draws nothing. `reserve` keeps an empty strip's height
 * (stage 3 sets it for a room's Racing round so the first racer appearing never moves the arena). Transforms only; with reduced
 * motion the dots jump.
 */
export interface RaceStripProps {
  racers: readonly RaceStripRacer[];
  /** Keep the strip's height while it has nothing to show. */
  reserve?: boolean;
}

export function RaceStrip({ racers, reserve = false }: RaceStripProps) {
  if (!raceStripShows(racers)) {
    return reserve ? <div data-race-strip data-race-empty aria-hidden="true" className="race-strip" /> : null;
  }
  // Back of the pack first, so the leader is drawn over the others; yours is on top of all.
  const ordered = raceOrder(racers).reverse();
  return (
    <div data-race-strip role="img" aria-label={raceStripLabel(racers)} className="race-strip">
      <span aria-hidden="true" className="race-strip-track">
        {ordered.map((r, i) => (
          <span
            key={r.id}
            data-race-dot
            data-me={r.me ? "" : undefined}
            data-finished={r.finished ? "" : undefined}
            className="race-strip-dot"
            style={{ "--racer-at": r.progress, "--racer-colour": r.colour, zIndex: r.me ? ordered.length + 1 : i + 1 } as CSSProperties}
          />
        ))}
      </span>
      <FinishFlag />
    </div>
  );
}

/** The finish flag: a pole and a two-by-three chequered cloth, drawn from tokens. */
function FinishFlag() {
  return (
    <svg data-race-flag aria-hidden="true" className="race-strip-flag" viewBox="0 0 16 22" width="16" height="22">
      <rect className="race-flag-pole" x="1" y="2" width="1.6" height="19" />
      {[0, 1, 2].flatMap((row) =>
        [0, 1].map((col) => (
          <rect key={`${row}${col}`} className={(row + col) % 2 === 0 ? "race-flag-dark" : "race-flag-light"} x={3 + col * 5} y={2 + row * 4.5} width="5" height="4.5" />
        )),
      )}
    </svg>
  );
}

/** What feeds the strip. Stage 3 provides it for a room's Racing round; until then nobody does, so players see nothing. */
export const RaceStripContext = createContext<{ racers: readonly RaceStripRacer[]; reserve: boolean }>({ racers: [], reserve: false });

/** GameLayout's one mount: draws the strip for a game that has one, from the context. */
export function RaceStripSlot({ type }: { type: string | undefined }) {
  const { racers, reserve } = useContext(RaceStripContext);
  if (!hasRaceStrip(type)) return null;
  return <RaceStrip racers={racers} reserve={reserve} />;
}
