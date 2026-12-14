/**
 * Gridlock's lit look (the Pattern redesign, 14 Dec 2026, Joe's signed-off gallery #720, rounds 3 and 4): today's car
 * shapes (the rounded toy body, its tyres showing at the sides, a lighter roof between a dark rear window and the
 * windscreen, thin side windows, white headlights and red tail lights; the ribbed vans with their short cab) drawn in
 * round 2's clean light, today's grey frame, asphalt and lanes, and the gold car a deep polished metallic gold (a
 * five-stop gradient, a sheen, a glint, a warm pool of light under it). Ported from the gallery's
 * docs/mockups/pattern-galleries/round-3/games/gridlock.js.
 *
 * Presentation only, drawn on unblockRev 5 (the redesign's stamp); older stamps keep today's rendered sprites. Every car
 * is drawn inside its own vehicle box (the drag target) except the gold car's light pool, which spills onto the
 * asphalt under it; nothing here reads or changes moves, positions or submission. Game art inside the board: its own
 * colours (DESIGN.md's game-art rule), the gallery's values.
 */
import { memo, useId, useMemo } from "react";

/** One bay in the art's units; the lot's frame (the rim) is RIM_UNITS wide on every side. */
export const BAY = 100;
/** The frame round the asphalt, in bay units (the gallery's 8 px rim on a ~50 px bay). */
export const RIM_UNITS = 16;

/** The lit lot's whole size in art units (columns × rows of bays, the rim round them). */
export function litLotSize(cols: number, rows: number): { w: number; h: number } {
  return { w: cols * BAY + 2 * RIM_UNITS, h: rows * BAY + 2 * RIM_UNITS };
}

/** Today's six body paints (blue, teal, red, violet, green, silver, in today's order): highlight, body, shade, skirt. */
export const LIT_PAINTS = [
  ["#cfe3ff", "#5d97e6", "#3f72c2", "#1f3f78"],
  ["#d4f5ea", "#62c2a8", "#3f9a82", "#1d5446"],
  ["#ffd2cf", "#e4605d", "#bf4140", "#6e1c1e"],
  ["#e9e2ff", "#9d8ae0", "#7a66c0", "#3e2f7a"],
  ["#d8f6cf", "#62bd5e", "#459b42", "#1f561f"],
  ["#ffffff", "#ccd0d8", "#a5abb7", "#5d6474"],
] as const;

/** The gold car's metal: a bright top, deep metallic gold, a warm dark skirt (the gallery's stops). */
export const LIT_GOLD_STOPS = [
  [0, "#FFF3BF"],
  [0.1, "#FFDD62"],
  [0.3, "#F4B81C"],
  [0.55, "#D8930B"],
  [0.8, "#A86808"],
  [1, "#5E3602"],
] as const;

