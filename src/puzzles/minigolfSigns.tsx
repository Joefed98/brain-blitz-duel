/**
 * Crazy Golf's controls (the signed look, December 2026): Putt and Chip as a pair of fairground signs standing in the
 * play area's bottom corners, the chosen one switched on, and the round map button in its top right corner. They are the
 * stage's own overlay: it lies over the world box, so they are placed from the box's place in the arena slot.
 */
import { useId, useLayoutEffect, useRef } from "react";

import { MG5_MAP_CSS, MG5_SIGN_CSS, MG_PRESENT } from "@/lib/arcade/minigolfV5.renderer";

export type GolfShot = "putt" | "chip";

/** The sign's plate, and its bulbs evenly round it (both from the mockup's own drawing). */
const PLATE = "M9 52.5Q1.5 52.5 1.5 45V23Q1.5 15.5 9 14.5Q24 12.5 29 5.5Q33 1.5 40 1.5T51 5.5Q56 12.5 71 14.5Q78.5 15.5 78.5 23V45Q78.5 52.5 71 52.5Z";
const BULBS: readonly (readonly [number, number])[] = [
  [11.6, 49.4], [4.9, 44.6], [4.8, 35.7], [4.8, 26.7], [6.7, 18.2], [15.5, 15.6], [24.3, 12.8], [31.4, 7.1], [40.3, 4.8], [49.1, 7.5], [56.3, 13],
  [65.2, 15.7], [73.7, 18.7], [75.2, 27.3], [75.2, 36.3], [75, 45.2], [67.7, 49.4], [58.4, 49.4], [49, 49.4], [39.7, 49.4], [30.3, 49.4], [21, 49.4],
];

/** How far a lit sign's glow reaches (px): its own box holds the glow, taking no more room and no more touches than the sign. */
const GLOW = 20;

