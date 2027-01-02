/**
 * D6's lever pictures (23 Nov 2026; the polish plan's section 6.1, read by P2's lever-picture slot,
 * src/lib/levels/leverPicture.tsx, through `import.meta.glob`): for each Strategy, Sports and Cards & Board game whose
 * levels D6 built, a small drawing of the one thing its levels change, made from the level's own settings (the registry,
 * GAME_LEVELS, which each game's D6 check proves mirrors its sim), never a hand-made image. Normal's figures are today's
 * game as rooms deal it, mirrored here (each beside the constant it copies) so the Games page never loads a sim.
 *
 * The props and entry shapes are P2's (LeverPictureProps, LeverPictureEntry), written out here so this file compiles
 * whether or not P2's slot has merged; nothing imports it until the slot exists.
 */
import type { ComponentType } from "react";

import { GAME_LEVELS } from "@/lib/levels/gameLevels";
import type { Level } from "@/lib/levels/levels";

/** P2's LeverPictureProps: `l` the game page's large level (about 320 × 180), `s` a level row's tile (about 72 × 44). */
interface LeverPictureProps {
  level: Level;
  size: "l" | "s";
}
interface LeverPictureEntry {
  Picture: ComponentType<LeverPictureProps>;
  words?: (level: Level) => string;
}

type Settings = Record<string, unknown>;
const levels = GAME_LEVELS as unknown as Record<string, { levels: Record<string, { settings: Settings }> } | undefined>;
/** A level's registry settings, or Normal's (mirrored below) for Normal. */
function at<T extends Settings>(type: string, level: Level, normal: T): T {
  if (level === "normal") return normal;
  return (levels[type]?.levels[level]?.settings as T | undefined) ?? normal;
}

const W = 180;
const heightOf = (size: "l" | "s") => (size === "l" ? 112 : 80);
const svgProps = (H: number, name: string, level: Level) => ({
  viewBox: `0 0 ${W} ${H}`,
  width: "100%",
  height: "100%",
  preserveAspectRatio: "xMidYMid meet",
  "aria-hidden": true as const,
  [`data-${name}-picture`]: level,
});

/** A clock bar: the round's seconds against the longest level's (a fuller bar, more time). */
function ClockBar({ seconds, most, y, H }: { seconds: number; most: number; y: number; H: number }) {
  const w = ((W - 16) * seconds) / most;
  return (
    <g>
      <rect x={8} y={y} width={W - 16} height={H} rx={H / 2} fill="var(--jz-well)" />
      <rect x={8} y={y} width={w} height={H} rx={H / 2} fill="var(--jz-gold)" />
    </g>
  );
}

/* ------------------------------------------------------------------ Thirteen: rows in the pyramid */

/** pyramidRev 4's Normal: seven rows (cards/pyramid.ts PY_ROWS), 28 cards, 24 in the stock. */
const PY_NORMAL = { rows: 7, cards: 28, stock: 24 };
function PyramidPicture({ level, size }: LeverPictureProps) {
  const s = at("pyramid", level, PY_NORMAL);
  const rows = s.rows as number;
  const H = heightOf(size);
  // Nine rows fill the height; fewer rows keep the same card size, so the pyramid's height is the lever.
  const cardH = (H - 16) / 9;
  const cardW = cardH * 0.72;
  const out = [];
  for (let r = 0; r < rows; r++)
    for (let p = 0; p <= r; p++)
      out.push(<rect key={`${r}-${p}`} x={W / 2 - ((r + 1) * (cardW + 1)) / 2 + p * (cardW + 1)} y={H - 8 - (rows - r) * cardH} width={cardW} height={cardH - 1} rx={1} fill="var(--jz-text)" opacity={0.85} />);
  return <svg {...svgProps(H, "pyramid", level)}>{out}</svg>;
}
const pyramidWords = (level: Level) => {
  const s = at("pyramid", level, PY_NORMAL);
  return `${s.rows} rows: ${s.cards} cards, ${s.stock} in the stock`;
};

