import { BALANCE_CSS, BALANCE_DEFS, IronKettlebell, ScalesLevelFx } from "@/components/puzzles/balanceArt";
import { NumberStage, numberArt, stageFailCue, type StageExit } from "@/components/puzzles/number/overhaul";
import { balanceFreeMoves } from "@/lib/duel/numberOverhaul";
import { balanceHidden } from "@/lib/duel/balanceLevels";
import { balanceHangCost, balanceLeftOnTray, balanceMovedWeights, balanceNearMiss, balanceRevealMarks, balanceTiltDeg, balanceTorqueText } from "@/lib/duel/numberOverhaulInput";
import { gameFx, releaseGameFx } from "@/lib/fx/kit";
import { balanceTorque } from "@/lib/duel/balance";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { PolishStyle, soundCue, useSolveFx } from "@/components/puzzles/numberPolish";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { useReducedMotion } from "@/lib/motion";
import { useGameColumnLayout } from "@/components/puzzles/gameColumn";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { Button } from "@/components/ui/button";
import { useStageCorrectHold } from "@/components/puzzles/StageCorrect";
import {
  BAL_REVEAL_MS,
  BAL_TIME_MS,
  balanceScaleCount,
  balanceScalesSolved,
  balanceSolvedCount,
  balanceTilt,
  decodeBalance,
  encodeBalance,
  pegDistance,
  pegIsLeft,
  scalePegs,
  scaleSolved,
  type Placement,
} from "@/lib/duel/balance";
import { BalanceBox } from "@/components/puzzles/number/balanceLook";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { balanceLine } from "@/components/puzzles/number/resultLines";
import { balanceSharedDealt, balanceSharedLevel, replayBalanceShared } from "@/lib/duel/balanceShared";
import { BalanceSharedReveal, BalanceSharedStage } from "./balanceShared";
import { useStageState } from "@/lib/duel/stageState";
import { balancePlaceLimits, joinCountSuffix, limitText, splitCountSuffix } from "@/lib/duel/moveLimits";
import type { BalancePuzzleData, BalanceScale } from "@/lib/duel/types";
import { playLock } from "@/lib/sound";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { BEAT_CLEAR_MS, FinishSteps, SOLVE_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { useGoalProgress, useStageGoal } from "@/components/duel/GameFrame";
import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-layout/batch-w-balance.css";
// The Number overhaul's shared look (darker background, navy and champagne controls), loaded with the game.
import "@/polish-layout/number-overhaul.css";
import "@/polish-number/redesign.css";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { gameFx as kitFx2 } from "@/lib/fx/kit";

const PEG_GAP = 0;
const MIN_PEG_WIDTH = 44;
/** A live round's widest notch (3 Nov 2026): the scale fills the panel on a 414 px phone. */
const LIVE_PEG_WIDTH = 50;
/** A live round's kettlebells (Beam `fill`): drawn this many notch widths wide, every other one this many bells lower. */
const FILL_SPILL = 1.9;
const FILL_STAGGER = 0.9;
/** The kettlebell art's body is this share of its width (the rest is transparent margin). */
const BELL_BODY = 0.775;
/** Beam fill: every bell's rod below the hook, so the top row hangs clear of the tags too. */
const FILL_ROD = 18;
/** balanceRev 2's 10-notch scale: ten notches must fit a 375 px phone, so each may narrow to this. */
const MIN_WIDE_PEG_WIDTH = 32;
/**
 * A live round's 10-notch scale (22 Nov 2026, display only): a notch is at least this wide where the screen allows. On a
 * 375 px phone ten notches fit 351 px (35 each), so the stage reaches into its side margins by up to LIVE_WIDE_BLEED a
 * side (6 px left to the screen's edge) to give each 36 px.
 */
const LIVE_WIDE_PEG_TARGET = 36;
const LIVE_WIDE_BLEED = 6;

function Disc({ value, fixed, width, height, spill, round = false }: { value: number; fixed: boolean; width: number; height: number; spill?: number; round?: boolean }) {
  if (round) return <RoundWeight value={value} fixed={fixed} width={width} height={height} />;
  return <IronKettlebell value={value} fixed={fixed} width={width} height={height} {...(spill ? { spill } : {})} />;
}

/**
 * The redesign's weight (gallery round 2, Joe 14 Dec 2026; display only): a round green weight with its number, hung by a
 * silver loop, filling its box's width (the box is the notch's tap target, unchanged). A weight the scale came with
 * (fixed) is the same disc in slate, so it still reads as one that can't be moved.
 */
export function RoundWeight({ value, fixed, width, height }: { value: number; fixed: boolean; width: number; height: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const d = Math.max(20, Math.min(width - 2, height - 10));
  const r = d / 2, cx = width / 2, cy = height - r - 1;
  const loop = Math.max(6, r * 0.55);
  return (
    <svg data-round-weight="" data-fixed={fixed ? "" : undefined} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="block shrink-0 overflow-visible" style={{ width, height }}>
      <defs>
        <radialGradient id={`rw-${id}`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor={fixed ? "#c4d0cb" : "#9af0b6"} />
          <stop offset="0.55" stopColor={fixed ? "#7f938b" : "#47c378"} />
          <stop offset="1" stopColor={fixed ? "#4b5d56" : "#1f7f49"} />
        </radialGradient>
      </defs>
      <path d={`M${cx - loop} ${cy - r + 3}A${loop} ${loop} 0 0 1 ${cx + loop} ${cy - r + 3}`} fill="none" stroke="#c9d2dc" strokeWidth={Math.max(3, r * 0.16)} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#rw-${id})`} stroke={fixed ? "#2f3d38" : "#145233"} strokeWidth="1.5" />
      <ellipse cx={cx - r * 0.38} cy={cy - r * 0.5} rx={r * 0.32} ry={r * 0.17} fill="#fff" opacity="0.45" />
      <text x={cx} y={cy} dy="0.36em" textAnchor="middle" fontFamily="var(--jz-font)" fontWeight="900" fontSize={Math.round(r * 1.14)} fill={fixed ? "#16201c" : "#0c2b1a"}>{value}</text>
    </svg>
  );
}

export function BalanceArt() {
  return <>
    <PolishStyle id="balance" css={BALANCE_CSS} />
    {BALANCE_DEFS}
  </>;
}

/** The stage's spoken status (the old CORRECT line, now heard only: the stage moment is the visible one). */
function StageStatus({ holding }: { holding: boolean }) {
  return <span className="sr-only" role="status" aria-live="polite">{holding ? "Balanced" : ""}</span>;
}

/** Below this the existing ±12° tilt is too faint to see, so unbalanced beams show at least this much. */
const MIN_VISIBLE_TILT = 5;
function visibleTilt(scale: BalanceScale, placement: Placement): number {
  if (scaleSolved(scale, placement)) return 0;
  const tilt = balanceTilt(scale, placement);
  if (tilt === 0) return 0;
  return Math.sign(tilt) * Math.min(12, Math.max(MIN_VISIBLE_TILT, Math.abs(tilt)));
}

/** Render-only beam tilt and peg offsets: a quick ease with a small settle past level. */
/** The Number overhaul: how long an out-of-hangs scale takes to grey and slide away before the next one. */
const FAIL_SLIDE_MS = 850;
/** How long the "Pick a weight first" nudge shows. */
const NUDGE_MS = 1400;

const TILT_EASE = "transform 260ms cubic-bezier(.34,1.4,.55,1)";

/**
 * The Number overhaul's effects (stage 2, 15 Nov 2026; the effects kit): display only, after the move's render. Each
 * animates a piece's own art (never a button, notch or the board), `silent` where the game plays its own cue.
 */
function afterPaint(fn: () => void): void {
  if (typeof window !== "undefined") requestAnimationFrame(() => requestAnimationFrame(fn));
}

export function Beam({ scale, placement, spacing, onWeightTap, onPlace, onEmptyNotch, torque, marks, selected, showControls = false, height, compact = false, solving = false, fill = false, kitFx = false, chains = false, span, round = chains, maxTilt, tall }: {
  /** The whole drawing's height on a small beam (the stand is as long as that leaves). */
  tall?: number;
  /** The redesign's round weights on a beam without chains (balanceRev 6's smaller scales). */
  round?: boolean;
  /** The beam tips by how far off it is, up to this many degrees (balanceRev 6). */
  maxTilt?: number;
  /** The Number redesign (14 Dec 2026, display only): weights on chains, the beam tilting up to 16° by the difference in
      turning force, and the turning force as two bars that meet when level (in place of the "18 | 15" plaque). */
  chains?: boolean;
  /** chains: the width the beam is drawn across (the mockup's near-full-width beam), round the same notches. */
  span?: number | undefined;
  /**
   * balanceRev 4's live beam (the Number overhaul's effects): the tilt proportional to how far off the scale is
   * (balanceTiltDeg), a pointer at the pivot for the near-miss tremble and the balanced lock, and the kit's drop in
   * place of the old CSS one. Older stamps' beams, intros and reveals draw as before.
   */
  kitFx?: boolean;
  /**
   * A live round's beam fills its wall (Joe, 15 Nov 2026): the kettlebells grow past their notch (1.6 times its width),
   * every other notch's hanging a bell's height lower on a brass rod so neighbours never touch, and the whole
   * instrument (tags, beam, bells, the balance) is centred in the wall's height. Display only: the notches' places,
   * widths and tap targets are unchanged.
   */
  fill?: boolean;
  /** The reveal: tray weights ringed in gold (hung somewhere other than in your arrangement). */
  marks?: ReadonlySet<number> | undefined;
  scale: BalanceScale; placement: Placement; spacing: number;
  onWeightTap?: (tray: number) => void; onPlace?: (peg: number) => void;
  /** A free notch tapped with no weight picked (the Number overhaul's "Pick a weight first" nudge). */
  onEmptyNotch?: () => void;
  /** balanceRev 4: the balance shown under the beam ("18 | 15"). */
  torque?: string | undefined;
  selected?: number | null; showControls?: boolean;
  /** Total drawing height; the beam sits a little above the middle. */
  height?: number;
  /** Reveal: a short stand, so three beams fit one screen. */
  compact?: boolean;
  /** The completion moment: the brass shines along its length. */
  solving?: boolean;
}) {
  const balanced = scaleSolved(scale, placement);
  const forces = balanceTorque(scale, placement);
  const tilt = maxTilt !== undefined ? (redesignTilt(forces.left, forces.right) * maxTilt) / REDESIGN_TILT_MAX : chains ? (balanced ? 0 : redesignTilt(forces.left, forces.right)) : kitFx ? (balanced ? 0 : balanceTiltDeg(forces.left, forces.right)) : visibleTilt(scale, placement);
  const pegs = scalePegs(scale);
  const width = spacing * pegs;
  const big = height !== undefined;
  const weight = big ? 52 : Math.min(44, spacing);
  // A weight's art is exactly its button: 44 × 52 on the live beam, 44 × 44 in the old layout.
  const bellW = big ? spacing : weight;
  // A wider live notch (3 Nov 2026) grows the hung kettlebell with it, keeping its 44 × 52 shape.
  // The Number overhaul: a live beam's bells half as big again, spilling a little past their notch (the button is the notch).
  const spill = chains ? 1 : fill ? FILL_SPILL : big ? 1.3 : 1;
  const bellH = chains ? Math.round(spacing * 72 / 60) : fill ? Math.round(spacing * FILL_SPILL * 72 / 60) : big ? Math.max(72, Math.round(spacing * 52 / 44 * 1.4)) : showControls ? weight : Math.round(weight * 52 / 44);
  // Every other notch hangs lower (fill), so two neighbours' bells never meet.
  const stagger = fill && !chains ? Math.round(bellH * FILL_STAGGER) : 0;
  // fill: the block (tags 32 above the beam, hook, the staggered bells, the balance plaque) centred above the bench.
  // Keep both ends clear at full tilt. Keep the pivot high when the chain
  // reaches its natural length, instead of stretching the links down the screen.
  const tiltRoom = Math.ceil((width / 2) * Math.sin((REDESIGN_TILT_MAX * Math.PI) / 180));
  const chainRoom = (height ?? 0) - 2 * (40 + tiltRoom) - bellH;
  const chainLen = chains ? Math.max(40, Math.min(width * 0.59, chainRoom)) : 0;
  const chainBeamY = 40 + tiltRoom + Math.round(Math.max(0, chainRoom - chainLen) / 4);
  const rod = fill ? (chains ? Math.round(chainLen) : FILL_ROD) : 0;
  // The end notches' bells step inward just enough to stay inside the beam's width (their rod still under the tag).
  const edgeNudge = fill && !chains ? Math.max(0, Math.round((BELL_BODY * FILL_SPILL * spacing) / 2 - spacing / 2 - 2)) : 0;
  const fillBlock = 34 + 20 + rod + stagger + bellH + 18 + 38;
  // The Number overhaul: a live beam sits a little lower on its column, so the wall below it isn't left empty.
  const beamY = chains && height !== undefined ? chainBeamY : height !== undefined ? (fill ? Math.max(40, Math.round((height - 30 - fillBlock) / 2) + 32) : Math.max(32, Math.round(height * 0.42))) : compact ? 24 : 32;
  const H = height ?? tall ?? (compact ? beamY + 12 + 8 + bellH + 6 : showControls ? 144 : 126);
  // The Number overhaul (15 Nov 2026): a live round's instrument half as big again where the width allows: a thicker
  // beam, column and foot, wider notch tags (the notches' places and widths are unchanged).
  const standW = big ? 13 : 6;
  const baseW = big ? 74 : compact ? 30 : 34;
  const baseH = big ? 18 : 7;
  const barH = big ? 18 : 8;
  const labelW = big ? Math.min(40, spacing - 4) : Math.min(28, spacing - 6);
  const clipId = `bal-clip-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const onPeg = new Map<number, { w: number; fixed: boolean; tray?: number }>();
  scale.fixed.forEach(f => onPeg.set(f.peg, { w: f.w, fixed: true }));
  placement.forEach((peg, i) => {
    const w = scale.tray[i];
    if (peg !== null && w !== undefined) onPeg.set(peg, { w, fixed: false, tray: i });
  });
  const offset = (peg: number) => Math.tan(tilt * Math.PI / 180) * ((peg + .5) * spacing - width / 2);
  const cx = width / 2;
  const top = beamY + barH / 2;
  const fx = showControls ? solving ? " bal-solving" : balanced ? " bal-level" : "" : "";
  // Reveal: a tilted beam swings its end labels up and its weights down past the box, so the compact
  // beam reserves that room and the caption below (or the beam above) stays clear.
  const offsets = Array.from({ length: pegs }, (_, peg) => offset(peg));
  // Less the room the box already has: 3px above a label's top, 6px under a hanging weight.
  const rise = compact ? Math.max(0, Math.ceil(Math.max(0, ...offsets.map((o) => -o))) - 3) : 0;
  const drop = compact ? Math.max(0, Math.ceil(Math.max(0, ...[...onPeg.keys()].map(offset))) - 6) : 0;
  return <div data-balance-fill={fill ? "" : undefined} className={`balance-instrument relative${fx}${big ? " bal-big" : ""}`} style={{ width, height: H, marginTop: rise || undefined, marginBottom: drop || undefined, ["--bal-notch" as string]: `${spacing}px` }}>
    <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" viewBox={`0 0 ${width} ${H}`} aria-hidden="true">
      {chains ? <ChainStand cx={cx} top={beamY} H={H} /> : <>
      <ellipse cx={cx} cy={H - 1.5} rx={baseW + 8} ry={big ? 4 : 2.5} fill="#000" opacity="0.4"/>
      {/* The Number overhaul's rendered pieces (public/number/balance): the iron column, the brass foot on its plinth. */}
      <image href={numberArt("balance", "column")} x={cx - standW - 3} y={top - 2} width={standW * 2 + 6} height={H - baseH - top + 4} preserveAspectRatio="none"/>
      {/* The solve, made to show (Joe, 5 Dec 2026; display only): the post flashes solid gold on a dark edge. */}
      {showControls && solving ? <rect className="bal-post-flash" x={cx - standW - 1} y={top} width={standW * 2 + 2} height={H - baseH - top} rx={standW}
        fill="var(--jz-gold)" stroke="var(--jz-ink-gold)" strokeWidth="2"/> : null}
      <image href={numberArt("balance", "foot")} x={cx - baseW} y={H - baseH - (big ? 8 : 5)} width={baseW * 2} height={baseH + (big ? 8 : 5)} preserveAspectRatio="none"/>
      </>}
      <g className="bal-tilt" style={{ transform: `rotate(${tilt}deg)`, transformOrigin: `${cx}px ${beamY}px`, transition: TILT_EASE }}>
        {chains ? <ChainBeam width={width} pad={Math.max(6, ((span ?? width) - width) / 2)} beamY={beamY} pegs={pegs} spacing={spacing} /> : <image className="bal-beam-rect" href={numberArt("balance", "beam")} x="0" y={beamY - barH / 2 - 1} width={width} height={barH + 2} preserveAspectRatio="none"/>}
        {chains ? null : Array.from({ length: pegs - 1 }, (_, i) => i + 1).filter((peg) => peg !== pegs / 2).map((peg) => {
          const x = peg * spacing, h = barH / 2 - 1.5;
          return <g key={peg}>
            <path d={`M${x} ${beamY - h}V${beamY + h}`} stroke="#3E2805" strokeWidth="1.4"/>
            <path d={`M${x + 1.2} ${beamY - h}V${beamY + h}`} stroke="#FFF1C2" strokeOpacity="0.55" strokeWidth="0.8"/>
          </g>;
        })}
        {showControls && <>
          <clipPath id={clipId}><rect x="2" y={beamY - barH / 2} width={width - 4} height={barH} rx={barH / 2.5}/></clipPath>
          <g clipPath={`url(#${clipId})`}>
            <rect className="bal-beam-shine" x="0" y={beamY - barH / 2} width="64" height={barH} fill="url(#bal-shine)"
              style={{ ["--sweep-from" as string]: "-70px", ["--sweep-to" as string]: `${width + 6}px` }}/>
          </g>
        </>}
      </g>
      {chains ? <circle cx={cx} cy={beamY} r="11" fill="#2b1a08" stroke="#ecd099" strokeWidth="3.5"/> : <image href={numberArt("balance", "pivot")} x={cx - (big ? 13 : 8)} y={beamY - (big ? 13 : 8)} width={big ? 26 : 16} height={big ? 26 : 16}/>}
      {balanced && !kitFx && <circle cx={cx} cy={beamY} r={big ? 5 : 3.5} fill="var(--jz-gold)" stroke="#3E2805" strokeWidth="1"/>}
    </svg>
    {/* The pivot's pointer (kitFx): gold when balanced; the kit trembles it on a near miss and locks it on a balance. */}
    {kitFx ? <span data-bal-pointer="" data-on={balanced ? "" : undefined} className="bal-pointer" aria-hidden="true"
      style={{ left: cx - 7, top: beamY - 7 }} /> : null}
    {Array.from({ length: pegs }, (_, peg) => {
      const item = onPeg.get(peg), available = selected != null && !item;
      // The solve's pulse runs along the hung weights left to right (Joe, 5 Dec 2026).
      const turn = item ? [...onPeg.keys()].filter((p) => p < peg).length : 0;
      return <div key={peg} className="absolute flex flex-col items-center" style={{ top: beamY - 32, left: peg * spacing, width: spacing, transform: `translateY(${offset(peg)}px)`, transition: TILT_EASE }}>
        {showControls ? <Button type="button" variant="ghost" onClick={() => { if (available) onPlace?.(peg); else if (!item && selected == null) onEmptyNotch?.(); }}
          aria-label={`Place at distance ${pegDistance(peg, pegs)} on the ${pegIsLeft(peg, pegs) ? 'left' : 'right'}`} aria-disabled={!available}
          className="balance-notch h-11 w-full min-w-0 px-0 font-mono text-sm">
          <span className={available ? 'bal-notch-label bal-notch-active' : 'bal-notch-label'} style={{ width: labelW, ...(chains ? { rotate: `${tilt}deg`, transition: TILT_EASE } : {}) }}>{pegDistance(peg, pegs)}</span>
        </Button> : <div className="flex h-11 w-full items-center justify-center font-mono text-sm"><span className="bal-notch-label" style={{ width: labelW }}>{pegDistance(peg, pegs)}</span></div>}
        {item && <div key={item.fixed ? 'f' : `t${item.tray}`} data-reveal-mark={!item.fixed && item.tray !== undefined && marks?.has(item.tray) ? "moved" : undefined} data-bell-tray={!item.fixed ? item.tray : undefined} className={`flex flex-col items-center ${showControls && !item.fixed && !kitFx ? 'bal-drop' : ''}`}
          style={{ ...(edgeNudge && (peg === 0 || peg === pegs - 1) ? { translate: `${peg === 0 ? edgeNudge : -edgeNudge}px 0` } : {}), ["--bal-turn" as string]: turn }}>
          {rod > 0 ? <span className={chains ? "bal-rod bal-chain" : "bal-rod"} aria-hidden="true" style={{ height: rod + (peg % 2 === 1 ? stagger : 0) }} /> : null}
          <svg className="bal-hook" width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><path d="M4 0V3.2a2.1 2.1 0 1 1-2.1 2.1" fill="none" stroke="#D9A940" strokeWidth="1.6" strokeLinecap="round"/></svg>
          {item.fixed ? <Disc value={item.w} fixed width={bellW} height={bellH} spill={spill} round={round} /> : <Button variant="ghost" style={big ? { height: bellH } : undefined} className={`min-w-0 p-0 ${big ? '' : 'h-11'} w-full hover:bg-transparent ${item.tray === selected ? 'ring-2 ring-primary' : ''}`} onClick={() => { if (item.tray !== undefined) onWeightTap?.(item.tray); }} aria-label={`Select weight ${item.w}`}><Disc value={item.w} fixed={false} width={bellW} height={bellH} spill={spill} round={round}/></Button>}
        </div>}
      </div>;
    })}
    {chains ? null : torque !== undefined && (
      <div data-balance-torque="" className="bal-torque" aria-label={`Left ${torque.split(" | ")[0]}, right ${torque.split(" | ")[1]}`}
        style={{ left: cx, top: beamY + 12 + 8 + rod + stagger + bellH + (big ? 18 : 10) }}>
        <span>{torque.split(" | ")[0]}</span><i aria-hidden="true">|</i><span>{torque.split(" | ")[1]}</span>
      </div>
    )}
  </div>;
}

/** The redesign's beam (gallery round 2): one light brass bar drawn `pad` past the notches each side, a hole at each notch. */
function ChainBeam({ width, pad, beamY, pegs, spacing }: { width: number; pad: number; beamY: number; pegs: number; spacing: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const h = 20;
  return <g data-chain-beam="">
    <defs>
      <linearGradient id={`cb-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f6dfae"/><stop offset="0.45" stopColor="#d8ad6c"/><stop offset="1" stopColor="#8e6634"/>
      </linearGradient>
    </defs>
    <rect className="bal-beam-rect" x={-pad} y={beamY - h / 2} width={width + 2 * pad} height={h} rx={h / 2} fill={`url(#cb-${id})`} stroke="#4a3415" strokeWidth="1.4"/>
    {Array.from({ length: pegs }, (_, peg) => peg).map((peg) => <circle key={peg} cx={(peg + 0.5) * spacing} cy={beamY + 1} r="3.6" fill="#3a2a12"/>)}
  </g>;
}

/** The redesign's stand (gallery round 2): a slim brass post from the pivot down to a low rounded base. */
function ChainStand({ cx, top, H }: { cx: number; top: number; H: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const baseH = 14, baseW = 124, postW = 18;
  return <g data-chain-stand="">
    <defs>
      <linearGradient id={`cs-${id}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#9b7440"/><stop offset="0.5" stopColor="#f0d6a0"/><stop offset="1" stopColor="#9b7440"/>
      </linearGradient>
    </defs>
    <ellipse cx={cx} cy={H - 1.5} rx={baseW / 2 + 6} ry="3" fill="#000" opacity="0.4"/>
    <rect x={cx - postW / 2} y={top} width={postW} height={H - baseH - top} fill={`url(#cs-${id})`} stroke="#5a4020" strokeWidth="1"/>
    <rect x={cx - baseW / 2} y={H - baseH - 2} width={baseW} height={baseH} rx={baseH / 2} fill={`url(#cs-${id})`} stroke="#5a4020" strokeWidth="1"/>
  </g>;
}

/** The redesign's tilt (the gallery's round 2): towards the heavier side, by how much heavier, up to 16°. */
export const REDESIGN_TILT_MAX = 16;
export function redesignTilt(left: number, right: number): number {
  const diff = right - left;
  if (diff === 0) return 0;
  const share = Math.max(-1, Math.min(1, diff / Math.max(3, Math.max(left, right) * 0.25)));
  return Math.sign(share) * Math.max(3, Math.abs(share) * REDESIGN_TILT_MAX);
}

/**
 * The turning force as two bars that meet (Joe's brief): each side's bar grows from its end towards the post by its share
 * of the larger force; level, both reach the post and meet, gold. Display only.
 */
export function ForceBars({ left, right, top, width, cx, label }: { left: number; right: number; top: number; width: number; cx: number; /** Said instead of the two numbers. */ label?: string }) {
  const max = Math.max(1, left, right);
  const half = width / 2 - 6;
  const met = left === right && left > 0;
  return (
    <div data-force-bars="" data-met={met ? "" : undefined} className="cw-bars" style={{ left: cx - width / 2, top, width }} role="img" aria-label={label ?? `Turning force, left ${left}, right ${right}`}>
      <span className="cw-bar cw-bar-left" style={{ width: Math.round((half * left) / max) }} />
      <span className="cw-bar cw-bar-right" style={{ width: Math.round((half * right) / max) }} />
      <span className="cw-bar-post" aria-hidden="true" />
    </div>
  );
}

/** An element's width, kept up to date (the reveal's beam fits its panel). */
function useWidth(ref: React.RefObject<HTMLDivElement | null>): number {
  const [w, setW] = useState(0);
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return w;
}

function useHeight(ref: React.RefObject<HTMLDivElement | null>): number {
  const [h, setH] = useState(0);
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setH(el.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return h;
}

function IntroExample() {
  const scale: BalanceScale = { fixed: [{ peg: 1, w: 2 }], tray: [3] };
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <BalanceArt />
      <Beam scale={scale} placement={[5]} spacing={30} height={210} fill chains />
      <p className="text-center text-xs text-muted-foreground">2 × 3 on the left equals 3 × 2 on the right.</p>
    </div>
  );
}

/**
 * Notch width for the current scale: 44 px on 8 notches; a 10-notch scale shares the width, down to 32 px. In a live
 * round (`live`) a 10-notch scale too narrow for LIVE_WIDE_PEG_TARGET widens the stage into its side margins (`bleed`,
 * at most LIVE_WIDE_BLEED a side); intros and demos never do, so recorded touches still land.
 */
function useSpacing(ref: React.RefObject<HTMLDivElement | null>, pegs: number, max = 44, live = false): { spacing: number; bleed: number } {
  const [fit, setFit] = useState({ spacing: 44, bleed: 0 });
  // The bleed in force, so a measure takes it off the stage's width (the stage's own width includes it).
  const bleedNow = useRef(0);
  useBeforePaint(() => {
    const el = ref.current;
    if (!el) return;
    const min = pegs > 8 ? MIN_WIDE_PEG_WIDTH : MIN_PEG_WIDTH;
    const measure = () => {
      const base = el.clientWidth - 2 * bleedNow.current;
      const room = (w: number) => Math.floor((w - PEG_GAP * (pegs - 1)) / pegs);
      const short = live && pegs > 8 && room(base) < LIVE_WIDE_PEG_TARGET ? LIVE_WIDE_PEG_TARGET * pegs + PEG_GAP * (pegs - 1) - base : 0;
      const bleed = short > 0 ? Math.min(LIVE_WIDE_BLEED, Math.ceil(short / 2)) : 0;
      bleedNow.current = bleed;
      const spacing = Math.max(min, Math.min(max, room(base + 2 * bleed)));
      setFit((f) => (f.spacing === spacing && f.bleed === bleed ? f : { spacing, bleed }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, pegs, max, live]);
  return fit;
}

/** Live instrument height: as tall as the bench allows, within a readable range (a live round up to 400, 3 Nov 2026). */
const beamHeightFor = (arenaHeight: number, max = 300) => Math.min(max, Math.max(146, arenaHeight - 56));

function StoredStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey = "balance" }: PuzzleStageProps) {
  const column = useGameColumnLayout();
  const reduced = useReducedMotion();
  const data: BalancePuzzleData | null = puzzle.type === "balance" ? puzzle : null;
  const scales = data?.scales ?? [];
  // balanceRev 2: four scales and the puzzle's own 120 s; stored rounds three scales and the registry's 90 s.
  const total = data ? balanceScaleCount(data) : 3;
  const limitMs = data?.timeLimitMs ?? BAL_TIME_MS;
  const [placements, setPlacements] = useStageState<Placement[]>(stateKey, "placements", () =>
    scales.map((s) => s.tray.map(() => null)),
  );
  // balanceRev 1 (moveLimits.ts): a visible hang limit per scale; a scale out of hangs ends unbalanced and the next one starts.
  const placeLimits = data ? balancePlaceLimits(data) : null;
  // balanceRev 4 (the Number overhaul): only new hangs count, a hung weight is picked up with one tap and moved free.
  const freeMoves = balanceFreeMoves(data);
  // Display only: a notch tapped with nothing picked nudges the tray ("Pick a weight first").
  const [nudge, setNudge] = useState(0);
  const [nudgeShown, setNudgeShown] = useState(false);
  useEffect(() => {
    if (nudge === 0) return;
    setNudgeShown(true);
    const timer = setTimeout(() => setNudgeShown(false), NUDGE_MS);
    return () => clearTimeout(timer);
  }, [nudge]);
  // Display only: an out-of-hangs scale greys and slides away before the next one (the shared fail moment).
  const [failing, setFailing] = useState<number | null>(null);
  const [hangs, setHangs] = useStageState<number[]>(stateKey, "balanceHangs", () => scales.map(() => 0));
  const [selected, setSelected] = useState<number | null>(null);
  const [current, setCurrentStage] = useStageState<number>(stateKey, "balanceStage", () => Math.min(balanceSolvedCount(scales, placements), total - 1));
  const [progressTarget, setProgressTarget] = useState<HTMLElement | null>(null);
  // Set by the move that balances the last scale (never on a restore), to start the completion effect.
  const [solvedHere, setSolvedHere] = useState(false);
  const solveFx = useSolveFx(solvedHere, "balance.solve", 1100);
  // Stage 12 F1, Joe's rule (5 Dec 2026): the scales' own level effect and the signature beat play first and in full;
  // the row of level scales lands after them (the reveal holds for it).
  const levelRow = useFamilyFinish(solvedHere, "balance", SOLVE_FINISH_MS, false, BEAT_CLEAR_MS);
  const lastTap = useRef<{ tray: number; time: number } | null>(null);
  const submitted = useRef(false);
  const root = useRef<HTMLDivElement | null>(null);
  useNoTouchScroll(root);
  const arena = useRef<HTMLDivElement | null>(null);
  const arenaHeight = useHeight(arena);
  // Reserve the tray and the compact counter above the beam.
  const trayBox = useRef<HTMLDivElement | null>(null);
  const stageHeight = useHeight(root);
  const counter = useRef<HTMLDivElement | null>(null);
  const counterHeight = useHeight(counter);
  const rootWidth = useWidth(root);
  const trayHeight = useHeight(trayBox);

  // Polish batch W: in a live round the frame's goal line shows the scale; the old pip bar is not drawn.
  const inFrame = useGoalProgress({ done: current, total, text: `Scale ${current + 1} of ${total}` });
  // The goal line names the scales this deal has (16 Nov 2026: Easy deals three); four keeps the game's own line.
  useStageGoal("balance", balanceGoalLine(total));
  // The Number overhaul's effects (stage 2): balanceRev 4 in a live round only (intros and demos draw as before).
  const kitOn = freeMoves && inFrame;
  // Puzzle polish (3 Nov 2026, display only): in a live round the notches widen into the panel's width (up to
  // LIVE_PEG_WIDTH) and the kettlebells grow with them; intros and demos keep 44 px, so recorded touches still land.
  const { spacing, bleed } = useSpacing(root, scales[current] ? scalePegs(scales[current]!) : 8, inFrame ? LIVE_PEG_WIDTH : 44, inFrame);
  // A 10-notch scale on a narrow phone: the stage reaches `bleed` px into each side margin (useSpacing).
  const rootStyle = useMemo<CSSProperties>(
    () => (bleed ? { ...NO_SCROLL_STYLE, width: `calc(100% + ${2 * bleed}px)`, marginInline: -bleed } : NO_SCROLL_STYLE),
    [bleed],
  );

  useEffect(() => {
    setProgressTarget(inFrame ? null : document.getElementById(`balance-progress-${stateKey}`));
  }, [stateKey, inFrame]);

  const verdicts = balanceScalesSolved(scales, placements);
  // Limited boards credit each scale on its own (any order); stored rounds advance only past a balanced scale.
  const solved = placeLimits ? verdicts.filter(Boolean).length : balanceSolvedCount(scales, placements);
  const encoded = placeLimits ? joinCountSuffix(encodeBalance(placements), hangs) : encodeBalance(placements);
  const outOfHangs = !!placeLimits && !verdicts[current] && (hangs[current] ?? 0) >= (placeLimits[current] ?? 0);
  const allDone = placeLimits ? current >= total - 1 && (verdicts[current] || outOfHangs) : solved === total;
  const holding = useStageCorrectHold({
    complete: (placeLimits ? !!verdicts[current] : solved > current) && current < total - 1,
    finalStage: false,
    locked: locked || submitted.current,
    stateKey,
    onAdvance: () => setCurrentStage(Math.min(current + 1, total - 1)),
  });

  useEffect(() => {
    setSelected(null);
    lastTap.current = null;
  }, [solved, current]);

  useEffect(() => {
    // Out of hangs on a scale before the last: it ends unbalanced and the next scale starts.
    if (!outOfHangs || current >= total - 1 || locked || submitted.current) return;
    // Game review fix (15 Nov 2026): out of hangs is a failed scale, so it never plays the balanced sound. The Number
    // overhaul (Joe's approval, 15 Nov 2026): the scale greys and slides away with its own dull thunk, the shared fail
    // moment's `balance.fail`, then the next scale starts.
    soundCue(stageFailCue("balance"));
    setFailing(current);
    const timer = setTimeout(() => {
      setFailing(null);
      setCurrentStage(current + 1);
    }, FAIL_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [outOfHangs, current, total, locked, setCurrentStage]);

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (allDone) {
      submitted.current = true;
      if (solved === total) playLock();
      onSubmit(encoded);
      return;
    }
    if (data.numberClockRev || now < phaseStartedAt + limitMs - 400) return;
    submitted.current = true;
    onSubmit(encoded);
  }, [now, phaseStartedAt, limitMs, locked, data, encoded, onSubmit, solved, allDone, total]);

  // The Number redesign (14 Dec 2026): Expert reveals only the tilt direction.
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const cur = scales[current];
  const curPlacement = cur ? placements[current] ?? cur.tray.map(() => null) : null;
  const forceNow = cur && curPlacement ? balanceTorque(cur, curPlacement) : null;
  const hiddenNums = data ? balanceHidden(data) : false;
  useBoardFinish({
    win: ({ reduced: still }) => {
      setFinish("win");
      requestAnimationFrame(() => kitFx2("win", root.current?.querySelector(".balance-instrument") ?? null, { silent: true }));
      return still ? 300 : 1200;
    },
    loss: ({ reduced: still }) => {
      setFinish("loss");
      soundCue("balance.timeUp");
      requestAnimationFrame(() => kitFx2("wrong", root.current?.querySelector(".balance-instrument") ?? null, { silent: true }));
      return still ? 300 : 900;
    },
  });

  if (!data) return null;
  const scale = scales[current];
  if (!scale) return null;
  const placement = placements[current] ?? scale.tray.map(() => null);
  const frozen = locked || !!finish || submitted.current || holding || outOfHangs;

  const setCurrent = (next: Placement, hung = false) => {
    if (frozen) return;
    const all = placements.map((p, i) => (i === current ? next : p));
    setPlacements(all);
    if (hung && placeLimits) setHangs(hangs.map((n, i) => (i === current ? n + 1 : n)));
    if (scaleSolved(scale, next)) {
      // The Number overhaul: one sound a moment. A scale before the last plays the shared stage moment
      // (`balance.stageClear`, NumberStage); the last plays the solve (useSolveFx) and the lock.
      if ((placeLimits ? balanceScalesSolved(scales, all).filter(Boolean).length : balanceSolvedCount(scales, all)) === total) setSolvedHere(true);
    }
  };


  const available = (tray: number) => Array.from({ length: scalePegs(scale) }, (_, peg) => peg).filter((peg) =>
    !scale.fixed.some((f) => f.peg === peg) && !placement.some((p, i) => i !== tray && p === peg));
  const hang = (tray: number, peg: number) => {
    if (!available(tray).includes(peg)) return puzzleReject();
    // Button taps update the same placement array encoded for server torque validation.
    const next = [...placement]; next[tray] = peg;
    soundCue("balance.drop");
    if (kitOn) {
      // The effects kit: the kettlebell drops onto its hook (its own clink plays above); off by one the pointer
      // trembles; balanced, it locks gold (the stage moment's chime is the scale's own).
      const after = balanceTorque(scale, next);
      const level = scaleSolved(scale, next);
      afterPaint(() => {
        const box = root.current;
        releaseGameFx(box?.querySelector(`[data-tray-cup="${tray}"] .bal-bell`));
        gameFx("drop", box?.querySelector(`[data-bell-tray="${tray}"] .bal-bell`), { silent: true });
        const pointer = box?.querySelector("[data-bal-pointer]");
        if (level) gameFx("win", pointer, { silent: true, noHaptic: true });
        else if (balanceNearMiss(after.left, after.right)) gameFx("nearMiss", pointer);
      });
    }
    // Older stamps count every placement; balanceRev 4 counts only a weight hung from the tray.
    setSelected(null); setCurrent(next, balanceHangCost(placement, tray, peg, freeMoves) === 1);
  };
  const toTray = (tray: number) => {
    const next = [...placement]; next[tray] = null;
    soundCue("balance.lift");
    setSelected(null); setCurrent(next);
  };
  const tapWeight = (tray: number) => {
    if (frozen) return;
    if (freeMoves) {
      // balanceRev 4: one tap picks a hung weight up (a free notch then moves it there, free); tapping the picked
      // hung weight again puts it back on the tray.
      if (selected === tray) {
        releaseGameFx(root.current?.querySelector(`[data-tray-cup="${tray}"] .bal-bell, [data-bell-tray="${tray}"] .bal-bell`));
        if (placement[tray] !== null) toTray(tray);
        else setSelected(null);
        return;
      }
      soundCue(placement[tray] !== null ? "balance.pickup" : "balance.select");
      // The effects kit: the kettlebell lifts (off the tray, or off its hook) and stays up until it is hung or put back.
      const box = kitOn ? root.current : null;
      if (selected !== null) releaseGameFx(box?.querySelector(`[data-tray-cup="${selected}"] .bal-bell, [data-bell-tray="${selected}"] .bal-bell`));
      gameFx("pickUp", box?.querySelector(`[data-tray-cup="${tray}"] .bal-bell, [data-bell-tray="${tray}"] .bal-bell`), { silent: true });
      setSelected(tray);
      return;
    }
    const previous = lastTap.current;
    const isDouble = placement[tray] !== null && previous?.tray === tray && Date.now() - previous.time < 350;
    lastTap.current = isDouble ? null : { tray, time: Date.now() };
    if (isDouble) {
      const next = [...placement]; next[tray] = null;
      soundCue("balance.lift");
      setSelected(null); setCurrent(next);
    } else {
      if (selected !== tray) soundCue("balance.select");
      setSelected((current) => current === tray ? null : tray);
    }
  };

  const trayLeft = scale.tray.map((_, i) => i).filter((i) => placement[i] === null);
  const emptyNotch = () => {
    if (frozen) return;
    soundCue("balance.nudge");
    setNudge((n) => n + 1);
  };
  // balanceRev 4: a hung weight picked up goes back to the tray when the tray is tapped.
  const tapRack = () => {
    if (!freeMoves || frozen || selected === null || placement[selected] === null) return;
    toTray(selected);
  };
  const exit: StageExit = failing === current ? "fail" : holding ? "clear" : null;
  // Counterweight's Expert (balanceRev 5, balanceLevels.ts): no readout; the beam still tips.
  const torque = freeMoves && !balanceHidden(data) ? balanceTorqueText(scale, placement) : undefined;
  // A live round's instrument fills the wall (Beam `fill`, Joe 15 Nov 2026): as tall as the panel, its parts centred.
  const beamHeight = inFrame ? Math.max(146, Math.min(515, arenaHeight - 16)) : beamHeightFor(arenaHeight, 300);
  // The instrument stands on the bench: centred in the panel, with the desk from its base down.
  const beamTop = inFrame ? Math.round((arenaHeight - beamHeight) / 2) : Math.max(26, Math.round((arenaHeight - beamHeight) / 2) + 8);
  const trayButtons = trayLeft.map((i) => (
    <Button variant="ghost"
      key={i}
      aria-label={`Select weight ${scale.tray[i] ?? 0}`}
      data-selected={selected === i}
      data-tray-cup={i}
      onClick={(event) => { event.stopPropagation(); tapWeight(i); }}
      className={`bal-tray-cup ${inFrame ? "h-[74px] w-[72px]" : "h-14 w-14"} p-0`}
    >
      {/* A live round's cups are a size up (polish batch W, again 3 Nov 2026); intros and demos keep main's. */}
      {inFrame ? <Disc value={scale.tray[i] ?? 0} fixed={false} width={60} height={72} round /> : <Disc value={scale.tray[i] ?? 0} fixed={false} width={44} height={52} />}
    </Button>
  ));

  // The live status above the rack (puzzle polish, 3 Nov 2026): one label-and-value pill per figure.
  const summary = (
    <HudPills
      testId="balance"
      items={[
        !inFrame && { id: "scale", label: "Scale", value: `${current + 1} / ${total}` },
        placeLimits && { id: "hangs", label: "Hangs", ...(placeLimits[current] !== undefined ? { limit: placeLimits[current] } : {}), value: limitText(hangs[current] ?? 0, placeLimits[current] ?? 0), tone: outOfHangs ? "warn" as const : "gold" as const },
        { id: "balanced", label: "Balanced", value: `${solved} / ${total}` },
        selected !== null
          ? { id: "pick", label: "Picked", value: scale.tray[selected] ?? 0, tone: "gold" as const }
          : trayLeft.length ? { id: "pick", label: "To hang", value: trayLeft.length } : null,
      ]}
    />
  );

  return (
    <div
      ref={root}
      data-polish="balance"
      data-redesign={inFrame ? "" : undefined}
      data-stage-column="3" className="flex min-h-0 w-full flex-1 flex-col items-center gap-3"
      data-notch-bleed={bleed || undefined}
      style={rootStyle}
    >
      <BalanceArt />
      {inFrame && forceNow && <div ref={counter} className="nr-score" data-outcome={finish ?? undefined} role="status">
        <span>{finish === "loss" ? "Time ran out" : <>Scale {current + 1}/{total}{placeLimits && `　|　Hangs ${hangs[current] ?? 0}/${placeLimits[current]}`}</>}</span>
        <strong>{!finish && nudgeShown && selected === null && !holding ? "Pick a weight first" : finish === "win" ? "Balanced" :
          hiddenNums || finish === "loss" ? (forceNow.left === forceNow.right ? "Level" : forceNow.left > forceNow.right ? "Left heavier" : "Right heavier") : `${forceNow.left} : ${forceNow.right}`}</strong>
      </div>}
      {progressTarget && createPortal(
        <div className="flex h-3 w-full shrink-0 gap-1.5 px-4" aria-label={`${solved} of ${total} scales balanced`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-3 flex-1 rounded-full ${(placeLimits ? verdicts[i] : i < solved) ? "bg-primary" : i === current ? "bg-primary/35" : "bg-border"}`} />
          ))}
        </div>, progressTarget,
      )}
      {column ? (
        <>
          {/* Column layout: the bench fills the space above the tray, which sits 12px below it. */}
          <div ref={arena} data-game-arena="balance" className="relative min-h-[170px] w-full" style={inFrame && stageHeight > 0 ? { maxHeight: "none", flex: "none", height: Math.max(170, stageHeight - trayHeight - counterHeight - 26) } : undefined}>
            <div className="bal-panel pointer-events-none absolute inset-x-0 bottom-0 top-3">
              {inFrame ? null : <div className="bal-table" style={{ top: beamTop + beamHeight - 28, height: "auto" }} />}
            </div>
            <StageStatus holding={holding} />
            {solveFx && !inFrame && <ScalesLevelFx reduced={reduced} count={total} />}
            {levelRow ? <FinishSteps kind="scale" count={total} line={`${total} of ${total} scales level`} /> : null}
            {/* The Number overhaul's stage moment: a balanced scale lifts and slides away (balance.stageClear); out of
                hangs it greys and slides away; the next scale slides in. */}
            <NumberStage type="balance" index={current} exit={exit === "clear" ? "clear" : null}
              className={`pointer-events-none absolute inset-0${exit === "fail" ? " bal-failing" : ""}`}>
              <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2" style={{ top: beamTop }}>
                <Beam
                  scale={scale}
                  placement={placement}
                  spacing={spacing}
                  selected={selected}
                  showControls
                  solving={solveFx}
                  height={beamHeight}
                  fill={inFrame}
                  kitFx={kitOn}
                  chains={inFrame}
                  span={inFrame ? rootWidth + 2 * bleed - 16 : undefined}
                  torque={torque}
                  onWeightTap={tapWeight}
                  onEmptyNotch={emptyNotch}
                  onPlace={(peg) => { if (selected !== null && !frozen) hang(selected, peg); }}
                />
              </div>
            </NumberStage>
          </div>
          {/* The rack stands 16 px clear of the bottom of the screen. */}
          <div ref={trayBox} data-game-controls="tray" className="flex w-full shrink-0 flex-col items-center gap-1.5 pb-2">
            {!inFrame && summary}
            <div key={`nudge-${nudge}`} onClick={tapRack} data-nudge={nudge > 0 ? "" : undefined}
              className="bal-rack relative flex min-h-[80px] w-full flex-wrap items-center justify-center gap-3 px-2 py-1.5">
              {trayButtons}
              {!inFrame && nudgeShown && <span className="bal-nudge" role="status">Pick a weight first</span>}
            </div>
          </div>
        </>
      ) : (
        <div className="relative min-h-0 w-full flex-1">
          <div className="absolute left-1/2" style={{ top: "calc(50% - 74px)", transform: "translate(-50%, -42px)" }}>
            <div className="flex h-6 w-full shrink-0 items-center justify-center"><StageStatus holding={holding} /></div>
            <Beam
              scale={scale}
              placement={placement}
              spacing={spacing}
              selected={selected}
              showControls
              solving={solveFx}
              kitFx={kitOn}
              torque={torque}
              onWeightTap={tapWeight}
              onEmptyNotch={emptyNotch}
              onPlace={(peg) => { if (selected !== null && !frozen) hang(selected, peg); }}
            />
          </div>
          <div className="absolute inset-x-0" style={{ bottom: 108 }}>{summary}</div>
          <div className="absolute inset-x-0 flex min-h-[48px] flex-wrap justify-center gap-3" style={{ bottom: 56 }}>
            {trayButtons}
          </div>
        </div>
      )}
    </div>
  );
}

/** balanceRev 6 plays on its own stage (balanceShared.tsx); every older stamp on the one above. */
function Stage(props: PuzzleStageProps) {
  return balanceSharedDealt(props.puzzle) ? <BalanceSharedStage {...props} /> : <StoredStage {...props} />;
}

/**
 * The reveal's beam height (G3, 21 Nov 2026): from the reveal template's stage, never the window: under half the stage's
 * height, 130–250 px, so the tabs, the switch, the balance, the key and the facts fit round it (the stage is what a
 * 375 × 667 phone leaves under the score card).
 */
const revealBeamHeight = (stageHeight: number) => Math.round(Math.min(250, Math.max(130, stageHeight * 0.42)));

/**
 * An answer's hangs and which scales count as balanced, as the reveal draws them: limited rounds credit each scale on its
 * own (hung within its limit); stored rounds count scales in order. Needs only the public half.
 */
function balancedScales(data: BalancePuzzleData, answer: string | null | undefined) {
  const scales = data.scales;
  const placements = decodeBalance(answer ?? "", scales);
  const placeLimits = balancePlaceLimits(data);
  const hangs = placeLimits ? splitCountSuffix(answer).counts : [];
  const solvedInOrder = balanceSolvedCount(scales, placements);
  const okAt = placeLimits
    ? balanceScalesSolved(scales, placements).map((ok, s) => ok && (hangs[s] ?? 0) <= (placeLimits[s] ?? 0))
    : scales.map((_, s) => s < solvedInOrder);
  return { placements, placeLimits, hangs, okAt };
}

/** Stage 12's shared finish: scales balanced ("2 of 4 scales"), the reveal's own count. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "balance") return null;
  if (balanceSharedDealt(puzzle)) return count(balanceSharedLevel(replayBalanceShared(puzzle, answer)), puzzle.scales.length, "scales");
  return count(balancedScales(puzzle, answer).okAt.filter(Boolean).length, balanceScaleCount(puzzle), "scales");
}

/**
 * The answer reveal (the Number overhaul, 15 Nov 2026): one scale at a time, drawn large with its rendered art, on
 * numbered tabs marked balanced, not balanced or nothing hung (opening on the first not balanced). A scale not
 * balanced switches between your weights (the balance under the beam, the weights left on the tray) and a balanced
 * arrangement (the weights hung somewhere other than yours ringed in gold); a balanced scale shows yours. Under it,
 * the numbers behind the score: scales balanced, your hangs on this scale against its limit, and the time on a full
 * set. Every stamp's stored answer reads the same way (decodeBalance, the hang counts where the stamp has them).
 */
function StoredReveal({ timeLimitMs, puzzle, myAnswer, myMsRemaining }: PuzzleRevealProps) {
  const data = puzzle.type === "balance" ? puzzle : null;
  const scales = data?.scales ?? [];
  const mineAll = data ? balancedScales(data, myAnswer) : null;
  const placements = mineAll?.placements ?? [];
  const placeLimits = mineAll?.placeLimits ?? null;
  const hangs = mineAll?.hangs ?? [];
  const okAt = mineAll?.okAt ?? [];
  const marks = balanceRevealMarks(placements, okAt);
  const [index, setIndex] = useRevealBoard(marks);
  const stage = useRef<HTMLDivElement | null>(null);
  const scale = scales[index];
  // The beam fills the panel's width: each notch up to the live round's 44 px, down to 30 on a 10-notch scale.
  const stageWidth = useWidth(stage);
  const pegs = scale ? scalePegs(scale) : 8;
  const spacing = stageWidth > 0 ? Math.max(30, Math.min(44, Math.floor((stageWidth - 12) / pegs))) : 36;
  const [beamHeight, setBeamHeight] = useState(250);
  useBeforePaint(() => {
    const host = stage.current?.closest<HTMLElement>("[data-reveal-stage]");
    if (!host) return;
    const measure = () => setBeamHeight(revealBeamHeight(host.clientHeight));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  const solution = data?.solutions?.[index] ?? null;
  const right = !!okAt[index];
  const [side, setSide] = useState<RevealSide>("solution");
  if (!data || !scale) return null;
  const solved = okAt.filter(Boolean).length;
  const total = balanceScaleCount(data);
  const mine = placements[index] ?? scale.tray.map(() => null);
  // A balanced scale needs no switch (yours is a balanced arrangement); without the stored solution, yours alone.
  const canSwitch = !right && !!solution;
  const showing: RevealSide = canSwitch ? side : "yours";
  const shown = showing === "solution" && solution ? solution : mine;
  const moved = showing === "solution" && solution ? balanceMovedWeights(mine, solution) : undefined;
  const left = showing === "yours" ? balanceLeftOnTray(mine, scale.tray.length) : [];
  const elapsed = myMsRemaining === undefined ? null : ((timeLimitMs - myMsRemaining) / 1000).toFixed(1);
  return (
    <div data-balance-reveal data-polish="balance" className="bal-reveal flex min-h-0 w-full flex-1 flex-col items-center gap-3 py-1">
      <BalanceArt />
      <RevealBoards noun="Scale" marks={marks} index={index} onIndex={(i) => { setIndex(i); setSide("solution"); }}>
        {canSwitch ? <RevealView value={showing} onChange={setSide} /> : null}
        <div ref={stage} className="bal-reveal-stage" data-reveal-side={showing}>
          <Beam scale={scale} placement={shown} spacing={spacing} height={beamHeight} {...(moved ? { marks: moved } : {})} />
        </div>
        {/* The balance, left | right, under the scale (in the flow, so a short screen never draws it over the note). */}
        {(() => {
          const [l, r] = balanceTorqueText(scale, shown).split(" | ");
          return (
            <div data-balance-torque="" className="bal-torque bal-reveal-torque" aria-label={`Left ${l}, right ${r}`}>
              <span>{l}</span><i aria-hidden="true">|</i><span>{r}</span>
            </div>
          );
        })()}
        {showing === "solution" && moved && moved.size > 0 ? (
          <p className="bal-reveal-note"><span className="bal-reveal-ring" aria-hidden="true" /> Hung differently from yours</p>
        ) : null}
        {left.length > 0 ? (
          <div className="bal-reveal-tray" aria-label={`Still on the tray: ${left.map((i) => scale.tray[i]).join(", ")}`}>
            <span className="bal-reveal-tray-label">Still on the tray</span>
            <span className="bal-reveal-tray-bells">
              {left.map((i) => <Disc key={i} value={scale.tray[i] ?? 0} fixed={false} width={36} height={43} />)}
            </span>
          </div>
        ) : null}
      </RevealBoards>
      <RevealFacts facts={[
        { label: "Balanced", value: `${solved} of ${total}`, ...(solved === total ? { tone: "good" as const } : {}) },
        placeLimits && showing === "yours" && hangs[index] !== undefined
          ? { label: `Your hangs, scale ${index + 1}`, value: `${hangs[index]} of ${placeLimits[index] ?? 0}`, ...((hangs[index] ?? 0) > (placeLimits[index] ?? 0) ? { tone: "miss" as const } : {}) }
          : null,
        solved === total && elapsed ? { label: "Time", value: `${elapsed} s` } : null,
      ]} />
    </div>
  );
}

function Reveal(props: PuzzleRevealProps) {
  return balanceSharedDealt(props.puzzle) ? <BalanceSharedReveal {...props} /> : <StoredReveal {...props} />;
}

export const balancePuzzle: PuzzleDefinition = {
  key: "balance",
  name: gameDisplayName("balance"),
  category: "number",
  timeLimitMs: BAL_TIME_MS,
  revealMs: BAL_REVEAL_MS,
  generate: () =>
    ({
      type: "balance",
      scales: [
        { fixed: [{ peg: 1, w: 2 }], tray: [1, 4] },
        { fixed: [{ peg: 1, w: 2 }], tray: [1, 4] },
        { fixed: [{ peg: 1, w: 2 }], tray: [1, 4] },
      ],
    }) satisfies BalancePuzzleData,
  check: () => false,
  revealHeading: "Your scales",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3800, loss: 3500 }, Box: BalanceBox, line: balanceLine }),
};

const SCALE_WORDS = ["no", "one", "two", "three", "four", "five", "six"] as const;
/** The goal line for a deal of `total` scales, or null where the game's own line ("four scales") is right. */
export function balanceGoalLine(total: number): string | null {
  if (total === 4 || total < 1) return null;
  const word = SCALE_WORDS[total] ?? String(total);
  return total === 1 ? "Balance the scale" : `Balance each of the ${word} scales`;
}
