/**
 * Mahjong Solitaire's performance box as signed (24 Dec 2026): a red lacquer cabinet edged in gold. The score is cut into
 * the big ivory tile beside its counting sticks, each scoring part is an ivory bar that slides across its drawer, and the
 * button is the jade tile at the foot. The same cabinet for a win and a loss; every figure comes from
 * `usePerformanceBox()`, and it has no turning-number counter (Joe).
 */
import { useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxFrame, FitText, opening, useOpened } from "./boxText";

const W = 294;
const H = 386;
const OUTER =
  "M65.5 2H230.5L254 25V138L275 158V268L294 287V325H234.5L221.5 378H75L61.5 325H2V287L21 268V158L42 138V25Z";
const INNER =
  "M70.5 9.5H225.5L246.5 30.5V138.5L267 159V266L284 284V319.5H229.5L216.8 369.8H79.3L66.5 319.5H12V284L30 266V159L49.5 138.5V30.5Z";

/** The ivory's fine specks: fixed places, one path. */
const SPECKS = Array.from({ length: 46 }, (_, i) => {
  const x = (i * 61.8) % 200;
  const y = (i * 37.7) % 96;
  return `M${x.toFixed(1)} ${y.toFixed(1)}h${i % 3 ? 0.9 : 1.5}`;
}).join("");

const PIPS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0]],
  [
    [-2.5, -12.5],
    [2.5, -12.5],
    [-2.5, -4],
    [2.5, -4],
    [-2.5, 4.4],
    [2.5, 4.4],
    [-2.5, 13],
    [2.5, 13],
  ],
  [
    [0, -20],
    [0, -10],
    [0, 0],
    [0, 10],
    [0, 20],
  ],
];

function Medal({ y }: { y: number }) {
  return (
    <>
      <path d={`M31 ${y}H53M69 ${y}H91`} stroke="#C99A5E" strokeWidth={0.9} />
      <circle cx={61} cy={y} r={3.7} fill="#FFF9E8" stroke="#1C6B4C" strokeWidth={1.3} />
      <circle cx={61} cy={y} r={1.7} fill="#B3221F" />
    </>
  );
}