/* ------------------------------------------------------------------ Free Cell: free cells */

/** freecellRev 9's Normal: five free cells on 36 cards, Ace to 9 (cards/freecell.ts FC_V9_TABLE). */
const FC_NORMAL = { cells: 5, cards: 36 };
function FreecellPicture({ level, size }: LeverPictureProps) {
  const s = at("freecell", level, FC_NORMAL);
  const cells = s.cells as number;
  const H = heightOf(size);
  const cw = 24;
  const ch = 34;
  const gap = 6;
  const total = 5 * cw + 4 * gap;
  const x0 = (W - total) / 2;
  const out = [];
  for (let i = 0; i < 5; i++)
    out.push(<rect key={i} x={x0 + i * (cw + gap)} y={(H - ch) / 2} width={cw} height={ch} rx={3} fill={i < cells ? "none" : "var(--jz-well)"} stroke={i < cells ? "var(--jz-gold)" : "none"} strokeWidth={1.5} strokeDasharray={i < cells ? "3 2" : undefined} />);
  return <svg {...svgProps(H, "freecell", level)}>{out}</svg>;
}
const freecellWords = (level: Level) => {
  const s = at("freecell", level, FC_NORMAL);
  return `${s.cells} free cells, ${s.cards} cards`;
};

/* ------------------------------------------------------------------ Summit: seconds on the clock */

/** tripeaksRev 9's Normal: 75 s, 23 stock cards to draw (cards/tripeaks.ts SUMMIT9_SECONDS, SUMMIT_DRAWS). */
const TP_NORMAL = { seconds: 75, stockTurns: 23 };
function TripeaksPicture({ level, size }: LeverPictureProps) {
  const s = at("tripeaks", level, TP_NORMAL);
  const H = heightOf(size);
  return (
    <svg {...svgProps(H, "tripeaks", level)}>
      <ClockBar seconds={s.seconds as number} most={90} y={H / 2 - 6} H={12} />
    </svg>
  );
}
const tripeaksWords = (level: Level) => {
  const s = at("tripeaks", level, TP_NORMAL);
  return `${s.seconds} s, a stock of ${s.stockTurns}`;
};

/* ------------------------------------------------------------------ Five Hands: seconds per card */

/** fiveHandsRev 4's Normal: 60 s (cards/fiveHands.ts FH_RUN_TICKS) for 20 cards. */
const FH_NORMAL = { seconds: 60 };
function FiveHandsPicture({ level, size }: LeverPictureProps) {
  const s = at("fivehands", level, FH_NORMAL);
  const H = heightOf(size);
  return (
    <svg {...svgProps(H, "fivehands", level)}>
      <ClockBar seconds={s.seconds as number} most={90} y={H / 2 - 6} H={12} />
    </svg>
  );
}
const fiveHandsWords = (level: Level) => {
  const s = at("fivehands", level, FH_NORMAL);
  return `${s.seconds} s for 20 cards`;
};

/* ------------------------------------------------------------------ Mahjong: what lies on the gold-capped tiles */

/** mahjongRev 7's Normal: one of each gold-capped pair has a tile in its way (mahjong.ts MAHJONG_TWO_RULES.normal). */
const MJ_NORMAL = { dig: [0, 1] };
function MahjongPicture({ level, size }: LeverPictureProps) {
  const dig = at("mahjong", level, MJ_NORMAL).dig as readonly number[];
  const H = heightOf(size);
  // Each bridge's two gold-capped tiles, and what lies on them.
  const w = 26;
  const h = (H - 20) / 3;
  const out = [];
  for (let i = 0; i < 4; i++) {
    const x = 18 + i * (w + 6) + (i > 1 ? 22 : 0);
    const over = dig[i % 2] ?? 0;
    out.push(
      <g key={i}>
        <rect x={x} y={H - 8 - h} width={w} height={h} rx={3} fill="var(--jz-text)" />
        <rect x={x} y={H - 8 - h} width={w} height={6} rx={3} fill="var(--jz-gold)" />
        {Array.from({ length: over }, (_, k) => (
          <rect key={k} x={x + 5 * (k + 1)} y={H - 8 - h - (k + 1) * (h - 6)} width={w} height={h} rx={3} fill="var(--jz-text-3)" stroke="var(--jz-well)" />
        ))}
      </g>,
    );
  }
  return <svg {...svgProps(H, "mahjong", level)}>{out}</svg>;
}
const MJ_WORDS: Record<Level, string> = { easy: "Every gold cap free", normal: "Half the gold caps covered", hard: "Every gold cap covered", expert: "Gold caps buried deepest" };
const mahjongWords = (level: Level) => MJ_WORDS[level];

