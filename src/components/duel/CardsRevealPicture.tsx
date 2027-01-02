/**
 * The Cards & Board overhaul's answer reveal picture (15 Nov 2026, Joe's brief; display only): for Free Cell, Mahjong
 * Solitaire, Summit, Five Hands and Thirteen, the reveal shows the run's final table large (the game's own art, cropped
 * to the play area: no HUD row, no buttons), a row of key numbers that explain the score in short plain labels, and
 * one visual summary of the run (Summit's best run as a ladder, Mahjong's pairs as a bar, Thirteen's pairs as pips,
 * Five Hands' score sum, Free Cell's moves against par). Everything comes from the server-side replay of the stored
 * run (the same replay that scored it), never from the phone's own state.
 */
import { useEffect, useMemo, useRef } from "react";

import { useFitPicture } from "@/components/duel/fitPicture";
import { canvasRatio } from "@/lib/battery";
import { FxCountUp } from "@/components/fx/GameFx";
import { replayFiveHandsRun, replayFreecellRun, replayPyramidRun, replayTripeaksRun } from "@/lib/duel/cards";
import { replayMahjongRun } from "@/lib/duel/mahjong";
import type { PuzzleData } from "@/lib/duel/types";
import { drawFreecell, fcColStep, FC_BTN_ROW_Y, FC_COL_H, FC_COL_Y, FC_WORLD_W } from "@/lib/arcade/cards/freecell.renderer";
import { fcSignedLayout } from "@/lib/arcade/cards/freecellSigned.renderer";
import { SIGNED_W } from "@/lib/arcade/cards/signedDeck.renderer";
import { fcCardsOf, isFcCosts } from "@/lib/arcade/cards/freecell";
import { levelOfPuzzle } from "@/lib/levels/levels";
import { isSummitPark, TP_REV_PLAN } from "@/lib/arcade/cards/tripeaks";
import { drawTripeaks, TP_PILE_H, TP_PILE_Y, TP_WORLD_W } from "@/lib/arcade/cards/tripeaks.renderer";
import { drawPyramid, PY_PILE_H, PY_PILE_Y, PY_WORLD_W } from "@/lib/arcade/cards/pyramid.renderer";
import { pyCardsOf, pyPairsFullOf } from "@/lib/arcade/cards/pyramid";
import { isFhDraft } from "@/lib/arcade/cards/fiveHandsDraft";
import { drawFiveHands, FH_DISCARD_H, FH_DISCARD_Y, FH_WORLD_W, fhPointsShown } from "@/lib/arcade/cards/fiveHands.renderer";
import { fhLevelRulesOf, fhMultText, fhPickedHand, fhTotals } from "@/lib/arcade/cards/fiveHands";
import { drawMahjong } from "@/lib/arcade/mahjong.renderer";
import { mahjongBridgesLeft, MAHJONG_HUD_H, MAHJONG_PAIRS, MAHJONG_WORLD_H, MAHJONG_WORLD_W } from "@/lib/arcade/mahjong";

/** The games this picture serves. */
export const CARDS_REVEAL_TYPES: ReadonlySet<string> = new Set(["freecell", "mahjong", "tripeaks", "fivehands", "pyramid"]);

interface Fact {
  label: string;
  value: string;
  /** Lit: the part reached its best. */
  best?: boolean;
}

interface Picture {
  worldW: number;
  top: number;
  bottom: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
  facts: Fact[];
  /** The visual summary: a labelled row of filled / empty marks, or a sum. */
  marks?: { label: string; filled: number; of: number };
  sum?: string | undefined;
  /** The number the sum lands on (counted up by the effects kit). */
  sumTo?: number | undefined;
}

const seedOf = (p: PuzzleData): number => ("seed" in p ? Number(p.seed) : 1);

/**
 * A cleared table (4 Dec 2026, the arcade finishes audit: Summit's and Thirteen's pictures were an empty felt after a
 * clear): the table as it was dealt, dimmed, under a gold plaque naming the clear, centred on the play area (y `cy`).
 */
function drawClearedTable(ctx: CanvasRenderingContext2D, worldW: number, cy: number, line: string, drawDealt: (c: CanvasRenderingContext2D) => void): void {
  ctx.save();
  ctx.globalAlpha = 0.45;
  drawDealt(ctx);
  ctx.restore();
  ctx.save();
  ctx.font = "900 30px Archivo, system-ui, sans-serif";
  const w = Math.min(worldW - 40, ctx.measureText(line).width + 56);
  const x = (worldW - w) / 2;
  const g = ctx.createLinearGradient(0, cy - 30, 0, cy + 30);
  g.addColorStop(0, "#FFE7A0");
  g.addColorStop(0.5, "#F2C75C");
  g.addColorStop(1, "#C9962E");
  ctx.shadowColor = "rgba(242,199,92,0.55)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, cy - 30, w, 60, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1A1405";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line, worldW / 2, cy + 1, w - 24);
  ctx.restore();
}
const secs = (s: number) => `${s.toFixed(1)} s`;

