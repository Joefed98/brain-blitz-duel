import { useGoalText } from "@/components/duel/GameFrame";
import { serverNow } from "@/lib/duel/clock";
import { speedLevelLine } from "@/lib/levels/speedLevels";
import { puzzleLevel } from "@/lib/levels/levels";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { speedArtCss, speedArtUrl, type SpeedArtName } from "@/lib/fx/speedArt";

import { GLYPH_COLOURS } from "@/components/duel/ShapeGlyph";
import { RevealCaption, RevealNumbers, RevealPanel, RevealPips } from "@/components/puzzles/SpeedRevealKit";
import { ChainBox } from "@/components/puzzles/chain/ChainBox";
import { ChainReview } from "@/components/puzzles/chain/ChainReview";
import { ChainCharms, ChainHead, ChainLinks, chainTilt, LINK_DEFS } from "@/components/puzzles/chain/ChainCharms";
import { charmBox, charmUrl } from "@/components/puzzles/chain/charmArt";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { fireChainFinish } from "@/components/puzzles/chainFx";
import { pointerElementIndex } from "@/components/puzzles/GridDrag";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { registerFxPreview } from "@/components/puzzles/speedFx";
import {
  chainBoardIndex,
  chainBlockOf,
  chainRules,
  chainCycleAt,
  chainCycleIndex,
  chainLongCycles,
  chainPairs,
  chainRecovers,
  chainRequiredAt,
  chainReversedAt,
  chainReverseStarts,
  chainTapVerdict,
  chainTimeLimitMs,
  chainWindowMs,
  chainWindowShrinksAfter,
  chainWindowTier,
  decodeChainAnswer,
  encodeChainAnswer,
  replayChain,
  type ChainTap,
} from "@/lib/duel/chain";
import { useStageState } from "@/lib/duel/stageState";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { CHAIN_MILESTONE_POINTS, CHAIN_MILESTONES, chainDepthRevOf, chainMilestones, chainUsesDepth as chainDepthStamp, type ChainMilestone } from "@/lib/duel/depth/chain";
import { chainStandard } from "@/lib/duel/standard/attention";
import {
  CHAIN_BLOCK,
  CHAIN_BOARD_H_PX,
  CHAIN_BOARD_W_PX,
  CHAIN_REVERSE_AT,
  CHAIN_REVERSE_WARN_AT,
  CHAIN_TIME_MS,
  CHAIN_WARN_MS,
  type ChainBreak,
  type ChainNode,
  type ChainPuzzleData,
  type ChainRuleItem,
  type ChainShape,
} from "@/lib/duel/types";
import { haptic } from "@/lib/haptics";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { playCueSlot, playTick, playTone } from "@/lib/sound";
import { soundCue } from "@/lib/fx/soundCues";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { AFTER_FINISH_MS, FinishTally, RUN_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";

const NODE = 34;

/**
 * Puzzle polish (3 Nov 2026, Joe's audit; display only): larger charms. The generator keeps every pair of charm
 * centres at least CHAIN_NODE_PX + CHAIN_NODE_GAP_PX (46 px) apart on the smallest board (343 × 380), and the board
 * only grows from there, so the charms scale with the board: the charm drawn 37 px at the smallest board (25 before), up
 * to 1.35× that on a larger one, each button at least 44 px and never wider than the minimum gap at that scale, so
 * buttons never overlap. Centres (the node positions) are unchanged.
 */
function chainCharmScale(width: number, height: number): number {
  if (width <= 0 || height <= 0) return 1;
  return Math.min(1.35, Math.max(1, Math.min(width / CHAIN_BOARD_W_PX, height / CHAIN_BOARD_H_PX)));
}
const CHARM_GLYPH = 50;
/** Delay between a break and the submit, so the snap can be seen. */
const BREAK_HOLD_MS = 1_000;
const CYCLE_HIGHLIGHT_MS = 650;

/** The colours with a rendered gem charm (speedArt.ts), by the drawn colour. */
const CHARM_ART: Record<string, string> = {
  [GLYPH_COLOURS.RED]: "red",
  [GLYPH_COLOURS.BLUE]: "blue",
  [GLYPH_COLOURS.GREEN]: "green",
  [GLYPH_COLOURS.YELLOW]: "yellow",
  [GLYPH_COLOURS.PURPLE]: "purple",
  [GLYPH_COLOURS.ORANGE]: "orange",
};

/** The chain board's Blender art as a CSS variable (speed-overhaul.css). */
const CHAIN_ART_STYLE = { "--chain-board-art": speedArtCss("chain-board") } as CSSProperties;

/**
 * Shared gradients for the charms and links (Polish, 13 Oct 2026; display only). Rendered
 * once per screen; every charm and link references them by id.
 */
export function ChainDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="pointer-events-none absolute">
      <defs>
        <radialGradient id="chainz-glaze" cx=".35" cy=".26" r=".78">
          <stop stopColor="white" stopOpacity=".28" />
          <stop offset=".47" stopColor="white" stopOpacity="0" />
          <stop offset=".83" stopColor="#250835" stopOpacity=".09" />
          <stop offset="1" stopColor="#110924" stopOpacity=".46" />
        </radialGradient>
        <linearGradient id="chainz-rim" x2=".25" y2="1">
          <stop stopColor="white" stopOpacity=".85" />
          <stop offset=".55" stopColor="white" stopOpacity=".19" />
          <stop offset="1" stopColor="#200525" stopOpacity=".36" />
        </linearGradient>
        <radialGradient id="chainz-enamel" cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.78" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </radialGradient>
        <linearGradient id="chainz-bezel" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#FBFCFD" />
          <stop offset="0.45" stopColor="#9AA2AC" />
          <stop offset="0.7" stopColor="#5E6670" />
          <stop offset="1" stopColor="#D9DEE4" />
        </linearGradient>
        <linearGradient id="chainz-link-metal" gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="12">
          <stop offset="0" stopColor="#FFF1C2" />
          <stop offset="0.35" stopColor="var(--chain-link)" />
          <stop offset="0.72" stopColor="var(--chain-link-dark)" />
          <stop offset="1" stopColor="#FFD978" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/**
 * Enamel charm in a silver bezel: same shape, colour and footprint as before, with
 * depth shading (needs <ChainDefs /> on the screen; without it only the shading drops).
 */
export function NodeGlyph({ shape, size, colour, grow = 1, bare = false }: { shape: ChainShape; size: number; colour?: string; grow?: number; bare?: boolean }) {
  const inner = Math.round(size * 0.74);
  // The Speed redesign (14 Dec 2026, gallery #718): on the board the shapes alone, bigger, with no bezel or circle.
  if (bare) {
    const px = Math.round(inner * grow * 1.12);
    const face = shape === "circle" ? "M12 1.5a10.5 10.5 0 1 0 0 21a10.5 10.5 0 1 0 0-21Z"
      : shape === "square" ? "M5 2h14q3 0 3 3v14q0 3-3 3H5q-3 0-3-3V5q0-3 3-3Z"
      : "M12 1.5 23 21.5H1Z";
    const glint = shape === "circle" ? "M5.7 9Q7 5.7 11 5" : shape === "square" ? "M5.7 8V6Q5.7 5.3 7 5.3H12" : "M8 15L12 7.6";
    return (
      <svg width={px} height={px} viewBox="0 0 24 24" aria-hidden="true" className="chain-charm chain-bare" data-charm-bare={shape} style={{ color: colour === GLYPH_COLOURS.GREEN ? "#71efab" : colour }}>
        <path d={face} fill="currentColor" stroke="#102334" strokeWidth="1.1" strokeLinejoin="round" />
        <path d={face} fill="url(#chainz-glaze)" />
        <path d={face} transform="translate(1.5 1.5) scale(.875)" fill="none" stroke="url(#chainz-rim)" strokeWidth=".75" strokeLinejoin="round" />
        <path d={glint} stroke="white" strokeOpacity=".7" strokeWidth="1.25" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  // The Speed overhaul (15 Nov 2026): the Blender gem charm in its champagne bezel, the same footprint as the drawn
  // charm (the sprite's bezel is 112 of its 128 px; the drawn shape 20 of 24). Unknown colours keep the drawn charm.
  const art = colour ? CHARM_ART[colour] : undefined;
  if (art) {
    // `grow`: the board draws its charms 1.25× (the concept's size), exactly filling their tap button (NODE + 10).
    const px = Math.round((grow * inner * 20 * 128) / (24 * 112));
    return <img src={speedArtUrl(`chain-${shape}-${art}` as SpeedArtName)} width={px} height={px} alt="" aria-hidden="true" draggable={false} data-charm-art={`${shape}-${art}`} className="chain-charm chain-charm-art" />;
  }
  const bezel = { fill: "none", stroke: "url(#chainz-bezel)", strokeWidth: 1.3, strokeLinejoin: "round" as const };
  return (
    <svg width={inner} height={inner} viewBox="0 0 24 24" aria-hidden="true" className="chain-charm" style={colour ? { color: colour } : undefined}>
      {shape === "circle" && <circle cx="12" cy="12" r="10" fill="currentColor" />}
      {shape === "square" && <rect x="2" y="2" width="20" height="20" rx="4" fill="currentColor" />}
      {shape === "triangle" && <path d="M12 2 22.4 20.6a1 1 0 0 1-.9 1.4H2.5a1 1 0 0 1-.9-1.4Z" fill="currentColor" />}
      {shape === "circle" && <circle cx="12" cy="12" r="10" fill="url(#chainz-enamel)" />}
      {shape === "square" && <rect x="2" y="2" width="20" height="20" rx="4" fill="url(#chainz-enamel)" />}
      {shape === "triangle" && <path d="M12 2 22.4 20.6a1 1 0 0 1-.9 1.4H2.5a1 1 0 0 1-.9-1.4Z" fill="url(#chainz-enamel)" />}
      {shape === "circle" && <circle cx="12" cy="12" r="10" {...bezel} />}
      {shape === "square" && <rect x="2" y="2" width="20" height="20" rx="4" {...bezel} />}
      {shape === "triangle" && <path d="M12 2 22.4 20.6a1 1 0 0 1-.9 1.4H2.5a1 1 0 0 1-.9-1.4Z" {...bezel} />}
      {shape === "circle" && <ellipse cx="9" cy="8" rx="4.2" ry="2.6" fill="var(--charm-shine)" transform="rotate(-25 9 8)" />}
      {shape === "square" && <rect x="5" y="4.5" width="9" height="4" rx="2" fill="var(--charm-shine)" />}
      {shape === "triangle" && <ellipse cx="10.5" cy="12" rx="2" ry="3.4" fill="var(--charm-shine)" transform="rotate(28 10.5 12)" />}
    </svg>
  );
}

/** The win's glow runs along the chain this many ms a link; the Reverse sweep crosses the strip in CHAIN_SWEEP_MS. */
export const CHAIN_GLOW_STEP_MS = 25;
export const CHAIN_SWEEP_MS = 1_100;

/** The chain's window: this many links show at once (the rest scroll in as they're earned); the pitch in view units. */
export const CHAIN_VIEW_LINKS = 9;
const CHAIN_PITCH = 40;
const CHAIN_VIEW_H = 66;
/** The first link shown: the earned links run to about the middle, the next ones ahead. */
export function chainViewStart(links: number, total: number): number {
  return Math.max(0, Math.min(links - 4, total - CHAIN_VIEW_LINKS));
}

/**
 * The Speed redesign (gallery #718; Joe, 14 Dec 2026: at least three times today's height): a real chain of lit metal
 * links across the top, the progress itself. Each earned link lights gold metal as it lands; the links ahead are dark
 * steel. Nine show at once, sliding left as the chain grows. A break snaps the chain at the wrong link: the link bursts
 * and the two halves swing down and fall; a win zooms out to the whole chain and lights it gold link by link.
 * Display only.
 */
function RealChain({ links, total, broken, won }: { links: number; total: number; broken: boolean; won: boolean }) {
  const id = useId().replace(/:/g, "");
  const viewW = CHAIN_VIEW_LINKS * CHAIN_PITCH + 16;
  const start = chainViewStart(links, total);
  const whole = total * CHAIN_PITCH + 16;
  // The win: the whole chain, scaled to the strip's width and centred down it.
  const zoom = won ? viewW / whole : 1;
  const shift = won ? (CHAIN_VIEW_H * (1 - zoom)) / 2 : 0;
  const group = { transform: `translate(${won ? 0 : -start * CHAIN_PITCH}px, ${shift}px) scale(${zoom})` } as CSSProperties;
  const link = (i: number, cls: string) => {
    const cx = 8 + i * CHAIN_PITCH + CHAIN_PITCH / 2;
    const face = i % 2 === 0;
    const made = i < links;
    const fill = `url(#${id}-${made ? "gold" : "steel"})`;
    const style = { ["--link-i" as string]: i, transformOrigin: `${cx}px ${CHAIN_VIEW_H / 2}px` } as CSSProperties;
    return face ? (
      <g key={i} className={cls} style={style}>
        <rect x={cx - 27} y={16} width={54} height={34} rx={17} fill="none" stroke="rgb(0 0 0 / 0.45)" strokeWidth={9} transform="translate(0 2)" />
        <rect x={cx - 27} y={16} width={54} height={34} rx={17} fill="none" stroke={fill} strokeWidth={8} />
        <rect x={cx - 23} y={18.5} width={46} height={12} rx={6} fill="none" stroke="rgb(255 255 255 / 0.55)" strokeWidth={1.6} className="chain-real-shine" />
      </g>
    ) : (
      <g key={i} className={cls} style={style}>
        <rect x={cx - 27} y={29} width={54} height={10} rx={5} fill="rgb(0 0 0 / 0.45)" transform="translate(0 2)" />
        <rect x={cx - 27} y={28} width={54} height={10} rx={5} fill={fill} />
        <rect x={cx - 23} y={29.5} width={46} height={2.4} rx={1.2} fill="rgb(255 255 255 / 0.6)" className="chain-real-shine" />
      </g>
    );
  };
  return (
    <svg data-chain-links="" data-chain-real="" data-chain-state={won ? "won" : broken ? "snapped" : "on"} className="chain-real" viewBox={`0 0 ${viewW} ${CHAIN_VIEW_H}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        {/* Lit metal: a bright top edge, the body, a dark underside and a bounce light along the bottom. */}
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6d6" />
          <stop offset="0.28" stopColor="#f2c75c" />
          <stop offset="0.62" stopColor="#9a6a18" />
          <stop offset="0.86" stopColor="#5a3a0a" />
          <stop offset="1" stopColor="#d9a845" />
        </linearGradient>
        <linearGradient id={`${id}-steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6c7280" />
          <stop offset="0.35" stopColor="#3b404c" />
          <stop offset="0.75" stopColor="#1d2028" />
          <stop offset="1" stopColor="#4a505c" />
        </linearGradient>
        {/* The window: the sides clipped, the fall below left open. */}
        <clipPath id={`${id}-win`}>
          <rect x={0} y={-40} width={viewW} height={CHAIN_VIEW_H + 160} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-win)`}>
      <g className="chain-real-track" style={group}>
        {broken ? (
          <>
            <g className="chain-real-half is-left" style={{ transformOrigin: `${8 + start * CHAIN_PITCH}px ${CHAIN_VIEW_H / 2}px` }}>
              {Array.from({ length: links }, (_, i) => link(i, "chain-real-link is-made"))}
            </g>
            <g className="chain-real-burst" style={{ transformOrigin: `${8 + links * CHAIN_PITCH + CHAIN_PITCH / 2}px ${CHAIN_VIEW_H / 2}px` }}>
              <path d={`M${8 + links * CHAIN_PITCH + 6} 12 l10 14 -6 4 12 18`} className="chain-real-crack" />
            </g>
            <g className="chain-real-half is-right" style={{ transformOrigin: `${8 + (start + CHAIN_VIEW_LINKS) * CHAIN_PITCH}px ${CHAIN_VIEW_H / 2}px` }}>
              {Array.from({ length: total - links }, (_, k) => link(links + k, "chain-real-link"))}
            </g>
          </>
        ) : (
          Array.from({ length: total }, (_, i) => link(i, `chain-real-link${i < links ? " is-made" : ""}${i === links - 1 ? " is-new" : ""}`))
        )}
      </g>
      </g>
    </svg>
  );
}

/**
 * The link preview. Three-symbol cycles repeat (↺); chainCycleRev 1 shows all five
 * charms of the board, and on the reversed board the arrows point back (←) and the
 * highlight walks from the last charm to the first. `active` is the cycle index the
 * next tap needs.
 */
function RuleStrip({ cycle, active, compact, highlight = false, reversed = false, left, warn = false }: { cycle: ChainRuleItem[]; active: number; compact?: boolean; highlight?: boolean; reversed?: boolean; /** chainDepthRev 5: the window's share left, drawn round the next charm. */ left?: number; warn?: boolean }) {
  const long = cycle.length > 3;
  const size = compact ? 32 : long ? 36 : 40;
  // Fit the full Expert sequence, including the six arrows, on narrow phones.
  const slot = cycle.length >= 6 ? "min(36px, calc((100vw - 136px) / 7))" : "min(48px, 12vw)";
  const arrow = (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={reversed ? "rotate-180 text-amber-200" : "text-white"}>
      <path d="M1 6h10M7 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  return (
    <div data-chain-preview={long ? "five" : "three"} data-long-cycle={cycle.length >= 6 ? "" : undefined} data-chain-reversed={reversed ? "" : undefined} className={`flex shrink-0 items-center justify-center ${long ? "gap-1" : "gap-1.5"} rounded-md transition-colors duration-150 motion-reduce:transition-none ${highlight ? "bg-primary/20 ring-2 ring-primary" : reversed ? "bg-warn/15 ring-2 ring-warn" : "bg-transparent"}`} aria-label={long ? (reversed ? "Link preview, reversed" : "Link preview") : "Repeating rule"}>
      {cycle.map((item, index) => (
        <span key={`${item.shape}-${item.colour}`} className={`flex items-center ${long ? "gap-1" : "gap-1.5"}`}>
          {reversed && index > 0 && arrow}
          <span
            className={`chain-rule-slot relative flex items-center justify-center rounded-full border-2 transition-transform ${
              index === active ? `is-now ${reversed ? "border-warn" : "border-primary"}` : "border-transparent"
            }`}
            style={{ width: slot, height: slot }}
          >
            {left !== undefined && index === active && (
              <span data-chain-countdown="" className="pointer-events-none absolute -inset-1 flex items-center justify-center">
                <MomentumRing left={left} size={48} warn={warn} fill />
              </span>
            )}
            <NodeGlyph shape={item.shape} colour={GLYPH_COLOURS[item.colour]} size={size} bare />
          </span>
          {!reversed && (!long || index < cycle.length - 1) && arrow}
        </span>
      ))}
      {!long && <span className="font-mono text-xs text-muted-foreground">↺</span>}
    </div>
  );
}

/** Gold ring that drains clockwise; `left` is the remaining share 0–1. */
function MomentumRing({ left, size, warn, fill = false }: { left: number; size: number; warn?: boolean; /** Drawn to its box's size. */ fill?: boolean }) {
  const r = size / 2 - 3;
  const c = 2 * Math.PI * r;
  return (
    <svg width={fill ? "100%" : size} height={fill ? "100%" : size} viewBox={`0 0 ${size} ${size}`} className="pointer-events-none absolute -rotate-90" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-border)" strokeWidth="3" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={warn ? "var(--color-warn)" : GLYPH_COLOURS.GOLD}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.max(0, Math.min(1, left)))}
      />
    </svg>
  );
}

/** The chain broke or snapped: a wrong tap buzzes (lib/haptics.ts), a stall is no wrong answer; a recorded file on chain.breakTone replaces the tone. */
function breakFeedback(wrong: boolean): void {
  if (wrong) haptic("error", { inGame: true });
  if (!playCueSlot("chain.breakTone")) playTone(220, 380, "sawtooth", 0.3, 70);
}

const EXAMPLE_CYCLE: ChainRuleItem[] = [
  { shape: "circle", colour: "RED" },
  { shape: "square", colour: "BLUE" },
  { shape: "triangle", colour: "GREEN" },
  { shape: "circle", colour: "YELLOW" },
  { shape: "square", colour: "RED" },
];

const EXAMPLE_CHARMS: readonly { shape: ChainShape; colour: ChainNode["colour"]; x: number; y: number }[] = [
  { shape: "circle", colour: "RED", x: 14, y: 56 },
  { shape: "square", colour: "BLUE", x: 38, y: 34 },
  { shape: "triangle", colour: "GREEN", x: 64, y: 60 },
  { shape: "triangle", colour: "YELLOW", x: 87, y: 36 },
];

function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="chain-stage is-picture w-full max-w-[290px]">
        <ChainHead cycle={EXAMPLE_CYCLE} active={2} reversed={false} left={0.6} warn={false} soon={false} made={12} total={40} height={104} />
        <div className="relative h-32">
          {EXAMPLE_CHARMS.map((c) => {
            const box = charmBox(48);
            return <img key={`${c.x}`} src={charmUrl(c.shape, c.colour)} alt="" aria-hidden="true" draggable={false} className="absolute max-w-none" style={{ width: box.w, height: box.h, left: `calc(${c.x}% - ${box.cx}px)`, top: `calc(${c.y}% - ${box.cy}px)`, transform: `rotate(${chainTilt(c)}deg)` }} />;
          })}
        </div>
      </div>
      <p className="text-center font-mono text-[11px] text-muted-foreground">
        The green triangle comes next. Match both shape and colour.
      </p>
    </div>
  );
}

export function ChainLine({ nodes, path, broken }: { nodes: ChainNode[]; path: number[]; broken: boolean }) {
  const points = path
    .map((id) => nodes[id])
    .filter((node): node is ChainNode => Boolean(node));
  if (points.length < 2) return null;
  const colour = broken ? "var(--color-warn)" : GLYPH_COLOURS.GOLD;
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full transition-all duration-700 ease-in"
      style={broken ? { transform: "translateY(60%) rotate(6deg)", opacity: 0, transitionDelay: "250ms" } : undefined}
      aria-hidden="true"
    >
      <g opacity={0.64}>
        {points.slice(1).map((to, index) => {
          const from = points[index]!;
          const line = { x1: `${from.x}%`, y1: `${from.y}%`, x2: `${to.x}%`, y2: `${to.y}%`, strokeLinecap: "round" as const };
          return (
            <g key={index}>
              <line {...line} stroke={broken ? colour : "var(--chain-link-dark)"} strokeWidth={4} style={{ transition: "stroke 120ms" }} />
              <line {...line} stroke={colour} strokeWidth={2.5} strokeDasharray="7 4" style={{ transition: "stroke 120ms" }} />
              {!broken && <line {...line} stroke="#FFF1C2" strokeOpacity={0.75} strokeWidth={1.2} strokeDasharray="5 6" strokeDashoffset={-1} />}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** The milestones (and their pips) belong to chainDepthRev 1 and 2; the scoring standard (chainDepthRev 3) drops them. */
function chainUsesDepth(p: ChainPuzzleData | null | undefined): boolean {
  return chainDepthStamp(p) && !chainStandard(p);
}

/**
 * chainDepthRev 1 (Depth to 200): the three milestone pips, 10 / 20 / 30. Reached at a flowing pace: lit gold with a
 * glow; reached slower: a gold outline (fewer points); not yet: dim. Fixed size, laid over the counter row's side so
 * nothing moves.
 */
function MilestonePips({ reached, compact = false }: { reached: readonly ChainMilestone[]; compact?: boolean }) {
  return (
    <span data-chain-milestones="" className={`chain-milestones flex items-center ${compact ? "gap-1" : "gap-1.5"}`} aria-label={`Milestones: ${reached.length} of ${CHAIN_MILESTONES.length}`}>
      {CHAIN_MILESTONES.map((at) => {
        const m = reached.find((r) => r.at === at);
        const state = !m ? "open" : m.points >= CHAIN_MILESTONE_POINTS ? "full" : m.points > 0 ? "part" : "slow";
        return (
          <span key={at} data-milestone={at} data-milestone-state={state} className="chain-milestone">
            {at}
            {m && m.points > 0 ? <span className="chain-milestone-plus">+{m.points}</span> : null}
          </span>
        );
      })}
    </span>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, phaseStartedAt, roundNow = serverNow, stateKey = "chain" }: PuzzleStageProps) {
  const data: ChainPuzzleData | null = puzzle.type === "chain" ? puzzle : null;
  const [taps, setTaps] = useStageState<ChainTap[]>(stateKey, "chainTaps2", () => []);
  const [ended, setEnded] = useStageState<ChainBreak | null>(stateKey, "chainEnded", () => null);
  useGoalText(data?.chainLevel ? `Link ${chainRules(data).length} charms in order` : null);
  const calibrated = data?.chainClockRev === 1;
  // A foreground clock correction must never rewind the drain or reorder a restored log (including spare taps).
  const latest = useRef(taps.at(-1)?.t ?? 0);
  const elapsed = useCallback(() => {
    if (!calibrated) return Date.now() - phaseStartedAt;
    latest.current = Math.max(latest.current, Math.round(roundNow() - phaseStartedAt));
    return latest.current;
  }, [calibrated, phaseStartedAt, roundNow]);
  const [clock, setClock] = useState(elapsed);
  const [pulse, setPulse] = useState<number | null>(null);
  const [faster, setFaster] = useState(false);
  const [reverseFlash, setReverseFlash] = useState(false);
  const [sweep, setSweep] = useState(0);
  /** chainDepthRev 1: the milestone just reached (shown under FASTER), cleared with the banner. */
  const [milestoneFlash, setMilestoneFlash] = useState<ChainMilestone | null>(null);
  const submitted = useRef(false);
  const warned = useRef("");
  const rootRef = useRef<HTMLDivElement>(null);
  // Puzzle polish (3 Nov 2026): the charms' scale from the arena's size, measured before the first paint.
  const arenaRef = useRef<HTMLDivElement>(null);
  const [charmScale, setCharmScale] = useState(1);
  useBeforePaint(() => {
    const el = arenaRef.current;
    if (!el) return;
    const measure = () => setCharmScale(chainCharmScale(el.clientWidth, el.clientHeight));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  /** Latest board path (arena %) and length, for the dev effect preview only. */
  const previewRef = useRef<{ path: { x: number; y: number }[]; length: number }>({ path: [], length: 0 });
  useEffect(() => registerFxPreview("chain", () => fireChainFinish(rootRef.current, previewRef.current.path, previewRef.current.length)), []);

  // chainDepthRev 5: a break restarts the board, so the replay runs to the clock on screen (a window can run out untapped).
  const recovers = chainRecovers(data);
  const pairs = chainPairs(data);
  const replay = data ? replayChain(data, { taps, reason: ended ?? "timer" }, recovers && !locked ? Math.max(clock, latest.current) : undefined) : null;
  const encoded = useMemo(() => encodeChainAnswer({ taps, reason: ended ?? "timer" }), [taps, ended]);

  useEffect(() => onDraftAnswer?.(encoded), [encoded, onDraftAnswer]);

  const finish = useCallback(
    (reason: ChainBreak, nextTaps: ChainTap[]) => {
      if (submitted.current) return;
      submitted.current = true;
      setEnded(reason);
      const answer = encodeChainAnswer({ taps: nextTaps, reason });
      onDraftAnswer?.(answer);
      if (reason === "complete") onSubmit(answer);
      else {
        breakFeedback(reason === "wrong");
        setTimeout(() => onSubmit(answer), BREAK_HOLD_MS);
      }
    },
    [onDraftAnswer, onSubmit, setEnded],
  );

  // Clock, momentum drain and the warning tick.
  useEffect(() => {
    if (!replay || ended || locked) return;
    // An untimed first press needs no animation loop. Wake only at the
    // restart and the reminder, including when restoring a partly played row.
    if (pairs && replay.lastT === null) {
      const unlock = replay.recover?.lockedUntil ?? 0;
      const now = elapsed();
      const times = [unlock, unlock + 3000];
      const timers = times.filter((at) => at > clock).map((at) =>
        window.setTimeout(() => setClock(Math.max(at, elapsed())), Math.max(0, at - now)),
      );
      return () => timers.forEach((id) => window.clearTimeout(id));
    }
    let frame = 0;
    const loop = () => {
      const t = elapsed();
      setClock(t);
      // chainDepthRev 5: a window that runs out snaps the chain in the replay, never the round.
      if (replay.lastT !== null && !(recovers && t - replay.lastT > chainWindowMs(replay.links + 1, data ?? undefined))) {
        const windowMs = chainWindowMs(replay.links + 1, data ?? undefined);
        const left = windowMs - (t - replay.lastT);
        if (calibrated ? left < 0 : left <= 0) {
          finish("momentum", taps);
          return;
        }
        const key = left <= CHAIN_WARN_MS / 2 ? `${replay.links}b` : left <= CHAIN_WARN_MS ? `${replay.links}a` : "";
        if (key && warned.current !== key) {
          warned.current = key;
          playTick(0.35);
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [replay?.lastT, replay?.links, replay?.recover?.lockedUntil, ended, locked, calibrated, elapsed, finish, pairs, taps]); // eslint-disable-line react-hooks/exhaustive-deps

  // Stage 12 F2: the tally of links on a run that made some and didn't finish. Joe's rule (5 Dec 2026): a full chain
  // keeps its own shine, untouched; a break plays its own moment (the strip, the shake, the tone) first, the tally after.
  const runOver = Boolean(ended) || locked;
  const fullChain = ended === "complete";
  const totalLinks = data ? chainRules(data).length : 0;
  const brokeOff = ended === "wrong" || ended === "momentum";
  const finale = useFamilyFinish(runOver && !fullChain && (replay?.links ?? 0) > 0, "chain", brokeOff ? AFTER_FINISH_MS : RUN_FINISH_MS, true, brokeOff ? BREAK_HOLD_MS : 0);

  useBoardFinish({
    // The win: the chain glows link by link along the strip (RealChain), the board keeping the frame's light.
    win: ({ reduced }) => (reduced ? 240 : Math.min(1_600, 400 + totalLinks * CHAIN_GLOW_STEP_MS)),
  });

  // chainDepthRev 5: each break's shake and tone once, as it happens (not again for the breaks a rejoin restores).
  const snaps = replay?.recover?.snaps ?? [];
  const lastSnap = snaps.at(-1);
  const snapsShown = useRef(snaps.length);
  useEffect(() => {
    if (snaps.length > snapsShown.current && !locked) {
      breakFeedback(lastSnap?.kind === "wrong");
    }
    snapsShown.current = snaps.length;
  }, [snaps.length]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!data || !replay) return null;
  const snapping = !ended && !locked && lastSnap !== undefined && clock < (replay.recover?.lockedUntil ?? 0) ? lastSnap : null;
  const links = replay.links;
  const rules = chainRules(data);
  const boardIndex = chainBoardIndex(links, data);
  const board = data.boards[boardIndex] ?? [];
  const path = snapping ? snapping.path : (replay.used[boardIndex] ?? []);
  const used = new Set(path);
  const broken = ended === "wrong" || ended === "momentum" || snapping !== null;
  /** The link the chain broke at, and why (the strip's line). */
  const brokeAt = snapping ? snapping.link : links;
  const brokeSlow = snapping ? snapping.kind === "momentum" : ended === "momentum";
  const over = Boolean(ended) || locked;
  // The Speed overhaul (15 Nov 2026; sound only): a soft whoosh as the board reshuffles every 5 links, and a heartbeat
  // under the link tones for the last 5 links, quickening as the end nears.
  const shownBoard = useRef(boardIndex);
  useEffect(() => {
    if (boardIndex !== shownBoard.current && !over) playCueSlot("chain.reshuffle");
    shownBoard.current = boardIndex;
  }, [boardIndex, over]);
  const lastFive = !over && links >= rules.length - 5 && links < rules.length;
  useEffect(() => {
    if (!lastFive) return undefined;
    const ms = 700 - 60 * (links - (rules.length - 5));
    playCueSlot("chain.heartbeat", 0.8);
    const id = window.setInterval(() => playCueSlot("chain.heartbeat", 0.8), ms);
    return () => window.clearInterval(id);
  }, [lastFive, links, rules.length]);
  // The ring sits on the last linked node; after a reshuffle it follows that slot.
  const lastSlot = replay.used[chainBoardIndex(Math.max(0, links - 1), data)]?.at(-1) ?? null;
  const windowMs = chainWindowMs(links + 1, data);
  const left = replay.lastT === null ? 1 : (windowMs - (clock - replay.lastT)) / windowMs;
  // Speed review fixes (15 Nov 2026, display only): the tier is the momentum band the next link is in.
  const tier = chainWindowTier(links, data);
  const depth = chainUsesDepth(data);
  const milestones = depth ? chainMilestones(taps, links, chainDepthRevOf(data)) : [];
  previewRef.current = {
    path: (path.length >= 2 ? path.map((id) => board[id]) : board.slice(0, chainBlockOf(data))).filter((n): n is ChainNode => Boolean(n)),
    length: rules.length,
  };

  const tap = (nodeId: number, charm?: Element | null) => {
    if (over || submitted.current) return;
    const t = Math.max(0, Math.round(elapsed()));
    if (calibrated && t > chainTimeLimitMs(data)) return;
    const next = { node: nodeId, t };
    const nextTaps = [...taps, next];
    let verdict: ReturnType<typeof chainTapVerdict>;
    if (recovers) {
      // chainDepthRev 5: the replay judges the tap; one that did nothing is not sent, and a break carries on.
      const after = replayChain(data, { taps: nextTaps, reason: "timer" }, t);
      const did = after.recover?.outcomes.at(-1);
      setClock(t);
      if (did !== "ok" && did !== "wrong") return;
      setTaps(nextTaps);
      if (did === "wrong") return;
      verdict = "ok";
    } else {
      verdict = chainTapVerdict(data, replay, next);
      setTaps(nextTaps);
    }
    // D3's spare link (Easy): a forgiven wrong tap is kept in the log and the chain goes on.
    if (verdict === "spare") return;
    if (verdict !== "ok") {
      finish(verdict, nextTaps);
      return;
    }
    // Polish batch S: the shared right-move glow on the charm just linked (display only).
    if (!recovers) rightMoveFlash(charm);
    // Pitch climbs a semitone per link (a recorded chain.linkTone climbs the same way).
    const climb = Math.pow(2, (pairs ? links % chainBlockOf(data) : links) / 12);
    if (!playCueSlot("chain.linkTone", 1, climb)) playTone(440 * climb, 110, "triangle", 0.22);
    const made = links + 1;
    const sameBoard = !pairs || chainBoardIndex(made, data) === boardIndex;
    setPulse(sameBoard ? nodeId : null);
    if (sameBoard) setTimeout(() => setPulse((current) => (current === nodeId ? null : current)), 180);
    const reverseNow = chainReverseStarts(data ?? undefined).includes(made);
    // Speed review fixes (15 Nov 2026, display only): FASTER shows when the next link's window actually shrinks
    // (links 13 and 26 on today's bands), and a milestone's line shows at its own link (10, 20, 30).
    if (chainWindowShrinksAfter(made, data)) {
      setFaster(true);
      setTimeout(() => setFaster(false), 900);
      // The FASTER banner (hidden under the REVERSE flash when both land on one link).
      if (!reverseNow) soundCue("chain.faster");
    }
    if (depth && (CHAIN_MILESTONES as readonly number[]).includes(made)) {
      const reachedNow = chainMilestones(nextTaps, made, chainDepthRevOf(data)).find((m) => m.at === made) ?? null;
      setMilestoneFlash(reachedNow);
      setTimeout(() => setMilestoneFlash((current) => (current === reachedNow ? null : current)), 900);
    }
    if (reverseNow) {
      setReverseFlash(true);
      setTimeout(() => setReverseFlash(false), 1_100);
      // The Speed redesign: the gold sweep crosses the chain strip right to left, flipping the cycle's arrows.
      setSweep((n) => n + 1);
      setTimeout(() => setSweep(0), CHAIN_SWEEP_MS);
      soundCue("chain.reverse");
    }
    if (made >= rules.length) {
      // Finish effect fires synchronously, then the chain is submitted exactly as before.
      const finalPath = [...path, nodeId].map((id) => board[id]).filter((n): n is ChainNode => Boolean(n));
      // The signed look (chainDepthRev 5) plays its registered finish instead (roundEnd).
      if (!recovers) fireChainFinish(rootRef.current, finalPath, rules.length);
      finish("complete", nextTaps);
    }
  };

   const cycle = chainCycleAt(data, links);
   const need = chainRequiredAt(data, links);
   const reversed = chainReversedAt(data, links) && !over;
   // chainCycleRev 1: the warning banner before the reversed board, then a reverse flash as it starts.
   // The levels (the Speed overhaul): the next reversed run's start (today's link 20, or each of a level's runs).
   const reverseNext = chainReverseStarts(data).find((at) => links < at) ?? null;
   const reverseSoon = !over && reverseNext !== null && links >= reverseNext - (CHAIN_REVERSE_AT - CHAIN_REVERSE_WARN_AT) && links < reverseNext;
   const changedAt = recovers ? (links === boardIndex * chainBlockOf(data) ? (replay.lastT ?? undefined) : undefined) : taps[boardIndex * chainBlockOf(data) - 1]?.t;
   // The signed look (December 2026): the rounds whose chain recovers from a break, the ones dealt today.
   if (recovers) {
     const won = links >= rules.length, at = won ? links - 1 : snapping ? snapping.link : links, lastTap = taps.at(-1);
     const nextRow = (boardIndex + 1) * chainBlockOf(data);
     const turn = !over && !won && nextRow < rules.length && nextRow - links <= 2 && chainReversedAt(data, nextRow) !== reversed;
     const banner = won || over ? null : pairs && turn ? (reversed ? "Next row goes right" : "Next row goes left") : reversed ? "Reverse, last to first" : !pairs && reverseSoon ? `Reverse after link ${reverseNext}` : null;
     return (
       <div ref={rootRef} data-polish="chain" data-chain-signed="" data-stage-column="1.5" data-chain-tier={tier} className="relative flex min-h-0 flex-1 flex-col">
         <p className="sr-only" data-chain-count={links}>{won ? (snaps.length ? "Full chain" : "Unbroken") : `Links ${links}/${rules.length}`}</p>
         {banner ? <p data-chain-reverse-banner={reversed ? "on" : "soon"} role="status" className="sr-only">{banner}</p> : null}
         {snapping ? <p data-chain-broken="" role="status" className="sr-only">{`Chain broken at link ${snapping.link + 1}, ${snapping.kind === "momentum" ? "too slow" : "wrong charm"}, back to ${snapping.backTo}`}</p> : null}
         <ChainCharms
           nodes={won ? (data.boards[chainBoardIndex(links - 1, data)] ?? board) : board}
           path={won ? (replay.used[chainBoardIndex(links - 1, data)] ?? []) : path}
           bad={snapping?.kind === "wrong" ? (lastTap?.node ?? null) : null}
           locked={over || snapping !== null}
           pulse={pulse}
           shaking={snapping !== null}
           made={links}
           total={rules.length}
           pairs={pairs}
           onTap={tap}
           head={(height, ended) => (
             <ChainHead
               cycle={chainCycleAt(data, at)}
               active={won ? null : chainCycleIndex(data, at)}
               reversed={chainReversedAt(data, at)}
               left={over || snapping ? 0 : left}
               ringless={over || ended}
               warn={replay.lastT !== null && left * windowMs <= CHAIN_WARN_MS}
               pairs={pairs}
               soon={pairs ? turn : reverseSoon}
               quiet={pairs && boardIndex > 0 && path.length > 0 && rules.length > 24 && !snapping && left > 0.55}
               hint={pairs && replay.lastT === null && clock - (replay.recover?.lockedUntil ?? 0) >= 3000}
               made={snapping ? snapping.backTo : links}
               falling={snapping ? snapping.link - snapping.backTo : 0}
               total={rules.length}
               height={height}
               over={won}
             />
           )}
         />
         {need && !over ? <span className="sr-only">Next: {need.colour.toLowerCase()} {need.shape}</span> : null}
       </div>
     );
   }
   const cycleHighlight = boardIndex > 0 && changedAt !== undefined && clock - changedAt < CYCLE_HIGHLIGHT_MS && !over;

  return (
    <div
      ref={rootRef}
      data-polish="chain"
      data-chain-art=""
      style={CHAIN_ART_STYLE}
      data-stage-column="1.5" data-chain-tier={tier} className="relative flex min-h-0 flex-1 flex-col gap-1.5 pt-3"
    >
      <ChainDefs />
      <p className="speed-count relative">
        {ended === "complete" ? (snaps.length ? "Full chain" : "Unbroken") : `Links ${links}/${rules.length}`}
        {depth && <span className="absolute inset-y-0 right-1 flex items-center"><MilestonePips reached={milestones} /></span>}
      </p>
      {/* The Speed overhaul (15 Nov 2026): "Chain broken" sits on the chain strip at the top, never over the board
          while the round still runs. Display only. */}
      <div data-chain-strip="" className="relative shrink-0">
        <RealChain links={brokeAt} total={rules.length} broken={broken} won={ended === "complete"} />
        {sweep ? (
          <div key={sweep} data-chain-reverse-flash="" data-chain-sweep="" className="chain-sweep" aria-hidden="true">
            <span />
          </div>
        ) : null}
        {broken && (
          <div data-chain-broken="" className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center">
            <p className="chain-broken-strip flex h-6 items-center gap-2 whitespace-nowrap rounded-full border-2 border-warn bg-background px-3 text-xs animate-scale-in">
              <span className="font-display font-black uppercase tracking-wider text-warn">Chain broken</span>
              <span className="font-mono text-foreground">
                at link {brokeAt + 1} · {brokeSlow ? "too slow" : snapping ? "wrong charm" : "wrong tap"}
                {snapping ? ` · back to ${snapping.backTo}` : null}
              </span>
            </p>
          </div>
        )}
      </div>
      <RuleStrip cycle={cycle} active={chainCycleIndex(data, links)} highlight={cycleHighlight && !reversed} reversed={reversed} {...(recovers && !over ? { left, warn: replay.lastT !== null && left * windowMs <= CHAIN_WARN_MS } : {})} />
      {(reverseSoon || reversed) && (
        <p data-chain-reverse-banner={reversed ? "on" : "soon"} role="status" className={`chain-reverse-tag mx-auto shrink-0 rounded-full px-3 py-0.5 text-center font-display text-sm font-black tracking-wide ${reversed ? "is-on" : ""}`}>
          {reversed ? "Reverse: last to first" : `Reverse after link ${reverseNext ?? CHAIN_REVERSE_AT}`}
        </p>
      )}
      <div ref={arenaRef} data-play-area data-game-arena="tall" className={`relative min-h-0 w-full flex-1 ${broken ? "animate-shake" : ""}`}>
        <ChainLine nodes={board} path={path} broken={broken} />
        {board.map((node, index) => {
          const isUsed = used.has(index);
          const ringed = index === lastSlot && !over && replay.lastT !== null;
          const glyph = Math.round(CHARM_GLYPH * charmScale);
          const box = Math.max(NODE + 10, Math.round((NODE + 10) * charmScale));
          return (
            <button
              key={index}
              type="button"
              disabled={over || isUsed || snapping !== null}
              aria-label={`${node.colour.toLowerCase()} ${node.shape}`}
              data-pointer-index={index}
              onPointerDown={(event) => {
                event.preventDefault();
                const hit = pointerElementIndex(event.currentTarget);
                if (hit !== null) tap(hit, event.currentTarget);
              }}
              className={`absolute flex items-center justify-center rounded-full border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent] ${
                isUsed && !ringed ? "opacity-35" : ""
              } ${pulse === index ? "scale-125" : "scale-100"}`}
              style={{
                width: box,
                height: box,
                left: `calc(${node.x}% - ${box / 2}px)`,
                top: `calc(${node.y}% - ${box / 2}px)`,
                transition: calibrated ? "transform 150ms ease-out, opacity 150ms" : "left 150ms ease-out, top 150ms ease-out, transform 150ms ease-out, opacity 150ms",
              }}
            >
              {ringed && <MomentumRing left={left} size={box} warn={left * windowMs <= CHAIN_WARN_MS} />}
              <NodeGlyph shape={node.shape} colour={GLYPH_COLOURS[node.colour]} size={glyph} grow={1.25} bare />
            </button>
          );
        })}
        {(faster || milestoneFlash) && !over && (
          <div data-chain-faster={faster ? "" : undefined} className="pointer-events-none absolute inset-x-0 top-1/3 text-center font-display text-4xl font-black tracking-widest text-primary animate-scale-in">
            {faster ? "FASTER" : null}
            {milestoneFlash ? (
              <span data-chain-milestone-flash="" className="chain-milestone-flash block text-base tracking-[0.2em]">
                {milestoneFlash.points > 0 ? `${milestoneFlash.at} in a row · +${milestoneFlash.points}` : `${milestoneFlash.at} in a row`}
              </span>
            ) : null}
          </div>
        )}
      </div>
      {finale ? (
        <FinishTally
          tone="speed"
          marks={Array.from({ length: rules.length }, (_, i) => (i < links ? "gold" : i === links && broken ? "break" : "empty"))}
          head={`${links} ${links === 1 ? "link" : "links"}`}
          sub={`of ${rules.length}`}
        />
      ) : null}
      {need && !over && (
        <span className="sr-only">
          Next: {need.colour.toLowerCase()} {need.shape}
        </span>
      )}
    </div>
  );
}

/**
 * The reveal (puzzle polish, 3 Nov 2026): the shared verdict row above it ("Solved in 41.2 s" / "Partly solved" with
 * the mark and the stored score, as every puzzle), then the chain itself, the links made, how it ended and the
 * milestones, laid out as the other puzzle reveals (board first, plain lines under it).
 */
/** Stage 12's shared finish: the links made ("20 of 40 links"), the reveal's own count. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "chain") return null;
  return count(replayChain(puzzle, decodeChainAnswer(answer, puzzle)).links, chainRules(puzzle).length, "links");
}

function Reveal({ timeLimitMs, puzzle, myAnswer, myMsRemaining, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "chain") return null;
  const answer = decodeChainAnswer(myAnswer ?? "", puzzle);
  const replay = replayChain(puzzle, answer);
  if (chainPairs(puzzle) && replay.recover)
    return <ChainReview key={myAnswer} p={puzzle} replay={replay} taps={answer.taps} />;
  const total = chainRules(puzzle).length;
  const elapsed =
    myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;
  const broken = replay.reason === "wrong" || replay.reason === "momentum";
  const ending =
    replay.reason === "complete"
      ? "Full chain"
      : replay.reason === "wrong"
        ? `Broken at link ${replay.links + 1}: wrong tap`
        : replay.reason === "momentum"
          ? `Broken at link ${replay.links + 1}: too slow`
          : "Time ran out";
  const milestones = chainUsesDepth(puzzle) ? chainMilestones(answer.taps, replay.links, chainDepthRevOf(puzzle)) : null;
  // The Speed overhaul (Joe, 15 Nov 2026; display only): the chain as pips (made gold, the break red), what the
  // chain needed beside what was tapped, and the figures that explain the score.
  const needed = broken ? chainRequiredAt(puzzle, replay.links) : undefined;
  const wrongTap = replay.reason === "wrong" ? answer.taps[replay.links] : undefined;
  const tapped = wrongTap ? puzzle.boards[chainBoardIndex(replay.links, puzzle)]?.[wrongTap.node] : undefined;
  return (
    <div data-polish-reveal="chain" className="flex w-full flex-col items-center gap-3 pt-1">
      <ChainDefs />
      <RevealPanel title="Your chain" testId="chain">
        {chainRecovers(puzzle) ? (
          <svg className="chain-reveal-links" viewBox="8 104 374 40" role="img" aria-label={`${replay.links} of ${total} links`}>
            <defs dangerouslySetInnerHTML={LINK_DEFS} />
            <ChainLinks made={replay.links} falling={0} total={total} />
          </svg>
        ) : <RevealPips
          testId="chain"
          label={`${replay.links} of ${total} links`}
          pips={Array.from({ length: total }, (_, i) => (i < replay.links ? "gold" : i === replay.links && broken ? "break" : "empty"))}
        />}
        <p data-chain-reveal-links="" className="sr-caption">
          {replay.links} of {total} links
        </p>
      </RevealPanel>
      {needed ? (
        <RevealPanel title={replay.reason === "wrong" ? "Wrong charm" : "Too slow"} testId="chain-break">
          <div data-chain-reveal-break="" className="flex items-center justify-center gap-6">
            <span className="flex flex-col items-center gap-1">
              <span className="rounded-full ring-4 ring-primary ring-offset-2 ring-offset-black">
                <NodeGlyph shape={needed.shape} colour={GLYPH_COLOURS[needed.colour]} size={64} />
              </span>
              <span className="sr-caption">Needed</span>
            </span>
            {tapped ? (
              <span className="flex flex-col items-center gap-1">
                <span className="rounded-full ring-4 ring-warn ring-offset-2 ring-offset-black">
                  <NodeGlyph shape={tapped.shape} colour={GLYPH_COLOURS[tapped.colour]} size={64} />
                </span>
                <span className="sr-caption" data-tone="warn">You tapped</span>
              </span>
            ) : null}
          </div>
          <RevealCaption tone="warn">{ending}</RevealCaption>
        </RevealPanel>
      ) : (
        <RevealCaption tone={replay.reason === "complete" ? "good" : undefined}>{ending}</RevealCaption>
      )}
      <RevealNumbers
        testId="chain"
        items={[
          { id: "links", label: "Links", value: `${replay.links}/${total}`, tone: "gold" },
          elapsed !== null ? { id: "time", label: "Time", value: `${elapsed.toFixed(1)} s` } : null,
          // chainDepthRev 5: the longest uninterrupted chain, and the breaks by kind.
          replay.recover ? { id: "best", label: "Best chain", value: replay.recover.best } : null,
          replay.recover ? { id: "wrong", label: "Wrong charms", value: replay.recover.wrong } : null,
          replay.recover ? { id: "slow", label: "Ran out", value: replay.recover.lapses } : null,
          milestones ? { id: "streaks", label: "Milestones", value: milestones.length } : null,
        ]}
      />
      {milestones ? (
        <div data-chain-reveal-milestones="" className="flex flex-col items-center gap-1">
          <MilestonePips reached={milestones} compact />
          <p className="text-center text-[13px] text-[#D4D4DC]">{revealDepthLine(milestones, myExtra)}</p>
        </div>
      ) : null}
    </div>
  );
}

/** "Milestones +8 · stretch +12" from the stored grade (the milestones from the answer before it arrives). */
function revealDepthLine(milestones: readonly ChainMilestone[], extra: Record<string, unknown> | null | undefined): string {
  const stored = typeof extra?.["milestonePoints"] === "number" ? (extra["milestonePoints"] as number) : milestones.reduce((a, m) => a + m.points, 0);
  const stretch = typeof extra?.["stretch"] === "number" ? (extra["stretch"] as number) : 0;
  return `Milestones +${stored}${stretch > 0 ? ` · speed beyond 150 +${stretch}` : ""}`;
}

export const chainTapPuzzle: PuzzleDefinition = {
  // The Speed overhaul's levels: what the level changes, in one line on the round intro (Normal: none).
  introLine: (puzzle) => speedLevelLine(puzzle.type, puzzleLevel(puzzle)),
  key: "chain",
  name: gameDisplayName("chain"),
  category: "speed",
  timeLimitMs: CHAIN_TIME_MS,
  revealMs: 5_000,
  generate: () => ({ type: "chain", cycle: [], boards: [] }) satisfies ChainPuzzleData,
  check: () => false,
  revealHeading: "Your chain",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  // The signed round end (December 2026): won when the whole chain is linked; the one loss is the clock.
  roundEnd: puzzleRoundEnd({
    outcome: ({ puzzle, answer }) =>
      puzzle.type !== "chain" ? null : replayChain(puzzle, decodeChainAnswer(answer, puzzle)).links >= chainRules(puzzle).length ? { result: "win" } : { result: "loss", cause: "clock" },
    finishMs: { win: 3_800, loss: 3_600 },
    Box: ChainBox,
    boxParts: ["Finish", "Speed", "Clean", "Progress"],
    line: ({ puzzle, correct, extra: { links, wrongCharms, lapses } }) => {
      if (puzzle.type !== "chain" || typeof links !== "number") return null;
      if (!correct) return `${links} of ${chainRules(puzzle).length} links made`;
      return wrongCharms || lapses ? `All ${links} links made` : `${links} links without a break`;
    },
  }),
};
