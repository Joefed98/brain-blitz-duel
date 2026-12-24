/**
 * Free Cell's performance box as signed (24 Dec 2026): a blue stitched card wallet that opens on the table. The score is
 * the engraved card in its left pocket, the scoring parts are the slips in the right, the result line is on the strap and
 * the snap tab goes on. The same wallet for a win and a loss; every figure comes from `usePerformanceBox()`.
 */
import { useMemo, useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { signedSuitPath } from "@/lib/arcade/cards/signedSuitPath";
import { BoxFrame, FitText, opening, useOpened } from "./boxText";

const W = 346;
const H = 276;
const INK = "#16294A";
const LINEN = "#D9C79B";
const SUITS = [0, 1, 3, 2] as const;

/** The engraved rosette behind the score: thirty turned ellipses, one path. */
function rosette(cx: number, cy: number, r: number): string {
  let d = "";
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI;
    const ox = Math.cos(a) * r;
    const oy = Math.sin(a) * r;
    const deg = (a * 180) / Math.PI;
    d += `M${(cx - ox).toFixed(1)} ${(cy - oy).toFixed(1)}A${r} ${(r * 0.3).toFixed(1)} ${deg.toFixed(1)} 1 1 ${(cx + ox).toFixed(1)} ${(cy + oy).toFixed(1)}A${r} ${(r * 0.3).toFixed(1)} ${deg.toFixed(1)} 1 1 ${(cx - ox).toFixed(1)} ${(cy - oy).toFixed(1)}`;
  }
  return d;
}

function Leather({
  x,
  y,
  w,
  h,
  r = 8,
  fill = "url(#fcw-leather)",
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  fill?: string;
}) {
  return (
    <>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={r}
        fill={fill}
        stroke="#8A6A3E"
        strokeWidth={0.9}
      />
      <rect
        x={x + 3.6}
        y={y + 3.6}
        width={w - 7.2}
        height={h - 7.2}
        rx={r - 2.5}
        fill="none"
        stroke={LINEN}
        strokeOpacity={0.85}
        strokeWidth={0.9}
        strokeDasharray="4.2 3"
      />
    </>
  );
}