/** Works the picture out from the stored run (null for another game or an empty run). */
export function cardsRevealPicture(puzzle: PuzzleData, answer: string): Picture | null {
  if (!answer) return null;
  const seed = seedOf(puzzle);
  switch (puzzle.type) {
    case "freecell": {
      const r = replayFreecellRun(seed, answer, puzzle.freecellRev, levelOfPuzzle(puzzle));
      const s = r.state;
      const all = fcCardsOf(s);
      const longest = Math.max(1, ...s.cols.map((c) => c.length));
      const signed = isFcCosts(s.rev) ? fcSignedLayout(s, SIGNED_REVEAL_H, 1) : null;
      const bottom = signed ? signed.top + (longest - 1) * signed.signed!.step + signed.h + 10 : Math.min(FC_BTN_ROW_Y - 4, FC_COL_Y + (longest - 1) * fcColStep(longest) + FC_COL_H + 10);
      return {
        worldW: signed ? SIGNED_W : FC_WORLD_W,
        top: signed ? 11 : 38,
        bottom,
        draw: (ctx) => drawFreecell(ctx, s, signed ? { width: SIGNED_W, height: SIGNED_REVEAL_H } : { width: FC_WORLD_W, height: 772 }),
        facts: [
          { label: "Home", value: `${r.home}/${all}`, best: r.finished },
          { label: "Moves", value: `${r.moves} (par ${r.par})`, best: r.finished && r.moves <= r.par },
          r.finished ? { label: "Time", value: secs(r.finishSeconds) } : isFcCosts(puzzle.freecellRev) ? { label: "Left", value: `${all - r.home}` } : { label: "Sorted", value: `${r.sorted}` },
        ],
        marks: { label: "Cards home", filled: r.home, of: all },
      };
    }
    case "tripeaks": {
      const r = replayTripeaksRun(seed, answer, puzzle.tripeaksRev, levelOfPuzzle(puzzle));
      const s = r.state;
      return {
        // tripeaksRev 8 on its signed table; a clear shows the finish's three mountains.
        ...(isSummitPark(puzzle.tripeaksRev)
          ? { worldW: SIGNED_W, top: 6, bottom: SIGNED_REVEAL_H, draw: (ctx: CanvasRenderingContext2D) => drawTripeaks(ctx, s, { width: SIGNED_W, height: SIGNED_REVEAL_H }) }
          : {
              worldW: TP_WORLD_W,
              top: 38,
              bottom: TP_PILE_Y + TP_PILE_H + 40,
              draw: r.finished
                ? (ctx: CanvasRenderingContext2D) => drawClearedTable(ctx, TP_WORLD_W, (38 + TP_PILE_Y) / 2, "ALL 28 CLEARED", (c) => drawTripeaks(c, replayTripeaksRun(seed, "", puzzle.tripeaksRev, levelOfPuzzle(puzzle)).state, { width: TP_WORLD_W, height: 772 }))
                : (ctx: CanvasRenderingContext2D) => drawTripeaks(ctx, s, { width: TP_WORLD_W, height: 772 }),
            }),
        facts: [
          { label: "Cleared", value: `${r.cleared}/28`, best: r.finished },
          isSummitPark(puzzle.tripeaksRev) ? { label: "Park", value: ["Not used", "Played", "Still parked"][r.parked ?? 0]! } : { label: "Peaks", value: `${r.peaks}/3`, best: r.peaks === 3 },
          (puzzle.tripeaksRev ?? 1) >= 2 ? { label: "Stock", value: `${r.stockTurns} (${puzzle.tripeaksRev === TP_REV_PLAN ? "target" : "par"} ${r.stockPar})`, best: r.finished && r.stockTurns <= r.stockPar } : { label: "Time", value: r.finished ? secs(r.finishSeconds) : "–" },
        ],
        marks: { label: `Best run ${r.bestRun}`, filled: Math.min(10, r.bestRun), of: 10 },
      };
    }
    case "pyramid": {
      const r = replayPyramidRun(seed, answer, puzzle.pyramidRev, levelOfPuzzle(puzzle));
      const s = r.state;
      return {
        worldW: PY_WORLD_W,
        top: 38,
        bottom: PY_PILE_Y + PY_PILE_H + 10,
        draw: r.finished
          ? (ctx) => drawClearedTable(ctx, PY_WORLD_W, (38 + PY_PILE_Y) / 2, "PYRAMID CLEARED", (c) => drawPyramid(c, replayPyramidRun(seed, "", puzzle.pyramidRev, levelOfPuzzle(puzzle)).state, { width: PY_WORLD_W, height: 772 }))
          : (ctx) => drawPyramid(ctx, s, { width: PY_WORLD_W, height: 772 }),
        facts: [
          { label: "Removed", value: `${r.removed}/${pyCardsOf(s)}`, best: r.finished },
          { label: "Kings", value: `${r.kings}` },
          r.finished ? { label: "Time", value: secs(r.finishSeconds) } : { label: "Undos", value: `${r.undos}` },
        ],
        marks: { label: "Pyramid pairs", filled: Math.min(pyPairsFullOf(s), r.ppPairs), of: pyPairsFullOf(s) },
      };
    }
    case "fivehands": {
      const r = replayFiveHandsRun(seed, answer, puzzle.fiveHandsRev, levelOfPuzzle(puzzle));
      const s = r.state;
      const rows = fhTotals(s.rows, s.rev);
      const picked = fhPickedHand(s);
      const v3 = (s.rev ?? 1) >= 3;
      return {
        // fiveHandsRev 5 on its signed table, its hands named on their rows.
        ...(isFhDraft(s)
          ? { worldW: SIGNED_W, top: 0, bottom: SIGNED_REVEAL_H - 40, draw: (ctx: CanvasRenderingContext2D) => drawFiveHands(ctx, s, { width: SIGNED_W, height: SIGNED_REVEAL_H }) }
          : { worldW: FH_WORLD_W, top: 38, bottom: FH_DISCARD_Y + FH_DISCARD_H + 6, draw: (ctx: CanvasRenderingContext2D) => drawFiveHands(ctx, s, { width: FH_WORLD_W, height: 772 }) }),
        facts: [
          { label: "Hands", value: `${rows.made}/5`, best: rows.made === 5 },
          { label: "Rows", value: `${rows.total}` },
          v3 ? { label: "Column", value: picked.column >= 0 ? `+${picked.points}` : "not picked" } : { label: "Points", value: `${rows.total}` },
        ],
        sum: isFhDraft(s) ? `${rows.total}${picked.column >= 0 ? ` + ${picked.points}` : ""} = ${rows.total + picked.points}${rows.total + picked.points > 200 && s.rev === 5 ? ", capped at 200" : s.rev === 6 ? " hand points" : ""}` : v3 ? `(${rows.total}${picked.column >= 0 ? ` + ${picked.points}` : ""}) × ${fhMultText(s)}${(s.hints ?? 0) && fhLevelRulesOf(s)?.hintCost ? ` − ${(s.hints ?? 0) * fhLevelRulesOf(s)!.hintCost}` : ""} = ${fhPointsShown(s)}` : undefined,
        sumTo: v3 && s.rev !== 6 ? fhPointsShown(s) : undefined,
      };
    }
    case "mahjong": {
      const r = replayMahjongRun(seed, answer, puzzle.mahjongRev, levelOfPuzzle(puzzle));
      return {
        ...(r.state.bridges
          ? { worldW: SIGNED_W, top: 4, bottom: SIGNED_REVEAL_H - 62, draw: (ctx: CanvasRenderingContext2D) => drawMahjong(ctx, r.state, { width: SIGNED_W, height: SIGNED_REVEAL_H }) }
          : { worldW: MAHJONG_WORLD_W, top: MAHJONG_HUD_H, bottom: MAHJONG_WORLD_H, draw: (ctx: CanvasRenderingContext2D) => drawMahjong(ctx, r.state, { width: MAHJONG_WORLD_W, height: MAHJONG_WORLD_H }) }),
        facts: [
          { label: "Pairs", value: `${r.pairs}/${r.state.face.length / 2}`, best: r.cleared },
          r.state.bridges
            ? { label: "Bridges", value: `${r.state.bridges.length - mahjongBridgesLeft(r.state)}/${r.state.bridges.length}`, best: mahjongBridgesLeft(r.state) === 0 }
            : { label: "Shuffles", value: `${r.shuffles}`, best: r.cleared && r.shuffles === 0 },
          r.cleared ? { label: "Time", value: secs(r.clearedSeconds) } : { label: "Tiles left", value: `${r.state.face.length - r.pairs * 2}` },
        ],
        marks: { label: "Pairs taken", filled: r.pairs, of: r.state.face.length / 2 },
      };
    }
    default:
      return null;
  }
}

