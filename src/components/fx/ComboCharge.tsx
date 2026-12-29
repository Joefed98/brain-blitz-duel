import { useEffect, useRef, useState } from "react";
import { CALLOUT_TOTAL_MS, FEEL_TIMINGS } from "@/lib/feel/timings";
import { createPortal } from "react-dom";

import { onComboMoment, type ComboMoment } from "@/lib/feel/combo";
import { CRACKLE_STEPS, crackleGap, crackleSide, crackleStrike, type Keep, type Strike } from "@/lib/feel/crackle";
import { pilotLook, type PilotLook } from "@/lib/feel/pilot";
import { edgeBox, type EdgeBox } from "@/lib/feel/edge";
import { feelLive } from "@/lib/feel/live";
import { COMBO_MILESTONES, CRACKLE_FROM_LEVEL } from "@/lib/feel/milestones";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { CALLOUT_EM_PER_LETTER, CalloutWord } from "@/components/fx/CalloutWord";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * The combo's look on the effects layer (lane C, PR C2, Joe's decisions of 29 Nov 2026; presentation only). Mounted by
 * FxLayer, drawn over the live round's play area (`[data-game-stage] [data-game-arena]`), never over the header, the
 * score or the thumb row, pointer-events none, and only on a live board (lib/feel/live.ts):
 *
 *  - the frame charges up: the shared screen edge (PR C6, lib/feel/edge.ts: round the whole window on every device)
 *    glows, a fine glow, faint cyan from the first milestone, stronger at the second, and from CRACKLE_FROM_LEVEL crackle (lib/feel/crackle.ts:
 *    thin, jagged, irregular strikes with a strong glow, each on a different edge than the last, flickering briefly
 *    and redrawn; ×12 steps up to bigger, more frequent gold strikes; never over the callout word); a broken combo
 *    drains it over about a second (FEEL_TIMINGS.comboDrainMs, lib/feel/timings.ts);
 *  - a milestone callout: the milestone's word (lib/feel/milestones.ts) pops in, holds and fades (about 1.2 s in all,
 *    FEEL_TIMINGS.callout; a new milestone replaces one still showing) at the pilot's
 *    own anchor, the emptiest part of its play area (lib/feel/pilot.ts FEEL_PILOT_LOOK), gold Joulz lettering with a
 *    dark outline, a soft dark glow and a faint dark band, so it reads over any ground; see-through.
 *
 * Reduced motion: the glow steps (its opacity jumps, no flicker), no crackle, the drain a plain fade and the callout a
 * plain fade in, hold and fade out, each as long as its full form. Reduced effects (a slow phone, the battery saver): no crackle, a callout without the overshoot.
 */

/** How long a callout lasts, ms (FEEL_TIMINGS.callout). */
export const CALLOUT_MS = CALLOUT_TOTAL_MS;
/** The drain, ms (FEEL_TIMINGS.comboDrainMs). */
export const DRAIN_MS = FEEL_TIMINGS.comboDrainMs;
/** The callout keeps this far, px, from the game's scoreboard rows and the play area's edges. */
export const CALLOUT_CLEAR = 4;

/**
 * A play area that asks for the small callout (`data-small-callout="<share of its height>"`): the least size, on one
 * line, at its own anchor. Gemstone's December 2026 look, whose board and tray leave no plain ground for a big word.
 */
export const CALLOUT_LEAST = 18;

type Box = { x: number; y: number; w: number; h: number; small?: number | undefined };

function arenaBox(layer: HTMLElement | null): Box | null {
  if (!layer) return null;
  const stage = document.querySelector("[data-game-stage]");
  if (!feelLive(stage)) return null;
  const arena = stage?.querySelector<HTMLElement>("[data-game-arena]");
  if (!arena) return null;
  const a = arena.getBoundingClientRect();
  const l = layer.getBoundingClientRect();
  if (a.width < 40 || a.height < 40) return null;
  const small = Number(arena.dataset["smallCallout"]) || undefined;
  return { x: a.left - l.left, y: a.top - l.top, w: a.width, h: a.height, small };
}

