/**
 * Turntable's plate in 2D (ringsRev 5, comebacks build 2, 18 Dec 2026): the signed gallery's walnut plate in a brass
 * bezel with its stringing, brass gears with cloisonné faces and a jewel, brass marks with a coloured gem, seen straight
 * down and drawn in SVG from the shared layout (src/lib/three/ringsGearBoard.ts, lean 0). It is the plate everywhere the
 * 3D view is not (reduced motion, Battery saver, the low-end step-down, no WebGL), and its tap layer, tags and finish
 * words sit over the 3D canvas too. Display only: nothing here grades.
 */
import { memo, useMemo, type PointerEvent, type ReactNode } from "react";

import type { GearTrain } from "@/lib/duel/ringsGear";
import { GEAR_COLOUR_NAMES } from "@/lib/duel/ringsGear";
import { GEAR_JEWEL, GEAR_MARK_D, gearAngle, gearCornerFans, gearRingAt, gearToScreen, type GearPlateLayout, type GearPlatePose, type GearRingPlace } from "@/lib/three/ringsGearBoard";

/** The plate's 2D colours (game art, DESIGN.md section 9; the 3D view's ART). */
export const RG_ART = {
  walnut: "#5E321A", // design-lint-ignore: game art (the walnut plate)
  walnutDeep: "#3E1F0E", // design-lint-ignore: game art (the plate's shade)
  grain: "#1C0B03", // design-lint-ignore: game art (grain)
  brass: "#D9A94E", // design-lint-ignore: game art (gears, marks, stringing)
  brassLight: "#F2CF7E", // design-lint-ignore: game art (brass highlight)
  brassDark: "#A77A2C", // design-lint-ignore: game art (bezel, wires)
  pick: "#C58CFF", // design-lint-ignore: game art (the pick halo)
  dash: "#E9D4FF", // design-lint-ignore: game art (the dashed halo)
  veil: "#05060C", // design-lint-ignore: game art (the veil over still rings)
  lock: "#8F99B8", // design-lint-ignore: game art (the padlock)
  white: "#FFFFFF", // design-lint-ignore: game art (sparks, the key segment's rim)
  lilac: "#D7B4FF", // design-lint-ignore: game art (the touched rings' arrows)
  stray: "#FF3B5C", // design-lint-ignore: game art (a stray mark at the buzzer)
  fan: "#8A5A30", // design-lint-ignore: game art (the corner fans' lighter wood)
} as const;

const f1 = (v: number) => v.toFixed(1);
const deg = (rad: number) => (-rad * 180) / Math.PI;

/** A plate angle (radians, y up) → an SVG point at radius r (y down). */
const pt = (a: number, r: number) => `${f1(Math.cos(a) * r)} ${f1(-Math.sin(a) * r)}`;

/** `n` teeth round R (plate units), drawn × `k` px. */
function gearPath(R: number, n: number, k: number): string {
  const ro = (R + 0.07) * k;
  const rr = (R - 0.07) * k;
  const p = (Math.PI * 2) / n;
  let d = "";
  for (let k = 0; k < n; k++) {
    const a = k * p;
    const pts: [number, number][] = [
      [rr, a - p * 0.5],
      [rr, a - p * 0.3],
      [ro, a - p * 0.16],
      [ro, a + p * 0.16],
      [rr, a + p * 0.3],
    ];
    for (const [r, aa] of pts) d += `${d ? "L" : "M"}${pt(aa, r)}`;
  }
  return `${d}Z`;
}

function wedge(r: number, a0: number, a1: number): string {
  return `M0 0L${pt(a0, r)}A${f1(r)} ${f1(r)} 0 0 0 ${pt(a1, r)}Z`;
}

