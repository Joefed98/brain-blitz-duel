/**
 * Checkout's signed look (December 2026; docs/build-dec-2026/puzzle-finals.md "checkout"): a bristle board in a gold rim on
 * an oak wall, the targets on one dark strip, closed wedges hatched with their number grey. Drawing only: the board keeps
 * checkout.tsx's own 200-unit geometry, so a touch reads exactly as before, and checkoutWedges.tsx keeps the log.
 */
import { memo, useEffect, useId, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

import { PlayButton } from "@/components/frame/Placement";
import { numberArt } from "@/components/puzzles/number/overhaul";
import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { lineLength, scoreLength } from "@/components/puzzles/number/boxText";
import { CHECKOUT_BULL, type CheckoutDart } from "@/lib/duel/checkout";
import type { CheckoutClosed } from "@/lib/duel/checkoutWedges";
import { gameFx, gameFxVariant } from "@/lib/fx/kit";
import { span } from "./looks";
import "@/polish-number/looks-checkout.css";

const C = 100;
/** The board's rings (checkout.tsx CHECKOUT_BOARD_GEOMETRY; the checks hold the two together). */
export const LOOK_RINGS = { doubleIn: 83 * 0.86, doubleOut: 83, trebleIn: 83 * 0.5, trebleOut: 83 * 0.63, bull: 10, inner: 5 } as const;
const R = LOOK_RINGS;
/** The gold rim's outer edge: the board fills the screen's width to here. */
export const LOOK_RIM = 104.4;

const angleOf = (wedge: number) => ((-90 + wedge * 18) * Math.PI) / 180;
const at = (r: number, a: number) => `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
export function lookSector(r0: number, r1: number, wedge: number): string {
  const a0 = angleOf(wedge) - Math.PI / 20;
  const a1 = angleOf(wedge) + Math.PI / 20;
  return `M${at(r0, a0)}L${at(r1, a0)}A${r1} ${r1} 0 0 1 ${at(r1, a1)}L${at(r0, a1)}A${r0} ${r0} 0 0 0 ${at(r0, a0)}Z`;
}

const FACE = {
  dark: { single: "#242424", ring: "#dc2f3c" },
  light: { single: "#f4ebc6", ring: "#17a04c" },
  minus: { single: "#b82142", ring: "#66061c", double: "#661426" },
};

/** The board itself: only what never changes in a round (the numbers are drawn over it, grey once closed). */
export const LookBoardArt = memo(function LookBoardArt({ wedges, id }: { wedges: readonly number[]; id: string }) {
  return (
    <g pointerEvents="none" data-checkout-board-look="signed">
      <defs>
        <linearGradient id={`${id}-rim`} x1="0.1" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor="#f3d486" />
          <stop offset="0.3" stopColor="#b57d35" />
          <stop offset="0.5" stopColor="#9a642a" />
          <stop offset="0.66" stopColor="#d9a450" />
          <stop offset="0.82" stopColor="#8a5522" />
          <stop offset="1" stopColor="#cf9341" />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0.28" y1="0" x2="0.62" y2="1">
          <stop offset="0" stopColor="#6d6a5e" />
          <stop offset="0.3" stopColor="#3a3831" />
          <stop offset="0.7" stopColor="#1b1a17" />
          <stop offset="1" stopColor="#26231d" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`} cx="0.4" cy="0.18" r="0.85">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0.3" />
          <stop offset="0.42" stopColor="#fff6d8" stopOpacity="0.04" />
          <stop offset="0.6" stopColor="#000000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
        </radialGradient>
        <linearGradient id={`${id}-under`} x1="0.1" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor="#5a3413" /><stop offset="0.45" stopColor="#6d3c17" /><stop offset="0.75" stopColor="#c98f3e" /><stop offset="1" stopColor="#7a4719" />
        </linearGradient>
        <radialGradient id={`${id}-well`} cx="0.485" cy="0.48" r="0.5">
          <stop offset="0.9" stopColor="#000000" stopOpacity="0.42" /><stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-drop`}>
          <stop offset="0.9" stopColor="#1c0805" stopOpacity="0.75" />
          <stop offset="1" stopColor="#1c0805" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-felt`} width="52" height="52" patternUnits="userSpaceOnUse">
          <image href={numberArt("checkout", "felt")} width="52" height="52" />
        </pattern>
        <pattern id={`${id}-bristle`} width="21" height="21" patternUnits="userSpaceOnUse" patternTransform="rotate(31)">
          <image href={numberArt("checkout", "felt")} width="21" height="21" />
        </pattern>
      </defs>
      <circle cx={C + 0.8} cy={C + 4.4} r={LOOK_RIM + 6.4} fill={`url(#${id}-drop)`} />
      {/* The rim: a bronze lip under it to the lower right, a bright band, then two fine rings. */}
      <circle cx={C + 0.5} cy={C + 1.5} r={LOOK_RIM - 0.5} fill="#2a1408" stroke={`url(#${id}-under)`} strokeWidth="1.5" />
      <circle cx={C} cy={C} r={LOOK_RIM - 1.1} fill="#1c120a" stroke={`url(#${id}-rim)`} strokeWidth="2" />
      <circle cx={C} cy={C} r={LOOK_RIM - 0.4} fill="none" stroke="#ffe9a8" strokeOpacity="0.4" strokeWidth="0.4" />
      <circle cx={C} cy={C} r={LOOK_RIM - 2.9} fill="none" stroke={`url(#${id}-rim)`} strokeWidth="0.6" />
      <circle cx={C} cy={C} r="100.7" fill={`url(#${id}-band)`} stroke="#0d0b09" strokeWidth="0.5" />
      <circle cx={C} cy={C} r="98.6" fill="none" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="0.35" />
      <path d={wedges.map((_, w) => `M${at(88, angleOf(w) - Math.PI / 20)}L${at(96, angleOf(w) - Math.PI / 20)}`).join("")} stroke="#ffffff" strokeOpacity="0.09" strokeWidth="0.35" />
      <circle cx={C + 0.6} cy={C + 0.8} r={R.doubleOut + 5} fill={`url(#${id}-well)`} />
      {wedges.map((value, w) => {
        const face = w % 2 === 0 ? FACE.dark : FACE.light;
        const single = value < 0 ? FACE.minus.single : face.single;
        return (
          <g key={w}>
            <path d={lookSector(R.bull, R.trebleIn, w)} fill={single} />
            <path d={lookSector(R.trebleIn, R.trebleOut, w)} fill={value < 0 ? FACE.minus.ring : face.ring} />
            <path d={lookSector(R.trebleOut, R.doubleIn, w)} fill={single} />
            <path d={lookSector(R.doubleIn, R.doubleOut, w)} fill={value < 0 ? FACE.minus.double : face.ring} />
          </g>
        );
      })}
      <circle cx={C} cy={C} r="100" fill={`url(#${id}-bristle)`} fillOpacity="0.8" />
      <circle cx={C} cy={C} r={R.doubleOut} fill={`url(#${id}-bristle)`} />
      <circle cx={C} cy={C} r={R.doubleOut} fill={`url(#${id}-lamp)`} />
      {/* The wire stands off the bristles: its shade falls down and to the right, soft first, then close. */}
      {([["#000000", 2.6, 0.12, 0.85], ["#000000", 1.4, 0.26, 0.6], ["#6f6658", 0.95, 0.75, 0.12], ["#d3c8ac", 0.46, 0.95, 0]] as const).map(([colour, wide, share, off]) => (
        <g key={wide} fill="none" stroke={colour} strokeWidth={wide} strokeOpacity={share} transform={off ? `translate(${off} ${off})` : undefined}>
          <path d={wedges.map((_, w) => `M${at(R.bull, angleOf(w) - Math.PI / 20)}L${at(R.doubleOut, angleOf(w) - Math.PI / 20)}`).join("")} />
          {[R.trebleIn, R.trebleOut, R.doubleIn, ...(off ? [] : [R.doubleOut])].map((r) => <circle key={r} cx={C} cy={C} r={r} />)}
        </g>
      ))}
      <circle cx={C + 0.4} cy={C + 0.6} r={R.bull + 0.6} fill="#000000" fillOpacity="0.35" />
      <circle cx={C} cy={C} r={R.bull - 0.2} fill="#1b9a48" stroke="#d6b05c" strokeWidth="0.9" />
      <circle cx={C} cy={C} r={R.inner + 0.3} fill="#d93a43" stroke="#ecd9a0" strokeWidth="0.75" />
      <circle cx={C} cy={C} r={R.inner - 0.4} fill="none" stroke="#7a1018" strokeOpacity="0.7" strokeWidth="0.6" />
      <circle cx={C} cy={C} r={R.bull - 0.6} fill={`url(#${id}-bristle)`} />
      {[45, 135, 225, 315].map((deg) => <circle key={deg} cx={C + 93.5 * Math.cos((deg * Math.PI) / 180)} cy={C + 93.5 * Math.sin((deg * Math.PI) / 180)} r="1.15" fill="#a5722f" stroke="#1a1208" strokeWidth="0.4" />)}
    </g>
  );
});

