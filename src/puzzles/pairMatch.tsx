import { pairLine } from "@/components/puzzles/attention/signedLines";
import { wrongMoveFlash } from "@/lib/fx/gameToolkit";
import { useGoalProgress, useGoalText, useLevelGoal } from "@/components/duel/GameFrame";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { pairPreviewMs } from "@/lib/duel/attentionRedesign";
import { prefersReducedMotion } from "@/lib/motion";
import "@/polish-attention/attention-redesign.css";
import { LooksStage } from "@/components/puzzles/attention/LooksStage";
import { useLooksEnd } from "@/components/puzzles/attention/looksEnd";
import { revealWidth, shortScreen } from "@/components/puzzles/attention/revealSize";
import { clockLoss } from "@/components/puzzles/attention/clockLoss";
import { usePaintedSet, type PaintedKind } from "@/components/puzzles/attention/paintedSet";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { PairBox, showPairMedallion } from "./pairBox";
import { pairPictureSet, pairPicturesOf, pairPictureUrl } from "./pairPictures";
import { PAIR_FINISH_MS, PairStill, PairTable, type PairFace } from "./pairTable";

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
import { PAIR_ENAMEL } from "@/lib/duel/attentionPalette.data";
import { pairPlay } from "@/lib/duel/attentionPlay/matchmaker";
import { leveled, pairCardsOf, pairFlipBackMs, pairGoldWindowMs, pairLevelCols, pairsOf } from "@/lib/duel/attentionLevels";
import { puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { storedScoreParts } from "@/lib/duel/puzzleScoreRev";
import { RevealLegend, RevealStats } from "@/components/puzzles/attention/RevealParts";
import { attnSound, lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { gameFx } from "@/lib/fx/kit";
import { FxCountUp } from "@/components/fx/GameFx";

/**
 * pairRev 4 (the Attention overhaul): the card's symbol is a Blender-rendered enamel inlay with a champagne-gold rim,
 * in one of five colours a full step of lightness apart. Older boards keep their drawn symbols.
 */
function ClearFace({ card, size }: { card: PairCard; size: number }) {
  return <img src={pairSprite(card.shape, card.colour)} alt="" draggable={false} className="pairmatch-symbol pointer-events-none select-none" style={{ width: size, height: size }} />;
}

/** pairRev 6's four new card pictures, drawn plainly in the clear palette until they get rendered inlays. */
const PLAIN_FACES: Partial<Record<PairCard["shape"], string>> = {
  heart: "M12 21.5C5 16 1.8 12.4 1.8 8.2 1.8 5 4.2 2.8 7 2.8c2 0 3.8 1.1 5 3 1.2-1.9 3-3 5-3 2.8 0 5.2 2.2 5.2 5.4 0 4.2-3.2 7.8-10.2 13.3Z",
  moon: "M15.5 2.2A10 10 0 1 0 21.8 15.4 8.2 8.2 0 0 1 15.5 2.2Z",
  drop: "M12 1.6C15.8 7 19.6 11 19.6 15a7.6 7.4 0 0 1-15.2 0C4.4 11 8.2 7 12 1.6Z",
  cross: "M8.3 1.9h7.4v6.4h6.4v7.4h-6.4v6.4H8.3v-6.4H1.9V8.3h6.4Z",
};
function PlainFace({ card, size }: { card: PairCard; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="pairmatch-symbol pointer-events-none">
      <path d={PLAIN_FACES[card.shape]} fill={PAIR_ENAMEL[card.colour as keyof typeof PAIR_ENAMEL]} stroke="var(--jz-gold)" strokeWidth={1.2} strokeLinejoin="round" />
    </svg>
  );
}

export function CardFace({ card, size, clear = false }: { card: PairCard; size: number; clear?: boolean }) {
  if (clear) return card.shape in PLAIN_FACES ? <PlainFace card={card} size={size} /> : <ClearFace card={card} size={size} />;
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

/**
 * Card back A (the redesign, Joe's pick in #719): today's pink card and diamond lattice, lacquered, the pink ring at the
 * centre with the gold bolt inside. The lattice fills any card shape; the emblem keeps its proportions. Board art.
 */
const LATTICE_FILL = (
  <svg className="pairmatch-back-fill" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="pm-rose" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#D266AE" /> {/* design-lint-ignore: card back art */}
        <stop offset=".5" stopColor="#A33E85" /> {/* design-lint-ignore: card back art */}
        <stop offset="1" stopColor="#6A1D55" /> {/* design-lint-ignore: card back art */}
      </linearGradient>
      <pattern id="pm-lattice" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H14M0 0V14" stroke="#FFC4EC" strokeOpacity=".5" strokeWidth="1.3" />
        <path d="M0 1.2H14M1.2 0V14" stroke="#4A1038" strokeOpacity=".35" strokeWidth="1" />
      </pattern>
      <radialGradient id="pm-sheen" cx="28%" cy="12%" r="85%">
        <stop offset="0" stopColor="#fff" stopOpacity=".22" />
        <stop offset=".5" stopColor="#fff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="pm-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FBEDC4" />
        <stop offset=".5" stopColor="#E6C67E" />
        <stop offset="1" stopColor="#9C7634" />
      </linearGradient>
    </defs>
    <rect width="100" height="140" fill="url(#pm-rose)" />
    <rect width="100" height="140" fill="url(#pm-lattice)" />
    <rect x="5" y="5" width="90" height="130" rx="6" fill="none" stroke="#FFC4EC" strokeOpacity=".7" strokeWidth="1.5" />
    <rect width="100" height="140" fill="url(#pm-sheen)" />
  </svg>
);
const LATTICE_EMBLEM = (
  <svg className="pairmatch-back-emblem" viewBox="0 0 60 60" aria-hidden="true">
    <circle cx="30" cy="30" r="23" fill="#1A0820" stroke="#FF6BD6" strokeWidth="3" />
    <circle cx="30" cy="30" r="18" fill="none" stroke="#FF6BD6" strokeOpacity=".35" strokeWidth="1" />
    <path transform="translate(20 13) scale(.85)" d="M14 1 2 19h8l-3 14L22 13h-8l4-12z" fill="url(#pm-gold)" stroke="#5A3A10" strokeWidth=".6" />
  </svg>
);
function LatticeBack() {
  return (
    <>
      {LATTICE_FILL}
      {LATTICE_EMBLEM}
    </>
  );
}

/** The December 2026 cards' pictures, one a different card (pairPictures.ts), with the drawn symbol standing in. */
function pairFaces(cards: readonly PairCard[], kind: PaintedKind): PairFace[] {
  const pictures = pairPicturesOf(cards);
  return cards.map((card, i) => ({ picture: pictures[i]!, kind, drawn: <CardFace card={card} size={64} clear /> }));
}
/** Boards this phone played with the drawn symbols (the pictures came too late): their reveal shows the same symbols. */
const playedDrawn = new Set<string>();
const boardKey = (cards: readonly PairCard[]) => cards.map((c) => `${c.shape}-${c.colour}`).join();
function useRevealFaces(puzzle: PuzzleData): PaintedKind {
  const kind = usePaintedSet(pairPictureSet);
  return puzzle.type === "pairmatch" && playedDrawn.has(boardKey(puzzle.cards)) ? "drawn" : kind;
}
const medallionOf = (face: PairFace | undefined) => (face ? face.kind === "painted" ? <img src={pairPictureUrl(face.picture)} alt="" /> : face.drawn : null);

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
  lattice = false,
  cardSize,
  left,
  wave,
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
  /** pairRev 5 (the redesign): card back A (today's pink lattice and ring, the bolt inside) and the lit dark face. */
  lattice?: boolean;
  /** pairRev 5: each card's size (px), so the grid fills the play space down to the controls. */
  cardSize?: { w: number; h: number; gap: number } | undefined;
  /** The loss: the cards whose pairs were never matched, turned up together with a cyan edge. */
  left?: ReadonlySet<number> | undefined;
  /** The win: each card's delay in the wave of light (ms). */
  wave?: ReadonlyMap<number, number> | undefined;
}) {
  return (
    <div
      className={`grid ${cardSize ? "" : "w-full"} ${compact ? "gap-1" : "gap-2"}`}
      data-pair-lattice={lattice ? "" : undefined}
      style={
        cardSize
          ? { gridTemplateColumns: `repeat(${cols}, ${cardSize.w}px)`, gridAutoRows: `${cardSize.h}px`, gap: cardSize.gap }
          : { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }
      }
    >
      {cards.map((card, index) => {
        const open = faceUp.has(index) || matched.has(index);
        const golden = !!gold && sameCard(gold, card);
        return (
          <button
            key={index}
            type="button"
            data-pair-card=""
            data-pair-left={left?.has(index) ? "" : undefined}
            data-pair-wave={wave?.has(index) ? "" : undefined}
            style={wave?.has(index) ? ({ "--pair-wave-delay": `${wave.get(index)}ms` } as CSSProperties) : undefined}
            aria-label={open ? `${golden ? "gold " : ""}${card.colour} ${card.shape}` : "Face-down card"}
            onClick={
              onCard
                ? (event) => {
                    // Pointer presses already flipped on down. Native keyboard and assistive clicks have no pointer count.
                    if (event.detail === 0) onCard(index, event.currentTarget);
                  }
                : undefined
            }
            onPointerDown={onCard ? (event) => onCard(index, event.currentTarget) : undefined}
            className={`pairmatch-card relative ${cardSize ? "" : "aspect-square"} rounded-lg border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent]`}
          >
            {/* Two-sided card turned in 3D over the same PAIR_FLIP_MS as before (display only). */}
            <span
              className={`pairmatch-flipper ${open ? "is-open" : ""}`}
              style={{ transitionDuration: `${PAIR_FLIP_MS}ms` }}
              aria-hidden="true"
            >
              <span className="pairmatch-face pairmatch-card-back rounded-lg border-2 border-border">{lattice ? <LatticeBack /> : null}</span>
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

/** Fixed intro example: a 2×2 with one pair already matched. */
function IntroExample() {
  const kind = usePaintedSet(pairPictureSet);
  const faces = useMemo(() => (["strawberry", "cherry", "strawberry", "pineapple"] as const).map((picture, i): PairFace => ({ picture, kind, drawn: <CardFace card={EXAMPLE_CARDS[i]!} size={64} clear /> })), [kind]);
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <PairStill cols={2} faces={faces} found={EXAMPLE_FOUND} width={150} />
      <p className="text-center text-xs text-muted-foreground">Match every pair. Tap another card to skip a miss’s wait.</p>
    </div>
  );
}
const EXAMPLE_FOUND: ReadonlySet<number> = new Set([0, 2]);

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

  // pairRev 5 (the redesign): the board shows face up for the round clock's first 3 s, then turns; taps wait for it.
  const previewMs = pairPreviewMs(data);
  const previewLeft = previewMs > 0 ? previewMs - (now - phaseStartedAt) : 0;
  const previewing = previewLeft > 0;
  const wasPreviewing = useRef(previewing);
  useEffect(() => {
    if (wasPreviewing.current && !previewing) attnSound("pairmatch.turnOver", { volume: 0.55 });
    wasPreviewing.current = previewing;
  }, [previewing]);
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

  const total = pairsOf(data);
  const lattice = previewMs > 0;
  const pairsLeft = total - (replay?.pairs ?? 0);
  // The December 2026 look (pairTable.tsx): every pairRev 6 round; older boards keep the look they were played on.
  const table = !!pairPlay(data);
  const kind = usePaintedSet(pairPictureSet);
  const faces = useMemo(() => (table && data ? pairFaces(data.cards, kind) : []), [table, data, kind]);
  useEffect(() => {
    if (!table || !data) return;
    if (kind === "drawn") playedDrawn.add(boardKey(data.cards));
    else playedDrawn.delete(boardKey(data.cards));
  }, [table, data, kind]);
  const end = useLooksEnd(
    "pairmatch",
    PAIR_FINISH_MS,
    (outcome) => {
      if (outcome.result === "loss") attnSound("pairmatch.miss", { volume: 0.4 });
    },
    "clock",
    table,
  );
  const [ownFinish, setFinish] = useState<"win" | "loss" | null>(null);
  const finish = ownFinish ?? end?.outcome.result ?? null;
  const counter = previewing
    ? `Preview · ${Math.ceil(previewLeft / 1000)} s`
    : `Pairs left ${pairsLeft}`;
  useGoalText(lattice ? counter : null);
  useLevelGoal("pairmatch", !lattice && data && leveled(data) ? `Find all ${total} pairs` : null);
  const framed = useGoalProgress(
    lattice ? null : { done: replay?.pairs ?? 0, total, text: `${replay?.pairs ?? 0} of ${total} pairs` },
  );

  const space = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!lattice || table || !el) return;
    // The play space: the stage's own box (its column only grows as tall as what it holds), less the controls row.
    const region = el.closest<HTMLElement>("[data-game-stage]") ?? el;
    const hud = region.querySelector<HTMLElement>(".pairmatch-hud");
    const read = () => {
      const r = region.getBoundingClientRect();
      const controls = hud?.getBoundingClientRect().height ?? 26;
      const w = el.getBoundingClientRect().width;
      const h = r.height - controls - 16;
      setFit((prev) => (prev && Math.abs(prev.w - w) < 1 && Math.abs(prev.h - h) < 1 ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(region);
    if (hud) ro.observe(hud);
    ro.observe(el);
    return () => ro.disconnect();
  }, [lattice, table]);
  useBoardFinish(
    lattice && !table
      ? {
          win: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setFinish("win");
            return reduced ? 240 : 900;
          },
          loss: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setFinish("loss");
            attnSound("pairmatch.miss", { volume: 0.4 });
            return reduced ? 240 : 800;
          },
        }
      : {},
  );

  if (!data || !replay) return null;

  const clear = pairClear(data);
  const levelCols = pairLevelCols(data);
  const cols = levelCols ?? (clear ? PAIR_CLEAR_COLS : 6);
  const tap = (index: number, card?: Element | null) => {
    if (locked || submitted.current || previewing) return;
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
        // Finish effect fires synchronously, then the flips are submitted exactly as before. The signed look has its own.
        if (!table) firePairWave(boardRef.current, 6);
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

  if (table) {
    // The box's medallion: the pair that finished the board, or one that was never found.
    const last = replay.solved ? flips[flips.length - 1] : data.cards.findIndex((_, i) => !matched.has(i));
    showPairMedallion(medallionOf(last === undefined ? undefined : faces[last]));
    return (
      <LooksStage className="pairs-stage" data-pair-stage="">
        {({ w, h }) => (
          <div ref={boardRef}>
            <PairTable w={w} h={h} cols={cols} cards={data.cards} faces={faces} open={open} found={matched} showing={previewing} look={previewing ? Math.ceil(previewLeft / 1000) : null} end={end} onCard={end ? undefined : tap} />
            <span className="sr-only" role="status">{`${counter}, ${Math.max(0, replay.tries - replay.pairs)} misses`}</span>
          </div>
        )}
      </LooksStage>
    );
  }

  if (lattice) {
    const rows = Math.ceil(data.cards.length / cols);
    const gap = cols >= 7 ? 3 : 6;
    // The count fits on the goal line. Leave only the card edges and the gap above the statistics.
    const availW = (fit?.w ?? 340) - 8;
    const availH = Math.max(120, (fit?.h ?? 500) - 16);
    let cw = (availW - gap * (cols - 1)) / cols;
    let ch = (availH - gap * (rows - 1)) / rows;
    ch = Math.min(ch, cw * 1.82);
    cw = Math.min(cw, ch * 1.12);
    const size = { w: Math.floor(cw), h: Math.floor(ch), gap };
    const leftCards = finish === "loss" ? new Set(data.cards.map((_, i) => i).filter((i) => !matched.has(i))) : undefined;
    const wave = finish === "win" && !prefersReducedMotion() ? new Map(data.cards.map((_, i) => [i, ((i % cols) + Math.floor(i / cols)) * 45])) : undefined;
    return (
      <div data-polish="pairmatch" data-stage-column="3" data-pair-redesign="" className="flex min-h-0 flex-1 flex-col items-center gap-2">
        <div ref={space} data-arena-part="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-center">
          {/* Only register the measured lattice for centring. The provisional 500px height
              otherwise reserves a figure slot that the full-height board cannot use. */}
          <div ref={boardRef} data-game-arena={fit ? "fixed" : undefined} data-pair-clear="" data-pair-cols={cols} data-pair-finish={finish ?? undefined} className="pairmatch-board-lattice">
            <Board
              cards={data.cards}
              faceUp={previewing ? new Set(data.cards.map((_, i) => i)) : leftCards ? new Set([...open, ...leftCards]) : new Set(open)}
              matched={matched}
              cols={cols}
              glyph={Math.round(Math.min(size.w, size.h) * 0.66)}
              compact
              clear
              lattice
              cardSize={size}
              left={leftCards}
              wave={wave}
              gold={depth ? data.gold : undefined}
              onCard={tap}
            />
          </div>
        </div>
        <div data-game-controls="status" className="pairmatch-hud flex w-full shrink-0 justify-center">
          <span className="sr-only" role="status">{counter}</span>
          <HudPills
            testId="pairmatch"
            items={[
              { id: "misses", label: "Misses", value: Math.max(0, replay.tries - replay.pairs) },
              depth && depth.bestStreak > 0 && { id: "streak", label: "Streak", value: <span data-pair-streak={depth.multiplier}>{depth.streak}</span>, ...(depth.streak >= 2 ? { tone: "gold" as const } : {}) },
              depth &&
                depth.goldTry !== null && {
                  id: "gold",
                  label: "Gold",
                  value: (
                    <span data-pair-gold-found="">
                      {pairGoldPoints(depth.goldTry, depth.goldMs, goldWindowMs + previewMs)
                        ? "In time"
                        : "Found"}
                    </span>
                  ),
                  tone: "gold",
                },
              depth && depth.goldTry === null && timedGold && now - phaseStartedAt < goldWindowMs + previewMs && !previewing && {
                id: "gold",
                label: "Gold",
                value: <span data-pair-gold-window="">{Math.max(0, Math.ceil((goldWindowMs + previewMs - (now - phaseStartedAt)) / 1000))}s</span>,
              },
            ]}
          />
        </div>
      </div>
    );
  }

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
  const kind = useRevealFaces(puzzle);
  const faces = useMemo(() => (puzzle.type === "pairmatch" ? pairFaces(puzzle.cards, kind) : []), [puzzle, kind]);
  if (puzzle.type !== "pairmatch") return null;
  const replay = replayPairs(puzzle.cards, decodePairFlips(myAnswer ?? "", pairCardsOf(puzzle)), pairsOf(puzzle));
  const depth = pairUsesDepth(puzzle) ? pairDepthReplay(puzzle, decodePairFlips(myAnswer ?? "", pairCardsOf(puzzle)), splitPairGoldTime(myAnswer).goldMs) : null;
  const elapsed =
    myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;
  // The grader rounds gold and streak together. Its raw facts also drive
  // challenges, so use the awarded total, including on older saved results.
  const parts = storedScoreParts(myExtra);
  const misses = myExtra?.["memoryMisses"] ?? myExtra?.["missesMade"];
  const reduction =
    typeof misses === "number" && typeof myExtra?.["extrasKept"] === "number"
      ? ` · ${misses} ${myExtra["memoryMisses"] !== undefined ? "memory " : ""}${misses === 1 ? "miss" : "misses"} cut extras by ${100 - myExtra["extrasKept"]}%`
      : "";
  const awarded =
    parts?.kind === "finish" && parts.efficiency !== undefined
      ? `Gold and streak +${parts.efficiency}${reduction}`
      : "";
  const everything = new Set(Array.from({ length: puzzle.cards.length }, (_, index) => index));

  const matched = new Set(replay.matched);
  const clear = pairClear(puzzle);
  // pairRev 6: the three counts apart (the server's own when it stored them), and the time without the opening look.
  const play = pairPlay(puzzle);
  const mismatches = Number(myExtra?.["mismatches"] ?? Math.max(0, replay.tries - replay.pairs));
  const memoryMistakes = Number(myExtra?.["memoryMisses"] ?? 0);
  const matchMs = typeof myExtra?.["goldMs"] === "number" ? myExtra["goldMs"] : depth?.goldMs;
  const goldText = depth
    ? depth.goldTry !== null && matchMs != null
      ? `${(matchMs / 1000).toFixed(1)} s`
      : depth.goldTry !== null
        ? `Try ${depth.goldTry}`
        : "–"
    : null;
  // The Attention overhaul's reveal (15 Nov 2026): the whole board face up and large, the pairs you matched bright with a
  // gold edge and the ones you didn't dimmed, then the numbers that explain the score as tiles.
  return (
    <div className="attn-rv min-h-0 flex-1" data-attn-reveal="pairmatch">
      <div className={`pairmatch-reveal-board w-full shrink-0 ${clear ? "max-w-[360px]" : "max-w-[320px]"}`} data-pair-reveal-board="">
        {play ? <PairStill cols={pairLevelCols(puzzle) ?? PAIR_CLEAR_COLS} faces={faces} found={matched} width={revealWidth()} dimRest tall={shortScreen() ? 0.995 : 1.24} radius={9.1} /> : null}
        {play ? null : <Board cards={puzzle.cards} faceUp={everything} matched={matched} glyph={clear ? 40 : 28} cols={pairLevelCols(puzzle) ?? (clear ? PAIR_CLEAR_COLS : 6)} clear={clear} compact gold={depth ? puzzle.gold : undefined} />}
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
          { id: "pairs", label: "Pairs", long: play !== null && pairsOf(puzzle) >= 10, value: <><FxCountUp value={replay.pairs} silent /> of {pairsOf(puzzle)}</>, tone: replay.solved ? "good" : undefined },
          { id: "flips", label: "Flips", value: replay.flips },
          play ? { id: "mismatches", label: "Mismatches", minLabelPx: 11, value: mismatches } : null,
          play ? { id: "memory", label: "Memory mistakes", minLabelPx: 11, value: memoryMistakes, tone: memoryMistakes === 0 ? "good" : undefined } : null,
          depth
            ? {
                id: "streak",
                label: "Best streak",
                minLabelPx: 11,
                value: <FxCountUp value={depth.bestStreak} />,
              }
            : null,
          depth ? { id: "gold", label: "Gold", value: goldText, tone: depth.goldTry !== null ? "good" : undefined } : null,
        ]}
      />
      {play && elapsed !== null && myCorrect ? (
        <p data-pair-reveal-bonus="" className="text-center text-sm font-semibold text-muted-foreground">
          Finished in {Math.max(0, elapsed - play.previewMs / 1000).toFixed(1)} s of play
        </p>
      ) : null}
      {depth ? (
        <p data-pair-reveal-bonus="" className="text-center text-sm font-semibold text-muted-foreground">
          {pairStandard(puzzle)
            ? awarded
            : `Streak bonus +${depth.streakBonus} · gold ${depth.goldTry !== null ? `+${depth.goldBonus}` : "not found"}`}
          {elapsed !== null && myCorrect && (!pairStandard(puzzle) || awarded)
            ? ` · finished in ${elapsed.toFixed(1)} s`
            : ""}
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
  roundEnd: puzzleRoundEnd({ finishMs: PAIR_FINISH_MS, outcome: clockLoss, Box: PairBox, line: pairLine }),
};
