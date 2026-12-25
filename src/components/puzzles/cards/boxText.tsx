/**
 * Text and timing the five Cards & Board performance boxes share (24 Dec 2026). Never a look: each box is its own object.
 * Text shrinks to its place and is never cut; 12 px is the floor, then it takes the lines it is given.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

let ruler: CanvasRenderingContext2D | null = null;
function widthOf(text: string, weight: number, stretch: number): number {
  if (typeof document === "undefined") return text.length * 0.56;
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return text.length * 0.56;
  ruler.font = `${weight} 100px Archivo, system-ui, sans-serif`;
  return (ruler.measureText(text).width / 100) * (stretch > 100 ? 1 + (stretch - 100) * 0.009 : 1);
}

/** Splits a label over two lines at the space nearest its middle when one line would not hold it at `size`. */
function linesFor(
  text: string,
  max: number,
  size: number,
  weight: number,
  twoLines: boolean,
): string[] {
  if (!twoLines || widthOf(text, weight, 100) * size <= max || !text.includes(" ")) return [text];
  let best = -1;
  for (let i = text.indexOf(" "); i >= 0; i = text.indexOf(" ", i + 1))
    if (best < 0 || Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2)) best = i;
  return [text.slice(0, best), text.slice(best + 1)];
}

interface FitProps {
  x: number;
  y: number;
  /** The widest a line may be, and the size it starts at. */
  max: number;
  size: number;
  text: string;
  fill: string;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  stretch?: number;
  twoLines?: boolean;
  style?: CSSProperties;
}

/** One or two lines of SVG text centred on `y`, sized to fit `max`. */
export function FitText({
  x,
  y,
  max,
  size,
  text,
  fill,
  anchor = "middle",
  weight = 800,
  stretch = 100,
  twoLines = false,
  style,
}: FitProps) {
  // Measured again once Archivo has loaded.
  const [, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    void document.fonts?.ready.then(() => on && setReady(true));
    return () => {
      on = false;
    };
  }, []);
  const lines = linesFor(text, max, size, weight, twoLines);
  const widest = Math.max(0.01, ...lines.map((l) => widthOf(l, weight, stretch)));
  const px = Math.max(12, Math.min(size, max / widest));
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      fill={fill}
      fontFamily="Archivo, system-ui, sans-serif"
      fontWeight={weight}
      fontSize={px}
      style={{ fontStretch: `${stretch}%`, ...style }}
    >
      {lines.map((l, i) => (
        <tspan key={i} x={x} dy={i === 0 ? `${0.36 - (lines.length - 1) * 0.56}em` : "1.12em"}>
          {l}
        </tspan>
      ))}
    </text>
  );
}

/** False for the box's first frame, then true: what its opening transition runs on. Reduced motion starts open. */
export function useOpened(still: boolean): boolean {
  const [open, setOpen] = useState(still);
  useEffect(() => {
    if (still) {
      setOpen(true);
      return;
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
    return () => cancelAnimationFrame(id);
  }, [still]);
  return open;
}

/** An opening movement: `from` until open, then `to`, eased with a little weight. `delay` and `ms` in milliseconds. */
export function opening(
  open: boolean,
  still: boolean,
  from: string,
  to: string,
  ms = 520,
  delay = 0,
): CSSProperties {
  return {
    transform: open ? to : from,
    transition: still ? "none" : `transform ${ms}ms cubic-bezier(0.2, 0.9, 0.25, 1.12) ${delay}ms`,
  };
}

/** What the signed box pictures lay over the finished table: measured off all ten, the same in each. */
const SHADE = "rgba(2,10,24,0.42)";

interface BoxFrameProps {
  w: number;
  h: number;
  /** Its widest, in px, and as a share of the screen's height on a short phone. */
  tall?: number;
  /** The drawn button's place in the drawing: a real button lies over it. */
  button: {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    onPress: () => void;
    onHeld?: (held: boolean) => void;
  };
  children: ReactNode;
}

/** The object as one drawing, never wider than its host, with a real button (44 px at least) over its drawn one. */
export function BoxFrame({ w, h, tall = 47.5, button, children }: BoxFrameProps) {
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const release = () => button.onHeld?.(false);
  const { still } = usePerformanceBox();
  const open = useOpened(still);
  return (
    <>
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          background: SHADE,
          opacity: open ? 1 : 0,
          transition: still ? "none" : "opacity 320ms ease-out",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "relative",
          // Its host centres it under the header; the signed pictures centre it on the whole screen.
          top: -26,
          width: `min(100%, ${w}px, ${tall}dvh)`,
          aspectRatio: `${w} / ${h}`,
          margin: "0 auto",
        }}
      >
        <svg
          viewBox={`0 0 ${w} ${h}`}
          width="100%"
          height="100%"
          style={{ display: "block", overflow: "visible" }}
        >
          {children}
        </svg>
        <button
          type="button"
          aria-label={button.label}
          onClick={button.onPress}
          onPointerDown={() => button.onHeld?.(true)}
          onPointerUp={release}
          onPointerLeave={release}
          onPointerCancel={release}
          style={{
            position: "absolute",
            left: pct(button.x, w),
            top: pct(button.y, h),
            width: pct(button.w, w),
            height: pct(button.h, h),
            minHeight: 44,
            background: "transparent",
            border: 0,
            borderRadius: 10,
            cursor: "pointer",
          }}
        />
      </div>
    </>
  );
}