/** The numbers round the board, and what earlier darts closed: hatched to the rim, the number grey, nothing struck through. */
export function LookClosedAndNumbers({ wedges, closed, id }: { wedges: readonly number[]; closed: CheckoutClosed; id: string }) {
  const shut = (bits: number) => Array.from({ length: 21 }, (_, w) => w).filter((w) => bits & (1 << w));
  const all = shut(closed.all);
  return (
    <g pointerEvents="none" data-checkout-closed={all.join(",") || undefined} data-checkout-closed-trebles={shut(closed.treble).join(",") || undefined}>
      <defs>
        <pattern id={`${id}-hatch`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="4" height="4" fill="#12161c" />
          <rect width="1.45" height="4" fill="#5a626d" /><rect x="1.45" width="0.5" height="4" fill="#000000" fillOpacity="0.5" />
        </pattern>
      </defs>
      {shut(closed.treble & ~closed.all).map((w) => <path key={`t${w}`} d={lookSector(R.trebleIn, R.trebleOut, w)} fill={`url(#${id}-hatch)`} stroke="#0c1016" strokeWidth="0.5" />)}
      {all.map((w) =>
        w === CHECKOUT_BULL ? (
          <circle key={w} cx={C} cy={C} r={R.bull} fill={`url(#${id}-hatch)`} />
        ) : (
          <g key={w}>
            <path d={lookSector(R.bull, 100, w)} fill={`url(#${id}-hatch)`} stroke="#0c1016" strokeWidth="0.6" />
            <path d={lookSector(R.doubleIn, R.doubleOut, w)} fill="#05080c" fillOpacity="0.5" />
          </g>
        ),
      )}
      {wedges.map((value, w) => {
        const x = C + 92 * Math.cos(angleOf(w));
        const y = C + 92 * Math.sin(angleOf(w));
        const off = (closed.all & (1 << w)) !== 0;
        const text = value < 0 ? `−${-value}` : String(value);
        const size = text.length > 2 ? 8.6 : 10.5;
        if (value < 0) {
          const half = text.length > 2 ? 11.6 : 9.4;
          const px = Math.max(-2.5 + half, Math.min(202.5 - half, x));
          return (
            <g key={w} opacity={off ? 0.5 : 1}>
              <rect x={px - half} y={y - 6.4} width={half * 2} height="12.8" rx="2.4" fill="#c01c38" stroke="#ffd9cf" strokeWidth="0.75" />
              <text x={px} y={y} dy="0.36em" textAnchor="middle" fontSize={10.6} fontWeight="900" fill="#fff4e2" data-checkout-wedge-number={w}>{text}</text>
            </g>
          );
        }
        return (
          <g key={w} fontSize={size} fontWeight="900" textAnchor="middle">
            {/* Raised letters: a dark cast, the letter's own side, then its face. */}
            {off ? null : <text x={x + 0.5} y={y + 1.2} dy="0.36em" fill="#000000" fillOpacity="0.6" aria-hidden="true">{text}</text>}
            <text x={x} y={y + 0.35} dy="0.36em" fill={off ? "#4b4d50" : "#a9a498"} aria-hidden="true">{text}</text>
            <text x={x} y={y - 0.4} dy="0.36em" fill={off ? "#80858d" : "#f7f4ea"} data-checkout-wedge-number={w}>{text}</text>
          </g>
        );
      })}
    </g>
  );
}

/** The doubles to finish on: two bright wires and a wash of light over the ring. */
export function LookGlow({ warm = 0 }: { warm?: number }) {
  const mid = (R.doubleIn + R.doubleOut) / 2;
  const colour = warm > 0.5 ? "#96ea7c" : "#3df08e";
  return (
    <g pointerEvents="none" fill="none" stroke={colour} data-checkout-glow="2">
      <circle cx={C} cy={C} r={mid} strokeWidth={R.doubleOut - R.doubleIn + 7} strokeOpacity="0.06" />
      <circle cx={C} cy={C} r={mid} strokeWidth={R.doubleOut - R.doubleIn} stroke="#8dffb9" strokeOpacity="0.04" />
      {[R.doubleIn, R.doubleOut].map((r) => (
        <g key={r}><circle cx={C} cy={C} r={r} strokeWidth="2.6" strokeOpacity="0.28" /><circle cx={C} cy={C} r={r} strokeWidth="1.05" /></g>
      ))}
    </g>
  );
}

/**
 * How a dart leans: its flights toward the middle of the board (a bull's dart up and to the right). One in the lower half
 * never stands steeper than the signed picture's 41 degrees, so its flights stay clear of the bull.
 */
export function dartLean(x: number, y: number, steep = true): number {
  const dx = C - x;
  const dy = C - y;
  if (Math.hypot(dx, dy) < 14) return -52;
  const lean = (Math.atan2(dy, dx) * 180) / Math.PI + (dx > 0 ? 5 : -5);
  if (steep || dy > 0) return lean;
  return dx > -6 ? (lean < -30 ? -41 : lean) : lean > -150 ? -139 : lean;
}

/** A brass dart, its tip at the group's origin and lying along +x, the flights seen a little from the side. */
export function LookDartBody({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8a4a18" /><stop offset="0.28" stopColor="#ffd796" /><stop offset="0.5" stopColor="#d98a3c" /><stop offset="0.8" stopColor="#8a4517" /><stop offset="1" stopColor="#4a220a" />
        </linearGradient>
        <linearGradient id={`${id}-pale`} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#ffe9a4" /><stop offset="0.5" stopColor="#fff3cd" /><stop offset="1" stopColor="#e89a2a" />
        </linearGradient>
        <linearGradient id={`${id}-amber`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffc23c" /><stop offset="0.45" stopColor="#ffb21e" /><stop offset="0.75" stopColor="#d4730c" /><stop offset="1" stopColor="#ffd25e" />
        </linearGradient>
      </defs>
      <path d="M0 0L7 -0.75V0.75Z" fill="#fbe7b6" stroke="#4a2a10" strokeWidth="0.4" />
      <path d="M22 -0.8H39V0.8H22Z" fill="#f0a63f" stroke="#5a2f0c" strokeWidth="0.35" /><path d="M23 -0.25H38.6" stroke="#ffe6a6" strokeWidth="0.45" />
      <rect x="5.6" y="-2.15" width="17.8" height="4.3" rx="1.2" fill={`url(#${id}-brass)`} stroke="#3c1c08" strokeWidth="0.45" />
      <path d="M8.2 -1.9V1.9M10.2 -1.9V1.9M12.2 -1.9V1.9M14.2 -1.9V1.9M16.2 -1.9V1.9M18.2 -1.9V1.9M20.2 -1.9V1.9" stroke="#4a210a" strokeWidth="0.8" strokeOpacity="0.75" />
      <path d="M6.7 -1.2V0.5M22.1 -1.3V0.4" stroke="#fff4e4" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M38.2 0L45.4 -4.4L55.2 -0.6L38.8 0.5Z" fill={`url(#${id}-pale)`} stroke="#8a4a10" strokeWidth="0.4" strokeLinejoin="round" />
      <path d="M38.2 0L55.2 -0.6L56.4 5.2L42.6 3.6Z" fill={`url(#${id}-amber)`} stroke="#8a4a10" strokeWidth="0.4" strokeLinejoin="round" />
      <path d="M38.6 0L55 -0.6" stroke="#fff6d2" strokeWidth="0.45" strokeOpacity="0.8" />
    </g>
  );
}

/** A dart in the board. `finish`: the shorter one of the finishes' pictures, its flights straight at the middle. */
export function LookDart({ x, y, id, flying = false, finish = false }: { x: number; y: number; id: string; flying?: boolean; finish?: boolean }) {
  const lean = dartLean(x, y, finish);
  const size = finish ? 0.72 : 1;
  // The lamp stands above on the left: the shade leaves the tip and falls away under the flights.
  const fall = Math.cos((lean * Math.PI) / 180) >= 0 ? 18 : -18;
  return (
    <g>
      <defs><radialGradient id={`${id}-shade`}><stop offset="0" stopColor="#000000" stopOpacity="0.75" /><stop offset="0.45" stopColor="#000000" stopOpacity="0.42" /><stop offset="1" stopColor="#000000" stopOpacity="0" /></radialGradient></defs>
      <g className={flying ? "ncl-shade" : undefined} fill={`url(#${id}-shade)`} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(lean + fall).toFixed(1)}) scale(${size})`}>
        <ellipse cx="15" rx="13" ry="3.6" /><ellipse cx="31" rx="14" ry="2.4" fillOpacity="0.55" /><ellipse cx="47" rx="10" ry="5.4" />
      </g>
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
        <g data-checkout-flight={flying ? "" : undefined}>
          <g transform={`rotate(${lean.toFixed(1)}) scale(${size})`}><LookDartBody id={id} /></g>
        </g>
      </g>
    </g>
  );
}

/** The dart as it flies in a winning finish: near the eye, big and bold, its tip at the origin and lying along +x. */
function FlyingDart() {
  return (
    <g stroke="#8a3f0c" strokeWidth="1.5" strokeLinejoin="round">
      <path d="M57 -10L78 -10M55 -16L74 -16M57 9L80 9M62 15L84 15M34 -9L52 -9M30 11L52 11M88 -9H97M86 -15H94M88 8H97M90 14H99" stroke="#ffe48c" strokeWidth="0.9" />
      <path d="M0 0L11 -2.6V2.6Z" fill="#fff6df" stroke="none" />
      <path d="M37 -1.6H53V1.6H37Z" fill="#ffc244" strokeWidth="1" />
      <path d="M10 -4.6L12 -5.2H37L40 -3.4V3.4L37 5.2H12L10 4.6Z" fill="#a4500f" />
      <path d="M13.4 -4.4V4.4M17.2 -4.4V4.4M21 -4.4V4.4M24.8 -4.4V4.4M28.6 -4.4V4.4M32.4 -4.4V4.4M36.2 -4.4V4.4" stroke="#ffb52e" strokeWidth="2.2" />
      <path d="M13.4 1.8V4.2M17.2 1.8V4.2M21 1.8V4.2M24.8 1.8V4.2M28.6 1.8V4.2M32.4 1.8V4.2M36.2 1.8V4.2" stroke="#fff0c2" strokeWidth="2.2" />
      <path d="M50 0L69 -15.4L79 -15.4L81 0Z" fill="#ffc22e" /><path d="M50 0L69 -15.4L73 0Z" fill="#ffe680" stroke="none" />
      <path d="M50 0L68 14.4L81 0Z" fill="#ffc22e" /><path d="M81 0L68 14.4L83 14.8Z" fill="#e6740e" />
      <path d="M46 0H82" stroke="#fff4c0" strokeWidth="2.4" />
    </g>
  );
}

export interface BoardDart {
  x: number;
  y: number;
}

/**
 * The live board: the art, the ring to finish on, what is closed, the darts of the target being thrown at and the touch
 * being aimed. A touch is handed on in the board's own 200 units, exactly as checkout.tsx's Board does.
 */
export function LookBoard({
  wedges,
  closed,
  darts,
  size,
  glow = false,
  warm = 0,
  busted = false,
  flying = -1,
  flight,
  onLand,
  onPoint,
  aim = null,
  style,
  children,
}: {
  wedges: readonly number[];
  closed: CheckoutClosed;
  darts: readonly BoardDart[];
  /** The rim's outer width on the screen. */
  size: number;
  glow?: boolean;
  warm?: number;
  busted?: boolean;
  /** The dart in the air, or -1, and its way there (checkoutFx.ts). */
  flying?: number;
  flight?: { frames: (spot: BoardDart) => Keyframe[]; ms: number };
  onLand?: () => void;
  onPoint?: (kind: "down" | "move" | "up" | "cancel", x: number, y: number) => void;
  /** The touch, and the band it would score in. */
  aim?: { x: number; y: number; band: string | null } | null;
  style?: { left: number; top: number };
  children?: ReactNode;
}) {
  const id = `nc${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const svg = useRef<SVGSVGElement | null>(null);
  const land = useRef(onLand);
  land.current = onLand;
  // The flight is a picture only: the dart is already in the log, and the next touch is never held for it.
  useEffect(() => {
    const spot = darts[flying];
    if (!spot) return undefined;
    const body = svg.current?.querySelector<SVGGElement>(`[data-checkout-dart="${flying}"] [data-checkout-flight]`);
    let live = true;
    const landed = () => {
      if (live) land.current?.();
    };
    if (!body || !flight || typeof body.animate !== "function" || gameFxVariant("drop") === "reduced") {
      landed();
      return () => {
        live = false;
      };
    }
    const anim = body.animate(flight.frames(spot), { duration: flight.ms, easing: "cubic-bezier(.3,.05,.55,1)", fill: "backwards" });
    anim.finished.then(() => {
      gameFx("drop", body, { silent: true });
      landed();
    }, () => undefined);
    return () => {
      live = false;
      anim.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flying, darts.length]);
  const local = (event: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const r = event.currentTarget.getBoundingClientRect();
    return [((event.clientX - r.left) / r.width) * 200, ((event.clientY - r.top) / r.height) * 200];
  };
  const unit = size / (2 * LOOK_RIM);
  return (
    <svg
      ref={svg}
      className={style ? "ncl-board" : undefined}
      viewBox="0 0 200 200"
      width={unit * 200}
      height={unit * 200}
      role="group"
      aria-label="Dartboard"
      data-checkout-tap={onPoint ? "" : undefined}
      style={{ display: "block", overflow: "visible", fontFamily: "var(--jz-font)", touchAction: onPoint ? "none" : undefined, ...style }}
      {...(onPoint
        ? {
            onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              onPoint("down", ...local(e));
            },
            onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
              if (e.buttons || e.pointerType === "touch") onPoint("move", ...local(e));
            },
            onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => onPoint("up", ...local(e)),
            onPointerCancel: (e: ReactPointerEvent<SVGSVGElement>) => onPoint("cancel", ...local(e)),
          }
        : {})}
    >
      <LookBoardArt wedges={wedges} id={id} />
      {glow ? <LookGlow warm={warm} /> : null}
      <LookClosedAndNumbers wedges={wedges} closed={closed} id={id} />
      {aim ? (
        <g pointerEvents="none" data-checkout-aim={aim.band ? "" : "miss"}>
          {aim.band ? <path d={aim.band} fill="#ffffff" fillOpacity="0.42" stroke="#ffffff" strokeWidth="1.3" /> : null}
          <circle cx={aim.x} cy={aim.y} r="9" fill="none" stroke="#ffffff" strokeWidth="1" />
        </g>
      ) : null}
      {darts.map((d, i) => (
        <g key={i} data-checkout-dart={i} className={busted ? "ncl-bust" : undefined} pointerEvents="none">
          <LookDart x={d.x} y={d.y} id={id} flying={i === flying} />
        </g>
      ))}
      {children}
    </svg>
  );
}

/** A dart's band as a path: its ring in its wedge, or the bull's disc. */
export function lookBand(dart: CheckoutDart): string {
  if (dart.wedge === CHECKOUT_BULL) {
    const r = dart.ring === 2 ? R.inner : R.bull;
    return `M${C - r} ${C}A${r} ${r} 0 1 0 ${C + r} ${C}A${r} ${r} 0 1 0 ${C - r} ${C}Z`;
  }
  const [a, b] = dart.ring === 2 ? [R.doubleIn, R.doubleOut] : dart.ring === 3 ? [R.trebleIn, R.trebleOut] : [R.trebleOut, R.doubleIn];
  return lookSector(a, b, dart.wedge) + (dart.ring === 1 ? lookSector(R.bull, R.trebleIn, dart.wedge) : "");
}

export interface StripTarget {
  /** What the cell reads: the target, or what is left of it while it is thrown at. */
  value: number;
  target: number;
  darts: number;
  used: number;
  exact: boolean;
  /** "gold": it has flipped in the winning finish, with the darts that did it under it. */
  state: "done" | "now" | "next" | "gold";
  names?: string;
  /** 0 to 1: the flip to gold. */
  turn?: number;
}

/** How tall a target stands part of the way through its flip to gold. */
const flipped = (turn: number) => Math.max(0.55, Math.abs(1 - 2 * turn) * 0.45 + 0.55);

/** Every target in order on one dark strip, a dot for each dart. */
export function TargetStrip({ targets, bust = false, dim = 0 }: { targets: readonly StripTarget[]; bust?: boolean; dim?: number }) {
  return (
    <ol className="ncl-strip" aria-label="Targets, in order" data-checkout-targets="">
      {targets.map((t, i) => (
        <li
          key={i}
          data-state={t.state}
          data-bust={bust && t.state === "now" ? "" : undefined}
          data-turning={t.turn !== undefined && t.turn < 1 ? "" : undefined}
          aria-current={t.state === "now" ? "step" : undefined}
          aria-label={`${t.target}, ${t.exact ? "exactly " : ""}${t.darts} ${t.darts === 1 ? "dart" : "darts"}${t.state === "done" || t.state === "gold" ? ", checked out" : t.state === "now" ? `, ${t.value} left` : ""}`}
          style={{ ...(t.state === "now" && dim ? { opacity: 1 - 0.62 * dim } : {}), ...(t.turn !== undefined && t.turn < 1 ? { transform: `scaleY(${flipped(t.turn)})` } : {}) }}
        >
          <b data-long={String(t.value).length > 2 ? "" : undefined}>{t.value}</b>
          <span aria-hidden="true">{Array.from({ length: t.darts }, (_, k) => <i key={k} data-used={k < t.used ? "" : undefined} />)}</span>
          {t.names ? <em data-long={t.names.length > 8 && targets.length > 3 ? "" : undefined} style={t.turn !== undefined && t.turn < 1 ? { transformOrigin: "50% 0", transform: `translateY(${(23 * (1 - flipped(t.turn))) / flipped(t.turn)}px) scaleY(${1 / flipped(t.turn)})` } : undefined}>{t.names}</em> : null}
        </li>
      ))}
    </ol>
  );
}

export interface FinishDart {
  x: number;
  y: number;
  wedge: number;
  ring: number;
  target: number;
  /** The dart that checked its target out. */
  last: boolean;
}

/** When each dart of a winning finish lands, as a share of it. */
const WIN_FROM = 0.1;
const WIN_TO = 0.72;
export function winDartAt(i: number, n: number): number {
  return n <= 1 ? WIN_FROM : WIN_FROM + ((WIN_TO - WIN_FROM) * i) / (n - 1);
}

/**
 * The winning finish over the board: the round's darts fly in again in order, each finishing dart fills its wedge with
 * light, and a comet of gold runs round the doubles. Drawn in the board's own 200 units.
 */
export function WinOverBoard({ darts, p, id }: { darts: readonly FinishDart[]; p: number; id: string }) {
  const FLY = 0.075;
  const comet = p < 0.98 ? -40 + p * 620 : null;
  const warm = span(p, 0.08, 0.7);
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`${id}-spark`}><stop offset="0" stopColor="#ffffff" /><stop offset="0.12" stopColor="#fff6cf" stopOpacity="0.92" /><stop offset="0.4" stopColor="#ffd970" stopOpacity="0.42" /><stop offset="1" stopColor="#ffcf5a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" cx={C} cy={C} r={R.doubleOut}><stop offset="0.1" stopColor="#e0a830" stopOpacity="0.16" /><stop offset="0.6" stopColor="#e6b43c" stopOpacity="0.22" /><stop offset="1" stopColor="#f6c648" stopOpacity="0.32" /></radialGradient>
        <radialGradient id={`${id}-warm`}><stop offset="0" stopColor="#ffe08a" stopOpacity="0.62" /><stop offset="0.45" stopColor="#ffd060" stopOpacity="0.26" /><stop offset="1" stopColor="#ffc84a" stopOpacity="0" /></radialGradient>
      </defs>
      {darts.map((d, i) => {
        const t = p - winDartAt(i, darts.length);
        if (t < 0 || d.wedge === CHECKOUT_BULL) return null;
        const a = angleOf(d.wedge);
        const on = Math.min(1, t / 0.06);
        // A finishing dart lights its wedge to the rim of the doubles, an earlier one to the ring it stands in.
        const rim = d.last || d.ring === 2 ? R.doubleOut : d.ring === 3 ? R.trebleOut : R.doubleIn;
        const band = d.ring === 3 ? (R.trebleIn + R.trebleOut) / 2 + 1 : (R.doubleIn + R.doubleOut) / 2 + 1;
        const [from, to] = [a - Math.PI / 20, a + Math.PI / 20];
        const inset = 1.6 / band;
        const sides = `M${at(R.bull, from)}L${at(rim, from)}M${at(R.bull, to)}L${at(rim, to)}`;
        return (
          <g key={`w${i}`} opacity={on}>
            <path d={lookSector(R.bull, rim, d.wedge)} fill={`url(#${id}-beam)`} />
            <circle cx={C + band * Math.cos(a)} cy={C + band * Math.sin(a)} r="25" fill={`url(#${id}-warm)`} />
            <path d={`M${at(rim, from)}A${rim} ${rim} 0 0 1 ${at(rim, to)}`} fill="none" stroke="#c99a34" strokeWidth="0.6" />
            <path d={sides} stroke="#3a2608" strokeOpacity="0.5" strokeWidth="2.2" /><path d={sides} stroke="#ffe063" strokeWidth="1" />
            {d.ring === 1 && !d.last ? null : <path d={`M${at(band, from + inset)}A${band} ${band} 0 0 1 ${at(band, to - inset)}`} fill="none" stroke="#ffec94" strokeWidth="2.2" />}
          </g>
        );
      })}
      {[R.trebleIn, R.trebleOut].map((r) => <circle key={r} cx={C} cy={C} r={r} fill="none" stroke="#e0a83c" strokeWidth="0.7" strokeOpacity={0.6 * warm} />)}
      {comet !== null
        ? (() => {
            const arc = (r: number, back: number, head = 0) => `M${at(r, ((comet - back) * Math.PI) / 180)}A${r} ${r} 0 0 1 ${at(r, ((comet - head) * Math.PI) / 180)}`;
            const r = R.doubleIn + 1.6;
            return (
              <g fill="none">
                {[34, 26, 18].map((back) => <path key={back} d={arc(r, back)} stroke="#ffd84f" strokeWidth="3.6" strokeOpacity="0.36" />)}
                <path d={arc(r - 2.4, 74)} stroke="#fffbe6" strokeWidth="0.9" strokeOpacity="0.75" />
              </g>
            );
          })()
        : null}
      {darts.map((d, i) => {
        const t = p - winDartAt(i, darts.length);
        if (t >= 0) {
          const shine = d.last ? Math.min(1, t / 0.12) : 0;
          return (
            <g key={i}>
              <g transform={t < 0.09 ? `rotate(${Math.sin(t * 92) * 7 * (1 - t / 0.09)} ${d.x} ${d.y})` : undefined}>
                <LookDart x={d.x} y={d.y} id={id} finish />
              </g>
              {d.last || d.ring === 3 ? <circle cx={d.x} cy={d.y} r="22" fill={`url(#${id}-warm)`} opacity={0.6 * Math.min(1, t / 0.06)} /> : null}
              {shine > 0 ? <path d={`M${d.x - 4.6} ${d.y}L${d.x} ${d.y - 0.6}L${d.x + 4.6} ${d.y}L${d.x} ${d.y + 0.6}ZM${d.x} ${d.y - 5.4}L${d.x + 0.6} ${d.y}L${d.x} ${d.y + 5.4}L${d.x - 0.6} ${d.y}Z`} fill="#fffdf0" opacity={0.9 * shine * warm} /> : null}
            </g>
          );
        }
        if (t < -FLY) return null;
        // In flight: big, from the upper left, straight at its place.
        const f = 1 + t / FLY;
        const far = 1 - f * f;
        return (
          <g key={i} transform={`translate(${d.x - 9 * far} ${d.y - 22 * far}) rotate(${-107 - 5 * far}) scale(${0.68 + 0.36 * far})`}>
            <FlyingDart />
          </g>
        );
      })}
      {darts.map((d, i) => {
        const t = p - winDartAt(i, darts.length);
        if (t < 0 || t > 0.09) return null;
        const s = 1 - t / 0.09;
        const rays = d.last ? 26 : 10;
        const ray = (k: number, from: number) => {
          const a = (k * Math.PI * 2) / rays + i + ((k * 5) % 7) * 0.03;
          const far = (d.last ? 54 : 20) * (0.42 + (0.58 * ((k * 7) % 11)) / 10) * (1.15 - s * 0.35);
          return `M${(Math.cos(a) * from * far).toFixed(1)} ${(Math.sin(a) * from * far).toFixed(1)}L${(Math.cos(a) * far).toFixed(1)} ${(Math.sin(a) * far).toFixed(1)}`;
        };
        const all = Array.from({ length: rays }, (_, k) => k);
        return (
          <g key={`s${i}`} opacity={s} transform={`translate(${d.x} ${d.y})`}>
            <circle r={d.last ? 50 : 15} fill={`url(#${id}-spark)`} />
            <path d={all.map((k) => ray(k, 0.12)).join("")} stroke="#ffe9a4" strokeWidth="0.45" strokeOpacity="0.8" />
            <path d={all.filter((k) => k % 4 === 1).map((k) => ray(k, 0.4)).join("")} stroke="#fffdf0" strokeWidth="0.7" />
            {d.last ? <path d="M-58 -0.35H58V0.35H-58ZM-20 0L0 -1.7L20 0L0 1.7ZM0 -31L1.7 0L0 31L-1.7 0Z" fill="#fffdf0" /> : null}
          </g>
        );
      })}
    </g>
  );
}

