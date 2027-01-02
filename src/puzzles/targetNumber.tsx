import { gameDisplayName } from "@/lib/duel/gameNames";
import { useGameColumnLayout } from "@/components/puzzles/gameColumn";
import { Undo2 } from "lucide-react";
import { playWrong } from "@/lib/sound";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { PolishStyle, soundCue, useSolveFx } from "@/components/puzzles/numberPolish";

import { useGameKeys } from "@/lib/desktop";
import {
  applyOperation,
  decodeSteps,
  encodeSteps,
  formatStep,
  generateTargetPuzzle,
  LARGE_TILES,
  replayTargetSteps,
  TARGET_OPERATORS,
} from "@/lib/duel/target";
import {
  TARGET_TIME_MS,
  type Operator,
  type TargetNumberPuzzleData,
  type TargetStep,
} from "@/lib/duel/types";

import { useStageState } from "@/lib/duel/stageState";
import { wrongMoveFlash } from "@/lib/fx/gameToolkit";
import "@/polish-layout/batch-w-target.css";
import { EXACT_ELEGANT_TILES, usesNumberDepth } from "@/lib/duel/numberDepth";
import { exactCombineRate, exactLockReady, exactNear, toggleOperator } from "@/lib/duel/numberOverhaulInput";
import { gameFx } from "@/lib/fx/kit";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { StageProgress } from "@/components/puzzles/StageProgress";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { joinTargetRounds, splitTargetRounds, targetRoundPuzzle, targetRoundsOf, usesTargetRounds } from "@/lib/duel/targetRounds";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import { NoInstructions, PlayActions, PlayButton } from "@/components/frame/Placement";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { EXACT_PAR_BONUS, closestExactResult, exactFewestRoute, exactParOf } from "@/lib/duel/numberRedesign";
import { EXACT_ROUNDS_PAR, exactRoundsDealt } from "@/lib/duel/exactParRounds";
import { parPoints } from "@/lib/duel/standard/shape";
import { inIntroDemo, useFinishClock, useSceneSize } from "@/components/puzzles/number/looks";
import { ExactBox, exactScene, expressions, ExactLoss, ExactWin, keyFont, lineFont, place, RevealPlates, signFace, TargetPlate, waiting } from "@/components/puzzles/number/exactLook";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { exactLine } from "@/components/puzzles/number/resultLines";

// The Number overhaul's shared look (darker background, navy and champagne controls), loaded with the game.
import "@/polish-layout/number-overhaul.css";
// The Number redesign (14 Dec 2026): shared rules for the six redesigned stages.
import "@/polish-number/redesign.css";

/* -------------------------------------------------------------------------- */
/*  Target Number — reach a three-digit target from six tiles.                 */
/*                                                                             */
/*  The client only renders and collects steps. Generating the puzzle, checking */
/*  each step and scoring the round all happen on the server.                   */
/* -------------------------------------------------------------------------- */

function isLarge(value: number): boolean {
  return LARGE_TILES.includes(value);
}

type TileState = "idle" | "selected" | "consumed";

/* Exact polish (13 Oct 2026): drawing, animation and sound cues only; steps and submit untouched. */
/** The combine's pop, pitched by the result's size (the Number overhaul's effects; the slot's own file, not a kit sound). */
function combineCue(result: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("duelz-sound", { detail: { cue: "target.combine", rate: exactCombineRate(result) } }));
}

/**
 * The Number overhaul's effects (stage 2, 15 Nov 2026; the effects kit, src/lib/fx/kit.ts): display only, run after
 * the move's render so they read the new layout. Each animates a piece's own face (never a button or the board), with
 * `silent` where the game plays its own cue.
 */
function afterPaint(fn: () => void): void {
  if (typeof window !== "undefined") requestAnimationFrame(() => requestAnimationFrame(fn));
}

