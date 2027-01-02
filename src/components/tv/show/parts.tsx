/** The TV game show's small pieces: words that fit, things that cross-fade, a figure that counts, a badge, a card. */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useArtRest } from "@/design/identity/artRest";
import { PlayerDisc, type CardPlayer } from "@/design/identity/card";
import { cropFor } from "@/design/identity/card/rules";
import { CARD_ARTS } from "@/design/identity/liveArt";
import { fill, knownLook, playerNumberLabel } from "@/design/identity/PlayerCard";

import { PLAYER_COLOURS } from "@/lib/duel/playerLook";
import { useReducedMotion } from "@/lib/motion";
import { mixHex } from "@/lib/tv/show/mix";
import { CARD_DEEP, SLATE, WHITE } from "@/lib/tv/show/colours.data";
import { FADE_MS } from "@/lib/tv/show/model";

/** A player's colour in the show's paints. Mixed here, not in the styles: a television's browser may not know how. */
export interface Paint {
  /** The stack, top and foot; the round's block, corner to corner; the glow and the ring; the name; the gain's figure. */
  top: string;
  foot: string;
  from: string;
  to: string;
  hot: string;
  ink: string;
  gain: string;
  deep: string;
}
const paints = new Map<number, Paint>();
export function paintOf(colour: number): Paint {
  let p = paints.get(colour);
  if (!p) {
    const c = PLAYER_COLOURS[colour]?.hex ?? PLAYER_COLOURS[0]!.hex;
    p = {
      top: mixHex(c, WHITE, 0.08), foot: mixHex(c, SLATE, 0.58), from: mixHex(c, WHITE, 0.66), to: mixHex(c, WHITE, 0.26),
      hot: mixHex(c, WHITE, 0.36), ink: mixHex(c, WHITE, 0.42), gain: mixHex(c, WHITE, 0.6), deep: mixHex(c, CARD_DEEP, 0.6),
    };
    paints.set(colour, p);
  }
  return p;
}

/** A box on the 1920 × 1080 stage. */
export const at = (left: number, top: number, width?: number, height?: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left, top, ...(width === undefined ? {} : { width }), ...(height === undefined ? {} : { height }), ...more });

/** Archivo's narrowest, per cent. */
const NARROWEST = 62;
/**
 * One line that is never cut: too wide for `width`, its letters narrow, then close up, and only when they can do neither does
 * it get smaller. Centred on `centre`, it is moved to stay between `lo` and `hi`, so a name at the end of the floor stays on the screen.
 */
export function Fit({ text, width, size, wide = 100, keep, className, style }: { text: string; width: number; size: number; wide?: number; keep?: { centre: number; lo: number; hi: number }; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { centre, lo, hi } = keep ?? {};
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const set = (stretch: number, px: number, tight = false) => {
        el.style.letterSpacing = tight ? "-0.02em" : "";
        el.style.fontStretch = `${stretch}%`;
        el.style.fontSize = `${px}px`;
        return el.offsetWidth;
      };
      const into = (room: number): number => {
        let px = size;
        let w = set(wide, px);
        if (w <= room) return w;
        let [low, high] = [NARROWEST, wide];
        w = set(low, px);
        if (w <= room) {
          while (high - low > 1) {
            const mid = (low + high) / 2;
            if (set(mid, px) <= room) low = mid;
            else high = mid;
          }
          w = set(low, px);
        }
        if (w > room) w = set(NARROWEST, px, true);
        while (w > room && px > 10) w = set(NARROWEST, (px -= 1), true);
        return w;
      };
      let w = into(width);
      // At an end of the floor it has less room: what it is moved in by, it may not take from the next name on its step.
      if (centre !== undefined && centre - w / 2 < lo!) w = into(centre + width / 2 - lo!);
      else if (centre !== undefined && centre + w / 2 > hi!) w = into(hi! - centre + width / 2);
      const shift = centre === undefined ? 0 : Math.max(lo! - (centre - w / 2), 0) + Math.min(hi! - (centre + w / 2), 0);
      el.style.transform = shift ? `translateX(${shift}px)` : "";
    };
    fit();
    let on = true;
    void document.fonts?.ready.then(() => on && fit());
    return () => {
      on = false;
    };
  }, [text, width, size, wide, centre, lo, hi]);
  return (
    <span ref={ref} className={`tvs-fit ${className ?? ""}`} style={{ ...style, fontSize: size }} data-tvs-text="">
      {text}
    </span>
  );
}

/** What stands here now and, while it fades, what stood here before. `id` names it: the same one is changed in place. */
export function Swap({ id, children }: { id: string; children: ReactNode }) {
  const [now, setNow] = useState(id);
  const [gone, setGone] = useState<{ id: string; node: ReactNode }[]>([]);
  const shown = useRef<ReactNode>(children);
  if (now !== id) {
    setNow(id);
    setGone([...gone.filter((g) => g.id !== id && g.id !== now), { id: now, node: shown.current }]);
  }
  useLayoutEffect(() => {
    shown.current = children;
  });
  useEffect(() => {
    if (!gone.length) return;
    const t = setTimeout(() => setGone([]), FADE_MS + 50);
    return () => clearTimeout(t);
  }, [gone]);
  return [...gone.filter((g) => g.id !== id).map((g) => <Faded key={g.id} leaving>{g.node}</Faded>), <Faded key={id}>{children}</Faded>];
}