/* ------------------------------------------------------------------ Home Run: pitch speed */

/** homerunRev 8's quickest fastball a level, ticks to the plate (homerunInnings.ts HR_LEVEL_SETTINGS "easy8" … "expert8"). */
const HR_FASTBALL: Record<Level, number> = { easy: 48, normal: 40, hard: 34, expert: 32 };
function fastballS(level: Level): number {
  return HR_FASTBALL[level] / 60;
}
function HomerunPicture({ level, size }: LeverPictureProps) {
  const H = heightOf(size);
  // The ball's trail: a quicker pitch, a longer streak.
  const t = fastballS(level);
  const streak = Math.min(W - 40, (W - 40) * (0.45 / t));
  return (
    <svg {...svgProps(H, "homerun", level)}>
      <line x1={W - 24 - streak} y1={H / 2} x2={W - 24} y2={H / 2} stroke="var(--jz-gold)" strokeWidth={4} strokeLinecap="round" opacity={0.6} />
      <circle cx={W - 24} cy={H / 2} r={7} fill="var(--jz-text)" />
    </svg>
  );
}
const homerunWords = (level: Level) => `A fastball reaches the plate in ${fastballS(level).toFixed(2)} s`;

/* ------------------------------------------------------------------ Apex: road width */

/** racingRev 5's Normal: the road 65 536 wide (racing.ts RACING_ROAD_X), in its own units. */
const RC_NORMAL = { road: 65536 };
function roadShare(level: Level): number {
  return (at("racing", level, RC_NORMAL).road as number) / 65536;
}
function RacingPicture({ level, size }: LeverPictureProps) {
  const H = heightOf(size);
  const w = 48 * roadShare(level);
  return (
    <svg {...svgProps(H, "racing", level)}>
      <rect x={0} y={0} width={W} height={H} fill="var(--jz-well)" />
      <rect x={(W - w) / 2} y={0} width={w} height={H} fill="var(--jz-text-3)" />
      <line x1={W / 2} y1={4} x2={W / 2} y2={H - 4} stroke="var(--jz-gold)" strokeWidth={2} strokeDasharray="6 6" />
    </svg>
  );
}
const racingWords = (level: Level) => (level === "normal" ? "Today's road" : `The road ${Math.round(roadShare(level) * 100)} % of Normal's width`);

/* ------------------------------------------------------------------ Downhill: the gates' width */

/** downhillRev 6's Normal: the wide gates' half width, 43 dm (downhillRace.ts DOWNHILL_LEVELS_V6.normal.wide). */
const DH_NORMAL = { wide: [9, 500, 66, 43] };
const dhGate = (level: Level) => (at("downhill", level, DH_NORMAL).wide as unknown as number[])[3]!;
function DownhillPicture({ level, size }: LeverPictureProps) {
  const H = heightOf(size);
  // Two gates down a slope, their width to scale (Easy's 48 is the widest drawn, 64 units).
  const gate = (cx: number, y: number, w: number, colour: string) => (
    <g>
      <rect x={cx - w / 2 - 2} y={y} width={4} height={24} rx={2} fill={colour} />
      <rect x={cx + w / 2 - 2} y={y} width={4} height={24} rx={2} fill={colour} />
      <rect x={cx - w / 2 + 2} y={y + 2} width={w - 4} height={9} rx={2} fill={colour} opacity={0.85} />
    </g>
  );
  const w = (64 * dhGate(level)) / 48;
  return (
    <svg {...svgProps(H, "downhill", level)}>
      <rect x={0} y={0} width={W} height={H} fill="var(--jz-well)" />
      {gate(62, H * 0.16, w, "var(--jz-text-3)")}
      {gate(118, H * 0.56, w, "var(--jz-gold)")}
    </svg>
  );
}
const downhillWords = (level: Level) => (level === "normal" ? "Today's gates" : `Gates ${Math.round((dhGate(level) / DH_NORMAL.wide[3]!) * 100)} % of Normal's width`);
/* ------------------------------------------------------------------ Slipstream: the cover window */

