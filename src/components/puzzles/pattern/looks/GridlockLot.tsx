/**
 * Gridlock's lot from unblockRev 6 (the December 2026 looks build): blue-grey steel in a lit frame, painted cars and
 * lorries drawn from above, the marked cars glowing in their own colours, and a striped barrier in each one's colour that
 * opens green while it stands there. Every car keeps its own cells as its drag target; the art inside is drawn at a car's
 * true shape, never stretched to a tall cell. Drawn from the board the shared rules decided; it writes nothing.
 */
import { memo, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";

import { gateHome } from "@/lib/duel/unblock";
import type { UnblockGate, UnblockLot, UnblockVehicle } from "@/lib/duel/types";
import type { LookFinish } from "./useLookFinish";

/** The marked cars' colours, in the gates' order: gold, violet, lime. */
export const MARK_COLOURS = ["#ffc61c", "#c778ff", "#b4ec1e"] as const;
export const MARK_NAMES = ["Gold", "Violet", "Green"] as const;
type Paint = readonly [light: string, body: string, deep: string, roof: string];
const MARK_PAINTS: readonly Paint[] = [["#ffe27a", "#ffc31a", "#dd9606", "#ffcb1f"], ["#e3b5ff", "#bf74fb", "#8f48cf", "#d596ff"], ["#e2ff7a", "#aee31c", "#79a90a", "#c3f53a"]];
const CARS: readonly Paint[] = [["#86c9c6", "#3a9694", "#17595a", "#4fa9a6"], ["#efebe6", "#bdbab9", "#6f6e72", "#cfccca"], ["#93b4e2", "#4a77b9", "#274a80", "#6089c8"], ["#8bb8ae", "#437f77", "#21504b", "#588f86"], ["#cfd2d9", "#92979f", "#555a64", "#a5a9b1"]];
const LORRIES: readonly Paint[] = [["#ee8a83", "#c8423d", "#86201f", "#d2544e"], ["#c0d6e4", "#8dadc2", "#5d7d93", "#a4c0d2"], ["#ef8d6c", "#cf5b3d", "#943820", "#da6d4e"], ["#e5716c", "#bb3a39", "#7d1f22", "#c64c4a"]];

/** The paint's fine metal flake, light and dark, repeating every 24 px. */
const FLAKE = ["M6 15.1h.6M13.9 3.3h.6M9.4 15.4h.6M12.1 16h.6M14.8 1.6h.6M15.5 0.3h.6M21.4 12h.6M6.6 14.1h.6M5.9 4.9h.6M18.3 12h.6M13.8 21.4h.6M14 12.1h.6M10.1 16.3h.6M22 3.8h.6M5.9 16.2h.6M3.8 22.2h.6M13.3 9.9h.6M18.9 0.3h.6M17.1 19.8h.6M1.6 4h.6M19.4 15.1h.6M1 7.7h.6M19.9 0.7h.6M21 22.1h.6M6.8 12.1h.6M15.2 18.4h.6M22.4 9.9h.6M18.2 20.1h.6M10.9 10.1h.6M18.6 20.5h.6M14.7 11.3h.6M3.4 22.4h.6M9.3 2.4h.6M0.9 3.4h.6M12.6 5.5h.6M6.6 17.2h.6M11.1 19.9h.6M16 21.8h.6M7.7 10.7h.6M12.9 21.3h.6M9.8 14.6h.6M8.9 13.6h.6M14.9 10.4h.6M14.9 5.9h.6M8.6 17.4h.6M0.7 21.9h.6M7.1 15.5h.6M17.1 17.8h.6M4.1 17.8h.6M22 8.3h.6M13.8 14.6h.6M14.5 2.6h.6M18.2 16.7h.6M5.4 16.2h.6M21.2 14.6h.6M6.8 7.2h.6M3.1 1.6h.6M12.3 21.8h.6M16.3 12.3h.6M2.2 8.8h.6M20.4 1.7h.6M10.5 22.9h.6M3.8 0.5h.6M7.5 10.9h.6M19.6 10.6h.6M22.3 3h.6M1.1 15.4h.6M15.7 19.4h.6M1.1 9.6h.6M18.3 15h.8", "M8.4 14.1h.6M22.5 7.1h.6M12.9 6h.6M0.9 7.9h.6M0.1 1.9h.6M2.7 15.3h.6M13.7 0.8h.6M5 10.4h.6M7.4 15.6h.6M6.7 3.9h.6M17.6 1h.6M22.2 8.6h.6M8 9.2h.6M3.5 22.9h.6M22 9.6h.6M9.6 11.7h.6M22.2 13.3h.6M9.8 16.4h.6M22.1 15.2h.6M17.4 14.3h.6M2.6 15.8h.6M20.7 12.9h.6M6.9 11h.6M16.2 18.4h.6M18.3 6h.6M7.7 11.1h.6M6.6 13.3h.6M7.7 14h.6M8.6 0.2h.6M20.1 10.6h.6M14.8 8h.6M0.5 9.6h.6M15.7 15h.6M16.1 3.4h.6M1.5 16.2h.6M16 8.5h.6M11.9 9h.6M17.3 9h.6M15.5 18h.6M7.1 18.8h.6M12.5 0.5h.6M15 1.5h.6M17.3 0.5h.6M9.4 6.4h.6M16 11.6h.6M7.6 15.1h.6M15.3 8.1h.6M4.5 9.3h.6M4.7 8h.6M19.4 9.4h.6M21.6 15.2h.6M6.7 7.6h.6M20.1 9.6h.6M2.6 19.7h.6M20.8 0.6h.6M14.5 17.5h.6M18.8 3.3h.6M7.9 12.8h.6M5.6 16.7h.6M20.5 6.8h.6M6.1 8.3h.6M4.7 17.3h.6M11.1 16.6h.6M17.8 2.4h.6M2.6 15.3h.6M8.2 8.5h.6M17.2 21.3h.6M5.7 11.2h.6M20.7 21.9h.6M4.3 2h.8"] as const;

/** Which gates a board shows: its own, or Easy's one for the gold car. */
export const lotGates = (gates: readonly UnblockGate[] | undefined): readonly UnblockGate[] => gates ?? [{ id: 0, side: 1 }];

/** The wrapper moves on every drag. The drawing changes only with the car or its measured size. */
const CarSvg = memo(function CarSvg({ L, W, paint, lorry, mark, variant }: { L: number; W: number; paint: Paint; lorry: boolean; mark: number; variant: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), [light, body, deep, roof] = paint, r1 = (v: number) => Math.round(v * 10) / 10;
  const y = (v: number) => r1(v * W), x = (v: number) => r1(v * L), lamp = r1(W * 0.115);
  const defs = (
    <defs>
      <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={deep} />
        <stop offset=".045" stopColor={deep} />
        <stop offset=".1" stopColor={light} />
        <stop offset=".17" stopColor={body} />
        <stop offset=".45" stopColor={roof} />
        <stop offset=".84" stopColor={body} />
        <stop offset=".9" stopColor={light} stopOpacity=".8" />
        <stop offset=".95" stopColor={deep} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
      <linearGradient id={`t${id}`} x1="0" y1="0" x2="1" y2=".3">
        <stop offset=".04" stopColor="#fff" stopOpacity="0" />
        <stop offset=".2" stopColor="#fff" stopOpacity=".26" />
        <stop offset=".34" stopColor="#fff" stopOpacity=".04" />
        <stop offset=".5" stopColor="#fff" stopOpacity=".2" />
        <stop offset=".7" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <pattern id={`f${id}`} width="24" height="24" patternUnits="userSpaceOnUse">
        <path d={FLAKE[0]} stroke="#fff" strokeOpacity=".11" strokeWidth=".6" />
        <path d={FLAKE[1]} stroke="#000" strokeOpacity=".1" strokeWidth=".6" />
      </pattern>
      <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#1b3352" />
        <stop offset=".2" stopColor="#0f2138" />
        <stop offset=".34" stopColor="#6386b0" />
        <stop offset=".42" stopColor="#1f3a5c" />
        <stop offset=".62" stopColor="#13263f" />
        <stop offset="1" stopColor="#0c1a2c" />
      </linearGradient>
      <linearGradient id={`r${id}`} x1="0" y1="0" x2="1" y2=".8">
        <stop stopColor={roof} />
        <stop offset=".2" stopColor={body} />
        <stop offset=".48" stopColor={light} stopOpacity=".85" />
        <stop offset=".78" stopColor={roof} />
        <stop offset="1" stopColor={body} />
      </linearGradient>
      <linearGradient id={`s${id}`} x1="0" y1="0" x2="1" y2=".25">
        <stop offset=".12" stopColor="#fff" stopOpacity="0" />
        <stop offset=".45" stopColor="#fff" stopOpacity=".42" />
        <stop offset=".8" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
  const box = (a: number, b: number, w: number, h: number, r: number, fill: string, extra: Record<string, string | number> = {}) => <rect key={`${r1(a)},${r1(b)},${fill}`} x={r1(a)} y={r1(b)} width={r1(w)} height={r1(h)} rx={r1(r)} fill={fill} {...extra} />;
  const lamps = (
    <>
      {[0.08, 0.92 - 0.17].map((t) => (
        <g key={t}>
          {box(L - lamp * 1.35, y(t + 0.01), lamp, W * 0.15, 1, "#f6f2e6", { stroke: "#23282c", strokeWidth: 0.9 })}
          {box(lorry ? 0.4 : lamp * 0.35, y(t + 0.01), lorry ? 1.8 : lamp * 0.9, W * 0.15, 1, "#f4605f", { stroke: "#4c1517", strokeWidth: 0.8 })}
        </g>
      ))}
    </>
  );
  if (lorry) {
    const cab = Math.min(L * 0.33, W * 1.02), t = L - cab - W * 0.05, ribs = 6;
    return (
      <svg viewBox={`0 0 ${L} ${W}`} width={L} height={W} aria-hidden="true">
        {defs}
        {[0.07, 0.24].map((a) => box(x(a), -1.5, x(0.11), W + 3, 2, "#12171f"))}
        {box(t - 2, W * 0.2, W * 0.16, W * 0.6, 1, "#10151c")}
        {box(L - cab * 0.42, -1.5, cab * 0.32, W + 3, 2, "#12171f")}
        {[-W * 0.07, W * 0.98].map((a) => box(L - cab * 0.4, a, W * 0.09, W * 0.09, 1.2, body, { stroke: deep, strokeWidth: 0.6 }))}
        {box(0.5, 0.5, t - 1, W - 1, W * 0.07, body, { stroke: deep, strokeWidth: 1 })}
        {box(0.5, 0.5, t - 1, W - 1, W * 0.07, `url(#f${id})`)}
        <path d={`M${r1(W * 0.12)} ${y(0.045)}H${r1(t - 3)}M${r1(W * 0.12)} ${y(0.955)}H${r1(t - 3)}`} stroke={light} strokeWidth="1.2" />
        {box(0.5, 0.6, t - 1, W - 1.2, W * 0.07, `url(#t${id})`)}
        {Array.from({ length: ribs - 1 }, (_, k) => {
          const a = ((k + 1) * t) / ribs;
          return (
            <g key={k}>
              <path d={`M${r1(a)} ${y(0.08)}V${y(0.92)}`} stroke={deep} strokeWidth="1.1" />
              <path d={`M${r1(a + 1.1)} ${y(0.08)}V${y(0.92)}`} stroke={light} strokeWidth=".8" strokeOpacity=".8" />
            </g>
          );
        })}
        <path d={`M${r1(L - cab)} ${y(0.13)}q0-${y(0.11)} ${y(0.11)}-${y(0.11)}H${r1(L - W * 0.3)}Q${L - 0.5} ${y(0.03)} ${L - 0.5} ${y(0.3)}V${y(0.7)}Q${L - 0.5} ${y(0.97)} ${r1(L - W * 0.3)} ${y(0.98)}H${r1(L - cab + W * 0.11)}q-${y(0.11)} 0-${y(0.11)}-${y(0.11)}z`} fill={`url(#b${id})`} stroke={deep} strokeWidth="1" />
        <path d={`M${r1(L - cab * 0.52)} ${y(0.14)}L${r1(L - cab * 0.24)} ${y(0.2)}V${y(0.8)}L${r1(L - cab * 0.52)} ${y(0.86)}z`} fill={`url(#g${id})`} stroke="#0c1622" strokeWidth="1.4" strokeLinejoin="round" />
        {box(L - cab * 0.95, y(0.13), cab * 0.48, W * 0.74, W * 0.08, `url(#r${id})`, { stroke: deep, strokeWidth: 1.1 })}
        {box(L - cab * 0.95 + 1.2, y(0.13) + 1.2, cab * 0.48 - 2.4, W * 0.74 - 2.4, W * 0.07, `url(#f${id})`, { stroke: light, strokeWidth: 0.9, strokeOpacity: 0.7 })}
        {lamps}
      </svg>
    );
  }
  const c = y(0.17), waist = y(0.045);
  const hull = `M${r1(c * 0.75)} 1.2Q${x(0.25)} .3 ${x(0.34)} ${waist}H${x(0.62)}Q${x(0.74)} .2 ${r1(L - c * 1.5)} ${y(0.035)}Q${L - 0.5} ${y(0.09)} ${L - 0.5} ${y(0.3)}V${y(0.7)}Q${L - 0.5} ${y(0.91)} ${r1(L - c * 1.5)} ${y(0.965)}Q${x(0.74)} ${r1(W - 0.2)} ${x(0.62)} ${r1(W - waist)}H${x(0.34)}Q${x(0.25)} ${r1(W - 0.3)} ${r1(c * 0.75)} ${r1(W - 1.2)}Q.5 ${r1(W - 2)} .5 ${r1(W - c)}V${c}Q.5 2 ${r1(c * 0.75)} 1.2z`;
  const stripe = mark === 0 ? "#5d2a06" : mark === 1 ? "#2a1a3c" : null;
  return (
    <svg viewBox={`0 0 ${L} ${W}`} width={L} height={W} aria-hidden="true">
      {defs}
      {[0.1, 0.73].map((a) => box(x(a), -1.2, x(0.16), W + 2.4, 2.2, "#0f141b"))}
      {[-W * 0.075, W * 0.985].map((a) => box(x(0.645), a, W * 0.09, W * 0.09, 1.4, body, { stroke: deep, strokeWidth: 0.6 }))}
      <path d={hull} fill={`url(#b${id})`} stroke={deep} strokeWidth="1" />
      <path d={`M${x(0.75)} ${y(0.12)}H${x(0.95)}Q${x(0.97)} ${y(0.5)} ${x(0.95)} ${y(0.88)}H${x(0.75)}z`} fill={`url(#s${id})`} />
      <path d={`M${x(0.945)} ${y(0.2)}V${y(0.8)}M${x(0.055)} ${y(0.2)}V${y(0.8)}`} stroke={light} strokeOpacity=".8" strokeWidth="1.1" />
      <path d={hull} fill={`url(#f${id})`} />
      <path d={`M${x(0.76)} ${y(0.2)}L${x(0.93)} ${y(0.25)}M${x(0.76)} ${y(0.8)}L${x(0.93)} ${y(0.75)}M${x(0.06)} ${y(0.2)}V${y(0.8)}`} fill="none" stroke={deep} strokeOpacity=".55" strokeWidth=".9" />
      {stripe
        ? [0.36, 0.55].map((t) => (
            <g key={t}>
              {box(x(0.045), y(t), x(0.15), W * 0.085, 0, stripe)}
              {box(x(0.74), y(t), x(0.24), W * 0.085, 0, stripe)}
            </g>
          ))
        : variant % 3 === 0
          ? [0.27, 0.6].map((t) => [0, 1, 2].map((k) => box(x(0.1) + k * W * 0.085, y(t), W * 0.045, W * 0.13, 0.5, "#1c2b33")))
          : null}
      {/* The cabin: one dark, rounded glasshouse, its screens inside it and the roof on top. */}
      <path d={`M${x(0.195)} ${y(0.27)}Q${x(0.195)} ${y(0.09)} ${x(0.255)} ${y(0.08)}H${x(0.62)}Q${x(0.72)} ${y(0.13)} ${x(0.74)} ${y(0.23)}Q${x(0.755)} ${y(0.5)} ${x(0.74)} ${y(0.77)}Q${x(0.72)} ${y(0.87)} ${x(0.62)} ${y(0.92)}H${x(0.255)}Q${x(0.195)} ${y(0.91)} ${x(0.195)} ${y(0.73)}z`} fill="#0c1218" stroke={deep} strokeWidth=".7" />
      <path d={`M${x(0.245)} ${y(0.2)}H${x(0.36)}V${y(0.8)}H${x(0.245)}Q${x(0.23)} ${y(0.5)} ${x(0.245)} ${y(0.2)}zM${x(0.55)} ${y(0.17)}L${x(0.68)} ${y(0.21)}Q${x(0.7)} ${y(0.5)} ${x(0.68)} ${y(0.79)}L${x(0.55)} ${y(0.83)}z`} fill={`url(#g${id})`} />
      <path d={`M${x(0.68)} ${y(0.21)}Q${x(0.7)} ${y(0.5)} ${x(0.68)} ${y(0.79)}`} fill="none" stroke="#8ea9c4" strokeOpacity=".7" strokeWidth=".9" />
      <path d={`M${x(0.25)} ${y(0.17)}H${x(0.62)}M${x(0.25)} ${y(0.83)}H${x(0.62)}`} stroke="#50698a" strokeOpacity=".45" strokeWidth=".8" />
      <path d={`M${x(0.45)} ${y(0.04)}V${y(0.2)}M${x(0.45)} ${y(0.8)}V${y(0.96)}`} stroke="#11161d" strokeWidth="1.6" />
      {box(x(0.32), y(0.195), x(0.275), W * 0.61, W * 0.11, `url(#r${id})`, { stroke: deep, strokeWidth: 1.1 })}
      {box(x(0.32) + 1.1, y(0.195) + 1.1, x(0.275) - 2.2, W * 0.61 - 2.2, W * 0.09, `url(#f${id})`, { stroke: light, strokeWidth: 0.9, strokeOpacity: 0.75 })}
      {mark === 0 ? <path d={`M${x(0.7)} ${y(0.93)}L${x(0.8)} ${y(0.08)}H${x(0.88)}L${x(0.8)} ${y(0.93)}z`} fill="#fff" fillOpacity=".62" /> : <path d={`M${x(0.76)} ${y(0.93)}L${x(0.82)} ${y(0.08)}H${x(0.9)}L${x(0.85)} ${y(0.93)}z`} fill="#fff" fillOpacity=".13" />}
      {box(L - 2.6, y(0.33), 2, W * 0.34, 0.8, "#1a2027")}
      {box(0.4, y(0.36), 1.6, W * 0.28, 0.6, "#e6e4dc")}
      {lamps}
    </svg>
  );
});

/** The car in its own cells: `cw` x `ch` px each. */
export function GridlockCar({ vehicle, mark, side = 1, cw, ch }: { vehicle: UnblockVehicle; mark: number; side?: 1 | -1; cw: number; ch: number }) {
  const { id, axis, len } = vehicle, along = axis === "h", lorry = len >= 3;
  const cross = along ? ch : cw, room = len * (along ? cw : ch) - (along ? 4 : 5);
  const W = Math.min(cross * 0.83, room / (lorry ? 3.05 : 2.05)), L = Math.min(room, W * (lorry ? 5.1 : 3.24));
  // Marked cars face their gate; the others face as their number falls.
  const back = mark >= 0 ? side < 0 : along ? id % 3 === 1 : id % 2 === 0;
  const turn = (along ? 0 : 90) + (back ? 180 : 0);
  const paint = mark >= 0 ? MARK_PAINTS[mark % 3]! : lorry ? LORRIES[id % LORRIES.length]! : CARS[id % CARS.length]!;
  return (
    <span className="unblock-car-sprite gl-car" data-mark={mark >= 0 ? mark : undefined} style={{ "--glow": MARK_COLOURS[mark] ?? "transparent" } as CSSProperties}>
      <span style={{ width: L, height: W, transform: `translate(-50%, -50%) rotate(${turn}deg)` }}>
        <CarSvg L={Math.round(L)} W={Math.round(W)} paint={paint} lorry={lorry} mark={mark} variant={id} />
      </span>
    </span>
  );
}

const Gate = memo(function Gate({ axis, side, index, home, left, top, size }: {
  axis: "h" | "v";
  side: 1 | -1;
  index: number;
  home: boolean;
  left: number;
  top: number;
  size: number;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), colour = MARK_COLOURS[index % 3]!, D = 23;
  // Drawn as the right-hand gate, D wide and `size` long.
  return (
    <span
      className="gl-gate"
      role="img"
      aria-label={`${MARK_NAMES[index] ?? "Marked"} gate${home ? ", car home" : ""}`}
      data-unblock-gate={index}
      data-home={home ? "" : undefined}
      style={{ left, top, width: axis === "h" ? D : size, height: axis === "h" ? size : D, "--glow": colour } as CSSProperties}
    >
      <svg viewBox={`0 0 ${D} ${size}`} width={D} height={size} style={{ transform: `translate(-50%, -50%) rotate(${axis === "h" ? (side > 0 ? 0 : 180) : side > 0 ? 90 : -90}deg)` }} aria-hidden="true">
        <defs>
          <clipPath id={`k${id}`}>
            <rect x="0" y="5" width="20" height={size - 10} />
          </clipPath>
        </defs>
        <g className="gl-shut">
          <rect x="0" y="4" width="20" height={size - 8} fill={colour} />
          <path clipPath={`url(#k${id})`} d={Array.from({ length: Math.ceil(size / 11) + 1 }, (_, k) => `M-3 ${k * 11 + 6}L23 ${k * 11 - 2}`).join("")} stroke="#11141a" strokeWidth="4.6" fill="none" />
        </g>
        <g className="gl-open">
          <rect x="0" y="4" width="20" height={size - 8} fill="#0a4a3b" />
          <path d={`M3 8.500H19M3 ${size - 8.5}H19`} stroke="#2be0a2" strokeWidth="1.4" />
          <rect x="13.5" y="9" width="4.6" height={size - 18} rx="1" fill={colour} />
        </g>
        {[1, size - 6].map((v) => (
          <g key={v}>
            <rect x="0" y={v - 1} width={D} height="7" rx="2" fill="#0c1016" />
            <rect className="gl-lamp" x="1.5" y={v + 0.6} width={D - 3} height="3.8" rx="1.5" />
          </g>
        ))}
      </svg>
      <i className="gl-flash" />
    </span>
  );
});

export interface GridlockLotProps {
  vehicles: readonly UnblockVehicle[];
  gates: readonly UnblockGate[];
  lot: UnblockLot;
  /** A cell's height over its width; left out, the cells fill the room there is. */
  cell?: number | undefined;
  finish?: LookFinish | null;
  /** The finish stands settled from the start. */
  still?: boolean;
  gridRef?: Ref<HTMLDivElement>;
  /** Draws a vehicle in its cells (the stage's own draggable one); left out, they stand still. */
  car?: (vehicle: UnblockVehicle, art: ReactNode) => ReactNode;
  children?: ReactNode;
}
export function GridlockLot({ vehicles, gates, lot, cell, finish, still, gridRef, car, children }: GridlockLotProps) {
  const root = useRef<HTMLDivElement>(null), { cols, rows } = lot;
  // The live grid has its own size. Draw the fleet once at that size, before paint, instead of
  // building every SVG at the still image's scale and immediately replacing its paths on desktop.
  const [measured, setBox] = useState<{ w: number; h: number } | null>(null);
  const box = measured ?? { w: 386, h: 687 };
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (w && h) setBox((b) => (b?.w === w && b.h === h ? b : { w, h }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  // The frame's own margins, as signed at 390 px: 16 at the sides, 11 above, 23 under it for a gate below.
  const k = Math.min(1, box.w / 386), side = 16 * k, top = 11 * k, foot = 23 * k;
  let cw = (box.w - 2 * side) / cols, ch = (box.h - 6 - top - foot) / rows;
  if (cell) {
    cw = Math.min(cw, (box.h - top - foot) / rows / cell);
    ch = cw * cell;
  } else cw = Math.min(cw, ch * 1.02);
  ch = Math.min(ch, cw * 2);
  const w = cw * cols, h = ch * rows, x0 = (box.w - w) / 2, y0 = Math.max(top, (box.h - h - foot - top) / 2 + top);
  const markOf = (id: number) => gates.findIndex((g) => g.id === id);
  return (
    <div ref={root} className="gl-lot" data-ending={finish?.kind} data-still={still || undefined}>
      <div className="gl-frame" style={{ left: x0 - side, top: y0 - top, width: w + 2 * side, height: h + top + foot }}>
        <i />
      </div>
      <div ref={gridRef} className="gl-grid" data-unblock-grid="" style={{ left: x0, top: y0, width: w, height: h, "--cols": cols, "--rows": rows } as CSSProperties}>
        <i className="gl-floor" />
        {finish
          ? gates.map((g, i) => {
              const v = vehicles.find((c) => c.id === g.id);
              if (!v || !gateHome(vehicles, g, lot)) return null;
              const along = v.axis === "h";
              return (
                <i
                  key={g.id}
                  className="gl-lane"
                  data-axis={v.axis}
                  data-side={g.side}
                  style={{ "--glow": MARK_COLOURS[i % 3], ...(along ? { left: 0, right: 0, top: v.row * ch, height: ch } : { top: 0, bottom: 0, left: v.col * cw, width: cw }) } as unknown as CSSProperties}
                >
                  <b />
                </i>
              );
            })
          : null}
        {(!car || measured) && vehicles.map((v) => {
          const mark = markOf(v.id), art = <GridlockCar vehicle={v} mark={mark} side={gates[mark]?.side ?? 1} cw={cw} ch={ch} />;
          return car ? (
            car(v, art)
          ) : (
            <div key={v.id} className="unblock-car absolute" data-unblock-car={v.id} style={{ left: v.col * cw, top: v.row * ch, width: (v.axis === "h" ? v.len : 1) * cw, height: (v.axis === "v" ? v.len : 1) * ch }}>
              {art}
            </div>
          );
        })}
        {finish ? <i className="gl-shade" style={{ left: -side, right: -side, top: -top, bottom: -foot }} /> : null}
        {finish ? <Meeting vehicles={vehicles} gates={gates} lot={lot} cw={cw} ch={ch} win={finish.kind === "win"} /> : null}
        {gates.map((g, i) => {
          const v = vehicles.find((c) => c.id === g.id);
          if (!v) return null;
          const along = v.axis === "h", size = Math.min(57, Math.round((along ? ch : cw) * (along ? 0.96 : 1.1)));
          const out = g.side > 0 ? (along ? w : h) + 5 * k : -5 * k;
          return (
            <Gate
              key={g.id}
              axis={v.axis}
              side={g.side}
              index={i}
              home={gateHome(vehicles, g, lot)}
              size={size}
              left={along ? out : (v.col + 0.5) * cw}
              top={along ? (v.row + 0.5) * ch : out}
            />
          );
        })}
        {children}
      </div>
    </div>
  );
}

/** Where the lit lanes cross: a flare as their light meets (one lane alone meets at its car's tail). A loss draws nothing here but its shut gates' calls. */
function Meeting({ vehicles, gates, lot, cw, ch, win }: { vehicles: readonly UnblockVehicle[]; gates: readonly UnblockGate[]; lot: UnblockLot; cw: number; ch: number; win: boolean }) {
  const cars = gates.map((g) => vehicles.find((v) => v.id === g.id)).filter((v): v is UnblockVehicle => Boolean(v));
  if (win) {
    const across = cars.filter((v) => v.axis === "h"), down = cars.filter((v) => v.axis === "v");
    const spots = across.flatMap((a) => down.map((d) => ({ x: (d.col + 0.5) * cw, y: (a.row + 0.5) * ch })));
    if (!spots.length && cars[0]) spots.push({ x: (cars[0].axis === "h" ? lot.cols * 0.35 : cars[0].col + 0.5) * cw, y: (cars[0].axis === "h" ? cars[0].row + 0.5 : lot.rows * 0.35) * ch });
    return (
      <>
        {spots.map((s) => (
          <i key={`${s.x}:${s.y}`} className="gl-meet" style={{ left: s.x, top: s.y }} />
        ))}
      </>
    );
  }
  return (
    <>
      {gates.map((g, i) => {
        const v = vehicles.find((c) => c.id === g.id);
        if (!v || gateHome(vehicles, g, lot)) return null;
        const along = v.axis === "h";
        const x = along ? (g.side > 0 ? lot.cols * cw : 0) : (v.col + 0.5) * cw, y = along ? (v.row + 0.5) * ch : g.side > 0 ? lot.rows * ch : 0;
        return (
          <svg key={g.id} className="gl-call" viewBox="0 0 80 130" style={{ left: x, top: y, "--turn": `${along ? (g.side > 0 ? 180 : 0) : g.side > 0 ? -90 : 90}deg` } as CSSProperties} stroke={MARK_COLOURS[i % 3]} aria-hidden="true">
            <path d="M14 45a28 28 0 0 1 0 40" />
            <path d="M27 28a50 50 0 0 1 0 74" />
            <path d="M42 8a78 78 0 0 1 0 114" />
          </svg>
        );
      })}
    </>
  );
}