/** The signed tables are drawn at a short phone's height, so the whole table shows in the reveal's frame without a scroll. */
const SIGNED_REVEAL_H = 640;

/** The reveal's own height round the picture: its header, the score row, the facts and the buttons. The whole table shows, down to the stock and the
 *  best run under it. Over 720 px the reveal's header stands further from its row (SHORT_REVEAL_QUERY), 32 px in all. */
const AROUND = "clamp(286px, (100dvh - 720px) * 99, 318px)";

/** The final table, cropped to the play area, filling the column's width. */
function TableCanvas({ picture }: { picture: Picture }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const h = picture.bottom - picture.top;
  // The marks and the sum under it stay on screen: a tall table narrows until they do.
  useFitPicture(ref, picture.worldW / h, picture);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const paint = () => {
      const w = canvas.clientWidth || 340;
      const k = w / picture.worldW;
      const ratio = canvasRatio();
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * k * ratio);
      ctx.setTransform(ratio * k, 0, 0, ratio * k, 0, -picture.top * ratio * k);
      picture.draw(ctx);
    };
    paint();
    // The real card art may still be loading: paint again once it has had a moment.
    const again = window.setTimeout(paint, 700);
    // The reveal template's stage (the polish plan's G7, 21 Nov 2026): the table takes the stage's width, repainted when
    // the stage's width changes (never on a frame).
    let last = canvas.clientWidth;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (canvas.clientWidth === last) return;
            last = canvas.clientWidth;
            paint();
          })
        : null;
    ro?.observe(canvas);
    return () => {
      window.clearTimeout(again);
      ro?.disconnect();
    };
  }, [picture, h]);
  return <canvas ref={ref} aria-hidden="true" data-cards-reveal-table="" className="mx-auto rounded-xl" style={{ aspectRatio: `${picture.worldW} / ${h}`, width: `min(100%, max(180px, calc((100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - ${AROUND}) * ${(picture.worldW / h).toFixed(4)})))` }} />;
}