/** slipstreamRev 1's Normal: 66 ticks to cover an attack (slipstream.ts SLIPSTREAM_LEVELS.normal.coverTicks). */
const SS_NORMAL = { coverTicks: 66 };
const ssCover = (level: Level) => at("slipstream", level, SS_NORMAL).coverTicks as number;
function SlipstreamPicture({ level, size }: LeverPictureProps) {
  const H = heightOf(size);
  // The gold ring behind an attacker's wheel, its arc the window's length (Easy's 75 ticks the full circle).
  const r = H * 0.3;
  const cx = W / 2;
  const cy = H / 2;
  const share = ssCover(level) / 75;
  const a1 = -Math.PI / 2 + Math.PI * 2 * Math.min(0.999, share);
  const large = share > 0.5 ? 1 : 0;
  return (
    <svg {...svgProps(H, "slipstream", level)}>
      <rect x={0} y={0} width={W} height={H} fill="var(--jz-well)" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--jz-text-3)" strokeWidth={5} opacity={0.4} />
      <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 ${large} 1 ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}`} fill="none" stroke="var(--jz-gold)" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}
const slipstreamWords = (level: Level) => (level === "normal" ? "Today's cover window" : `A ${(ssCover(level) / 60).toFixed(2)} s cover window (Normal ${(66 / 60).toFixed(2)} s)`);

/* ------------------------------------------------------------------ All-Rounder: the hammer's gold */

/** rounderRev 1's Normal: the gold at 100 per cent of its width (allrounderLevels.ts ROUNDER_LEVELS.normal.gold). */
const AR_NORMAL = { gold: 100 };
const arGold = (level: Level) => at("allrounder", level, AR_NORMAL).gold as number;
function AllrounderPicture({ level, size }: LeverPictureProps) {
  const H = heightOf(size);
  // The throwing circle with the gold to let go on, as wide as the level's.
  const r = H * 0.32;
  const cx = W / 2;
  const cy = H / 2;
  const half = (Math.PI * 0.3 * arGold(level)) / 100;
  const dot = (a: number) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`;
  return (
    <svg {...svgProps(H, "allrounder", level)}>
      <rect x={0} y={0} width={W} height={H} fill="var(--jz-well)" />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--jz-text-3)" strokeWidth={5} opacity={0.4} />
      <path d={`M ${dot(-Math.PI / 2 - half)} A ${r} ${r} 0 0 1 ${dot(-Math.PI / 2 + half)}`} fill="none" stroke="var(--jz-gold)" strokeWidth={5} strokeLinecap="round" />
      <circle cx={cx + r * Math.cos(2.5)} cy={cy + r * Math.sin(2.5)} r={6} fill="var(--jz-text)" />
    </svg>
  );
}
const allrounderWords = (level: Level) => (level === "normal" ? "Today\u2019s gold on the hammer" : `The hammer\u2019s gold ${arGold(level)} % of Normal\u2019s`);

/* ------------------------------------------------------------------ Gemstone: colours on the board */

