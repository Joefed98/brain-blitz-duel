/**
 * The Number games' lever pictures (D2, 22 Nov 2026; plan section 6.1): a small drawing of what each level changes, made
 * from the level's own settings (GAME_LEVELS through gameLevelSettings; Normal from the game's own constants), never a
 * hand-made image, so a picture cannot drift from the game. Read by P2's slot (src/lib/levels/leverPicture.tsx) through
 * its glob of ./pictures/*.tsx and this file's named export LEVER_PICTURES; nothing else imports it. Display only.
 */
import type { JSX, ReactNode } from "react";
import { gameLevelSettings } from "../gameLevels";
import type { Level } from "../levels";
import { pyramidPairLevels } from "@/lib/duel/pyramidPairs";
import { BALANCE_SHARED_LEVELS } from "@/lib/duel/balanceShared";
import { CHECKOUT_WEDGES_LEVELS } from "@/lib/duel/checkoutWedges";
import { KAKURO_NORMAL, type KakuroLevelSettings } from "@/lib/duel/numberLevels";
import { MEASURE_NORMAL, type MeasureLevelSettings } from "@/lib/duel/measureLevels";
import { BALLPARK_LINES_LEVELS } from "@/lib/duel/ballparkLines";
import { BLOW_LEVELS } from "@/lib/duel/blowFirstLevels";

export interface LeverPictureProps {
  level: Level;
  /** The drawing's width and height in CSS pixels (square). */
  size?: number | undefined;
}

type Picture = (props: LeverPictureProps) => JSX.Element;

const INK = "var(--jz-text-2)";
const DIM = "var(--jz-text-3)";
const GOLD = "var(--jz-gold)";
const RED = "var(--jz-red)";

/** A square SVG with a 100-unit view box. */
function Frame({ size = 64, label, children }: { size?: number | undefined; label: string; children: ReactNode }): JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label} data-lever-picture="">
      {children}
    </svg>
  );
}

/** Counterweight: a group's scales with their notches, over the one tray they share (a gold weight stays on it). */
const balance: Picture = ({ level, size }) => {
  const l = BALANCE_SHARED_LEVELS[level];
  const step = 86 / l.pegs;
  const gap = 66 / l.scales;
  const w = 88 / l.tray;
  return (
    <Frame size={size} label={`${l.scales} scales of ${l.pegs} holes sharing ${l.tray} weights${l.spare ? ", one stays on the tray" : ""}${l.hide ? ", totals hidden" : ""}`}>
      {Array.from({ length: l.scales }, (_, s) => (
        <g key={s}>
          <rect x={6} y={14 + s * gap} width={88} height={4} rx={2} fill={INK} />
          <polygon points={`50,${16 + s * gap} 45,${26 + s * gap} 55,${26 + s * gap}`} fill={DIM} />
          {Array.from({ length: l.pegs }, (_, i) => (
            <rect key={i} x={7 + i * step + step / 2 - 1} y={10 + s * gap} width={2} height={4} fill={DIM} />
          ))}
        </g>
      ))}
      {Array.from({ length: l.tray }, (_, i) => (
        <rect key={`t${i}`} x={6 + i * w} y={80} width={w - 3} height={13} rx={2} fill={l.spare && i === l.tray - 1 ? GOLD : INK} />
      ))}
    </Frame>
  );
};

/** Exact: one plate a target in the round, and the six numbers under them. */
const target: Picture = ({ level, size }) => {
  const s = level === "normal" ? null : gameLevelSettings<{ rounds?: unknown[]; target?: readonly [number, number] }>("target", level);
  const targets = s?.rounds?.length ?? 1;
  const twoDigit = !!s?.target && s.target[1] < 100;
  const w = 86 / targets;
  return (
    <Frame size={size} label={`${targets === 1 ? "one target" : `${targets} targets in a row`}${twoDigit ? ", two digits" : ""}`}>
      {Array.from({ length: targets }, (_, i) => (
        <rect key={i} x={7 + i * w} y={8} width={w - 4} height={34} rx={6} fill={i === 0 ? GOLD : DIM} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={`t${i}`} x={7 + (i % 3) * 30} y={52 + Math.floor(i / 3) * 24} width={26} height={20} rx={4} fill={INK} />
      ))}
    </Frame>
  );
};