/** The losing finish: the lamps dip over the wood and two beams stay on the board. In screen pixels. */
export function LampsDip({ near, width, height, top, cx, cy, r, p, glow }: { near: boolean; width: number; height: number; top: number; cx: number; cy: number; r: number; p: number; glow: readonly { x: number; y: number }[] }) {
  const id = `ld${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const dark = span(p, 0.04, 0.34);
  const beam = span(p, 0.2, 0.45) * (1 - (near ? 0.2 : 0.55) * span(p, 0.7, 1));
  return (
    <svg className="nl-layer" style={{ zIndex: 3 }} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-checkout-finish="loss">
      <defs>
        <linearGradient id={`${id}-l`} gradientUnits="userSpaceOnUse" x1={cx - width / 2 + 15} y1={top} x2={cx - r * 0.2} y2={cy - r * 0.35}><stop offset="0" stopColor="#efe6d2" stopOpacity="0.56" /><stop offset="0.45" stopColor="#efe6d2" stopOpacity="0.3" /><stop offset="1" stopColor="#ffe9b8" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-r`} gradientUnits="userSpaceOnUse" x1={cx + width / 2 - 15} y1={top} x2={cx + r * 0.2} y2={cy - r * 0.35}><stop offset="0" stopColor="#efe6d2" stopOpacity="0.56" /><stop offset="0.45" stopColor="#efe6d2" stopOpacity="0.3" /><stop offset="1" stopColor="#ffe9b8" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}-w`}><stop offset="0" stopColor="#ffd56a" stopOpacity="0.42" /><stop offset="0.5" stopColor="#ffc84e" stopOpacity="0.2" /><stop offset="1" stopColor="#ffc040" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-d`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={height}><stop offset="0" stopColor="#0c090b" stopOpacity="0.84" /><stop offset={(cy - top) / (height - top)} stopColor="#0b0b0f" stopOpacity="0.66" /><stop offset={Math.min(0.97, (cy + r - top) / (height - top))} stopColor="#08080c" stopOpacity="0.92" /><stop offset="1" stopColor="#07080d" stopOpacity="0.985" /></linearGradient>
        <radialGradient id={`${id}-hole`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={r * 0.95}><stop offset="0" stopColor="#000" stopOpacity="0.62" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <mask id={`${id}-m`}><rect width={width} height={height} fill="#fff" /><circle cx={cx} cy={cy} r={r * 0.95} fill={`url(#${id}-hole)`} /></mask>
        <filter id={`${id}-b`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8" /></filter>
      </defs>
      <rect y={top} width={width} height={height - top} fill={`url(#${id}-d)`} opacity={dark} mask={`url(#${id}-m)`} />
      <g opacity={beam} filter={`url(#${id}-b)`}>
        {[-1, 1].map((side) => (
          <path key={side} d={`M${cx + side * (width / 2 - 10)} ${top - 6}L${cx + side * (width / 2 - 48)} ${top - 6}L${cx - side * r * 0.12} ${cy - r * 0.3}L${cx + side * r * 0.56} ${cy - r * 0.5}Z`} fill={`url(#${id}-${side < 0 ? "l" : "r"})`} />
        ))}
      </g>
      {/* The beams warm the darts they fall on. */}
      <g opacity={beam * (1 - span(p, 0.7, 1))}>{glow.map((g, i) => <circle key={i} cx={g.x} cy={g.y} r={r * 0.25} fill={`url(#${id}-w)`} />)}</g>
    </svg>
  );
}

