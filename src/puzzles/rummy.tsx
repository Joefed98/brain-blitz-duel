/**
 * Rummy Rush's stage, run picture and intro example (Dec 2026; rummyRev 2 since 22 Dec 2026), on the signed Cards & Board table
 * (docs/mockups/rummyrush-gallery/). The stage is the shared ArcadeCanvasStage: a tap on the stock or the discard pile
 * draws, a tap on a hand card discards it. The phone records the move log on the sim tick it applied; the server
 * replays it on the stored seed and level and keeps its own score. The run picture replays the same log for display
 * only (the final table and a strip of the turns).
 */
import { useEffect, useMemo, useRef, useState } from "react";

import {
  RUMMY_CHECKPOINT_INTERVAL,
  RUMMY_FROM_DISCARD,
  RUMMY_FROM_STOCK,
  RUMMY_HAND,
  RUMMY_INPUT_DISCARD,
  RUMMY_INPUT_DRAW,
  rummyCheckpoint,
  rummyGameAt,
  RUMMY_OUT,
  RUMMY_REV_PAR,
  RUMMY_STD_SPEC_V2,
  rummyArrange,
  rummyCardPoints,
  type RummyState,
} from "@/lib/arcade/cards/rummy";
import {
  RUMMY_BANKED_READ_MS,
  RUMMY_BG,
  RUMMY_BUZZER_READ_MS,
  RUMMY_BUZZER_SCENE_MS,
  RUMMY_OUT_SCENE_MS,
  RUMMY_WORLD_H,
  RUMMY_WORLD_W,
  drawRummy,
  rummyArtGame,
  rummyHit,
  rummyMeldTag,
  rummyNewView,
  type RummyHit,
} from "@/lib/arcade/cards/rummy.renderer";
import { RUMMY_FINISH_MS, rummySignedHit } from "@/lib/arcade/cards/rummySigned.renderer";
import { drawBaize, drawSignedCard, SIGNED_BG, SIGNED_H, SIGNED_W, signedHalo } from "@/lib/arcade/cards/signedDeck.renderer";
import { CARD_FONT } from "@/lib/arcade/cards/cards.renderer";
import { signedFill } from "@/lib/arcade/cards/signedFill.renderer";
import { RummyBox } from "@/components/puzzles/cards/RummyBox";
import { rummyBoxLine } from "@/components/puzzles/cards/boxLines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { tableFill } from "@/lib/arcade/cards/cardsFill.renderer";
import { CARD_FACE_ASPECT } from "@/lib/arcade/cards/cardFace.renderer";
import { drawRealCard, drawTableFelt, preloadRealArt } from "@/lib/arcade/cards/realArt.renderer";
import { roundRect } from "@/lib/arcade/cards/cards.renderer";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { canvasRatio } from "@/lib/battery";
import { stdHelp } from "@/lib/arcade/arcadeStandard";
import { rummySounds } from "@/lib/fx/cardSounds";
import { encodeRummyRunAt, replayRummyRun, rummyDealOfPuzzle, rummyTimeLimitMs, type RummyTurn } from "@/lib/duel/rummy";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { CardStill } from "@/components/puzzles/CardStill";
import { RevealNumbers } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { type RummyPuzzleData } from "@/lib/duel/rummy";

export const RUMMY_NAME = "Rummy Rush";

// The Cards & Board table's real art starts loading with the game's chunk (display only).
if (typeof window !== "undefined") preloadRealArt(["cards", "felt"]);

/** How long the stage holds the finish: RUMMY! (or the buzzer's lit melds), then RUN BANKED. */
export function rummyEndHoldMs(state: RummyState): number {
  if (state.ended === RUMMY_OUT) return RUMMY_OUT_SCENE_MS + finishPlaqueHoldMs("rummy") + RUMMY_BANKED_READ_MS;
  // The buzzer's scene, plaque and read fit the 3 s the round's clock runs on after the buzzer.
  return state.ended ? RUMMY_BUZZER_SCENE_MS + finishPlaqueHoldMs("rummy") + RUMMY_BUZZER_READ_MS : 0;
}

function sameHit(a: RummyHit, b: RummyHit): boolean {
  if (!a || !b) return false;
  if (a.kind === "card" && b.kind === "card") return a.card === b.card;
  return a.kind === b.kind;
}

function RummyStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const deal = rummyDealOfPuzzle(puzzle);
  const level = deal?.level ?? null;
  const rev = deal?.rummyRev ?? null;
  const view = useMemo(() => rummyNewView(), []);
  const latest = useRef<RummyState | null>(null);
  const game = useMemo(() => {
    const art = rummyArtGame(level, view, rev);
    return {
      ...art,
      draw: (ctx: CanvasRenderingContext2D, state: RummyState, size: { width: number; height: number }) => {
        latest.current = state;
        // Development builds only: the comparison shots (scripts/shots/rummy-compare.ts) read the drawn state.
        if (import.meta.env.DEV && typeof window !== "undefined") (window as unknown as { __duelzRummyState?: RummyState }).__duelzRummyState = state;
        art.draw(ctx, state, size);
      },
    };
  }, [level, view, rev]);
  const encodeRun = useMemo(() => encodeRummyRunAt(level, rev), [level, rev]);

  // rummyRev 2 is the signed table (24 Dec 2026): it fills the play space.
  const signed = rev !== null && rev >= RUMMY_REV_PAR;

  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    const state = latest.current;
    if (!state) return null;
    // The table is drawn at the slot's own shape (414 wide, view.h tall); the stage maps taps to the 414 × 772 world.
    const h = view.h ?? RUMMY_WORLD_H;
    const hit = signed ? rummySignedHit(state, x, (y * h) / SIGNED_H, h) : rummyHit(state, x, (y * h) / RUMMY_WORLD_H, h);
    if (kind === "down") {
      view.pressed = hit;
      return null;
    }
    if (kind === "move") {
      if (!sameHit(view.pressed, hit)) view.pressed = null;
      return null;
    }
    const held = view.pressed;
    view.pressed = null;
    if (!held || !sameHit(held, hit)) return null;
    view.last = held;
    if (held.kind === "stock") return { k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_STOCK, b: 0, c: 0 };
    if (held.kind === "discard") return { k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_DISCARD, b: 0, c: 0 };
    return { k: RUMMY_INPUT_DISCARD, a: held.card, b: 0, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="rummy"
      label={`${RUMMY_NAME}: tap the stock or the discard pile to draw, then tap a card in your hand to discard it`}
      background={signed ? SIGNED_BG : RUMMY_BG}
      fitWorld
      // The felt fills the play space edge to edge, down to the controls (Joe, 18 Dec 2026): drawn at the slot's shape.
      fillSlot={!signed}
      portraitFill={signed}
      renderAtCanvasSize
      scene={signed ? signedFill : tableFill}
      seed={deal?.seed ?? 0}
      enabled={deal !== null}
      locked={locked}
      worldW={signed ? SIGNED_W : RUMMY_WORLD_W}
      worldH={signed ? SIGNED_H : RUMMY_WORLD_H}
      game={game}
      endHoldMs={(state: RummyState) => (signed ? (state.ended === RUMMY_OUT ? RUMMY_FINISH_MS.win : state.ended ? RUMMY_FINISH_MS.loss : 0) : rummyEndHoldMs(state))}
      sounds={rummySounds}
      checkpoint={rummyCheckpoint}
      interval={RUMMY_CHECKPOINT_INTERVAL}
      encodeRun={encodeRun}
      discrete
      inputKind={RUMMY_INPUT_DRAW}
      pointer={pointer}
      keys={(kind, key, send) => {
        if (key === "s" || key === "S") {
          if (kind === "down") send({ k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_STOCK, b: 0, c: 0 });
          return true;
        }
        if (key === "d" || key === "D") {
          if (kind === "down") send({ k: RUMMY_INPUT_DRAW, a: RUMMY_FROM_DISCARD, b: 0, c: 0 });
          return true;
        }
        return false;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** A fixed example for the round intro: the first bank deal's opening table, drawn by the game's own renderer. */
function RummyIntroExample() {
  return (
    <CardStill
      width={SIGNED_W}
      height={SIGNED_H}
      draw={(ctx, size) => drawRummy(ctx, rummyGameAt(null, RUMMY_REV_PAR).init(0), size)}
      caption="Draw a card, discard a card; go out when all seven sit in sets and runs."
    />
  );
}

/** The reveal's one line. */
export function rummyLine(r: { out: boolean; turns: number; finishSeconds: number; melded: number }): string {
  return r.out ? `Out in ${r.turns} turn${r.turns === 1 ? "" : "s"}, ${r.finishSeconds.toFixed(1)} s` : `${r.melded} of ${RUMMY_HAND} in melds`;
}

/** A canvas drawn once at its CSS size (and again once the card face font has loaded). Display only. */
function PictureCanvas({ width, height, draw, testId }: { width: number; height: number; draw: (ctx: CanvasRenderingContext2D) => void; testId: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx || width <= 0) return;
    const ratio = canvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(height * ratio);
    const paint = () => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      draw(ctx);
    };
    paint();
    void document.fonts?.ready.then(paint);
    // The art (cards, felt) loads with the chunk: paint again shortly so a first reveal shows it.
    const again = window.setTimeout(paint, 400);
    return () => window.clearTimeout(again);
  }, [width, height, draw]);
  return <canvas ref={ref} data-rummy-picture={testId} aria-hidden="true" style={{ width, height, display: "block" }} />;
}