export const EXACT_CSS = `
[data-polish="target"] .exact-board { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 10px 10px 8px; border-radius: 16px; overflow: hidden;
  background: radial-gradient(120% 70% at 50% 0%, rgba(245,184,46,.10), transparent 60%), repeating-linear-gradient(0deg, rgba(255,255,255,.022) 0 1px, transparent 1px 22px), repeating-linear-gradient(90deg, rgba(255,255,255,.022) 0 1px, transparent 1px 22px), linear-gradient(180deg, #17171f, #101016);
  box-shadow: inset 0 0 0 1px rgba(245,184,46,.16), inset 0 1px 0 rgba(255,255,255,.05), 0 6px 18px rgba(0,0,0,.35); }
[data-polish="target"] .exact-plaque { position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 4px 28px 6px; }
[data-polish="target"] .exact-rings { position: absolute; left: 50%; top: 50%; height: calc(100% + 14px); width: auto; aspect-ratio: 1; translate: -50% -50%; pointer-events: none; opacity: .6; }
[data-polish="target"] .exact-label { position: relative; font-size: 12px; letter-spacing: .24em; text-transform: uppercase; color: #a9a9b4; }
[data-polish="target"] .exact-number { position: relative; font-family: var(--font-mono); font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; color: #F5B82E; font-size: 48px;
  text-shadow: 0 0 18px rgba(245,184,46,.28), 0 2px 0 rgba(0,0,0,.45); }
[data-polish="target"] .exact-history { width: 100%; height: 104px; display: flex; flex-direction: column; align-items: center; gap: 2px; overflow-y: auto; padding: 6px 8px; border-radius: 10px;
  background: linear-gradient(180deg, rgba(0,0,0,.28), rgba(0,0,0,.16)); box-shadow: inset 0 1px 3px rgba(0,0,0,.45), inset 0 0 0 1px rgba(255,255,255,.04); }
[data-polish="target"] .exact-history-empty { margin: auto; font-family: var(--font-mono); font-size: 14px; color: #9a9aa6; }
[data-polish="target"] .exact-line { font-family: var(--font-mono); font-size: 18px; line-height: 26px; font-variant-numeric: tabular-nums; color: #ececf1; white-space: nowrap; }
[data-polish="target"] .exact-line b { color: #F5B82E; font-weight: 700; }
[data-polish="target"] .exact-line[data-new="true"] { animation: exact-line-in 220ms cubic-bezier(.2,.9,.3,1) both; }
@keyframes exact-line-in { from { opacity: 0; translate: 0 10px; } to { opacity: 1; translate: 0 0; } }

[data-polish="target"] .exact-tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
[data-polish="target"] .exact-tile { position: relative; display: flex; height: 64px; align-items: center; justify-content: center; border-radius: 16px; overflow: hidden;
  font-family: var(--font-mono); font-size: 26px; font-weight: 700; font-variant-numeric: tabular-nums; color: #f4f4f7;
  background: linear-gradient(180deg, #2b2b35 0%, #20202a 55%, #1a1a22 100%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.09), inset 0 1px 0 rgba(255,255,255,.10), inset 0 -4px 0 rgba(0,0,0,.35), 0 2px 4px rgba(0,0,0,.35);
  transition: translate 150ms ease-out, box-shadow 150ms ease-out, opacity 180ms ease-out, background 180ms ease-out; }
[data-polish="target"] .exact-tile:disabled { opacity: 1; }
[data-polish="target"] .exact-tile[data-large="true"] { color: #F5B82E; background: linear-gradient(180deg, #33301f 0%, #25231b 55%, #1d1b16 100%); box-shadow: inset 0 0 0 1px rgba(245,184,46,.30), inset 0 1px 0 rgba(255,236,170,.12), inset 0 -4px 0 rgba(0,0,0,.35), 0 2px 4px rgba(0,0,0,.35); }
[data-polish="target"] .exact-tile[data-state="selected"] { translate: 0 -2px; color: #FFE08A; background: linear-gradient(180deg, #4a3d17 0%, #33290f 60%, #2a220c 100%);
  box-shadow: inset 0 0 0 2px #F5B82E, inset 0 1px 0 rgba(255,236,170,.25), inset 0 -4px 0 rgba(0,0,0,.30), 0 0 14px rgba(245,184,46,.35), 0 4px 8px rgba(0,0,0,.4); }
[data-polish="target"] .exact-tile[data-state="consumed"] { opacity: .32; color: #8d8d99; background: #15151b; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 2px 4px rgba(0,0,0,.5); }
[data-polish="target"] .exact-tile[data-state="consumed"] .exact-face { animation: exact-sink 200ms ease-out both; }
[data-polish="target"] .exact-tile[data-hit="true"] { color: #1a1406; background: linear-gradient(180deg, #ffd56a, #F5B82E 60%, #d99a14); box-shadow: inset 0 0 0 1px #ffe69a, inset 0 -4px 0 rgba(120,80,0,.35), 0 0 18px rgba(245,184,46,.55); }
[data-polish="target"][data-locked="true"] .exact-tile:not([data-hit="true"]):not([data-state="consumed"]) { opacity: .5; }
[data-polish="target"] .exact-face { position: relative; display: inline-block; }
[data-polish="target"] .exact-elegant { color: var(--jz-gold); }
[data-polish="target"] .exact-face[data-pop="true"] { animation: exact-pop 240ms cubic-bezier(.2,1.5,.4,1) both; }
[data-polish="target"] .exact-ring { position: absolute; inset: 3px; border-radius: 13px; box-shadow: inset 0 0 0 2px #F5B82E; pointer-events: none; animation: exact-ring 260ms ease-out both; }
@keyframes exact-pop { 0% { scale: .7; opacity: .4; } 60% { scale: 1.14; opacity: 1; } 100% { scale: 1; } }
@keyframes exact-ring { from { opacity: .9; scale: .86; } to { opacity: 0; scale: 1.02; } }
@keyframes exact-sink { 0% { scale: 1; } 50% { scale: .82; } 100% { scale: 1; } }

[data-polish="target"] .exact-ops { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
[data-polish="target"] .exact-op { display: flex; height: 48px; align-items: center; justify-content: center; border-radius: 12px; font-family: var(--font-mono); font-size: 24px; font-weight: 700; color: #ececf1;
  background: linear-gradient(180deg, #262630, #1c1c24); box-shadow: inset 0 0 0 1px rgba(255,255,255,.08), inset 0 1px 0 rgba(255,255,255,.08), inset 0 -3px 0 rgba(0,0,0,.35);
  transition: box-shadow 140ms ease-out, background 140ms ease-out, color 140ms ease-out; }
[data-polish="target"] .exact-op[data-on="true"] { color: #F5B82E; background: linear-gradient(180deg, #3a3017, #29220f); box-shadow: inset 0 0 0 2px #F5B82E, inset 0 -3px 0 rgba(0,0,0,.3), 0 0 10px rgba(245,184,46,.28); }

/* Solve: the final tile flies into the target, which pulses gold. */
[data-polish="target"] .exact-ghost { position: absolute; z-index: 30; width: 96px; height: 56px; margin: -28px 0 0 -48px; display: flex; align-items: center; justify-content: center; border-radius: 14px; pointer-events: none;
  font-family: var(--font-mono); font-size: 28px; font-weight: 700; color: #1a1406; background: linear-gradient(180deg, #ffd56a, #F5B82E 60%, #d99a14); box-shadow: 0 0 22px rgba(245,184,46,.6);
  animation: exact-fly 480ms cubic-bezier(.5,0,.3,1) both; }
@keyframes exact-fly { 0% { translate: 0 0; scale: 1; opacity: 1; } 75% { translate: var(--dx) var(--dy); scale: 1.15; opacity: 1; } 100% { translate: var(--dx) var(--dy); scale: 1.5; opacity: 0; } }
[data-polish="target"] .exact-plaque[data-solved="true"] .exact-number { animation: exact-target-pulse 700ms 340ms ease-out both; }
@keyframes exact-target-pulse { 0% { scale: 1; } 30% { scale: 1.16; color: #FFE08A; text-shadow: 0 0 28px rgba(255,208,90,.9), 0 0 6px rgba(255,236,170,.9); } 100% { scale: 1; } }
[data-polish="target"] .exact-burst { position: absolute; left: 50%; top: 50%; width: 120px; height: 120px; margin: -60px 0 0 -60px; border-radius: 50%; pointer-events: none; box-shadow: 0 0 0 3px #F5B82E, 0 0 16px rgba(245,184,46,.6); opacity: 0; animation: exact-burst 620ms 360ms ease-out both; }
[data-polish="target"] .exact-burst + .exact-burst { animation-delay: 470ms; }
@keyframes exact-burst { 0% { opacity: .95; scale: .4; } 100% { opacity: 0; scale: 1.7; } }
[data-polish="target"] .exact-stamp-late { animation-delay: 700ms; }

.game-column [data-polish="target"][data-stage-column] { padding-top: 12px; }
.game-column [data-polish="target"][data-stage-column] > [data-game-arena] { flex: 1 1 0; max-height: none; min-height: 0; container-type: size; justify-content: center; }
.game-column [data-polish="target"] .exact-number { font-size: clamp(48px, min(17cqw, 15cqh), 84px); }
.game-column [data-polish="target"] .exact-plaque { flex: none; }
.game-column [data-polish="target"] .exact-history { flex: 1 1 0; height: auto; min-height: 0; max-height: 148px; }
@container (min-height: 330px) { .game-column [data-polish="target"] .exact-line { font-size: 20px; line-height: 30px; } .game-column [data-polish="target"] .exact-history { max-height: 168px; } }

/* ---- The Number overhaul (15 Nov 2026): Blender-rendered tiles, keys and the gold target plate (public/number/target),
   bold Archivo numbers, champagne gold and navy, no glows or glare. Display only: every control keeps its place. */
/* Spotlight (the polish plan, 21 Nov 2026): ivory tiles, champagne large numbers, the picked tile in the Number green and a
   white target plate with a green ring, all with dark navy ink, on the shared lit stage (no hairline round the board). */
[data-polish="target"] .exact-board { background: color-mix(in srgb, var(--jz-bg) 30%, transparent); box-shadow: 0 8px 18px rgba(0,0,0,.25); }
[data-polish="target"] .exact-rings { display: none; }
[data-polish="target"] .exact-plaque { padding: 8px 34px 10px; min-width: 62%; background: url("/number/target/target.webp") center / 100% 100% no-repeat; filter: drop-shadow(0 6px 8px rgba(0,0,0,.45)); }
[data-polish="target"] .exact-label { color: var(--jz-navy); opacity: .72; font-family: var(--jz-font); font-weight: 800; }
[data-polish="target"] .exact-number, [data-puzzle-play] .game-column [data-polish="target"] .exact-number { font-family: var(--jz-font); font-weight: 900; color: var(--jz-navy); text-shadow: none; }
[data-polish="target"] .exact-history-card { background: color-mix(in srgb, var(--jz-bg) 55%, transparent); box-shadow: none; }
[data-polish="target"] .exact-line { font-family: var(--jz-font); font-weight: 700; color: var(--jz-text); }
[data-polish="target"] .exact-line b { color: var(--jz-gold); font-weight: 800; }
[data-polish="target"] .exact-tile, [data-polish="target"] .exact-tile[data-large="true"] {
  font-family: var(--jz-font); font-weight: 800; font-size: 30px; color: var(--jz-navy); box-shadow: 0 3px 4px rgba(0,0,0,.28);
  background: url("/number/target/tile.webp") center / 100% 100% no-repeat; }
[data-polish="target"] .exact-tile[data-large="true"] { color: var(--jz-navy); background-image: url("/number/target/tile-large.webp"); }
[data-polish="target"] .exact-tile[data-state="selected"], [data-polish="target"] .exact-tile[data-hit="true"] {
  translate: 0 -3px; color: var(--jz-navy); background: url("/number/target/tile-picked.webp") center / 100% 100% no-repeat; box-shadow: 0 5px 8px rgba(0,0,0,.3); }
[data-polish="target"] .exact-tile[data-state="consumed"] { opacity: .4; color: var(--jz-text-3); background: var(--jz-well); box-shadow: inset 0 2px 6px rgba(0,0,0,.6); }
[data-polish="target"] .exact-ring { box-shadow: inset 0 0 0 2px var(--jz-gold); }
[data-polish="target"] .exact-op { font-family: var(--jz-font); font-weight: 800; font-size: 26px; color: var(--jz-white); box-shadow: 0 3px 6px rgba(0,0,0,.4);
  background: url("/number/target/op.webp") center / 100% 100% no-repeat; }
[data-polish="target"] .exact-op[data-on="true"] { color: var(--jz-gold); background: url("/number/target/op.webp") center / 100% 100% no-repeat; box-shadow: inset 0 0 0 2px var(--jz-gold), 0 3px 6px rgba(0,0,0,.4); }
[data-polish="target"] .puzzle-secondary-control { color: var(--jz-text) !important; border-color: var(--jz-line) !important; background: var(--jz-surface-2) !important; }
[data-polish="target"] .exact-lock { min-height: 48px; padding: 0 20px; border-radius: 12px; font-family: var(--jz-font); font-size: 15px; font-weight: 800;
  color: var(--jz-text-2); background: var(--jz-surface-2); box-shadow: 0 4px 0 var(--jz-bg); }
[data-polish="target"] .exact-lock[data-ready] { color: var(--jz-on-gold); background: var(--jz-gold); box-shadow: 0 4px 0 var(--jz-gold-ledge); }
[data-polish="target"] .exact-lock:disabled { opacity: .6; }
[data-polish="target"] .exact-ghost { font-family: var(--jz-font); font-weight: 900; color: var(--jz-navy); background: url("/number/target/tile-picked.webp") center / 100% 100% no-repeat; box-shadow: none; }
[data-polish="target"] .exact-burst { box-shadow: 0 0 0 3px var(--jz-gold); }
@keyframes exact-target-pulse { 0% { scale: 1; } 30% { scale: 1.12; } 100% { scale: 1; } }
@media (prefers-reduced-motion: reduce) {
  [data-polish="target"] :is(.exact-line, .exact-face, .exact-ring, .exact-tile .exact-face) { animation: none !important; }
  [data-polish="target"] .exact-ghost, [data-polish="target"] .exact-burst { display: none; }
  [data-polish="target"] .exact-tile { transition: none; }
  [data-polish="target"] .exact-plaque[data-solved="true"] { border-radius: 14px; box-shadow: inset 0 0 0 2px #F5B82E, 0 0 16px rgba(245,184,46,.4); }
  [data-polish="target"] .exact-plaque[data-solved="true"] .exact-number { animation: none; color: #FFE08A; }
  [data-polish="target"] .exact-stamp-late { animation-delay: 0ms; }
}
`;

