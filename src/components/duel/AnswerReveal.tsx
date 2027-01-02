import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { GameMotif } from "@/design/components/GameMotif";
import { FactTiles, RevealGameViewsProvider, RevealScreen, StepUpCard, levelAbove, useGameViewsHost } from "./RevealScreen";
import { LEVEL_LABEL, puzzleLevel, type Level } from "@/lib/levels/levels";
import { gameFx } from "@/lib/fx/kit";
import { JoulesLine } from "@/components/pass/JoulesLine";
import { practiceSentAt } from "@/lib/pass/practiceSent";
import { scorePartsText, storedScoreParts } from "@/lib/duel/puzzleScoreRev";
import { partialProgressNote } from "@/lib/duel/partialCredit";
import { bestOf } from "@/lib/practice/progress";
import { levelOf } from "@/lib/practice/progressRules";
import { practiceProgressNow } from "@/lib/practice/useProgress";
import { BreakdownSheet } from "@/components/results/BreakdownSheet";
import { RevealBreakdownRows } from "@/components/duel/RevealBreakdown";
import { useRevealWide, WIDE_ARC } from "@/lib/results/revealLayout";
import { usesStandard } from "@/lib/duel/standard/stamps";
import { STANDARD_FINISH } from "@/lib/duel/standard/shape";
import { breakdownRows, puzzlePartRows } from "@/lib/duel/revealBreakdown";
import { SolutionSwitch } from "@/components/duel/SolutionSwitch";
import { gameViewsHeading, revealHeading, type SwitchState } from "@/lib/duel/revealHeading";
import { devDiagnosticsOn, type ArcadeDiag } from "@/lib/arcade/diagnostics";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { hasArcadeSummary } from "@/lib/duel/arcadeSummary";
import { ArcadeReveal, revealShown, storedCostRows, type RevealPlayer } from "@/components/duel/ArcadeReveal";
import { engineLines, statRepeatsPart } from "@/lib/duel/revealBreakdown";
import { engineScoreLines } from "@/lib/duel/engineBreakdown";
import { RoomMiniCard, useRoomCardPlayer } from "@/components/duel/RoomPlayer";
import type { ArcadeRevealData } from "@/lib/arcade/reveal";
import { INTRO_DEMO_TYPES } from "@/lib/duel/introDemoTypes";

import { puzzleDef, puzzleName, puzzleRevealMs, puzzleTimeLimitMs } from "@/lib/duel/catalogue";
import { GameReveal } from "@/components/duel/GameParts";
import { useGameDef } from "@/lib/duel/gameLoader";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { achievedShare, achievedText, safeAchieved, type Achieved } from "@/lib/finish/achieved";
import { boardBox } from "@/lib/boardBox";
import { isRemovedType } from "@/lib/duel/removedGames";
import { TOTAL_ROUNDS, type PuzzleData, type PuzzleType } from "@/lib/duel/types";
import { btlDealOf } from "@/lib/duel/ballTrackLogic";
import { holdHaptics } from "@/lib/haptics";
import { cueHasFile, playCueSlot, playSound, stopMusicExcept } from "@/lib/sound";
import { bombRevealExploded } from "@/puzzles/bombDefusal";
import { useSolveFlourish } from "@/components/puzzles/useSolveFlourish";
import { nearMiss } from "@/lib/duel/nearMiss";
import { usePerfectBurst } from "@/lib/fx/useSignature";
import { NewBestMoment } from "@/components/duel/NewBestMoment";
import { FxNewBest, FxStars } from "@/components/fx/GameFx";
import { MuteToggle } from "@/components/duel/MuteToggle";
import { ANNOUNCER_AFTER_STING_MS, announceRoundResult } from "@/lib/fx/announcer";
import {
  HERO_DANCE_MS,
  HERO_GRAND_MS,
  HERO_RUN_MS,
  HERO_STILL_MS,
  celebrationCalm,
  claimHeroRun,
  heroDance,
  heroGrand,
  heroMomentFor,
  heroRun,
  heroRunEarned,
  skipCelebration,
} from "@/lib/fx/celebrations";
import { useCelebrationScope, useCelebrationsOn } from "@/components/fx/useCelebration";

const REVEAL_SCORE_DELAY_MS = 350;
import { fx, visualFx } from "@/lib/fx";
import { correctOr } from "@/lib/fx/moments/group4Play";
import { APP_NAME } from "@/lib/brand";
import { Button, Icon, LoadingLine } from "@/design/components";
import { HeadToHead } from "@/components/results/HeadToHead";
import { RaceLanes } from "@/components/results/RaceLanes";
import { RACE_LANES_FROM } from "@/lib/duel/raceLanes";
import { MetaChips } from "@/components/app/MetaChips";
import { ArcMeter, InArcMeter } from "@/components/results/ArcMeter";
import { FitText } from "@/components/app/FitText";
import { arcColourAt } from "@/lib/results/arcColour";
import { bandArcFor, bandBudget, bandStepDown, type BandMode } from "@/lib/results/bandFit";
import { BAND_ARC_COMPACT } from "@/lib/results/meter";
import { topTier } from "@/lib/results/tiers";
import { TierReel } from "@/components/results/TierReel";
import { RevealHead } from "@/components/results/RevealHead";
import { ScoreStrip, StripWord } from "@/components/results/ScoreStrip";
import { useRevealSequence } from "@/components/results/useRevealSequence";
import { revealScoreLabel } from "@/lib/duel/comebacks";
import { useAutoRoomView, useRoomArrival } from "@/components/results/useAutoRoomView";
import { useShowTv } from "@/lib/tv/show/useShowTv";
import { BEAT, beatAllowed, beatAutomated } from "@/lib/results/openingBeat";
import { sequencePlan } from "@/lib/results/timings";
import { prefersReducedMotion } from "@/lib/motion";
import { batterySaverOn } from "@/lib/battery";
import { HeroLane } from "./HeroLane";

interface AnswerRevealProps {
  round: number;
  /** The reveal phase's length (a room's roomRevealMs); the game's own puzzleRevealMs when not given (the Daily, challenges). */
  revealMs?: number;
  /** When a paced room turns to its own view, on the server's clock (momentTimings.ts); a room of two then has the head to head. */
  roomViewAt?: number | undefined;
  /** A room's final round (stage 4 PR 4.4): the footer says what comes next, since no one else is shown. */
  finalRound?: boolean;
  /** The room's own round count; practice/older rooms default to six. */
  totalRounds?: number;
  /** Practice: one game, so the header says "Practice" in place of the round. */
  practice?: boolean;
  puzzle: PuzzleData;
  /** The player's own submitted answer, or null if they never submitted. */
  myAnswer: string | null;
  myCorrect: boolean;
  myReactionAvgMs: number | null;
  myMsRemaining?: number;
  /** The score the server stored for this player and round; null until it lands. */
  myScore: number | null;
  /** Up in the dark under "Round over" (components/moments/stage): the reveal waits on its first frame, without a sound or a score. */
  held?: boolean | undefined;
  /** The stored result detail; arcade runs carry dev diagnostics under `diag`. */
  myExtra?: Record<string, unknown> | null;
  /** False until the round's answers have arrived from the server. */
  answersReady: boolean;
  /** Everyone in the room for the arcade progress track (practice: omitted, own marker only). */
  players?: RevealPlayer[];
  /**
   * Practice only: this run beat an earlier device best under the same stamps (practiceBest.ts);
   * the reveal shows the "New best!" moment (NewBestMoment).
   */
  personalBest?: boolean;
  /** Practice only: the best to name; null on the game's first counted run ("First go"), undefined when it isn't known. */
  practiceBest?: number | null | undefined;
  /** Practice goals: the star this run earned ("Silver star earned"), shown with the new-best moment. */
  starLine?: string | null;
  /** Practice: the run is stored and not yet counted towards stars and bests (progress.pending). */
  stillSaving?: boolean;
  /**
   * Celebrations' hero run on a round score of HERO_RUN_SCORE or more (once per round); false for a
   * reveal reopened from a results list (the daily's AsyncResults).
   */
  heroRun?: boolean;
  startedAt: number;
  now: number;
  /**
   * Practice only: Play again and Back on the reveal itself (27 Oct 2026, no separate result page);
   * the reveal then has no countdown. Rooms leave these out and keep their timed reveal.
   */
  onPlayAgain?: () => void;
  /** Practice: the deal just played once more, where the game offers it (practiceSameDeal.ts). */
  onSameDeal?: (() => void) | undefined;
  onBack?: () => void;
  /**
   * Practice only (P2, 22 Nov 2026): play this game at another level (the step-up card's "Play Hard"). With it, a run
   * that earned a star on a level with a level above it shows the step-up card in place of Back / Play again.
   */
  onPlayLevel?: (level: Level) => void;
  /**
   * The daily's and a challenge's locked solution (asyncRoom.ts `solutionLockText`): the puzzle is its
   * public half only, so the board and the answer line give way to this line until the room closes. The player's own
   * score, score line and breakdown show as always.
   */
  solutionLock?: string | null;
  /**
   * "Challenge a friend" (stage 8 PR 8, ChallengeAFriendButton): practice puts it beside Play again; a room or rated
   * round's reveal puts it in the header row in place of the round and seconds chips (the footer still counts down), so
   * the board never gets smaller. Given only once the round has stopped taking answers.
   */
  challenge?: ReactNode;
}

/** The locked solution's line in the board's place (asyncRoom.ts SolutionLock). */
function SolutionLocked({ text }: { text: string }) {
  return (
    <p data-reveal-solution-locked="" className="jz-panel flex items-center gap-2 px-4 py-5 jz-text-label text-muted-foreground">
      <Icon name="lock" size={18} className="-m-px" />
      <span className="min-w-0">{text}</span>
    </p>
  );
}

/** Practice's "Same deal again" (practiceSameDeal.ts), its own row over the actions: the run is graded and counts for nothing. */
function SameDealRow({ onSameDeal }: { onSameDeal: () => void }) {
  return (
    <Button variant="secondary" size={44} block onClick={onSameDeal} data-same-deal="">
      Same deal again (doesn’t count)
    </Button>
  );
}

