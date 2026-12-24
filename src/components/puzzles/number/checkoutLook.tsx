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
  dark: { single: "#232427", ring: "#d8323f" },
  light: { single: "#f3ebc8", ring: "#22a052" },
  minus: { single: "#b52646", ring: "#6b0a20", double: "#6a1a2a" },
};

/** The board itself: only what never changes in a round (the numbers are drawn over it, grey once closed). */
export const LookBoardArt = memo(function LookBoardArt({ wedges, id }: { wedges: readonly number[]; id: string }) {
  return (
    <g pointerEvents="none" data-checkout-board-look="signed">
      <defs>
        <linearGradient id={`${id}-rim`} x1="0.1" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor="#f3d486" />
          <stop offset="0.3" stopColor="#c0873a" />
          <stop offset="0.55" stopColor="#dca955" />
          <stop offset="0.8" stopColor="#8a5522" />
          <stop offset="1" stopColor="#d79c46" />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0.28" y1="0" x2="0.62" y2="1">
          <stop offset="0" stopColor="#6d6a5e" />
          <stop offset="0.3" stopColor="#3a3831" />
          <stop offset="0.7" stopColor="#1b1a17" />
          <stop offset="1" stopColor="#26231d" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`} cx="0.4" cy="0.18" r="0.85">
          <stop offset="0" stopColor="#fff6d8" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#fff6d8" stopOpacity="0.02" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
        </radialGradient>
        <radialGradient id={`${id}-drop`}>
          <stop offset="0.9" stopColor="#1c0805" stopOpacity="0.75" />
          <stop offset="1" stopColor="#1c0805" stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-felt`} width="52" height="52" patternUnits="userSpaceOnUse">
          <image href={numberArt("checkout", "felt")} width="52" height="52" />
        </pattern>
      </defs>
      <circle cx={C} cy={C + 4} r={LOOK_RIM + 5} fill={`url(#${id}-drop)`} />
      <circle cx={C} cy={C} r={LOOK_RIM - 1.1} fill="#241509" stroke={`url(#${id}-rim)`} strokeWidth="2.2" />
      <circle cx={C} cy={C} r={LOOK_RIM - 3.1} fill="none" stroke="#7c4f22" strokeWidth="0.7" />
      <circle cx={C} cy={C} r="100.3" fill={`url(#${id}-band)`} />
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
      <circle cx={C} cy={C} r="100" fill={`url(#${id}-felt)`} />
      <circle cx={C} cy={C} r={R.doubleOut} fill={`url(#${id}-lamp)`} />
      {/* The wire: a dark line under a pale one. */}
      {(["#2a1d10", "#d9cda4"] as const).map((colour, i) => (
        <g key={colour} fill="none" stroke={colour} strokeWidth={i ? 0.42 : 0.95} strokeOpacity={i ? 0.95 : 0.5}>
          <path d={wedges.map((_, w) => `M${at(R.bull, angleOf(w) - Math.PI / 20)}L${at(R.doubleOut, angleOf(w) - Math.PI / 20)}`).join("")} />
          {[R.trebleIn, R.trebleOut, R.doubleIn, R.doubleOut].map((r) => <circle key={r} cx={C} cy={C} r={r} />)}
        </g>
      ))}
      <circle cx={C} cy={C} r={R.bull} fill="#22904a" stroke="#d6b05c" strokeWidth="0.9" />
      <circle cx={C} cy={C} r={R.inner + 0.3} fill="#e0454a" stroke="#ecd9a0" strokeWidth="0.8" />
      {[45, 135, 225, 315].map((deg) => <circle key={deg} cx={C + 93.5 * Math.cos((deg * Math.PI) / 180)} cy={C + 93.5 * Math.sin((deg * Math.PI) / 180)} r="1.1" fill="#8d6530" stroke="#1a1208" strokeWidth="0.4" />)}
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
          <rect width="4" height="4" fill="#141a22" />
          <rect width="1.55" height="4" fill="#59616d" />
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
        const size = text.length > 2 ? 8.6 : 10.1;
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
            {off ? null : <text x={x} y={y + 0.9} dy="0.36em" fill="#000000" fillOpacity="0.55" aria-hidden="true">{text}</text>}
            <text x={x} y={y} dy="0.36em" fill={off ? "#858b94" : "#fbf5e4"} data-checkout-wedge-number={w}>{text}</text>
          </g>
        );
      })}
    </g>
  );
}

