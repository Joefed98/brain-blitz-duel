/**
 * The performance boxes of Flail and Swallow the Sun (Retro, Dec 2026), after the mockups Joe chose (PR 986): a spiked iron
 * ring let down on its chain with its face still hot, and the black hole itself with the light it has swallowed winding round it. The words lie the
 * same way in both: the score, a row for each stored part, the result line, the one gold button. Every figure is
 * `usePerformanceBox()`'s; nothing here works one out.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { usePerformanceBox, type PerformanceBox } from "@/components/roundEnd/performanceBox";
import { FLAIL_ART } from "@/lib/arcade/flailArt.data";
import { paintSwallowBox, SWALLOW_BOX_ART } from "@/lib/arcade/swallowBox.renderer";
import { arcadeCanvasRatio, arcadeReducedEffects } from "@/lib/fx/lowEnd";

import { BOX_TOP, FitText, settle, useAssembly } from "./retroBoxKit";

/** Both rings' faces are about this wide; the words keep inside it. */
const FACE = 306;

function Words({ box, step, top, width, colour }: { box: PerformanceBox; step: number; top: number; width: number; colour: string }) {
  const { score, parts, line, button, still } = box;
  return (
    <div className="absolute" style={{ left: (FACE - width) / 2, top, width, color: "#FFFFFF", fontFamily: "var(--jz-font)" }}>
      <div aria-label={score.text} className="flex items-center justify-center tabular-nums" style={{ height: 74, color: colour, fontWeight: 900, lineHeight: 1, textShadow: `0 0 24px ${colour}88` }}>
        <FitText px={score.pending ? 22 : 74}>{score.text}</FitText>
      </div>
      <div style={{ height: 8 }} />
      {parts.slice(0, 4).map((part, i) => (
        <div key={part.name} className="flex items-baseline justify-between gap-2" style={{ height: 25, ...settle(step >= 2 + i, still, "translateY(6px)", 220) }}>
          <span className="whitespace-nowrap" style={{ fontSize: 15, fontWeight: 600 }}>{part.name}</span>
          <span className="whitespace-nowrap tabular-nums" style={{ fontSize: part.shown === null ? 14 : 18, fontWeight: 750, color: colour }}>
            {part.text}
            {part.shown !== null && part.max ? <small style={{ fontSize: 12, fontWeight: 600, color: "#D2BEB2" }}> of {part.max}</small> : null}
          </span>
        </div>
      ))}
      <div className="flex items-center justify-center text-center" style={{ height: 34, fontSize: 14, fontWeight: 650, lineHeight: 1.1, color: "#FFF4EA", ...settle(step >= 6, still, "none", 220) }}>
        <FitText px={14}>{line}</FitText>
      </div>
      <button
        type="button"
        onClick={button.onPress}
        className="mx-auto flex items-center justify-center whitespace-nowrap transition-transform active:scale-95 motion-reduce:transition-none"
        style={{ width: 172, height: 44, marginTop: 6, borderRadius: 12, background: "linear-gradient(#F0D596, #D9B365)", color: "#14100A", fontSize: 16, fontWeight: 800 }}
      >
        {button.label}
      </button>
    </div>
  );
}

