import { useEffect, useRef, useState } from "react";

import { Arc } from "@/design/motifs";
import { onComboMoment, type ComboMoment } from "@/lib/feel/combo";
import { feelLive } from "@/lib/feel/live";
import { CRACKLE_FROM_LEVEL } from "@/lib/feel/milestones";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The combo's look on the effects layer (lane C, PR C2, Joe's decisions of 29 Nov 2026; presentation only). Mounted by
 * FxLayer, drawn over the live round's play area (`[data-game-stage] [data-game-arena]`), never over the header, the
 * score or the thumb row, pointer-events none, and only on a live board (lib/feel/live.ts):
 *
 *  - the frame charges up: the play area's edges glow faint cyan from the first milestone, stronger at the second,
 *    and from CRACKLE_FROM_LEVEL crackle with the bolt motif's arcs; a broken combo drains it with a quick fizz;
 *  - a milestone callout: the milestone's word (lib/feel/milestones.ts) bursts across the upper part of the play area
 *    for about half a second, see-through.
 *
 * Reduced motion: the glow steps (its opacity jumps, no flicker), no arcs, the drain a plain fade and the callout a plain
 * fade in and out. Reduced effects (a slow phone, the battery saver): no arcs, a callout without the overshoot.
 */

/** How long a callout lasts, ms. */
export const CALLOUT_MS = 560;
/** The drain's fizz, ms. */
export const DRAIN_MS = 360;
/** The arcs re-strike this often while the frame crackles, ms. */
export const CRACKLE_MS = 420;
/** The callout's centre: this share down the play area, but never nearer its top than CALLOUT_TOP_MIN px (the score). */
export const CALLOUT_AT = 0.16;
export const CALLOUT_TOP_MIN = 64;

type Box = { x: number; y: number; w: number; h: number };

function arenaBox(layer: HTMLElement | null): Box | null {
  if (!layer) return null;
  const stage = document.querySelector("[data-game-stage]");
  if (!feelLive(stage)) return null;
  const arena = stage?.querySelector<HTMLElement>("[data-game-arena]");
  if (!arena) return null;
  const a = arena.getBoundingClientRect();
  const l = layer.getBoundingClientRect();
  if (a.width < 40 || a.height < 40) return null;
  return { x: a.left - l.left, y: a.top - l.top, w: a.width, h: a.height };
}

/** Archivo 900 italic's capitals, a letter's width in ems (measured), and the burst's widest scale. */
export const CALLOUT_EM_PER_LETTER = 0.8;
export const CALLOUT_PEAK_SCALE = 1.12;

/** Where a callout's word sits and how big, so the longest word fits the play area on one line at the burst's peak. */
export function calloutPlace(box: Box, word: string): { x: number; y: number; size: number } {
  const size = Math.max(18, Math.min(46, (box.w - 32) / (word.length * CALLOUT_EM_PER_LETTER * CALLOUT_PEAK_SCALE)));
  return { x: box.x + box.w / 2, y: box.y + Math.max(CALLOUT_TOP_MIN, box.h * CALLOUT_AT), size: Math.floor(size) };
}

/** The arcs run this far inside the edge (the frame clips the rest). */
const ARC_INSET = 8;

/** The arcs along the frame's edges at a level: two from the crackle level, four at the top one; seeded points. */
function arcsFor(box: Box, level: number, seed: number): { from: { x: number; y: number }; to: { x: number; y: number }; seed: number }[] {
  if (level < CRACKLE_FROM_LEVEL) return [];
  const n = level > CRACKLE_FROM_LEVEL ? 4 : 2;
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = seed * 7 + i * 13;
    const f = ((s * 37) % 50) / 100 + 0.1; // 0.10–0.59 along the edge
    const len = 0.22 + ((s * 11) % 15) / 100; // 0.22–0.36 of the edge
    const side = (i + seed) % 4;
    const along = (t: number) =>
      side === 0 ? { x: box.w * t, y: ARC_INSET } : side === 1 ? { x: box.w - ARC_INSET, y: box.h * t } : side === 2 ? { x: box.w * (1 - t), y: box.h - ARC_INSET } : { x: ARC_INSET, y: box.h * (1 - t) };
    out.push({ from: along(f), to: along(f + len), seed: s + 1 });
  }
  return out;
}