export function MahjongBox() {
  const box = usePerformanceBox();
  const open = useOpened(box.still);
  const [held, setHeld] = useState(false);
  const digits = /^\d+$/.test(box.score.text);
  return (
    <BoxFrame
      w={W}
      h={H}
      tall={40.7}
      button={{
        x: 79,
        y: 322,
        w: 138,
        h: 47,
        label: box.button.label,
        onPress: box.button.onPress,
        onHeld: setHeld,
      }}
    >
      <defs>
        <linearGradient id="mjc-lacquer" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E5502C" />
          <stop offset="0.2" stopColor="#8E1712" />
          <stop offset="0.42" stopColor="#A9251A" />
          <stop offset="0.6" stopColor="#6A0D0D" />
          <stop offset="0.82" stopColor="#A3231A" />
          <stop offset="1" stopColor="#D8472A" />
        </linearGradient>
        <linearGradient id="mjc-lining" x1="0" y1="0" x2="0.12" y2="1">
          <stop offset="0" stopColor="#240A0B" />
          <stop offset="0.36" stopColor="#571012" />
          <stop offset="0.7" stopColor="#2C0809" />
          <stop offset="1" stopColor="#120304" />
        </linearGradient>
        <linearGradient id="mjc-ivory" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#FFF1CC" />
          <stop offset="0.35" stopColor="#FFFDF5" />
          <stop offset="1" stopColor="#F1DDB4" />
        </linearGradient>
        <linearGradient id="mjc-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFDF2" />
          <stop offset="0.32" stopColor="#F0DDB6" />
          <stop offset="0.62" stopColor="#FFFBEE" />
          <stop offset="1" stopColor="#DDB57A" />
        </linearGradient>
        <linearGradient id="mjc-stick" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D8B684" />
          <stop offset="0.35" stopColor="#FFFBEC" />
          <stop offset="1" stopColor="#E3C595" />
        </linearGradient>
        <linearGradient id="mjc-rod" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFBEC" />
          <stop offset="0.55" stopColor="#F8E7C4" />
          <stop offset="1" stopColor="#BF9258" />
        </linearGradient>
        <linearGradient id="mjc-bamboo" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5C3711" />
          <stop offset="0.2" stopColor="#B27F33" />
          <stop offset="0.35" stopColor="#EBC26E" />
          <stop offset="0.6" stopColor="#A87330" />
          <stop offset="0.82" stopColor="#E2B461" />
          <stop offset="1" stopColor="#5C3711" />
        </linearGradient>
        <linearGradient id="mjc-cut" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#A81A14" />
          <stop offset="1" stopColor="#BE261B" />
        </linearGradient>
        <linearGradient id="mjc-jade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2F7D63" />
          <stop offset="0.45" stopColor="#0B4334" />
          <stop offset="0.6" stopColor="#0D4C3A" />
          <stop offset="1" stopColor="#1B6A51" />
        </linearGradient>
        <filter id="mjc-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.6" />
        </filter>
        <filter id="mjc-small" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.8" floodColor="#0C0202" floodOpacity="0.75" />
        </filter>
        <clipPath id="mjc-drawers">
          <rect x={30.5} y={153} width={236} height={122} />
        </clipPath>
      </defs>

      <g filter="url(#mjc-shadow)">
        <path
          d={OUTER}
          transform="translate(0 6)"
          fill="#4E0A0B"
          stroke="#8C5A22"
          strokeWidth={0.8}
        />
        <path
          d={OUTER}
          fill="url(#mjc-lacquer)"
          stroke="#E9B85F"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
        <path
          d={INNER}
          fill="url(#mjc-lining)"
          stroke="#D69D49"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      </g>

      {PIPS.map((pips, i) => (
        <g
          key={i}
          style={{
            ...opening(
              open,
              box.still,
              `rotate(${[-7, 2, 9][i]}deg)`,
              "rotate(0deg)",
              480,
              60 + i * 50,
            ),
            transformOrigin: `${69 + i * 16}px 136px`,
          }}
        >
          <g transform={`translate(${69 + i * 16} 87.5)`} filter="url(#mjc-small)">
            <rect x={-6} y={-48.5} width={12} height={97.5} rx={2.4} fill="url(#mjc-stick)" />
            {pips.map(([x, y]) => (
              <circle
                key={`${x}:${y}`}
                cx={x}
                cy={y}
                r={i === 1 ? 1.7 : 2.3}
                fill={i === 1 ? "#1B2B52" : "#AE1F33"}
              />
            ))}
          </g>
        </g>
      ))}

      <g
        style={{
          ...opening(
            open,
            box.still,
            "translateY(-12px) rotate(-8deg)",
            "translateY(0) rotate(0deg)",
            560,
          ),
          transformOrigin: "177px 90px",
        }}
      >
        <g transform="translate(116 26)">
          <g filter="url(#mjc-small)">
            <path d="M1 88H121V108Q121 115 114 115H8Q1 115 1 108Z" fill="url(#mjc-bamboo)" />
            <path
              d="M7 104v7M11 105v6M16 104v8M20 105v5M25 104v6M29 103v7M33 105v6M38 105v7M44 104v5M50 104v7M56 103v9M61 105v5M66 105v7M71 104v6M76 104v5M81 103v7M86 105v6M90 104v8M96 104v6M103 103v8M108 105v5M113 104v6"
              stroke="#6B4416"
              strokeOpacity={0.55}
              strokeWidth={0.9}
            />
            <rect x={0.6} y={7} width={120.8} height={94} rx={8} fill="#D9B679" />
          </g>
          <rect
            width={122}
            height={97.5}
            rx={8}
            fill="url(#mjc-ivory)"
            stroke="#FFFDF2"
            strokeWidth={0.8}
          />
          <path
            d={SPECKS}
            transform="translate(5 3) scale(0.56 0.94)"
            stroke="#C9A878"
            strokeOpacity={0.45}
            strokeWidth={0.7}
          />
          <rect
            x={5}
            y={4.5}
            width={112}
            height={88}
            rx={5}
            fill="none"
            stroke="#DDC190"
            strokeWidth={0.8}
          />
          <Medal y={14.7} />
          <Medal y={83} />
          {/* Cut into the ivory: its shaded lip above left, the lit one below right, then the red floor. */}
          {(digits
            ? ([
                [-0.9, -1.1, "#4A2411"],
                [0.9, 1.1, "#FFFDF2"],
                [0, 0, "#8E1610"],
                [0.4, 0.7, "url(#mjc-cut)"],
              ] as const)
            : ([[0, 0, "#B4231A"]] as const)
          ).map(([dx, dy, fill]) => (
            <FitText
              key={fill}
              x={61 + dx}
              y={48.6 + dy}
              max={digits ? 150 : 104}
              size={digits ? 67 : 26}
              text={box.score.text}
              fill={fill}
              weight={digits ? 620 : 760}
              stretch={digits ? 66 : 100}
              {...(digits ? { style: { letterSpacing: "0.05em" } } : {})}
            />
          ))}
        </g>
      </g>

      {box.parts.slice(0, 2).map((part, i) => {
        const right = i % 2 === 1;
        const top = 152.6 + i * 63;
        return (
          <g key={part.name}>
            <rect
              x={31}
              y={top}
              width={235}
              height={58.5}
              rx={4}
              fill="#1C0506"
              stroke="#9B6426"
              strokeWidth={0.8}
            />
            {[0, 1, 2].map((r) => (
              <rect
                key={r}
                x={right ? 40 : 226}
                y={top + 7.5 + r * 16}
                width={32}
                height={12}
                rx={2.6}
                fill="url(#mjc-rod)"
              />
            ))}
            <g clipPath="url(#mjc-drawers)">
              <g
                style={opening(
                  open,
                  box.still,
                  `translateX(${right ? 34 : -34}px)`,
                  "translateX(0)",
                  520,
                  120 + i * 90,
                )}
              >
                <g transform={`translate(${right ? 66.5 : 30.8} ${top + 3.5})`}>
                  <rect y={5} width={199} height={49} rx={6} fill="#7E471C" />
                  <rect y={2.5} width={199} height={48.5} rx={6} fill="#C68F4B" />
                  <rect
                    width={199}
                    height={49}
                    rx={6}
                    fill="url(#mjc-bar)"
                    stroke="#E9C384"
                    strokeWidth={0.9}
                  />
                  <path
                    d={SPECKS}
                    transform="scale(0.98 0.48) translate(1 2)"
                    stroke="#C9A878"
                    strokeOpacity={0.45}
                    strokeWidth={0.8}
                  />
                  <rect
                    x={right ? 4 : 135}
                    y={4.6}
                    width={59.5}
                    height={40}
                    rx={4}
                    fill={right ? "#0C4434" : "#AE1F33"}
                    stroke="#FFF6DF"
                    strokeWidth={0.7}
                  />
                  <FitText
                    x={right ? 33.7 : 164.8}
                    y={24.6}
                    max={52}
                    size={22}
                    text={part.text}
                    fill="#FFF6DF"
                    weight={900}
                    stretch={110}
                  />
                  <FitText
                    x={right ? 129 : 68}
                    y={24.6}
                    max={right ? 118 : 112}
                    size={right ? 18 : 16.5}
                    text={part.name}
                    fill={right ? "#0C4434" : "#AE1F33"}
                    twoLines
                  />
                </g>
              </g>
            </g>
          </g>
        );
      })}

      <FitText x={148} y={302.5} max={262} size={16.5} text={box.line} fill="#FFF6DF" />
      <g transform={held ? "translate(0 1.5)" : undefined}>
        <g filter="url(#mjc-small)">
          <rect
            x={79}
            y={323.5}
            width={138}
            height={45}
            rx={4}
            fill="url(#mjc-jade)"
            stroke="#0A3A2B"
            strokeWidth={0.8}
          />
        </g>
        <rect
          x={82}
          y={326.4}
          width={132}
          height={39.2}
          rx={3}
          fill="none"
          stroke="#B9E0C6"
          strokeOpacity={0.75}
          strokeWidth={0.8}
        />
        <FitText x={148} y={346.4} max={122} size={18} text={box.button.label} fill="#FFF6DF" />
      </g>
    </BoxFrame>
  );
}