/** Practice's two small actions under the reveal: Play again (gold, it plays) and Back to the list. */
function PracticeRevealActions({
  onPlayAgain,
  onBack,
  challenge,
}: {
  onPlayAgain?: (() => void) | undefined;
  onBack?: (() => void) | undefined;
  challenge?: ReactNode;
}) {
  return (
    <div data-practice-reveal-actions className="flex shrink-0 items-center gap-2 pt-0.5">
      {onBack ? (
        <Button variant="secondary" size={44} onClick={onBack} className={challenge ? "shrink-0" : "flex-1"}>
          Back
        </Button>
      ) : null}
      {challenge}
      {onPlayAgain ? (
        <Button
          variant="gold"
          size={44}
          onClick={onPlayAgain}
          className="flex-1"
        >
          Play again
        </Button>
      ) : null}
    </div>
  );
}

/**
 * Practice's Joules line (the Season pass, wave 2 D2): the Joules from when this run's answer was sent. Nothing is
 * drawn where the pass is off.
 */
function PracticeJoules() {
  const [since] = useState(() => practiceSentAt());
  return <JoulesLine sinceMs={since} deviceClock />;
}

/** Dev-only (?dev=1): what the server did with this arcade run. */
/**
 * A no-clock round's answer (practice/noClock, 25 Dec 2026): the game's own answer board, fitted as the reveal fits it, with
 * none of the reveal's score, words, sounds or beats. The solution first; the player's own board is on the same switch.
 */
export function NoClockReveal({ puzzle, myAnswer, myCorrect, myExtra }: { puzzle: PuzzleData; myAnswer: string; myCorrect: boolean; myExtra: Record<string, unknown> | null }) {
  const board = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const tray = useRef<HTMLDivElement>(null);
  const gameViews = useGameViewsHost();
  useRevealLabels(board);
  useRevealFit(board, card, tray);
  useRevealMore(board);
  return (
    <div data-skin="room" data-answer-reveal="" className="relative flex min-h-0 flex-1 flex-col gap-2.5 px-3 text-left">
      <RevealScreen
        kind="puzzle"
        header={null}
        score={null}
        stage={
          <div ref={board} data-skin-off="" className="answer-reveal-content relative isolate flex w-full min-h-0 flex-1 flex-col items-center justify-start overflow-x-hidden overflow-y-auto text-base">
            <div ref={tray} aria-hidden="true" data-reveal-tray="" className="reveal-tray" />
            <SolutionSwitch type={puzzle.type} root={board} onChange={() => undefined} off={gameViews.groups.length > 0} />
            <div ref={card} data-reveal-card="" className="reveal-card">
              <RevealGameViewsProvider value={gameViews.host}>
                <GameReveal puzzle={puzzle} myAnswer={myAnswer} myCorrect={myCorrect} myReactionAvgMs={null} timeLimitMs={puzzleTimeLimitMs(puzzle)} myExtra={myExtra} validRows={Array.isArray(myExtra?.["validRows"]) ? (myExtra["validRows"] as number[]) : undefined} />
              </RevealGameViewsProvider>
            </div>
          </div>
        }
        viewControl={gameViews.groups.length ? { groups: gameViews.groups, onChange: gameViews.setView } : null}
      />
    </div>
  );
}

function DevDiagnostics({ extra }: { extra: Record<string, unknown> | null }) {
  const [on, setOn] = useState(false);
  useEffect(() => setOn(devDiagnosticsOn()), []);
  const diag = extra?.["diag"] as ArcadeDiag | undefined;
  if (!on || !diag) return null;
  const names = Array.from(
    new Set([...Object.keys(diag.server ?? {}), ...Object.keys(diag.client ?? {})]),
  ).filter((name) => name !== "tick");
  const differs = names.filter((name) => diag.client?.[name] !== diag.server?.[name]);
  const first = diag.first
    ? `#${diag.first.index} t${diag.first.t} k${diag.first.k} [${diag.first.a},${diag.first.b},${diag.first.c},${diag.first.d}] ${diag.first.reason}`
    : "none";
  return (
    <div className="shrink-0 break-all font-mono jz-text-caption leading-tight text-muted-foreground opacity-70">
      <div>
        events {diag.received} · clamped {diag.clamped} · dropped {diag.dropped} · end t
        {diag.replayEndTick} · desync {diag.desyncTick ?? "none"} · {diag.replayMs}ms
      </div>
      <div>first fix: {first}</div>
      <div>
        {diag.client
          ? differs.length === 0
            ? "client = server"
            : differs
                .map(
                  (name) => `${name} c${diag.client?.[name] ?? "-"}/s${diag.server?.[name] ?? "-"}`,
                )
                .join(" · ")
          : "no client counters"}
      </div>
    </div>
  );
}

/**
 * The reveal's scroll area fades out at its bottom while there is more below (data-more, the room lists'
 * .rs-scroll fade, styles.css), so a board cut off by the scroll edge runs into the screen's home-bar strip
 * with no step (bottom-clearance-check's reveal seams; Counterweight's scales after #149). It watches the
 * content box and every scroller a game's Reveal draws inside it (Counterweight has its own). Display only.
 */
function useRevealMore(ref: { current: HTMLElement | null }) {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const scrollers = () =>
      [root, ...root.querySelectorAll<HTMLElement>("*")].filter((el) => {
        const y = getComputedStyle(el).overflowY;
        return y === "auto" || y === "scroll";
      });
    const sync = () => {
      const more = scrollers().some((el) => el.scrollHeight - el.scrollTop - el.clientHeight > 2);
      if (more) root.dataset["more"] = "";
      else delete root.dataset["more"];
    };
    sync();
    // Scroll events don't bubble: listen in the capture phase for the inner scrollers too.
    root.addEventListener("scroll", sync, { passive: true, capture: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    ro?.observe(root);
    const watch = new MutationObserver(sync);
    watch.observe(root, { childList: true, subtree: true });
    return () => {
      root.removeEventListener("scroll", sync, { capture: true });
      ro?.disconnect();
      watch.disconnect();
    };
  }, [ref]);
}

/**
 * The reveal board's own "Solution" and "Yours" labels (each game's Reveal draws them): tagged so
 * the skin shows the correct answer's label in a green-tinted box and the player's in an orange
 * one (polish-layout/theme.css). Display only; the board and its text are unchanged.
 */
function useRevealLabels(ref: { current: HTMLElement | null }) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const tag = () => {
      for (const el of root.querySelectorAll("span, p")) {
        if (el.children.length) continue;
        const text = el.textContent?.trim();
        const label = text === "Solution" ? "correct" : text === "Yours" ? "yours" : null;
        if (label && el.getAttribute("data-reveal-label") !== label) el.setAttribute("data-reveal-label", label);
      }
    };
    tag();
    const watch = new MutationObserver(tag);
    watch.observe(root, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [ref]);
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Smallest a board is drawn to make the reveal fit (27 Oct 2026); below it the reveal scrolls as before. */
const REVEAL_FIT_MIN = 0.5;
/** ... but never past the size where a board's own lettering can still be read (px). */
const REVEAL_TEXT_MIN = 10;
/** Largest a reveal's board is drawn to fill the reveal's spare height (3 Nov 2026). */
const REVEAL_GROW_MAX = 1.8;
/** Padding inside the card, round everything it holds (4 Nov 2026). */
const REVEAL_CARD_PAD = 12;

type Box = { left: number; top: number; right: number; bottom: number };

/** An element's own (direct) text, outside svgs. */
function ownText(el: Element): boolean {
  if (el.closest("svg")) return false;
  return Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "");
}

const shown = (el: Element) => {
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden" || cs.position === "absolute" || cs.position === "fixed") return false;
  const r = el.getBoundingClientRect();
  return r.width >= 1 && r.height >= 1;
};

/**
 * The boards in a reveal's card (6 Nov 2026): what the fit scales, never the lines round them. A board is a game's own
 * `data-reveal-board` element (a board drawn with its labels), a canvas, svg or image 56 px or taller, a grid 56 px or
 * larger whose text is cells and clues (no word over 3 characters: a word list or a table of lines is text, not a
 * board), or a box drawn entirely by absolutely placed layers (Gridlock's car park). Each board takes in the wrappers
 * tight round it (a panel no more than 40 px larger that holds nothing else), so its frame grows with it.
 */
function revealBoards(card: HTMLElement): HTMLElement[] {
  const leaves: HTMLElement[] = [];
  const cellText = (el: Element) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    // Each run of characters on its own (a column clue "1\n1\n2" is three short cells, a word is one long run).
    for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.textContent ?? "").split(/\s+/).some((run) => run.length > 3)) return false;
    return true;
  };
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (!(child instanceof HTMLElement || child instanceof SVGElement) || !shown(child)) continue;
      // A picture its game sizes to the column itself (fitPicture.ts): scaled as well, its words came out half size.
      if (child.hasAttribute("data-fits-itself")) continue;
      const r = child.getBoundingClientRect();
      const cs = getComputedStyle(child);
      const big = r.width >= 56 && r.height >= 56;
      const kids = Array.from(child.children);
      const board =
        child.hasAttribute("data-reveal-board") ||
        (/^(CANVAS|svg|IMG)$/i.test(child.tagName) && r.height >= 56) ||
        (big && (cs.display === "grid" || cs.display === "inline-grid") && cellText(child)) ||
        (big && kids.length > 0 && !ownText(child) && kids.every((k) => !shown(k)) && kids.some((k) => getComputedStyle(k).position === "absolute"));
      if (board) leaves.push(child instanceof HTMLElement ? child : (child.parentElement as HTMLElement));
      else walk(child);
    }
  };
  walk(card);
  const blocks = leaves.map((leaf) => {
    let b: HTMLElement = leaf;
    if (b.hasAttribute("data-reveal-board")) return b;
    while (b.parentElement && b.parentElement !== card && card.contains(b.parentElement)) {
      const p = b.parentElement;
      const kids = Array.from(p.children).filter(shown);
      if (kids.length !== 1 || ownText(p)) break;
      const pr = p.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      // Not into a box smaller than what it holds (a board overflowing a squeezed box: the box's size isn't the board's).
      if (pr.height > br.height + 40 || pr.width > br.width + 40 || pr.height < br.height - 1 || pr.width < br.width - 1) break;
      b = p;
    }
    return b;
  });
  const unique = [...new Set(blocks)].filter((el) => el !== card);
  return unique.filter((el) => !unique.some((o) => o !== el && o.contains(el)));
}

