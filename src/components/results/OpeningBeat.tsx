import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal } from "react-dom";

import { ArcMeter } from "@/components/results/ArcMeter";
import { arcBlend, arcStepFor, ARC_BLEND_MS, type ArcStep } from "@/lib/results/arcColour";
import { bandArcGeometry, meterPoint } from "@/lib/results/meter";
import { BEAT, BEAT_ARC_SIZE, beatGlide, beatGlideAt, beatReelOpacityAt, type Ring } from "@/lib/results/openingBeat";
import { sequencePlan, valueAt } from "@/lib/results/timings";
import { topTier } from "@/lib/results/tiers";
import { reelLandingFor } from "@/lib/results/reel";
import { fireTierGlow, tierHaptic } from "@/lib/results/tierGlow";
import { TierReel } from "@/components/results/TierReel";

import { checkOverride } from "@/lib/checkOverride";
import { playCueSlot } from "@/lib/sound";

import "./results.css";

/** The tier mark's one glow, from the landing (ms). */
const GLOW_MS = 400;

/**
 * The puzzle reveal's opening beat (src/lib/results/openingBeat.ts has the rules and times): a fixed overlay, outside the
 * reveal's layout, drawn over the screen. The full arc charges centred on the answer stage (`anchor`), the tier word
 * lands and fades, then the arc glides onto the score band's arc (`dial`, measured as the glide starts), and
 * `onDone` hands over to the settled screen. A tap anywhere does the same at once.
 */
