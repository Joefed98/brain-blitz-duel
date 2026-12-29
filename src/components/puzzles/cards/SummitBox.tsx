/**
 * Summit's performance box as signed (24 Dec 2026): a green enamel plaque cut as three gold-capped peaks. The score
 * stands under the middle summit, each scoring part is a banner that rolls down from its gold rod, and the button is
 * the gold plate at the foot. The same plaque for a win and a loss; every figure comes from `usePerformanceBox()`.
 */
import { useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { BoxFrame, FitText, opening, useOpened } from "./boxText";

const W = 339;
const H = 364;
const OUTLINE =
  "M169 1L236 102L277.7 47L338 152V227.5L300.7 264.5V320L220 356.5H118.3L37.7 320V264.5L1 227.5V152L60 65L96.5 110.5Z";
const CAPS = [
  "M169 1L122.3 70L149 58.3L169 28.3L190.7 56.7L212.3 71.3Z",
  "M60 65L15.7 133L40.7 123.3L60 92.7L80.7 120L103.3 136.7Z",
  "M277.7 47L230 118.3L257.3 105L277.7 74.3L297.3 100L320 120.3Z",
];
const SHINES = [
  "M168.6 5L160.5 12.5L135 57L157 32Z",
  "M59.6 69L51.5 76L26 121L48 96Z",
  "M277.3 51L269 58L243.5 103L266 78Z",
];
/** A small star on each summit. */
const GLINTS = [
  [169, 10.5],
  [60, 74.5],
  [277.7, 56.5],
].map(
  ([x, y]) => `M${x} ${y! - 6}l1.7 4.3l4.3 1.7l-4.3 1.7l-1.7 4.3l-1.7 -4.3l-4.3 -1.7l4.3 -1.7z`,
);
/** The paper's specks. */
const GRAIN = Array.from({ length: 34 }, (_, i) => {
  const x = 3 + ((i * 61.8) % 95);
  const y = 3 + ((i * 38.3) % 100);
  return `M${x.toFixed(1)} ${y.toFixed(1)}h${i % 3 ? 0.8 : 1.4}`;
}).join("");
const BANNERS = [
  { x: 12, y: 150.5, h: 121 },
  { x: 118, y: 120.3, h: 120.5 },
  { x: 224, y: 137, h: 120.5 },
] as const;
const BW = 102;

const SPECKS = Array.from({ length: 420 }, (_, i) => {
  const x = (i * 137.5) % 339;
  const y = (i * 61.8 + i * i * 0.37) % 356;
  return `M${x.toFixed(1)} ${y.toFixed(1)}l1.3 .8`;
}).join("");

export function SummitBox() {
  const box = usePerformanceBox();
  const open = useOpened(box.still);
  const [held, setHeld] = useState(false);
  return (
    <BoxFrame
      w={W}
      h={H}
      tall={47.5}
      button={{
        x: 84,
        y: 312,
        w: 170,
        h: 45,
        label: box.button.label,
        onPress: box.button.onPress,
        onHeld: setHeld,
      }}
    >
      <defs>
        <linearGradient id="smt-enamel" x1="0.1" y1="0" x2="0.32" y2="1">
          <stop offset="0" stopColor="#04261F" />
          <stop offset="0.2" stopColor="#0A4537" />
          <stop offset="0.38" stopColor="#157A60" />
          <stop offset="0.5" stopColor="#0C4F3F" />
          <stop offset="0.68" stopColor="#042A24" />
          <stop offset="1" stopColor="#061C16" />
        </linearGradient>
        <linearGradient id="smt-cap" x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor="#FBE6A0" />
          <stop offset="0.5" stopColor="#DDA94F" />
          <stop offset="0.78" stopColor="#B4803A" stopOpacity="0.8" />
          <stop offset="1" stopColor="#A9752E" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="smt-shine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FFF6D8" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="smt-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A47D4D" />
          <stop offset="0.1" stopColor="#BC9A6B" />
          <stop offset="0.24" stopColor="#E3CCA4" />
          <stop offset="0.42" stopColor="#FCF0D6" />
          <stop offset="0.68" stopColor="#FFFDF6" />
          <stop offset="1" stopColor="#EACF95" />
        </linearGradient>
        <linearGradient id="smt-rod" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B87C33" />
          <stop offset="0.35" stopColor="#FFE9AE" />
          <stop offset="0.7" stopColor="#CC923F" />
          <stop offset="1" stopColor="#7A4C1C" />
        </linearGradient>
        <linearGradient id="smt-plate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8692D" />
          <stop offset="0.24" stopColor="#F7D489" />
          <stop offset="0.52" stopColor="#BF823A" />
          <stop offset="0.86" stopColor="#FFE29D" />
          <stop offset="1" stopColor="#D79E4B" />
        </linearGradient>
        <filter id="smt-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.6" />
        </filter>
        <filter id="smt-small" x="-15%" y="-15%" width="130%" height="145%">
          <feDropShadow dx="0" dy="2" stdDeviation="1.6" floodColor="#02120E" floodOpacity="0.75" />
        </filter>
        <clipPath id="smt-clip">
          <path d={OUTLINE} />
        </clipPath>
        {BANNERS.map((b, i) => (
          <clipPath key={b.x} id={`smt-roll-${i}`}>
            <rect x={b.x - 6} y={b.y + 5} width={BW + 12} height={b.h + 8} />
          </clipPath>
        ))}
      </defs>

      <g filter="url(#smt-shadow)">
        <path
          d={OUTLINE}
          transform="translate(0 6)"
          fill="#2A1B0B"
          stroke="#6E4A1E"
          strokeWidth={0.8}
        />
        <path
          d={OUTLINE}
          fill="url(#smt-enamel)"
          stroke="#8A5A20"
          strokeWidth={2.6}
          strokeLinejoin="round"
        />
      </g>
      <g clipPath="url(#smt-clip)">
        <path d={SPECKS} stroke="#CDEFDD" strokeOpacity={0.42} strokeWidth={0.8} />
        {CAPS.map((d, i) => (
          <g key={d}>
            <path d={d} fill="url(#smt-cap)" />
            <path d={SHINES[i]} fill="url(#smt-shine)" />
            <path d={GLINTS[i]} fill="#FFFBEA" />
          </g>
        ))}
      </g>
      <path d={OUTLINE} fill="none" stroke="#EDC06D" strokeWidth={1.4} strokeLinejoin="round" />

      <FitText
        x={169}
        y={93.5}
        max={/^\d+$/.test(box.score.text) ? 104 : 88}
        size={/^\d+$/.test(box.score.text) ? 50.5 : 18}
        text={box.score.text}
        fill="#FFF3C6"
        weight={900}
        stretch={125}
      />

      {box.parts.slice(0, 3).map((part, i) => {
        const b = BANNERS[i]!;
        return (
          <g key={part.name} filter="url(#smt-small)">
            <g clipPath={`url(#smt-roll-${i})`}>
              <g
                style={opening(
                  open,
                  box.still,
                  "translateY(-74px)",
                  "translateY(0)",
                  620,
                  80 + i * 90,
                )}
              >
                <rect x={b.x} y={b.y} width={BW} height={b.h} fill="url(#smt-paper)" />
                <path
                  d={GRAIN}
                  transform={`translate(${b.x} ${b.y + 12})`}
                  stroke="#A8804C"
                  strokeOpacity={0.35}
                  strokeWidth={0.7}
                />
                <path
                  d={`M${b.x + 10} ${b.y + 58}h${BW - 20}`}
                  stroke="#C9A973"
                  strokeOpacity={0.75}
                  strokeWidth={1.4}
                />
                <FitText
                  x={b.x + BW / 2}
                  y={b.y + 34.5}
                  max={88}
                  size={15}
                  text={part.name}
                  fill="#0E4635"
                  twoLines
                />
                <FitText
                  x={b.x + BW / 2}
                  y={b.y + 86}
                  max={90}
                  size={26}
                  text={part.text}
                  fill="#0B4333"
                  weight={900}
                  stretch={118}
                />
                {Array.from({ length: i + 1 }, (_, n) => (
                  <path
                    key={n}
                    d={`M${b.x + BW / 2 + (n - i / 2) * 16 - 7} ${b.y + 114.5}l7 -8.5l7 8.5z`}
                    fill="#B48A40"
                  />
                ))}
              </g>
            </g>
            <rect
              x={b.x - 3.7}
              y={b.y}
              width={BW + 7.4}
              height={12}
              rx={3.4}
              fill="url(#smt-rod)"
              stroke="#4E3010"
              strokeWidth={0.8}
            />
          </g>
        );
      })}

      <FitText x={169} y={289.5} max={246} size={15.5} text={box.line} fill="#FFF6DF" />
      <g transform={held ? "translate(0 1.5)" : undefined}>
        <path
          d="M84 312.3H254L245.7 342.3L220 356H118.3L92.3 342.3Z"
          fill="url(#smt-plate)"
          stroke="#5A3813"
          strokeWidth={0.9}
          filter="url(#smt-small)"
        />
        <FitText x={169} y={333.5} max={130} size={18.5} text={box.button.label} fill="#3B2108" />
      </g>
    </BoxFrame>
  );
}
