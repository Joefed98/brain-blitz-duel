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
  rummyCardName,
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
import { drawRealCard, drawTableFelt, onRealArtLoad } from "@/lib/arcade/cards/realArt.renderer";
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

/** One viewport-sized bitmap, even for a long history. The signed faces use the font. Only old rounds use the atlas. */
function PictureCanvas({ width, height, draw, signed, testId, viewport }: {
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, offset: number) => void;
  signed: boolean;
  testId: "table" | "turns";
  viewport?: React.RefObject<HTMLDivElement | null>;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx || width <= 0) return;
    const scroll = viewport?.current;
    const ratio = canvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(height * ratio);
    let active = true;
    const paint = () => {
      if (!active) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      draw(ctx, scroll?.scrollLeft ?? 0);
    };
    paint();
    if (document.fonts?.status === "loading") void document.fonts.ready.then(paint);
    const off = signed ? null : onRealArtLoad(testId === "table" ? ["cards", "felt"] : ["cards"], paint);
    scroll?.addEventListener("scroll", paint, { passive: true });
    return () => {
      active = false;
      off?.();
      scroll?.removeEventListener("scroll", paint);
    };
  }, [width, height, draw, signed, testId, viewport]);
  return (
    <canvas
      ref={ref}
      data-rummy-picture={testId}
      aria-hidden="true"
      style={{ width, height, display: "block", position: viewport ? "sticky" : undefined, left: 0 }}
    />
  );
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

/** Keep room for the longest group name and the shadow of the cards at the two ends. */
const GROUP_GAP = 12;
const spreadWidth = (cw: number, m: number[]) => Math.max(84, cw + (m.length - 1) * cw * 0.5);
const looseWidth = (cw: number, loose: number[]) => (loose.length ? cw + (loose.length - 1) * cw * 0.62 : 0);

function finalTableWidth(cw: number, melds: number[][], loose: number[]): number {
  const groups = melds.length + (loose.length ? 1 : 0);
  return melds.reduce((a, m) => a + spreadWidth(cw, m), 0) + looseWidth(cw, loose) + Math.max(0, groups - 1) * GROUP_GAP;
}

/** The deck a picture is drawn with: the signed one (rummyRev 2, 24 Dec 2026) or the one its round was played with. */
const cardPainter =
  (signed: boolean) =>
  (ctx: CanvasRenderingContext2D, card: number, x: number, y: number, w: number, h: number, dim = 0): void =>
    signed ? drawSignedCard(ctx, card, x, y, w, h, { dim, index: 0.26 }) : drawRealCard(ctx, card, x, y, w, h, { dim });

/** The final table on a small felt. The figures below the strip give the total left in hand. */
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
  const looseStep = cw * 0.62;
  let x = Math.round((w - finalTableWidth(cw, melds, loose)) / 2);
  const cardY = 34;
  const label = (text: string, centre: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.font = `800 13px ${PIC_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, centre, 24);
  };
  for (const m of melds) {
    const mw = spreadWidth(cw, m);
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
    const tag = rummyMeldTag(m).replace(/^SET · (.+)/, (_, rank: string) => `Set · ${rank.toLowerCase()}`).replace(/^RUN/, "Run");
    label(tag, x + mw / 2, "#FFE7A6");
    ctx.restore();
    m.forEach((card, k) => paint(ctx, card, cx + k * step, cardY, cw, ch));
    x += mw + GROUP_GAP;
  }
  loose.forEach((card, k) => paint(ctx, card, x + k * looseStep, cardY, cw, ch, 0.45));
  if (loose.length) label("Left", x + looseWidth(cw, loose) / 2, "#FFACB8");
}

const TURN_H = 138;
// Fit a whole number of faces at either end of the scroll, so the first and last numbers are always readable.
function turnWidth(width: number, n: number): number {
  const visible = Math.max(1, Math.min(n, Math.floor(width / 42)));
  return Math.min(56, width / visible);
}

/** The turns strip: each turn's thrown card, where the draw came from, and a gold bar for the cards in melds after it. */
function drawTurnStrip(ctx: CanvasRenderingContext2D, w: number, offset: number, turns: readonly RummyTurn[], signed: boolean): void {
  const paint = cardPainter(signed);
  const pitch = turnWidth(w, turns.length);
  const tw = pitch - 6;
  const cw = Math.min(tw, 40);
  const ch = cw / CARD_FACE_ASPECT;
  const span = Math.round(turns.length * pitch);
  const start = Math.max(0, (w - span) / 2) - Math.max(0, Math.min(offset, span - w));
  const first = Math.max(0, Math.floor((1 - start) / pitch));
  const last = Math.min(turns.length, Math.ceil((w - start - 1) / pitch));
  for (let i = first; i < last; i++) {
    const [from, threw, melded] = turns[i]!;
    const x = start + i * pitch + 3;
    const out = melded === RUMMY_HAND;
    // The whole bar stays visible below the face, including the difference between six cards and seven.
    const barY = 64;
    const barH = 40;
    ctx.save();
    roundRect(ctx, x, barY, tw, barH, 4);
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.clip();
    const fill = Math.round((melded / RUMMY_HAND) * barH);
    const gold = ctx.createLinearGradient(0, barY + barH - fill, 0, barY + barH);
    gold.addColorStop(0, GOLD);
    gold.addColorStop(1, "#A8843E");
    ctx.fillStyle = gold;
    ctx.fillRect(x, barY + barH - fill, tw, fill);
    ctx.restore();
    if (out) {
      ctx.save();
      roundRect(ctx, x, barY, tw, barH, 4);
      ctx.strokeStyle = GOLD;
      ctx.shadowColor = "rgba(255,205,90,0.7)";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
    // The card thrown that turn, standing on the bar.
    paint(ctx, threw, x + (tw - cw) / 2, barY - ch - 4, cw, ch);
    // Where the draw came from: grey the stock, pink the discard pile.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + tw / 2, 113, 4, 0, Math.PI * 2);
    ctx.fillStyle = from === RUMMY_FROM_DISCARD ? "#FF7FA8" : "#8F9BBF";
    if (from === RUMMY_FROM_DISCARD) {
      ctx.shadowColor = "rgba(255,92,147,0.7)";
      ctx.shadowBlur = 6;
    }
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#B5C6DD";
    ctx.font = `700 13px ${PIC_FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    const centre = x + tw / 2;
    if (centre >= tw / 2 && centre <= w - tw / 2) ctx.fillText(String(i + 1), centre, TURN_H - 5);
  }
}

