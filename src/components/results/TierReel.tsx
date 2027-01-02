import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { playCueSlot } from "@/lib/sound";
import { arcColourAt } from "@/lib/results/arcColour";
import { CalloutWord } from "@/components/fx/CalloutWord";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import { prefersReducedMotion } from "@/lib/motion";
import { REEL_BEAT_MS, REEL_ROLL_MS, REEL_STOPS, REEL_TICK_SLOT, reelIndexFor, reelLandingFor, reelLevelFor, type ReelStop } from "@/lib/results/reel";

import "./results.css";

/** The narrowest its letters go, percent (the font's own widths: tokens.css). */
const REEL_MIN_STRETCH = 75;
/** The reel's smallest size (Joe's rule: never under 10 px, no "…"). */
const REEL_MIN_PX = 10;

/**
 * The reveal's headline as a slot reel (src/lib/results/reel.ts has the rules). While `rolling`, it shows the word the
 * arc has reached at `value` (the reveal's own timeline), rolling up a word each time the arc crosses a mark; once it
 * lands it shows the stored score's word, and with `pulse` that word glows softly in its arc colour a few beats, then
 * rests. The box is one line, sized for the longest word from the first frame (every word drawn at the size the longest
 * fits at, down to 10 px), so nothing moves as it rolls. Off (not rolling, no pulse) it is the settled word, still.
 *
 * A tier word (Charged, Supercharged, Overload, Lightning) is drawn exactly as in game (Joe, 5 Dec 2026): lane C's own
 * CalloutWord in a `.feel-callout-host` carrying its level, so its colours, crackle, fire, glow and pulse are the game's
 * rules and pieces, never a copy; when it lands after a reel its level's effects play (not under reduced motion or
 * reduced effects, as in game). "Warming up" and "Nearly there" have no in-game look: they glow in their arc colour.
 */
export function TierReel({
  score,
  value,
  rolling,
  pulse = false,
  sound = true,
  className = "",
  ...rest
}: {
  /** The stored score: the word the reel lands on. */
  score: number;
  /** The value the arc shows now (the timeline's), while rolling. */
  value?: number | null;
  rolling: boolean;
  /** Pulse the landed word (the reel played). */
  pulse?: boolean;
  /** A soft tick per word (silent until its file is set). */
  sound?: boolean;
  className?: string;
} & Record<`data-${string}`, string | undefined>) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [line, setLine] = useState(0);
  const final = reelIndexFor(score);
  const index = rolling ? Math.min(reelIndexFor(value ?? 0), final) : final;
  const shownIndex = useRef(index);

  // One size for every word: the size the longest word fits the box at (its own class's size at most, 10 px at least),
  // measured before paint and again when the box changes width.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let width = -1;
    const fit = () => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      el.style.removeProperty("font-size");
      el.style.removeProperty("font-stretch");
      const cs = getComputedStyle(el);
      const natural = parseFloat(cs.fontSize) || 16;
      // The widest word in its own look (a tier word in its in-game face), at this size.
      const widest = () => {
        let longest = 0;
        for (const stop of REEL_STOPS) {
          const probe = document.createElement("span");
          probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0";
          const level = reelLevelFor(stop);
          if (level) {
            probe.className = "feel-callout-host";
            probe.dataset["level"] = String(level);
            const inner = document.createElement("span");
            inner.className = "feel-callout-word";
            inner.textContent = stop.word;
            probe.appendChild(inner);
          } else probe.textContent = stop.word;
          el.appendChild(probe);
          longest = Math.max(longest, probe.getBoundingClientRect().width);
          probe.remove();
        }
        return longest;
      };
      const longest = widest();
      let size = natural;
      while (size > REEL_MIN_PX && longest * (size / natural) > width) size -= 1;
      if (size !== natural) el.style.fontSize = `${size}px`;
      // Still too long at 10 px (a three-figure score on a 375 px phone, 2 Jan 2027: "Supercharge"): narrower letters, never smaller.
      if (longest * (size / natural) > width)
        for (let stretch = (parseFloat(cs.fontStretch) || 100) - 5; stretch >= REEL_MIN_STRETCH; stretch -= 5) {
          el.style.fontStretch = `${stretch}%`;
          if (widest() <= width) break;
        }
      setLine(el.clientHeight);
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => requestAnimationFrame(fit));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A soft tick as each new word rolls in.
  useEffect(() => {
    if (rolling && sound && index > shownIndex.current) playCueSlot(REEL_TICK_SLOT);
    shownIndex.current = index;
  }, [rolling, sound, index]);

  const landing = reelLandingFor(score);
  const word = REEL_STOPS[final]!.word;
  const style = {
    "--reel-glow": arcColourAt(score),
    "--reel-beats": landing.beats,
    "--reel-beat-ms": `${REEL_BEAT_MS}ms`,
    "--reel-glow-px": `${landing.glowPx}px`,
    "--reel-pop": landing.pop,
  } as CSSProperties;

  return (
    <p
      ref={ref}
      data-tier-reel={rolling ? "rolling" : "landed"}
      data-reel-index={index}
      data-reel-word={REEL_STOPS[index]!.word}
      data-reel-pulse={!rolling && pulse ? "" : undefined}
      className={`jz-reel ${className}`}
      style={style}
      {...rest}
    >
      {rolling ? (
        <>
          {/* The landed word holds the box (unseen), so the line's height never changes; the strip rolls over it. */}
          <span className="jz-reel-hold" aria-hidden="true">
            {word}
          </span>
          <span className="sr-only">{word}</span>
          <span className="jz-reel-window" aria-hidden="true">
            <span
              className="jz-reel-strip"
              style={{ transform: `translateY(${-index * line}px)`, transitionDuration: `${REEL_ROLL_MS}ms` }}
            >
              {REEL_STOPS.slice(0, final + 1).map((stop) => (
                <span key={stop.word} className="jz-reel-line" style={line ? { height: line } : undefined}>
                  <ReelWord stop={stop} seed={score} effects={false} />
                </span>
              ))}
            </span>
          </span>
        </>
      ) : (
        <ReelWord stop={REEL_STOPS[final]!} seed={score} effects={pulse} landed />
      )}
    </p>
  );
}

/**
 * One word on the reel. A tier word is the game's own callout word (CalloutWord) in a host carrying its level, its
 * effects (level 3's fire, level 4's crackle and flash) only when it lands after a reel and not under reduced motion or
 * reduced effects, as in game; a low word is plain text.
 */
function ReelWord({ stop, seed, effects, landed = false }: { stop: ReelStop; seed: number; effects: boolean; landed?: boolean }) {
  const level = reelLevelFor(stop);
  const cls = landed ? "jz-reel-word" : undefined;
  if (!level) return <span className={cls}>{stop.word}</span>;
  const reduced = !effects || prefersReducedMotion() || arcadeReducedEffects();
  return (
    <span className={`feel-callout-host${cls ? ` ${cls}` : ""}`} data-level={level} data-reel-callout="">
      <CalloutWord word={stop.word} level={level} seed={seed} reduced={reduced} />
    </span>
  );
}
