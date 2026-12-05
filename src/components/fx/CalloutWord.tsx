import { useEffect, useState } from "react";

import { FEEL_TIMINGS } from "@/lib/feel/timings";
import { crackleSparks, type Pt } from "@/lib/feel/crackle";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { prefersReducedMotion } from "@/lib/motion";

import "@/lib/feel/feel.css";

/**
 * The combo callout's word (lane C, PR C2; Joe's levels of 30 Nov 2026), in one piece: the word in its level's colours
 * (lib/feel/feel.css, styled by level, never by word), level 3's fire (flame tongues, the heat haze, the warm glow under
 * it and the embers) and level 4's crackle off the letters and its one quick flash. ComboCharge draws it in game; the
 * answer reveal's tier word draws the very same piece when it lands (TierReel, Joe 5 Dec 2026: "exactly as it does in
 * game … never a second copy"), so the two can never drift apart. Its level's rules match a `.feel-callout` or a
 * `.feel-callout-host` carrying `data-level`.
 *
 * `reduced` (reduced motion or reduced effects, the battery saver): the level's colours only, no fire, crackle or flash,
 * as in game.
 */

/** Archivo 900 italic's capitals, a letter's width in ems (measured). */
export const CALLOUT_EM_PER_LETTER = 0.8;
/** Level 3: the embers lifting off the word. Level 4: the crackle's bolts (each reach in ems), redrawn every this many ms. */
export const CALLOUT_EMBERS = 10;
/**
 * Level 3's flames (Joe, 30 Nov 2026: "more on fire", classy, never cartoon): short tongues licking up off the letters'
 * top edge, orange-gold at the base to a near-white tip, each living and dying inside the callout. None over the top's
 * middle (CALLOUT_FLAME_GAP, a share of the word's width), where the multiplier's label sits.
 */
export const CALLOUT_FLAMES = 18;
export const CALLOUT_FLAME_GAP: readonly [number, number] = [0.4, 0.6];
/** A tongue's height, ems of the word's size; its base sinks CALLOUT_FLAME_SINK_EM into the letters' tops. */
export const CALLOUT_FLAME_EM: readonly [number, number] = [0.24, 0.52];
export const CALLOUT_FLAME_SINK_EM = 0.32;
export const CALLOUT_SPARKS = 4;
export const CALLOUT_SPARK_REACH_EM: [number, number] = [0.32, 0.58];
export const CALLOUT_SPARK_EVERY_MS = 110;

/** Two tongue shapes (and their mirrors) in a 10 × 30 box, base at the foot: an outer flame and its brighter core. */
const FLAME_SHAPES = [
  { outer: "M1,30 C0,24 1.5,19 3.5,14 C5,10 4.5,5 6.5,0 C8,6 9.8,11 9.6,17 C9.4,23 9,27 8.5,30 Z", core: "M3,30 C2.5,26 3.5,22 5,18 C6,15 6,12 7,9 C7.8,14 8.4,18 8,23 C7.8,26 7.4,28 7,30 Z" },
  { outer: "M1.5,30 C0.5,25 2,20 2.5,15 C3,10 1.5,6 3,0 C5.5,5 8.5,10 9,16 C9.6,22 9,27 8,30 Z", core: "M3.5,30 C3,26 4,22 4.2,18 C4.4,15 4,12 4.5,9 C6,13 7.6,17 7.4,22 C7.2,26 6.6,28 6.2,30 Z" },
] as const;

const pointsOf = (line: { x: number; y: number }[]) => line.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