/** The width the run picture fills (its container's), measured once it mounts. */
function useBoxWidth(): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setWidth(Math.floor(node.getBoundingClientRect().width));
    measure();
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    watch?.observe(node);
    return () => watch?.disconnect();
  }, []);
  return [ref, width];
}

const GOLD = "#F2D27A";
/** A canvas reads no CSS variable: the family by name. */
const PIC_FONT = CARD_FONT;

/** The final table's spreads, mats and loose cards side by side, wide (the layout drawFinalTable uses). */
function finalTableWidth(cw: number, melds: number[][], loose: number[]): number {
  const meldW = (m: number[]) => Math.max(102, cw + (m.length - 1) * cw * 0.5);
  const looseW = loose.length ? cw + (loose.length - 1) * cw * 0.62 + 16 : 0;
  return melds.reduce((a, m) => a + meldW(m) + 16, melds.length ? -16 : 0) + looseW + 10;
}

/** The deck a picture is drawn with: the signed one (rummyRev 2, 24 Dec 2026) or the one its round was played with. */
const cardPainter =
  (signed: boolean) =>
  (ctx: CanvasRenderingContext2D, card: number, x: number, y: number, w: number, h: number, dim = 0): void =>
    signed ? drawSignedCard(ctx, card, x, y, w, h, { dim, index: 0.26 }) : drawRealCard(ctx, card, x, y, w, h, { dim });

/** The final table on a small felt: the melds as tagged spreads, the cards left over dimmed with their points. */
function drawFinalTable(ctx: CanvasRenderingContext2D, w: number, h: number, cw: number, melds: number[][], loose: number[], signed: boolean): void {
  // The table's own felt and rail, its stats band lifted off the top.
  if (signed) drawBaize(ctx, w, h);
  else {
    ctx.save();
    ctx.translate(0, -34);
    drawTableFelt(ctx, w, h + 34, h + 34 - 4);
    ctx.restore();
  }
  const paint = cardPainter(signed);
  const ch = Math.round(cw / CARD_FACE_ASPECT);
  const step = cw * 0.5;
  const matMin = 102;
  const meldW = (m: number[]) => Math.max(matMin, cw + (m.length - 1) * step);
  const looseStep = cw * 0.62;
  const looseW = loose.length ? cw + (loose.length - 1) * looseStep + 16 : 0;
  const meldsW = melds.reduce((a, m) => a + meldW(m) + 16, melds.length ? -16 : 0);
  let x = Math.max(12, Math.round((w - meldsW - looseW) / 2));
  const cardY = 34;
  for (const m of melds) {
    const mw = meldW(m);
    const cx = x + (mw - (cw + (m.length - 1) * step)) / 2;
    // The mat, lit gold, and its tag; at the signed table (rummyRev 2) the one light round the group.
    if (signed) signedHalo(ctx, cx, cardY, cw + (m.length - 1) * step, ch, 0.95);
    ctx.save();
    if (!signed) {
      roundRect(ctx, x - 5, 12, mw + 10, ch + 30, 12);
      ctx.fillStyle = "rgba(255,205,90,0.16)";
      ctx.shadowColor = "rgba(255,200,90,0.45)";
      ctx.shadowBlur = 16;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,226,150,0.85)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.fillStyle = "#FFE7A6";
    fitPicText(ctx, rummyMeldTag(m), x + 1, 25, mw - 2, 11, "left");
    ctx.restore();
    m.forEach((card, k) => paint(ctx, card, cx + k * step, cardY, cw, ch));
    x += mw + 16;
  }
  loose.forEach((card, k) => paint(ctx, card, x + k * looseStep, cardY, cw, ch, 0.45));
  if (loose.length) {
    const pts = loose.reduce((a, c) => a + rummyCardPoints(c), 0);
    ctx.fillStyle = "#FF8FA3";
    fitPicText(ctx, `${pts} PTS LEFT`, x - 4, cardY + ch + 16, Math.max(80, w - x - 8), 11, "left");
  }
}