function mix(hex: string, k: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c((n >> 16) & 255)} ${c((n >> 8) & 255)} ${c(n & 255)})`; // design-lint-ignore: game art (an inlay colour darkened)
}

/** One ring, drawn in its own frame (px, centred, the key segment toward +x): gear, face, wires, hub, jewel. */
const RingArt = memo(function RingArt({ r, s, id }: { r: GearRingPlace; s: number; id: string }) {
  const colour = GEAR_JEWEL[r.i % GEAR_JEWEL.length]!;
  const hole = (r.kind === "B" ? 0.72 : 0.3) * s;
  const seg = (Math.PI * 2) / r.steps;
  const teeth = useMemo(() => gearPath(r.R, r.teeth, s), [r.R, r.teeth, s]);
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-brass`} cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor={RG_ART.brassLight} />
          <stop offset="0.55" stopColor={RG_ART.brass} />
          <stop offset="1" stopColor={RG_ART.brassDark} />
        </radialGradient>
      </defs>
      <g transform={`rotate(${f1(deg(r.phase - r.target))})`}>
        <path d={teeth} fill={`url(#${id}-brass)`} stroke={RG_ART.brassDark} strokeWidth={1} />
      </g>
      {Array.from({ length: r.steps }, (_v, k) => (
        <path key={k} d={wedge(hole, -seg / 2 + k * seg, seg / 2 + k * seg)} fill={k === 0 ? colour : mix(colour, k % 2 ? 0.34 : 0.46)} />
      ))}
      {Array.from({ length: r.steps }, (_v, k) => (
        <path key={`w${k}`} d={`M0 0L${pt(-seg / 2 + k * seg, hole)}`} stroke={RG_ART.brass} strokeWidth={Math.max(1, s * 0.03)} />
      ))}
      <path d={`M${pt(-seg / 2 + 0.04, hole * 0.94)}A${f1(hole * 0.94)} ${f1(hole * 0.94)} 0 0 0 ${pt(seg / 2 - 0.04, hole * 0.94)}`} fill="none" stroke={RG_ART.white} strokeWidth={Math.max(1.5, s * 0.035)} />
      <path d={`M${f1(hole * 0.58)} ${f1(-hole * 0.11)}L${f1(hole * 0.8)} 0L${f1(hole * 0.58)} ${f1(hole * 0.11)}L${f1(hole * 0.64)} 0Z`} fill={RG_ART.white} opacity={0.92} />
      <circle r={hole} fill="none" stroke={RG_ART.brassDark} strokeWidth={1.5} />
      <circle r={r.R * 0.18 * s} fill={`url(#${id}-brass)`} stroke={RG_ART.brassDark} strokeWidth={1} />
      <rect x={-r.R * 0.11 * s} y={-0.8} width={r.R * 0.22 * s} height={1.6} fill={RG_ART.brassDark} />
      <circle cx={hole * 0.78} r={r.R * 0.11 * s} fill={colour} stroke={RG_ART.white} strokeOpacity={0.6} strokeWidth={1} />
    </g>
  );
});

/** The plate's static art (bezel, walnut, stringing, corner fans, marks), redrawn only when the layout changes. */
const PlateArt = memo(function PlateArt({ layout, id }: { layout: GearPlateLayout; id: string }) {
  const { s, cx, cz, pw, ph } = layout;
  const x = (u: number) => cx + u * s;
  const y = (v: number) => cz + v * s;
  const grain = useMemo(() => {
    let seed = 5;
    const r = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const out: { d: string; o: number; w: number }[] = [];
    const W = pw * s;
    const H = ph * s;
    for (let i = 0; i < Math.round(H / 5); i++) {
      const yy = r() * H;
      let d = "";
      for (let xx = 0; xx <= W + 10; xx += 10) d += `${xx === 0 ? "M" : "L"}${f1(xx)} ${f1(yy + Math.sin(xx * 0.012 + i) * 3)}`;
      out.push({ d, o: 0.05 + r() * 0.16, w: 0.4 + r() * 1.2 });
    }
    return out;
  }, [pw, ph, s]);
  const fans = useMemo(() => gearCornerFans(layout), [layout]);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-bezel`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={RG_ART.brassLight} />
          <stop offset="0.5" stopColor={RG_ART.brass} />
          <stop offset="1" stopColor={RG_ART.brassDark} />
        </linearGradient>
        <radialGradient id={`${id}-wood`} cx="50%" cy="45%" r="75%">
          <stop offset="0" stopColor={RG_ART.walnut} />
          <stop offset="1" stopColor={RG_ART.walnutDeep} />
        </radialGradient>
        <clipPath id={`${id}-slab`}>
          <rect x={x(-pw / 2 + 0.12)} y={y(-ph / 2 + 0.12)} width={(pw - 0.24) * s} height={(ph - 0.24) * s} rx={0.36 * s} />
        </clipPath>
      </defs>
      <rect x={x(-pw / 2)} y={y(-ph / 2)} width={pw * s} height={ph * s} rx={0.45 * s} fill={`url(#${id}-bezel)`} />
      <rect x={x(-pw / 2 + 0.12)} y={y(-ph / 2 + 0.12)} width={(pw - 0.24) * s} height={(ph - 0.24) * s} rx={0.36 * s} fill={`url(#${id}-wood)`} />
      <g clipPath={`url(#${id}-slab)`} transform={`translate(${f1(x(-pw / 2))} ${f1(y(-ph / 2))})`}>
        {grain.map((g, i) => (
          <path key={i} d={g.d} stroke={RG_ART.grain} strokeOpacity={g.o} strokeWidth={g.w} fill="none" />
        ))}
      </g>
      <rect x={x(-pw / 2 + 0.23)} y={y(-ph / 2 + 0.23)} width={(pw - 0.46) * s} height={(ph - 0.46) * s} rx={0.28 * s} fill="none" stroke={RG_ART.brass} strokeWidth={Math.max(1, 0.04 * s)} />
      {fans.map((f, k) => {
        const c = Math.atan2(f.sv, -f.su);
        const rays = [];
        for (let m = 0; m < 7; m += 2) rays.push(<path key={m} d={wedge(f.r * s, c - Math.PI / 4 + (m / 7) * (Math.PI / 2), c - Math.PI / 4 + ((m + 1) / 7) * (Math.PI / 2))} fill={RG_ART.fan} />);
        return (
          <g key={k} transform={`translate(${f1(x(f.u))} ${f1(y(f.v))})`}>
            {rays}
            <path d={`M${pt(c - Math.PI / 4, f.r * s)}A${f1(f.r * s)} ${f1(f.r * s)} 0 0 0 ${pt(c + Math.PI / 4, f.r * s)}`} fill="none" stroke={RG_ART.brass} strokeWidth={Math.max(1, 0.05 * s)} />
          </g>
        );
      })}
    </g>
  );
});