export function CalloutWord({
  word,
  level,
  seed,
  reduced,
}: {
  word: string;
  /** The milestone's level, 1–4 (0: none yet). */
  level: number;
  /** The burst's own seed: the same burst draws its fire the same way. */
  seed: number;
  reduced: boolean;
}) {
  const [el, setEl] = useState<HTMLSpanElement | null>(null);
  const [sparks, setSparks] = useState<{ lines: Pt[][]; w: number; h: number; n: number } | null>(null);

  // Level 4: fine branching bolts crackling off the letters (lib/feel/crackle.ts, the trophy's look), a new set every
  // CALLOUT_SPARK_EVERY_MS while the word is in and held; none under reduced motion or reduced effects. Measured once
  // the whole commit's effects have run (a microtask), so a parent that sizes the word in its own effect has done so.
  useEffect(() => {
    setSparks(null);
    if (!el || level < 4 || reduced || prefersReducedMotion() || arcadeReducedEffects()) return;
    let timer = 0;
    let stop = 0;
    let gone = false;
    void Promise.resolve().then(() => {
      if (gone) return;
      const size = parseFloat(getComputedStyle(el).fontSize) || 30;
      const w = el.offsetWidth || size * word.length * CALLOUT_EM_PER_LETTER;
      const h = el.offsetHeight || size;
      const reach: [number, number] = [size * CALLOUT_SPARK_REACH_EM[0], size * CALLOUT_SPARK_REACH_EM[1]];
      let n = 0;
      const draw = () => {
        n += 1;
        setSparks({ lines: crackleSparks(seed * 7919 + n * 104729, w, h, CALLOUT_SPARKS, reach), w, h, n });
      };
      draw();
      timer = window.setInterval(draw, CALLOUT_SPARK_EVERY_MS);
      stop = window.setTimeout(() => {
        window.clearInterval(timer);
        setSparks(null);
      }, FEEL_TIMINGS.callout.popInMs + FEEL_TIMINGS.callout.holdMs);
    });
    return () => {
      gone = true;
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [el, word, level, seed, reduced]);

  return (
    <span ref={setEl} className="feel-callout-word" data-text={word}>
      {word}
      {level === 3 && !reduced ? <CalloutFire seed={seed} /> : null}
      {level === 4 && sparks ? (
        <svg className="feel-callout-crackle" viewBox={`0 0 ${sparks.w} ${sparks.h}`} width={sparks.w} height={sparks.h} aria-hidden="true">
          {sparks.lines.map((line, i) => (
            <polyline key={`g${i}`} className="feel-strike-glow" points={pointsOf(line)} data-branch={i % 3 ? "" : undefined} />
          ))}
          {sparks.lines.map((line, i) => (
            <polyline key={`c${i}`} className="feel-strike-core" points={pointsOf(line)} data-branch={i % 3 ? "" : undefined} />
          ))}
        </svg>
      ) : null}
      {level === 4 && !reduced ? <span className="feel-callout-flash" /> : null}
    </span>
  );
}

/** The seeded source for a burst's own fire (the same burst draws the same way). */
function burstRng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Level 3's fire: the heat haze rippling just above the word, a warm glow under it as if it lit the board below, the
 * flame tongues off its top edge and the embers. Transform and opacity only; never drawn under reduced motion.
 */
function CalloutFire({ seed }: { seed: number }) {
  const r = burstRng(seed * 31 + 7);
  // Tongues in small, uneven clumps over the two outer stretches of the top edge (a fire, never a row of candles), each
  // its own place, height, width, lean, start and flicker.
  const spots = Array.from({ length: CALLOUT_FLAMES }, (_, i) => {
    const half = i % 2;
    const k = Math.floor(i / 2);
    const per = CALLOUT_FLAMES / 2;
    const [a, b] = half ? [CALLOUT_FLAME_GAP[1] + 0.02, 0.97] : [0.03, CALLOUT_FLAME_GAP[0] - 0.02];
    const clump = Math.floor(k / 3);
    const base = (clump + 0.5) / Math.ceil(per / 3);
    return Math.min(b, Math.max(a, a + (base + (r() - 0.5) * 0.3) * (b - a)));
  });
  return (
    <>
      <span className="feel-callout-underglow" aria-hidden="true" />
      <span className="feel-callout-haze" aria-hidden="true" />
      <span className="feel-callout-flames" aria-hidden="true">
        <svg width="0" height="0" className="feel-callout-flame-defs" aria-hidden="true">
          <defs>
            <linearGradient id={`feel-flame-o-${seed}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" style={{ stopColor: "var(--jz-heat)", stopOpacity: 0 }} />
              <stop offset="0.16" style={{ stopColor: "color-mix(in srgb, var(--jz-heat) 80%, var(--jz-red))", stopOpacity: 0.9 }} />
              <stop offset="0.48" style={{ stopColor: "var(--jz-heat)" }} />
              <stop offset="0.78" style={{ stopColor: "var(--jz-gold)" }} />
              <stop offset="1" style={{ stopColor: "color-mix(in srgb, var(--jz-white) 80%, var(--jz-gold))", stopOpacity: 0.7 }} />
            </linearGradient>
            <linearGradient id={`feel-flame-c-${seed}`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" style={{ stopColor: "var(--jz-gold)", stopOpacity: 0 }} />
              <stop offset="0.3" style={{ stopColor: "var(--jz-gold)", stopOpacity: 0.9 }} />
              <stop offset="0.75" style={{ stopColor: "color-mix(in srgb, var(--jz-white) 85%, var(--jz-gold))" }} />
              <stop offset="1" style={{ stopColor: "var(--jz-white)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
        </svg>
        {spots.map((x, i) => {
          const shape = FLAME_SHAPES[i % 2]!;
          const flip = r() < 0.5;
          return (
            <svg
              key={i}
              className="feel-callout-flame"
              viewBox="0 0 10 30"
              preserveAspectRatio="none"
              style={
                {
                  "--x": `${(x * 100).toFixed(1)}%`,
                  "--h": `${(CALLOUT_FLAME_EM[0] + r() ** 1.3 * (CALLOUT_FLAME_EM[1] - CALLOUT_FLAME_EM[0])).toFixed(2)}em`,
                  "--w": `${(0.15 + r() * 0.12).toFixed(2)}em`,
                  "--d": `${Math.round(130 + r() * 400)}ms`,
                  "--f": `${Math.round(440 + r() * 220)}ms`,
                  "--lean": `${((r() - 0.5) * 18).toFixed(1)}deg`,
                } as React.CSSProperties
              }
            >
              <g transform={flip ? "translate(10 0) scale(-1 1)" : undefined}>
                <path d={shape.outer} fill={`url(#feel-flame-o-${seed})`} />
                <path d={shape.core} fill={`url(#feel-flame-c-${seed})`} />
              </g>
            </svg>
          );
        })}
      </span>
      <CalloutEmbers seed={seed} />
    </>
  );
}

/**
 * Level 3's embers (Joe, 30 Nov 2026: overheating, embers lifting off the word with its flames): a few fine
 * sparks, each starting on the word's top edge and rising and fading on its own path and pace (CSS custom properties,
 * transform and opacity only), placed from the burst's own seed so a replayed burst looks the same.
 */
function CalloutEmbers({ seed }: { seed: number }) {
  const r = burstRng(seed);
  return (
    <span className="feel-callout-embers" aria-hidden="true">
      {Array.from({ length: CALLOUT_EMBERS }, (_, i) => (
        <i
          key={i}
          style={
            {
              "--x": `${(8 + ((i + r()) / CALLOUT_EMBERS) * 84).toFixed(1)}%`,
              "--dx": `${((r() - 0.5) * 0.3).toFixed(2)}em`,
              "--rise": `${(0.35 + r() * 0.2).toFixed(2)}em`,
              "--d": `${Math.round(120 + r() * 520)}ms`,
              "--s": `${(1.5 + r() * 1.6).toFixed(1)}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}