/** The smallest lettering in the boards at full size (px), of what can be read there at all; none: nothing to keep. */
function smallestText(boards: readonly HTMLElement[]): number {
  let least = Number.POSITIVE_INFINITY;
  for (const board of boards)
    for (const el of [board, ...Array.from(board.querySelectorAll("*"))]) {
      if (!Array.from(el.childNodes).some((n) => n.nodeType === 3 && (n.textContent ?? "").trim() !== "")) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (cs.display === "none" || cs.visibility === "hidden" || r.width < 1 || r.height < 1) continue;
      const px = parseFloat(cs.fontSize) * (el instanceof SVGGraphicsElement ? Math.abs(el.getScreenCTM()?.a ?? 1) : 1);
      if (px >= REVEAL_TEXT_MIN - 0.5 && px < least) least = px;
    }
  return least;
}

/**
 * Holds the reveal's own entrance and win pop still while its boards are measured, and returns what lets them go: an
 * important rule outranks a running animation, and it is taken off again before anything paints. Without it a win was
 * fitted to the panel part-way through its pop, so its board came out wider than the panel and its last line was cut
 * (24 Dec 2026: Skid, Lightbender, Pipeline). A board is left alone (the fit writes its transform).
 */
function holdMotion(card: HTMLElement, boards: readonly HTMLElement[]): () => void {
  if (typeof document.getAnimations !== "function") return () => undefined;
  const props = ["transform", "scale", "translate"] as const;
  const moving = new Set<HTMLElement>();
  for (const a of document.getAnimations()) {
    const el = (a.effect as KeyframeEffect | null)?.target;
    if (!(el instanceof HTMLElement) || !(el.contains(card) || card.contains(el)) || boards.some((b) => b.contains(el))) continue;
    if ((a.effect as KeyframeEffect).getKeyframes().some((k) => props.some((p) => p in k))) moving.add(el);
  }
  const was = [...moving].flatMap((el) => props.map((p) => [el, p, el.style.getPropertyValue(p), el.style.getPropertyPriority(p)] as const));
  for (const [el, p] of was) el.style.setProperty(p, "none", "important");
  return () => {
    for (const [el, p, value, priority] of was) el.style.setProperty(p, value, priority);
  };
}

const overlaps = (a: Box, b: Box) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
const inside = (a: Box, b: Box) => a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && a.top >= b.top - 0.5 && a.bottom <= b.bottom + 0.5;

/**
 * The reveal's boards fit the screen (6 Nov 2026, Joe's review; the 4 Nov fit scaled the whole card, so the lines in it
 * came out oversized). Only the boards (revealBoards) are scaled, all by one factor, from their top centre, with a
 * matching bottom margin so the lines under them move rather than being drawn over: up to REVEAL_GROW_MAX to fill the
 * reveal's spare height, or down to half size when the card is too tall (then the reveal scrolls). The factor is the
 * largest at which, measured in the page, every board stays REVEAL_CARD_PAD inside the reveal's sides and the content
 * ends REVEAL_CARD_PAD above its bottom, no board meets another board or a line it did not already touch, and no board
 * runs past a panel or clipping box that held it at full size. The text keeps its size. The tray behind the card is
 * placed on what the card draws plus the padding. A transform, so no game's own sizing or drawing changes; run before
 * the first paint and again when the space or the content changes.
 */
function useRevealFit(rootRef: { current: HTMLElement | null }, cardRef: { current: HTMLElement | null }, trayRef: { current: HTMLElement | null }) {
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    const card = cardRef.current;
    if (!root || !card) return;
    const scaled: { el: HTMLElement; transform: string; origin: string; margin: string }[] = [];
    // M17 (motion audit, Dec 2026): under Reduce Motion the global rule gives every element a 0.01 ms transition on
    // every property, so a scale or margin the fit sets reads back as the value it had a moment ago and the search
    // settled on 0.5 or 1.8 whatever the board's size. A board being fitted takes no transitions (held until the
    // reveal goes); the fit only ever sets its end state.
    const held = new Map<HTMLElement, string>();
    const hold = (el: HTMLElement) => {
      if (held.has(el)) return;
      held.set(el, el.style.transition);
      el.style.transition = "none";
    };
    const reset = () => {
      for (const s of scaled.splice(0)) {
        s.el.style.transform = s.transform;
        s.el.style.transformOrigin = s.origin;
        s.el.style.marginBottom = s.margin;
      }
      root.style.overflowY = "";
      delete root.dataset["fit"];
      delete root.dataset["grown"];
      root.style.removeProperty("--reveal-z");
    };
    // Nothing drawn in the card (an engine game's breakdown above says it all): no tray.
    const empty = () =>
      !Array.from(card.children).some((el) => {
        const r = el.getBoundingClientRect();
        return r.width >= 1 && r.height >= 1 && getComputedStyle(el).display !== "none";
      });
    /** What the card draws: its lines and panels (boardBox) and its boards' drawn boxes. */
    const drawn = (boards: HTMLElement[]): Box => {
      const box = { ...boardBox(card) };
      for (const el of boards) {
        const r = el.getBoundingClientRect();
        box.left = Math.min(box.left, r.left);
        box.top = Math.min(box.top, r.top);
        box.right = Math.max(box.right, r.right);
        box.bottom = Math.max(box.bottom, r.bottom);
      }
      return box;
    };
    const placeTray = (boards: HTMLElement[]) => {
      const tray = trayRef.current;
      if (!tray) return;
      if (empty()) {
        tray.style.display = "none";
        return;
      }
      const box = drawn(boards);
      const r = root.getBoundingClientRect();
      if (!(box.right - box.left >= 24 && box.bottom - box.top >= 24)) {
        tray.style.display = "none";
        return;
      }
      const left = Math.max(0, box.left - r.left - REVEAL_CARD_PAD);
      const right = Math.min(root.clientWidth, box.right - r.left + REVEAL_CARD_PAD);
      const top = Math.max(0, box.top - r.top + root.scrollTop - REVEAL_CARD_PAD);
      const bottom = Math.min(Math.max(root.scrollHeight, root.clientHeight), box.bottom - r.top + root.scrollTop + REVEAL_CARD_PAD);
      tray.style.display = "";
      tray.style.left = `${left}px`;
      tray.style.top = `${top}px`;
      tray.style.width = `${right - left}px`;
      tray.style.height = `${bottom - top}px`;
    };
    let frame = 0;
    let fitted = "";
    /** The boards last fitted: one that settles at another size of its own (Checkout's dartboard) is fitted again. */
    let fittedBoards: readonly HTMLElement[] = [];
    let watchBoards: () => void = () => undefined;
    /**
     * The sizes that asked for a refit, and how often. A board that sizes itself from its drawn (scaled) box would swap
     * between the same few sizes for ever, fitted again each time: it is left alone once one of them has come back.
     */
    let asked = new Map<string, number>();
    const sizes = () => `${root.clientWidth}x${root.clientHeight}:${card.scrollHeight}:${fittedBoards.map((b) => `${b.offsetWidth}x${b.offsetHeight}`).join()}`;
    const fit = () => {
      frame = 0;
      const tray = trayRef.current;
      if (tray) tray.style.display = "none";
      reset();
      // Still "Revealing": nothing to fit yet (the board's arrival refits).
      const boards = !empty() && !card.querySelector("[data-reveal-waiting]") ? revealBoards(card) : [];
      const release = holdMotion(card, boards);
      if (boards.length) {
        const r = root.getBoundingClientRect();
        const left = r.left + REVEAL_CARD_PAD;
        const right = r.left + root.clientWidth - REVEAL_CARD_PAD;
        const visBottom = r.top + root.clientHeight - REVEAL_CARD_PAD;
        boards.forEach(hold);
        const base = boards.map((el) => ({
          el,
          h: el.offsetHeight || el.getBoundingClientRect().height,
          margin: parseFloat(getComputedStyle(el).marginBottom) || 0,
          transform: el.style.transform,
          origin: el.style.transformOrigin,
          mb: el.style.marginBottom,
        }));
        // The lines (text outside the boards) and the panels or clipping boxes round each board.
        const lines = Array.from(card.querySelectorAll<HTMLElement>("*")).filter(
          (el) => ownText(el) && !boards.some((b) => b.contains(el)) && shown(el),
        );
        const holders = boards.map((b) => {
          const out: HTMLElement[] = [];
          for (let p = b.parentElement; p && p !== card && card.contains(p); p = p.parentElement) {
            const cs = getComputedStyle(p);
            const painted =
              (cs.backgroundColor !== "" && cs.backgroundColor !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(cs.backgroundColor)) ||
              cs.backgroundImage !== "none" ||
              cs.boxShadow !== "none" ||
              cs.overflowX !== "visible" ||
              cs.overflowY !== "visible";
            if (painted) out.push(p);
          }
          return out;
        });
        const rect = (el: Element): Box => el.getBoundingClientRect();
        // Boards that already met at full size are left as they are; a line is never drawn over (6 Nov 2026: Mosaic's
        // board overflowed its squeezed box onto "0 / 33 cells", so the fit has to make room, not keep the overlap).
        const touchedAt1 = new Set<string>();
        const holdsAt1 = new Set<string>();
        const boardRects = boards.map(rect);
        boardRects.forEach((b, i) => {
          boardRects.forEach((o, k) => k !== i && overlaps(b, o) && touchedAt1.add(`b${i}:${k}`));
          holders[i]!.forEach((h, k) => inside(b, rect(h)) && holdsAt1.add(`${i}:${k}`));
        });
        const apply = (z: number) => {
          for (const s of base) {
            if (Math.abs(z - 1) < 0.001) {
              s.el.style.transform = s.transform;
              s.el.style.transformOrigin = s.origin;
              s.el.style.marginBottom = s.mb;
            } else {
              s.el.style.transformOrigin = "top center";
              s.el.style.transform = `scale(${z})`;
              s.el.style.marginBottom = `${s.margin + (z - 1) * s.h}px`;
            }
          }
        };
        const fits = (tall = false): boolean => {
          const rs = boards.map(rect);
          if (!tall && drawn(boards).bottom > visBottom + 0.5) return false;
          for (let i = 0; i < rs.length; i++) {
            const b = rs[i]!;
            if (b.left < left - 0.5 || b.right > right + 0.5) return false;
            for (let k = 0; k < rs.length; k++) if (k !== i && !touchedAt1.has(`b${i}:${k}`) && overlaps(b, rs[k]!)) return false;
            for (let j = 0; j < lines.length; j++) if (!touchedAt1.has(`l${i}:${j}`) && overlaps(b, rect(lines[j]!))) return false;
            const hs = holders[i]!;
            for (let k = 0; k < hs.length; k++) if (holdsAt1.has(`${i}:${k}`) && !inside(b, rect(hs[k]!))) return false;
          }
          return true;
        };
        let lo: number;
        let hi: number;
        if (fits()) {
          lo = 1;
          hi = REVEAL_GROW_MAX;
        } else {
          lo = REVEAL_FIT_MIN;
          hi = 1;
        }
        apply(hi);
        if (hi > 1 && fits()) lo = hi;
        else {
          for (let i = 0; i < 8; i++) {
            const mid = (lo + hi) / 2;
            apply(mid);
            if (fits()) lo = mid;
            else hi = mid;
          }
        }
        // A board is never shrunk until its own lettering is too small to read (24 Dec 2026: Slider's tiles were 9 px and
        // Nucleus's ring 5 px): it stops where its smallest text is REVEAL_TEXT_MIN, as wide as the sides still allow, and
        // the reveal scrolls as it always did for a card too tall at half size.
        if (lo < 1) apply(1); // the lettering at full size, not at the search's last try
        // A game whose reveal carries a list under its board marks itself `data-reveal-whole`: the board keeps its full size and
        // the list is what scrolls (30 Dec 2026: Forage's and Lookout's words were making their boards smaller).
        const whole = lo < 1 && card.querySelector("[data-reveal-whole]") !== null;
        const readable = whole ? 1 : lo < 1 ? Math.min(1, REVEAL_TEXT_MIN / smallestText(boards)) : 0;
        if (lo < readable) {
          apply(readable);
          if (fits(true)) lo = readable;
          else {
            hi = readable;
            for (let i = 0; i < 8; i++) {
              const mid = (lo + hi) / 2;
              apply(mid);
              if (fits(true)) lo = mid;
              else hi = mid;
            }
          }
        }
        // Within 2% of full size is full size, unless that runs past the sides by more than a hair (True Colours' last
        // column, 24 Dec 2026; Common Ground's 320 px board in 319 px keeps its size).
        let z = Math.abs(lo - 1) <= 0.02 ? 1 : lo;
        if (z === 1 && lo < 1) {
          apply(1);
          if (boards.map(rect).some((b) => b.left < left - 1.5 || b.right > right + 1.5)) z = lo;
        }
        for (const s of base) scaled.push({ el: s.el, transform: s.transform, origin: s.origin, margin: s.mb });
        apply(z);
        // The boards' scale, for lettering that must stay 10 px or more on a shrunk board (25 Dec 2026).
        if (z < 1) root.style.setProperty("--reveal-z", String(Math.round(z * 1000) / 1000));
        if (z > 1) root.dataset["grown"] = String(Math.round(z * 100) / 100);
        else if (z < 1) root.dataset["fit"] = "";
      }
      placeTray(boards);
      release();
      fittedBoards = boards;
      watchBoards();
      fitted = sizes();
    };
    fit();
    const later = () => {
      const now = sizes();
      if (now === fitted) return;
      const times = (asked.get(now) ?? 0) + 1;
      if (times > 3) return;
      asked.set(now, times);
      if (!frame) frame = requestAnimationFrame(fit);
    };
    // The reveal's own box resized (the screen's geometry settling, a safe-area inset arriving late): refit inside the
    // observer, before that frame paints (resize observers run after the frame's animation callbacks, so a frame queued
    // from here would draw the tray one frame behind the board; P2, 22 Nov 2026). Only
    // for the root: it is the shallowest box observed, so what the fit changes below it is delivered this frame, never
    // as an observer loop. Anything else waits for the next frame as before.
    const resized = (entries: ResizeObserverEntry[]) => {
      if (!entries.some((entry) => entry.target === root)) return later();
      asked = new Map();
      if (sizes() === fitted) return;
      if (frame) cancelAnimationFrame(frame);
      fit();
    };
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resized);
    resize?.observe(root);
    resize?.observe(card);
    for (const child of Array.from(card.children)) resize?.observe(child);
    watchBoards = () => fittedBoards.forEach((b) => resize?.observe(b));
    watchBoards();
    // The board landing (a room's puzzle fetched after the first frame) or changing: fitted once in the next frame's
    // animation callbacks, which run before that frame paints (the fit is costly: once a frame, never once a mutation).
    const mutations = new MutationObserver(() => {
      asked = new Map();
      for (const child of Array.from(card.children)) resize?.observe(child);
      if (!frame) frame = requestAnimationFrame(fit);
    });
    // The Solution / Yours switch shows (and flips) by attribute: refit then too.
    mutations.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "data-solution-switch", "data-solution-view"] });
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      mutations.disconnect();
      reset();
      for (const [el, value] of held) el.style.transition = value;
      held.clear();
    };
  }, []);
}

