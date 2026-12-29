/**
 * The frame the five Joulz performance boxes are drawn in (docs/build-dec-2026/README.md "The performance box"): one canvas
 * for the object, painted by the game's own renderer, with the words as real text over it. Every figure is
 * `usePerformanceBox()`'s; nothing here works one out. The canvas stops redrawing once everything has landed.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { usePerformanceBox, type BoxPart, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import type { JoulzBoxFrame } from "@/lib/arcade/joulzBox.renderer";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";

/** The signed boxes are centred between the header and the screen's foot; the host's play area stops 16 px above it. */
const DROP = 8;

/** How long an arriving box takes to light, and to settle once its count has landed. */
const ARRIVE_MS = 1100;
const SETTLE_MS = 170;

function frameOf(box: PerformanceBox, t: number, lit: number): JoulzBoxFrame {
  const { shown, value } = box.score;
  const done = value !== null && shown === value;
  return {
    t,
    score: shown,
    k: value === null || shown === null ? 0 : value > 0 ? Math.min(1, shown / value) : 1,
    done,
    lit,
    win: box.outcome.result === "win",
    parts: box.parts.map((p) => (p.shown === null ? 0 : p.max ? Math.min(1, p.shown / p.max) : p.shown > 0 ? 1 : 0)),
  };
}

interface Props {
  /** The game's id (what the shared checks and the compare tool find the box by). */
  game: string;
  width: number;
  height: number;
  paint: (c: CanvasRenderingContext2D, frame: JoulzBoxFrame) => void;
  /** The object's size against its own, about its middle (The Reactor's is signed smaller on a short screen). */
  scale?: number;
  /** The words, given the box and whether its count has landed. */
  children: (box: PerformanceBox, done: boolean) => ReactNode;
}

export function JoulzBox({ game, width, height, paint, scale = 1, children }: Props) {
  const box = usePerformanceBox();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const latest = useRef(box);
  latest.current = box;
  const painter = useRef(paint);
  painter.current = paint;
  const arrived = useRef<number | null>(null);
  const landed = useRef<number | null>(null);
  const done = box.score.value !== null && box.score.shown === box.score.value;
  const [, setReady] = useState(false);

  useEffect(() => {
    const node = canvas.current;
    const c = node?.getContext("2d");
    if (!node || !c) return;
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(height * ratio);
    let raf = 0;
    const draw = (now: number) => {
      arrived.current ??= now;
      const at = latest.current;
      const settled = at.score.value !== null && at.score.shown === at.score.value;
      if (settled) landed.current ??= now;
      const t = at.still ? 1e6 : now - arrived.current;
      const lit = !settled ? 0 : at.still ? 1 : Math.min(1, (now - (landed.current ?? now)) / SETTLE_MS);
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, width, height);
      painter.current(c, frameOf(at, t, lit));
      if (!at.still && (t < ARRIVE_MS || !settled || lit < 1)) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    setReady(true);
    return () => cancelAnimationFrame(raf);
    // Drawn again when the count lands or the still flag changes; a running count redraws itself.
  }, [width, height, done, box.still]);

  return (
    <div data-performance-box={game} role="group" aria-label="Your result" className="relative" style={{ width, height, top: DROP, ...(scale === 1 ? {} : { transform: `scale(${scale})` }) }}>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 block" style={{ width, height }} />
      {children(box, done)}
    </div>
  );
}

/** Words centred on a point of the object. */
export function BoxWords({ x, y, width, size, weight = 700, stretch = 100, colour, align = "center", hidden = false, children }: {
  x: number;
  y: number;
  width: number;
  size: number;
  weight?: number;
  /** Archivo's width, per cent. */
  stretch?: number;
  colour: string;
  align?: CSSProperties["textAlign"];
  hidden?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className="absolute block whitespace-nowrap tabular-nums"
      style={{ left: x - width / 2, top: y, width, fontSize: size, fontWeight: weight, fontStretch: `${stretch}%`, lineHeight: 1, transform: "translateY(-50%)", color: colour, textAlign: align, opacity: hidden ? 0 : 1 }}
    >
      {children}
    </span>
  );
}

/** The score, for a readout the canvas draws digit by digit: heard, not seen; its waiting words are shown. */
export function BoxScore({ box, x, y, width, colour }: { box: PerformanceBox; x: number; y: number; width: number; colour: string }) {
  if (box.score.shown !== null && !box.score.pending) return <strong className="sr-only">{box.score.text}</strong>;
  return (
    <strong
      className="absolute flex items-center justify-center text-center"
      style={{ left: x - width / 2, top: y, width, height: 40, transform: "translateY(-50%)", color: colour, fontSize: 15, lineHeight: 1.15, fontWeight: 700 }}
    >
      {box.score.text}
    </strong>
  );
}

/** The result line: at its size when it fits, smaller down to 12 px, then in narrower letters, then on two lines. Never cut. */
export function BoxLine({ box, x, y, width, size = 14.5, colour, lit }: { box: PerformanceBox; x: number; y: number; width: number; size?: number; colour: string; lit: boolean }) {
  // Archivo's bold runs a little over half its size a letter.
  const fits = width / Math.max(1, box.line.length * 0.545);
  const font = Math.max(12, Math.min(size, fits));
  const stretch = Math.max(82, Math.min(100, (fits / 12) * 100));
  return (
    <p
      className="absolute flex items-center justify-center text-center transition-opacity duration-150 motion-reduce:transition-none"
      style={{ left: x - width / 2, top: y, width, height: 34, transform: "translateY(-50%)", color: colour, fontSize: font, fontStretch: `${stretch}%`, lineHeight: 1.15, fontWeight: 700, opacity: lit ? 1 : 0 }}
    >
      {box.line}
    </p>
  );
}

/** The one button, laid over the plate the canvas draws. It works from the moment the box arrives. */
export function BoxButton({ box, x, y, width, height, size = 16, colour, lit }: { box: PerformanceBox; x: number; y: number; width: number; height: number; size?: number; colour: string; lit: boolean }) {
  return (
    <button
      type="button"
      onClick={box.button.onPress}
      className="absolute flex items-center justify-center whitespace-nowrap rounded-xl transition-transform active:scale-95 motion-reduce:transition-none"
      style={{ left: x, top: y, width, height, color: colour, fontSize: size, fontWeight: 900, background: "transparent" }}
    >
      <span className="transition-opacity duration-150 motion-reduce:transition-none" style={{ opacity: lit ? 1 : 0.35 }}>{box.button.label}</span>
    </button>
  );
}

/** The signed boxes' shorter words for a stored part. Words only: the part and its figure stay the stored ones. */
const SIGNED_NAMES: Record<string, string> = {
  Survived: "Survival",
  "Sparks retained": "Sparks kept",
  "Deep capture chains": "Deep chains",
  "Electricity generated": "Electricity",
  "Systems maintained": "Systems in range",
  Emergencies: "Alarms cleared",
  "No meltdown": "Survival",
};
export const partName = (part: Pick<BoxPart, "name">): string => SIGNED_NAMES[part.name] ?? part.name;
/** A part's figure as it shows now, or nothing while the score has not arrived. */
export const partFigure = (part: BoxPart | undefined): string => (part && part.shown !== null ? String(part.shown) : "");
/** What a part says: its figure, or a stored fact in words ("53 s of 120") at a size its place can hold. */
export const partSays = (part: BoxPart, size: number, words = 14): { text: string; size: number; hidden: boolean } =>
  part.shown !== null ? { text: String(part.shown), size, hidden: false } : { text: part.text, size: Math.min(size, words), hidden: part.text === "" };
