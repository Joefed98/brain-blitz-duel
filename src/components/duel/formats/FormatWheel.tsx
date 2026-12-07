/**
 * The Mystery wheel (stage 9; docs/stage9-rooms-tournaments/gallery.html screen 6): a reveal, never a draw. The server
 * has already decided the game; the wheel is told where to stop. PR 2 uses it for a tie at the veto cut (Joe, 4 Dec
 * 2026); PR 3 reuses it for the underdog's pick and the Mystery round, PR 5 for the draft's decider.
 *
 * Driven by the room's shared clock (`elapsedMs` since the spin began), never a CSS transition, so every phone shows
 * the same angle at the same moment and a reload lands where the others are. A metal rim (metal is allowed), quiet navy
 * segments, a cyan pointer and about 2.6 s of slowing spin. Reduced motion: the stopped wheel. Colours are tokens only.
 *
 * Each slice carries its game's tile icon, always upright (turned back against the wheel's own turn), and no text at
 * all (Joe's review of #612): the names are in the line under it.
 */
import { useId } from "react";

import { tileSceneUrl } from "@/components/app/GameIcon";
import { wheelSegments, wheelStopDegrees } from "@/lib/duel/roomFormats/rules";
import type { PuzzleType } from "@/lib/duel/types";
import { useReducedMotion } from "@/lib/motion";

/** A strong ease-out (cubic), so the wheel slows into its stop. */
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** A slice's icon, in the wheel's 260-unit drawing (about 28 px on a 168 px wheel). */
const ICON = 44;
/** The show wheel's icons (stage 9 PR 3, Joe 5 Dec 2026): large, about 70 px on a 360 px wheel. */
const SHOW_ICON = 52;

export function FormatWheel({
  games,
  lands,
  elapsedMs,
  spinMs,
  size = 220,
  label,
  show = false,
}: {
  /** The games on the wheel (repeated round it to at least six segments). */
  games: PuzzleType[];
  /** The game it stops on (the server's decision). */
  lands: PuzzleType;
  /** Time since the spin began, on the room's clock. */
  elapsedMs: number;
  spinMs: number;
  size?: number;
  /** The accessible description, said once the wheel has stopped. */
  label: string;
  /**
   * The show wheel (the underdog's pick and the Mystery round, Joe 5 Dec 2026): sized by its box (CSS), large icons, a
   * glow while it spins, the pointer kicking at each slice it passes (so the slowing reads), the chosen slice flaring.
   */
  show?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const reduced = useReducedMotion();
  const segs = wheelSegments(games);
  const n = segs.length;
  const stopAt = wheelStopDegrees(Math.max(0, segs.indexOf(lands)), n);
  const t = reduced ? 1 : Math.min(1, Math.max(0, elapsedMs / spinMs));
  const angle = stopAt * easeOut(t);
  const stopped = t >= 1;
  const c = 130;
  const r = 112;
  const icon = show ? SHOW_ICON : ICON;
  // The slice under the pointer: its index changes as the wheel passes each boundary (the pointer's kick, keyed on it).
  const step = 360 / Math.max(1, n);
  const under = Math.floor((((-angle % 360) + 360 + step / 2) % 360) / step);
  return (
    <svg
      data-format-wheel
      data-stopped={stopped ? "" : undefined}
      viewBox="0 0 260 260"
      width={show ? undefined : size}
      height={show ? undefined : size}
      data-show={show ? "" : undefined}
      data-spinning={!stopped ? "" : undefined}
      role="img"
      aria-label={stopped ? label : "The wheel is spinning"}
      className="fw-wheel"
    >
      <defs>
        <linearGradient id={`fw-rim-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--jz-metal-gold-1)" />
          <stop offset="0.34" stopColor="var(--jz-metal-gold-2)" />
          <stop offset="0.68" stopColor="var(--jz-metal-gold-3)" />
          <stop offset="1" stopColor="var(--jz-metal-gold-4)" />
        </linearGradient>
        <clipPath id={`fw-clip-${id}`} clipPathUnits="objectBoundingBox">
          <rect width={1} height={1} rx={0.18} ry={0.18} />
        </clipPath>
      </defs>
      <circle cx={c} cy={c} r={r + 8} fill={`url(#fw-rim-${id})`} />
      <g transform={`rotate(${angle} ${c} ${c})`}>
        {segs.map((game, i) => {
          const a0 = (i / n) * 2 * Math.PI - Math.PI / 2 - Math.PI / n;
          const a1 = a0 + (2 * Math.PI) / n;
          const am = (a0 + a1) / 2;
          const won = stopped && game === lands && i === segs.indexOf(lands);
          const x = c + r * 0.6 * Math.cos(am);
          const y = c + r * 0.6 * Math.sin(am);
          const href = tileSceneUrl(game);
          return (
            <g key={i}>
              <path
                d={`M${c},${c} L${c + r * Math.cos(a0)},${c + r * Math.sin(a0)} A${r},${r} 0 0 1 ${c + r * Math.cos(a1)},${c + r * Math.sin(a1)} Z`}
                className="fw-seg"
                data-alt={i % 2 ? "" : undefined}
                data-won={won ? "" : undefined}
              />
              {/* Upright: turned back by the wheel's angle about the icon's own centre. */}
              <g transform={`rotate(${-angle} ${x} ${y})`} data-fw-icon={game}>
                <rect x={x - icon / 2 - 2} y={y - icon / 2 - 2} width={icon + 4} height={icon + 4} rx={show ? 11 : 9} className="fw-icon-ring" data-won={won ? "" : undefined} />
                {href ? (
                  <image href={href} x={x - icon / 2} y={y - icon / 2} width={icon} height={icon} clipPath={`url(#fw-clip-${id})`} preserveAspectRatio="xMidYMid slice" />
                ) : null}
              </g>
            </g>
          );
        })}
      </g>
      <circle cx={c} cy={c} r={18} fill={`url(#fw-rim-${id})`} />
      <circle cx={c} cy={c} r={11} className="fw-hub" />
      <path key={show && !stopped ? under : "rest"} d={`M${c - 11},2 L${c + 11},2 L${c},26 Z`} className="fw-pointer" data-tick={show && !stopped ? "" : undefined} />
    </svg>
  );
}