/**
 * Timed games with nothing to solve (3 Nov 2026, Joe's audit: Flash and Bang On said "Solved in 60.0 s" on tiny
 * scores): their reveal says "Finished", never Solved / Not solved, and shows no tick or cross. Tenfall, Bonk, Mixed
 * Signals and Pull! join them now they take the puzzle reveal; Nucleus and Forage, open games with nothing to finish,
 * since 4 Nov 2026 (they said "Solved in 99.5 s" over "171 for progress"); Landing Lights, a 75 s run to survive (18 Dec 2026).
 */
export const FINISH_ONLY_TYPES: ReadonlySet<string> = new Set(["reaction", "stopwatch", "tendrop", "whack", "stroop", "clayshoot", "wordsmith", "wordhunt", "landing", "onematch", "tightfit"]);

/**
 * Engine games in puzzle categories (Speed, Number) that used the arcade reveal: they take the puzzle reveal (verdict,
 * score, their stored breakdown) from 3 Nov 2026. Minefield joins them as a Logic game (13 Nov 2026, Joe's decision),
 * every revision, its stored rounds included. Landing Lights (Attention, 18 Dec 2026) too. Display only.
 */
export const PUZZLE_REVEAL_ENGINE_TYPES: ReadonlySet<string> = new Set(["tendrop", "whack", "stroop", "clayshoot", "minesweeper", "landing", "onematch", "tightfit"]);

/**
 * Whether a round's reveal is the arcade reveal (ArcadeReveal). Ball Tracker's Logic rounds (btRev 11, comebacks build 2,
 * 18 Dec 2026) keep the puzzle reveal; its arcade rounds (btRev ≤ 10) keep the arcade one.
 */
export function arcadeRevealOf(puzzle: PuzzleData): boolean {
  if (!INTRO_DEMO_TYPES.has(puzzle.type) || PUZZLE_REVEAL_ENGINE_TYPES.has(puzzle.type)) return false;
  return !(puzzle.type === "balltrack" && btlDealOf(puzzle));
}

/**
 * Engine games whose own Reveal stays on screen beside the stored breakdown (Logic overhaul 1, 15 Nov 2026): Minefield's
 * board as the run left it and its key numbers (Landing Lights: its traffic board, 18 Dec 2026). Its breakdown keeps only the score lines (the stats it would repeat are
 * the Reveal's). Display only.
 */
export const ENGINE_OWN_REVEAL_TYPES: ReadonlySet<string> = new Set(["minesweeper", "landing", "onematch", "tightfit"]);
/**
 * The Speed overhaul (Joe, 15 Nov 2026): Tenfall, Bonk and Pull!'s own reveal is a picture of the run (the targets,
 * the burrows, every clay) with its key figures, so it shows beside the stored breakdown, not only while it is folded.
 */
export const SPEED_VISUAL_REVEAL_TYPES: ReadonlySet<string> = new Set(["tendrop", "whack", "clayshoot"]);

/**
 * Puzzles whose own Reveal writes the stored score parts: none since 4 Nov 2026 (Blackout, Turntable and Colour Flood
 * showed them twice): every puzzle's line is the one above the board; solvedMovesText keeps the moves.
 */
const REVEAL_SHOWS_PARTS: ReadonlySet<string> = new Set<string>();

/**
 * The verdict in sentence case, so units stay lowercase: "Solved in 53.2 s", or on a miss what was achieved ("3 of 15
 * pairs", stage 12's shared finish, 4 Dec 2026: never "Not solved" or "Partly solved"); "Round played" should a game's
 * figure fail (puzzle-finish-check proves every puzzle has one).
 */
export function verdictLine(correct: boolean, score: number | null, msRemaining: number | undefined, limitMs: number, type?: string, achieved?: Achieved | null): string {
  // A score of 0 says what was done instead ("0 of 25 clays hit"; journeys audit B24, 24 Dec 2026: never "Finished").
  if (type && FINISH_ONLY_TYPES.has(type)) return score === null ? "Scoring…" : score === 0 && achieved ? achievedText(achieved) : "Finished";
  if (score === null && !correct) return "Scoring…";
  if (correct) {
    const used = Math.max(0, limitMs - (msRemaining ?? 0));
    return msRemaining === undefined || used <= 0 ? "Solved" : `Solved in ${(used / 1000).toFixed(1)} s`;
  }
  return achieved ? achievedText(achieved) : "Round played";
}

/** An engine game's stored breakdown on the puzzle reveal: "See breakdown" opens the breakdown sheet (PR 4, 5 Dec 2026). */
/** Stats the engine rows already state (engineBreakdown.ts): left out under them. */
const ENGINE_ROW_TILES: ReadonlySet<string> = new Set(["Wrong colour", "Hedgehogs", "Empty taps", "Birds hit", "Correct", "Best streak", "Bonus", "Wrong"]);

