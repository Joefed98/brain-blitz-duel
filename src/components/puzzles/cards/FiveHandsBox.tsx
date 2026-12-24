/**
 * Five Hands' performance box as signed (24 Dec 2026): a round, wood-rimmed card table. The score is on its split-flap
 * counter (the only game that keeps one, Joe's build note), each scoring part is a stack of chips set down in its well,
 * and the button is the wooden plate at the foot. The same table for a win and a loss; every figure comes from
 * `usePerformanceBox()`.
 */
import { useEffect, useRef, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { signedSuitPath } from "@/lib/arcade/cards/signedSuitPath";
import { BoxFrame, FitText, opening, useOpened } from "./boxText";

const W = 340;
const H = 352;
const CX = 170;
const CY = 171;
const CREAM = "#FFF3DA";

const SUITS = [
  { suit: 0, x: 131, y: 48.5 },
  { suit: 1, x: 157, y: 44.5 },
  { suit: 3, x: 183, y: 44.5 },
  { suit: 2, x: 209, y: 48.5 },
] as const;
const WELLS = [
  { x: 105, top: "#1A5A8E", low: "#0F4675" },
  { x: 235, top: "#A62734", low: "#7E1A28" },
] as const;

/** The felt's flecks, one path. */
const FLECKS = Array.from({ length: 520 }, (_, i) => {
  const a = i * 2.39996;
  const r = 143 * Math.sqrt((i + 0.5) / 520);
  return `M${(CX + Math.cos(a) * r + ((i * 7) % 5)).toFixed(1)} ${(CY + Math.sin(a) * r).toFixed(1)}l${(0.6 + ((i * 3) % 4) * 0.3).toFixed(1)} ${(((i * 5) % 3) * 0.6 - 0.6).toFixed(1)}`;
}).join("");

const wedge = (from: number, to: number, r0: number, r1: number): string => {
  const p = (a: number, r: number) =>
    `${(Math.sin((a * Math.PI) / 180) * r).toFixed(2)} ${(-Math.cos((a * Math.PI) / 180) * r).toFixed(2)}`;
  return `M${p(from, r0)}L${p(from, r1)}L${p(to, r1)}L${p(to, r0)}Z`;
};
const NOTCHES = Array.from({ length: 10 }, (_, i) =>
  wedge(i * 36 - 7, i * 36 + 7, 24.4, 32.4),
).join("");

/** One card of the counter: its new figure drops in over the lower half. */
function Flap({ x, digit, still }: { x: number; digit: string; still: boolean }) {
  const drop = useRef<SVGGElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (still || !drop.current?.animate) return;
    drop.current.animate([{ transform: "scaleY(0.05)" }, { transform: "scaleY(1)" }], {
      duration: 110,
      easing: "ease-in",
    });
  }, [digit, still]);
  const figure = (
    <text
      x={x + 24}
      y={133.4}
      textAnchor="middle"
      fill={CREAM}
      fontFamily="Archivo, system-ui, sans-serif"
      fontWeight={800}
      fontSize={57}
    >
      {digit}
    </text>
  );
  return (
    <g>
      <rect x={x - 1.6} y={74} width={51.2} height={80.6} rx={3} fill="#000" stroke="#8C5D30" />
      <rect x={x} y={75.8} width={48} height={37} rx={2} fill="url(#fht-flap-top)" />
      <g clipPath="url(#fht-top)">{figure}</g>
      <g ref={drop} style={{ transformOrigin: "0 113.4px" }}>
        <rect x={x} y={114} width={48} height={38.8} rx={2} fill="url(#fht-flap-low)" />
        <g clipPath="url(#fht-low)">{figure}</g>
      </g>
      <rect x={x} y={112.6} width={48} height={1.6} fill="#050505" />
      {[x, x + 44.4].map((hinge) => (
        <rect
          key={hinge}
          x={hinge}
          y={109}
          width={3.6}
          height={8.8}
          rx={1.2}
          fill="url(#fht-gold)"
        />
      ))}
    </g>
  );
}

