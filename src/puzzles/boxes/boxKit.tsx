/**
 * Small helpers shared by the Action games' performance boxes (December 2026): the object's arrival, a text that shrinks to
 * its room instead of being cut, and the seven-segment figures. Never a look of its own: every game draws its own object.
 */
import { useEffect, useRef, type CSSProperties, type RefObject } from "react";

/** Plays an object's arrival once as it mounts (nothing under reduced motion: it is simply there). */
export function useArrival<T extends Element>(still: boolean, frames: Keyframe[], options: KeyframeAnimationOptions): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    if (still) return;
    const run = ref.current?.animate?.(frames, { fill: "backwards", ...options });
    return () => run?.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

/** An SVG text at `size` px, squeezed to `max` px wide when its words need more (12 px is the smallest a box uses). */
export function FitText({ x, y, size, max, children, style, anchor = "middle" }: { x: number; y: number; size: number; max: number; children: string; style?: CSSProperties; anchor?: "start" | "middle" | "end" }) {
  const ref = useRef<SVGTextElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const fit = () => {
      node.removeAttribute("textLength");
      node.removeAttribute("lengthAdjust");
      let s = size;
      node.style.fontSize = `${s}px`;
      while (node.getComputedTextLength() > max && s > 12) {
        s -= 0.5;
        node.style.fontSize = `${s}px`;
      }
      if (node.getComputedTextLength() > max) {
        node.setAttribute("textLength", String(max));
        node.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
  }, [children, size, max]);
  return (
    <text ref={ref} x={x} y={y} textAnchor={anchor} style={{ fontFamily: "Archivo, system-ui, sans-serif", fontWeight: 700, fontSize: size, ...style }}>
      {children}
    </text>
  );
}

/** A figure as whole digits, or null while there is none ("Scoring…", "Score pending"). */
export function digitsOf(text: string): string | null {
  return /^\d{1,3}$/.test(text.trim()) ? text.trim() : null;
}

/** A result line as one row, or two where it is long (split at the space nearest its middle). */
export function twoRows(text: string, over = 18): string[] {
  if (text.length <= over) return [text];
  const spaces = [...text].flatMap((c, i) => (c === " " ? [i] : []));
  if (!spaces.length) return [text];
  const mid = text.length / 2;
  const at = spaces.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a));
  return [text.slice(0, at), text.slice(at + 1)];
}
