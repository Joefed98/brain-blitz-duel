import { wrongMoveFlash } from "@/lib/fx/gameToolkit";
import { useGoalProgress, useLevelGoal } from "@/components/duel/GameFrame";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useRef, type CSSProperties } from "react";

import { GLYPH_COLOURS } from "@/components/duel/ShapeGlyph";
import { firePairWave } from "@/components/puzzles/pairMatchFx";
import { registerFxPreview } from "@/components/puzzles/speedFx";
import { decodePairFlips, encodePairFlips, replayPairs, sameCard } from "@/lib/duel/pairmatch";
import { useStageState } from "@/lib/duel/stageState";
import {
  PAIR_FLIP_MS,
  PAIR_TIME_MS,
  type PairCard,
  type PairPuzzleData,
} from "@/lib/duel/types";
import { PAIR_GOLD_WINDOW_MS, isGoldCard, joinPairGoldTime, pairDepthReplay, pairGoldTimed, pairUsesDepth, splitPairGoldTime } from "@/lib/duel/depth/matchmaker";
import { serverNow } from "@/lib/duel/clock";
import { pairGoldPoints, pairStandard } from "@/lib/duel/standard/attention";

import { HudPills } from "@/components/puzzles/HudPills";
import "@/polish-layout/polish-nov3-speedatt.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { pairSprite } from "@/components/puzzles/attention/attentionArt";
import { pairClear } from "@/lib/duel/attentionOverhaul";
import { leveled, pairCardsOf, pairFlipBackMs, pairGoldWindowMs, pairLevelCols, pairsOf } from "@/lib/duel/attentionLevels";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { RevealLegend, RevealStats } from "@/components/puzzles/attention/RevealParts";
import { attnSound } from "@/components/puzzles/attention/attentionFx";
import { gameFx } from "@/lib/fx/kit";
import { FxCountUp } from "@/components/fx/GameFx";

/**
 * pairRev 4 (the Attention overhaul): the card's symbol is a Blender-rendered enamel inlay with a champagne-gold rim,
 * in one of five colours a full step of lightness apart. Older boards keep their drawn symbols.
 */
function ClearFace({ card, size }: { card: PairCard; size: number }) {
  return <img src={pairSprite(card.shape, card.colour)} alt="" draggable={false} className="pairmatch-symbol pointer-events-none select-none" style={{ width: size, height: size }} />;
}

