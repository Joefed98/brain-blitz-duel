import { useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { flushSync } from "react-dom";

import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import type { SceneEnd } from "./sceneEnd";
import { PlayCount } from "@/components/frame/Placement";
import "@/polish-word/word-scene.css";

/**
 * The December 2026 word look (Slider, Strikeout, Swapword, Interlock, Forage; docs/build-dec-2026): the signed pictures
 * place every piece by itself, edge to edge under the header, so the scene fills the play area and hands its own size to
 * the game, which places its board, count and buttons from it. Display only: a stage's input, answers and timings are its
 * own. Only today's deals (wordPlay/stamps.ts) draw it; every older stamp keeps its own layout.
 */
export interface SceneBox {
  /** The scene in px: the play area's width, and its height under the header (safe area already out of it). */
  w: number;
  h: number;
}

/** An Easy level deal: its board keeps square cells on the ground, never stretched (the rule for Easy boards). */
export const easyDeal = (puzzle: unknown): boolean => (puzzle as { level?: string }).level === "easy";

/** Wider than any phone the scene stops growing and sits in the middle. */
const MAX_W = 460;
const START: SceneBox = { w: 390, h: 792 };

export function WordScene({ game, children, rootRef, style, attrs }: {
  game: string;
  children: (box: SceneBox) => ReactNode;
  rootRef?: Ref<HTMLDivElement>;
  style?: CSSProperties;
  attrs?: Record<`data-${string}`, string | undefined>;
}) {
  const own = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<SceneBox>(START);
  useBeforePaint(() => {
    const node = own.current;
    if (!node) return;
    const measure = () => {
      const w = Math.min(MAX_W, node.clientWidth);
      const h = node.clientHeight;
      if (w > 0 && h > 0) setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    measure();
    // Placed in the frame that resized it (the window's event comes before the observer's): a queued update could leave one
    // frame at the old size on a slow phone.
    const now = () => flushSync(measure);
    const observer = new ResizeObserver(now);
    observer.observe(node);
    window.addEventListener("resize", now);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", now);
    };
  }, []);
  return (
    <div
      ref={(node) => {
        own.current = node;
        if (typeof rootRef === "function") rootRef(node);
        else if (rootRef) rootRef.current = node;
      }}
      data-word-scene={game}
      data-stage-column=""
      className="word-scene"
      style={style}
      {...attrs}
    >
      <div className="word-scene-inner" style={{ width: box.w }}>{children(box)}</div>
    </div>
  );
}

/** Between the two signed sizes (375×667 gives 615 under the header, 390×844 gives 792), and on past them. */
export const between = (h: number, short: number, tall: number) => short + ((h - 615) * (tall - short)) / 177;

/** Straight between two values as a level's side goes from the Easy picture's to the Expert picture's. */
export const byLevel = (n: number, easyN: number, expertN: number, easy: number, expert: number) =>
  easy + ((Math.min(expertN, Math.max(easyN, n)) - easyN) * (expert - easy)) / (expertN - easyN);

/** Absolute placement inside a scene. */
export const at = (x: number, y: number, w: number, h: number): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h });

/** One figure of the count row. */
export interface CountItem {
  id: string;
  label: string;
  icon?: ReactNode;
  value: ReactNode;
  warn?: boolean;
}

/**
 * The shared count (components/frame/Placement.tsx PlayCount) on this game's signed marks: its strip is the play space's
 * top 36 px, and `y` is where the picture has the figures' middle.
 */
export function SceneCount({ items, y, className = "", end, rowRef }: { items: readonly CountItem[]; y: number; className?: string; end?: SceneEnd | null; rowRef?: Ref<HTMLDivElement> | undefined }) {
  return (
    <PlayCount size="large"><div ref={rowRef} data-scene-count="" data-count-end={end?.result} className={`scene-count ${className}`} style={{ top: y }}>
      {items.map((item) => (
        <span key={item.id} data-count={item.id} data-warn={item.warn ? "" : undefined} className="scene-count-item">
          <span className="sr-only">{item.label} </span>
          {item.icon ? <span aria-hidden="true" className="scene-count-icon">{item.icon}</span> : null}
          <span className="scene-count-value">{item.value}</span>
        </span>
      ))}
    </div></PlayCount>
  );
}
