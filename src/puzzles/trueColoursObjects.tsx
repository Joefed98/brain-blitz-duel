/**
 * True Colours' seven objects (the signed December 2026 look; Joe, 24 Dec 2026): gem, boot, key, lamp, shell, mug, flask.
 * Glossy enamel in any of the seven colours, a navy line between two thin gold ones. Each is drawn in a 100 x 100 box; the
 * index is the object's and its true colour's (src/lib/duel/trueColours.ts `TC_OBJECTS`). Display only.
 */
import { Fragment, memo, type ReactNode } from "react";

/* The game's own art colours: highlight, face, shade, deep; and the ink a word is written in. */
const ENAMEL = [
  ["#ff8a9c", "#ff1f4b", "#c60030", "#7d001c"],
  ["#86b6ff", "#2f62ff", "#0c37d6", "#04128c"],
  ["#93ffe4", "#00f7b2", "#00b37d", "#006d4a"],
  ["#ffffb6", "#ffff34", "#f6de00", "#d7a600"],
  ["#ffffff", "#ffffff", "#eff1f6", "#c4cbd9"],
  ["#ffc2ff", "#de64ff", "#a92bd6", "#5c0e88"],
  ["#ffc48c", "#ff9330", "#f67800", "#bf4c00"],
] as const;
export const TC_WORD_INK = ["#ff5576", "#6f9bff", "#1fe8a8", "#ffe22e", "#ffffff", "#d978ff", "#ff9c3e"] as const;
/** The light each one throws at the finish. */
export const TC_GLOW = ["#ff2f57", "#3f86ff", "#17d9a4", "#ffb52e", "#e6e2ff", "#c24bff", "#ff8a24"] as const;
export const TC_NAVY = "#111c33";

export const tcPaint = (id: string, name: string) => `url(#${id}${name})`;

