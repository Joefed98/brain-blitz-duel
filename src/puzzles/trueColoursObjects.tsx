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
            <radialGradient key={k} id={`${id}${k}${i}`} {...(k === "c" ? { gradientUnits: "userSpaceOnUse", cx: 36, cy: 21, r: 75 } : { cx: "0.36", cy: "0.1", r: "0.95" })}>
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
      <linearGradient id={`${id}mouth`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1c0030" stopOpacity="0.9" />
        <stop offset="0.45" stopColor="#25003e" stopOpacity="0.76" />
        <stop offset="1" stopColor="#25003e" stopOpacity="0.5" />
      </linearGradient>
      <radialGradient id={`${id}side`} cx="0.26" cy="0.06" r="1.05">
        <stop offset="0" stopColor="#fff" stopOpacity="0.36" />
        <stop offset="0.34" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.52" stopColor="#25003e" stopOpacity="0" />
        <stop offset="1" stopColor="#25003e" stopOpacity="0.42" />
      </radialGradient>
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
  { body: ["M39.2 45.4A24.7 24.7 0 1 1 62.2 45.4V60.4H79.4V72.8H64V81.8H75.6V96H39.2Z M51.2 14.2A8.8 8.8 0 1 0 51.2 31.8A8.8 8.8 0 1 0 51.2 14.2Z"], mid: [54, 47] },
  { body: ["M22.6 6.5H76.8L93 58H7.4Z", "M42 57.5H58.4V82H70.5L76 92H24L30 82H42Z"], mid: [50, 50] },
  { body: ["M31 84.5 5 57C1 45 2 35 10 30C10.5 19 21 12 33 15C38 5.5 61 5.5 67 15C79 12 89.5 19 90 30C98 35 99 45 95 57L69 84.5 75.5 94H24.5Z"], mid: [50, 50] },
  { body: ["M71 24C95 20 105.5 34 101.5 47.5C97.5 60 85 68.5 68.5 69.5V60C78.5 58.5 88.5 51 90 44C90.3 36.5 82 32.5 71 33.3Z", "M9.5 21L11.5 65C11.8 78 23 85 41 85C59 85 70.2 78 70.5 65L72.5 21Z", "M9.5 21C9.5 15.5 23 12 41 12C59 12 72.5 15.5 72.5 20.6C72.5 25.6 59 28.7 41 28.7C23 28.7 9.5 26 9.5 21Z"], mid: [53.6, 46.3] },
  { body: ["M39 8H62V32L92 80C93 85 91 88 86 88H14C9 88 7 85 8.5 80L39 32Z"], mid: [50, 46] },
];
export const tcMiddle = (o: number) => SHAPES[o]!.mid;