/** The callout's keyframes: a burst; reduced effects without the overshoot; reduced motion a plain fade in and out. */
function calloutFrames(still: boolean, lite: boolean): Keyframe[] {
  const at = (scale: number) => `translate(-50%, -50%) scale(${scale})`;
  if (still) return [{ opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { opacity: 0.9, offset: 0.7 }, { opacity: 0 }];
  if (lite)
    return [
      { opacity: 0, transform: at(0.9) },
      { opacity: 0.9, transform: at(1), offset: 0.2 },
      { opacity: 0.85, transform: at(1), offset: 0.7 },
      { opacity: 0, transform: at(1.02) },
    ];
  return [
    { opacity: 0, transform: at(0.55) },
    { opacity: 0.92, transform: at(1.12), offset: 0.18 },
    { opacity: 0.88, transform: at(1), offset: 0.32 },
    { opacity: 0.8, transform: at(1.03), offset: 0.72 },
    { opacity: 0, transform: at(1.18) },
  ];
}

/** The drain's fizz: a few quick flickers down to nothing; reduced motion a plain fade. */
function drainFrames(still: boolean): Keyframe[] {
  return still
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [{ opacity: 1 }, { opacity: 0.35, offset: 0.2 }, { opacity: 0.8, offset: 0.35 }, { opacity: 0.15, offset: 0.6 }, { opacity: 0.45, offset: 0.75 }, { opacity: 0 }];
}

/**
 * `layer` is FxLayer's own layer: this draws beside it, in the same box. It renders nothing (no markup at all) until a
 * pilot's first live combo moment, so every other screen is unchanged.
 */
export function ComboCharge({ layer }: { layer: { current: HTMLElement | null } }) {
  const frame = useRef<HTMLDivElement>(null);
  const callout = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [level, setLevel] = useState(0);
  const [seed, setSeed] = useState(1);
  const [reduced, setReduced] = useState(false);
  /** The latest milestone and the drain, played once their elements are in the page. */
  const [burst, setBurst] = useState<{ word: string; at: number; n: number } | null>(null);
  const [drain, setDrain] = useState(0);

  useEffect(
    () =>
      onComboMoment((m: ComboMoment) => {
        const b = arenaBox(layer.current);
        if (!b) return;
        setReduced(prefersReducedMotion() || arcadeReducedEffects());
        setBox(b);
        if (m.kind === "drain") setDrain((n) => n + 1);
        else setLevel(m.level);
        if (m.kind === "milestone") setBurst((p) => ({ word: m.milestone.word, at: m.milestone.at, n: (p?.n ?? 0) + 1 }));
      }),
    [layer],
  );

  useEffect(() => {
    const c = callout.current;
    if (!burst || !box || !c || typeof c.animate !== "function") return;
    const place = calloutPlace(box, burst.word);
    c.style.left = `${place.x}px`;
    c.style.top = `${place.y}px`;
    c.style.fontSize = `${place.size}px`;
    c.getAnimations?.().forEach((a) => a.cancel());
    c.animate(calloutFrames(prefersReducedMotion(), arcadeReducedEffects()), { duration: CALLOUT_MS, easing: "ease-out" });
  }, [burst]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!drain) return;
    const el = frame.current;
    const done = () => setLevel(0);
    if (!el || typeof el.animate !== "function") return done();
    const still = prefersReducedMotion();
    const a = el.animate(drainFrames(still), { duration: still ? 200 : DRAIN_MS, easing: "linear" });
    a.onfinish = done;
    a.oncancel = done;
  }, [drain]);

  // The crackle: the arcs re-strike while the frame is at the crackle level (never under reduced motion or effects).
  useEffect(() => {
    if (level < CRACKLE_FROM_LEVEL || reduced) return;
    const id = window.setInterval(() => setSeed((n) => n + 1), CRACKLE_MS);
    return () => window.clearInterval(id);
  }, [level, reduced]);

  if (!box) return null;
  const arcs = reduced ? [] : arcsFor(box, level, seed);
  return (
    <div className="feel-combo" aria-hidden="true">
      <div ref={frame} className="feel-frame" data-level={level} style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
        <span className="feel-frame-glow" />
        <span className="feel-frame-edge" />
        {arcs.map((a, i) => (
          <Arc key={`${seed}-${i}`} from={a.from} to={a.to} width={box.w} height={box.h} seed={a.seed} tone={level > CRACKLE_FROM_LEVEL ? "gold" : "cyan"} />
        ))}
      </div>
      <div ref={callout} className="feel-callout" data-word={burst?.word}>
        <span className="feel-callout-times">{burst ? `×${burst.at}` : ""}</span>
        <span className="feel-callout-word">{burst?.word ?? ""}</span>
      </div>
    </div>
  );
}