/** The burst's widest scale (a capital's width in ems, CALLOUT_EM_PER_LETTER, is CalloutWord's). */
export const CALLOUT_PEAK_SCALE = 1.12;
/** The callout's height (the ×n line and the word) in ems of the word's size. */
export const CALLOUT_EM_HIGH = 1.45;
/**
 * The callout's aura by level (Joe, 30 Nov 2026: a rising energy scale), in ems of the word's size, kept clear of the
 * scoreboard rows like the word: level 3's embers lift off the word and level 4's crackle leaves the letters.
 */
export const CALLOUT_AURA_EM: Readonly<Record<number, number>> = { 1: 0, 2: 0, 3: 0.55, 4: 0.6 };
// The word's own pieces (its level's fire, embers and crackle) live in CalloutWord.tsx, shared with the answer reveal.
export {
  CALLOUT_EMBERS,
  CALLOUT_EM_PER_LETTER,
  CALLOUT_FLAMES,
  CALLOUT_FLAME_GAP,
  CALLOUT_FLAME_EM,
  CALLOUT_FLAME_SINK_EM,
  CALLOUT_SPARKS,
  CALLOUT_SPARK_REACH_EM,
  CALLOUT_SPARK_EVERY_MS,
} from "@/components/fx/CalloutWord";

/**
 * Where a callout's word sits and how big: the longest word fits the play area on one line at the burst's peak, its
 * centre at the pilot's own anchor (pilot.ts FEEL_PILOT_LOOK, the emptiest part of its play area), held clear of the
 * game's scoreboard rows.
 */
export function calloutPlace(box: Box, word: string, look: PilotLook = pilotLook(null), level = 1): { x: number; y: number; size: number } {
  const size = Math.floor(Math.max(CALLOUT_LEAST, Math.min(box.small ? CALLOUT_LEAST : 46, (box.w - 32) / (word.length * CALLOUT_EM_PER_LETTER * CALLOUT_PEAK_SCALE))));
  const half = (size * (CALLOUT_EM_HIGH + 2 * (CALLOUT_AURA_EM[level] ?? 0))) / 2;
  const top = box.y + box.h * look.hudTop + CALLOUT_CLEAR + half;
  const bottom = box.y + box.h * (1 - look.hudBottom) - CALLOUT_CLEAR - half;
  const y = Math.max(top, Math.min(bottom, box.y + box.h * (box.small ?? look.calloutAt)));
  return { x: box.x + box.w / 2, y, size };
}

/** The callout's zone: the play area less the game's own scoreboard rows at its top and foot (the word stays inside). */
export function calloutZone(box: Box, look: PilotLook = pilotLook(null)): Box {
  const top = Math.round(box.h * look.hudTop);
  const foot = Math.round(box.h * look.hudBottom);
  return { x: box.x, y: box.y + top, w: box.w, h: Math.max(0, box.h - top - foot) };
}

/** The callout's keyframes: a burst; reduced effects without the overshoot; reduced motion a plain fade in and out. */
export function calloutFrames(still: boolean, lite: boolean): Keyframe[] {
  const at = (scale: number) => `translate(-50%, -50%) scale(${scale})`;
  const T = FEEL_TIMINGS.callout;
  // The pop in ends at `inAt`, the hold at `outAt`, then the soft fade (FEEL_TIMINGS.callout).
  const inAt = T.popInMs / CALLOUT_TOTAL_MS;
  const outAt = (T.popInMs + T.holdMs) / CALLOUT_TOTAL_MS;
  if (still) return [{ opacity: 0 }, { opacity: 0.9, offset: inAt }, { opacity: 0.9, offset: outAt }, { opacity: 0 }];
  if (lite)
    return [
      { opacity: 0, transform: at(0.9) },
      { opacity: 0.9, transform: at(1), offset: inAt },
      { opacity: 0.85, transform: at(1), offset: outAt },
      { opacity: 0, transform: at(1.02) },
    ];
  return [
    { opacity: 0, transform: at(0.55) },
    { opacity: 0.92, transform: at(1.12), offset: inAt },
    { opacity: 0.88, transform: at(1), offset: inAt + 0.08 },
    { opacity: 0.84, transform: at(1.03), offset: outAt },
    { opacity: 0, transform: at(1.12) },
  ];
}

