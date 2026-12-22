import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { spreadRacers } from "@/lib/gameFrame/raceSpread";

import { useOvercharge } from "@/lib/feel/useOvercharge";
import { useRaceStripFeed } from "@/lib/gameFrame/raceStripFeed";
import { useReducedMotion } from "@/lib/motion";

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
  /** Overcharge's window: the strip keeps its width but is hidden (the slot holds the dots where they were). */
  held?: boolean;
  /** Just after the window: the dots slide to their new places (a longer glide; none with reduced motion). */
  returning?: boolean;
  /** Reduced motion (the app's setting or the system's): the dots jump. */
  calm?: boolean;
  /**
   * The live header's strip (Hybrid A, Dec 2026): crowded dots spread round their true place and exact ties joined by "="
   * (lib/gameFrame/raceSpread.ts; display only, the label keeps the true places).
   */
  spread?: boolean;
}

/** The track's width in px, kept current (a ResizeObserver; never per frame). */
function useTrackWidth(on: boolean): [(el: HTMLElement | null) => void, number] {
  const [el, setEl] = useState<HTMLElement | null>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    if (!on || !el) return;
    const read = () => setW(Math.round(el.getBoundingClientRect().width));
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [on, el]);
  return [setEl, w];
}

export function RaceStrip({ racers, reserve = false, single = false, held = false, returning = false, calm = false, spread = false }: RaceStripProps) {
  const [trackRef, trackW] = useTrackWidth(spread);
  if (!(single ? racers.length >= 1 : raceStripShows(racers))) {
    return reserve ? <div data-race-strip data-race-empty data-race-held={held ? "" : undefined} aria-hidden="true" className="race-strip" /> : null;
  }
  // Back of the pack first, so the leader is drawn over the others; yours is on top of all.
  const ordered = raceOrder(racers).reverse();
  const laid = spread && trackW > 0 ? spreadRacers(racers.map((r) => ({ id: r.id, progress: r.progress, me: r.me })), trackW) : null;
  const at = new Map(laid?.map((p) => [p.id, p.x]) ?? []);
  return (
    <div
      data-race-strip
      data-race-held={held ? "" : undefined}
      data-race-return={returning ? "" : undefined}
      data-race-calm={calm ? "" : undefined}
      role="img"
      aria-hidden={held ? "true" : undefined}
      aria-label={single ? "Your position on the track; the others are hidden in the final round" : raceStripLabel(racers)}
      data-race-spread={spread ? "" : undefined}
      className="race-strip"
    >
      <span ref={trackRef} aria-hidden="true" className="race-strip-track">
        {ordered.map((r, i) => (
          <span
            key={r.id}
            data-race-dot
            data-me={r.me ? "" : undefined}
            data-finished={r.finished ? "" : undefined}
            className="race-strip-dot"
            style={
              {
                "--racer-at": r.progress,
                "--racer-colour": r.colour,
                ...(at.has(r.id) ? { transform: `translateX(${at.get(r.id)!.toFixed(2)}px)` } : {}),
                zIndex: r.me ? ordered.length + 1 : i + 1,
              } as CSSProperties
            }
          />
        ))}
        {laid
          ? laid.map((p, i) =>
              p.tieNext && laid[i + 1] ? (
                <span key={`tie-${p.id}`} data-race-tie="" className="race-strip-tie" style={{ transform: `translateX(${((p.x + laid[i + 1]!.x) / 2).toFixed(2)}px)` }}>
                  =
                </span>
              ) : null,
            )
          : null}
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
export function RaceStripSlot({ arcade, room, final = false, hold = true, spread = false }: { arcade: boolean; room: boolean; final?: boolean; hold?: boolean; spread?: boolean }) {
  const provided = useContext(RaceStripContext);
  const fed = useRaceStripFeed();
  const { racers: live, reserve } = fed ? { racers: fed.racers, reserve: fed.reserve ?? false } : provided;
  // The phone header (Hybrid A) never holds or hides the strip for Overcharge; the computer's panel keeps the hold.
  const holding = useOverchargeHold(live);
  const { racers, held, returning } = hold ? holding : { racers: live, held: false, returning: false };
  const calm = useReducedMotion();
  if (!hasRaceStrip(arcade, room)) return null;
  // The final round (the design record): only your own dot, so nobody's race is given away, and one racer is enough to draw it.
  if (final) {
    const mine = racers.filter((r) => r.me);
    return <RaceStrip racers={mine} reserve={reserve} single held={held} returning={returning} calm={calm} spread={spread} />;
  }
  return <RaceStrip racers={racers} reserve={reserve} held={held} returning={returning} calm={calm} spread={spread} />;
}

/** How long the dots take to slide to their new places after Overcharge (race-strip.css `[data-race-return]`). */
export const RACE_RETURN_MS = 600;

/**
 * Overcharge's hold (Joe, 4 Dec 2026; display only): for the whole 8 s window the strip is hidden and its dots stay where they were
 * when it opened, so no change of places shows; when it ends the strip comes back and, for RACE_RETURN_MS, the dots glide to where
 * the racers are now. Reduced motion: they appear in place. Reads lane C's Overcharge state (read only), so the header and the
 * computer's panel both hold.
 */
export function useOverchargeHold(live: readonly RaceStripRacer[]): { racers: readonly RaceStripRacer[]; held: boolean; returning: boolean } {
  const held = useOvercharge().active;
  const reduced = useReducedMotion();
  const frozen = useRef<readonly RaceStripRacer[] | null>(null);
  if (held && frozen.current === null) frozen.current = live;
  if (!held) frozen.current = null;
  const [returning, setReturning] = useState(false);
  const wasHeld = useRef(held);
  useEffect(() => {
    if (wasHeld.current && !held && !reduced) {
      setReturning(true);
      const id = setTimeout(() => setReturning(false), RACE_RETURN_MS);
      wasHeld.current = held;
      return () => clearTimeout(id);
    }
    wasHeld.current = held;
    if (held) setReturning(false);
    return undefined;
  }, [held, reduced]);
  return { racers: held && frozen.current ? frozen.current : live, held, returning };
}