function Sign({ word, on }: { word: string; on: boolean }) {
  const id = useId();
  const face = on ? ["#fff3cf", "#ffd777", "#f3ab3c"] : ["#2b3a78", "#18234f", "#0e1637"];
  return (
    <svg
      width={MG5_SIGN_CSS.w}
      height={MG5_SIGN_CSS.h}
      viewBox="0 0 80 54"
      aria-hidden="true"
      style={{ display: "block", overflow: "visible", boxSizing: "content-box", maxWidth: "none", padding: GLOW, margin: -GLOW, pointerEvents: "none", filter: `drop-shadow(0 3px 4px rgb(6 8 20 / .5))${on ? " drop-shadow(0 0 9px rgb(255 190 90 / .6))" : ""}` }}
    >
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1">
          {face.map((c, i) => (
            <stop key={c} offset={[0, 0.55, 1][i]} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2=".25" y2="1">
          {["#fbe3a4", "#cf9336", "#8d5a1c", "#d9a24a", "#7a4c17"].map((c, i) => (
            <stop key={c} offset={[0, 0.3, 0.55, 0.8, 1][i]} stopColor={c} />
          ))}
        </linearGradient>
        <radialGradient id={`${id}h`}>
          <stop stopColor="#fff1c0" stopOpacity=".95" />
          <stop offset=".45" stopColor="#ffc759" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffb23a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={PLATE} fill="#8e1f34" stroke={`url(#${id}g)`} strokeWidth="2.2" />
      <path d={PLATE} transform="translate(40 28) scale(.8 .72) translate(-40 -28)" fill={`url(#${id}f)`} stroke={`url(#${id}g)`} strokeWidth="1.4" />
      {BULBS.map(([x, y]) =>
        on ? (
          <g key={`${x},${y}`}>
            <circle cx={x} cy={y} r="4.2" fill={`url(#${id}h)`} />
            <circle cx={x} cy={y} r="1.9" fill="#fffbe9" />
          </g>
        ) : (
          <g key={`${x},${y}`}>
            <circle cx={x} cy={y} r="1.9" fill="#6d5a4c" />
            <circle cx={x - 0.5} cy={y - 0.6} r=".6" fill="#c9b59a" />
          </g>
        ),
      )}
      <text x="40" y="37.5" textAnchor="middle" style={{ fontFamily: "var(--jz-font)" }} fontWeight="800" fontSize="17" fill={on ? "#14204c" : "#d9d3cc"}>
        {word}
      </text>
    </svg>
  );
}

/**
 * `signs`: false on the turned landscape board, whose switch stands outside the rotor. The signs and the button are shown
 * and hidden by the renderer (MG_PRESENT.shotEl, mapEl) as the state asks, never by a render a frame.
 */
export function GolfControls({ shot, onShot, mapOpen, onMap }: { shot: GolfShot; onShot: (v: GolfShot) => void; mapOpen: boolean; onMap: (open: boolean) => void }) {
  const root = useRef<HTMLDivElement | null>(null);
  // The overlay's box is the world's; the signs stand in the corners of the whole slot round it.
  useLayoutEffect(() => {
    const el = root.current;
    const box = el?.parentElement;
    const slot = el?.closest<HTMLElement>("[data-arena-slot]");
    if (!el || !box || !slot) return;
    const place = () => {
      const a = box.getBoundingClientRect();
      const s = slot.getBoundingClientRect();
      const inset = [s.top - a.top, a.right - s.right, a.bottom - s.bottom, s.left - a.left];
      el.style.inset = inset.map((v) => `${Math.round(v)}px`).join(" ");
    };
    place();
    const seen = new ResizeObserver(place);
    seen.observe(slot);
    seen.observe(box);
    return () => seen.disconnect();
  }, []);
  const sign = (v: GolfShot, word: string, side: "left" | "right") => (
    <button
      type="button"
      role="radio"
      aria-checked={shot === v}
      aria-label={word}
      data-shot={v}
      onClick={() => onShot(v)}
      className="pointer-events-auto absolute"
      style={{ [side]: MG5_SIGN_CSS.side, bottom: MG5_SIGN_CSS.bottom, padding: 0, border: 0, background: "none", touchAction: "manipulation" }}
    >
      <Sign word={word} on={shot === v} />
    </button>
  );
  return (
    <div ref={root} className="pointer-events-none absolute inset-0">
      <div ref={(el) => void (MG_PRESENT.shotEl = el)} data-game-controls="shot" role="radiogroup" aria-label="Shot">
        {sign("putt", "Putt", "left")}
        {sign("chip", "Chip", "right")}
      </div>
      <button
        ref={(el) => void (MG_PRESENT.mapEl = el)}
        type="button"
        data-golf-map={mapOpen ? "open" : ""}
        aria-label="Map"
        aria-pressed={mapOpen}
        onClick={() => onMap(!mapOpen)}
        className="pointer-events-auto absolute flex items-center justify-center"
        style={{
          visibility: "hidden",
          top: MG5_MAP_CSS.top,
          right: MG5_MAP_CSS.right,
          width: MG5_MAP_CSS.size,
          height: MG5_MAP_CSS.size,
          padding: 0,
          borderRadius: "50%",
          border: 0,
          background: mapOpen ? "linear-gradient(180deg, #fff, #dce5f6)" : "linear-gradient(180deg, rgb(24 36 70 / .78), rgb(13 20 42 / .82))",
          boxShadow: mapOpen ? "inset 0 -2px 0 rgb(90 110 160 / .35), 0 3px 12px rgb(0 0 0 / .4)" : "inset 0 1px 0 rgb(238 242 255 / .13), inset 0 0 0 1px rgb(238 242 255 / .09), 0 3px 10px rgb(0 0 0 / .35)",
          touchAction: "manipulation",
        }}
      >
        {mapOpen ? (
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="#06080f" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
            <path d="M3 3l12 12M15 3L3 15" />
          </svg>
        ) : (
          <svg width="32" height="32" viewBox="1 1 24 24" fill="none" aria-hidden="true">
            <path d="M8.2 23.2C5 21.6 5.6 17 8 14.6s2.2-4.2 2-7C9.8 4.4 12.5 2.3 16 2.8s5.4 4 4.6 7.2-3.6 4-4.2 7-1.6 5.4-4.2 6.3c-1.4.5-2.8.4-4-.1Z" fill="#4fae52" />
            <path d="M15.2 11.500V4.200l5.600 2.100-5.600 2.200" stroke="#fff" strokeWidth="1.7" strokeLinejoin="round" fill="#ffc531" />
            <circle cx="10" cy="19.4" r="1.9" fill="#fff" />
          </svg>
        )}
      </button>
    </div>
  );
}