/** The drain: the glow running down over about a second, a flicker or two on the way; reduced motion a plain fade. */
export function drainFrames(still: boolean): Keyframe[] {
  return still
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [{ opacity: 1 }, { opacity: 0.7, offset: 0.2 }, { opacity: 0.85, offset: 0.28 }, { opacity: 0.45, offset: 0.55 }, { opacity: 0.55, offset: 0.62 }, { opacity: 0.15, offset: 0.85 }, { opacity: 0 }];
}

/** One strike on screen: its id, its edge, its lines and how long it flickers. */
type Live = Strike & { id: number; side: number };

/** A strike's flicker: on, a dip or two, gone (WAAPI on its group, so it ends hidden whatever the stylesheet says). */
function flicker(el: SVGGElement | null, ms: number): void {
  if (!el || typeof el.animate !== "function") return;
  el.animate(
    [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.35, offset: 0.3 }, { opacity: 1, offset: 0.42 }, { opacity: 0.6, offset: 0.7 }, { opacity: 0 }],
    { duration: ms, easing: "linear", fill: "forwards" },
  );
}

const pointsOf = (line: { x: number; y: number }[]) => line.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** One strike: its glow under its thin core, the branches thinner; it flickers once, when it is drawn. */
function StrikeLines({ strike }: { strike: Live }) {
  const g = useRef<SVGGElement>(null);
  useEffect(() => flicker(g.current, strike.ms), [strike.ms]);
  return (
    <g ref={g} className="feel-strike" data-side={strike.side}>
      {strike.lines.map((line, i) => (
        <polyline key={`g${i}`} className="feel-strike-glow" points={pointsOf(line)} data-branch={i ? "" : undefined} />
      ))}
      {strike.lines.map((line, i) => (
        <polyline key={`c${i}`} className="feel-strike-core" points={pointsOf(line)} data-branch={i ? "" : undefined} />
      ))}
    </g>
  );
}

/**
 * The crackle (from CRACKLE_FROM_LEVEL): strikes drawn one after another at irregular gaps, each on a different edge of
 * the inset frame than the one before (top, right, bottom, left) at a random spot along it, flickering briefly and
 * removed. ×12 (`top`) steps up: bigger, further-reaching strikes that fork more and come more often (CRACKLE_STEPS),
 * gold. Every strike keeps clear of the callout word (`keep`). Each mount starts from a fresh seed, so the places
 * differ every time (display only).
 */