export interface GearTag {
  ring: number;
  /** Plate units toward the screen's bottom from the ring's top (the gallery's ringTop dz), and px up. */
  dv?: number;
  dy?: number;
  text: string;
  tone?: "pin" | "red";
}

export function RingsGearPlate({ train, layout, pose, artHidden, onPick, tags, ids, children }: {
  train: GearTrain;
  layout: GearPlateLayout;
  pose: GearPlatePose;
  artHidden: boolean;
  onPick?: ((ring: number) => void) | undefined;
  tags: readonly GearTag[];
  ids: string;
  children?: ReactNode;
}) {
  const { s, cx, cz } = layout;
  const tap = (e: PointerEvent<HTMLDivElement>) => {
    if (!onPick) return;
    const box = e.currentTarget.getBoundingClientRect();
    const ring = gearRingAt(layout, e.clientX - box.left, e.clientY - box.top);
    if (ring >= 0) onPick(ring);
  };
  return (
    <div className="rg-plate" style={{ width: layout.width, height: layout.height }}>
      {!artHidden ? (
        <svg className="rg-svg" width={layout.width} height={layout.height} viewBox={`0 0 ${f1(layout.width)} ${f1(layout.height)}`} aria-hidden="true">
          <PlateArt layout={layout} id={ids} />
          {layout.rings.map((r) => {
            const md = r.R + GEAR_MARK_D;
            const lined = pose.lined[r.i] === true;
            const colour = pose.finish === "loss" && !lined ? RG_ART.stray : GEAR_JEWEL[r.i % GEAR_JEWEL.length]!;
            return (
              <g key={`m${r.i}`} transform={`translate(${f1(cx + (r.u + Math.cos(r.target) * md) * s)} ${f1(cz + (r.v - Math.sin(r.target) * md) * s)}) rotate(${f1(deg(r.target))})`}>
                {lined && pose.finish !== "loss" ? <circle r={0.42 * s} fill={colour} opacity={0.35} /> : null}
                <path d={`M${f1(-0.2 * s)} 0L${f1(0.16 * s)} ${f1(-0.19 * s)}L${f1(0.16 * s)} ${f1(0.19 * s)}Z`} fill={RG_ART.brass} stroke={RG_ART.brassDark} strokeWidth={1} strokeLinejoin="round" />
                <circle cx={0.04 * s} r={0.09 * s} fill={colour} opacity={lined ? 1 : 0.75} />
              </g>
            );
          })}
          {layout.rings.map((r) => (
            <g key={r.i} transform={`translate(${f1(cx + r.u * s)} ${f1(cz + r.v * s)})`}>
              {pose.picked === r.i ? <circle r={(r.R + 0.2) * s} fill="none" stroke={RG_ART.pick} strokeWidth={0.2 * s} opacity={0.85} /> : null}
              {pose.moves[r.i] ? <circle r={(r.R + 0.17) * s} fill="none" stroke={RG_ART.dash} strokeWidth={0.1 * s} strokeDasharray={`${f1(((Math.PI * 2 * (r.R + 0.17) * s) / (r.kind === "B" ? 18 : 10)) * 0.55)} ${f1(((Math.PI * 2 * (r.R + 0.17) * s) / (r.kind === "B" ? 18 : 10)) * 0.45)}`} /> : null}
              <g transform={`rotate(${f1(deg(gearAngle(r, pose.pos[r.i] ?? 0)))})`}>
                <RingArt r={r} s={s} id={`${ids}-r${r.i}`} />
              </g>
              {pose.still[r.i] ? <circle r={(r.R + 0.1) * s} fill={RG_ART.veil} opacity={0.22} /> : null}
              {pose.turning?.[r.i] ? <TurnArrow R={r.R * 0.6 * s} dir={pose.turning[r.i]!} colour={r.i === pose.turned ? RG_ART.white : RG_ART.lilac} w={Math.max(2, 0.08 * s)} /> : null}
              {pose.locked === r.i ? <Padlock s={s} /> : null}
            </g>
          ))}
          {pose.sparks.map(([a, b]) => {
            const A = layout.rings[a]!;
            const B = layout.rings[b]!;
            const t = A.R / (A.R + B.R);
            return <circle key={`${a}-${b}`} cx={cx + (A.u + (B.u - A.u) * t) * s} cy={cz + (A.v + (B.v - A.v) * t) * s} r={0.22 * s} fill={RG_ART.white} opacity={0.85} filter={`url(#${ids}-blur)`} />;
          })}
          <defs>
            <filter id={`${ids}-blur`} x="-1" y="-1" width="3" height="3">
              <feGaussianBlur stdDeviation={Math.max(1, 0.08 * s)} />
            </filter>
          </defs>
          {pose.finish === "loss" ? <rect width={layout.width} height={layout.height} fill={RG_ART.veil} opacity={0.38} /> : null}
        </svg>
      ) : null}
      <div className="rg-tap" onPointerDown={onPick ? tap : undefined} data-rg-tap="">
        {layout.rings.map((r) => {
          const c = gearToScreen(layout, r.u, r.v, 0.16);
          const pick = onPick && r.i !== train.locked ? () => onPick(r.i) : undefined;
          return (
            <button
              key={r.i}
              type="button"
              className="rg-ring-target"
              data-rg-ring={r.i}
              aria-label={`${GEAR_COLOUR_NAMES[r.i] ?? `Ring ${r.i + 1}`} ring${r.i === train.locked ? ", locked" : ""}${pose.picked === r.i ? ", picked" : ""}`}
              aria-pressed={pose.picked === r.i}
              disabled={!pick}
              tabIndex={pick ? 0 : -1}
              style={{ left: c.x, top: c.y }}
              onClick={(e) => {
                // A pointer already picked it on pointerdown (the plate's own tap layer); a keyboard press picks here.
                if (e.detail === 0) pick?.();
              }}
            />
          );
        })}
        {tags.map((t, k) => {
          const r = layout.rings[t.ring];
          if (!r) return null;
          const p = gearToScreen(layout, r.u, r.v + (t.dv ?? 0), 0.3);
          return (
            <span key={`${t.text}-${k}`} className="rg-tag" data-tone={t.tone} style={{ left: p.x, top: p.y + (t.dy ?? 0) }}>
              {t.text}
            </span>
          );
        })}
        {children}
      </div>
    </div>
  );
}

