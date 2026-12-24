import type { CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { boxFigure } from "./boxFigure";
import "@/polish-logic/tents-box.css";

/**
 * Tents and Trees' performance box: a green canvas notice laced between two tent poles. The poles spread and pull it taut,
 * a lantern on each pole lights as the count climbs, and each part of the score is a small gold tent. The same notice for
 * a win and a loss. Every figure is the server's (usePerformanceBox). Look in src/polish-logic/tents-box.css.
 */
export function TentsBox() {
  const box = usePerformanceBox();
  const many = box.parts.length > 3;
  return (
    <div className="tbox" data-result={box.outcome.result} data-still={box.still ? "" : undefined}>
      <span aria-hidden="true" className="tbox-beam" />
      <span aria-hidden="true" className="tbox-pole" data-side="l" />
      <span aria-hidden="true" className="tbox-pole" data-side="r" />
      <svg aria-hidden="true" className="tbox-cloth" viewBox="0 0 264 290" preserveAspectRatio="none">
        <defs>
          <linearGradient id="tbox-green" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#173f34" />
            <stop offset=".5" stopColor="#1f5139" />
            <stop offset="1" stopColor="#15382f" />
          </linearGradient>
          <pattern id="tbox-weave" width="46" height="34" patternUnits="userSpaceOnUse">
            <path d="M3 4h3M17 9h4M33 3h3M41 14h3M8 17h4M26 21h3M36 27h4M14 29h3M2 25h2M22 14h2" stroke="#7fb069" strokeOpacity=".34" strokeWidth="1" />
          </pattern>
          <linearGradient id="tbox-pleat" x1="0" x2="33" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
            <stop offset="0" stopColor="#0d2b26" stopOpacity=".75" />
            <stop offset=".45" stopColor="#6fa08a" stopOpacity=".42" />
            <stop offset="1" stopColor="#0d2b26" stopOpacity=".75" />
          </linearGradient>
        </defs>
        <path className="tbox-edge" d="M132 1L263 35V268L132 289L1 268V35Z" fill="url(#tbox-green)" />
        <path d="M132 1L263 35V268L132 289L1 268V35Z" fill="url(#tbox-weave)" />
        <path className="tbox-pleats" d="M132 1L263 35V268L132 289L1 268V35Z" fill="url(#tbox-pleat)" />
        <path className="tbox-stitch" d="M132 9L256 41V262L132 282L8 262V41Z" />
      </svg>
      {(["l", "r"] as const).map((side) => (
        <span key={side} aria-hidden="true" className="tbox-lantern" data-side={side}>
          <svg viewBox="0 0 26 60">
            <path d="M13 0V20" stroke="#5d3018" strokeWidth="3" />
            <path d="M13 17 25 30H1Z" fill="#8f5d33" />
            <path d="M4 30H22V54H4Z" fill="#4a2a17" />
            <rect className="tbox-pane" x="7" y="32.5" width="12" height="20" rx="2" />
            <path d="M2 54H24V57.5H2Z" fill="#9b5a35" />
          </svg>
        </span>
      ))}
      {["lt", "rt", "lb", "rb"].map((at) => (
        <span key={at} aria-hidden="true" className="tbox-lace" data-side={at[0]} data-end={at[1]}>
          <svg viewBox="0 0 20 14">
            <circle cx="14" cy="9" r="4.6" fill="#2a1a10" stroke="#c39a58" strokeWidth="2.4" />
            <path d="M14 9 2 2" stroke="#f3dcae" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
      ))}
      <div className="tbox-words">
        <strong className="tbox-score" data-wait={box.score.pending ? "" : undefined}>
          {box.score.text}
        </strong>
        <div className="tbox-parts" data-many={many ? "" : undefined}>
          {box.parts.map((part, i) => (
            <span key={part.name} className="tbox-part" style={{ "--i": i } as CSSProperties} data-up={!many && box.parts.length === 3 && i === 1 ? "" : undefined}>
              <span className="tbox-tent">
                <b {...boxFigure(part)} />
              </span>
              <span className="tbox-name">{part.name}</span>
            </span>
          ))}
        </div>
        <p className="tbox-line">{box.line}</p>
        <button type="button" className="tbox-go" onClick={box.button.onPress}>
          {box.button.label}
        </button>
      </div>
    </div>
  );
}