export function FiveHandsBox() {
  const box = usePerformanceBox();
  const open = useOpened(box.still);
  const [held, setHeld] = useState(false);
  const figures = /^\d+$/.test(box.score.text) ? box.score.text.padStart(3, "0") : null;
  /** A longer line takes two. */
  const long = box.line.length > 30;
  return (
    <BoxFrame
      w={W}
      h={H}
      button={{
        x: 102.5,
        y: 305,
        w: 135,
        h: 46,
        label: box.button.label,
        onPress: box.button.onPress,
        onHeld: setHeld,
      }}
    >
      <defs>
        <linearGradient id="fht-wood" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#7A3A19" />
          <stop offset="0.16" stopColor="#8A4620" />
          <stop offset="0.3" stopColor="#8F471F" />
          <stop offset="0.44" stopColor="#4A2010" />
          <stop offset="0.58" stopColor="#A94F20" />
          <stop offset="0.8" stopColor="#4A2010" />
          <stop offset="1" stopColor="#8A431C" />
        </linearGradient>
        <linearGradient id="fht-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B87C33" />
          <stop offset="0.35" stopColor="#FFE9AE" />
          <stop offset="0.7" stopColor="#D09A4A" />
          <stop offset="1" stopColor="#8A5822" />
        </linearGradient>
        <linearGradient id="fht-ring" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A6672A" />
          <stop offset="0.3" stopColor="#F0C878" />
          <stop offset="0.52" stopColor="#C58B3E" />
          <stop offset="0.72" stopColor="#FFE6A8" />
          <stop offset="1" stopColor="#A6672A" />
        </linearGradient>
        <linearGradient id="fht-felt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0A2C23" />
          <stop offset="0.32" stopColor="#0F5A44" />
          <stop offset="0.62" stopColor="#07261E" />
          <stop offset="1" stopColor="#062019" />
        </linearGradient>
        <linearGradient id="fht-flap-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3C4046" />
          <stop offset="1" stopColor="#1C1F23" />
        </linearGradient>
        <linearGradient id="fht-flap-low" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2C2F34" />
          <stop offset="1" stopColor="#121416" />
        </linearGradient>
        <filter id="fht-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="7" floodColor="#000" floodOpacity="0.65" />
        </filter>
        <clipPath id="fht-top">
          <rect x={80} y={74} width={180} height={38.8} />
        </clipPath>
        <clipPath id="fht-low">
          <rect x={80} y={114} width={180} height={42} />
        </clipPath>
        <clipPath id="fht-disc">
          <circle cx={CX} cy={CY} r={146} />
        </clipPath>
      </defs>
      <g
        style={{
          ...opening(open, box.still, "scale(0.93)", "scale(1)", 520),
          transformOrigin: `${CX}px ${CY}px`,
        }}
      >
        <g filter="url(#fht-shadow)">
          <circle cx={CX} cy={CY + 7} r={168} fill="#2C1008" stroke="#C98B3F" strokeWidth={1.2} />
          <circle cx={CX} cy={CY + 3.5} r={168.6} fill="#2C1008" stroke="#D9A54A" />
          <circle
            cx={CX}
            cy={CY}
            r={168.8}
            fill="url(#fht-wood)"
            stroke="#F0C063"
            strokeWidth={1.6}
          />
        </g>
        {Array.from({ length: 16 }, (_, i) => (
          <g key={i} transform={`translate(${CX} ${CY}) rotate(${7.5 + i * 22.5})`}>
            <rect x={-3.9} y={-166} width={7.8} height={10.4} rx={0.8} fill="url(#fht-gold)" />
            {[7.5, 15].map((a) => (
              <rect
                key={a}
                x={-3.6}
                y={-167}
                width={7.2}
                height={4.4}
                fill="#D08F57"
                transform={`rotate(${a})`}
              />
            ))}
          </g>
        ))}
        <circle
          cx={CX}
          cy={CY}
          r={148}
          fill="url(#fht-felt)"
          stroke="url(#fht-ring)"
          strokeWidth={5.4}
        />
        <circle
          cx={CX}
          cy={CY}
          r={146.6}
          fill="none"
          stroke="#7A4A1A"
          strokeOpacity={0.6}
          strokeWidth={0.7}
        />
        <g clipPath="url(#fht-disc)">
          <path d={FLECKS} stroke="#CDEFDD" strokeOpacity={0.42} strokeWidth={0.8} />
        </g>
        {SUITS.map((s) => (
          <path
            key={s.suit}
            d={signedSuitPath(s.suit)}
            transform={`translate(${s.x} ${s.y}) scale(13.5)`}
            fill={s.suit === 1 || s.suit === 2 ? "#FF8B6E" : "#FFF3C6"}
          />
        ))}

        <rect
          x={83.7}
          y={66.6}
          width={172.6}
          height={95.4}
          rx={8}
          fill="#24140C"
          stroke="#E8B85C"
          strokeWidth={1.6}
        />
        {figures ? (
          [...figures].map((d, i) => (
            <Flap key={i} x={92.5 + i * 53.5} digit={d} still={box.still} />
          ))
        ) : (
          <FitText x={CX} y={114} max={150} size={26} text={box.score.text} fill={CREAM} />
        )}

        {WELLS.map((place, i) => {
          const part = box.parts[i];
          if (!part) return null;
          // A lone part takes the middle.
          const well = box.parts.length === 1 ? { ...place, x: CX } : place;
          const two = part.name.includes(" ") && part.name.length > 17;
          // "Rows with a hand" keeps one line (the line plate comes up under a second), drawn in from the rim.
          const wide = !two && part.name.length > 13;
          return (
            <g key={well.x}>
              <circle
                cx={well.x}
                cy={202.6}
                r={40.4}
                fill="#04100D"
                stroke="#A9803F"
                strokeWidth={1.2}
              />
              {part.text !== "" && (
                <g
                  style={{
                    ...opening(
                      open,
                      box.still,
                      "translateY(-46px) scale(1.35)",
                      "translateY(0) scale(1)",
                      420,
                      420 + i * 260,
                    ),
                    transformOrigin: `${well.x}px 197px`,
                  }}
                >
                  {[4, 3, 2, 1, 0].map((n) => (
                    <g key={n} transform={`translate(${well.x} ${197 + n * 1.9})`}>
                      <circle r={33} fill="#10151C" />
                      <circle r={32.6} fill={n ? well.low : well.top} />
                      <path d={NOTCHES} fill={n % 2 ? "#CFC6B4" : "#FFF8E8"} />
                    </g>
                  ))}
                  <circle
                    cx={well.x}
                    cy={197}
                    r={24}
                    fill={well.top}
                    stroke="#FFF8E8"
                    strokeWidth={1.1}
                  />
                  <circle
                    cx={well.x}
                    cy={197}
                    r={21.4}
                    fill="none"
                    stroke="#FFF8E8"
                    strokeOpacity={0.5}
                    strokeWidth={0.7}
                  />
                  <FitText x={well.x} y={197} max={39} size={22} text={part.text} fill="#FFF8E8" />
                </g>
              )}
              <FitText
                x={wide ? well.x + (CX - well.x) * 0.1 : well.x}
                y={two ? 257.6 : 250.6}
                max={wide ? 102 : 112}
                size={14.5}
                text={part.name}
                fill={CREAM}
                twoLines={two}
              />
            </g>
          );
        })}

        <rect
          x={59}
          y={long ? 268.6 : 277.6}
          width={222}
          height={long ? 32.6 : 23.6}
          rx={11.8}
          fill="#052019"
          stroke="#8A6A34"
          strokeWidth={0.9}
        />
        <FitText
          x={CX}
          y={long ? 285.2 : 289.6}
          max={204}
          size={long ? 13 : 15}
          text={box.line}
          fill={CREAM}
          twoLines={long}
        />
        <g transform={held ? "translate(0 1.5)" : undefined}>
          <rect x={102.5} y={307} width={135} height={44.6} rx={22} fill="#2A0F06" />
          <rect
            x={103.5}
            y={305.5}
            width={133}
            height={43}
            rx={21.5}
            fill="url(#fht-gold)"
            stroke="#5A2A10"
          />
          <rect x={107.5} y={309.5} width={125} height={35} rx={17.5} fill="#54260F" />
          <FitText x={CX} y={327.4} max={112} size={18} text={box.button.label} fill={CREAM} />
        </g>
      </g>
    </BoxFrame>
  );
}