function Crackle({ w, h, top, keep }: { w: number; h: number; top: boolean; keep: Keep | null }) {
  const [strikes, setStrikes] = useState<Live[]>([]);
  /** Counts on through a restart (the callout's word moving), so no two strikes ever share a key. */
  const ids = useRef(0);
  const keepKey = keep ? `${Math.round(keep.x)},${Math.round(keep.y)},${Math.round(keep.w)},${Math.round(keep.h)}` : "";
  useEffect(() => {
    const step = top ? CRACKLE_STEPS.lightning : CRACKLE_STEPS.overload;
    const base = Math.floor(Math.random() * 0x7fffffff);
    let side: number | null = null;
    let timer = 0;
    const timers = new Set<number>();
    const strike = () => {
      const id = ++ids.current;
      const seed = (base + id * 7919) | 0;
      side = crackleSide(seed, side);
      const s = crackleStrike(seed, w, h, side, step, keep);
      const live = { ...s, id, side };
      setStrikes((list) => [...list.slice(-(step.max - 1)), live]);
      const gone = window.setTimeout(() => {
        timers.delete(gone);
        setStrikes((list) => list.filter((x) => x.id !== id));
      }, s.ms);
      timers.add(gone);
      timer = window.setTimeout(strike, crackleGap(seed, step));
    };
    strike();
    return () => {
      window.clearTimeout(timer);
      timers.forEach((t) => window.clearTimeout(t));
      // Their timers are gone, so the strikes still up go with them.
      setStrikes([]);
    };
  }, [w, h, top, keepKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <svg className="feel-crackle" data-tone={top ? "gold" : undefined} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      {strikes.map((s) => (
        <StrikeLines key={s.id} strike={s} />
      ))}
    </svg>
  );
}

/** The callout word's box at the pilot's anchor, in the frame's own pixels (the crackle keeps clear of it). */
export function calloutKeep(box: Box, f: Box, look: PilotLook): Keep {
  const p = calloutPlace(box, "SUPERCHARGED", look);
  const w = p.size * "SUPERCHARGED".length * CALLOUT_EM_PER_LETTER * CALLOUT_PEAK_SCALE;
  const h = p.size * CALLOUT_EM_HIGH * CALLOUT_PEAK_SCALE;
  return { x: p.x - w / 2 - f.x, y: p.y - h / 2 - f.y, w, h };
}

/**
 * `layer` is FxLayer's own layer: this draws beside it, in the same box. It renders nothing (no markup at all) until a
 * pilot's first live combo moment, so every other screen is unchanged.
 */
export function ComboCharge({ layer }: { layer: { current: HTMLElement | null } }) {
  const frame = useRef<HTMLDivElement>(null);
  const callout = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [edge, setEdge] = useState<EdgeBox | null>(null);
  /** Where the layer sits in the window: the callout is drawn in the layer, the edge in the window. */
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [game, setGame] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [reduced, setReduced] = useState(false);
  /** The latest milestone and the drain, played once their elements are in the page. */
  const [burst, setBurst] = useState<{ word: string; at: number; level: number; n: number } | null>(null);
  const [drain, setDrain] = useState(0);

  useEffect(
    () =>
      onComboMoment((m: ComboMoment) => {
        const b = arenaBox(layer.current);
        if (!b) return;
        setReduced(prefersReducedMotion() || arcadeReducedEffects());
        setBox(b);
        setEdge(edgeBox());
        const l = layer.current?.getBoundingClientRect();
        setOffset({ x: l?.left ?? 0, y: l?.top ?? 0 });
        setGame(m.game);
        if (m.kind === "drain") setDrain((n) => n + 1);
        else setLevel(m.level);
        // Styled by level (its place in the milestone table), never by word: the words may be renamed.
        if (m.kind === "milestone") setBurst((p) => ({ word: m.milestone.word, at: m.milestone.at, level: COMBO_MILESTONES.findIndex((x) => x.at === m.milestone.at) + 1, n: (p?.n ?? 0) + 1 }));
      }),
    [layer],
  );

  const look = pilotLook(game);

  useEffect(() => {
    const c = callout.current;
    if (!burst || !box || !c || typeof c.animate !== "function") return;
    const place = calloutPlace(box, burst.word, look, burst.level);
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
    const a = el.animate(drainFrames(still), { duration: DRAIN_MS, easing: still ? "ease-out" : "linear" });
    a.onfinish = done;
    a.oncancel = done;
  }, [drain]);

  if (!box || !edge || typeof document === "undefined") return null;
  // The charge glows on the shared screen edge (PR C6, lib/feel/edge.ts): round the whole window, in its own layer
  // fixed to the window (a portal on the page's body); the callout stays in the play area's layer.
  const f = edge;
  const inWindow = { ...box, x: box.x + offset.x, y: box.y + offset.y };
  return (
    <div className="feel-combo" aria-hidden="true">
      {createPortal(
        <div className="feel-edge-layer" aria-hidden="true">
          <div ref={frame} className="feel-frame" data-level={level} style={{ left: f.x, top: f.y, width: f.w, height: f.h }}>
            <span className="feel-frame-glow" />
            <span className="feel-frame-edge" />
            {level >= CRACKLE_FROM_LEVEL && !reduced ? <Crackle w={Math.round(f.w)} h={Math.round(f.h)} top={level > CRACKLE_FROM_LEVEL} keep={calloutKeep(inWindow, f, look)} /> : null}
          </div>
        </div>,
        document.body,
      )}
      <div ref={callout} key={burst?.n} className="feel-callout" data-small={box.small ? "" : undefined} data-word={burst?.word} data-level={burst?.level}>
        <span className="feel-callout-times">{burst ? `×${burst.at}` : ""}</span>
        {/* The word with its level's fire, crackle and flash: one piece, shared with the answer reveal (CalloutWord). */}
        <CalloutWord word={burst?.word ?? ""} level={burst?.level ?? 0} seed={burst?.n ?? 0} reduced={reduced} />
      </div>
    </div>
  );
}
