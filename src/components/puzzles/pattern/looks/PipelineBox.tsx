/**
 * Pipeline's performance box: a steel pressure gauge that rises from the red valve. Two valves stand by its dial, the parts
 * fill blue tubes to their marks, and the water climbs the sight tubes at its sides. Every figure comes from the shared
 * box (components/roundEnd/performanceBox.tsx).
 */
import { useLayoutEffect, useRef, type CSSProperties } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";

function Handwheel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="20.8" fill="url(#pl-red)" stroke="#e9c4bf" strokeWidth=".7" />
      <path d="M-14-11.5A18.4 18.4 0 0 1-3-18" fill="none" stroke="#ffc99a" strokeWidth="1.6" strokeLinecap="round" />
      <circle r="15.4" fill="#631524" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a + 30})`}>
          <path d="M-2.2-16h4.4v7h-4.4z" fill="#e93a34" />
          <path d="M.4-16h1v7h-1z" fill="#ff8f7f" />
        </g>
      ))}
      <circle r="10.8" fill="url(#pl-chrome)" />
      <circle r="9" fill="url(#pl-dome)" />
      <circle cx=".4" cy="-4.8" r="2" fill="#e8ffff" fillOpacity=".9" />
    </g>
  );
}

export function PipelineBox() {
  const box = usePerformanceBox();
  const ref = useRef<HTMLDivElement>(null);
  // It rises from the valve itself, wherever that stands on this board.
  useLayoutEffect(() => {
    const el = ref.current, valve = el?.closest("[data-game-region]")?.querySelector("[data-pipe-source]")?.getBoundingClientRect();
    if (!el || !valve) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--from-x", `${valve.left + valve.width / 2 - r.left - r.width / 2}px`);
    el.style.setProperty("--from-y", `${valve.top + valve.height / 2 - r.top - r.height / 2}px`);
  }, []);
  const { value, shown } = box.score;
  // The sight tubes stand higher for a better score, and never read as empty.
  const level = value === null || shown === null ? 0.14 : 0.14 + (0.46 + 0.4 * Math.min(1, value / 200)) * (value === 0 ? 1 : Math.min(1, shown / value));
  const rows = box.parts.length;
  return (
    <div ref={ref} className="pl-box" data-still={box.still || undefined} data-rows={rows} style={{ "--level": level } as CSSProperties}>
      <svg className="pl-box-frame" viewBox="0 0 305 264" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="pl-red" x2="0" y2="1"><stop stopColor="#ff6a48" /><stop offset=".45" stopColor="#ee2f2b" /><stop offset="1" stopColor="#a80c22" /></linearGradient>
          <linearGradient id="pl-chrome" x2="1" y2="1"><stop stopColor="#fff" /><stop offset=".6" stopColor="#64717b" /><stop offset="1" stopColor="#e2ebf0" /></linearGradient>
          <linearGradient id="pl-dome" x2="0" y2="1"><stop stopColor="#5fdcfc" /><stop offset=".5" stopColor="#38d6f6" /><stop offset="1" stopColor="#148fe0" /></linearGradient>
          <linearGradient id="pl-steel" x2=".9" y2="1"><stop stopColor="#eef4f7" /><stop offset=".22" stopColor="#a3b0ba" /><stop offset=".55" stopColor="#5f6d79" /><stop offset=".8" stopColor="#34414d" /><stop offset="1" stopColor="#202b36" /></linearGradient>
          <linearGradient id="pl-rail" x2="1" y2="0"><stop stopColor="#7c8994" /><stop offset=".18" stopColor="#f2f8fb" /><stop offset=".45" stopColor="#c3ced6" /><stop offset=".8" stopColor="#8794a0" /><stop offset="1" stopColor="#4b5965" /></linearGradient>
          <linearGradient id="pl-face" x2="0" y2="1"><stop stopColor="#2f5266" /><stop offset=".3" stopColor="#22394a" /><stop offset=".7" stopColor="#1a2b3a" /><stop offset="1" stopColor="#223649" /></linearGradient>
          <linearGradient id="pl-rim" x2="0" y2="1"><stop stopColor="#5d7d92" /><stop offset=".2" stopColor="#6f8797" /><stop offset="1" stopColor="#42566a" /></linearGradient>
        </defs>
        {[4, 281].map((x) => (
          <rect key={x} x={x} y="20" width="20" height="222" fill="url(#pl-rail)" />
        ))}
        {[[0, 0], [262, 0], [0, 232], [262, 232]].map(([x, y]) => (
          <path key={`${x}${y}`} d={x ? `M${x} ${y! + 5}l8-5h28q7 0 7 7v19h-43z` : `M0 ${y! + 7}q0-7 7-7h28l8 5v21H0z`} transform={y ? `matrix(1 0 0 -1 0 ${2 * y! + 28})` : undefined} fill="url(#pl-steel)" />
        ))}
        <rect x="19" y="3" width="267" height="250" rx="10" fill="url(#pl-rim)" />
        <rect x="19.6" y="3.6" width="265.8" height="248.8" rx="9.4" fill="none" stroke="#9fb6c4" strokeOpacity=".5" strokeWidth=".9" />
        <rect x="24" y="8" width="257" height="240" rx="6" fill="url(#pl-face)" stroke="#152330" strokeOpacity=".6" />
        {[[11.5, 12], [292.5, 12], [11.5, 246], [292.5, 246]].map(([x, y]) => (
          <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
            <circle r="6.6" fill="#1b2733" />
            <circle r="5.2" fill="url(#pl-chrome)" />
            <path d="M-3.2 3.2 3.2-3.2" stroke="#1b2733" strokeWidth="1.7" />
          </g>
        ))}
        <Handwheel x={52} y={44} />
        <Handwheel x={252} y={44} />
        {Array.from({ length: 23 }, (_, i) => {
          const a = Math.PI * (1.09 + (i / 22) * 0.82), long = i % 11 === 0 || i === 5 || i === 17 ? 14 : 9, r = 57;
          return <path key={i} d={`M${152 + Math.cos(a) * r} ${72 + Math.sin(a) * r}L${152 + Math.cos(a) * (r - long)} ${72 + Math.sin(a) * (r - long)}`} stroke={i > 17 ? "#f2806f" : "#7ceaf2"} strokeWidth="2" />;
        })}
      </svg>
      {["left", "right"].map((side) => (
        <span key={side} className="pl-box-tube" data-side={side}>
          <i />
        </span>
      ))}
      <strong className="pl-box-score" data-pending={box.score.pending || undefined}>{box.score.text}</strong>
      <div className="pl-box-parts">
        {box.parts.map((part) => (
          <p key={part.name} style={{ "--fill": part.shown === null ? 0 : part.max ? Math.min(1, part.shown / part.max) : part.value ? part.shown / part.value : 0 } as CSSProperties}>
            <i />
            <span>{part.name}</span>
            <b data-words={part.value === null || undefined}>{part.text}</b>
          </p>
        ))}
      </div>
      <p className="pl-box-line">{box.line}</p>
      <button type="button" className="pl-box-button" onClick={box.button.onPress}>
        {box.button.label}
      </button>
    </div>
  );
}