const clean = (raw: string) => `ul${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** A small seeded generator for the asphalt's speckles (the same lot draws the same speckles everywhere). */
function speckles(cols: number, rows: number): { x: number; y: number; r: number; o: number }[] {
  let a = (cols * 31 + rows) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const W = cols * BAY, H = rows * BAY;
  return Array.from({ length: cols * rows * 3 }, () => ({ x: next() * W, y: next() * H, r: 1 + next() * 1.6, o: 0.04 + next() * 0.05 }));
}

/**
 * The lit lot: today's grey frame lit from above (a light top bevel, a darker foot), the sunk asphalt with its painted
 * lanes, the exit's gold chevrons, the gate (a gap in the frame on the right of the exit row) with its two lamps, and
 * the exit lane's gold light (both lit only at a win, `data-finish="win"` on the lot).
 */
export const LitLotArt = memo(function LitLotArt({ cols, rows, exit }: { cols: number; rows: number; exit: number }) {
  const id = clean(useId());
  const { w: TW, h: TH } = litLotSize(cols, rows);
  const W = cols * BAY, H = rows * BAY, r = RIM_UNITS;
  const dots = useMemo(() => speckles(cols, rows), [cols, rows]);
  const gy = r + exit * BAY;
  return (
    <svg className="unblock-lit-lot" viewBox={`0 0 ${TW} ${TH}`} preserveAspectRatio="none" aria-hidden="true" data-unblock-lit-lot="">
      <defs>
        <linearGradient id={`${id}-frame`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d3d6dc" />
          <stop offset="0.08" stopColor="#b4b8c0" />
          <stop offset="0.92" stopColor="#8e939d" />
          <stop offset="1" stopColor="#6b707a" />
        </linearGradient>
        <linearGradient id={`${id}-asph`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6a6e77" />
          <stop offset="1" stopColor="#4c5059" />
        </linearGradient>
        <radialGradient id={`${id}-lamp`} cx="0.3" cy="0.05" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-lane`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F2C75C" stopOpacity="0" />
          <stop offset="1" stopColor="#F2C75C" stopOpacity="0.55" />
        </linearGradient>
        <filter id={`${id}-sunk`} x="-10%" y="-10%" width="120%" height="120%">
          <feOffset in="SourceAlpha" dy="6" result="o" />
          <feGaussianBlur in="o" stdDeviation="6" result="ob" />
          <feComposite in="SourceAlpha" in2="ob" operator="out" result="inv" />
          <feFlood floodColor="#000" floodOpacity="0.75" />
          <feComposite in2="inv" operator="in" result="sh" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="sh" />
          </feMerge>
        </filter>
        <filter id={`${id}-green`} x="-150%" y="-150%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="5" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="0" y="0" width={TW} height={TH} rx="24" fill={`url(#${id}-frame)`} />
      <rect x="1.5" y="1.5" width={TW - 3} height={TH - 3} rx="23" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="3" />
      <g transform={`translate(${r} ${r})`}>
        <rect x="0" y="0" width={W} height={H} rx="10" fill={`url(#${id}-asph)`} filter={`url(#${id}-sunk)`} />
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#fff" opacity={d.o} />
        ))}
        {/* Today's lanes, drawn behind the cars: a painted line between every row and column. */}
        {Array.from({ length: cols - 1 }, (_, i) => (
          <line key={`c${i}`} x1={(i + 1) * BAY} y1="6" x2={(i + 1) * BAY} y2={H - 6} stroke="#e9ecf2" strokeOpacity="0.42" strokeWidth="3" />
        ))}
        {Array.from({ length: rows - 1 }, (_, i) => (
          <line key={`r${i}`} x1="6" y1={(i + 1) * BAY} x2={W - 6} y2={(i + 1) * BAY} stroke="#e9ecf2" strokeOpacity="0.42" strokeWidth="3" />
        ))}
        <rect x="0" y="0" width={W} height={H} rx="10" fill={`url(#${id}-lamp)`} />
        {/* The exit lane's gold light (a win lights it). */}
        <rect className="unblock-lit-lane" x="0" y={exit * BAY + 4} width={W} height={BAY - 8} fill={`url(#${id}-lane)`} />
        {/* Today's gold chevrons, painted on the asphalt before the gate (under the cars). */}
        {[0, 1].map((k) => (
          <path
            key={k}
            d={`M ${W - 30 + k * 12} ${exit * BAY + 36} l 8 14 l -8 14`}
            fill="none"
            stroke="#F2C75C"
            strokeWidth="4.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.9"
          />
        ))}
      </g>
      {/* The gate: a gap in the frame on the right of the exit row, its two lamps (dark, green at a win). */}
      <rect x={r + W - 2} y={gy + 6} width={r + 2} height={BAY - 12} fill="#4c5059" />
      {[gy + 5, gy + BAY - 5].map((cy) => (
        <g key={cy}>
          <circle cx={r + W + r / 2} cy={cy} r="5.2" fill="#2b3a30" />
          <circle className="unblock-lit-gatelamp" cx={r + W + r / 2} cy={cy} r="5.2" fill="#22E36B" filter={`url(#${id}-green)`} />
        </g>
      ))}
    </svg>
  );
});

