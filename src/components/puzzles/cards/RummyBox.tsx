/**
 * Rummy Rush's performance box as signed (24 Dec 2026): a walnut card tray. The score is cut in gold on its round dial,
 * the sets and runs the hand ended with stand in two baize wells behind brass-edged ledges, the turn part has the green
 * plate under the dial, and the button is the brass bar hung from the tray's foot. The same tray for a win and a loss, a
 * well empty where there was no group. Every figure comes from `usePerformanceBox()`; the cards are a picture of the table.
 */
import { useState } from "react";

import { usePerformanceBox } from "@/components/roundEnd/performanceBox";
import { rummyEndedGroups } from "@/lib/arcade/cards/rummySigned.renderer";
import { paintSignedStanding } from "@/lib/arcade/cards/signedDeck.renderer";
import { BoxFrame, FitText, opening, useOpened } from "./boxText";

const W = 336;
const H = 340;
const CREAM = "#FFF3DA";
const GOLD = "#FFD06B";

const TRAY = "M0 113L60 79L133 76L162 68H324L336 78.5V263L318 280.5H19L0 262Z";

/** The dial's figures: gold strokes coming to a point at head and foot, each in a box 26 wide and 46 tall. */
const FIGURES = [
  "M0 11L13 0L26 11V35L13 46L0 35Z",
  "M4 9L14 0V46",
  "M0 13V8L13 0L26 8V16L0 41V46H26",
  "M0 9L13 0L26 9V16L18 22H9M18 22L26 28V37L13 46L0 37",
  "M20 46V0L0 31H27",
  "M26 0H2V20H17L26 28V37L13 46L0 38",
  "M25 8L13 0L0 9V37L13 46L26 37V28L18 20H8L0 27",
  "M0 0H26L10 46",
  "M13 0L26 8V15L18 22H8L0 15V8ZM8 22L0 29V37L13 46L26 37V29L18 22",
  "M26 19L18 26H8L0 18V8L13 0L26 8V37L13 46L1 39",
] as const;

/** The figures' size on the dial. */
const FIT = 0.89;

const CH = 124;
const faces = new Map<string, string>();
/** A card's face from the signed deck as a picture, painted once. */
function faceOf(card: number, w: number, row: number): string {
  const key = `${card}-${w}`;
  const known = faces.get(key);
  if (known !== undefined) return known;
  const c = document.createElement("canvas");
  c.width = w * 3;
  c.height = CH * 3;
  const ctx = c.getContext("2d");
  if (!ctx) return "";
  ctx.scale(3, 3);
  paintSignedStanding(ctx, card, w, CH, row);
  const url = c.toDataURL("image/webp", 0.92);
  faces.set(key, url);
  return url;
}

const WELLS = [
  { top: 77, ledge: 90.5, card: 0, sag: 10.5, lean: 11, w: 57, row: 22.3, step: 41 },
  { top: 146, ledge: 190.5, card: 136, sag: 6.5, lean: 7, w: 46, row: 14.3, step: 33.5 },
] as const;

/** The grain: long, slightly wavering lines, one path. */
const GRAIN = Array.from({ length: 58 }, (_, i) => {
  const y = 70 + i * 3.7;
  const d = ((i * 7) % 5) - 2;
  return `M0 ${y}C${90 + d * 9} ${y + d} ${190 - d * 12} ${y - d * 1.3} 336 ${y + d * 0.7}`;
}).join("");
/** The darker streaks between them, each its own place and length. */
const KNOTS = Array.from({ length: 150 }, (_, i) => {
  const y = 70 + ((i * 37.7) % 211);
  const x = ((i * 91.3) % 380) - 40;
  const long = 40 + ((i * 53) % 130);
  return `M${x.toFixed(1)} ${y.toFixed(1)}q${(long / 2).toFixed(1)} ${((i % 5) - 2) * 0.9} ${long} ${((i % 3) - 1) * 0.8}`;
}).join("");
const SPECKS = Array.from({ length: 170 }, (_, i) => {
  const x = 153 + ((i * 47.3) % 168);
  const y = (i % 2 ? 80 : 149) + ((i * 13.7) % 84) * 0.9;
  return `M${x.toFixed(1)} ${y.toFixed(1)}l.9 .7`;
}).join("");

function Screw({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4.2} fill="url(#rmy-brass)" stroke="#2A1206" strokeWidth={1} />
      <path d={`M${x - 2.4} ${y + 1.9}L${x + 2.4} ${y - 1.9}`} stroke="#4A2A0E" strokeWidth={1.3} />
    </g>
  );
}

