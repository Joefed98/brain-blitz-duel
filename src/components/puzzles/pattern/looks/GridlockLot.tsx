/**
 * Gridlock's lot from unblockRev 6 (the December 2026 looks build): blue-grey steel in a lit frame, painted cars and
 * lorries drawn from above, the marked cars glowing in their own colours, and a striped barrier in each one's colour that
 * opens green while it stands there. Every car keeps its own cells as its drag target; the art inside is drawn at a car's
 * true shape, never stretched to a tall cell. Drawn from the board the shared rules decided; it writes nothing.
 */
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";

import { gateHome } from "@/lib/duel/unblock";
import type { UnblockGate, UnblockLot, UnblockVehicle } from "@/lib/duel/types";
import type { LookFinish } from "./useLookFinish";

/** The marked cars' colours, in the gates' order: gold, violet, lime. */
export const MARK_COLOURS = ["#ffc61c", "#c778ff", "#b4ec1e"] as const;
export const MARK_NAMES = ["Gold", "Violet", "Green"] as const;
type Paint = readonly [light: string, body: string, deep: string, roof: string];
const MARK_PAINTS: readonly Paint[] = [["#ffe27a", "#ffc31a", "#dd9606", "#ffcb1f"], ["#e3b5ff", "#bf74fb", "#8f48cf", "#d596ff"], ["#e2ff7a", "#aee31c", "#79a90a", "#c3f53a"]];
const CARS: readonly Paint[] = [["#86cdc6", "#45a19b", "#256f6c", "#5ab5ae"], ["#f0ece6", "#c6c4c2", "#8b8a8c", "#dcd9d5"], ["#9fc0ea", "#5984c4", "#375a92", "#6f99d6"], ["#8fb7ad", "#4f877f", "#305a55", "#65a096"], ["#d5d8de", "#a0a4ad", "#6b707b", "#b7bac2"]];
const LORRIES: readonly Paint[] = [["#f3928a", "#dc5a54", "#a23330", "#e4706a"], ["#c0d6e4", "#8dadc2", "#5d7d93", "#a4c0d2"], ["#ef8d6c", "#cf5b3d", "#943820", "#da6d4e"], ["#e5716c", "#bb3a39", "#7d1f22", "#c64c4a"]];

/** Which gates a board shows: its own, or Easy's one for the gold car. */
export const lotGates = (gates: readonly UnblockGate[] | undefined): readonly UnblockGate[] => gates ?? [{ id: 0, side: 1 }];

