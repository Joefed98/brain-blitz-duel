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
            <stop offset=".5" stopColor="#23553a" />
            <stop offset="1" stopColor="#15382f" />
          </linearGradient>
          <pattern id="tbox-weave" width="88" height="60" patternUnits="userSpaceOnUse">
            <path d="M30 37h6M16 23h6M60 41h6M8 39h2M60 17h6M29 13h5M69 53h6M60 25h3M29 41h3M66 25h2M8 11h6M5 19h2M34 31h6M49 45h5M50 47h6M56 59h3M46 7h2M17 31h3M33 43h5M80 55h4M53 33h5M73 23h6M74 27h6M29 57h4M3 55h4M77 43h3M41 35h6M72 7h3M81 53h6M34 19h2M8 31h5M11 23h2M52 57h3M2 19h5M53 55h2M5 39h6M5 25h6M42 35h4M64 15h2M39 1h2M13 39h6M4 13h5M37 39h4M19 45h2M43 21h4M17 57h5M48 29h6M49 41h6M71 7h6M64 17h5M81 47h3M38 27h4M66 19h6M43 1h5M74 21h2M48 39h6M80 9h2M81 41h4M59 23h4M77 45h4M62 1h6M7 43h2M47 17h5M38 37h6M40 11h4M23 21h4M76 17h4M48 7h2M72 43h3M39 33h3M83 51h4M30 21h3M55 41h2M13 39h4M42 43h3M56 51h3M10 21h3M72 29h4M28 51h2M4 33h3M40 51h6M23 55h4M43 51h2M79 23h6M16 27h4M66 51h4M59 23h5M37 27h6M52 3h5M19 13h2M61 53h6M65 27h6M28 3h5M84 47h6M36 35h4M29 55h2M75 19h2M31 3h2M65 59h3M55 37h2M1 31h2M21 33h4M30 43h2M67 35h5M6 59h6M14 21h3M32 55h6M61 51h2M45 15h3M15 35h2M21 15h4M16 53h2M62 41h6M51 3h4M31 17h6M67 33h5M6 31h4M0 55h2M16 3h2M6 5h5" stroke="#7fb069" strokeOpacity=".22" strokeWidth=".9" />
          </pattern>
          <pattern id="tbox-thread" width="4" height="2.500" patternUnits="userSpaceOnUse">
            <path d="M0 .5H4" stroke="#0b2820" strokeOpacity=".34" strokeWidth="1" />
          </pattern>
          <linearGradient id="tbox-pleat" x1="0" x2="33" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
            <stop offset="0" stopColor="#0d2b26" stopOpacity=".75" />
            <stop offset=".45" stopColor="#6fa08a" stopOpacity=".42" />
            <stop offset="1" stopColor="#0d2b26" stopOpacity=".75" />
          </linearGradient>
        </defs>
        <path className="tbox-edge" d="M132 1L263 35V268L132 289L1 268V35Z" fill="url(#tbox-green)" />
        <path d="M132 1L263 35V268L132 289L1 268V35Z" fill="url(#tbox-thread)" />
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