export function FreecellBox() {
  const box = usePerformanceBox();
  const open = useOpened(box.still);
  const [held, setHeld] = useState(false);
  const engraving = useMemo(() => rosette(70, 113, 54), []);
  const digits = /^\d+$/.test(box.score.text);
  return (
    <BoxFrame
      w={W}
      h={H}
      button={{
        x: 156,
        y: 226,
        w: 170,
        h: 47,
        label: box.button.label,
        onPress: box.button.onPress,
        onHeld: setHeld,
      }}
    >
      <defs>
        <linearGradient id="fcw-leather" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#3D5C86" />
          <stop offset="0.45" stopColor="#2A4468" />
          <stop offset="1" stopColor="#1D3352" />
        </linearGradient>
        <linearGradient id="fcw-strap" x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#27405F" />
          <stop offset="0.5" stopColor="#0E1C38" />
          <stop offset="1" stopColor="#081128" />
        </linearGradient>
        <linearGradient id="fcw-slip" x1="0" y1="0" x2="0.1" y2="1">
          <stop offset="0" stopColor="#FFF9E6" />
          <stop offset="0.6" stopColor="#F3E6C6" />
          <stop offset="1" stopColor="#CDB58A" />
        </linearGradient>
        <linearGradient id="fcw-snap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A5A22" />
          <stop offset="0.3" stopColor="#FFE9B0" />
          <stop offset="0.5" stopColor="#9A6428" />
          <stop offset="0.72" stopColor="#FFE0A0" />
          <stop offset="1" stopColor="#7A4C1C" />
        </linearGradient>
        <filter id="fcw-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#000" floodOpacity="0.55" />
        </filter>
        <filter id="fcw-small" x="-10%" y="-10%" width="120%" height="140%">
          <feDropShadow
            dx="0"
            dy="1.4"
            stdDeviation="1.1"
            floodColor="#020816"
            floodOpacity="0.6"
          />
        </filter>
        <clipPath id="fcw-pocket">
          <rect x="10" y="10" width="120" height="196" />
        </clipPath>
      </defs>

      {/* The spine and the dark lining between the two leaves. */}
      <rect x={128} y={11} width={46} height={196} fill="#0B142A" />
      <g filter="url(#fcw-shadow)">
        <g
          style={{
            ...opening(open, box.still, "rotate(-14deg)", "rotate(-4.2deg)"),
            transformOrigin: "150px 262px",
          }}
        >
          <g transform="translate(20 -1)">
            <rect
              x={0}
              y={5}
              width={140}
              height={241}
              rx={8}
              fill="#0B142A"
              stroke="#A8783C"
              strokeWidth={1.2}
            />
            <Leather x={0} y={2} w={140} h={240} />
            {SUITS.map((s, i) => (
              <g key={s} transform={`translate(${11 + i * 29.6} 12)`}>
                <rect width={26} height={34} rx={3} fill="#FFF8E4" />
                <path
                  d={signedSuitPath(s)}
                  transform="translate(13 13.5) scale(14.5)"
                  fill={s === 1 || s === 2 ? "#B51C34" : INK}
                />
              </g>
            ))}
            <g clipPath="url(#fcw-pocket)">
              <g style={opening(open, box.still, "translateY(26px)", "translateY(0)", 520, 180)}>
                <rect
                  x={11}
                  y={38}
                  width={118}
                  height={170}
                  fill="url(#fcw-slip)"
                  stroke="#0B142A"
                  strokeWidth={1.2}
                />
                <path
                  d={engraving}
                  fill="none"
                  stroke="#B99B66"
                  strokeOpacity={0.5}
                  strokeWidth={0.45}
                />
                <path d="M22 50H118M22 176H118" stroke="#B9824A" strokeWidth={0.9} />
                <FitText
                  x={70}
                  y={112}
                  max={98}
                  size={digits ? 50 : 25}
                  text={box.score.text}
                  fill={INK}
                  weight={900}
                  stretch={digits ? 112 : 100}
                />
              </g>
            </g>
          </g>
        </g>
        <g
          style={{
            ...opening(open, box.still, "rotate(14deg)", "rotate(4.8deg)"),
            transformOrigin: "176px 262px",
          }}
        >
          <g transform="translate(148 0)">
            <Leather x={-2} y={2} w={177} h={240} />
            {box.parts.slice(0, 3).map((part, i) => (
              <g key={part.name} transform={`translate(8 ${14 + i * 53})`}>
                <rect
                  x={-4}
                  y={-5}
                  width={164}
                  height={64}
                  rx={7}
                  fill="#1D3352"
                  stroke={LINEN}
                  strokeOpacity={0.75}
                  strokeWidth={0.8}
                  strokeDasharray="4.2 3"
                />
                <rect
                  width={155}
                  height={45}
                  rx={5}
                  fill="url(#fcw-slip)"
                  filter="url(#fcw-small)"
                />
                <path d="M110 6V39" stroke="#B9824A" strokeWidth={0.8} />
                <FitText
                  x={11}
                  y={22}
                  max={95}
                  size={15.5}
                  text={part.name}
                  fill={INK}
                  anchor="start"
                  twoLines
                />
                <FitText
                  x={132}
                  y={22}
                  max={40}
                  size={20}
                  text={part.shown === null ? "" : String(part.shown)}
                  fill="#1F4C7C"
                  weight={900}
                  stretch={110}
                />
              </g>
            ))}
          </g>
        </g>
        <rect
          x={153}
          y={7}
          width={11}
          height={196}
          rx={5}
          fill="#1B3557"
          stroke="#0A1730"
          strokeWidth={0.8}
        />
        <rect x={156} y={10} width={2.4} height={190} rx={1.2} fill="#4E719C" opacity={0.7} />
      </g>

      <g filter="url(#fcw-shadow)">
        <Leather x={17} y={185} w={311} h={43} r={5} fill="url(#fcw-strap)" />
        <FitText x={172.5} y={206.5} max={288} size={16} text={box.line} fill="#FFF3D6" />
        <g transform={held ? "translate(0 1.5)" : undefined}>
          <Leather x={156} y={226} w={170} h={47} r={7} fill="url(#fcw-strap)" />
          <FitText x={226} y={249.5} max={116} size={18.5} text={box.button.label} fill="#FFF3D6" />
          <circle
            cx={300}
            cy={249.5}
            r={12}
            fill="url(#fcw-snap)"
            stroke="#5A3A16"
            strokeWidth={0.8}
          />
          <circle
            cx={300}
            cy={249.5}
            r={7.6}
            fill="url(#fcw-snap)"
            stroke="#6E4820"
            strokeWidth={0.7}
          />
        </g>
      </g>
    </BoxFrame>
  );
}