/** One group standing in its well, fanned; it rises out of the ledge as the tray opens. */
function Fan({
  cards,
  well,
  open,
  still,
  delay,
}: {
  cards: readonly number[];
  well: (typeof WELLS)[number];
  open: boolean;
  still: boolean;
  delay: number;
}) {
  const n = cards.length;
  const step = n < 2 ? 0 : Math.min(well.step, 105 / (n - 1));
  return (
    <g style={opening(open, still, "translateY(70px)", "translateY(0)", 560, delay)}>
      {cards.map((card, i) => {
        const u = n < 2 ? 0 : (i / (n - 1)) * 2 - 1;
        const x = 238 + (i - (n - 1) / 2) * step;
        const y = well.card + well.sag * u * u;
        return (
          <image
            key={card}
            href={faceOf(card, well.w, well.row)}
            x={x - well.w / 2}
            y={y}
            width={well.w}
            height={CH}
            transform={`rotate(${u * well.lean} ${x} ${y + 64})`}
            filter="url(#rmy-small)"
          />
        );
      })}
    </g>
  );
}

export function RummyBox() {
  const box = usePerformanceBox();
  const open = useOpened(box.still);
  const [held, setHeld] = useState(false);
  const groups = rummyEndedGroups();
  const [cards, turns] = box.parts;
  const score = box.score.text;
  const figures = /^\d+$/.test(score) ? [...score].map(Number) : null;
  /** A longer line takes two. */
  const long = box.line.length > 34;
  return (
    <BoxFrame
      w={W}
      h={H}
      tall={47}
      button={{
        x: 70,
        y: 295,
        w: 198,
        h: 45,
        label: box.button.label,
        onPress: box.button.onPress,
        onHeld: setHeld,
      }}
    >
      <defs>
        <linearGradient id="rmy-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7A3218" />
          <stop offset="0.3" stopColor="#4E1D0D" />
          <stop offset="0.62" stopColor="#5E2812" />
          <stop offset="0.86" stopColor="#8A4422" />
          <stop offset="1" stopColor="#7A381B" />
        </linearGradient>
        <linearGradient id="rmy-dial" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5A2511" />
          <stop offset="0.5" stopColor="#7C3A1D" />
          <stop offset="0.85" stopColor="#8C4624" />
          <stop offset="1" stopColor="#6B3018" />
        </linearGradient>
        <linearGradient id="rmy-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A86A2A" />
          <stop offset="0.2" stopColor="#FFE3A0" />
          <stop offset="0.52" stopColor="#BE8038" />
          <stop offset="0.82" stopColor="#FFDD95" />
          <stop offset="1" stopColor="#B57830" />
        </linearGradient>
        <linearGradient id="rmy-peg" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8A5522" />
          <stop offset="0.45" stopColor="#FFEBB8" />
          <stop offset="1" stopColor="#9A6228" />
        </linearGradient>
        <linearGradient id="rmy-figure" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#FFF0C4" />
          <stop offset="0.45" stopColor="#F1CF83" />
          <stop offset="0.55" stopColor="#FFE9B2" />
          <stop offset="1" stopColor="#DDAF5C" />
        </linearGradient>
        <linearGradient id="rmy-baize" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04271E" />
          <stop offset="1" stopColor="#14604A" />
        </linearGradient>
        <filter id="rmy-shadow" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#000" floodOpacity="0.6" />
        </filter>
        <filter id="rmy-small" x="-20%" y="-15%" width="140%" height="140%">
          <feDropShadow
            dx="0"
            dy="1.5"
            stdDeviation="1.6"
            floodColor="#1A0A04"
            floodOpacity="0.55"
          />
        </filter>
        <clipPath id="rmy-tray">
          <path d={TRAY} />
        </clipPath>
        <clipPath id="rmy-round">
          <circle cx={73.5} cy={125.5} r={71} />
        </clipPath>
        {WELLS.map((w, i) => (
          <clipPath key={w.top} id={`rmy-well-${i}`}>
            <rect x={140} y={-20} width={196} height={w.ledge + 24} />
          </clipPath>
        ))}
      </defs>

      <g filter="url(#rmy-shadow)">
        <path
          d={TRAY}
          transform="translate(0 7)"
          fill="#2A0D05"
          stroke="#C8924A"
          strokeWidth={0.8}
        />
        <path d={TRAY} fill="url(#rmy-wood)" stroke="#E0AE62" strokeWidth={1.5} />
      </g>
      <g clipPath="url(#rmy-tray)" stroke="#260C04" strokeOpacity={0.42}>
        <path d={KNOTS} strokeWidth={1.1} strokeLinecap="round" fill="none" />
      </g>
      <path
        d={GRAIN}
        clipPath="url(#rmy-tray)"
        fill="none"
        stroke="#B4683A"
        strokeOpacity={0.42}
        strokeWidth={1}
      />
      {WELLS.map((w, i) => (
        <rect
          key={w.top}
          x={150.5}
          y={w.top}
          width={174}
          height={i ? 87.5 : 57}
          rx={2}
          fill="url(#rmy-baize)"
          stroke="#C99550"
          strokeWidth={1}
        />
      ))}
      <path d={SPECKS} stroke="#CDEFDD" strokeOpacity={0.42} strokeWidth={0.7} />

      <g filter="url(#rmy-small)">
        <circle
          cx={73.5}
          cy={126.2}
          r={72.6}
          fill="url(#rmy-dial)"
          stroke="#E4B268"
          strokeWidth={1.7}
        />
        <path
          d={Array.from({ length: 48 }, (_, i) => `M0 ${54 + i * 3}H147`).join("")}
          clipPath="url(#rmy-round)"
          stroke="#2E1006"
          strokeOpacity={0.42}
          strokeWidth={0.9}
        />
        <circle cx={73.5} cy={126.2} r={66} fill="none" stroke="#F0C67C" strokeWidth={0.9} />
      </g>
      <path
        d="M59.5 80L73.5 73.8L87.5 80L73.5 86.2ZM59.5 162.3L73.5 156L87.5 162.3L73.5 168.6Z"
        fill="#EDBE66"
      />
      {figures ? (
        <g
          fill="none"
          strokeLinejoin="miter"
          transform={`translate(${73.5 - ((figures.length * 38.5 - 12.5) * FIT) / 2} ${120.4 - 23 * FIT}) scale(${FIT})`}
        >
          {figures.map((d, i) => (
            <g key={i} transform={`translate(${i * 38.5} 0)`}>
              <path d={FIGURES[d]} stroke="#2C1006" strokeWidth={11} strokeLinecap="square" />
              <path
                d={FIGURES[d]}
                stroke="url(#rmy-figure)"
                strokeWidth={8.6}
                strokeLinecap="square"
              />
              {/* The cut: fine facets across each stroke, and the ridge they meet at. */}
              <path
                d={FIGURES[d]}
                stroke="#B9813A"
                strokeOpacity={0.3}
                strokeWidth={8.6}
                strokeDasharray="11 13"
              />
              <path d={FIGURES[d]} stroke="#FFF9E2" strokeOpacity={0.5} strokeWidth={0.7} />
            </g>
          ))}
        </g>
      ) : (
        <FitText x={73.5} y={121} max={118} size={20} text={score} fill="#FFE7AE" weight={900} />
      )}

      {WELLS.map((w, i) => {
        const group = groups[i];
        const part = i === 0 ? cards : undefined;
        return (
          <g key={w.ledge}>
            {group ? (
              <g clipPath={`url(#rmy-well-${i})`}>
                <Fan cards={group} well={w} open={open} still={box.still} delay={120 + i * 130} />
              </g>
            ) : null}
            <g filter="url(#rmy-small)">
              <rect
                x={146}
                y={w.ledge}
                width={187}
                height={41}
                rx={3}
                fill="url(#rmy-brass)"
                stroke="#3A1808"
                strokeWidth={1}
              />
              <rect
                x={150.5}
                y={w.ledge + 4.5}
                width={178}
                height={32}
                rx={1.5}
                fill="#412013"
                stroke="#7E4A1E"
                strokeWidth={0.8}
              />
            </g>
            {part ? (
              <>
                <FitText
                  x={158}
                  y={w.ledge + 20.5}
                  max={112}
                  size={14.5}
                  text={part.name}
                  fill={CREAM}
                  anchor="start"
                  twoLines
                />
                <FitText
                  x={319}
                  y={w.ledge + 20.5}
                  max={46}
                  size={20}
                  text={part.text}
                  fill={GOLD}
                  weight={900}
                  stretch={118}
                  anchor="end"
                />
              </>
            ) : (
              <>
                <Screw x={164} y={w.ledge + 20.5} />
                <Screw x={315} y={w.ledge + 20.5} />
              </>
            )}
          </g>
        );
      })}

      {turns ? (
        <g>
          <rect
            x={9.5}
            y={187.5}
            width={127.5}
            height={44.5}
            rx={2.5}
            fill="#0B2F25"
            stroke="#C99550"
            strokeWidth={1.2}
            filter="url(#rmy-small)"
          />
          <FitText
            x={20}
            y={210}
            max={74}
            size={14.5}
            text={turns.name}
            fill={CREAM}
            anchor="start"
            twoLines
          />
          <FitText
            x={126}
            y={210}
            max={34}
            size={17}
            text={turns.text}
            fill={GOLD}
            weight={900}
            stretch={110}
            anchor="end"
          />
        </g>
      ) : null}

      <Screw x={28.5} y={256} />
      <Screw x={308.5} y={256} />
      <FitText
        x={168.5}
        y={256.5}
        max={long ? 250 : 246}
        size={long ? 13 : 14.5}
        text={box.line}
        fill={CREAM}
        twoLines={long}
      />

      <g transform={held ? "translate(0 1.5)" : undefined}>
        {[79, 244].map((x) => (
          <rect
            key={x}
            x={x}
            y={274}
            width={16}
            height={24}
            rx={2}
            fill="url(#rmy-peg)"
            stroke="#4A2A0E"
            strokeWidth={0.8}
          />
        ))}
        <rect
          x={70}
          y={296}
          width={198}
          height={43}
          rx={10}
          fill="url(#rmy-brass)"
          stroke="#4A230C"
          strokeWidth={1}
          filter="url(#rmy-small)"
        />
        <FitText x={169} y={316.8} max={170} size={18} text={box.button.label} fill="#2A1206" />
      </g>
    </BoxFrame>
  );
}