function TurnArrow({ R, dir, colour, w }: { R: number; dir: number; colour: string; w: number }) {
  const a0 = Math.PI * 0.75;
  const a1 = a0 - dir * 0.38 * Math.PI;
  const end = { x: Math.cos(a1) * R, y: -Math.sin(a1) * R };
  // The head points along the arc's travel (a clockwise turn heads down the arc on screen).
  const tx = Math.sin(a1) * dir;
  const ty = Math.cos(a1) * dir;
  const h = w * 2.6;
  const nx = -ty;
  const ny = tx;
  return (
    <g>
      <path d={`M${pt(a0, R)}A${f1(R)} ${f1(R)} 0 0 ${dir > 0 ? 1 : 0} ${f1(end.x)} ${f1(end.y)}`} fill="none" stroke={colour} strokeWidth={w} strokeLinecap="round" />
      <path d={`M${f1(end.x + tx * h)} ${f1(end.y + ty * h)}L${f1(end.x + nx * h * 0.55)} ${f1(end.y + ny * h * 0.55)}L${f1(end.x - nx * h * 0.55)} ${f1(end.y - ny * h * 0.55)}Z`} fill={colour} />
    </g>
  );
}

function Padlock({ s }: { s: number }) {
  return (
    <g transform={`translate(0 ${f1(-0.05 * s)})`}>
      <path d={`M${f1(-0.08 * s)} ${f1(-0.04 * s)}V${f1(-0.12 * s)}A${f1(0.08 * s)} ${f1(0.08 * s)} 0 0 1 ${f1(0.08 * s)} ${f1(-0.12 * s)}V${f1(-0.04 * s)}`} fill="none" stroke={RG_ART.lock} strokeWidth={Math.max(1.5, 0.03 * s)} />
      <rect x={-0.13 * s} y={-0.05 * s} width={0.26 * s} height={0.2 * s} rx={0.03 * s} fill={RG_ART.lock} />
    </g>
  );
}