/** The paints every drawing on one svg shares (once per svg). */
export function TcPaints({ id }: { id: string }) {
  return (
    <>
      {ENAMEL.map(([a, b, c, d], i) => (
        <Fragment key={i}>
          {/* `c`: over the whole object, so its parts share one light. `d`: over a small part of its own (a cuff, a lip). */}
          {(["c", "d"] as const).map((k) => (
            <radialGradient key={k} id={`${id}${k}${i}`} {...(k === "c" ? { gradientUnits: "userSpaceOnUse", cx: 38, cy: 18, r: 84 } : { cx: "0.36", cy: "0.1", r: "0.95" })}>
              <stop offset="0" stopColor={a} />
              <stop offset={i === 3 || i === 4 ? 0.42 : 0.28} stopColor={b} />
              <stop offset="0.66" stopColor={c} />
              <stop offset="1" stopColor={d} />
            </radialGradient>
          ))}
        </Fragment>
      ))}
      <linearGradient id={`${id}gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff3b4" />
        <stop offset="0.3" stopColor="#e8a63e" />
        <stop offset="0.56" stopColor="#93511c" />
        <stop offset="0.8" stopColor="#f3bb52" />
        <stop offset="1" stopColor="#ffd263" />
      </linearGradient>
      <radialGradient id={`${id}face`} cx="0.4" cy="0.2" r="0.85">
        <stop offset="0" stopColor="#7c4456" />
        <stop offset="0.55" stopColor="#4c2338" />
        <stop offset="1" stopColor="#2f1427" />
      </radialGradient>
    </>
  );
}

/** Each object's outer shapes, back to front, and the middle of what it covers. */
const SHAPES: readonly { body: readonly string[]; mid: readonly [number, number] }[] = [
  { body: ["M50 3 92 39 50 96 8 39Z"], mid: [50, 50] },
  { body: ["M15.8 14H61C61 26 59.5 38 60 47C64 56 73 57.5 80 58.5C89 61 95.5 69 97.5 79L92 90H15.8Z"], mid: [54, 49] },
  { body: ["M37.6 47.6A25.6 25.6 0 1 1 60.6 47.6V60.6H80V72.6H64.5V82H76V96H37.6Z M49 14.6A8.6 8.6 0 1 0 49 31.8A8.6 8.6 0 1 0 49 14.6Z"], mid: [54, 47] },
  { body: ["M22.6 6.5H76.8L93 58H7.4Z", "M43 57.5H57.4V82H70.5L76 92H24L30 82H43Z"], mid: [50, 50] },
  { body: ["M31 84.5 5 57C1 45 2 35 10 30C10.5 19 21 12 33 15C38 5.5 61 5.5 67 15C79 12 89.5 19 90 30C98 35 99 45 95 57L69 84.5 75.5 94H24.5Z"], mid: [50, 50] },
  { body: ["M71 29C97 25 108 38 104 50C100 62 86 70 69 71V59.5C80 58 89 52.5 91 47C92 41 83 38 71 40Z", "M9.5 21V67C9.5 80 22 87.5 41 87.5C60 87.5 72.5 80 72.5 67V21Z", "M9.5 21C9.5 15.5 23 12 41 12C59 12 72.5 15.5 72.5 21C72.5 26.5 59 30 41 30C23 30 9.5 26.5 9.5 21Z"], mid: [57, 49] },
  { body: ["M39 8H62V32L92 80C93 85 91 88 86 88H14C9 88 7 85 8.5 80L39 32Z"], mid: [50, 46] },
];
export const tcMiddle = (o: number) => SHAPES[o]!.mid;

const shine = { stroke: "#fff", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
const line = { stroke: TC_NAVY, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

/** What lies on the shapes: seams, bands and the light on the enamel. */
function details(o: number, fill: string): ReactNode {
  switch (o) {
    case 0:
      return (
        <>
          <path d="M50 3 33 39 50 96 67 39Z" fill="#fff" fillOpacity="0.16" />
          <path d="M8 39 33 39 50 96Z" fill="#000" fillOpacity="0.1" />
          <path d="M10 39H90M50 5 33 39 50 93M50 5 67 39 50 93" {...line} strokeWidth="2.4" />
          <path d="M42 15 22 33" {...shine} strokeWidth="3.2" opacity="0.6" />
        </>
      );
    case 1:
      return (
        <>
          <path d="M16 78.5H97M16 59C26 59.3 33 67 36 77.5" {...line} strokeWidth="3.3" />
          <path d="M24.8 28V55" {...shine} strokeWidth="3.6" opacity="0.62" />
          <path d="M74 64C80 62.5 86 65 89 71" {...shine} strokeWidth="3.8" opacity="0.62" />
          <rect x="10.5" y="4.5" width="53.5" height="14.5" rx="3.2" fill={fill} stroke={TC_NAVY} strokeWidth="3.3" />
        </>
      );
    case 2:
      return (
        <>
          <path d="M31 27A18.5 18.5 0 0 1 43 7.5" {...shine} strokeWidth="4" opacity="0.7" />
          <path d="M44.5 51V88.5" {...shine} strokeWidth="3.8" opacity="0.6" />
        </>
      );
    case 3:
      return (
        <>
          <path d="M33 14 25 52" {...line} strokeWidth="2.9" />
          <path d="M43.5 58.5H57" {...line} strokeWidth="5" />
          <path d="M69 60V72" {...line} strokeWidth="2.6" />
          <circle cx="69" cy="75" r="3.3" fill={fill} stroke={TC_NAVY} strokeWidth="2.4" />
          <rect x="21.5" y="84" width="56" height="10.5" rx="5.25" fill={fill} stroke={TC_NAVY} strokeWidth="3" />
        </>
      );
    case 4:
      return (
        <>
          <path d="M31 84.5H69" {...line} strokeWidth="2.6" />
          <path d="M50 81 17.5 32M50 81 33.5 26.5M50 81V21.5M50 81 67 26.5M50 81 83 32" stroke="#4c5b7a" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        </>
      );
    case 5:
      return (
        <>
          <path d="M12.5 68C23 78 58 78 70 69V66C70 80 58 85.5 41 85.5C24 85.5 12.5 80 12.5 68Z" fill="#30004f" fillOpacity="0.42" />
          <path d="M12 72C22 81 58 82 69 74.5" {...line} strokeWidth="2.9" />
          <ellipse cx="41" cy="21.3" rx="26" ry="5" fill="#25003e" fillOpacity="0.72" stroke={TC_NAVY} strokeWidth="1.9" />
          <path d="M16.5 18.5C22 16.2 32 15.3 41 15.3" {...shine} strokeWidth="3" opacity="0.85" />
          <path d="M18 36V61Q18.5 66 22 68.5" {...shine} strokeWidth="3.4" opacity="0.8" />
          <path d="M24.5 37V46" {...shine} strokeWidth="2.2" opacity="0.5" />
          <path d="M76 38C88 36 95 41 93 47C92 50 90 53 87 55" {...shine} strokeWidth="2.6" opacity="0.66" />
        </>
      );
    default:
      return (
        <>
          <path d="M39 9H62V32L73 50Q61 55 50 50Q38 46 28 49L39 32Z" fill="#fff" fillOpacity="0.16" />
          <path d="M11 78Q50 84 89 78Q91 85 86 85.5H14Q9 85 11 78Z" fill="#5a1200" fillOpacity="0.4" />
          <path d="M27 50Q38 46 50 50Q61 55 74 50" {...line} strokeWidth="2.6" />
          <path d="M44.5 16V33L37 43" {...shine} strokeWidth="2.8" opacity="0.55" />
          <path d="M25 58 17.5 71" {...shine} strokeWidth="3.6" opacity="0.7" />
          <path d="M58 37 63.5 45" {...line} strokeWidth="1.5" opacity="0.6" />
          <rect x="33.5" y="1" width="34" height="11" rx="2.8" fill={fill} stroke={TC_NAVY} strokeWidth="3" />
          <path d="M38 6H50" {...shine} strokeWidth="2.4" opacity="0.6" />
        </>
      );
  }
}

/** One object in colour `c`, in its own 100 x 100 box. `flat` leaves the shadow out. */
export const TcObject = memo(function TcObject({ o, c, id, flat = false }: { o: number; c: number; id: string; flat?: boolean | undefined }) {
  const fill = tcPaint(id, `c${c}`);
  const { body } = SHAPES[o]!;
  return (
    <>
      {flat || o === 5 ? null : (
        <g fill="#04050d" stroke="#04050d" strokeWidth="5" strokeLinejoin="round" fillRule="evenodd">
          <path d={body.join("")} transform="translate(3.2 5.8)" opacity="0.32" />
          <path d={body.join("")} transform="translate(1.6 3)" opacity="0.5" />
        </g>
      )}
      {body.map((d, i) => (
        <g key={i} strokeLinejoin="round" fillRule="evenodd">
          <path d={d} fill={fill} stroke={tcPaint(id, "gold")} strokeWidth="5.2" />
          <path d={d} fill="none" stroke={TC_NAVY} strokeWidth="2.9" />
        </g>
      ))}
      {details(o, tcPaint(id, `d${c}`))}
    </>
  );
});

/** An object with its middle on (x, y): `size` units to its 100, turned by `turn` degrees. */
export function TcPlaced({ o, c, x, y, size, turn = 0, id, flat }: { o: number; c: number; x: number; y: number; size: number; turn?: number; id: string; flat?: boolean | undefined }) {
  const [mx, my] = tcMiddle(o);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)}) scale(${(size / 100).toFixed(4)}) translate(${-mx} ${-my})`}>
      <TcObject o={o} c={c} id={id} flat={flat} />
    </g>
  );
}