const TURNS_HEAD = { font: "var(--jz-type-label)", color: "var(--jz-text-2)" } as const;
const TURNS_KEY = { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", font: "var(--jz-type-caption)", color: "var(--jz-text-3)" } as const;
const KEY_DOT = { width: 8, height: 8, borderRadius: "50%", flex: "none", display: "inline-block" } as const;

/** The arcade reveal's run picture: your final table (spreads tagged), your turns as a strip, and three numbers. */
function RummyRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const deal = rummyDealOfPuzzle(puzzle);
  const run = useMemo(() => (deal ? replayRummyRun(deal.seed, myAnswer ?? "", deal.rummyRev, deal.level) : null), [deal, myAnswer]);
  const signed = (deal?.rummyRev ?? 0) >= RUMMY_REV_PAR;
  const [box, width] = useBoxWidth();
  const viewport = useRef<HTMLDivElement | null>(null);
  const final = useMemo(() => {
    if (!run) return null;
    const hand = run.out ? run.state.hand : run.state.rest;
    return rummyArrange(hand);
  }, [run]);
  const tall = typeof window !== "undefined" && window.innerHeight > 700;
  // The gallery's card: 58 wide on a tall screen, 44 on a short one, smaller only when the spreads would not fit.
  let cw = tall ? 58 : 44;
  while (final && cw > 30 && finalTableWidth(cw, final.melds, final.leftover) > width - 16) cw -= 2;
  const picH = Math.round(cw / CARD_FACE_ASPECT) + 48;
  const drawTable = useMemo(() => (ctx: CanvasRenderingContext2D) => final && drawFinalTable(ctx, width, picH, cw, final.melds, final.leftover, signed), [final, width, picH, cw, signed]);
  const turns = run?.turnLog ?? [];
  const historyWidth = Math.round(turnWidth(width, turns.length) * turns.length);
  const drawTurns = useMemo(() => (ctx: CanvasRenderingContext2D, x: number) => drawTurnStrip(ctx, width, x, turns, signed), [width, turns, signed]);
  if (!run || !final) return null;
  return (
    <div ref={box} className="flex w-full min-w-0 flex-col gap-3" data-rummy-run-picture="">
      {width > 0 ? (
        <div style={{ borderRadius: 12, overflow: "hidden", boxShadow: "0 8px 18px rgba(0,0,0,0.6)" }}>
          <PictureCanvas testId="table" signed={signed} width={width} height={picH} draw={drawTable} />
        </div>
      ) : null}
      {turns.length ? (
        <div className="flex flex-col gap-1.5" data-rummy-turns={turns.length}>
          <p className="flex items-center justify-between" style={TURNS_HEAD}>
            Your turns
            {historyWidth > width ? <span aria-hidden="true" style={{ font: "var(--jz-type-caption)" }}>↔ {turns.length}</span> : null}
          </p>
          {width > 0 ? (
            <div
              ref={viewport}
              data-scroll-x=""
              className="w-full overflow-x-auto"
              role="region"
              aria-label="Your turns"
              tabIndex={historyWidth > width ? 0 : undefined}
            >
              <div style={{ width: Math.max(width, historyWidth) }}>
                <PictureCanvas testId="turns" signed={signed} viewport={viewport} width={width} height={TURN_H} draw={drawTurns} />
              </div>
              <ol className="sr-only">
                {turns.map(([from, card, count], i) => (
                  <li key={i}>
                    Turn {i + 1}, drew from the {from === RUMMY_FROM_DISCARD ? "pile" : "stock"}, discarded {rummyCardName(card)}, {count} in melds.
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          <p style={TURNS_KEY}>
            <span className="inline-flex items-center gap-1"><span style={{ ...KEY_DOT, background: "var(--jz-text-3)" }} />Stock</span>
            <span className="inline-flex items-center gap-1"><span style={{ ...KEY_DOT, background: "var(--jz-pink, var(--jz-accent))" }} />Pile</span>
            <span className="inline-flex items-center gap-1"><span style={{ ...KEY_DOT, borderRadius: 2, background: GOLD }} />Cards in melds</span>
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
            : { id: "left", label: "Left", value: `${final.leftoverPoints} ${final.leftoverPoints === 1 ? "pt" : "pts"}` },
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