function EngineBreakdown({ type, extra, score, practice, costRows, open, setOpen, rev, noTiles = false, button = true }: { button?: boolean; noTiles?: boolean; type: string; rev?: number | undefined; extra: Record<string, unknown> | null; score: number | null; practice: boolean; costRows: { label: string; value: string }[]; open: boolean; setOpen: (f: (v: boolean) => boolean) => void }) {
  // On a computer the parts open in place under the button (PR 5); elsewhere the breakdown sheet.
  const { partsInPlace } = useRevealWide();
  const stored = (extra?.["reveal"] as ArcadeRevealData | undefined) ?? null;
  if (!stored || score === null) return null;
  // Each fact once (4 Nov 2026, Joe's review: Tenfall said "9 of 10 targets" three times): the stored lines in plain
  // words with no pre-curve "points", then only the stats they don't already state.
  // Bonk, Pull! and Mixed Signals (6 Nov 2026): rows that add up to the score, costs included, when the stored counts
  // give exactly the stored score (engineBreakdown.ts); else the stored lines as before.
  const scored = engineScoreLines(type, extra, stored.lines, score, rev);
  const reveal = { ...stored, lines: scored ?? engineLines(type, stored.lines) };
  const shown = revealShown(reveal, score);
  const tiles = noTiles
    ? []
    : scored
    ? shown.tiles.filter((t) => !ENGINE_ROW_TILES.has(t.label) && !statRepeatsPart(t.label, shown.lines)).slice(0, 4)
    : [...shown.tiles.filter((t) => !statRepeatsPart(t.label, shown.lines)).slice(0, 4), ...costRows.filter((t) => t.value !== "0")];
  void practice;
  return (
    <div data-engine-breakdown="" className="flex shrink-0 flex-col items-center gap-1">
      {button ? (
      <Button
        variant="secondary"
        size={44}
        data-reveal-summary={open ? "open" : "closed"}
        aria-haspopup={partsInPlace ? undefined : "dialog"}
        aria-expanded={open}
        onClick={() => setOpen((o) => (partsInPlace ? !o : true))}
        className="reveal-see-breakdown"
      >
        <span className="reveal-see-breakdown-label">{partsInPlace && open ? "Hide breakdown" : "See breakdown"}</span>
      </Button>
      ) : null}
      {partsInPlace ? (
        open ? (
          <div data-reveal-parts-in-place="" className="reveal-parts-in-place w-full">
            <RevealBreakdownRows rows={breakdownRows(shown.lines, score)} play />
            {tiles.length ? <FactTiles facts={tiles} /> : null}
          </div>
        ) : null
      ) : (
        <BreakdownSheet open={open} onClose={() => setOpen(() => false)} score={score} rows={breakdownRows(shown.lines, score)} run={tiles} />
      )}
    </div>
  );
}

/** "Your run" on a puzzle's breakdown sheet: the round's time on its clock, or how far an unfinished round got. */
function puzzleRunFacts(kind: "finish" | "partial", msRemaining: number | undefined, limitMs: number, progress: string | null): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (kind === "finish" && msRemaining !== undefined && limitMs > 0) {
    out.push({ label: "Time", value: `${Math.max(0, Math.round((limitMs - msRemaining) / 1000))} s of ${Math.round(limitMs / 1000)}` });
  }
  if (progress) out.push({ label: "Progress", value: progress });
  return out;
}

/** Who else is in (a room's reveal): everyone's badge, "n of N finished" and when the results arrive. */
function RevealPlayers({ players, secondsLeft }: { players: RevealPlayer[]; secondsLeft: number }) {
  const cardOf = useRoomCardPlayer();
  const finished = players.filter((p) => p.score !== null).length;
  return (
    <div data-reveal-players className="flex shrink-0 items-center gap-2.5 pb-1">
      <span className="flex shrink-0 -space-x-1.5">
        {players.slice(0, 10).map((p) => (
          // One identity everywhere (13 Nov 2026): each player's mini card (a guest's colour and initial).
          <span
            key={p.slot}
            className={`inline-flex ${cardOf(p.slot, p.name) ? "rounded-[6px]" : "rounded-full"} ring-2 jz-ring-bg ${p.score === null ? "opacity-40" : ""}`} /* design-lint-ignore: the ring it had; square round a mini card */
          >
            <RoomMiniCard slot={p.slot} look={p.look} name={p.name} size={22} />
          </span>
        ))}
      </span>
      <FitText className="reveal-meta min-w-0 flex-1">
        {finished} of {players.length} finished, results in {secondsLeft}s
      </FitText>
    </div>
  );
}

/** The final round's reveal shows my own score only, so its foot says what comes next (puzzles and arcade games alike). */
function FinalRevealLine() {
  return <p data-reveal-final="" data-one-line="" className="reveal-meta shrink-0 pb-1 text-center">The winner is next</p>;
}

/** The only score on the reveal: the server's stored number, never a local calculation. */
export function StoredScore({ score, type }: { score: number | null; type: PuzzleType }) {
  // Inside the reveal meter (stage 4 PR 4.1) the number is drawn large with "points" under it.
  const inArc = useContext(InArcMeter);
  const scoreRef = useRef<HTMLParagraphElement>(null);
  usePerfectBurst(scoreRef, score, type);
  if (score === null) {
    return (
      <div data-reveal-score="pending" className="shrink-0">
        <LoadingLine label="Scoring…" size={24} />
      </div>
    );
  }
  // In the reveal meter's centre (stage 4 PR 4.1): the number large, "points" under it (the same words).
  if (inArc) {
    return (
      <p ref={scoreRef} data-reveal-score={score} className="arc-score shrink-0 whitespace-nowrap text-foreground animate-pop-in">
        <span className="arc-score-number">{score}</span>
        <span className="arc-score-label">{` ${revealScoreLabel(type, score)}`}</span>
      </p>
    );
  }
  return (
    <p ref={scoreRef} data-reveal-score={score} className="jz-score-m shrink-0 whitespace-nowrap text-foreground animate-pop-in">
      {score === 1 ? "1 point" : `${score} points`}
    </p>
  );
}

/**
 * Solved ✓, partly solved (amber half ring, shown with the stored points), or ✗ for zero.
 * Partial is a stored score above 0 that isn't fully correct; until the score lands an
 * unsolved round shows an empty ring so the mark never flips from ✗ to partial. Each mark is an image named in
 * words (7 Nov 2026, accessibility audit #7): its glyphs were hidden and its wrapper unnamed, so it was silent.
 */
/** Short screens (the 375 × 667 class): the shared reveal rows go compact so a game's own reveal keeps its size. */
export const SHORT_REVEAL_QUERY = "(max-height: 720px)";
function useShortReveal(): boolean {
  const [short, setShort] = useState(() => typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia(SHORT_REVEAL_QUERY).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(SHORT_REVEAL_QUERY);
    const update = () => setShort(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return short;
}

/**
 * The reveal's payoff row (phase 2 step 4 pass 2, the shared reveal layout): in practice, this game's mastery stars
 * (Easy, Classic, Hard) landing with the kit's "stars" (the one just earned among them: "Star earned"), and the
 * new-best badge with the kit's "newBest". Rooms show neither (their bests and stars are practice's).
 */
function RevealPayoff({ type, level, personalBest, starLine, stillSaving }: { type: string; level: unknown; personalBest: boolean; starLine: string | null; stillSaving: boolean }) {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    // Read once the server's answer for this run has been counted (as the best line beside it).
    const id = window.setTimeout(() => {
      const view = practiceProgressNow();
      const game = view?.games?.[type] as Record<string, { star?: boolean } | undefined> | undefined;
      const earned = game ? (["easy", "classic", "hard"] as const).filter((l) => game[l]?.star).length : 0;
      // A star this run earned counts even before the view catches up.
      setStars(Math.max(earned, starLine ? 1 : 0));
    }, 0);
    return () => window.clearTimeout(id);
  }, [type, level, starLine]);
  if (stars === null) return null;
  return (
    <div data-reveal-payoff className="reveal-payoff shrink-0">
      <FxStars earned={stars} total={3} label={`${stars} of 3 stars for this game`} />
      {starLine ? <span data-reveal-star-earned className="reveal-payoff-note">Star earned</span> : null}
      {stillSaving ? <span data-reveal-still-saving className="reveal-payoff-note">Still saving this run</span> : null}
      {personalBest ? <FxNewBest /> : null}
    </div>
  );
}

/** The band's steps, largest first. */
function bandRank(mode: BandMode): number {
  return mode === "full" ? 0 : mode === "compact" ? 1 : 2;
}

function Verdict({ correct, score, share = null, small = false }: { correct: boolean; score: number | null; share?: number | null; small?: boolean }) {
  // The score band's mark (answer reveal redesign) is 24 px beside the verdict line; elsewhere 44.
  const box = small ? "h-6 w-6" : "h-11 w-11";
  const glyph = small ? "h-4 w-4" : "h-7 w-7";
  if (!correct && score === null) {
    return <div data-verdict="pending" className={`${box} shrink-0 rounded-full border-2 border-border`} aria-hidden="true" />;
  }
  if (!correct) {
    // Stage 12's shared finish (4 Dec 2026, Joe: never a red cross): an outline ring in the game's colour, the arc
    // filled to the share achieved where the game has one. The headline beside it says what was achieved.
    const r = 8;
    const c = 2 * Math.PI * r;
    const filled = share === null ? 0 : Math.max(0, Math.min(1, share));
    return (
      <div data-verdict="miss" role="img" aria-label="Round over" className="flex flex-col items-center gap-1 animate-pop-in">
        <div className={`flex ${box} shrink-0 items-center justify-center rounded-full border-2 border-category-accent text-category-accent`}>
          <svg viewBox="0 0 24 24" className={`${glyph} -rotate-90`} aria-hidden="true">
            <circle cx="12" cy="12" r={r} fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="3" />
            {filled > 0 ? (
              <circle
                cx="12"
                cy="12"
                r={r}
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - filled)}
                className="animate-draw-stroke"
                style={{ ["--draw-length" as string]: c }}
              />
            ) : null}
          </svg>
        </div>
      </div>
    );
  }
  return (
    <div
      data-verdict="correct"
      role="img"
      aria-label="Solved"
      className={`flex ${box} shrink-0 items-center justify-center rounded-full border-2 animate-pop-in border-category-accent text-category-accent`}
    >
      <svg
        viewBox="0 0 24 24"
        className={glyph}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path
          d="m5 13 4.5 4.5L19 7"
          className="animate-draw-stroke"
          style={{ strokeDasharray: 30, ["--draw-length" as string]: 30 }}
        />
      </svg>
    </div>
  );
}