/** The fade alone, so it also runs where movement is turned off. The screen's first picture simply stands. */
function Faded({ leaving = false, children }: { leaving?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current;
    const opening = first.current && !leaving && !el?.parentElement?.querySelector("[data-tvs-leaving]");
    first.current = false;
    if (!el || opening || typeof el.animate !== "function") return;
    const fade = el.animate(leaving ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease", fill: "forwards" });
    return () => fade.cancel();
  }, [leaving]);
  return (
    <div ref={ref} className="tvs-layer" data-tvs-leaving={leaving ? "" : undefined} aria-hidden={leaving || undefined}>
      {children}
    </div>
  );
}

/** Comes in at `ms` of a moment that had been on for `since` when it was first drawn: a TV that joins late finds it there. */
export function Enter({ ms, since, how = "rise", length = 340, children, style }: { ms: number; since: number; how?: "rise" | "drop" | "fade"; length?: number; children: ReactNode; style?: CSSProperties }) {
  const [delay] = useState(ms - since);
  return (
    <div className={`tvs-in tvs-in-${how}`} style={{ ...style, animationDuration: `${length}ms`, animationDelay: `${Math.round(delay)}ms` }}>
      {children}
    </div>
  );
}

/** A figure that counts to a new value beside the stack it belongs to. */
export function Count({ value, ms, delay = 0, steady = false, before = "", start: first }: { value: number; ms: number; delay?: number; steady?: boolean; before?: string; /** Counted up from this when it first appears. */ start?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(first ?? value);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    const el = ref.current;
    const from = shown.current;
    if (!el) return;
    const say = (v: number) => {
      shown.current = v;
      el.textContent = `${before}${v}`;
    };
    if (from === value || reduced || ms < 1) return say(value);
    say(from);
    let frame = 0;
    const start = performance.now() + delay;
    const step = (t: number) => {
      const u = Math.max(0, Math.min(1, (t - start) / ms));
      say(Math.round(from + (value - from) * (steady ? u : 1 - (1 - u) ** 3)));
      if (u < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ms, delay, steady, before, reduced]);
  return <span ref={ref}>{`${before}${shown.current}`}</span>;
}

export const Tick = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** A player's badge in their colour. */
export function Coin({ player, paint, size, dim = false, half = false }: { player: CardPlayer; paint: Paint; size: number; dim?: boolean; /** Here, and not ready yet. */ half?: boolean }) {
  return (
    <span className="tvs-coin" data-dim={dim ? "" : undefined} data-half={half && !dim ? "" : undefined} style={{ width: size, height: size, boxShadow: `0 0 0 ${Math.max(3, size * 0.04)}px ${paint.hot}` }}>
      <PlayerDisc player={player} size={size} />
    </span>
  );
}

/** A player's card on the stage: their own card art with their badge on it, or their colour alone for a guest. */
export function ShowCard({ player, paint, width, height, disc, frame, first = false, blank = false }: { player: CardPlayer; paint: Paint; width: number; height: number; disc: number; frame: number; first?: boolean; blank?: boolean }) {
  const known = player.kind === "card" && player.look && !blank ? knownLook(player.look) : null;
  const ring = blank ? "var(--jz-show-place)" : first ? "var(--jz-gold)" : paint.hot;
  return (
    <div className="tvs-card" data-blank={blank ? "" : undefined} style={{ width, height, boxShadow: `0 0 0 ${frame}px ${ring}`, ...(blank ? {} : { background: `linear-gradient(160deg, ${paint.top}, ${paint.deep})` }) }}>
      {known ? <Art id={known.cardArt} founder={playerNumberLabel(player.playerNumber ?? 0)} width={width} height={height} /> : null}
      <div className="tvs-card-mid">{blank ? <b style={{ fontSize: disc * 0.7 }}>?</b> : <Coin player={player} paint={paint} size={disc} />}</div>
    </div>
  );
}

function Art({ id, founder, width, height }: { id: string; founder: string; width: number; height: number }) {
  const prefix = `tvs${useId().replace(/[^a-zA-Z0-9_-]/g, "")}-`;
  const html = useMemo(() => ({ __html: fill(CARD_ARTS[id] ?? "", prefix, founder) }), [id, prefix, founder]);
  const ref = useRef<SVGSVGElement>(null);
  useArtRest(ref);
  const crop = cropFor(id, width, height);
  return <svg ref={ref} width={width} height={height} viewBox={`${crop.x} ${crop.y} ${crop.w} ${crop.h}`} aria-hidden="true" dangerouslySetInnerHTML={html} />;
}