/** The doubles to finish on: two bright wires and a wash of light over the ring. */
export function LookGlow({ warm = 0 }: { warm?: number }) {
  const mid = (R.doubleIn + R.doubleOut) / 2;
  const colour = warm > 0.5 ? "#c8f56a" : "#3df08e";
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

/** How a dart leans: its flights toward the middle of the board (a bull's dart up and to the right). */
export function dartLean(x: number, y: number): number {
  const dx = C - x;
  const dy = C - y;
  if (Math.hypot(dx, dy) < 14) return -52;
  return (Math.atan2(dy, dx) * 180) / Math.PI + (dx > 0 ? 5 : -5);
}

/** A brass dart, its tip at the group's origin and lying along +x. */
export function LookDartBody({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3f12" /><stop offset="0.35" stopColor="#ffd9a0" /><stop offset="0.6" stopColor="#c9762c" /><stop offset="1" stopColor="#5a2a0c" />
        </linearGradient>
      </defs>
      <path d="M0 0L7 -0.55V0.55Z" fill="#f7e2ad" stroke="#4a2a10" strokeWidth="0.4" />
      <rect x="6.5" y="-1.75" width="17.5" height="3.5" rx="1.1" fill={`url(#${id}-brass)`} stroke="#3c1c08" strokeWidth="0.45" />
      <path d="M9 -1.7V1.7M11 -1.7V1.7M13 -1.7V1.7M15 -1.7V1.7M17 -1.7V1.7M19 -1.7V1.7M21 -1.7V1.7" stroke="#4a210a" strokeWidth="0.55" strokeOpacity="0.8" />
      <rect x="24" y="-0.6" width="16" height="1.2" fill="#ffc66a" stroke="#5a2f0c" strokeWidth="0.35" />
      <path d="M38 0L44 -5.8L56 -4.4L53 0Z" fill="#ffd45a" stroke="#6b3a08" strokeWidth="0.5" strokeLinejoin="round" />
      <path d="M38 0L44 5.2L56 3.8L53 0Z" fill="#f08c12" stroke="#6b3a08" strokeWidth="0.5" strokeLinejoin="round" />
      <path d="M38.6 -0.1L52.8 -0.2" stroke="#fff0b8" strokeWidth="0.7" />
    </g>
  );
}

export function LookDart({ x, y, id, flying = false }: { x: number; y: number; id: string; flying?: boolean }) {
  const lean = dartLean(x, y).toFixed(1);
  return (
    <g>
      {flying ? null : <g fill="#000000" transform={`translate(${(x + 5).toFixed(2)} ${(y + 6.5).toFixed(2)}) rotate(${lean})`}><ellipse cx="22" rx="19" ry="2.4" fillOpacity="0.2" /><ellipse cx="44" rx="9.5" ry="5" fillOpacity="0.24" /><ellipse cx="44" rx="7" ry="3.2" fillOpacity="0.3" /></g>}
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
        <g data-checkout-flight={flying ? "" : undefined}>
          <g transform={`rotate(${lean})`}><LookDartBody id={id} /></g>
        </g>
      </g>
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

/** Every target in order on one dark strip, a dot for each dart. */
export function TargetStrip({ targets, bust = false, dim = 0 }: { targets: readonly StripTarget[]; bust?: boolean; dim?: number }) {
  return (
    <ol className="ncl-strip" aria-label="Targets, in order" data-checkout-targets="">
      {targets.map((t, i) => (
        <li
          key={i}
          data-state={t.state}
          data-bust={bust && t.state === "now" ? "" : undefined}
          aria-current={t.state === "now" ? "step" : undefined}
          aria-label={`${t.target}, ${t.exact ? "exactly " : ""}${t.darts} ${t.darts === 1 ? "dart" : "darts"}${t.state === "done" || t.state === "gold" ? ", checked out" : t.state === "now" ? `, ${t.value} left` : ""}`}
          style={{ ...(t.state === "now" && dim ? { opacity: 1 - 0.62 * dim } : {}), ...(t.turn !== undefined && t.turn < 1 ? { transform: `scaleY(${Math.max(0.55, Math.abs(1 - 2 * t.turn) * 0.45 + 0.55)})` } : {}) }}
        >
          <b data-long={String(t.value).length > 2 ? "" : undefined}>{t.value}</b>
          <span aria-hidden="true">{Array.from({ length: t.darts }, (_, k) => <i key={k} data-used={k < t.used ? "" : undefined} />)}</span>
          {t.names ? <em data-long={t.names.length > 8 && targets.length > 3 ? "" : undefined}>{t.names}</em> : null}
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
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={`${id}-spark`}><stop offset="0" stopColor="#ffffff" /><stop offset="0.18" stopColor="#fff2b0" stopOpacity="0.9" /><stop offset="1" stopColor="#ffd25a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-beam`} gradientUnits="userSpaceOnUse" cx={C} cy={C} r={R.doubleOut}><stop offset="0.1" stopColor="#ffe48a" stopOpacity="0.3" /><stop offset="1" stopColor="#ffd95e" stopOpacity="0.74" /></radialGradient>
      </defs>
      {darts.map((d, i) => {
        const t = p - winDartAt(i, darts.length);
        if (!d.last || t < 0 || d.wedge === CHECKOUT_BULL) return null;
        const a = angleOf(d.wedge);
        const on = Math.min(1, t / 0.06);
        const sweep = [a - Math.PI / 20, a + Math.PI / 20];
        return (
          <g key={`w${i}`} opacity={on}>
            <path d={lookSector(R.bull, R.doubleOut, d.wedge)} fill={`url(#${id}-beam)`} stroke="#ffe07a" strokeWidth="0.8" />
            <path d={`M${at(R.doubleOut - 1.4, sweep[0]!)}A${R.doubleOut} ${R.doubleOut} 0 0 1 ${at(R.doubleOut - 1.4, sweep[1]!)}M${at(R.doubleIn + 1.2, sweep[0]!)}A${R.doubleIn} ${R.doubleIn} 0 0 1 ${at(R.doubleIn + 1.2, sweep[1]!)}`} fill="none" stroke="#fff0a8" strokeWidth="1.7" />
          </g>
        );
      })}
      {comet !== null
        ? [0, 1, 2, 3].map((k) => {
            const a = ((comet - k * 9) * Math.PI) / 180;
            const b = ((comet - k * 9 - 10) * Math.PI) / 180;
            const r = R.doubleOut - 5;
            return <path key={k} d={`M${at(r, b)}A${r} ${r} 0 0 1 ${at(r, a)}`} fill="none" stroke={k ? "#ffd84f" : "#fff6c4"} strokeWidth={6 - k * 1.2} strokeOpacity={0.9 - k * 0.2} />;
          })
        : null}
      {darts.map((d, i) => {
        const t = p - winDartAt(i, darts.length);
        if (t >= 0) return <LookDart key={i} x={d.x} y={d.y} id={id} />;
        if (t < -FLY) return null;
        // In flight: big, from the upper left, straight at its place.
        const f = 1 + t / FLY;
        const far = 1 - f * f;
        return (
          <g key={i} transform={`translate(${d.x - 9 * far} ${d.y - 20 * far}) rotate(${-108 - 6 * far}) scale(${1.1 + 0.3 * far} ${1.5 + 0.5 * far})`}>
            <path d="M58 -6h14M56 -2.4h19M56 2.4h18M58 6h12" stroke="#fff0c0" strokeWidth="0.8" strokeOpacity="0.8" />
            <LookDartBody id={id} />
          </g>
        );
      })}
      {darts.map((d, i) => {
        const t = p - winDartAt(i, darts.length);
        if (t < 0 || t > 0.09) return null;
        const s = 1 - t / 0.09;
        return (
          <g key={`s${i}`} opacity={s} transform={`translate(${d.x} ${d.y})`}>
            <circle r={d.last ? 36 : 14} fill={`url(#${id}-spark)`} />
            {d.last ? <path d="M-46 0L0 -1.1L46 0L0 1.1ZM0 -30L1 0L0 30L-1 0Z" fill="#fffbe6" /> : null}
            <path d={Array.from({ length: d.last ? 14 : 8 }, (_, k) => { const a = (k * Math.PI * 2) / (d.last ? 14 : 8) + i; const r = (d.last ? 48 : 20) * (0.55 + 0.45 * ((k * 7) % 5) / 4) * (1.15 - s * 0.4); return `M${Math.cos(a) * 4} ${Math.sin(a) * 4}L${Math.cos(a) * r} ${Math.sin(a) * r}`; }).join("")} stroke="#fff6d2" strokeWidth="0.6" />
          </g>
        );
      })}
    </g>
  );
}

/** The losing finish: the lamps dip over the wood and two beams stay on the board. In screen pixels. */
export function LampsDip({ width, height, top, cx, cy, r, p }: { width: number; height: number; top: number; cx: number; cy: number; r: number; p: number }) {
  const id = `ld${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const dark = span(p, 0.04, 0.34);
  const beam = span(p, 0.2, 0.45) * (1 - 0.55 * span(p, 0.7, 1));
  return (
    <svg className="nl-layer" style={{ zIndex: 3 }} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" data-checkout-finish="loss">
      <defs>
        <linearGradient id={`${id}-l`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2d2" stopOpacity="0.5" /><stop offset="1" stopColor="#fff2d2" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-r`} x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff2d2" stopOpacity="0.5" /><stop offset="1" stopColor="#fff2d2" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}-d`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={height}><stop offset="0" stopColor="#14090c" stopOpacity="0.84" /><stop offset={(cy - top) / (height - top)} stopColor="#0f0c12" stopOpacity="0.62" /><stop offset={Math.min(0.97, (cy + r - top) / (height - top))} stopColor="#0c0910" stopOpacity="0.9" /><stop offset="1" stopColor="#0a090e" stopOpacity="0.97" /></linearGradient>
        <radialGradient id={`${id}-hole`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={r * 0.95}><stop offset="0" stopColor="#000" stopOpacity="0.62" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <mask id={`${id}-m`}><rect width={width} height={height} fill="#fff" /><circle cx={cx} cy={cy} r={r * 0.95} fill={`url(#${id}-hole)`} /></mask>
        <filter id={`${id}-b`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="11" /></filter>
      </defs>
      <rect y={top} width={width} height={height - top} fill={`url(#${id}-d)`} opacity={dark} mask={`url(#${id}-m)`} />
      <g opacity={beam} filter={`url(#${id}-b)`}>
        <path d={`M${cx - width / 2 + 2} ${top}L${cx - width / 2 + 50} ${top}L${cx + r * 0.5} ${cy + r * 0.1}L${cx - r * 0.4} ${cy + r * 0.2}Z`} fill={`url(#${id}-l)`} />
        <path d={`M${cx + width / 2 - 2} ${top}L${cx + width / 2 - 50} ${top}L${cx - r * 0.5} ${cy + r * 0.1}L${cx + r * 0.4} ${cy + r * 0.2}Z`} fill={`url(#${id}-r)`} />
      </g>
    </svg>
  );
}

/** A gold key with a drawn sign: never full width, the sign says what it does and the label says it aloud. */
export function BrassKey({ sign, label, disabled, nudge = false, onClick }: { sign: "undo" | "reset"; label: string; disabled: boolean; nudge?: boolean; onClick: () => void }) {
  return (
    <PlayButton tone="honey" className="ncl-key" aria-label={label} data-nudge={nudge ? "" : undefined} disabled={disabled} onClick={onClick}>
      <svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="#4a260e" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
  return (
    <div className="ncb" data-still={box.still ? "" : undefined} data-rows={rows}>
      <div className="ncb-rail" aria-hidden="true" />
      <div className="ncb-board">
        <svg className="ncb-chalk" viewBox="0 0 299 284" aria-hidden="true">
          <g stroke="#e9e6d2" fill="none" strokeLinecap="round">
            <path d="M32 76.4L150 75.6L268 76.6" strokeWidth="1.5" strokeOpacity="0.75" />
            <path d="M149.6 77L150 140L149.4 203" strokeWidth="1.4" strokeOpacity="0.6" />
            {rows === 2 ? <path d="M26 139.6L148 139L273 139.8" strokeWidth="1" strokeOpacity="0.4" /> : null}
            <path className="ncb-under" d="M33 203.6L150 202.8L267 203.8M34 207L150 206.2L266 207" strokeWidth="1.1" strokeOpacity="0.7" pathLength="1" />
          </g>
          {Array.from({ length: 18 }, (_, i) => <rect key={i} x={24 + i * 13.95} y="17" width="13.4" height="4" fill={["#cf4a48", "#f2ead0", "#2f9a68"][i % 3]} />)}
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