/** Operator: the first equation's numbers and its gaps (gold circles for signs, gold squares for numbers). */
const equation: Picture = ({ level, size }) => {
  type Line = { count: number; numberGaps: number; signGaps: number };
  const s = level === "normal" ? null : gameLevelSettings<{ lines: readonly Line[] }>("equation", level);
  // Normal's first equation (operatorGaps.server.ts OPERATOR_GAP_RECIPES[0]): three numbers, both signs open.
  const line: Line = s?.lines[0] ?? { count: 3, numberGaps: 0, signGaps: 2 };
  const slots = line.count * 2 - 1;
  const w = 92 / slots;
  return (
    <Frame size={size} label={`${line.count} numbers, ${line.signGaps + line.numberGaps} gaps`}>
      {Array.from({ length: slots }, (_, i) => {
        const isSign = i % 2 === 1;
        const k = Math.floor(i / 2);
        const open = isSign ? k < line.signGaps : k < line.numberGaps;
        return isSign ? (
          <circle key={i} cx={4 + i * w + w / 2} cy={50} r={w / 2.6} fill={open ? GOLD : DIM} />
        ) : (
          <rect key={i} x={4 + i * w + 1} y={50 - w / 2} width={w - 2} height={w} rx={2} fill={open ? GOLD : INK} />
        );
      })}
    </Frame>
  );
};

/** Integer Pyramid: the two pyramids (given stones filled, empty ones outlined) and the links between them. */
const numpyramid: Picture = ({ level, size }) => {
  const l = pyramidPairLevels()[level];
  const cell = 9.5;
  const stones: JSX.Element[] = [];
  ([0, 1] as const).forEach((side) => {
    const rows = l.rows[side];
    const cells = (rows * (rows + 1)) / 2;
    const top = side ? 56 : 4;
    let n = 0;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c <= r; c++, n++) {
        const empty = (n * 7) % cells < l.empty[side] + l.links;
        stones.push(<rect key={`${side}:${n}`} x={50 - ((r + 1) * cell) / 2 + c * cell} y={top + r * cell} width={cell - 1.5} height={cell - 1.5} rx={1.5} fill={empty ? "none" : INK} stroke={empty ? GOLD : "none"} strokeWidth={1.2} />);
      }
  });
  return (
    <Frame size={size} label={`Pyramids of ${l.rows[0]} and ${l.rows[1]} rows, ${l.links === 1 ? "one linked brick" : "two linked bricks"}${l.common ? ", one tray" : ""}`}>
      {stones}
      {Array.from({ length: l.links }, (_, i) => (
        <path key={`l${i}`} d={i ? "M82 30 C96 45 96 70 78 84" : "M18 30 C4 45 4 70 22 84"} fill="none" stroke={GOLD} strokeWidth={2.5} />
      ))}
    </Frame>
  );
};

/** Brimful: the first puzzle's jugs and whether the tap is there. */
const measure: Picture = ({ level, size }) => {
  const s = (level === "normal" ? MEASURE_NORMAL : gameLevelSettings<MeasureLevelSettings>("measure", level)) ?? MEASURE_NORMAL;
  const board = "boards" in s ? s.boards[0]! : { jugs: 2, tap: true };
  const w = 70 / board.jugs;
  return (
    <Frame size={size} label={`${board.jugs} jugs${board.tap ? " and the tap" : ", no tap"}`}>
      {board.tap ? <rect x={8} y={6} width={30} height={8} rx={3} fill={GOLD} /> : null}
      {Array.from({ length: board.jugs }, (_, i) => (
        <rect key={i} x={15 + i * w} y={30 + i * 8} width={w - 6} height={62 - i * 8} rx={4} fill="none" stroke={INK} strokeWidth={3} />
      ))}
    </Frame>
  );
};