export function CardFace({ card, size, clear = false }: { card: PairCard; size: number; clear?: boolean }) {
  if (clear) return <ClearFace card={card} size={size} />;
  const fill = GLYPH_COLOURS[card.colour];
  const stroke = "var(--card-foreground, #0a0a0f)";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {card.shape === "circle" && (
        <circle cx="12" cy="12" r="10.2" fill={fill} stroke={stroke} strokeWidth={0.9} />
      )}
      {card.shape === "square" && (
        <rect x="2" y="2" width="20" height="20" rx="2.5" fill={fill} stroke={stroke} strokeWidth={0.9} />
      )}
      {card.shape === "triangle" && (
        <polygon points="12,1.6 22.8,21.5 1.2,21.5" fill={fill} stroke={stroke} strokeWidth={0.9} strokeLinejoin="round" />
      )}
      {card.shape === "star" && (
        <polygon
          points="12,1.2 15.2,8.7 23.4,9.4 17.1,14.9 19.1,23 12,18.6 4.9,23 6.9,14.9 0.6,9.4 8.8,8.7"
          fill={fill}
          stroke={stroke}
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

/** pairRev 4's board: five columns (30 cards in six rows). */
export const PAIR_CLEAR_COLS = 5;

/** A 6×5 board (or a small example board) of face-down cards. */
export function Board({
  cards,
  faceUp,
  matched,
  cols = 6,
  glyph = 34,
  onCard,
  compact = false,
  gold,
  clear = false,
}: {
  cards: PairCard[];
  faceUp: Set<number>;
  matched: Set<number>;
  cols?: number;
  glyph?: number;
  onCard?: ((index: number, card?: Element | null) => void) | undefined;
  compact?: boolean;
  /** pairRev 1: the gold pair's face; its cards show gold foil once turned over. */
  gold?: PairCard | undefined;
  /** pairRev 4: the rendered symbols on the clear palette. */
  clear?: boolean;
}) {
  return (
    <div
      className={`grid w-full ${compact ? "gap-1" : "gap-2"}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {cards.map((card, index) => {
        const open = faceUp.has(index) || matched.has(index);
        const golden = !!gold && sameCard(gold, card);
        return (
          <button
            key={index}
            type="button"
            data-pair-card=""
            aria-label={open ? `${golden ? "gold " : ""}${card.colour} ${card.shape}` : "Face-down card"}
            onPointerDown={onCard ? (event) => onCard(index, event.currentTarget) : undefined}
            className="pairmatch-card relative aspect-square rounded-lg border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent]"
          >
            {/* Two-sided card turned in 3D over the same PAIR_FLIP_MS as before (display only). */}
            <span
              className={`pairmatch-flipper ${open ? "is-open" : ""}`}
              style={{ transitionDuration: `${PAIR_FLIP_MS}ms` }}
              aria-hidden="true"
            >
              <span className="pairmatch-face pairmatch-card-back rounded-lg border-2 border-border" />
              <span
                data-pair-gold={golden && open ? "" : undefined}
                className={`pairmatch-face pairmatch-face-front flex items-center justify-center rounded-lg border-2 ${
                  matched.has(index) ? "is-matched border-primary bg-primary/10" : "border-border bg-card"
                }${golden && open ? " is-gold" : ""}`}
              >
                {open ? <CardFace card={card} size={glyph} clear={clear} /> : null}
                {golden && open ? <span className="pairmatch-gold-tag" aria-hidden="true">★</span> : null}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const EXAMPLE_CARDS: PairCard[] = [
  { shape: "circle", colour: "RED" },
  { shape: "square", colour: "BLUE" },
  { shape: "circle", colour: "RED" },
  { shape: "triangle", colour: "GREEN" },
];

/** Fixed intro example — a 2×2 with one pair already matched. */
function IntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div style={{ width: 132 }}>
        <Board
          cards={EXAMPLE_CARDS}
          faceUp={new Set()}
          matched={new Set([0, 2])}
          cols={2}
          glyph={40}
          compact
          clear
          gold={EXAMPLE_CARDS[0]}
        />
      </div>
      <p className="text-center text-xs text-muted-foreground">Match all fifteen pairs. Tap another card to skip a miss’s wait.</p>
    </div>
  );
}

function Stage({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey = "pairmatch",
}: PuzzleStageProps) {
  const data: PairPuzzleData | null = puzzle.type === "pairmatch" ? puzzle : null;
  const [flips, setFlips] = useStageState<number[]>(stateKey, "pairFlips", () => []);
  const [open, setOpen] = useStageState<number[]>(stateKey, "pairOpen", () => []);
  // pairRev 2: the round-clock ms the gold pair was matched (sent with the flips; the server holds it to receipt).
  const [goldMs, setGoldMs] = useStageState<number | null>(stateKey, "pairGoldMs", () => null);
  const submitted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  // Matches in a row since the last miss (the climbing tone; display only, the server walks its own streak).
  const streak = useRef(0);
  useEffect(() => registerFxPreview("pairmatch", () => firePairWave(boardRef.current, 6)), []);

  const replay = data ? replayPairs(data.cards, flips, pairsOf(data)) : null;
  const matched = new Set(replay?.matched ?? []);
  // pairRev 1 (Depth to 200): the streak multiplier and the gold pair, walked from the same flips as the server.
  const depth = data && pairUsesDepth(data) ? pairDepthReplay(data, flips, goldMs) : null;
  const timedGold = pairGoldTimed(data);
  // D3 (levelRev 2's Expert): the level's own gold window; the standard's 30 s everywhere else.
  const goldWindowMs = pairGoldWindowMs(data) ?? PAIR_GOLD_WINDOW_MS;
  // The scoring standard (pairRev 3): the streak is the run of matches (no multiplier) and the gold pair is worth 15.
  const standard = pairStandard(data);
  const encode = (list: number[], gold: number | null) => (timedGold ? joinPairGoldTime(encodePairFlips(list), gold) : encodePairFlips(list));

  useEffect(() => {
    onDraftAnswer?.(timedGold ? joinPairGoldTime(encodePairFlips(flips), goldMs) : encodePairFlips(flips));
  }, [flips, goldMs, timedGold, onDraftAnswer]);

  useEffect(() => () => (timer.current ? clearTimeout(timer.current) : undefined), []);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (now < phaseStartedAt + puzzleTimeLimitMs(data) - 400) return;
    submitted.current = true;
    onSubmit(timedGold ? joinPairGoldTime(encodePairFlips(flips), goldMs) : encodePairFlips(flips));
  }, [now, phaseStartedAt, locked, data, flips, goldMs, timedGold, onSubmit]);

  // Polish batch S: the pairs count goes to the frame's goal line on a live round; the line above the
  // dock keeps the flips (display only).
  const total = pairsOf(data);
  // A level's board (stage 3): the goal line says its own count of pairs.
  useLevelGoal("pairmatch", data && leveled(data) ? `Find all ${total} pairs` : null);
  const framed = useGoalProgress({ done: replay?.pairs ?? 0, total, text: `${replay?.pairs ?? 0} of ${total} pairs` });

  if (!data || !replay) return null;

  const clear = pairClear(data);
  const levelCols = pairLevelCols(data);
  const cols = levelCols ?? (clear ? PAIR_CLEAR_COLS : 6);
  const tap = (index: number, card?: Element | null) => {
    if (locked || submitted.current) return;
    if (matched.has(index)) return;
    // pairRev 4: a third card while a miss shows turns the miss back at once and starts a new try with this card.
    const showing = open.length >= 2 && clear ? [] : open;
    if (showing !== open && timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (showing.includes(index)) return;
    if (showing.length >= 2) return;
    const nextFlips = [...flips, index];
    const nextOpen = [...showing, index];
    setFlips(nextFlips);
    setOpen(nextOpen);
    // The Attention overhaul (stage 2): every turn a quiet card flick.
    attnSound("pairmatch.flip", { volume: 0.45 });
    if (nextOpen.length < 2) return;

    const [first, second] = nextOpen as [number, number];
    const cardEl = (i: number) => boardRef.current?.querySelectorAll("[data-pair-card]")[i] ?? null;
    let nextGoldMs = goldMs;
    if (sameCard(data.cards[first], data.cards[second])) {
      if (timedGold && nextGoldMs === null && isGoldCard(data, data.cards[second])) {
        nextGoldMs = Math.max(0, Math.round(serverNow() - phaseStartedAt));
        setGoldMs(nextGoldMs);
      }
      // A match: both cards lift and lock face up with a chime; from the second match in a row the kit's combo tone
      // climbs a step with each; the gold pair has its own shimmer.
      streak.current += 1;
      const gold = pairUsesDepth(data) && !!data.gold && isGoldCard(data, data.cards[second]);
      if (gold) attnSound("pairmatch.gold");
      else if (streak.current < 2) attnSound("pairmatch.match");
      gameFx("combo", cardEl(first), { count: 1, silent: true });
      gameFx("combo", cardEl(second), { count: Math.max(1, streak.current - 1), silent: gold || streak.current < 2 });
      if (gold) gameFx("win", cardEl(second), { silent: true, noHaptic: true });
      setOpen([]);
      if (replayPairs(data.cards, nextFlips, pairsOf(data)).solved) {
        submitted.current = true;
        // Finish effect fires synchronously, then the flips are submitted exactly as before.
        firePairWave(boardRef.current, 6);
        onSubmit(encode(nextFlips, nextGoldMs));
      }
      return;
    }
    // A miss: one soft wrong on the card just turned, then both flip back (a third card skips the wait on pairRev 4).
    streak.current = 0;
    attnSound("pairmatch.miss", { volume: 0.5 });
    // The shared wrong-move shake and red outline on that card only, silent (pairmatch.miss above is the one sound).
    wrongMoveFlash(card ?? null, false);
    timer.current = setTimeout(() => setOpen([]), pairFlipBackMs(data));
  };

  return (
    <div data-polish="pairmatch" data-stage-column="3" className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
      {/* Puzzle polish (3 Nov 2026): the status as separate pills ("Flips 23", "Streak 0", "Gold 12s"), not one line. */}
      <div data-game-controls="status" className="pairmatch-hud flex w-full shrink-0 justify-center">
      <HudPills
        testId="pairmatch"
        items={[
          !framed && { id: "pairs", label: "Pairs", value: `${replay.pairs} / ${total}`, tone: "gold" },
          { id: "flips", label: "Flips", value: replay.flips },
          depth && {
            id: "streak",
            label: "Streak",
            value: (
              <span key={depth.multiplier} data-pair-streak={depth.multiplier} className={`pairmatch-streak ${depth.multiplier >= 2 ? "is-live animate-scale-in" : ""}`}>
                {standard ? depth.streak : `×${depth.multiplier}`}
              </span>
            ),
            ...(depth.multiplier >= 2 ? { tone: "gold" as const } : {}),
          },
          depth && depth.goldTry !== null && {
            id: "gold",
            label: "Gold",
            value: <span data-pair-gold-found="" className="pairmatch-gold-found">+{standard ? pairGoldPoints(depth.goldTry, depth.goldMs, goldWindowMs) : depth.goldBonus}</span>,
            tone: "gold",
          },
          // pairRev 2: the gold pair's window, counting down (display only).
          depth && depth.goldTry === null && timedGold && now - phaseStartedAt < goldWindowMs && {
            id: "gold",
            label: "Gold",
            value: <span data-pair-gold-window="">{Math.max(0, Math.ceil((goldWindowMs - (now - phaseStartedAt)) / 1000))}s</span>,
          },
        ]}
      />
      </div>
      {/* pairRev 4: five columns, so each card is a third bigger and the board grows downwards into the free space. */}
      {/* A level's board (stage 3): its own columns, growing downwards; it narrows so every row fits a short phone. */}
      <div
        ref={boardRef}
        data-game-arena="fixed"
        data-pair-clear={clear ? "" : undefined}
        data-pair-cols={cols}
        className={clear ? "pairmatch-board-clear w-full" : "w-full max-w-[340px]"}
        style={levelCols ? ({ "--pair-shape": `${cols} / ${Math.ceil(data.cards.length / cols)}` } as CSSProperties) : undefined}
      >
        <Board
          cards={data.cards}
          faceUp={new Set(open)}
          matched={matched}
          cols={cols}
          glyph={clear ? 50 : 36}
          compact
          clear={clear}
          gold={depth ? data.gold : undefined}
          onCard={open.length >= 2 && !clear ? undefined : tap}
        />
      </div>
    </div>
  );
}

/** Stage 12's shared finish: the pairs matched ("6 of 15 pairs"), from the reveal's own replay. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "pairmatch") return null;
  const replay = replayPairs(puzzle.cards, decodePairFlips(answer, pairCardsOf(puzzle)), pairsOf(puzzle));
  return count(replay.pairs, pairsOf(puzzle), "pairs");
}

function Reveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "pairmatch") return null;
  const replay = replayPairs(puzzle.cards, decodePairFlips(myAnswer ?? "", pairCardsOf(puzzle)), pairsOf(puzzle));
  const depth = pairUsesDepth(puzzle) ? pairDepthReplay(puzzle, decodePairFlips(myAnswer ?? "", pairCardsOf(puzzle)), splitPairGoldTime(myAnswer).goldMs) : null;
  const elapsed =
    myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;
  // The scoring standard (pairRev 3): the streak and gold points as the server stored them (none shown before they arrive).
  const stored = (key: string) => (typeof myExtra?.[key] === "number" ? `, +${myExtra[key] as number}` : "");
  const everything = new Set(Array.from({ length: puzzle.cards.length }, (_, index) => index));

  const matched = new Set(replay.matched);
  const clear = pairClear(puzzle);
  const goldText = depth ? (depth.goldTry !== null && depth.goldMs !== null ? `${(depth.goldMs / 1000).toFixed(1)} s` : depth.goldTry !== null ? `Try ${depth.goldTry}` : "–") : null;
  // The Attention overhaul's reveal (15 Nov 2026): the whole board face up and large, the pairs you matched bright with a
  // gold edge and the ones you didn't dimmed, then the numbers that explain the score as tiles.
  return (
    <div className="attn-rv min-h-0 flex-1" data-attn-reveal="pairmatch">
      <div className={`pairmatch-reveal-board w-full shrink-0 ${clear ? "max-w-[360px]" : "max-w-[320px]"}`} data-pair-reveal-board="">
        <Board cards={puzzle.cards} faceUp={everything} matched={matched} glyph={clear ? 40 : 28} cols={pairLevelCols(puzzle) ?? (clear ? PAIR_CLEAR_COLS : 6)} clear={clear} compact gold={depth ? puzzle.gold : undefined} />
      </div>
      <RevealLegend
        items={[
          { mark: "found", label: "You matched" },
          { mark: "dim", label: "Not matched" },
        ]}
      />
      <RevealStats
        game="pairmatch"
        items={[
          { id: "pairs", label: "Pairs", value: <><FxCountUp value={replay.pairs} silent /> of {pairsOf(puzzle)}</>, tone: replay.solved ? "good" : undefined },
          { id: "flips", label: "Flips", value: replay.flips },
          depth ? { id: "streak", label: "Best streak", minLabelPx: 11, value: <FxCountUp value={depth.bestStreak} /> } : null,
          depth ? { id: "gold", label: "Gold", value: goldText, tone: depth.goldTry !== null ? "good" : undefined } : null,
        ]}
      />
      {depth ? (
        <p data-pair-reveal-bonus="" className="text-center text-sm font-semibold text-muted-foreground">
          {pairStandard(puzzle)
            ? `Gold pair ${depth.goldTry !== null && depth.goldMs !== null ? `matched at ${(depth.goldMs / 1000).toFixed(1)} s${stored("goldPoints")}` : "not found"}${typeof myExtra?.["streakPoints"] === "number" && (myExtra["streakPoints"] as number) > 0 ? ` · streak +${myExtra["streakPoints"] as number}` : ""}`
            : `Streak bonus +${depth.streakBonus} · gold ${depth.goldTry !== null ? `+${depth.goldBonus}` : "not found"}`}
          {elapsed !== null && myCorrect ? ` · finished in ${elapsed.toFixed(1)} s` : ""}
        </p>
      ) : null}
    </div>
  );
}

/** The board is dealt once on the server; the flip list is replayed there too. */
export const pairMatchPuzzle: PuzzleDefinition = {
  key: "pairmatch",
  name: gameDisplayName("pairmatch"),
  category: "attention",
  timeLimitMs: PAIR_TIME_MS,
  revealMs: 5_000,
  generate: () => ({ type: "pairmatch", cards: [] }) satisfies PairPuzzleData,
  check: () => false,
  revealHeading: "The board",
  IntroExample,
  Stage,
  Reveal,
  achieved,
};