/** A car or lorry from above, nose to the right, `L` x `W` px; turned by its wrapper. */
function CarSvg({ L, W, paint, lorry, mark, variant }: { L: number; W: number; paint: Paint; lorry: boolean; mark: number; variant: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), [light, body, deep, roof] = paint, r1 = (v: number) => Math.round(v * 10) / 10;
  const y = (v: number) => r1(v * W), x = (v: number) => r1(v * L), lamp = r1(W * 0.115);
  const defs = (
    <defs>
      <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor={light} />
        <stop offset=".1" stopColor={body} />
        <stop offset=".45" stopColor={light} stopOpacity={mark === 0 ? 1 : 0.86} />
        <stop offset=".85" stopColor={body} />
        <stop offset="1" stopColor={deep} />
      </linearGradient>
      <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#31507a" />
        <stop offset=".22" stopColor="#0c2340" />
        <stop offset=".5" stopColor="#133359" />
        <stop offset=".62" stopColor="#4d7196" />
        <stop offset=".7" stopColor="#112d4c" />
        <stop offset="1" stopColor="#0a1a2e" />
      </linearGradient>
      <linearGradient id={`r${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor={roof} />
        <stop offset=".42" stopColor={roof} />
        <stop offset=".52" stopColor={light} />
        <stop offset=".6" stopColor={roof} />
        <stop offset="1" stopColor={body} />
      </linearGradient>
      <linearGradient id={`s${id}`} x1="0" y1="0" x2="1" y2=".25">
        <stop offset=".3" stopColor="#fff" stopOpacity="0" />
        <stop offset=".45" stopColor="#fff" stopOpacity=".3" />
        <stop offset=".62" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
  const box = (a: number, b: number, w: number, h: number, r: number, fill: string, extra: Record<string, string | number> = {}) => <rect key={`${r1(a)},${r1(b)}`} x={r1(a)} y={r1(b)} width={r1(w)} height={r1(h)} rx={r1(r)} fill={fill} {...extra} />;
  const lamps = (
    <>
      {[0.08, 0.92 - 0.17].map((t) => (
        <g key={t}>
          {box(L - lamp * 1.35, y(t + 0.01), lamp, W * 0.15, 1.5, "#fff6e2", { stroke: "#4a4a44", strokeWidth: 0.6 })}
          {box(lorry ? 0.4 : lamp * 0.35, y(t + 0.01), lorry ? 1.8 : lamp * 0.9, W * 0.15, 1.2, "#ff5f58", { stroke: "#7d1c1e", strokeWidth: 0.6 })}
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
        {box(1.5, 1.5, t - 3, W * 0.05, 1, light)}
        {Array.from({ length: ribs - 1 }, (_, k) => {
          const a = ((k + 1) * t) / ribs;
          return (
            <g key={k}>
              <path d={`M${r1(a)} ${y(0.08)}V${y(0.92)}`} stroke={deep} strokeWidth="1.1" />
              <path d={`M${r1(a + 1.1)} ${y(0.08)}V${y(0.92)}`} stroke={light} strokeWidth=".8" strokeOpacity=".8" />
            </g>
          );
        })}
        <path d={`M${r1(t * 0.5)} ${y(0.95)}L${r1(t * 0.64)} ${y(0.05)}H${r1(t * 0.78)}L${r1(t * 0.64)} ${y(0.95)}z`} fill={`url(#s${id})`} />
        <path d={`M${r1(L - cab)} ${y(0.13)}q0-${y(0.11)} ${y(0.11)}-${y(0.11)}H${r1(L - W * 0.3)}Q${L - 0.5} ${y(0.03)} ${L - 0.5} ${y(0.3)}V${y(0.7)}Q${L - 0.5} ${y(0.97)} ${r1(L - W * 0.3)} ${y(0.98)}H${r1(L - cab + W * 0.11)}q-${y(0.11)} 0-${y(0.11)}-${y(0.11)}z`} fill={`url(#b${id})`} stroke={deep} strokeWidth="1" />
        <path d={`M${r1(L - cab * 0.52)} ${y(0.14)}L${r1(L - cab * 0.24)} ${y(0.2)}V${y(0.8)}L${r1(L - cab * 0.52)} ${y(0.86)}z`} fill={`url(#g${id})`} stroke="#0c1622" strokeWidth="1.4" strokeLinejoin="round" />
        {box(L - cab * 0.95, y(0.13), cab * 0.48, W * 0.74, W * 0.08, `url(#r${id})`, { stroke: deep, strokeWidth: 0.9 })}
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
      <path d={`M${x(0.215)} ${y(0.16)}Q${x(0.215)} ${y(0.09)} ${x(0.25)} ${y(0.09)}H${x(0.63)}Q${x(0.69)} ${y(0.13)} ${x(0.735)} ${y(0.21)}V${y(0.79)}Q${x(0.69)} ${y(0.87)} ${x(0.63)} ${y(0.91)}H${x(0.25)}Q${x(0.215)} ${y(0.91)} ${x(0.215)} ${y(0.84)}z`} fill="#11161d" />
      <path d={`M${x(0.235)} ${y(0.2)}L${x(0.33)} ${y(0.24)}V${y(0.76)}L${x(0.235)} ${y(0.8)}zM${x(0.59)} ${y(0.24)}L${x(0.705)} ${y(0.17)}Q${x(0.725)} ${y(0.5)} ${x(0.705)} ${y(0.83)}L${x(0.59)} ${y(0.76)}zM${x(0.29)} ${y(0.13)}H${x(0.625)}L${x(0.58)} ${y(0.2)}H${x(0.35)}zM${x(0.29)} ${y(0.87)}H${x(0.625)}L${x(0.58)} ${y(0.8)}H${x(0.35)}z`} fill={`url(#g${id})`} />
      <path d={`M${x(0.45)} ${y(0.08)}V${y(0.2)}M${x(0.45)} ${y(0.8)}V${y(0.92)}`} stroke="#11161d" strokeWidth="1.8" />
      {box(x(0.33), y(0.21), x(0.27), W * 0.58, W * 0.1, `url(#r${id})`, { stroke: light, strokeWidth: 0.8 })}
      {mark === 0 ? <path d={`M${x(0.7)} ${y(0.93)}L${x(0.8)} ${y(0.08)}H${x(0.88)}L${x(0.8)} ${y(0.93)}z`} fill="#fff" fillOpacity=".62" /> : <path d={`M${x(0.76)} ${y(0.93)}L${x(0.82)} ${y(0.08)}H${x(0.9)}L${x(0.85)} ${y(0.93)}z`} fill="#fff" fillOpacity=".13" />}
      {box(L - 2.6, y(0.33), 2, W * 0.34, 0.8, "#1a2027")}
      {box(0.4, y(0.36), 1.6, W * 0.28, 0.6, "#e6e4dc")}
      {lamps}
    </svg>
  );
}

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

function Gate({ axis, side, index, home, at, size }: { axis: "h" | "v"; side: 1 | -1; index: number; home: boolean; at: CSSProperties; size: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, ""), colour = MARK_COLOURS[index % 3]!, D = 23;
  // Drawn as the right-hand gate, D wide and `size` long.
  return (
    <span
      className="gl-gate"
      role="img"
      aria-label={`${MARK_NAMES[index] ?? "Marked"} gate${home ? ", car home" : ""}`}
      data-unblock-gate={index}
      data-home={home ? "" : undefined}
      style={{ ...at, "--glow": colour } as CSSProperties}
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
}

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
  const [box, setBox] = useState({ w: 386, h: 687 });
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth && el.clientHeight) setBox((b) => (b.w === el.clientWidth && b.h === el.clientHeight ? b : { w: el.clientWidth, h: el.clientHeight }));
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
  const D = 23;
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
        {vehicles.map((v) => {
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
          return <Gate key={g.id} axis={v.axis} side={g.side} index={i} home={gateHome(vehicles, g, lot)} size={size} at={along ? { left: out, top: (v.row + 0.5) * ch, width: D, height: size } : { left: (v.col + 0.5) * cw, top: out, width: size, height: D }} />;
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