/** Checkout: the board's wedges (uneven numbers drawn uneven), its minus wedges red, a closed one dark, and its targets. */
const checkout: Picture = ({ level, size }) => {
  const l = CHECKOUT_WEDGES_LEVELS[level];
  const odd = l.wedges !== "standard";
  const targets = l.limits[0]!;
  return (
    <Frame size={size} label={`${targets.length} targets on ${l.wedges === "standard" ? "a standard board" : l.wedges === "negative" ? "uneven numbers with minus wedges" : "uneven numbers"}${l.exact ? ", exact dart counts" : ""}`}>
      {Array.from({ length: 20 }, (_, i) => {
        const a0 = (2 * Math.PI * i) / 20 - Math.PI / 2;
        const a1 = a0 + (2 * Math.PI) / 20;
        const r = odd ? 26 + ((i * 7) % 5) * 3 : 34;
        const minus = l.wedges === "negative" && (i === 3 || i === 12);
        return <path key={i} d={`M50 44 L${50 + r * Math.cos(a0)} ${44 + r * Math.sin(a0)} L${50 + r * Math.cos(a1)} ${44 + r * Math.sin(a1)} Z`} fill={minus ? RED : i % 2 ? INK : DIM} />;
      })}
      {targets.map((_, i) => (
        <rect key={`d${i}`} x={50 - targets.length * 7 + i * 14} y={86} width={10} height={10} rx={2} fill={l.exact ? GOLD : INK} />
      ))}
    </Frame>
  );
};

/** Ballpark: the ruler and the marks across it (numbered on Easy). */
const numline: Picture = ({ level, size }) => {
  const s = BALLPARK_LINES_LEVELS[level];
  const marks = s.marks ?? 0;
  return (
    <Frame size={size} label={marks ? `${marks - 1} dash${marks === 2 ? "" : "es"}${s.markLabels ? ", each numbered" : ""}` : "no dashes between the ends"}>
      <rect x={6} y={46} width={88} height={8} rx={3} fill={INK} />
      <rect x={6} y={40} width={3} height={20} fill={GOLD} />
      <rect x={91} y={40} width={3} height={20} fill={GOLD} />
      {Array.from({ length: Math.max(0, marks - 1) }, (_, i) => (
        <g key={i}>
          <rect x={6 + ((i + 1) * 88) / marks - 1} y={(i + 1) * 2 === marks ? 38 : 42} width={2} height={(i + 1) * 2 === marks ? 22 : 14} fill={GOLD} />
          {s.markLabels ? <rect x={6 + ((i + 1) * 88) / marks - 2.5} y={62} width={5} height={7} rx={1} fill={DIM} /> : null}
        </g>
      ))}
    </Frame>
  );
};

/** Who Blows First: the sockets in the rack, a plate under each while the level shows them. */
const blowfirst: Picture = ({ level, size }) => {
  const s = BLOW_LEVELS[level];
  const rows = Math.ceil(s.live / 2);
  const step = 92 / rows;
  return (
    <Frame size={size} label={`${s.live} bombs at a time${s.plates ? "" : ", no plates"}${s.tell ? ", the last beat burns hot" : ""}`}>
      {Array.from({ length: s.live }, (_, i) => {
        const x = i === s.live - 1 && s.live % 2 ? 50 : i % 2 ? 72 : 28;
        const y = 4 + Math.floor(i / 2) * step + step * 0.4;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={step * 0.32} fill={s.tell && i === 0 ? RED : INK} />
            {s.plates ? <rect x={x - 9} y={y + step * 0.38} width={18} height={step * 0.14} rx={1.5} fill={GOLD} /> : null}
          </g>
        );
      })}
    </Frame>
  );
};
/** Kakuro: the grid's squares across and down, the clue row and column dark. */
const kakuro: Picture = ({ level, size }) => {
  const s = (level === "normal" ? KAKURO_NORMAL : gameLevelSettings<KakuroLevelSettings>("kakuro", level)) ?? KAKURO_NORMAL;
  const across = s.size ?? 6;
  const down = s.rows ?? across;
  const cell = 90 / Math.max(across, down);
  return (
    <Frame size={size} label={`${across} across by ${down} down`}>
      {Array.from({ length: across * down }, (_, i) => {
        const r = Math.floor(i / across);
        const c = i % across;
        return <rect key={i} x={5 + c * cell} y={5 + (90 - down * cell) / 2 + r * cell} width={cell - 1.5} height={cell - 1.5} rx={1} fill={r === 0 || c === 0 ? DIM : INK} />;
      })}
    </Frame>
  );
};

export const LEVER_PICTURES: Readonly<Record<string, Picture>> = { balance, target, equation, numpyramid, measure, checkout, numline, kakuro, blowfirst };
