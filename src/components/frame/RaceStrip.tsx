import { createContext, useContext, type CSSProperties } from "react";

import { useRaceStripFeed } from "@/lib/gameFrame/raceStripFeed";

import {
  hasRaceStrip,
  raceOrder,
  raceStripLabel,
  raceStripShows,
  type RaceStripRacer,
} from "@/lib/gameFrame/raceStrip";

import "./race-strip.css";

/**
 * The race strip (stage 2a PR 4, 29 Nov 2026; in the header's round line since the header build, 30 Nov 2026, taking no height): a thin track from the start line to a
 * finish flag with one dot a racer, yours larger and ringed. Layout and slot only: nothing feeds it for players until stage 3
 * (the context's default is nobody), and with fewer than two racers it draws nothing. `reserve` keeps an empty strip's height
 * (stage 3 sets it for a room's Racing round so the first racer appearing never moves the arena). Transforms only; with reduced
 * motion the dots jump.
 */
export interface RaceStripProps {
  racers: readonly RaceStripRacer[];
  /** Keep the strip's height while it has nothing to show. */
  reserve?: boolean;
  /** The final round's strip: your own dot alone is a strip (one racer shows). */
  single?: boolean;
}

export function RaceStrip({ racers, reserve = false, single = false }: RaceStripProps) {
  if (!(single ? racers.length >= 1 : raceStripShows(racers))) {
    return reserve ? <div data-race-strip data-race-empty aria-hidden="true" className="race-strip" /> : null;
  }
  // Back of the pack first, so the leader is drawn over the others; yours is on top of all.
  const ordered = raceOrder(racers).reverse();
  return (
    <div data-race-strip role="img" aria-label={single ? "Your position on the track; the others are hidden in the final round" : raceStripLabel(racers)} className="race-strip">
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

/** The strip for a round that has one (an arcade game in a room), from the context. In the header (HeaderLine) or the Cabinet panel. */
export function RaceStripSlot({ arcade, room, final = false }: { arcade: boolean; room: boolean; final?: boolean }) {
  const provided = useContext(RaceStripContext);
  const fed = useRaceStripFeed();
  const { racers, reserve } = fed ? { racers: fed.racers, reserve: fed.reserve ?? false } : provided;
  if (!hasRaceStrip(arcade, room)) return null;
  // The final round (the design record): only your own dot, so nobody's race is given away, and one racer is enough to draw it.
  if (final) {
    const mine = racers.filter((r) => r.me);
    return <RaceStrip racers={mine} reserve={reserve} single />;
  }
  return <RaceStrip racers={racers} reserve={reserve} />;
}