/** matchupRev 17's Normal: six colours (matchup.ts MATCHUP_V17_LEVELS.normal). */
const MU_NORMAL = { colours: 6 };
/** The gem colours in the board's order (player palette tokens; the art is the game's own). */
const GEM_TONES = ["--jz-player-0", "--jz-player-2", "--jz-player-4", "--jz-player-6", "--jz-player-8", "--jz-player-1", "--jz-player-3", "--jz-text"];
function MatchupPicture({ level, size }: LeverPictureProps) {
  const n = at("matchup", level, MU_NORMAL).colours as number;
  const H = heightOf(size);
  const r = 8;
  const gap = 20;
  const x0 = (W - (n - 1) * gap) / 2;
  return (
    <svg {...svgProps(H, "matchup", level)}>
      {Array.from({ length: n }, (_, i) => (
        <polygon key={i} points={`${x0 + i * gap},${H / 2 - r} ${x0 + i * gap + r},${H / 2} ${x0 + i * gap},${H / 2 + r} ${x0 + i * gap - r},${H / 2}`} fill={`var(${GEM_TONES[i]})`} />
      ))}
    </svg>
  );
}
const matchupWords = (level: Level) => `${at("matchup", level, MU_NORMAL).colours} gem colours`;

/* ------------------------------------------------------------------ Tilt: marbles steered at once */

/** tiltRev 13's Normal: three mazes, the amber marble joining on the third (tilt.ts TILT_T_MAZES, TILT_TWO_FROM). */
const TILT_NORMAL = { mazes: 3, twoMazes: [3] };
function TiltPicture({ level, size }: LeverPictureProps) {
  const s = at("tilt", level, TILT_NORMAL) as unknown as { mazes: number; twoMazes: readonly number[] };
  const H = heightOf(size);
  const box = 30;
  const gap = 10;
  const x0 = (W - s.mazes * box - (s.mazes - 1) * gap) / 2;
  const out = [];
  for (let m = 0; m < s.mazes; m++) {
    const x = x0 + m * (box + gap);
    const two = s.twoMazes.includes(m + 1);
    out.push(<rect key={`b${m}`} x={x} y={H / 2 - box / 2} width={box} height={box} rx={4} fill="none" stroke="var(--jz-text-3)" strokeWidth={1.5} />);
    out.push(<circle key={`m${m}`} cx={two ? x + box / 3 : x + box / 2} cy={H / 2} r={5} fill="var(--jz-player-4)" />);
    if (two) out.push(<circle key={`a${m}`} cx={x + (2 * box) / 3} cy={H / 2} r={5} fill="var(--jz-gold)" />);
  }
  return <svg {...svgProps(H, "tilt", level)}>{out}</svg>;
}
const tiltWords = (level: Level) => {
  const s = at("tilt", level, TILT_NORMAL) as unknown as { mazes: number; twoMazes: readonly number[] };
  return s.twoMazes.length === 0 ? `One marble, ${s.mazes} mazes` : s.twoMazes.length >= s.mazes ? `Two marbles in every maze` : `Two marbles in ${s.twoMazes.length} of ${s.mazes} mazes`;
};

/* ------------------------------------------------------------------ Top Bins: players in the wall */

/** freekickRev 9's Normal: a wall of 4 (freekickV8.ts FK9_LEVEL_SETTINGS.normal). */
const FK_NORMAL = { wall: [4, 4] };
function FreekickPicture({ level, size }: LeverPictureProps) {
  const wall = (at("freekick", level, FK_NORMAL).wall as readonly number[]) ?? [3, 5];
  const n = wall[1]!;
  const H = heightOf(size);
  const w = 12;
  const x0 = (W - n * (w + 3)) / 2;
  return (
    <svg {...svgProps(H, "freekick", level)}>
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} x={x0 + i * (w + 3)} y={H / 2 - 18} width={w} height={36} rx={5} fill={i < wall[0]! ? "var(--jz-text)" : "var(--jz-text-3)"} />
      ))}
    </svg>
  );
}
const freekickWords = (level: Level) => {
  const wall = (at("freekick", level, FK_NORMAL).wall as readonly number[]) ?? [3, 5];
  return wall[0] === wall[1] ? `${wall[0]} in the wall` : `${wall[0]} to ${wall[1]} in the wall`;
};

/* ------------------------------------------------------------------ Ball Tracker: colours and their cups */