export function OpeningBeat({
  score,
  label = "points",
  best,
  stars,
  anchor,
  dial,
  onGlide,
  onDone,
}: {
  score: number;
  /** The words under the number ("points"; "of 200" for the comebacks, lib/duel/comebacks.ts). */
  label?: string;
  best: number | null;
  stars: boolean;
  anchor: RefObject<HTMLElement | null>;
  /** The score band's arc (ArcMeter band) the beat's arc glides onto. */
  dial: RefObject<HTMLElement | null>;
  /** The glide begins: the board rises and the lines under the row fade in. */
  onGlide: () => void;
  onDone: () => void;
}) {
  const [t, setT] = useState(0);
  const [from, setFrom] = useState<{ ring: Ring; size: number } | null>(null);
  const [to, setTo] = useState<Ring | null>(null);
  const done = useRef(false);
  const glided = useRef(false);
  const stepAt = useRef<{ from: ArcStep; step: ArcStep; at: number }>({ from: 1, step: 1, at: 0 });
  const finish = useRef(onDone);
  finish.current = onDone;
  const glide = useRef(onGlide);
  glide.current = onGlide;

  // Where the full arc stands: centred on the answer stage, at most BEAT_ARC_SIZE and 72 % of its width.
  useLayoutEffect(() => {
    const box = anchor.current?.getBoundingClientRect();
    const vw = typeof window === "undefined" ? 390 : window.innerWidth;
    const vh = typeof window === "undefined" ? 844 : window.innerHeight;
    const w = box && box.width > 0 ? box.width : vw;
    const size = Math.round(Math.min(BEAT_ARC_SIZE, w * 0.72));
    const cx = box && box.width > 0 ? box.left + box.width / 2 : vw / 2;
    const top = box && box.height > 0 ? box.top : vh * 0.3;
    const cy = top + Math.min(size * 0.62, (box?.height ?? size) / 2);
    setFrom({ ring: { cx, cy, r: bandArcGeometry(size).r }, size });
  }, [anchor]);

  useEffect(() => {
    let frame = 0;
    let stung = false;
    const start = performance.now();
    const tick = () => {
      if (done.current) return;
      // A check or a frame shot holds the beat at a chosen time (never read in a production build).
      const held = checkOverride<number>("__DUELZ_REVEAL_BEAT_AT__");
      const now = typeof held === "number" ? held : performance.now() - start;
      // The top tier's sting as its word lands (silent until its file is set: manifest.ts shared.tier.*).
      if (!stung && now >= BEAT.tierAtMs) {
        stung = true;
        const top = topTier(score);
        if (top) {
          playCueSlot(`shared.tier.${top.word.toLowerCase()}`);
          // Lightning's landing takes lane C's edge flash and the Surge, as the arcade reveal's top tier does (reel.ts);
          // its glow runs on after the beat hands over (its own timers), so it is never stopped here.
          if (reelLandingFor(score).edgeFlash) fireTierGlow(top);
          else tierHaptic(top);
        }
      }
      if (now >= BEAT.glideFromMs && !glided.current) {
        glided.current = true;
        // The band arc's ring, measured as the glide starts (the band is settled by now): its box is the arc's width,
        // the ring centred half a width down, its radius the band geometry's.
        const r = dial.current?.getBoundingClientRect();
        if (r && r.width > 0) setTo({ cx: r.left + r.width / 2, cy: r.top + r.width / 2, r: bandArcGeometry(r.width).r });
        glide.current();
      }
      if (now >= BEAT.endMs) {
        done.current = true;
        finish.current();
        return;
      }
      setT(now);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [dial]);

  const skip = () => {
    if (done.current) return;
    done.current = true;
    if (!glided.current) {
      glided.current = true;
      glide.current();
    }
    finish.current();
  };

  if (typeof document === "undefined" || !from) return null;
  const plan = sequencePlan(score, "puzzle");
  const tier = topTier(score);
  const p = beatGlideAt(t);
  const g = to ? beatGlide(from.ring, to, p) : { dx: 0, dy: 0, scale: 1 };
  const { size } = from;
  const left = from.ring.cx - size / 2;
  const top = from.ring.cy - size / 2;
  const shown = valueAt(plan, t);
  const glow = tier && t >= BEAT.tierAtMs && t < BEAT.tierAtMs + GLOW_MS ? 1 - (t - BEAT.tierAtMs) / GLOW_MS : 0;
  const glowAt = tier ? meterPoint(size, tier.at, bandArcGeometry(size).r) : null;
  // The arc's colour as it charges (arcColour.ts): one colour at a time, blending over ARC_BLEND_MS as it crosses a step.
  const step = arcStepFor(shown);
  if (step !== stepAt.current.step) stepAt.current = { from: stepAt.current.step, step, at: t };
  const colour = arcBlend(stepAt.current.from, step, (t - stepAt.current.at) / ARC_BLEND_MS);
  const reelOpacity = beatReelOpacityAt(t);

  return createPortal(
    <div data-opening-beat="" data-beat-t={Math.round(t)} className="jz-opening-beat" onPointerDown={skip} aria-hidden="true">
      <div
        data-beat-arc=""
        data-gliding={p > 0 ? "" : undefined}
        className="jz-opening-beat-arc"
        style={
          {
            left,
            top,
            width: size,
            transformOrigin: `${size / 2}px ${size / 2}px`,
            transform: `translate(${g.dx}px, ${g.dy}px) scale(${g.scale})`,
            "--beat-glide": p,
          } as CSSProperties
        }
      >
        <ArcMeter band colour={colour} score={shown} best={best} stars={stars} size={size}>
          <span className="jz-opening-beat-number" style={{ opacity: 1 - p }}>
            {shown}
            <span className="jz-opening-beat-points">{label}</span>
          </span>
        </ArcMeter>
        {glowAt && glow > 0 ? (
          <svg className="jz-opening-beat-glow" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <circle cx={glowAt.x} cy={glowAt.y} r={9 + (1 - glow) * 4} fill="none" strokeWidth={2} style={{ opacity: glow * 0.6 }} />
          </svg>
        ) : null}
      </div>
      {/* The tier word's reel (Joe, 5 Dec 2026): rolling up a word as the count crosses each mark, landing with it. */}
      {reelOpacity > 0 ? (
        <div className="jz-opening-beat-tier" style={{ top: from.ring.cy + size * 0.44, left, right: "auto", width: size, opacity: reelOpacity }}>
          <TierReel score={score} value={shown} rolling={t < BEAT.tierAtMs} className="jz-opening-beat-reel" />
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