/**
 * The Number redesign (14 Dec 2026, the gallery's round 2, draft #717): the lit target behind brass, brass tiles that
 * leave once used (the rest re-centre), each made number carrying its step's badge, and the chain of steps as one row
 * of pills with a dotted circle for every step par still allows. Display only. Game art inside the board (brass, the
 * green glass) takes its own materials; chrome reads the tokens.
 */
export const EXACT_REDESIGN_CSS = `
[data-redesign] .exr-board, .game-column [data-redesign] .exr-board[data-game-arena] { background: none; border: 0; box-shadow: none; border-radius: 0; }
[data-redesign] .exr-board { display: flex; flex-direction: column; align-items: center; gap: clamp(14px, 3svh, 28px); width: 100%; padding: 4px 0; }
/* The board box grows to the column (centred) and the puzzle frame translates it to centre the group: it must not take taps
   meant for the sign keys under it. */
[data-redesign] .exr-board[data-game-arena] { pointer-events: none; }
[data-redesign] .exr-board[data-game-arena] > * { pointer-events: auto; }
[data-redesign] .exr-target { position: relative; width: min(72%, 280px); height: clamp(78px, 13svh, 116px); padding: 5px; border-radius: 14px;
  background: linear-gradient(170deg, #f3dc9e, #c99c4a 40%, #8d6526 72%, #e1bf78); box-shadow: 0 6px 18px rgba(0,0,0,.5); transition: box-shadow 300ms ease-out; }
[data-redesign] .exr-glass { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 10px;
  background: radial-gradient(90% 120% at 50% 30%, #123826, #06140d 70%); box-shadow: inset 0 2px 8px rgba(0,0,0,.8); transition: background 400ms ease-out; }
[data-redesign] .exr-target-label { font-family: var(--jz-font); font-size: 13px; line-height: 15px; font-weight: 700; color: #9fe8bd; }
[data-redesign] .exr-target-number { font-family: var(--jz-font); font-weight: 800; font-stretch: 120%; font-variant-numeric: tabular-nums; font-size: clamp(42px, 7.9svh, 68px); line-height: 1.02;
  color: #d6ffe5; text-shadow: 0 0 14px #3ddc84, 0 0 32px rgba(61,220,132,.4); transition: color 400ms ease-out, text-shadow 400ms ease-out; }
[data-redesign] .exr-target[data-lit="gold"] { box-shadow: 0 0 0 2px #f5dc9c, 0 0 30px rgba(226,192,122,.6), 0 6px 18px rgba(0,0,0,.5); }
[data-redesign] .exr-target[data-lit="gold"] .exr-glass { background: radial-gradient(90% 120% at 50% 30%, #3c2e10, #140e04 70%); }
[data-redesign] .exr-target[data-lit="gold"] .exr-target-label { color: #f5dc9c; }
[data-redesign] .exr-target[data-lit="gold"] .exr-target-number { color: #fff3cf; text-shadow: 0 0 14px #e2c07a, 0 0 36px rgba(226,192,122,.55); }

[data-redesign] .exr-tiles { display: flex; flex-wrap: wrap; justify-content: center; align-content: center; gap: 12px; width: 100%; padding-inline: 8px; min-height: calc(2 * clamp(58px, 10.3svh, 91px) + 12px); }
[data-redesign] .exr-tile { position: relative; min-width: 0; flex: 0 0 calc((100% - 24px) / 3); height: clamp(58px, 10.3svh, 91px); display: grid; place-items: center; border-radius: 12px;
  font-family: var(--jz-font); font-weight: 800; font-stretch: 115%; font-variant-numeric: tabular-nums; font-size: clamp(28px, 4.2svh, 34px); color: #2b1d06;
  background: linear-gradient(172deg, #fbe7ad 0%, #e3bd69 40%, #c1913f 72%, #edd08b 100%);
  box-shadow: inset 0 1px 0 #fff6d6, inset 0 -3px 0 #8f6626, 0 4px 0 #5e4217, 0 6px 12px rgba(0,0,0,.45); transition: translate 140ms ease-out, filter 200ms ease-out; }
[data-redesign] .exr-tile:disabled { opacity: 1; }
[data-redesign] .exr-tile[data-state="selected"] { translate: 0 -2px; outline: 3px solid var(--jz-cyan); outline-offset: 2px; }
[data-redesign] .exr-tile[data-closest] { outline: 3px solid var(--jz-loss); outline-offset: 2px; }
[data-redesign][data-finish="win"] .exr-tile:not([data-hit]) { filter: saturate(.4) brightness(.62); }
[data-redesign][data-locked="true"]:not([data-finish]) .exr-tile:not([data-hit]) { filter: saturate(.6) brightness(.8); }
[data-redesign] .exr-badge { position: absolute; top: -7px; left: -7px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
  font-size: 13px; font-weight: 800; font-stretch: 100%; background: #0b1430; color: var(--jz-gold); box-shadow: 0 0 0 2px var(--jz-gold); }
[data-redesign] .exr-opb { position: absolute; top: -9px; right: -9px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center;
  font-size: 17px; font-weight: 900; font-stretch: 100%; background: var(--jz-cyan); color: #04060c; }
[data-redesign] .exr-tag { position: absolute; bottom: -20px; left: 50%; translate: -50% 0; font-size: 12px; line-height: 14px; font-weight: 800; font-stretch: 100%; color: #ffb3bd; white-space: nowrap; }

[data-redesign] .exr-chain-box { display: flex; flex-direction: column; align-items: center; gap: 8px; min-height: 42px; }
[data-redesign] .exr-chain { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 8px; }
[data-redesign] .exr-pill { height: 34px; border-radius: 17px; padding: 0 12px 0 4px; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;
  background: color-mix(in srgb, var(--jz-bg) 55%, transparent); font-family: var(--jz-font); font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--jz-text); }
[data-redesign] .exr-pill[data-new] { animation: exr-pill-in 220ms cubic-bezier(.2,.9,.3,1) both; }
@keyframes exr-pill-in { from { opacity: 0; translate: 0 8px; } to { opacity: 1; translate: 0 0; } }
[data-redesign] .exr-n { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 800; background: #0b1430; color: var(--jz-gold); box-shadow: inset 0 0 0 2px var(--jz-gold); }
[data-redesign] .exr-op { color: var(--jz-cyan); font-weight: 900; }
[data-redesign] .exr-ref { color: var(--jz-gold); font-weight: 800; }
[data-redesign] .exr-pill[data-kind="lit"] { background: linear-gradient(90deg, #6a5016, #3a2c0c); box-shadow: inset 0 0 0 2px var(--jz-gold), 0 0 14px rgba(226,192,122,.4); }
[data-redesign] .exr-pill[data-kind="lit"] { animation: exr-lit 320ms calc(var(--i, 0) * 110ms) ease-out both; }
@keyframes exr-lit { from { background: color-mix(in srgb, var(--jz-bg) 55%, transparent); box-shadow: none; scale: 1; } 55% { scale: 1.08; } to { scale: 1; } }
[data-redesign] .exr-pill[data-kind="lit"] .exr-n { background: var(--jz-gold); color: var(--jz-on-gold); box-shadow: none; }
[data-redesign] .exr-pill[data-kind="lit"] .exr-op { color: #fff3cf; }
[data-redesign] .exr-pill[data-kind="route"] { background: color-mix(in srgb, #082636 80%, transparent); box-shadow: inset 0 0 0 1.5px rgba(34,228,255,.6); }
[data-redesign] .exr-pill[data-kind="route"] .exr-n { color: var(--jz-cyan); box-shadow: inset 0 0 0 2px var(--jz-cyan); }
[data-redesign] .exr-dot { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-family: var(--jz-font); font-size: 12px; font-weight: 800; color: #c9d4ea; border: 2px dotted #9fb0d2; }
[data-redesign] .exr-cap { font-family: var(--jz-font); font-size: 13px; line-height: 16px; font-weight: 700; color: var(--jz-text-2); white-space: nowrap; }
[data-redesign] .exr-reset { min-height: 44px; padding: 0 16px; border-radius: 22px; font-family: var(--jz-font); font-size: 15px; font-weight: 700; color: var(--jz-text-2); background: transparent; }

[data-redesign] .exr-dock { display: flex; gap: 8px; align-items: stretch; }
[data-redesign] .exr-key { flex: 0 0 46px; height: 48px; display: grid; place-items: center; border-radius: 12px; font-family: var(--jz-font); font-size: 24px; font-weight: 800;
  color: var(--jz-text); background: var(--jz-navy); box-shadow: 0 3px 0 rgba(0,0,0,.45); }
[data-redesign] .exr-key[data-on="true"] { color: var(--jz-cyan); box-shadow: inset 0 0 0 2px var(--jz-cyan), 0 3px 0 rgba(0,0,0,.45); background: var(--jz-navy); }
[data-redesign] .exr-key:disabled { opacity: .5; }
[data-redesign] .exr-key svg { width: 22px; height: 22px; }
[data-redesign] .exr-key, [data-redesign] .exr-key:disabled { border: 0; outline: 0; }
[data-redesign] .exr-lock, [data-redesign] .exr-lock:disabled { flex: 1 1 auto; min-width: 0; min-height: 48px; padding: 0 10px; white-space: nowrap; border-radius: 12px;
  font-family: var(--jz-font); font-size: 16px; font-weight: 800; color: var(--jz-text); background: var(--jz-navy); box-shadow: 0 3px 0 rgba(0,0,0,.45); opacity: 1; }
[data-redesign] .exr-lock[data-ready] { color: var(--jz-on-gold); background: var(--jz-gold); box-shadow: 0 4px 0 var(--jz-gold-ledge); }
[data-redesign] .exr-lock:disabled:not([data-ready]) { color: var(--jz-text-2); }
.exr-ghost-host { position: fixed; inset: 0; z-index: 60; pointer-events: none; }
.exr-ghost-host .exact-ghost.exr-ghost { position: fixed; z-index: 60; width: 96px; height: 56px; margin: -28px 0 0 -48px; display: flex; align-items: center; justify-content: center; border-radius: 12px; pointer-events: none;
  font-family: var(--jz-font); font-size: 28px; font-weight: 800; color: #2b1d06; background: linear-gradient(172deg, #fbe7ad, #e3bd69 40%, #c1913f 72%, #edd08b); box-shadow: 0 0 22px rgba(226,192,122,.6);
  animation: exact-fly 480ms cubic-bezier(.5,0,.3,1) both; }
@media (prefers-reduced-motion: reduce) { .exr-ghost-host { display: none; } }
[data-redesign] .exr-ghost { width: 96px; height: 56px; color: #2b1d06; background: linear-gradient(172deg, #fbe7ad, #e3bd69 40%, #c1913f 72%, #edd08b); }
@media (max-width: 380px) { [data-redesign] .exr-key { flex-basis: 44px; } [data-redesign] .exr-dock { gap: 6px; } }
@media (prefers-reduced-motion: reduce) {
  [data-redesign] .exr-pill[data-new], [data-redesign] .exr-pill[data-kind="lit"] { animation: none; }
  [data-redesign] :is(.exr-tile, .exr-target, .exr-glass, .exr-target-number) { transition: none; }
}
`;