/**
 * The round reveal. A stored round of a deleted game (removedGames.ts) gets only
 * its name and the stored score; everything else gets the game's own reveal.
 */
export function AnswerReveal(props: AnswerRevealProps) {
  return isRemovedType(props.puzzle.type) ? <RemovedRoundReveal {...props} /> : <LiveAnswerReveal {...props} />;
}

/** Read-only: no board, no replay, no grading; never waits on "Scoring…". */
function RemovedRoundReveal({ round, totalRounds = TOTAL_ROUNDS, puzzle, myScore }: AnswerRevealProps) {
  return (
    <div data-removed-game={puzzle.type} className="flex min-h-0 flex-1 flex-col gap-2 animate-phase-in">
      <div className="flex items-center justify-between gap-2">
        <span className="shrink-0 font-mono jz-text-caption uppercase tracking-widest text-muted-foreground">
          Round {round} of {totalRounds}
        </span>
        <span className="min-w-0 flex-1 whitespace-normal break-words text-center font-display jz-text-label font-bold leading-none text-foreground">{puzzleName(puzzle.type)}</span>
      </div>
      <div className="flex w-full flex-1 flex-col items-center gap-2">
        <p data-reveal-score={myScore ?? "none"} className="shrink-0 font-mono jz-text-title font-bold tabular-nums text-primary">
          {myScore === null ? "No score" : `${myScore} ${myScore === 1 ? "point" : "points"}`}
        </p>
        <p className="text-center jz-text-label text-muted-foreground">{`This game is no longer in ${APP_NAME}; the stored score stands.`}</p>
      </div>
    </div>
  );
}

