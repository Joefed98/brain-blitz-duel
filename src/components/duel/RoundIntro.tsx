import { LIVE_STILLS, RACE_STILLS } from "@/lib/live/match/screens";
import { liveKeyOf, liveWordsOf } from "@/lib/live/match/words";
import { preloadThreeView } from "@/lib/three/gate";
import { puzzleLevel } from "@/lib/levels/levels";
import { puzzleDef, puzzleName, puzzleTimeLimitMs, typeTimeLimitMs, usesArcadeClock } from "@/lib/duel/catalogue";
import { levelOfPuzzle } from "@/lib/levels/levels";
import { preloadStrategyArt } from "@/lib/arcade/strategyArt";

/** Which rendered Strategy images each game draws (public/strategy/; strategy_art.py). */
const STRATEGY_ART_PREFIXES: Partial<Record<string, readonly string[]>> = {
  tilt: ["tilt-", "marble-gloss"],
  matchup: ["gem-"],
  bubble: ["reef-", "bubble-"],
  inkbridge: ["inkbridge-", "bow-"],
  balltrack: ["bt-", "marble-gloss"],
};
import { useGameDef } from "@/lib/duel/gameLoader";
import { FitText } from "@/components/app/FitText";
import { GameIntroExample } from "@/components/duel/GameParts";
import { levelStarsOf } from "@/lib/practice/progress";
import { practiceProgressNow } from "@/lib/practice/useProgress";
import { INTRO_COUNTDOWN_MS, INTRO_MS, TOTAL_ROUNDS, type PuzzleType } from "@/lib/duel/types";
import type { Outcome } from "@/lib/duel/scoring";
import type { PuzzleData } from "@/lib/duel/types";
import { Button as JzButton, Icon, LevelMark, Stars } from "@/design/components";
import { levelsOf } from "@/lib/levels/gameLevels";
import { useContext, useEffect, useLayoutEffect, useRef, useState, lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { fx } from "@/lib/fx";
import { roundMusicFor } from "@/lib/fx/theme";
import { serverNow } from "@/lib/duel/clock";
import { songSoundFor } from "@/lib/arcade/beatSongTuning";
import { loadGameSounds, prepareBeatTrack, prepareRoundMusic, startMusic, stopMusic, stopMusicIf } from "@/lib/sound";
import { preloadGameData, useGameDataReady } from "@/lib/duel/gamePreload";
import { useGameSoundsReady } from "@/lib/useGameSoundsReady";

import { CATEGORY_NAMES, FrameName } from "./GameFrame";
import { GameMotif } from "@/design/components/GameMotif";
import { hasMotif } from "@/lib/gameFrame/motif";
import { GameMenu } from "./GameMenu";
import { useVertigoIntro, VertigoSteerChoice } from "./VertigoSteerChoice";
import { RoomChatSlot } from "./RoomFooter";
import { Dots } from "./Dots";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import { PuzzleInstructions } from "./PuzzleInstructions";
import { hasIntroDemo, IntroDemo, introDemoAspect, useArcadeIntroDemo } from "./IntroDemo";
import { PuzzleIntroDemo, usePuzzleDemo } from "./PuzzleDemo";
import { IntroStage } from "./IntroStage";
import { StagedDemo, stagedAspect, useStagedDemo } from "./StagedDemo";
import { useDesktop } from "@/lib/desktop";
import { useLandscapeChosen } from "@/lib/gameFrame/landscape";
import { screenKeys } from "@/lib/desktopKeys";
import { countdownStrike, goStrike } from "@/lib/fx/celebrations";
import { useCelebrationsOn } from "@/components/fx/useCelebration";
import { useRichMoments } from "@/components/fx/useMomentEnter";
import "@/components/moments/roundStrip.css";
import { isFinalRound } from "@/components/moments/lastRoundSignal";
import { CountdownCharge } from "@/components/moments/CountdownCharge";
import { CountdownPreview } from "@/components/moments/CountdownPreview";
import { useGoRelease } from "@/components/moments/useGoRelease";
import { armStart, onGo } from "@/components/moments/startGate";
import "@/components/moments/introHero.css";
import { haptic } from "@/lib/haptics";
import { useReducedMotion } from "@/lib/motion";
import { soundCue } from "@/lib/fx/soundCues";
import { noteGameMet } from "@/lib/games/met";
import { GuideArrow, GuideView } from "@/components/guide/GuideView";
import { useGuideLoad, useGuideRun } from "@/components/guide/useGuide";
import { guideFits, guidesShown } from "@/lib/guides";

/* Game code arrives with the game (speed fix 1, Nov 2026): these build a deal or load a game's art while the intro
   is up, fetching that game's sim or art chunk on first use, never with the room screen. */
const prepareSwingCourse = (seed: number, rev?: number, level?: unknown) =>
  // swingRev 24 (the race through the forest) has a course of its own.
  (rev ?? 0) >= 24 ? void Promise.all([import("@/lib/arcade/grapplerCourse"), import("@/lib/arcade/grapplerLevels")]).then(([c, l]) => c.grCourse(seed, l.grLevelOf(level))).catch(() => undefined) : void import("@/lib/arcade/swing").then((m) => m.prepareSwingCourse(seed, rev, level)).catch(() => undefined);
const prepareFlipCourse = (seed: number, rev: number | undefined, level: unknown) => void import("@/lib/arcade/flip").then((m) => m.prepareFlipCourse(seed, rev, level)).catch(() => undefined);
const prepareMoonTower = (seed: number, rev: number | undefined, level: unknown) => void import("@/lib/arcade/moonRace").then((m) => m.moonAnyGameFor(rev, level).init(seed)).catch(() => undefined);
const prepareInkLevels = (seed: number, rev?: number | null, level?: unknown) => void import("@/lib/arcade/inkBridge").then((m) => m.prepareInkLevels(seed, rev, level)).catch(() => undefined);
const mgDeal = (seed: number) => void import("@/lib/arcade/cards/muggins").then((m) => m.mgDeal(seed)).catch(() => undefined);
const pyDeal = (seed: number) => void import("@/lib/arcade/cards/pyramid").then((m) => m.pyDeal(seed)).catch(() => undefined);
const preloadGameArt = (type: string) => import("@/lib/arcade/gameArt.renderer").then((m) => m.preloadGameArt(type)).catch(() => undefined);

/** A phone that first draws the 3-2-1 with less than this left has missed part of it: it shows no numbers (24 Dec 2026). */
const WHOLE_COUNT_MS = 2_400;
/** The round is this late after the count (a room's step still on its way): the screen says it is connecting. */
const CONNECTING_AFTER_MS = 900;

/**
 * The demo box (IntroStage) is never squeezed below this height (px) while a smaller
 * text step is left: past it the intro steps GOAL / HOW / SCORE down a size
 * (data-compact 1, then 2) instead, so the text always fits above READY with
 * no scrolling and the picture stays readable. The box's size comes from the text
 * alone, never from the demo, so it is the same with a demo, while one loads and without.
 */
const INTRO_VISUAL_MIN_PX = 170;
const INTRO_COMPACT_STEPS = 2;

interface RoundIntroProps {
  round: number;
  type: PuzzleType;
  /** Shared timestamp the intro is timed from. */
  startedAt: number;
  now: number;
  outcomes: Outcome[];
  /** Ready state, driven by the server. Practice mode leaves these off. */
  ready?: boolean;
  readyCount?: number;
  activeCount?: number;
  /** In a two-player room, the other player's name for "Waiting for Sam" (copy pass 2). */
  waitingFor?: string | undefined;
  onReady?: () => void;
  practice?: boolean;
  deviceBest?: number | null;
  onBack?: () => void;
  /** This round's public puzzle, for puzzle-specific intro lines. */
  puzzle?: PuzzleData | null;
  /** False while `puzzle` is only a match's brief (its board lands at the 3-2-1): nothing is drawn from it yet. */
  dealt?: boolean;
  /** The room's round count; its last round announces "final round". */
  totalRounds?: number;
  /**
   * False where the intro waits for READY (an async room's round, played on the player's own
   * clock, or a game met for the first time in Practice): no "auto-start in" line. Rooms and practice keep it.
   */
  autoStart?: boolean;
  /** A control in the header before the sound button (a room guest's or the daily's "⋯" menu). */
  topAction?: ReactNode;
  /**
   * Practice: this intro is being drawn under the loading screen's still (screenHold.ts). Its 3-2-1 has not begun, so no
   * number, tick or strike yet; `now` stands still until it is let go.
   */
  held?: boolean;
}

const stills = new Map<string, ComponentType>();
const liveStill = (key: string): ComponentType | null => {
  const load = LIVE_STILLS[key] ?? RACE_STILLS[key];
  if (load && !stills.has(key)) stills.set(key, lazy(load));
  return stills.get(key) ?? null;
};

/** 3, 2 and 1 as they are heard and felt: a light tick each (lib/haptics.ts). The live match's own count (useLiveCount.ts) is the same. */
export function countFelt(secondsLeft: number, theme: ReturnType<typeof puzzleDef>["theme"]): void {
  fx.onCountdown(secondsLeft, theme);
  haptic("tick");
}
/** GO as it is felt: a firmer one, when `onGo` says. */
export const goFelt = <T,>(onGo: (fn: () => void) => T): T => onGo(() => haptic("go"));

export function RoundIntro({
  round,
  type,
  startedAt,
  now,
  totalRounds = TOTAL_ROUNDS,
  ready = false,
  readyCount = 0,
  activeCount = 0,
  waitingFor,
  onReady,
  practice = false,
  deviceBest = null,
  onBack,
  puzzle = null,
  dealt = true,
  autoStart = true,
  topAction,
  held = false,
}: RoundIntroProps) {
  // In a room, the footer's chat button (RoomChatSlot), beside the countdown and Ready.
  const chatButton = useContext(RoomChatSlot);
  const elapsed = Math.max(0, now - startedAt);
  const remaining = Math.max(0, INTRO_MS - elapsed);
  // A round played live counts down on its own court, once both players are there (live/games/): here its instructions stay up.
  const live = liveWordsOf(puzzle);
  const LiveStill = live ? liveStill(liveKeyOf(puzzle)!) : null;
  const countMs = live ? 0 : INTRO_COUNTDOWN_MS;
  /** The countdown's own layout is up. */
  const atCount = !live && remaining <= INTRO_COUNTDOWN_MS;
  /** The count the player sees and hears. */
  const counting = atCount && !held;
  const secondsLeft = Math.max(1, Math.ceil(remaining / 1000));
  const autoSeconds = Math.max(0, Math.ceil((remaining - countMs) / 1000));
  const savedPuzzleDemo = usePuzzleDemo(type);
  // A puzzle demo frames its content (demoBounds.ts): the box takes that shape once the demo reports it (lane B, PR 2).
  const [demoAspect, setDemoAspect] = useState<number | null>(null);
  useLayoutEffect(() => setDemoAspect(null), [type]);
  // Ascend's Expert counts down: the Normal demo rises, so its own example shows (docs/gameplay/games/numhunt.md).
  const countsDown = puzzle?.type === "numhunt" && puzzle.descending === true;
  const puzzleDemo = hasIntroDemo(type) || countsDown ? null : savedPuzzleDemo;
  // Engine games play their demo once a recorded one is there; until then, and for good when it is
  // stopped or missing, the same box shows the game's still (IntroStage), so the intro never moves.
  const savedArcadeDemo = useArcadeIntroDemo(type);
  // A level other than Normal (the Cards & Board levels): the saved demo shows Normal's game, so the still shows instead.
  // A live round is another game than its demo.
  const atLevel = live !== null || (puzzle ? levelOfPuzzle(puzzle) !== null : false);
  const arcadeDemo = hasIntroDemo(type) && savedArcadeDemo !== "pending" && !atLevel ? savedArcadeDemo : null;
  // The staged demo (24 Dec 2026), where one is saved, in place of both: Normal's, as they are.
  const savedStagedDemo = useStagedDemo(type);
  const stagedDemo = atLevel || countsDown ? null : savedStagedDemo;
  const reducedMotion = useReducedMotion();
  // The step by step guide (Joe, 2 Jan 2027; docs/intro-guides/README.md), where the game has one on today's stamps: it takes
  // the place of the intro's text and demo. In a room everybody is on the same step, read from the intro's own clock.
  const guideLoad = useGuideLoad(type, guidesShown() && !live && !countsDown && guideFits(type, puzzle));
  const guide = typeof guideLoad === "string" ? null : guideLoad;
  const guideRun = useGuideRun(guide, !practice && autoStart ? elapsed : null, reducedMotion);
  // Vertigo on a phone (Joe, 22 Dec 2026): tilt or drag, asked once under the demo, and "straight" set by the Ready tap.
  const steer = useVertigoIntro(type === "vertigo", startedAt);
  const loadedDef = useGameDef(type);
  const introLine = puzzle ? (loadedDef?.introLine?.(puzzle) ?? null) : null;
  // Arcade phases carry 3 s of invisible slack; show the run length only.
  // Any puzzle that carries its own stored clock shows it (Bomb v2 90 s, Counterweight balanceRev 2 120 s,
  // Ballpark numlineRev 2 90 s, Double Take spotRev 1 and Tally countRev 2 60 s, Tower's five discs): it is the
  // same limit puzzleTimeLimitMs gives the round's phase and grading. Stored rounds without one use the type limit.
  const limitMs = puzzle ? puzzleTimeLimitMs(puzzle) : typeTimeLimitMs(type);
  const seconds = live ? live.seconds : Math.round((limitMs - (usesArcadeClock(type) ? 3000 : 0)) / 1000);
  const twoPlayer = activeCount === 2;
  const theme = puzzleDef(type).theme;
  // Letterfall's word list: READY stays held until it is installed (normally long before).
  const dataReady = useGameDataReady(type);
  // The game’s own sounds decoded (speed fix 5), so its first sound is never silent.
  const soundsReady = useGameSoundsReady(type);
  const countdownCued = useRef("");
  useEffect(() => {
    if (!counting) return;
    const key = `${startedAt}-${secondsLeft}`;
    if (countdownCued.current === key) return;
    countdownCued.current = key;
    countFelt(secondsLeft, theme);
  }, [counting, secondsLeft, startedAt, type]);

  // Lane D, N060 (5 Dec 2026): another player taps Ready: the ready count rises, not by this phone's own tap, before the
  // countdown starts. One cue however many of them ready together (the slot's gap spaces a burst).
  const readySeen = useRef<{ count: number; mine: boolean } | null>(null);
  useEffect(() => {
    const before = readySeen.current;
    readySeen.current = { count: readyCount, mine: ready };
    if (!before || counting || !onReady) return;
    const others = readyCount - before.count - (ready && !before.mine ? 1 : 0);
    if (others > 0) soundCue("room.ready");
  }, [readyCount, ready, counting]); // eslint-disable-line react-hooks/exhaustive-deps

  // The start gate (components/moments/startGate.ts, 24 Dec 2026): this screen's last picture stays over the play screen
  // until that has drawn its first frame, and everything GO does happens on that frame, never on a timer here.
  const root = useRef<HTMLDivElement | null>(null);
  const leaving = useRef({ type, counting, practice });
  leaving.current = { type, counting, practice };
  useLayoutEffect(
    () => () => {
      const last = leaving.current;
      // This element is still on the page here (a layout effect's clean-up runs before its removal).
      if (root.current) armStart(root.current, { arena: usesArcadeClock(last.type), counted: last.counting, ownClock: last.practice });
    },
    [],
  );
  // This player has met the game once its intro has been up and the count begins (lib/games/met.ts). Practice says so itself,
  // as its round starts. A live round is another game than Practice's.
  const read = useRef<PuzzleType | null>(null);
  if (!atCount && !live) read.current = type;
  useEffect(() => {
    if (counting && !practice && read.current === type) noteGameMet(type);
  }, [counting, practice, type]);
  // Haptics: a firmer one on GO.
  useEffect(() => (counting ? goFelt(onGo) : undefined), [counting]);

  const celebrate = useCelebrationsOn();
  // The countdown's lightning (15 Nov 2026, Joe: it varies every time): a smaller strike behind 3, 2 and 1, each a new
  // bolt (celebrationCanvas.ts draws every strike fresh). Display only: the count, its sounds and GO are unchanged.
  useEffect(() => {
    if (!counting || !celebrate) return;
    countdownStrike(secondsLeft);
  }, [counting, secondsLeft, startedAt, celebrate]);

  // The room's last round (rooms and the Daily; never practice): its intro and GO are bigger (lane B, PR 4).
  const final = !practice && isFinalRound(round, totalRounds);

  // Celebrations (src/lib/fx/celebrations.ts): GO gets one lightning strike and its one sound (Joe's pick for GO, 5 Dec 2026;
  // the final round's GO has a pick of its own, N059), over the first moment of play.
  useEffect(() => {
    if (!counting || !celebrate) return;
    return onGo(() => {
      if (final) goStrike("final");
      else goStrike();
    });
  }, [counting, celebrate, final]);

  // The 3-2-1's bolt, rings and GO! (src/components/moments; lane B, 29 Nov 2026): display only, on the same switch as the
  // room moments' richer layer. GO! is released with the strike above and outlives this screen.
  const rich = useRichMoments();
  useGoRelease(counting, startedAt, rich, final);

  const beatSound = type === "beat" ? songSoundFor(puzzle, serverNow()) : undefined;
  // Rooms preload in starting/round_title; practice keeps its existing entry point.
  useEffect(() => {
    if (practice) prepareRoundMusic(roundMusicFor(type, puzzleDef(type).category));
    // Tempo's tick-locked track (no round bed): decoded during the intro so it plays from the first frame.
    if (type === "beat") prepareBeatTrack(beatSound);
  }, [type, practice, beatSound]);

  // Grappler (swingRev 14, 15, 16 and 17) builds and proves its course from the seed: built while the intro is up (after its
  // first paint), so the round itself starts at once (rooms and practice; an async round's seed arrives at its start).
  // (swingRev 18's levels: the stored level's course.)
  useEffect(() => {
    if (puzzle?.type !== "swing") return;
    const { seed, swingRev, level } = puzzle as typeof puzzle & { level?: unknown };
    const timer = window.setTimeout(() => prepareSwingCourse(seed, swingRev, level), 120);
    return () => window.clearTimeout(timer);
  }, [puzzle]);

  // Roofbound (flipRev 13, every level): the course is built and proved from the seed (cached) while the intro is up, so
  // the round's own init is a cache hit (a level's course can take seconds on a phone; rooms and practice).
  useEffect(() => {
    // The lava sprint (flipRev 19) builds its cave in a moment: nothing to prepare.
    if (puzzle?.type !== "flip" || (puzzle.flipRev ?? 0) >= 19) return;
    const level = (puzzle as { level?: unknown }).level;
    const { seed, flipRev } = puzzle;
    const timer = window.setTimeout(() => prepareFlipCourse(seed, flipRev, level), 120);
    return () => window.clearTimeout(timer);
  }, [puzzle]);

  // Moon Climb at a level (ricoRev 4): the level's tower is built and proved from the seed (cached), while the intro is up.
  useEffect(() => {
    if (puzzle?.type !== "ricochet") return;
    const level = (puzzle as { level?: unknown }).level;
    if (!level) return;
    const { seed, ricoRev } = puzzle;
    const timer = window.setTimeout(() => prepareMoonTower(seed, ricoRev, level), 120);
    return () => window.clearTimeout(timer);
  }, [puzzle]);

  // Muggins and Pyramid build and prove their deal from the seed (cached): built while the intro is up, the same way.
  useEffect(() => {
    if (puzzle?.type !== "muggins" && puzzle?.type !== "pyramid") return;
    const { type: kind, seed } = puzzle;
    const timer = window.setTimeout(() => (kind === "muggins" ? mgDeal(seed) : pyDeal(seed)), 120);
    return () => window.clearTimeout(timer);
  }, [puzzle]);

  // Rainbow Bridge's rounds up to inkRev 18 build and prove their ten levels from the seed (cached; inkRev 13's take longest): built while the
  // intro is up, the same way.
  useEffect(() => {
    if (puzzle?.type !== "inkbridge") return;
    const { seed, inkRev } = puzzle;
    const timer = window.setTimeout(() => prepareInkLevels(seed, inkRev, (puzzle as { level?: unknown }).level), 120);
    return () => window.clearTimeout(timer);
  }, [puzzle]);

  // Arcade art: start loading the game's world sprites as the intro begins, so the
  // demo (which waits for them) and the round itself draw the art from frame one.
  useEffect(() => {
    void preloadGameArt(type);
    // The Strategy overhaul's rendered materials (src/lib/arcade/strategyArt.ts): loaded during the intro.
    const strategyArt = STRATEGY_ART_PREFIXES[type];
    if (strategyArt) preloadStrategyArt(strategyArt);
    // The game's own sounds (speed fix 5): decoded during the intro, so they play from the round's first moment.
    loadGameSounds(type);
    // Letterfall's dictionary: fetched as its intro begins, never with the main bundle.
    void preloadGameData(type);
    // The 3D engine (lib/three/gate.ts): a game whose 3D switch is on fetches three.js, its view and models now.
    preloadThreeView(type);
  }, [type]);

  // Intro bed: restarts on each intro, never during the 3-2-1 (late arrivals skip it).
  useEffect(() => {
    if (atCount) return;
    stopMusic(0);
    startMusic("intro_loop", { fadeMs: 0 });
    return () => stopMusicIf("intro_loop", 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startedAt, type]);
  useEffect(() => {
    if (counting) stopMusicIf("intro_loop", 300);
  }, [counting]);

  // 3, 2 and 1 in full or not at all: a phone that came late, or was stuck through a number, counts with the bolt alone.
  const count = useRef<{ at: number; last: number; whole: boolean } | null>(null);
  if (!counting) count.current = null;
  else if (count.current?.at !== startedAt) count.current = { at: startedAt, last: secondsLeft, whole: remaining >= WHOLE_COUNT_MS };
  else {
    if (count.current.last - secondsLeft > 1) count.current.whole = false;
    count.current.last = secondsLeft;
  }
  const whole = count.current?.whole ?? true;
  const connecting = counting && elapsed - INTRO_MS >= CONNECTING_AFTER_MS;

  // Round music is owned by the room/practice round state, never by this screen.

  // Fit: the text takes what it needs and the demo box (IntroStage) the rest.
  // If that leaves the box under INTRO_VISUAL_MIN_PX, or the text itself does
  // not fit, step the text down one size and measure again. Only the text and
  // the screen decide this, so a demo arriving later never changes the layout.
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(0);
  useLayoutEffect(() => setCompact(0), [type]);
  useEffect(() => {
    const reset = () => setCompact(0);
    window.addEventListener("resize", reset);
    return () => window.removeEventListener("resize", reset);
  }, []);
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || compact >= INTRO_COMPACT_STEPS) return;
    const check = () => {
      const stage = el.querySelector<HTMLElement>("[data-intro-stage]");
      const overflow = el.scrollHeight - el.clientHeight > 1;
      const cramped = stage !== null && stage.clientHeight + 1 < INTRO_VISUAL_MIN_PX;
      if (overflow || cramped) setCompact((c) => Math.min(INTRO_COMPACT_STEPS, c + 1));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [compact, atCount, type]);

  const timeLine = (
    // The time limit as a chip on the score line (lane B, PR 2): one line where there were two. The class stays
    // (demo-intro-check judges its box); a screen reader still hears the sentence.
    <p className="round-intro-time shrink-0 text-xs text-muted-foreground">
      <Icon name="timer" size={18} />
      <span className="sr-only">You have {seconds} seconds</span>
      <span aria-hidden="true">{seconds} s</span>
    </p>
  );

  return (
    // The intro's accent (31 Oct 2026): a puzzle's category colour, an arcade game's group colour (arcadeGroups.ts),
    // as its tile border and the room settings chip; gold stays for Ready.
    <div
      ref={root}
      data-compact={compact}
      data-intro-accent={introAccent(type)}
      className="round-intro flex min-h-0 flex-1 flex-col gap-2 overflow-hidden animate-round-in"
    >
      {/* The game frame's 60 px header (Polish batch R): back (practice), the name over the category dot and
          "{Category}, Practice / Round n of N", the best (practice), the room's "⋯" menu and the game menu (⋮). */}
      {/* The round's opening board at a tenth of its strength behind the 3-2-1 (a still picture; CountdownPreview.tsx). */}
      {rich && puzzle && dealt ? <CountdownPreview key={`${round}-${type}`} puzzle={puzzle} round={round} shown={atCount} /> : null}
      <div data-intro-header className="intro-header" style={NO_SELECT}>
        {practice && onBack ? (
          <button type="button" onClick={onBack} aria-label="Back" className="intro-back press">
            <Icon name="back" size={24} />
          </button>
        ) : null}
        <div className="game-frame-left">
          <FrameName as="h1" max={22} className="round-intro-title" text={puzzleName(type)} />
          <span className="game-frame-context">
            {/* The dot (or motif) and the line are one item, so a narrow header half moves the level badge under them and
                never the line off its dot (games audit G2, 11 Dec 2026). */}
            <span className="game-frame-context-main">
              {/* Stage 12: the game's motif in the category dot's place, 14 px inside the 16 px line. */}
              {hasMotif(type) ? <GameMotif type={type} size={14} data-intro-motif="" /> : <span aria-hidden="true" className="game-frame-dot" />}
              {/* Never "…" (games audit G2, Dec 2026: "Arcade, Prac…" beside the level badge at 375): the line shrinks to fit,
                  to 10 px, then takes two lines, breaking between words only. */}
              <FitText className="game-frame-context-text">
                {CATEGORY_NAMES[puzzleDef(type).category]}, {practice ? "Practice" : final && rich ? <span className="intro-final-tag" data-final-round="">Final round</span> : `Round ${round} of ${totalRounds}`}
              </FitText>
            </span>
            {live ? null : levelsOf(type).length > 1 || puzzleLevel(puzzle) !== "normal" ? <LevelMark level={puzzleLevel(puzzle)} label className="intro-level-mark" /> : null}
          </span>
        </div>
        <div className="intro-header-right">
          {practice ? (
            <span data-intro-best className="intro-best">
              {deviceBest === null ? (
                "No best yet"
              ) : (
                <>
                    <span className="intro-best-label">Best</span>
                    <span className="intro-best-value">{deviceBest}</span>
                  </>
                )}
                {/* This game's stars, one per level, from the account's progress (the server's: useProgress.ts). */}
                <Stars levels={levelStarsOf(practiceProgressNow(), type)} />
              </span>
            ) : null}
            {topAction}
            <GameMenu type={type} />
          </div>
        </div>
        {atCount ? (
          <div className="intro-count relative flex flex-1 items-center justify-center" data-held={held || undefined} data-part={!whole || undefined} aria-live="polite">
            <CountdownCharge secondsLeft={secondsLeft} rich={rich} final={final} />
            {connecting || !whole ? (
              <p className="intro-count-note" data-intro-count-note="">
                {connecting ? "Connecting" : "Get ready"}
                {connecting ? <Dots /> : null}
              </p>
            ) : null}
          </div>
        ) : (
          <>
            {/* One layout for every game: GOAL, HOW, the demo box, SCORE. The box is the same size with a demo,
                while it loads and without one (IntroStage); the still fills it until a demo plays. */}
            <div
              ref={contentRef}
              className="round-intro-content flex min-h-0 flex-1 flex-col items-center justify-start gap-2 overflow-hidden py-1"
            >
              {guideLoad !== "none" ? (
                <GuideView
                  key={type}
                  guide={guide}
                  run={guideRun}
                  calm={reducedMotion}
                  aside={timeLine}
                  foot={
                    <>
                      <DesktopKeys type={type} />
                      {steer.asking ? <VertigoSteerChoice /> : null}
                    </>
                  }
                />
              ) : (
              <PuzzleInstructions
                short
                afterHow={<DesktopKeys type={type} />}
                timeLine={timeLine}
                type={type}
                level={puzzleLevel(puzzle)}
                puzzle={puzzle}
                howLine={steer.howLine}
                words={live}
                beforeScore={
                  // The picture's box: a step by step guide of the game goes here in place of the demo, and every way into a round
                  // then shows it. A first play waits for Ready (introClock.ts), so it may be any length; a room gives it 30 s.
                  <>
                  <IntroStage
                    key={type}
                    still={LiveStill ? <Suspense fallback={null}><LiveStill /></Suspense> : <GameIntroExample type={type} level={puzzle ? levelOfPuzzle(puzzle) : null} />}
                    captioned={stagedDemo !== null && !reducedMotion}
                    aspect={stagedDemo ? stagedAspect(stagedDemo.log) : arcadeDemo ? introDemoAspect(type, arcadeDemo) : puzzleDemo ? (demoAspect ?? puzzleDemo.log.w / puzzleDemo.log.h) : null}
                    // Reduce Motion (7 Nov 2026, accessibility audit #11): a demo loops until Ready with no pause, so
                    // it isn't played; the game's still holds the same box (IntroStage sizes it by the text alone).
                    demo={
                      reducedMotion
                        ? null
                        : stagedDemo
                        ? (onDemoReady, onCaption) => <StagedDemo demo={stagedDemo} onReady={onDemoReady} onCaption={onCaption} />
                        : arcadeDemo
                        ? (onDemoReady) => <IntroDemo type={type} demo={arcadeDemo} onReady={onDemoReady} />
                        : puzzleDemo
                          ? (onDemoReady) => <PuzzleIntroDemo demo={puzzleDemo} onReady={onDemoReady} onAspect={setDemoAspect} />
                          : null
                    }
                  />
                  {steer.asking ? <VertigoSteerChoice /> : null}
                </>
              }
            />
              )}
            {introLine ? (
              <p className="shrink-0 text-sm font-bold text-foreground">
                {introLine}
              </p>
            ) : null}
          </div>

          {/* The footer: in a room the chat button, then the auto-start countdown as a ring in the category
              colour, then Ready in gold. */}
          <div className="intro-footer sticky bottom-0 z-10 flex shrink-0 flex-col items-stretch gap-1.5 pt-1">
            <div className="intro-footer-row flex items-center gap-2">
              {chatButton}
              {!atCount && onReady && autoStart ? (
                <AutoStartRing seconds={autoSeconds} total={Math.round((INTRO_MS - countMs) / 1000)} />
              ) : null}
              {guide && !guideRun.shared ? <GuideArrow run={guideRun} by={-1} /> : null}
              <JzButton
                variant={ready ? "secondary" : "gold"}
                size={52}
                loading={!dataReady}
                disabled={ready || !soundsReady}
                onClick={() => {
                  steer.onReadyTap();
                  onReady?.();
                }}
                className="min-w-0 flex-1"
              >
                {!dataReady ? "Loading words" : ready ? "Ready ✓" : "Ready"}
              </JzButton>
              {guide && !guideRun.shared ? <GuideArrow run={guideRun} by={1} /> : null}
            </div>

            {/* The ready count only takes a row when there is someone to wait for. */}
            {activeCount > 1 ? (
            <p className="intro-ready-count flex h-5 items-center justify-center gap-1.5">
              {ready && twoPlayer && readyCount < activeCount ? (
                <>
                  {waitingFor ? `Waiting for ${waitingFor}` : "Waiting for opponent"} <Dots />
                </>
              ) : (
                <>
                  {readyCount} of {activeCount} ready{autoStart ? ", or it starts by itself" : ""}
                </>
              )}
            </p>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * The game's keys, on desktop only (useDesktop: a mouse or trackpad in a wide window; never a phone,
 * whose intro is unchanged): one short line of key caps under the rules (docs/desktop-support.md).
 */
function DesktopKeys({ type }: { type: PuzzleType }) {
  const desktop = useDesktop();
  const landscape = useLandscapeChosen(type);
  const keys = screenKeys(type, desktop, landscape);
  if (!desktop || !keys) return null;
  return (
    <p data-desktop-keys="" className="desktop-keys shrink-0" aria-label="Keyboard controls">
      {keys.map(([key, action]) => (
        <span key={key}>
          <kbd>{key}</kbd> {action}
        </span>
      ))}
    </p>
  );
}

const NO_SELECT = { userSelect: "none", WebkitUserSelect: "none" } as const;

/** The auto-start countdown: a 44 px ring in the category colour, the seconds inside (display only). */
function AutoStartRing({ seconds, total }: { seconds: number; total: number }) {
  const r = 19;
  const c = 2 * Math.PI * r;
  const share = total > 0 ? Math.max(0, Math.min(1, seconds / total)) : 0;
  return (
    <span data-auto-start={seconds} role="timer" aria-label={`Auto-start in ${seconds}s`} className="intro-ring">
      <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" className="intro-ring-track" strokeWidth="3.5" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke="var(--category-accent)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - share)}
          transform="rotate(-90 22 22)"
        />
      </svg>
      <span aria-hidden="true">{seconds}</span>
    </span>
  );
}

/** The colour an intro takes: the game's arcade group (Retro, Sports, Cards & Board, Action, Strategy) or its category. */
export function introAccent(type: PuzzleType): string {
  const category = puzzleDef(type).category;
  return (category === "arcade" ? arcadeGroupOf(type) : null) ?? category;
}