/** A gold key with a drawn sign: never full width, the sign says what it does and the label says it aloud. */
export function BrassKey({ sign, label, disabled, nudge = false, onClick }: { sign: "undo" | "reset"; label: string; disabled: boolean; nudge?: boolean; onClick: () => void }) {
  return (
    <PlayButton tone="honey" className="ncl-key" aria-label={label} data-nudge={nudge ? "" : undefined} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 32 32" width="37" height="37" fill="none" stroke="#4a260e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {sign === "undo" ? <path d="M10 6.5L3.5 12.5L10 18.5M4 12.5H20.5Q28.5 12.5 28.5 20.5V25.5" /> : <path d="M6.6 6V13.4H14M7 12.8A11 11 0 1 1 6.2 20.5" />}
      </svg>
    </PlayButton>
  );
}

/**
 * The performance box: the scorer's chalkboard, pulled along the oak rail, the visit chalked up and underlined twice. The
 * same board for a win and a loss.
 */
export function CheckoutBox() {
  const box = usePerformanceBox();
  const rows = box.parts.length > 2 ? 2 : 1;
  const id = `ncb${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div className="ncb" data-still={box.still ? "" : undefined} data-rows={rows}>
      <div className="ncb-rail" aria-hidden="true" />
      <div className="ncb-board">
        <svg className="ncb-chalk" viewBox="0 0 299 284" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-x`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6e2f18" /><stop offset="0.3" stopColor="#b8693c" /><stop offset="0.55" stopColor="#8f4726" /><stop offset="0.85" stopColor="#a65a32" /><stop offset="1" stopColor="#7c3a1e" /></linearGradient>
            <linearGradient id={`${id}-t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cf8a52" /><stop offset="0.35" stopColor="#b26a3c" /><stop offset="1" stopColor="#93502c" /></linearGradient>
            <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8e4a29" /><stop offset="0.5" stopColor="#74371d" /><stop offset="1" stopColor="#54230f" /></linearGradient>
            <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0.25" y2="1"><stop offset="0" stopColor="#122a2a" /><stop offset="0.5" stopColor="#15302f" /><stop offset="1" stopColor="#0f2424" /></linearGradient>
            <linearGradient id={`${id}-e`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0.6" /><stop offset="1" stopColor="#000" stopOpacity="0" /></linearGradient>
            <pattern id={`${id}-g`} width="299" height="7" patternUnits="userSpaceOnUse"><path d="M0 0.7H299M0 3.1H299M0 5.2H299" stroke="#000" strokeOpacity="0.16" strokeWidth="0.9" /><path d="M0 1.9H299M0 6.3H299" stroke="#bfe6dc" strokeOpacity="0.035" strokeWidth="0.8" /></pattern>
          </defs>
          {/* The slate in its oak frame: two uprights, two rails, a brass lip and a screw at each corner. */}
          <rect x="10" y="10" width="279" height="262" fill={`url(#${id}-s)`} /><rect x="10" y="10" width="279" height="262" fill={`url(#${id}-g)`} />
          <rect x="12" y="13" width="275" height="8" fill={`url(#${id}-e)`} />
          <path d="M13 268.6H286V14" fill="none" stroke="#f0b268" strokeWidth="3" /><path d="M12 13.2H287" stroke="#3a190b" strokeWidth="1.2" />
          <rect x="1" width="297" height="13" fill={`url(#${id}-t)`} /><path d="M1 0.6H298" stroke="#e2a468" strokeWidth="1.2" />
          <rect x="1" y="271" width="297" height="13" fill={`url(#${id}-b)`} />
          <path d="M20 3.6H280M30 6.4H262M24 9.4H275M22 275.4H270M34 278.6H280" stroke="#4d2010" strokeOpacity="0.32" strokeWidth="0.7" />
          {[1, 287.5].map((x) => (
            <g key={x}>
              <rect x={x} width="10.5" height="284" fill={`url(#${id}-x)`} /><path d={`M${x} 0.6H${x + 10.5}`} stroke="#e2a468" strokeWidth="1.2" />
              <path d={`M${x + 2.4} 16V268M${x + 5.2} 14V270M${x + 8} 20V262`} stroke="#4d2010" strokeOpacity="0.35" strokeWidth="0.7" />
              {[7.6, 276.4].map((y) => <g key={y}><circle cx={x + 5.2} cy={y} r="4.2" fill="#4a1e0d" /><circle cx={x + 5.2} cy={y} r="3" fill="#dda862" /><path d={`M${x + 3.6} ${y + 1.6}L${x + 6.8} ${y - 1.6}`} stroke="#4a240f" strokeWidth="1.1" /></g>)}
            </g>
          ))}
          <g stroke="#e9e6d2" fill="none" strokeLinecap="round">
            <path d="M32 76.2L78 75.7L150 76.2L210 75.6L267 76.3" strokeWidth="1.6" strokeOpacity="0.62" /><path d="M32 77.2L120 76.8L267 77.1" strokeWidth="0.7" strokeOpacity="0.7" strokeDasharray="21 1.5 34 0.8 12 1.2" />
            <path d="M150 77L149.6 120L150.2 160L149.4 203" strokeWidth="1.2" strokeOpacity="0.6" /><path d="M150.6 78V202" strokeWidth="0.6" strokeOpacity="0.5" strokeDasharray="14 1 25 1.4" />
            {rows === 2 ? <path d="M26 139.9L98 139.5L172 139.9L273 139.5" strokeWidth="1" strokeOpacity="0.42" strokeDasharray="46 0.8 23 0.6" /> : null}
            <path className="ncb-under" d="M33 203.4L110 203L190 203.5L267 203.1M34 206.6L120 206.2L205 206.7L266 206.3" strokeWidth="1.2" strokeOpacity="0.72" pathLength="1" />
          </g>
          {Array.from({ length: 18 }, (_, i) => <rect key={i} x={26 + i * 13.95} y="18" width="13.4" height="4" fill={["#e25a52", "#f6efd4", "#43b185"][i % 3]} />)}
        </svg>
        <div className="ncb-score" data-long={scoreLength(box.score)}>{box.score.text}</div>
        <ul className="ncb-parts" data-count={box.parts.length}>
          {box.parts.map((part) => <li key={part.name}><em>{part.name}</em><b data-words={part.text.length > 3 ? "" : undefined}>{part.text}</b></li>)}
        </ul>
        <p className="ncb-line" data-long={lineLength(box.line)}>{box.line}</p>
        <i className="ncb-stick" aria-hidden="true" /><i className="ncb-stick" data-mint="" aria-hidden="true" />
        <button type="button" className="ncb-go" onClick={box.button.onPress}>{box.button.label}</button>
      </div>
    </div>
  );
}