/** One line of the picture's text, shrunk to fit its width (10 px at the least; never cut). */
function fitPicText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, size: number, align: CanvasTextAlign): void {
  let px = size;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  for (;;) {
    ctx.font = `800 ${px}px ${PIC_FONT}`;
    if (ctx.measureText(text).width <= maxW || px <= 10) break;
    px -= 0.5;
  }
  ctx.fillText(text, x, y);
}

/** The turns strip: each turn's thrown card, where the draw came from, and a gold bar for the cards in melds after it. */
function drawTurnStrip(ctx: CanvasRenderingContext2D, w: number, h: number, turns: readonly RummyTurn[], signed: boolean): void {
  const paint = cardPainter(signed);
  const n = Math.max(1, turns.length);
  const gap = n > 20 ? 2 : 4;
  const tw = (w - (n - 1) * gap) / n;
  const cw = Math.min(tw, 30);
  const ch = cw / CARD_FACE_ASPECT;
  turns.forEach(([from, threw, melded], i) => {
    const x = i * (tw + gap);
    const out = melded === RUMMY_HAND;
    // The bar: 66 tall, 30 above the bottom, filled from the bottom by the cards in melds.
    const barY = h - 30 - 66;
    ctx.save();
    roundRect(ctx, x, barY, tw, 66, Math.min(4, tw / 3));
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.clip();
    const fill = Math.round((melded / RUMMY_HAND) * 66);
    const gold = ctx.createLinearGradient(0, barY + 66 - fill, 0, barY + 66);
    gold.addColorStop(0, GOLD);
    gold.addColorStop(1, "#A8843E");
    ctx.fillStyle = gold;
    ctx.fillRect(x, barY + 66 - fill, tw, fill);
    ctx.restore();
    if (out) {
      ctx.save();
      roundRect(ctx, x, barY, tw, 66, Math.min(4, tw / 3));
      ctx.strokeStyle = GOLD;
      ctx.shadowColor = "rgba(255,205,90,0.7)";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    // The card thrown that turn, standing on the bar.
    if (cw >= 12) paint(ctx, threw, x + (tw - cw) / 2, Math.max(0, barY - ch * 0.55), cw, ch);
    // Where the draw came from: grey the stock, pink the discard pile.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + tw / 2, h - 13, Math.min(4, tw / 2.5), 0, Math.PI * 2);
    ctx.fillStyle = from === RUMMY_FROM_DISCARD ? "#FF7FA8" : "#6f7a9c";
    if (from === RUMMY_FROM_DISCARD) {
      ctx.shadowColor = "rgba(255,92,147,0.7)";
      ctx.shadowBlur = 6;
    }
    ctx.fill();
    ctx.restore();
    // The turn's number (every turn while they fit, else every fifth).
    if (tw >= 14 || (i + 1) % 5 === 0 || i === 0) {
      ctx.fillStyle = "rgba(235,235,245,0.72)";
      ctx.font = `700 11px ${PIC_FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText(String(i + 1), x + tw / 2, h);
    }
  });
}

const TURNS_HEAD = { font: "800 12px/16px var(--jz-font)", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--jz-text-2)" } as const;
const TURNS_KEY = { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", font: "600 12px/16px var(--jz-font)", color: "var(--jz-text-3)" } as const;
const KEY_DOT = { width: 8, height: 8, borderRadius: "50%", flex: "none", display: "inline-block" } as const;

/** The arcade reveal's run picture: your final table (spreads tagged), your turns as a strip, and three numbers. */
function RummyRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const deal = rummyDealOfPuzzle(puzzle);
  const run = useMemo(() => (deal ? replayRummyRun(deal.seed, myAnswer ?? "", deal.rummyRev, deal.level) : null), [deal, myAnswer]);
  const signed = (deal?.rummyRev ?? 0) >= RUMMY_REV_PAR;
  const [box, width] = useBoxWidth();
  const final = useMemo(() => {
    if (!run) return null;
    const hand = run.out ? run.state.hand : run.state.rest;
    return rummyArrange(hand);
  }, [run]);
  const tall = typeof window !== "undefined" && window.innerHeight > 700;
  // The gallery's card: 58 wide on a tall screen, 44 on a short one, smaller only when the spreads would not fit.
  let cw = tall ? 58 : 44;
  while (final && cw > 30 && finalTableWidth(cw, final.melds, final.leftover) > width - 16) cw -= 2;
  const picH = Math.round(cw / CARD_FACE_ASPECT) + 58 + (final && final.leftover.length ? 22 : 0);
  const drawTable = useMemo(() => (ctx: CanvasRenderingContext2D) => final && drawFinalTable(ctx, width, picH, cw, final.melds, final.leftover, signed), [final, width, picH, cw, signed]);
  const turns = run?.turnLog ?? [];
  const drawTurns = useMemo(() => (ctx: CanvasRenderingContext2D) => drawTurnStrip(ctx, width, 128, turns, signed), [width, turns, signed]);
  if (!run || !final) return null;
  return (
    <div ref={box} className="flex w-full flex-col gap-3" data-rummy-run-picture="">
      {width > 0 ? (
        <div style={{ borderRadius: 12, overflow: "hidden", boxShadow: "0 8px 18px rgba(0,0,0,0.6)" }}>
          <PictureCanvas testId="table" width={width} height={picH} draw={drawTable} />
        </div>
      ) : null}
      {turns.length ? (
        <div className="flex flex-col gap-1.5" data-rummy-turns={turns.length}>
          <p style={TURNS_HEAD}>Your turns</p>
          {width > 0 ? <PictureCanvas testId="turns" width={width} height={128} draw={drawTurns} /> : null}
          <p style={TURNS_KEY}>
            <span style={{ ...KEY_DOT, background: "var(--jz-text-3)" }} />
            <span>from the stock</span>
            <span style={{ ...KEY_DOT, background: "var(--jz-pink, var(--jz-accent))" }} />
            <span>from the pile</span>
            <span>· gold: cards in melds</span>
          </p>
        </div>
      ) : null}
      <RevealNumbers
        testId="rummy"
        items={[
          { id: "melded", label: "Melded", value: `${run.melded}/${RUMMY_HAND}`, tone: run.out ? "gold" : "good" },
          { id: "turns", label: "Turns", value: run.turns },
          run.out
            ? { id: "out", label: "Out in", value: `${run.finishSeconds.toFixed(1)} s` }
            : { id: "left", label: "Left", value: `${final.leftoverPoints} pts` },
        ]}
      />
    </div>
  );
}

/** The plain reveal (outside the arcade reveal): the same run picture under one line. */
function RummyReveal({ puzzle: stored, myAnswer }: PuzzleRevealProps) {
  const deal = rummyDealOfPuzzle(stored);
  if (!deal) return null;
  const run = replayRummyRun(deal.seed, myAnswer ?? "", deal.rummyRev, deal.level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto" data-rummy-reveal="">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{rummyLine(run)}{run.out ? ` · ${run.melded} of ${RUMMY_HAND} melded` : ""} · same deal for everyone</p>
      <RummyRunPicture puzzle={stored} myAnswer={myAnswer ?? ""} />
    </div>
  );
}

/** Everything a PuzzleDefinition needs but key, category ("arcade", group Cards & Board) and generate. */
export const rummyPuzzleParts = {
  name: RUMMY_NAME,
  timeLimitMs: rummyTimeLimitMs(null, RUMMY_REV_PAR),
  revealMs: 6_000,
  /** Graded from the replayed run, so check() never passes a run on its own; the score is the server's. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Arrange your seven cards into sets and runs, then go out.",
    how: [
      { action: "Draw:", detail: "tap the stock or the top of the discard pile." },
      { action: "Discard:", detail: "tap a card in your hand." },
      { action: "A set is three or four of a rank;", detail: "a run is three or more of a suit in order (Ace low)." },
      { action: "When all seven sit in melds,", detail: "you go out. Everyone draws the same cards." },
    ],
    score: stdHelp(RUMMY_STD_SPEC_V2),
  } satisfies PuzzleInstructions,
  IntroExample: RummyIntroExample,
  Stage: RummyStage,
  Reveal: RummyReveal,
  RunPicture: RummyRunPicture,
  // Going out is the win; the clock (or a spent stock) is the one loss (outcomes.data.ts).
  roundEnd: arcadeRoundEnd<RummyState>({
    outcome: (s) => (s.ended === RUMMY_OUT ? { result: "win" } : { result: "loss", cause: "clock" }),
    finishMs: RUMMY_FINISH_MS,
    Box: RummyBox,
    line: rummyBoxLine,
  }),
};

export const rummyPuzzle: PuzzleDefinition = {
  key: "rummy",
  category: "arcade",
  ...rummyPuzzleParts,
  name: gameDisplayName("rummy"),
  // The intro example: generateRummy(0, null) written out (the first Normal bank deal).
  generate: () => ({ type: "rummy", seed: 0, rummyRev: RUMMY_REV_PAR, timeLimitMs: rummyTimeLimitMs(null, RUMMY_REV_PAR) }) satisfies RummyPuzzleData,
};

export { RummyStage, RummyReveal, RummyIntroExample, RummyRunPicture };