const shine = { stroke: "#fff", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
const line = { stroke: TC_NAVY, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };

/** What lies on the shapes: seams, bands and the light on the enamel. */
function details(o: number, fill: string, mouth: string, side: string): ReactNode {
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
          <rect x="11.6" y="4.8" width="51.4" height="12.8" rx="2.8" fill="none" stroke="#c98a3c" strokeWidth="3.6" />
          <rect x="11.6" y="4.8" width="51.4" height="12.8" rx="2.8" fill={fill} stroke={TC_NAVY} strokeWidth="2.7" />
        </>
      );
    case 2:
      return (
        <>
          <path d="M32.4 26.8A18 18 0 0 1 44 7.4" {...shine} strokeWidth="3.5" opacity="0.7" />
          <path d="M45.6 52V89" {...shine} strokeWidth="3.3" opacity="0.6" />
        </>
      );
    case 3:
      return (
        <>
          <path d="M34 11.5 25 52" {...line} strokeWidth="2.6" />
          <path d="M43 58.4H57.4" {...line} strokeWidth="3.6" />
          <path d="M69 60V72" {...line} strokeWidth="2.6" />
          <circle cx="69" cy="75" r="3.3" fill={fill} stroke={TC_NAVY} strokeWidth="2.4" />
          <rect x="21.5" y="83.6" width="56.6" height="11" rx="5.5" fill={fill} stroke={TC_NAVY} strokeWidth="2.6" />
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
          <path d="M12.9 27.5L13.5 65C13.8 77 24 82.8 41 82.8C58 82.8 68.2 77 68.5 65L70.4 26.5C60 31 24 31.4 12.9 27.5Z" fill={side} />
          <path d="M13.5 65C23 75 58 75.5 68.5 66.5V65C68.2 77 58 82.8 41 82.8C24 82.8 13.8 77 13.5 65Z" fill="#30004f" fillOpacity="0.42" />
          <path d="M13.8 70C23 78.5 58 79.5 68.2 72.5" {...line} strokeWidth="2.3" />
          <ellipse cx="41" cy="20.2" rx="25.8" ry="4.9" fill={mouth} stroke={TC_NAVY} strokeWidth="1.7" />
          <path d="M16.5 17.6C22 15.3 32 14.4 41 14.4" {...shine} strokeWidth="2.9" opacity="0.82" />
          <path d="M18 32.5V57Q18.5 62 22 64.5" {...shine} strokeWidth="3" opacity="0.8" />
          <path d="M24.5 33.5V42.5" {...shine} strokeWidth="1.7" opacity="0.5" />
          <path d="M75.5 31.6C86 30.4 93.5 35 92.3 41C91.8 43.5 91 45.5 89 47.5" {...shine} strokeWidth="2.4" opacity="0.66" />
        </>
      );
    default:
      return (
        <>
          <path d="M39 9H62V32L73 50Q61 55 50 50Q38 46 28 49L39 32Z" fill="#fff" fillOpacity="0.06" />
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
          <path d={body.join("")} transform="translate(3.4 6.4)" opacity="0.38" />
          <path d={body.join("")} transform="translate(1.6 3)" opacity="0.5" />
        </g>
      )}
      {body.map((d, i) => (
        <g key={i} strokeLinejoin="round" fillRule="evenodd">
          <path d={d} fill={fill} stroke={tcPaint(id, "gold")} strokeWidth={4.4} />
          <path d={d} fill="none" stroke={TC_NAVY} strokeWidth={o === 5 ? 2 : 2.2} />
        </g>
      ))}
      {details(o, tcPaint(id, `d${c}`), tcPaint(id, "mouth"), tcPaint(id, "side"))}
    </>
  );
});

/** The same object as a gilt piece with a thick edge under it: how the finish throws and locks them. */
const TcPiece = memo(function TcPiece({ o, c, id }: { o: number; c: number; id: string }) {
  const { body } = SHAPES[o]!;
  const whole = body.join("");
  return (
    <>
      <g fill="#04050d" stroke="#04050d" strokeLinejoin="round" fillRule="evenodd">
        <path d={whole} transform="translate(1.5 11)" strokeWidth="9" opacity="0.2" />
        <path d={whole} transform="translate(1 8.5)" strokeWidth="6" opacity="0.3" />
      </g>
      <g stroke="#4a2d1c" fill="#4a2d1c" strokeWidth="5.6" strokeLinejoin="round" fillRule="evenodd">
        <path d={whole} transform="translate(0 5)" />
        <path d={whole} transform="translate(0 2.6)" stroke="#a87c48" />
      </g>
      {body.map((d, i) => (
        <g key={i} strokeLinejoin="round" fillRule="evenodd">
          <path d={d} fill={tcPaint(id, `c${c}`)} stroke="#5d3a20" strokeWidth="6" />
          <path d={d} fill="none" stroke="#dcae66" strokeWidth="3.8" />
          <path d={d} fill="none" stroke={TC_NAVY} strokeWidth="1.5" />
        </g>
      ))}
      {details(o, tcPaint(id, `d${c}`), tcPaint(id, "mouth"), tcPaint(id, "side"))}
    </>
  );
});

/** An object with its middle on (x, y): `size` units to its 100, turned by `turn` degrees. */
export function TcPlaced({ o, c, x, y, size, turn = 0, id, flat, gilt }: { o: number; c: number; x: number; y: number; size: number; turn?: number; id: string; flat?: boolean | undefined; gilt?: boolean }) {
  const [mx, my] = tcMiddle(o);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)}) scale(${(size / 100).toFixed(4)}) translate(${-mx} ${-my})`}>
      {gilt ? <TcPiece o={o} c={c} id={id} /> : <TcObject o={o} c={c} id={id} flat={flat} />}
    </g>
  );
}