/** btRev 9's Normal: four colours, 36 marbles (ballTrack.ts BT_COLOURS, BT_V7_BALLS). */
const BT_NORMAL = { colours: 4, balls: 36 };
/** The cups' colours in the board's order (player palette tokens; the art is the game's own). */
const CUP_TONES = ["--jz-player-1", "--jz-player-2", "--jz-player-4", "--jz-player-6", "--jz-player-8"];
function BalltrackPicture({ level, size }: LeverPictureProps) {
  const n = at("balltrack", level, BT_NORMAL).colours as number;
  const H = heightOf(size);
  const cup = 22;
  const gap = 8;
  const x0 = (W - n * cup - (n - 1) * gap) / 2;
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (cup + gap);
    out.push(<circle key={`m${i}`} cx={x + cup / 2} cy={H / 2 - 14} r={6} fill={`var(${CUP_TONES[i]})`} />);
    out.push(<rect key={`c${i}`} x={x} y={H / 2 + 2} width={cup} height={14} rx={4} fill="none" stroke={`var(${CUP_TONES[i]})`} strokeWidth={2} />);
  }
  return <svg {...svgProps(H, "balltrack", level)}>{out}</svg>;
}
const balltrackWords = (level: Level) => {
  const s = at("balltrack", level, BT_NORMAL);
  return `${s.colours as number} colours and cups, ${s.balls as number} marbles`;
};

/* ------------------------------------------------------------------ Rainbow Bridge: the pot's width */

/** inkRev 22's Normal: the pot's width on each drop (inkPluck.ts INK_PLUCK_LEVELS), the coin's 36 px diameter. */
const INK_NORMAL = { potW: [130, 94, 88, 86, 82, 130] };
const INK_COIN = 36;
const inkPot = (level: Level) => Math.min(...(at("inkbridge", level, INK_NORMAL).potW as number[]));
function InkbridgePicture({ level, size }: LeverPictureProps) {
  const potW = inkPot(level);
  const H = heightOf(size);
  // 108 px (Easy's, the widest) spans most of the width; every pot and the coin on that one scale.
  const k = (W - 30) / 108;
  const w = potW * k;
  const x = (W - w) / 2;
  const y = H / 2;
  return (
    <svg {...svgProps(H, "inkbridge", level)}>
      <circle cx={W / 2} cy={y - 18} r={(INK_COIN * k) / 2} fill="var(--jz-gold)" />
      <path d={`M ${x} ${y} L ${x + 6} ${y + 22} L ${x + w - 6} ${y + 22} L ${x + w} ${y}`} fill="none" stroke="var(--jz-text)" strokeWidth={3} strokeLinejoin="round" />
    </svg>
  );
}
const inkbridgeWords = (level: Level) => `Pots down to ${inkPot(level)} px wide`;

export const LEVER_PICTURES: Partial<Record<string, LeverPictureEntry>> = {
  inkbridge: { Picture: InkbridgePicture, words: inkbridgeWords },
  balltrack: { Picture: BalltrackPicture, words: balltrackWords },
  matchup: { Picture: MatchupPicture, words: matchupWords },
  tilt: { Picture: TiltPicture, words: tiltWords },
  freekick: { Picture: FreekickPicture, words: freekickWords },
  pyramid: { Picture: PyramidPicture, words: pyramidWords },
  freecell: { Picture: FreecellPicture, words: freecellWords },
  tripeaks: { Picture: TripeaksPicture, words: tripeaksWords },
  fivehands: { Picture: FiveHandsPicture, words: fiveHandsWords },
  mahjong: { Picture: MahjongPicture, words: mahjongWords },
  homerun: { Picture: HomerunPicture, words: homerunWords },
  racing: { Picture: RacingPicture, words: racingWords },
  downhill: { Picture: DownhillPicture, words: downhillWords },
  slipstream: { Picture: SlipstreamPicture, words: slipstreamWords },
  allrounder: { Picture: AllrounderPicture, words: allrounderWords },
};