/** The board behind the object, dark and out of focus (the mockup's). Battery saver and small phones only darken it. */
function Behind({ on, still }: { on: boolean; still: boolean }) {
  const node = useRef<HTMLDivElement | null>(null);
  /** The strip under the play canvas has its own layer in the whole play screen (ActionEdge), so it is covered there. */
  const [foot, setFoot] = useState<{ host: HTMLElement; high: number } | null>(null);
  useEffect(() => {
    const host = node.current?.closest<HTMLElement>("[data-arcade-play]");
    if (!node.current || !host) return;
    const high = host.getBoundingClientRect().bottom - node.current.getBoundingClientRect().bottom;
    if (high > 0.5 && high < 80) setFoot({ host, high });
  }, []);
  const blur = arcadeReducedEffects() ? undefined : "blur(5px)";
  const look: CSSProperties = { background: "rgba(16,4,2,0.5)", backdropFilter: blur, WebkitBackdropFilter: blur, opacity: on ? 1 : 0, ...(still ? {} : { transition: "opacity 320ms ease-out" }) };
  return (
    <>
      <div ref={node} aria-hidden="true" className="pointer-events-none absolute inset-0" style={look} />
      {foot ? createPortal(<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0" style={{ ...look, height: foot.high, zIndex: 11 }} />, foot.host) : null}
    </>
  );
}

/** The chain the ring hangs on: links face on and edge on by turns, from its top up past the top of the play area. */
function Chain() {
  const links = 12;
  const rise = 50;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute block" width={48} height={links * rise} viewBox={`0 0 48 ${links * rise}`} style={{ left: FACE / 2 - 24, bottom: FACE + 8 }}>
      {Array.from({ length: links }, (_, i) => {
        const y = links * rise - 30 - i * rise;
        const edge = i % 2 === 0;
        return (
          <g key={i} fill="none">
            <ellipse cx={24} cy={y} rx={edge ? 1.6 : 18} ry={edge ? 32 : 29} stroke="#1A0B0B" strokeWidth={4} />
            <ellipse cx={24} cy={y} rx={edge ? 1.6 : 18} ry={edge ? 32 : 29} stroke="#8F7F7A" strokeWidth={2.4} />
            <ellipse cx={23.4} cy={y - 0.6} rx={edge ? 1 : 18} ry={edge ? 31 : 29} stroke="#EDE0D8" strokeWidth={0.9} />
          </g>
        );
      })}
    </svg>
  );
}

function Ring({ name, step, still, from, art, children }: { name: string; step: number; still: boolean; from: string; art: ReactNode; children: ReactNode }) {
  return (
    <>
      <Behind on={step >= 1} still={still} />
      <div data-performance-box={name} role="group" aria-label="Your result" className="relative" style={{ top: BOX_TOP, width: FACE, height: FACE, ...settle(step >= 1, still, from, 420) }}>
        {art}
        {children}
      </div>
    </>
  );
}

/** Flail: the ball's own spikes round a dark face, hung on the chain. */
export function FlailBox() {
  const box = usePerformanceBox();
  const step = useAssembly(6, box.still, 130);
  return (
    <Ring
      name="flail"
      step={step}
      still={box.still}
      from="translateY(-120px)"
      art={
        <>
          <Chain />
          {/* The picture is 432 × 540 px with the ring's middle at (216, 322). */}
          <img src={`/retro/flail/box.webp?v=${FLAIL_ART.box}`} alt="" aria-hidden="true" draggable={false} className="pointer-events-none absolute block" style={{ left: FACE / 2 - 216, top: FACE / 2 - 322, width: 432, height: 540, maxWidth: "none" }} />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 block rounded-full" style={{ background: "radial-gradient(circle at 50% 42%, rgba(46,10,12,0.92), rgba(16,4,5,0.94) 72%)" }} />
        </>
      }
    >
      <Words box={box} step={step} top={6} width={236} colour="#FFB48C" />
    </Ring>
  );
}

/** Swallow the Sun: the hole, with everything it ate still winding round it. */
export function SwallowBox() {
  const box = usePerformanceBox();
  const step = useAssembly(6, box.still, 130);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const node = canvas.current;
    const c = node?.getContext("2d");
    if (!node || !c) return;
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(SWALLOW_BOX_ART * ratio);
    node.height = Math.round(SWALLOW_BOX_ART * ratio);
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintSwallowBox(c);
  }, []);
  const off = (FACE - SWALLOW_BOX_ART) / 2;
  return (
    <Ring
      name="swallow"
      step={step}
      still={box.still}
      from="scale(0.4)"
      art={<canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute block" style={{ left: off, top: off, width: SWALLOW_BOX_ART, height: SWALLOW_BOX_ART, maxWidth: "none" }} />}
    >
      <Words box={box} step={step} top={14} width={212} colour="#FFE08A" />
    </Ring>
  );
}