export function CardsRevealPicture({ puzzle, answer }: { puzzle: PuzzleData; answer: string | null }) {
  const picture = useMemo(() => (answer ? cardsRevealPicture(puzzle, answer) : null), [puzzle, answer]);
  if (!picture) return null;
  return (
    <div data-cards-reveal={puzzle.type} className="flex w-full shrink-0 flex-col items-stretch gap-2 self-center">
      <div data-cards-reveal-facts="" className="flex w-full items-stretch justify-center gap-2">
        {picture.facts.map((f) => (
          <div key={f.label} data-fact={f.label} className={`flex min-w-0 flex-1 flex-col items-center rounded-xl px-2 py-1.5 ${f.best ? "bg-[var(--jz-gold)] text-[var(--jz-on-gold)]" : "bg-black/35 text-foreground"}`}>
            <span className="font-semibold opacity-80" style={{ fontSize: 13 }}>{f.label}</span>
            <span className="whitespace-nowrap jz-text-body font-extrabold tabular-nums">{f.value}</span>
          </div>
        ))}
      </div>
      <TableCanvas picture={picture} />
      {picture.marks ? (
        <div data-cards-reveal-marks="" aria-label={`${picture.marks.label}: ${picture.marks.filled} of ${picture.marks.of}`} className="flex w-full flex-col gap-1">
          <span className="jz-text-caption font-semibold text-foreground">{picture.marks.label}</span>
          <div className="flex w-full gap-[2px]">
            {Array.from({ length: picture.marks.of }, (_, i) => (
              <span key={i} className={`h-2.5 flex-1 rounded-sm ${i < picture.marks!.filled ? "bg-[var(--jz-gold)]" : "bg-white/15"}`} />
            ))}
          </div>
        </div>
      ) : null}
      {picture.sum ? (
        <p data-cards-reveal-sum="" className="text-center jz-text-body font-extrabold tabular-nums text-foreground">
          {/* The sum counts up to the score (the effects kit's count-up, silent: the reveal's score has its own). */}
          {picture.sumTo !== undefined ? (
            <>
              {picture.sum.slice(0, picture.sum.lastIndexOf("=") + 2)}
              <FxCountUp value={picture.sumTo} silent />
            </>
          ) : (
            picture.sum
          )}
        </p>
      ) : null}
    </div>
  );
}