/** Faint bullseye behind the target number (static, built once). */
export const EXACT_RINGS = (
  <svg className="exact-rings" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(245,184,46,.10)" strokeWidth="1" />
    <circle cx="50" cy="50" r="36" fill="none" stroke="rgba(245,184,46,.12)" strokeWidth="1" strokeDasharray="2 3" />
    <circle cx="50" cy="50" r="24" fill="rgba(245,184,46,.05)" stroke="rgba(245,184,46,.14)" strokeWidth="1" />
    <path d="M50 0v14M50 86v14M0 50h14M86 50h14" stroke="rgba(245,184,46,.16)" strokeWidth="1" />
  </svg>
);

function IntroExample() {
  const tiles = [75, 4, 6, 2, 10, 3];
  // The Number redesign (14 Dec 2026): the intro's still is the round's own lit target and brass tiles.
  return (
    <div data-polish="target" data-redesign="" className="flex w-full flex-col items-center gap-3">
      <PolishStyle id="target" css={EXACT_CSS} />
      <PolishStyle id="target-redesign" css={EXACT_REDESIGN_CSS} />
      <div className="exr-target" style={{ height: 84 }}>
        <div className="exr-glass">
          <span className="exr-target-label">Target</span>
          <span className="exr-target-number" style={{ fontSize: 40 }}>462</span>
        </div>
      </div>
      <div className="exr-tiles" style={{ maxWidth: 280, minHeight: 0, gap: 8 }}>
        {tiles.map((tile, index) => (
          <div key={`${tile}-${index}`} className="exr-tile" style={{ height: 48, fontSize: 24, flexBasis: "calc((100% - 16px) / 3)" }}>
            {tile}
          </div>
        ))}
      </div>
      <p className="text-center text-sm font-semibold text-foreground">75 × 6 = 450 · 450 + 10 = 460 · 460 + 2 = 462</p>
      <p className="text-center text-xs text-muted-foreground">
        Hitting it scores 150, with more for speed and for making it in par steps. Not exact: what you built towards it, or about 120 one away.
      </p>
    </div>
  );
}

interface Tile {
  id: number;
  value: number;
  active: boolean;
  /** depthRev 1: how many starting numbers fed this one (1 for a starting number; absent on older saved state). */
  uses?: number;
  /** The Number redesign (display only): the step that made this number (1 for the first), absent on a starting number. */
  made?: number;
}

interface HistoryEntry {
  step: TargetStep;
  before: Tile[];
  /** The Number redesign (display only): the step badges of the two numbers joined (0 for a starting number). */
  refs?: [number, number];
}

function Stage(props: PuzzleStageProps) {
  if (props.puzzle.type !== "target") return null;
  // D2 (22 Nov 2026, targetRounds.ts): Hard's and Expert's targets in a row.
  if (usesTargetRounds(props.puzzle)) return <TargetRoundsStage {...props} />;
  return <TargetStage {...props} tiles={props.puzzle.tiles} target={props.puzzle.target} depth={usesNumberDepth(props.puzzle)} />;
}

/** Between one target's hit and the next rack (the hit's flight, then the Number family's stage moment). */
const TARGET_ROUND_HOLD_MS = 1100;

/**
 * D2 (22 Nov 2026): a round of targets in a row (targetRounds.ts). Each target is today's stage on its own rack and its
 * own saved board (`<round>:t<k>`); its exact hit moves the round to the next target after the hit's moment; a Lock or
 * the buzzer on any target sends the round. The pips count the targets (the frame's goal line says "Stage 1 of 2").
 */