/**
 * One of today's cars or vans, top down, inside its own box (len × 1 bays across, 1 × len along), lit from the top
 * left. The gold car (id 0) adds its warm light pool, twin stripes, the sheen, the glint and four hazard lights (off
 * until a loss, `data-finish="loss"` on the lot).
 */
export const LitCar = memo(function LitCar({ id, axis, len, small }: { id: number; axis: "h" | "v"; len: number; small?: boolean }) {
  const uid = clean(useId());
  const c = BAY;
  const horiz = axis === "h";
  const L = len * c;
  const w = horiz ? L : c, h = horiz ? c : L;
  const gold = id === 0;
  const paint = LIT_PAINTS[(Math.abs(id) - 1 + LIT_PAINTS.length) % LIT_PAINTS.length]!;
  /** A rect in the car's own (u along, v across) frame. */
  const R = (u: number, v: number, lu: number, lv: number, attrs: Record<string, unknown>, key?: string | number) => {
    const box = horiz ? { x: u, y: v, width: lu, height: lv } : { x: v, y: u, width: lv, height: lu };
    return <rect key={key} {...box} {...(attrs as object)} />;
  };
  const u0 = c * 0.08, u1 = L - c * 0.08, v0 = c * 0.14, v1 = c * 0.86, bl = u1 - u0, bw = v1 - v0, rx = c * 0.17;
  const fill = `url(#${uid}-${gold ? "gold" : "paint"})`;
  const edge = gold ? "#3f2401" : paint[3];
  const shine = gold ? 0.95 : 0.55;
  const parts: React.ReactNode[] = [];
  let k = 0;
  const body = (bu0: number, bu1: number) => {
    parts.push(R(bu0, v0, bu1 - bu0, bw, { rx, fill, stroke: edge, strokeOpacity: gold ? 0.9 : 0.55, strokeWidth: gold ? 2.6 : 2 }, k++));
    // The gold car's polish: a mirror's horizon across the metal (a pale band, then a sudden deep fold) and a darker
    // skirt, so it reads as polished gold, never yellow paint.
    if (gold) parts.push(R(bu0, v0, bu1 - bu0, bw, { rx, fill: `url(#${uid}-metal)` }, k++));
    // A clean top light: a soft rim round the body's top and a bright specular line along its top edge.
    parts.push(R(bu0 + 2.4, v0 + 2.4, bu1 - bu0 - 4.8, bw - 4.8, { rx: rx - 2, fill: "none", stroke: "#fff", strokeOpacity: gold ? 0.6 : 0.35, strokeWidth: 2.2 }, k++));
    if (horiz) parts.push(<rect key={k++} x={bu0 + c * 0.14} y={v0 + c * 0.045} width={bu1 - bu0 - c * 0.28} height={c * 0.05} rx={c * 0.025} fill="#fff" opacity={shine} />);
    else parts.push(<rect key={k++} x={v0 + c * 0.05} y={bu0 + c * 0.14} width={c * 0.05} height={bu1 - bu0 - c * 0.28} rx={c * 0.025} fill="#fff" opacity={shine * 0.8} />);
  };
  const glass = (gu: number, lu: number, inset = 0.11) => {
    parts.push(R(gu, v0 + c * inset, lu, bw - 2 * c * inset, { rx: c * 0.035, fill: `url(#${uid}-glass)` }, k++));
    parts.push(R(gu + lu * 0.18, v0 + c * (inset + 0.03), lu * 0.3, bw - 2 * c * (inset + 0.03), { rx: c * 0.015, fill: "#fff", opacity: 0.28 }, k++));
  };
  const tyre = c * 0.24;
  const tyres: React.ReactNode[] = [];
  for (const tu of len >= 3 ? [u0 + c * 0.25, u1 - c * 1.35, u1 - c * 0.5] : [u0 + c * 0.22, u1 - c * 0.46])
    for (const tv of [v0 - c * 0.045, v1 - c * 0.035]) tyres.push(R(tu, tv, tyre, c * 0.08, { rx: c * 0.03, fill: "#17191e" }, `t${tu}-${tv}`));
  if (len >= 3) {
    // A van: today's ribbed cargo box behind a short cab with its windscreen.
    const cab0 = u1 - c * 0.84;
    body(u0, cab0 - c * 0.04);
    const ribs = 5;
    for (let i = 1; i < ribs; i++) {
      const uu = u0 + ((cab0 - c * 0.04 - u0) * i) / ribs;
      parts.push(R(uu - 1.6, v0 + c * 0.05, 3.2, bw - c * 0.1, { fill: edge, opacity: 0.5 }, k++));
      parts.push(R(uu + 1.6, v0 + c * 0.05, 2, bw - c * 0.1, { fill: "#fff", opacity: 0.3 }, k++));
    }
    body(cab0, u1);
    glass(u1 - c * 0.38, c * 0.15, 0.1);
    parts.push(R(cab0 + c * 0.1, v0 + c * 0.12, c * 0.22, bw - c * 0.24, { rx: c * 0.05, fill: "#fff", opacity: 0.12 }, k++));
  } else {
    body(u0, u1);
    // The roof between the rear window and the windscreen, a touch lighter, with today's thin side windows.
    const rw = u0 + bl * 0.27, ws = u1 - bl * 0.36;
    parts.push(
      gold
        ? R(rw, v0 + c * 0.1, ws - rw + c * 0.16, bw - c * 0.2, { rx: c * 0.06, fill: `url(#${uid}-roof)`, stroke: "#FFF1B8", strokeOpacity: 0.55, strokeWidth: 1.4 }, k++)
        : R(rw, v0 + c * 0.1, ws - rw + c * 0.16, bw - c * 0.2, { rx: c * 0.06, fill: "#fff", opacity: 0.13 }, k++),
    );
    glass(rw, c * 0.13);
    glass(ws, c * 0.17);
    for (const sv of [v0 + c * 0.07, v1 - c * 0.105]) parts.push(R(rw + c * 0.16, sv, ws - rw - c * 0.19, c * 0.035, { rx: c * 0.017, fill: "#1a2433", opacity: 0.75 }, k++));
    if (gold) {
      // Today's gold car carries twin stripes on the bonnet and the boot.
      for (const sv of [c * 0.5 - c * 0.105, c * 0.5 + c * 0.045]) {
        parts.push(R(u0 + c * 0.05, sv, rw - u0 - c * 0.08, c * 0.06, { rx: c * 0.02, fill: "#4a2a02", opacity: 0.8 }, k++));
        parts.push(R(ws + c * 0.2, sv, u1 - ws - c * 0.25, c * 0.06, { rx: c * 0.02, fill: "#4a2a02", opacity: 0.8 }, k++));
      }
    }
  }
  // Lights: white heads at the front corners, red tails at the back.
  for (const lv of [v0 + c * 0.06, v1 - c * 0.18]) {
    parts.push(R(u1 - c * 0.075, lv, c * 0.055, c * 0.12, { rx: c * 0.02, fill: "#FFF8DE", stroke: "#000", strokeOpacity: 0.15, strokeWidth: 1.2 }, k++));
    parts.push(R(u0 + c * 0.02, lv, c * 0.05, c * 0.12, { rx: c * 0.02, fill: "#ff4b55" }, k++));
  }
  const glintR = c * 0.13;
  const gx = u0 + bl * 0.3, gyy = v0 + c * 0.1;
  return (
    <svg
      className={`unblock-lit-car${gold ? " unblock-lit-car--gold" : ""}`}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      data-unblock-lit-car={id}
    >
      <defs>
        {gold ? (
          <>
            <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="0" y2="1">
              {LIT_GOLD_STOPS.map(([o, col]) => (
                <stop key={o} offset={o} stopColor={col} />
              ))}
            </linearGradient>
            <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
              <stop offset="0.16" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.4" stopColor="#FFF4C8" stopOpacity="0.05" />
              <stop offset="0.46" stopColor="#FFF4C8" stopOpacity="0.6" />
              <stop offset="0.5" stopColor="#4a2800" stopOpacity="0.45" />
              <stop offset="0.68" stopColor="#4a2800" stopOpacity="0.08" />
              <stop offset="0.86" stopColor="#FFD86A" stopOpacity="0.18" />
              <stop offset="1" stopColor="#2a1500" stopOpacity="0.55" />
            </linearGradient>
            <linearGradient id={`${uid}-roof`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7A4A04" />
              <stop offset="0.45" stopColor="#E0A21C" />
              <stop offset="0.75" stopColor="#FFE38A" />
              <stop offset="1" stopColor="#B8780A" />
            </linearGradient>
            <radialGradient id={`${uid}-pool`}>
              <stop offset="0" stopColor="#FFC93A" stopOpacity="0.7" />
              <stop offset="0.6" stopColor="#FFB020" stopOpacity="0.28" />
              <stop offset="1" stopColor="#FFC93A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${uid}-clip`}>{R(u0, v0, bl, bw, { rx })}</clipPath>
          </>
        ) : (
          <linearGradient id={`${uid}-paint`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={paint[0]} />
            <stop offset="0.2" stopColor={paint[1]} />
            <stop offset="0.7" stopColor={paint[2]} />
            <stop offset="1" stopColor={paint[3]} />
          </linearGradient>
        )}
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9fc8ea" />
          <stop offset="0.3" stopColor="#3d5f80" />
          <stop offset="1" stopColor="#101b2b" />
        </linearGradient>
        <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      {/* The gold car's warm pool of light on the asphalt under it (it spills past the car's box). */}
      {gold && !small ? <ellipse className="unblock-lit-pool" cx={w / 2} cy={h / 2 + c * 0.05} rx={w * 0.7} ry={h * 0.85} fill={`url(#${uid}-pool)`} /> : null}
      {/* Contact shadow on the asphalt. */}
      {R(u0 + c * 0.02, v0 + c * 0.06, bl, bw, { rx, fill: "#000", opacity: 0.5, filter: small ? undefined : `url(#${uid}-soft)` })}
      {tyres}
      {parts}
      {gold && !small ? (
        <>
          <g clipPath={`url(#${uid}-clip)`}>
            <rect className="unblock-lit-sheen" x="0" y={-c * 0.3} width={c * 0.55} height={h + c * 0.6} fill={`url(#${uid}-sheen)`} />
          </g>
          <g transform={`translate(${horiz ? gx : gyy} ${horiz ? gyy : gx})`}>
            <path
              className="unblock-lit-glint"
              d={`M 0 ${-glintR} Q ${glintR * 0.12} ${-glintR * 0.12} ${glintR} 0 Q ${glintR * 0.12} ${glintR * 0.12} 0 ${glintR} Q ${-glintR * 0.12} ${glintR * 0.12} ${-glintR} 0 Q ${-glintR * 0.12} ${-glintR * 0.12} 0 ${-glintR} z`}
              fill="#fffbe8"
            />
          </g>
          {/* Hazard lights (a loss): amber blinkers on the four corners. */}
          {[
            [u1 - c * 0.12, v0 - c * 0.03],
            [u1 - c * 0.12, v1 - c * 0.1],
            [u0 - c * 0.01, v0 - c * 0.03],
            [u0 - c * 0.01, v1 - c * 0.1],
          ].map(([lu, lv], i) => R(lu!, lv!, c * 0.13, c * 0.13, { rx: c * 0.065, fill: "#FFB21E", stroke: "#FFF3C4", strokeWidth: 2, className: "unblock-lit-hazard" }, `h${i}`))}
        </>
      ) : null}
    </svg>
  );
});