function LiveAnswerReveal({
  round,
  finalRound = false,
  totalRounds = TOTAL_ROUNDS,
  practice = false,
  puzzle,
  myAnswer,
  myCorrect,
  myReactionAvgMs,
  myMsRemaining,
  myScore: storedScore,
  held = false,
  myExtra,
  answersReady,
  players,
  personalBest,
  practiceBest,
  starLine = null,
  stillSaving = false,
  heroRun: heroRunAllowed = true,
  startedAt,
  now,
  revealMs,
  roomViewAt,
  solutionLock = null,
  onSameDeal,
  onPlayAgain,
  onBack,
  onPlayLevel,
  challenge,
}: AnswerRevealProps) {
  const myScore = held ? null : storedScore;
  const enter = useMomentEnter("fade");
  const revealLength = revealMs ?? puzzleRevealMs(puzzle);
  const practiceActions = practice && (onPlayAgain || onBack);
  // The step-up card: practice, a star earned on this run, and a level above this one (never rooms, rated or the Daily).
  const stepUp = practice && onPlayLevel && starLine ? levelAbove(puzzle.type, puzzleLevel(puzzle)) : null;
  const [engineOpen, setEngineOpen] = useState(false);
  // The breakdown sheet for a puzzle's stored parts (answer reveal PR 4): the band's score line opens it.
  const [partsOpen, setPartsOpen] = useState(false);
  // Race lanes on a puzzle round (stage 4 PR 4.8): rooms of 3 or more get "Who's ahead" in the header row, beside the
  // speaker (so nothing above or below the board grows: answer-board-size-check). It shows the lanes over the board,
  // which stays laid out underneath at its full size; a second tap goes back. Never in practice or the final round.
  // Nor while the show is on the room's TV, which says who's ahead itself (docs/live/tv-show.md).
  const showTv = useShowTv();
  const lanesOn = !practice && !finalRound && !!players && players.length >= RACE_LANES_FROM - (roomViewAt !== undefined ? 1 : 0) && !arcadeRevealOf(puzzle) && !showTv;
  const [roomView, setRoomViewState] = useState(false);
  // Joe's room reveal flow (5 Dec 2026): the reveal opens on the player's own board and score, then
  // ROOM_SLIDE_AFTER_LAND_MS after the score lands (the opening beat's landing, or the reveal's start without one) the
  // race lanes slide in over the board by themselves; a tap on "Who's ahead" stops that and toggles as before.
  const [autoLand, setAutoLand] = useState(0);
  const [roomArrived, setRoomArrived] = useState(false);
  const autoRoomView = useAutoRoomView(lanesOn, autoLand, () => {
    setRoomViewState(true);
    setRoomArrived(true);
  }, roomViewAt);
  const setRoomView = (next: (v: boolean) => boolean) => {
    autoRoomView.stop();
    setRoomViewState(next);
  };
  const secondsLeft = Math.max(
    0,
    Math.ceil((revealLength - Math.max(0, now - startedAt)) / 1000),
  );
  const def = puzzleDef(puzzle.type);
  const Reveal = GameReveal;
  // Stage 12's shared finish: on a miss the headline says what was achieved ("3 of 15 pairs"), from the game's figure
  // for the stored answer on the full puzzle (the loaded game module, which the board above needs anyway).
  const gameDef = useGameDef(puzzle.type);
  const achieved = useMemo(
    () => (myCorrect || myScore === null ? null : safeAchieved(gameDef?.achieved, puzzle, myAnswer ?? "")),
    [gameDef, puzzle, myAnswer, myCorrect, myScore],
  );
  const missShare = achieved ? achievedShare(achieved) : null;
  // Puzzle polish (3 Nov 2026): Don't Break the Chain takes the shared verdict row like every other puzzle (it hid the
  // mark and heading before); no puzzle owns the layout now.
  const puzzleOwnsRevealLayout = false as boolean;
  // Haptics (lib/haptics.ts) never play over a reveal: its boards, replays and verdict cues hold them.
  useIsoLayoutEffect(() => holdHaptics(), []);
  const cued = useRef(0);
  const scoreCue = useRef<number | undefined>(undefined);
  const solvedBoard = useRef<HTMLDivElement>(null);
  useSolveFlourish(solvedBoard, puzzle.type, answersReady && myScore !== null && myCorrect);
  const [sharedSwitch, setSwitchState] = useState<SwitchState | null>(null);
  // Short phones (the 375 × 667 class): the score band's full arc is 150 px there, 164 on taller phones.
  const shortReveal = useShortReveal();
  // Computer and tablet (PR 5): the score column beside the board, or the large arc on an upright tablet.
  const { wide, partsInPlace } = useRevealWide();
  useRevealLabels(solvedBoard);
  const revealCard = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  useRevealFit(solvedBoard, revealCard, trayRef);
  useRevealMore(solvedBoard);
  // The reveal sequence (stage 4 PR 4.3, src/lib/results/timings.ts): on arcade reveals the arc charging with its holds,
  // the tiers and their living words; on puzzle reveals the opening beat (openingBeat.ts, Joe 1 Dec 2026), which ends in
  // the verdict row's dial. Once per round. The score's sting and the announcer wait for the landing, the Captain for
  // the end, on a round that plays it.
  const arcadeBranch = arcadeRevealOf(puzzle);
  const beatKey = `${practice ? "practice" : "round"}:${puzzle.type}:${round}:${startedAt}`;
  const beatFor = useRef<string | null>(null);
  const beatPlan = () => (beatFor.current === beatKey && myScore !== null ? sequencePlan(myScore, arcadeBranch ? "arcade" : "puzzle") : null);
  const beatLand = () => Math.round(beatPlan()?.land ?? 0);
  const beatEnd = () => beatPlan()?.end ?? 0;

  useEffect(() => {
    if (myScore === null || cued.current === round) return;
    cued.current = round;
    stopMusicExcept("music_reveal", 200);
    // An answer reopened from the Daily, challenge or archive results (heroRun false; Joe's decision of 6 Dec 2026, N015): one
    // sound of its own in place of the verdict's and the score's sounds (their visuals still play), once its file has decoded.
    const reopened = !heroRunAllowed && cueHasFile("moment.reveal.reopened");
    if (reopened) playCueSlot("moment.reveal.reopened");
    // One verdict (none for partial credit), then the score cue 0.35 s later.
    if (reopened) {
      if (myCorrect) visualFx("onCorrect", undefined, def.theme);
      else if (myScore <= 0) visualFx("onWrong", undefined, def.theme);
    } else if (!solutionLock && puzzle.type === "bomb" && bombRevealExploded(puzzle, myAnswer)) {
      playSound("pz_bomb_explode");
    } else if (myCorrect) {
      // Joe's pick for a solved verdict (Lane D moments, group 4, N168): its own sound in place of the generic `correct` once decoded.
      correctOr("moment.reveal.solved", () => fx.onCorrect(undefined, def.theme), def.theme);
    } else if (myScore <= 0) {
      fx.onWrong(undefined, def.theme);
    }
    const score = myScore;
    scoreCue.current = window.setTimeout(() => (reopened ? visualFx("onRevealScore", score, def.theme) : fx.onRevealScore(score, def.theme)), REVEAL_SCORE_DELAY_MS + beatLand());
  }, [round, myCorrect, myScore, puzzle.type, def.category]);
  useEffect(() => () => window.clearTimeout(scoreCue.current), []);
  // The announcer (src/lib/fx/announcer.ts): one line for this player's own stored score of 175 or more, just after
  // the score's sting; never on a reveal reopened later (heroRun false), once per round.
  useEffect(() => {
    if (myScore === null) return;
    const key = `${practice ? "practice" : "round"}:${puzzle.type}:${round}:${startedAt}`;
    const said = announceRoundResult(key, myScore, heroRunAllowed, REVEAL_SCORE_DELAY_MS + ANNOUNCER_AFTER_STING_MS + beatLand());
    return () => said?.cancel();
  }, [myScore, round, startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Celebrations (src/lib/fx/celebrations.ts), once per round, just after the score lands, ending with
  // the reveal: a round score of HERO_RUN_SCORE or more sends the hero running along the bottom;
  // 190–199 brings it on to dance (heroDance); 200 sends it round the screen
  // (heroGrand). A tap anywhere skips it (the tap still reaches whatever is under it: the layer is
  // pointer-events none and the listener only observes).
  const celebrate = useCelebrationsOn();
  const scope = useCelebrationScope();
  const revealRoot = useRef<HTMLDivElement>(null);
  useRoomArrival(roomArrived, () => revealRoot.current?.querySelector("[data-race-lanes-view]"));
  const [beat, setBeat] = useState<"off" | "run" | "glide" | "settle">("off");
  // The band's word pulses once the beat that rolled it has handed over (reel.ts); never without a beat.
  const [bandPulse, setBandPulse] = useState(false);
  useEffect(() => {
    if (beat === "settle") setBandPulse(true);
  }, [beat]);
  const [arcadeSequence, setArcadeSequence] = useState(false);
  const dialRef = useRef<HTMLElement | null>(null);
  // Decided before the first paint the score lands in, so the settled screen never flashes first. Rooms play it only
  // with the beat's time and a second to spare left in the reveal; practice has no countdown.
  useIsoLayoutEffect(() => {
    if (myScore === null || beatFor.current === beatKey) return;
    const leftMs = practice ? Infinity : revealLength - Math.max(0, now - startedAt);
    // A puzzle beat needs its whole length and a second; an arcade sequence its landing and a second (its word's pulses
    // may run on into the next phase).
    const needMs = (arcadeBranch ? sequencePlan(myScore, "arcade").land : BEAT.endMs) + 1000;
    const allowed =
      leftMs >= needMs &&
      beatAllowed({
        celebrate,
        fresh: heroRunAllowed,
        reducedMotion: prefersReducedMotion(),
        batterySaver: batterySaverOn(),
        automated: beatAutomated(),
        score: myScore,
      });
    if (!allowed) return;
    beatFor.current = beatKey;
    if (arcadeBranch) {
      setArcadeSequence(true);
      return;
    }
    setAutoLand(Math.round(sequencePlan(myScore, "puzzle").land));
    setBeat("run");
  }, [myScore, beatKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Option B's beat (HANDOVER.md "Score and motion"): the strip's number counts to the stored score on the puzzle row's
  // timeline (land 550 ms), the board still; a tap skips to the end. Decorative frames only.
  const stripSeq = useRevealSequence(!arcadeBranch && (beat === "run" || beat === "glide"), myScore, "puzzle");
  const stripScoreRef = useRef<HTMLParagraphElement>(null);
  usePerfectBurst(stripScoreRef, stripSeq.plan && !stripSeq.landed ? null : myScore, puzzle.type);
  const stripStarted = useRef(false);
  useEffect(() => {
    if (beat !== "run" && beat !== "glide") {
      stripStarted.current = false;
      return;
    }
    if (!stripSeq.done) stripStarted.current = true;
    if (!stripStarted.current) return;
    if (beat === "run" && stripSeq.landed) setBeat("glide");
    if (stripSeq.done) setBeat("settle");
  }, [beat, stripSeq.landed, stripSeq.done]);
  useEffect(() => {
    if (beat !== "settle") return;
    const id = window.setTimeout(() => setBeat("off"), 200);
    return () => window.clearTimeout(id);
  }, [beat]);
  /** The hero's reserved strip (above the score), shown only when this score earns a hero moment. */
  const heroSpot = celebrate && heroRunAllowed && heroRunEarned(myScore);
  // Practice: the account's best for the game on its level (the server's; read once the score has landed and been counted).
  // Practice says so itself; undefined (nothing known yet) shows no line, never "First go" to a player who has played.
  const best = useMemo(() => {
    if (!practice || myScore === null || practiceBest !== undefined) return practiceBest;
    const progress = practiceProgressNow();
    return progress ? bestOf(progress, puzzle.type, levelOf((puzzle as { level?: unknown }).level)) : undefined;
  }, [practice, myScore, practiceBest, puzzle]);
  useEffect(() => {
    if (!celebrate || !heroRunAllowed || !heroRunEarned(myScore)) return;
    const moment = heroMomentFor(myScore);
    // The tier moment replaces the Captain's run and dance on a reveal that plays the sequence (approved, PR 4.3).
    if (beatFor.current === beatKey && moment !== "grand") return;
    const key = `${practice ? "practice" : "round"}:${puzzle.type}:${round}:${startedAt}`;
    let skipTimer = 0;
    const skip = () => {
      skipCelebration(scope);
      stopListening();
    };
    const stopListening = () => {
      window.clearTimeout(skipTimer);
      window.removeEventListener("pointerdown", skip, true);
    };
    const timer = window.setTimeout(() => {
      if (!claimHeroRun(key)) return;
      // The reserved spot (3 Nov 2026): the hero keeps to its own strip, never over a board, a line or a button.
      const spot = revealRoot.current?.querySelector("[data-hero-spot]") ?? null;
      if (moment === "grand") heroGrand(scope, spot);
      else if (moment === "dance") heroDance(scope, spot);
      else heroRun(scope, spot);
      const lasts = celebrationCalm() ? (moment === "run" ? 0 : HERO_STILL_MS) : moment === "grand" ? HERO_GRAND_MS : moment === "dance" ? HERO_DANCE_MS : HERO_RUN_MS;
      if (!lasts) return;
      window.addEventListener("pointerdown", skip, { capture: true, passive: true });
      skipTimer = window.setTimeout(stopListening, lasts);
    }, REVEAL_SCORE_DELAY_MS + 250 + beatEnd());
    return () => {
      window.clearTimeout(timer);
      stopListening();
    };
  }, [celebrate, myScore, round, startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // The score line and practice's best (in the score band's column).
  // The Word gameplay build (22 Dec 2026): Forage and Nucleus have a target now, so a run short of it says how far it got.
  const finishOnly = FINISH_ONLY_TYPES.has(puzzle.type) && (myCorrect || !usesWordPlay(puzzle));
  const scoreLineShown = myScore !== null && Boolean(storedScoreParts(myExtra)) && !REVEAL_SHOWS_PARTS.has(puzzle.type) && !(finishOnly && storedScoreParts(myExtra)!.kind === "partial");
  const scoreLineMin = puzzle.type === "tubes" ? 11 : 10;
  // Option B (Dec 2026): the strip's Breakdown (and the strip itself) opens the parts; on a computer they open in place under
  // the strip, elsewhere the breakdown sheet. The parts' words ride in the strip's line.
  const partsText = scoreLineShown
    ? `${scorePartsText(storedScoreParts(myExtra)!)}${storedScoreParts(myExtra)!.kind === "partial" && partialProgressNote(puzzle, myExtra) ? ` · ${partialProgressNote(puzzle, myExtra)}` : ""}`
    : null;
  const revealLines = (
    <>
      {scoreLineShown && partsInPlace && partsOpen ? (
        <div data-reveal-parts-in-place="" className="reveal-parts-in-place">
          <RevealBreakdownRows rows={puzzlePartRows(storedScoreParts(myExtra)!, myScore!, usesStandard(puzzle) ? STANDARD_FINISH : null)} play />
        </div>
      ) : null}
      {scoreLineShown && !partsInPlace ? (
        <BreakdownSheet
          open={partsOpen}
          onClose={() => setPartsOpen(false)}
          score={myScore!}
          rows={puzzlePartRows(storedScoreParts(myExtra)!, myScore!, usesStandard(puzzle) ? STANDARD_FINISH : null)}
          run={puzzleRunFacts(storedScoreParts(myExtra)!.kind, myMsRemaining, puzzleTimeLimitMs(puzzle), storedScoreParts(myExtra)!.kind === "partial" ? partialProgressNote(puzzle, myExtra) : null)}
        />
      ) : null}
    </>
  );
  // Option B's head (signed Dec 2026; docs/design/answer-reveal/round-3/HANDOVER.md "Background and header"): the live
  // header's Hybrid A shape. A room's ring drains with the reveal's seconds, shown beside it; practice's ring is static and the
  // right shows one milestone (new best, a star, a first go, else the best), read from the same reads as before.
  const engineStrip = PUZZLE_REVEAL_ENGINE_TYPES.has(puzzle.type) && myScore !== null && Boolean(myExtra?.["reveal"]);
  const milestone =
    practice && myScore !== null && (best !== undefined || personalBest || starLine)
      ? personalBest
        ? "New best"
        : starLine
          ? "Star earned"
          : best === null
            ? "First go"
            : `Best ${best}`
      : null;
  const head = (
    <RevealHead
      motif={<GameMotif type={puzzle.type} size={28} data-reveal-motif="" />}
      name={def.name}
      context={practice ? `Practice · ${LEVEL_LABEL[puzzleLevel(puzzle)]}` : finalRound ? "Final round" : `Round ${round} of ${totalRounds}`}
      progress={practice ? null : secondsLeft / Math.max(1, revealLength / 1000)}
      right={
        challenge && !practice ? (
          challenge
        ) : practice ? (
          milestone ? (
            <span data-reveal-meta="" data-reveal-best="" className="reveal-head-milestone">
              {personalBest || starLine ? <Icon name="star" size={18} /> : null}
              {milestone}
            </span>
          ) : null
        ) : (
          <span data-reveal-meta="" aria-label={`${secondsLeft} seconds left`} className="reveal-head-seconds">
            <Icon name="timer" size={18} />
            {secondsLeft}s
          </span>
        )
      }
      actions={
        <>
          {lanesOn ? (
            <button
              type="button"
              data-race-lanes-toggle=""
              className="press game-frame-icon-button flex h-11 w-11 items-center justify-center text-foreground"
              aria-label="Who’s ahead"
              aria-pressed={roomView}
              aria-description={roomView ? "Show the answer again" : undefined}
              title={roomView ? "Back to the answer" : "Who’s ahead"}
              onClick={() => setRoomView((v) => !v)}
            >
              <Icon name={roomView ? "back" : "leaderboard"} size={20} />
            </button>
          ) : null}
          <MuteToggle variant="speaker" />
        </>
      }
    />
  );
  // A game's own views on the stage (useRevealViews, P2): the template draws their control; the shared Solution /
  // Yours switch steps aside while a game has them.
  const gameViews = useGameViewsHost();
  // What the board shows: a game's own Solution / Yours view (A2, 27 Nov 2026: the heading follows it), else the shared switch.
  const switchState = gameViewsHeading(gameViews.current) ?? sharedSwitch;
  // The arcade reveal's payoff (phase 2 step 4 pass 2): practice's stars and new best above its score (the puzzle
  // reveal draws them in its score band).
  const payoff =
    practice && myScore !== null && answersReady ? (
      <RevealPayoff type={puzzle.type} level={(puzzle as { level?: unknown }).level} personalBest={Boolean(personalBest)} starLine={starLine} stillSaving={stillSaving} />
    ) : null;
  return (
    <div ref={revealRoot} data-skin="room" data-reveal-held={held ? "" : undefined} data-answer-reveal data-motion-settle="" {...enter} data-hero-earned={heroSpot ? "" : undefined} data-beat={beat === "off" ? undefined : beat} className="relative flex min-h-0 flex-1 flex-col gap-2.5 px-3 text-left">
      {/* Practice's new best (arcade too); rooms keep ArcadeReveal's room-best record. */}
      {practice && (personalBest || starLine) && myScore !== null ? <NewBestMoment starLine={starLine} /> : null}
      {arcadeRevealOf(puzzle) ? (
        <ArcadeReveal
          sequence={arcadeSequence}
          header={head}
          aboveScore={payoff}
          summaryVisual={hasArcadeSummary(puzzle) ? <Reveal puzzle={puzzle} myAnswer={myAnswer} myCorrect={myCorrect} myReactionAvgMs={myReactionAvgMs} myMsRemaining={myMsRemaining} timeLimitMs={puzzleTimeLimitMs(puzzle)} myExtra={myExtra ?? null} /> : undefined}
          practice={practice}
          best={best}
          puzzle={puzzle}
          myAnswer={myAnswer}
          myScore={myScore}
          nearMissLine={nearMiss(puzzle.type, myExtra)}
          costRows={storedCostRows(puzzle.type, myExtra, puzzle.type === "clayshoot" ? puzzle.clayRev : undefined)}
          personalBest={practice ? false : undefined}
          round={round}
          roomViewAt={roomViewAt}
          footer={finalRound && !practice && (players?.length ?? 0) <= 1 ? <FinalRevealLine /> : undefined}
          myReveal={(myExtra?.["reveal"] as ArcadeRevealData | undefined) ?? null}
          players={
            players ?? [
              { slot: 0, name: "You", isMe: true, score: myScore, reveal: (myExtra?.["reveal"] as ArcadeRevealData | undefined) ?? null },
            ]
          }
        />
      ) : (
      <RevealScreen
        kind="puzzle"
        data-reveal-wide={wide ?? undefined}
        header={head}
        score={
      /* The score strip (option B, signed Dec 2026): the stored number, the headline (the tier word from 150, the outcome under
         it) over one line of detail, and Breakdown; the 3 px line along its foot. The board below keeps at least main's size
         (answer-board-size-check): the strip is shorter than the band it replaces. The Captain's lane runs along its foot. */
      <>
      <ScoreStrip
        data-reveal-band="strip"
        data-reveal-band-wide={wide ?? undefined}
        score={myScore}
        shown={stripSeq.plan ? stripSeq.value : myScore}
        scoreRef={stripScoreRef}
        hero={heroSpot ? <HeroLane /> : null}
        word={
          myScore === null ? null : topTier(myScore) ? (
            <TierReel score={myScore} value={stripSeq.value} rolling={!!stripSeq.plan && !stripSeq.landed} pulse={bandPulse} sound={false} data-reveal-word="tier" className="reveal-band-word reveal-band-tier" />
          ) : (
            <StripWord data-reveal-word="low">{verdictLine(myCorrect, myScore, myMsRemaining, puzzleTimeLimitMs(puzzle), finishOnly ? puzzle.type : undefined, achieved)}</StripWord>
          )
        }
        line={
          myScore === null ? null : (
            <span data-verdict-row="" className="block min-w-0">
              {topTier(myScore) ? (
                <FitText min={10} className="reveal-verdict">
                  {verdictLine(myCorrect, myScore, myMsRemaining, puzzleTimeLimitMs(puzzle), finishOnly ? puzzle.type : undefined, achieved)}
                </FitText>
              ) : partsText ? (
                <FitText min={scoreLineMin} data-reveal-score-line="" className="reveal-score-line">
                  {partsText}
                </FitText>
              ) : nearMiss(puzzle.type, myExtra) ? (
                <FitText min={10} data-reveal-near-miss="" className="reveal-band-near">
                  {nearMiss(puzzle.type, myExtra)}
                </FitText>
              ) : !solutionLock ? (
                <FitText min={10} data-reveal-heading="" className="reveal-meta">
                  {revealHeading(puzzle, myCorrect, switchState)}
                </FitText>
              ) : null}
            </span>
          )
        }
        breakdown={scoreLineShown || engineStrip}
        breakdownOpen={scoreLineShown ? partsOpen : engineOpen}
        breakdownLabel={partsText ?? undefined}
        onBreakdown={() => (scoreLineShown ? setPartsOpen((o) => (partsInPlace ? !o : true)) : setEngineOpen((o) => (partsInPlace ? !o : true)))}
        data-reveal-parts-tap={scoreLineShown ? "" : undefined}
        summary={scoreLineShown || engineStrip ? ((scoreLineShown ? partsOpen : engineOpen) ? "open" : "closed") : undefined}
      />
      {revealLines}
      </>
        }
        stage={
        <>
        {/* Race lanes over the board while "Who's ahead" is on (stage 4 PR 4.8); the board below keeps its layout. */}
        {lanesOn && roomView ? (
          <div data-race-lanes-view="" className="race-lanes-over">
            {players!.length < RACE_LANES_FROM ? (
              <HeadToHead players={players!.map((p) => ({ slot: p.slot, name: p.name, isMe: p.isMe, look: p.look, score: p.isMe ? myScore : p.score }))} type={puzzle.type} />
            ) : (
              <RaceLanes players={players!.map((p) => ({ slot: p.slot, name: p.name, isMe: p.isMe, look: p.look, score: p.isMe ? myScore : p.score }))} type={puzzle.type} />
            )}
          </div>
        ) : null}
        {/* The board fills the template's stage box; the tray behind its card hugs what the card draws (useRevealFit,
           until each family's boards draw at the box's size: S5). */}
        <div ref={solvedBoard} data-skin-off data-race-hidden={lanesOn && roomView ? "" : undefined} className="answer-reveal-content relative isolate flex w-full min-h-0 flex-1 flex-col items-center justify-start overflow-x-hidden overflow-y-auto text-base animate-rise-settle">
          <div ref={trayRef} aria-hidden="true" data-reveal-tray className="reveal-tray" />
          {/* Drawn from the first frame (P2, 22 Nov 2026): while a room's board is still on its way, its row is held. */}
          {answersReady && !solutionLock ? <SolutionSwitch type={puzzle.type} root={solvedBoard} onChange={setSwitchState} off={gameViews.groups.length > 0} /> : !solutionLock && gameViews.groups.length === 0 ? (
            <SolutionSwitch type={puzzle.type} root={solvedBoard} onChange={setSwitchState} pending />
          ) : null}
          {/* The card: the game's board and every line it draws, measured and scaled as one (useRevealFit). */}
          <div ref={revealCard} data-reveal-card="" className="reveal-card">
          {/* An engine game's own summary line only while its breakdown is folded away (a room's "See breakdown"). */}
          {answersReady && solutionLock ? (
            <SolutionLocked text={solutionLock} />
          ) : answersReady ? (
            <RevealGameViewsProvider value={gameViews.host}>
            <Reveal
              onWin={() => gameFx("win", revealCard.current)}
              puzzle={puzzle}
              myAnswer={myAnswer}
              myCorrect={myCorrect}
              myReactionAvgMs={myReactionAvgMs}
              myMsRemaining={myMsRemaining}
              timeLimitMs={puzzleTimeLimitMs(puzzle)}
              validRows={Array.isArray(myExtra?.["validRows"]) ? (myExtra["validRows"] as number[]) : undefined}
              scoreParts={storedScoreParts(myExtra)}
              myExtra={myExtra ?? null}
            />
            </RevealGameViewsProvider>
          ) : !answersReady ? (
            <div data-reveal-waiting="" className="flex justify-center">
              <LoadingLine label="Revealing" size={24} />
            </div>
          ) : null}
          </div>
        </div>
        </>
        }
        viewControl={gameViews.groups.length ? { groups: gameViews.groups, onChange: gameViews.setView } : null}
        breakdown={
          /* Engine games on the puzzle reveal (P2, for A2's G6): their stored breakdown in the template's breakdown slot,
             under the stage, open (practice) or behind "See breakdown" (rooms). */
          PUZZLE_REVEAL_ENGINE_TYPES.has(puzzle.type) ? (
            <EngineBreakdown button={false} type={puzzle.type} rev={puzzle.type === "clayshoot" ? puzzle.clayRev : undefined} open={engineOpen} setOpen={setEngineOpen} extra={myExtra ?? null} score={myScore} practice={practice} costRows={storedCostRows(puzzle.type, myExtra, puzzle.type === "clayshoot" ? puzzle.clayRev : undefined)} noTiles={ENGINE_OWN_REVEAL_TYPES.has(puzzle.type)} />
          ) : undefined
        }
        footer={
          players && players.length > 1 ? (
            <RevealPlayers players={players} secondsLeft={secondsLeft} />
          ) : finalRound && !practice ? (
            <FinalRevealLine />
          ) : undefined
        }
      />
      )}
      {practiceActions ? <PracticeJoules /> : null}
      {practiceActions && onSameDeal ? <SameDealRow onSameDeal={onSameDeal} /> : null}
      {practiceActions && stepUp ? (
        <StepUpCard type={puzzle.type} level={puzzleLevel(puzzle)} next={stepUp} onNext={() => onPlayLevel?.(stepUp)} onPlayAgain={onPlayAgain} onBack={onBack} challenge={challenge} />
      ) : practiceActions ? (
        <PracticeRevealActions onPlayAgain={onPlayAgain} onBack={onBack} challenge={challenge} />
      ) : null}
      <DevDiagnostics extra={myExtra ?? null} />
    </div>
  );
}