function TargetRoundsStage(props: PuzzleStageProps) {
  const puzzle = props.puzzle as TargetNumberPuzzleData;
  const rounds = targetRoundsOf(puzzle);
  const roundKey = props.stateKey ?? "target";
  const [index, setIndex] = useStageState<number>(roundKey, "targetRound", () => 0);
  const [done, setDone] = useStageState<string[]>(roundKey, "targetRoundsDone", () => []);
  const k = Math.min(index, rounds.length - 1);
  const r = rounds[k]!;
  // The rack locks on a hit. Restore the outstanding advance too, including after a room reload.
  const [advanceAt, setAdvanceAt] = useStageState(roundKey, "targetAdvanceAt", () => 0);
  useEffect(() => {
    if (done.length <= k || k >= rounds.length - 1 || props.locked) return;
    const timer = window.setTimeout(() => setIndex(k + 1), Math.max(0, advanceAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [advanceAt, done.length, k, props.locked, rounds.length, setIndex]);
  const prefix = done.slice(0, k);
  const { onDraftAnswer, onSubmit } = props;
  const draft = useCallback((d: string) => onDraftAnswer?.(joinTargetRounds([...prefix, d])), [onDraftAnswer, prefix.join("/")]);
  const submit = (enc: string) => {
    const hit = replayTargetSteps(r.tiles, r.target, decodeSteps(enc)).distance === 0;
    if (hit && k < rounds.length - 1) {
      setDone([...prefix, enc]);
      setAdvanceAt(Date.now() + TARGET_ROUND_HOLD_MS);
      return;
    }
    onSubmit(joinTargetRounds([...prefix, enc]));
  };
  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-2" data-target-round={k}>
      <StageProgress stage={k} total={rounds.length} />
      <TargetStage
        key={k}
        {...props}
        stateKey={`${roundKey}:t${k}`}
        tiles={r.tiles}
        target={r.target}
        depth={usesNumberDepth(puzzle)}
        onDraftAnswer={draft}
        onSubmit={submit}
        roundIndex={k}
        previous={prefix}
      />
    </div>
  );
}

interface SolveFlight {
  x: number;
  y: number;
  dx: number;
  dy: number;
  value: number;
}

function TargetStage({
  puzzle,
  tiles: startTiles,
  target,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey,
  depth = false,
  roundIndex,
  previous = [],
}: PuzzleStageProps & { previous?: string[]; tiles: number[]; target: number; depth?: boolean; roundIndex?: number }) {
  const column = useGameColumnLayout();
  // The board belongs to the round (stageState.ts), so a re-mount, or in a room a reload, keeps it.
  const roundKey = stateKey ?? "target";
  const [pool, setPool] = useStageState<Tile[]>(roundKey, "targetPool", () =>
    startTiles.map((value, id) => ({ id, value, active: true })),
  );
  const [history, setHistory] = useStageState<HistoryEntry[]>(roundKey, "targetHistory", () => []);
  const [selectedId, setSelectedId] = useStageState<number | null>(roundKey, "targetSelected", () => null);
  const [operator, setOperator] = useStageState<Operator | null>(roundKey, "targetOperator", () => null);
  const [shake, setShake] = useState(0);
  const [lockedHere, setLockedHere] = useStageState<boolean>(roundKey, "targetLocked", () => false);
  // Presentation only: the last combine (for its pop) and the exact hit's flight into the target.
  const [combine, setCombine] = useState<{ id: number; consumed: number; n: number } | null>(null);
  const [flight, setFlight] = useState<SolveFlight | null>(null);
  const submitted = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<HTMLParagraphElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const solving = useSolveFx(flight !== null, "target.solve", 1150);
  // The signed December look: today's rounds. Older rounds and the recorded intro demo keep the layout they were made on.
  const signed = exactRoundsDealt(puzzle) && !inIntroDemo(stateKey);
  const clock = useFinishClock("target");
  const { ref: sceneRef, size: sceneSize } = useSceneSize<HTMLDivElement>();

  const steps = history.map((h) => h.step);
  // The steps so far go to the room as a draft, so a reveal that arrives before the auto lock-in still sends them.
  const draft = encodeSteps(steps);
  useEffect(() => {
    onDraftAnswer?.(draft);
  }, [draft, onDraftAnswer]);

  /** `byHand`: the player's Lock (Enter or the button), which plays the lock (the exact hit and the time-out don't). */
  const send = (list: TargetStep[], byHand = true) => {
    if (submitted.current) return;
    submitted.current = true;
    if (byHand) soundCue("target.lock");
    setLockedHere(true);
    onSubmit(encodeSteps(list));
  };

  const refuse = (tapped?: Tile) => {
    setShake((n) => n + 1);
    // Polish batch W: the refused number also gets the shared red outline (its "wrong" already plays),
    // found after the shake's re-render has drawn the row again.
    if (tapped) requestAnimationFrame(() => wrongMoveFlash(rootRef.current?.querySelector(`[data-tile-id="${tapped.id}"]`), false));
    playWrong();
    setSelectedId(null);
    setOperator(null);
  };

  const reset = () => {
    if (locked || lockedHere) return;
    soundCue("target.reset");
    setPool(startTiles.map((value, id) => ({ id, value, active: true })));
    setHistory([]);
    setSelectedId(null);
    setOperator(null);
    setCombine(null);
  };

  const undo = () => {
    if (locked || lockedHere) return;
    const last = history[history.length - 1];
    if (!last) return;
    soundCue("target.undo");
    // The merge played backwards: the number given back slides out of the result's place to its own.
    const back = last.before.find((b) => !pool.find((t) => t.id === b.id)?.active && b.active);
    const resultFace = pool.find((t) => t.active && last.before.find((b) => b.id === t.id)?.value !== t.value);
    const fromBox = resultFace ? rootRef.current?.querySelector(`[data-tile-id="${resultFace.id}"] .exact-face`)?.getBoundingClientRect() : undefined;
    if (back && fromBox) afterPaint(() => {
      const el = rootRef.current?.querySelector(`[data-tile-id="${back.id}"] .exact-face`);
      const to = el?.getBoundingClientRect();
      if (el && to) gameFx("slide", el, { from: { x: fromBox.left - to.left, y: fromBox.top - to.top }, silent: true });
    });
    setPool(last.before);
    setHistory((current) => current.slice(0, -1));
    setSelectedId(null);
    setOperator(null);
    setCombine(null);
  };

  const tapTile = (tile: Tile) => {
    if (locked || lockedHere || !tile.active) return;
    if (selectedId === null) {
      setSelectedId(tile.id);
      soundCue("target.select");
      afterPaint(() => gameFx("pickUp", rootRef.current?.querySelector(`[data-tile-id="${tile.id}"] .exact-face`), { silent: true }));
      return;
    }
    if (tile.id === selectedId) {
      setSelectedId(null);
      setOperator(null);
      return;
    }
    if (operator === null) {
      setSelectedId(tile.id);
      soundCue("target.select");
      return;
    }
    const first = pool.find((t) => t.id === selectedId);
    if (!first) return refuse();
    const result = applyOperation(first.value, tile.value, operator);
    if (result === null) return refuse(tile);

    const step: TargetStep = { a: first.value, b: tile.value, operator, result };
    const before = pool.map((entry) => ({ ...entry }));
    const nextHistory: HistoryEntry[] = [...history, { step, before, refs: [first.made ?? 0, tile.made ?? 0] }];
    setPool((current) =>
      current.map((entry) => {
        if (entry.id === first.id) return { ...entry, value: result, active: true, uses: (first.uses ?? 1) + (tile.uses ?? 1), made: nextHistory.length };
        if (entry.id === tile.id) return { ...entry, active: false };
        return entry;
      }),
    );
    setHistory(nextHistory);
    setSelectedId(first.id);
    setOperator(null);
    setCombine((c) => ({ id: first.id, consumed: tile.id, n: (c?.n ?? 0) + 1 }));
    combineCue(result);
    // The two numbers slide together into the result (FLIP from the second number's place), then, within 10 of the
    // target, the target plate pulses softly (the hit has its own flight and gold flip below).
    const fromBox = rootRef.current?.querySelector(`[data-tile-id="${tile.id}"] .exact-face`)?.getBoundingClientRect();
    const nextClosest = Math.min(
      Math.abs(result - target),
      ...pool.filter((t) => t.active && t.id !== first.id && t.id !== tile.id).map((t) => Math.abs(t.value - target)),
    );
    afterPaint(() => {
      const el = rootRef.current?.querySelector(`[data-tile-id="${first.id}"] .exact-face`);
      const to = el?.getBoundingClientRect();
      if (el && to && fromBox) gameFx("slide", el, { from: { x: fromBox.left - to.left, y: fromBox.top - to.top }, silent: true });
      const plaque = rootRef.current?.querySelector(".exact-plaque");
      if (result === target) gameFx("win", plaque, { silent: true });
      else if (exactNear(nextClosest)) gameFx("nearMiss", plaque);
    });

    // Hitting the target locks the answer at once.
    if (result === target) {
      send(nextHistory.map((h) => h.step), false);
      // Display only, measured after the submit: the result tile's flight into the target.
      // The Number redesign draws the flight on the page (fixed), so its origin is the viewport's.
      const root = { left: 0, top: 0 };
      const goal = targetRef.current?.getBoundingClientRect();
      const from = rootRef.current?.querySelector<HTMLElement>(`[data-tile-id="${first.id}"]`)?.getBoundingClientRect();
      if (goal && from) {
        const x = from.left + from.width / 2 - root.left;
        const y = from.top + from.height / 2 - root.top;
        setFlight({ x, y, dx: goal.left + goal.width / 2 - root.left - x, dy: goal.top + goal.height / 2 - root.top - y, value: result });
      }
    }
  };

  // Only legacy rounds pre-submit. The shared buzzer takes the current draft on new rounds.
  useEffect(() => {
    if (locked || lockedHere || submitted.current) return;
    // The puzzle's own clock (a round of targets runs 100 or 120 s, D2); 75 s on every other round.
    if ((puzzle as TargetNumberPuzzleData).numberClockRev || now < phaseStartedAt + puzzleTimeLimitMs(puzzle) - 400) return;
    send(steps, false);
  });

  // Keep the newest step in view.
  useEffect(() => {
    const box = historyRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [history.length]);

  const closest = exactParOf(puzzle, roundIndex ?? 0) !== null ? closestExactResult(steps, target) : pool
    .filter((tile) => tile.active)
    .reduce<number | null>(
      (best, tile) =>
        best === null || Math.abs(tile.value - target) < Math.abs(best - target)
          ? tile.value
          : best,
      null,
    );
  const away = closest === null ? null : Math.abs(closest - target);
  // depthRev 1, the elegance bonus: the number on target and how many starting numbers it used.
  const onTarget = depth ? pool.find((t) => t.active && t.value === target) : undefined;
  const elegant = onTarget !== undefined && (onTarget.uses ?? 1) <= EXACT_ELEGANT_TILES;
  const isLockedNow = locked || lockedHere;
  const hitId = flight ? (combine?.id ?? null) : null;

  // Desktop keys: 1–6 tap the tile in that place, + − × ÷ (also - * x /) pick the operator,
  // Backspace or Z = Undo, R = Reset, Enter = Lock.
  useGameKeys((kind, key, event) => {
    const op: Operator | null = key === "+" ? "+" : key === "-" ? "-" : key === "*" || key === "x" || key === "×" ? "×" : key === "/" || key === "÷" ? "÷" : null;
    const slot = /^[1-6]$/.test(key) ? Number(key) - 1 : null;
    const used = op !== null || slot !== null || key === "Backspace" || key === "z" || key === "r" || key === "Enter";
    if (!used || kind !== "down") return used;
    if (key === "Backspace" || key === "z") {
      if (!isLockedNow && history.length > 0) undo();
      return true;
    }
    if (event.repeat || isLockedNow) return true;
    if (op) { soundCue("target.operator"); setOperator(toggleOperator(operator, op)); }
    else if (slot !== null) {
      // The signed look's keys stay in their places, a made number answering to the key it was made on.
      const tile = signed ? pool[slot] : pool.filter((entry) => entry.active)[slot];
      if (tile?.active) tapTile(tile);
    } else if (key === "r") {
      if (history.length > 0) reset();
    } else if (steps.length > 0) send(steps);
    return true;
  });

  // The Number redesign (14 Dec 2026, the gallery's round 2): show the closest made number and light the chain on a hit.
  const par = exactParOf(puzzle, roundIndex ?? 0);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const [route, setRoute] = useState<TargetStep[] | null>(null);
  const finishText = () => {
    if (finish === "loss") return away === null ? "No moves" : `Closest ${away} off`;
    if (par === null) return "On target";
    if (exactRoundsDealt(puzzle)) {
      const made = [...previous.map((answer) => decodeSteps(answer).length), steps.length];
      const pars = made.map((_, i) => exactParOf(puzzle, i) ?? 0);
      return `Par bonus +${Math.round(parPoints(EXACT_ROUNDS_PAR, made.reduce((a, b) => a + b, 0), pars.reduce((a, b) => a + b, 0)))}`;
    }
    const total = previous.reduce((sum, answer, i) => {
      const priorPar = exactParOf(puzzle, i);
      return sum + (priorPar === null ? 0 : parPoints(EXACT_PAR_BONUS, decodeSteps(answer).length, priorPar));
    }, parPoints(EXACT_PAR_BONUS, steps.length, par));
    return `Par bonus +${Math.round(total / (previous.length + 1))}`;
  };

  useBoardFinish({
    win: ({ reduced }) => {
      setFinish("win");
      soundCue("target.chainLit");
      afterPaint(() => {
        gameFx("win", rootRef.current?.querySelector(".exr-target"), { silent: true });
      });
      return reduced ? 300 : 700 + steps.length * 110;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      setRoute(exactFewestRoute(startTiles, target));
      soundCue("target.routeShown");
      afterPaint(() => {
        const near = rootRef.current?.querySelector("[data-closest]");
        if (near) gameFx("wrong", near, { silent: true });
      });
      return reduced ? 300 : 1100;
    },
  });

  if (signed) {
    const scene = exactScene(sceneSize.width, sceneSize.height);
    const { steps: made, tiles: exprs } = expressions(startTiles, history, pool);
    const total = roundIndex === undefined ? 1 : targetRoundsOf(puzzle as TargetNumberPuzzleData).length;
    const won = clock?.outcome.result === "win";
    const lost = clock !== null && !won;
    // A target hit with more to come: its plate and keys turn gold until the next rack.
    const landed = lockedHere && onTarget !== undefined && (roundIndex ?? 0) < total - 1;
    const values = pool.filter((t) => t.active && t.made).sort((a, b) => a.made! - b.made!);
    const current = pool.find((t) => t.id === selectedId) ?? values[values.length - 1];
    const nearest = lost && closest !== null ? made[steps.map((step) => step.result).lastIndexOf(closest)] : undefined;
    const text = lost ? (nearest?.text ?? "—") : current ? waiting(exprs.get(current.id)!, operator) : "—";
    const winner = made[made.length - 1];
    const showValues = !clock && values.length > 0;
    const each = values.length === 1 ? 86 : 66;
    const valuesFrom = scene.width - (values.length === 1 ? 20 : 8) - each * values.length;
    const room = showValues ? valuesFrom - 8 : scene.width - 24;
    const tone = (tile: Tile) => (!tile.active || tile.made ? (landed && winner?.keys.includes(tile.id) ? "win" : "used") : selectedId === tile.id && !isLockedNow ? "picked" : undefined);
    return (
      <div ref={rootRef} data-polish="target" data-number-look="" data-exact-look="" data-stage-column="2" data-locked={isLockedNow ? "true" : undefined} data-finish={finish ?? undefined} className="flex min-h-0 w-full flex-1 flex-col">
        <div data-game-arena="fixed" ref={sceneRef} style={{ "--arena-max": "none" } as CSSProperties}>
          <NoInstructions />
          <div className="nex-col" style={{ left: scene.left, width: scene.width }}>
            <TargetPlate spot={scene.plate} font={scene.font.target} target={target} par={par} done={roundIndex ?? 0} total={total}
              gold={won ? Math.max(0, Math.min(1, (clock.p - 0.3) / 0.1)) : landed ? 1 : 0}
              gap={lost && closest !== null ? { closest, p: clock.p < 0.05 ? 0 : (clock.p - 0.05) / 0.3 } : null} />
            <p className="sr-only" role="status">{`Moves ${steps.length}${par !== null ? `, par ${par}` : ""}${closest !== null && away ? `, ${away} ${closest > target ? "over" : "to go"}` : ""}`}</p>
            {won ? null : (
              <p key={shake} aria-label="Your steps" className={`nex-line${shake ? " nl-refused" : ""}`} style={{ top: scene.line, ...(showValues ? { right: "auto", width: valuesFrom } : {}), fontSize: lineFont(text, showValues && text.length > 10 ? scene.font.line - 4 : scene.font.line, room) }}>{text}</p>
            )}
            <div data-game-controls="numbers">
              {showValues ? values.map((tile, i) => (
                <button key={tile.id} type="button" data-tile-id={tile.id} data-state={selectedId === tile.id ? "selected" : "idle"} aria-pressed={selectedId === tile.id} disabled={isLockedNow}
                  className="press nex-made" onClick={() => tapTile(tile)}
                  style={{ left: valuesFrom + i * each, top: scene.line - 28, width: each, height: 56, fontSize: Math.min(values.length === 1 ? scene.font.value : 28, each / (String(tile.value).length * 0.62)) }}>
                  <span className="exact-face">{tile.value}</span>
                </button>
              )) : null}
              {pool.map((tile) => {
                const spot = scene.keys[tile.id]!;
                const start = startTiles[tile.id]!;
                const free = tile.active && !tile.made;
                if (won && winner?.keys.includes(tile.id)) return null;
                return (
                  <button key={tile.id} type="button" {...(free ? { "data-tile-id": tile.id } : {})} data-exact-key={tile.id} data-tone={tone(tile)} data-bright={won ? "" : undefined}
                    aria-pressed={selectedId === tile.id && free} disabled={isLockedNow || !free} onClick={() => tapTile(tile)} className="press nex-key"
                    style={{ ...place(spot), fontSize: keyFont(start, scene.font.key, spot.w) }}>
                    <span key={tone(tile) ?? "gold"} className="exact-face nex-face">{start}</span>
                  </button>
                );
              })}
            </div>
            <div data-game-controls="operators">
              {TARGET_OPERATORS.map((op, i) => (
                <button key={op} type="button" disabled={isLockedNow} data-on={operator === op ? "true" : undefined} aria-pressed={operator === op} className="press nex-sign"
                  onClick={(event) => {
                    soundCue("target.operator");
                    gameFx("tap", event.currentTarget.firstElementChild, { silent: true });
                    setOperator(toggleOperator(operator, op));
                  }}
                  style={{ ...place(scene.signs[i]!), fontSize: scene.font.sign }}>
                  <span className="nex-face">{signFace(op)}</span>
                </button>
              ))}
              <PlayActions>
                <PlayButton tone="teal" data-puzzle-label="" className="press nex-word" disabled={isLockedNow || history.length === 0} onClick={undo} style={{ ...place(scene.undo), fontSize: scene.font.word }}><span className="nex-face">Undo</span></PlayButton>
                <PlayButton tone="blue" data-puzzle-label="" className="press nex-word" disabled={isLockedNow || (history.length === 0 && selectedId === null)} onClick={reset} style={{ ...place(scene.clear), fontSize: scene.font.word }}><span className="nex-face">Clear</span></PlayButton>
              </PlayActions>
            </div>
            {won && clock && winner ? <ExactWin clock={clock} scene={scene} keys={winner.keys} values={startTiles} text={winner.text} /> : null}
            {lost && clock ? <ExactLoss near={closest !== null && Math.abs(closest - target) <= 2} clock={clock} scene={scene} keys={nearest?.keys ?? []} /> : null}
          </div>
        </div>
      </div>
    );
  }

  const shown = pool.filter((tile) => tile.active || tile.id === hitId);
  const closestId = finish === "loss" && closest !== null ? pool.find((t) => t.active && t.made && t.value === closest)?.id ?? null : null;
  const chain = finish === "loss" && route ? route : null;
  const ref = (badge: number, value: number) => (badge > 0 ? <span className="exr-ref" aria-label={`step ${badge}`}>{badge}</span> : <span>{value}</span>);

  return (
    <div ref={rootRef} data-polish="target" data-redesign="" data-stage-column="2" data-locked={isLockedNow ? "true" : undefined} data-finish={finish ?? undefined} className={`relative flex min-h-0 flex-1 flex-col gap-2 ${column ? "" : "justify-between"}`}>
      <PolishStyle id="target" css={EXACT_CSS} />
      <PolishStyle id="target-redesign" css={EXACT_REDESIGN_CSS} />
      <div className="nr-score exr-counter" data-outcome={finish ?? undefined} role="status">
        <span>{finish ? finishText() : <>Moves {steps.length}{par !== null && <>　|　Par {par}</>}</>}</span>
        <strong>{finish ? (finish === "win" ? "Exact" : "Time ran out") :
          closest === null || away === null || !steps.length ? "\u00a0" :
          away === 0 ? "On target" : `${away} ${closest > target ? "over" : "to go"}`}</strong>
      </div>
      <div data-game-arena="fixed" className="exr-board">
        <div className="exr-target" data-lit={finish === "win" || flight ? "gold" : undefined}>
          <div className="exr-glass">
            <span className="exr-target-label">Target{roundIndex !== undefined && ` ${roundIndex + 1}/${targetRoundsOf(puzzle as TargetNumberPuzzleData).length}`}</span>
            <span ref={targetRef} className="exr-target-number">{target}</span>
          </div>
        </div>

        <div key={shake} data-game-controls="numbers" className="exr-tiles">
          {shown.map((tile) => {
            const state: TileState = !tile.active ? "consumed" : selectedId === tile.id ? "selected" : "idle";
            const popped = combine !== null && combine.id === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                data-tile-id={tile.id}
                data-state={state}
                data-large={isLarge(tile.value) ? "true" : undefined}
                data-hit={hitId === tile.id ? "true" : undefined}
                data-closest={closestId === tile.id ? "" : undefined}
                aria-pressed={state === "selected"}
                disabled={isLockedNow || !tile.active}
                onClick={() => tapTile(tile)}
                className="press exr-tile"
              >
                <span key={popped ? `pop-${combine.n}` : "face"} className="exact-face exr-face" style={tile.value >= 10000 ? { fontSize: Math.max(12, 130 / String(tile.value).length) } : undefined} data-pop={popped ? "true" : undefined}>
                  {tile.value}
                </span>
                {tile.made && finish !== "loss" ? <span className="exr-badge" aria-hidden="true">{tile.made}</span> : null}
                {state === "selected" && operator ? <span className="exr-opb" aria-hidden="true">{operator === "-" ? "−" : operator}</span> : null}
                {closestId === tile.id ? <span className="exr-tag">your closest</span> : null}
              </button>
            );
          })}
        </div>

        <div className="exr-chain-box" data-chain={chain ? "route" : finish === "win" ? "lit" : "mine"}>
          {chain ? <p className="exr-cap">A route that worked</p> : null}
          <div className="exr-chain" aria-label="Your steps">
            {chain
              ? chain.map((step, i) => (
                  <span key={i} className="exr-pill" data-kind="route" aria-label={formatStep(step)}>
                    <span className="exr-n">{i + 1}</span>
                    <span>{step.a}</span><span className="exr-op">{step.operator === "-" ? "−" : step.operator}</span><span>{step.b}</span>
                  </span>
                ))
              : history.map((h, i) => (
                  <span key={i} className="exr-pill" style={{ "--i": i } as CSSProperties} data-kind={finish === "win" ? "lit" : undefined} data-new={i === history.length - 1 && combine ? "" : undefined} aria-label={formatStep(h.step)}>
                    <span className="exr-n">{i + 1}</span>
                    {ref(h.refs?.[0] ?? 0, h.step.a)}<span className="exr-op">{h.step.operator === "-" ? "−" : h.step.operator}</span>{ref(h.refs?.[1] ?? 0, h.step.b)}
                  </span>
                ))}
            {!chain && finish !== "win" && par !== null
              ? Array.from({ length: Math.max(0, par - history.length) }, (_, i) => <span key={`dot-${i}`} className="exr-dot" aria-hidden="true">{history.length + i + 1}</span>)
              : null}
            {!chain && history.length === 0 && par === null ? <span className="exr-cap">No steps yet</span> : null}
          </div>
          {!chain && !isLockedNow && history.length > 0 ? (
            <button type="button" data-nr-quiet="" className="exr-reset" onClick={reset} aria-label="Reset">Start again</button>
          ) : null}
        </div>
      </div>

      <div data-game-controls="operators" className="exr-dock">
        <button type="button" aria-label="Undo" title="Undo" onClick={undo} disabled={isLockedNow || history.length === 0} data-nr-key="" className="press exr-key">
          <Undo2 aria-hidden="true" />
        </button>
        {TARGET_OPERATORS.map((op) => (
          <button
            key={op}
            type="button"
            disabled={isLockedNow}
            // The Number overhaul (15 Nov 2026): tapping the picked operator again deselects it.
            onClick={(event) => {
              soundCue("target.operator");
              gameFx("tap", event.currentTarget.firstElementChild, { silent: true });
              setOperator(toggleOperator(operator, op));
            }}
            data-on={operator === op ? "true" : undefined}
            aria-pressed={operator === op}
            data-nr-key="" className="press exr-key exact-op"
          >
            <span className="exact-op-face">{op === "-" ? "−" : op}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => { if (steps.length > 0) send(steps); }}
          // Game review fix (15 Nov 2026): no Lock before the first step (one tap used to lock 0 points);
          // the time-out still sends whatever stands.
          disabled={isLockedNow || steps.length === 0}
          data-exact-lock=""
          // The Number overhaul (15 Nov 2026): navy until there's a step to lock, champagne gold once there is.
          data-ready={exactLockReady(steps.length) ? "" : undefined}
          data-nr-key="" className="press tap-target exact-lock exr-lock"
        >
          Lock in
        </button>
      </div>

      {/* The hit's flight into the target, drawn on the page (fixed) so the frame never measures it as part of the board. */}
      {solving && flight && typeof document !== "undefined"
        ? createPortal(
            <div data-polish="target" data-redesign="" className="exr-ghost-host" aria-hidden="true">
              <div className="exact-ghost exr-ghost" style={{ left: flight.x, top: flight.y, "--dx": `${flight.dx}px`, "--dy": `${flight.dy}px` } as CSSProperties}>
                {flight.value}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

/**
 * Stage 12's shared finish: a round of targets counts the targets hit ("2 of 3 targets"); one target says how close
 * the nearest number came ("4 away from 714"), or "1 of 1 target" on the target. Public half only (the tiles and target).
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "target") return null;
  if (usesTargetRounds(puzzle)) {
    const rounds = targetRoundsOf(puzzle);
    const parts = splitTargetRounds(answer ?? "", rounds.length);
    const hit = rounds.filter((r, i) => replayTargetSteps(r.tiles, r.target, decodeSteps(parts[i] ?? "")).distance === 0).length;
    return count(hit, rounds.length, "targets");
  }
  const replay = replayTargetSteps(puzzle.tiles, puzzle.target, decodeSteps(answer ?? ""));
  if (replay.distance === 0) return count(1, 1, "targets");
  if (replay.steps.length === 0 || replay.distance === null) return { text: "No steps made" };
  // A round with a par is paid and drawn (the plate, the reveal) on the nearest number made on the way, so its line says that one.
  const best = exactParOf(puzzle) === null ? null : closestExactResult(replay.steps, puzzle.target);
  return { text: `${best === null ? replay.distance : Math.abs(best - puzzle.target)} away from ${puzzle.target}` };
}

function Reveal(props: PuzzleRevealProps) {
  if (props.puzzle.type !== "target") return null;
  if (usesTargetRounds(props.puzzle)) return <TargetRoundsReveal {...props} puzzle={props.puzzle} />;
  return <TargetReveal {...props} puzzle={props.puzzle} />;
}

/**
 * D2 (22 Nov 2026): a round of targets in a row. One target at a time on numbered tabs, as the other Number reveals (30 Dec
 * 2026; the three stood one under another and ran past the screen), opening on the first not hit.
 */
function TargetRoundsReveal(props: PuzzleRevealProps & { puzzle: TargetNumberPuzzleData }) {
  const rounds = targetRoundsOf(props.puzzle);
  const parts = splitTargetRounds(props.myAnswer ?? "", rounds.length);
  const marks = rounds.map((r, i): BoardMark => {
    const replay = replayTargetSteps(r.tiles, r.target, decodeSteps(parts[i] ?? ""));
    return replay.distance === 0 ? "right" : replay.steps.length ? "wrong" : "open";
  });
  const [index, setIndex] = useRevealBoard(marks);
  return (
    <div className="exact-reveal" data-exact-rounds={rounds.length}>
      <RevealBoards noun="Target" marks={marks} index={index} onIndex={setIndex}>
        <section key={index} className="exact-reveal" data-exact-round={index}>
          <TargetReveal {...props} puzzle={withRoundPar(props.puzzle, index)} myAnswer={parts[index] ?? ""} myCorrect={false} />
        </section>
      </RevealBoards>
    </div>
  );
}

/** Target `i` of a round as its own puzzle, carrying its par (the Number redesign) for the reveal's facts. */
function withRoundPar(puzzle: TargetNumberPuzzleData, i: number): TargetNumberPuzzleData {
  const par = exactParOf(puzzle, i);
  return { ...targetRoundPuzzle(puzzle, i), ...(par !== null ? { exactParRev: puzzle.exactParRev, par } : {}) };
}

const EXACT_REVEAL_CSS = `
.exact-reveal { display: flex; width: 100%; flex-direction: column; align-items: center; gap: 10px; text-align: center; font-family: var(--jz-font); }
.exact-rv-head { display: grid; width: 100%; grid-template-columns: 1fr 1fr; gap: 10px; }
.exact-rv-plate { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 96px; padding: 8px 6px; border-radius: 16px; }
.exact-rv-plate[data-plate="target"] { background: url("/number/target/target.webp") center / 100% 100% no-repeat; color: var(--jz-navy); }
.exact-rv-plate[data-plate="yours"] { background: var(--jz-surface-2); color: var(--jz-text); }
.exact-rv-plate-label { font-size: 13px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; opacity: .8; }
.exact-rv-plate-value { font-size: 42px; line-height: 1.05; font-weight: 900; font-variant-numeric: tabular-nums; }
.exact-rv-plate-note { font-size: 15px; font-weight: 700; color: var(--jz-text-2); }
.exact-rv-plate[data-hit] .exact-rv-plate-note { color: var(--jz-gold); }
.exact-rv-route { display: flex; width: 100%; flex-direction: column; align-items: center; gap: 6px; }
.exact-rv-caption { font-size: 14px; font-weight: 600; color: var(--jz-text-2); }
.exact-rv-step { display: flex; align-items: center; justify-content: center; gap: 6px; }
.exact-rv-tile { display: inline-flex; min-width: 54px; height: 42px; align-items: center; justify-content: center; padding: 0 8px; border-radius: 10px;
  background: url("/number/target/tile.webp") center / 100% 100% no-repeat; color: var(--jz-navy); font-size: 20px; font-weight: 900; font-variant-numeric: tabular-nums; }
.exact-rv-tile[data-made] { background-image: url("/number/target/tile-large.webp"); }
.exact-rv-tile[data-hit] { background-image: url("/number/target/tile-picked.webp"); color: var(--jz-navy); }
.exact-rv-op { min-width: 18px; font-size: 22px; font-weight: 800; color: var(--jz-text); }
.exact-rv-empty { font-size: 16px; font-weight: 600; color: var(--jz-text-2); }
/* A short screen (the shared reveal layout's payoff row above, #422): smaller plates and route tiles, so a four-step
   route and the facts fit at 375 × 667. */
@media (max-height: 760px) {
  .exact-rv-plate { min-height: 72px; padding: 4px 6px; }
  .exact-rv-plate-value { font-size: 32px; }
  .exact-rv-plate-note { font-size: 13px; }
  .exact-rv-route { gap: 4px; }
  .exact-rv-step { gap: 4px; }
  .exact-rv-tile { min-width: 46px; height: 34px; font-size: 18px; }
  .exact-rv-op { font-size: 18px; }
}
`;

/** One step of a route as tiles: a op b = result (the result gold when it is the target). */
function RouteStep({ step, target, made }: { step: TargetStep; target: number; made: ReadonlySet<number> }) {
  const symbol = step.operator === "-" ? "\u2212" : step.operator;
  return (
    <div className="exact-rv-step" data-route-step aria-label={formatStep(step)}>
      <span className="exact-rv-tile" data-made={made.has(step.a) ? "" : undefined}>{step.a}</span>
      <span className="exact-rv-op" aria-hidden="true">{symbol}</span>
      <span className="exact-rv-tile" data-made={made.has(step.b) ? "" : undefined}>{step.b}</span>
      <span className="exact-rv-op" aria-hidden="true">=</span>
      <span className="exact-rv-tile" data-made="" data-hit={step.result === target ? "" : undefined}>{step.result}</span>
    </div>
  );
}

/** A route's tiles: each step's result is a number made, drawn on the made tile where a later step uses it. */
function Route({ steps, target }: { steps: readonly TargetStep[]; target: number }) {
  const made = new Set(steps.map((s) => s.result));
  return <div className="exact-rv-route">{steps.map((step, i) => <RouteStep key={i} step={step} target={target} made={made} />)}</div>;
}

/** exactParRev 2: a sum as plain lines, one step a line. */
function StepList({ caption, steps, highlight }: { highlight: number | null; caption: string; steps: readonly TargetStep[] }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <p className="exact-rv-caption">{caption}</p>
      {steps.length ? steps.map((step, i) => <p key={i} className="font-bold tabular-nums" style={{ fontSize: formatStep(step).length > 14 ? 13 : 16, lineHeight: 1.35, color: step.result === highlight ? "var(--jz-gold)" : undefined }}>{formatStep(step)}</p>) : <p className="exact-rv-caption">No steps made</p>}
    </div>
  );
}

/**
 * The answer reveal (the Number overhaul, 15 Nov 2026): the target plate beside your closest number (how far off),
 * then your route against a way to the target, each drawn as tiles (a step a row), and the numbers behind the score.
 */
function TargetReveal({
  puzzle,
  myAnswer,
  myCorrect,
}: PuzzleRevealProps & { puzzle: TargetNumberPuzzleData }) {
  const replay = useMemo(
    () => replayTargetSteps(puzzle.tiles, puzzle.target, decodeSteps(myAnswer ?? "")),
    [puzzle.tiles, puzzle.target, myAnswer],
  );
  const best = exactParOf(puzzle) === null ? replay.value : closestExactResult(replay.steps, puzzle.target);
  const away = best === null ? null : Math.abs(best - puzzle.target);
  const hit = myCorrect || away === 0;
  // depthRev 1: the hit's numbers, for the elegance fact.
  const depth = usesNumberDepth(puzzle);
  const used = depth && away === 0 ? exactTilesUsedPhone(puzzle.tiles, puzzle.target, myAnswer ?? "") : null;
  const par = exactParOf(puzzle);
  const way = puzzle.solution ?? [];
  const canSwitch = way.length > 0;
  const [side, setSide] = useState<RevealSide>(hit ? "yours" : "solution");
  const showing: RevealSide = canSwitch ? side : "yours";
  const madeSteps = replay.steps.length;
  // exactParRev 2: one shortest sum stands beside the player's steps, no switch.
  const beside = exactRoundsDealt(puzzle) && way.length > 0;
  return (
    <div className="exact-reveal" data-exact-reveal data-exact-signed={exactRoundsDealt(puzzle) ? "" : undefined}>
      <PolishStyle id="target-reveal" css={EXACT_REVEAL_CSS} />
      {exactRoundsDealt(puzzle) ? <RevealPlates target={puzzle.target} yours={madeSteps > 0 ? best : null} hit={hit} note={hit ? "Spot on" : madeSteps === 0 ? "No steps made" : `${away} away`} /> : <div className="exact-rv-head">
        <div className="exact-rv-plate" data-plate="target">
          <span className="exact-rv-plate-label">Target</span>
          <span className="exact-rv-plate-value">{puzzle.target}</span>
        </div>
        <div className="exact-rv-plate" data-plate="yours" data-hit={hit ? "" : undefined}>
          <span className="exact-rv-plate-label">Yours</span>
          <span className="exact-rv-plate-value">{madeSteps > 0 && best !== null ? best : "–"}</span>
          <span className="exact-rv-plate-note">{hit ? "Spot on" : madeSteps === 0 ? "No steps made" : `${away} away`}</span>
        </div>
      </div>}
      {beside ? (
        <div className="grid w-full grid-cols-2 gap-2" data-exact-beside="">
          <StepList highlight={best} caption={`Your steps · ${madeSteps}`} steps={replay.steps} />
          <StepList highlight={puzzle.target} caption={`Fewest: ${way.length} ${way.length === 1 ? "step" : "steps"}`} steps={way} />
        </div>
      ) : null}
      {canSwitch && !beside ? <RevealView value={showing} onChange={setSide} yoursLabel="Your route" /> : null}
      {beside ? null : <div data-reveal-side={showing} className="exact-rv-route">
        {showing === "solution" ? (
          <>
            <p className="exact-rv-caption">{par !== null ? `A way in ${way.length} ${way.length === 1 ? "step" : "steps"}` : depth ? `A way with ${EXACT_ELEGANT_TILES} numbers` : "A way to the target"}</p>
            <Route steps={way} target={puzzle.target} />
          </>
        ) : madeSteps > 0 ? (
          <Route steps={replay.steps} target={puzzle.target} />
        ) : (
          <p className="exact-rv-empty">No steps made</p>
        )}
      </div>}
      {!beside && <RevealFacts facts={[
        { label: "Your steps", value: madeSteps },
        // The Number redesign (exactParRev 1): the par the steps were measured against, in place of numbers used.
        par !== null ? { label: "Par", value: par, ...(hit && madeSteps <= par ? { tone: "good" as const } : {}) } : null,
        par === null && used !== null ? { label: "Numbers used", value: used, ...(used <= EXACT_ELEGANT_TILES ? { tone: "good" as const } : {}) } : null,
      ]} />}
    </div>
  );
}

/** The starting numbers that fed the number on target (display only; the server counts its own). */
function exactTilesUsedPhone(tiles: number[], target: number, answer: string): number | null {
  let pool = tiles.map((value) => ({ value, uses: 1 }));
  for (const step of replayTargetSteps(tiles, target, decodeSteps(answer)).steps) {
    const first = pool.findIndex((t) => t.value === step.a);
    if (first < 0) break;
    const rest = pool.filter((_, i) => i !== first);
    const second = rest.findIndex((t) => t.value === step.b);
    if (second < 0) break;
    pool = [...rest.filter((_, i) => i !== second), { value: step.result, uses: pool[first]!.uses + rest[second]!.uses }];
  }
  return pool.find((t) => t.value === target)?.uses ?? null;
}

export const targetNumberPuzzle: PuzzleDefinition = {
  key: "target",
  name: gameDisplayName("target"),
  category: "number",
  timeLimitMs: TARGET_TIME_MS,
  generate: generateTargetPuzzle,
  check: (answer, puzzle) => {
    if (puzzle.type !== "target") return false;
    // D2: a round of targets in a row is right when every target is hit.
    if (usesTargetRounds(puzzle)) {
      const rounds = targetRoundsOf(puzzle);
      const parts = splitTargetRounds(answer, rounds.length);
      return rounds.every((r, i) => replayTargetSteps(r.tiles, r.target, decodeSteps(parts[i] ?? "")).distance === 0);
    }
    const replay = replayTargetSteps(puzzle.tiles, puzzle.target, decodeSteps(answer));
    return replay.distance === 0;
  },
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3400, loss: 3500 }, Box: ExactBox, line: exactLine }),
};
