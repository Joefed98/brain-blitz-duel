import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { createContext, memo, Suspense, useContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

// The round's screens load on their own, beside each deal (speed fix F1): the catalogue and a game's page carry none.
import {
  AnswerReveal,
  ChallengeAFriendButton,
  FrameScore,
  loadedPracticeRound,
  loadPracticeRound,
  OfflineRunResult,
  PracticeGameStage,
  PuzzleHelp,
  RoundIntro,
  SaveDemoButton,
  TimerBar,
} from "@/components/practice/practiceRound";
import { spreadLights } from "@/components/practice/noClock/lights";
import { dealNoClock, type NoClockPress } from "@/components/practice/noClock/deal";
import { NO_CLOCK_LIMIT_MS, offersNoClock } from "@/lib/duel/noClock";
import { prefersReducedMotion } from "@/lib/motion";
import { Button, Icon, LoadingLine } from "@/design/components";
import { MakingPuzzle } from "@/components/practice/MakingPuzzle";
import { useIntroClock } from "@/components/practice/introClock";
import { threeViewWanted } from "@/lib/three/gate";
import { whenStarted } from "@/components/moments/startGate";
import { CatalogueHeaderTools, GamesCatalogue, tileDescriptionId } from "@/components/games/GamesCatalogue";
import type { GamesView } from "@/components/games/gamesView";
import { useWelcome, type WelcomeStep } from "@/components/welcome/useWelcome";
import { useTermsFirst } from "@/components/beta/useTermsFirst";
import { practiceTermsDue } from "@/lib/beta/terms";
import { markWelcomeDone, welcomeOwed } from "@/lib/firstOpen";
import { GamePage } from "@/components/games/GamePage";
import { TrackRow } from "@/components/games/TrackRow";
import type { SongKey } from "@/lib/arcade/beatSongTuning";
import { gamePageLink } from "@/lib/nav/gamePage";
import { useMyIdentity } from "@/lib/identity/identityApi";
import { useEarlyAccessHeld } from "@/lib/plus/plusApi";
import { GameLayout, PhoneShell, isArcadeScreenType } from "@/components/duel/PhoneShell";
import { loadGameDef } from "@/lib/duel/gameLoader";
import { useCrashContext } from "@/lib/useCrashContext";
import { useArcadeScreenTickMs } from "@/lib/fx/useArcadeScreenTick";

import { preloadGameData } from "@/lib/duel/gamePreload";
import { arcadeMsRemaining, arcadeEndedEarly, arcadeTimeLeft } from "@/lib/arcade/clock";
import {
  practiceCheckWordFn,
  practiceCheckMovesFn,
  practiceGenerateFn,
  practiceSameDealFn,
  practiceGradeFn,
  practiceStartFn,
} from "@/lib/duel/practice.functions";
import { orbitDevPlanet } from "@/lib/arcade/orbitDevJump";
import { appUpdater, practiceUpdateGate, useUpdateGate } from "@/lib/appUpdate";
import { APP_BUILD_ID } from "@/lib/appVersion";
import { DevKeyStatus, useDemoKey } from "@/components/duel/demoKey";
import {
  PUZZLE_REGISTRY,
  puzzleDef,
  puzzleDurationMs,
  puzzleName,
  puzzlePrepMs,
  puzzleShowsTimer,
  puzzleTimeLimitMs,
  puzzleRunMs,
  isPlayable,
  usesArcadeClock,
} from "@/lib/duel/catalogue";
import { clearStageState } from "@/lib/duel/stageState";
import { useRoundEndSequence } from "@/components/roundEnd/useRoundEndSequence";
import { noteRoundEnded, roundEndArmed } from "@/lib/roundEnd/run";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import { useQueuedRun } from "@/components/offline/useOfflinePractice";
import type { DemoRecorder, PuzzleDemoLog } from "@/lib/duel/puzzleDemo";
import { INTRO_COUNTDOWN_MS, INTRO_MS, type PuzzleData, type PuzzleType } from "@/lib/duel/types";
import {
  playLock,
  releaseRoomMusic,
  holdMusicBed,
  screenMusic,
  stopWarning10,
  unlockAudio,
} from "@/lib/sound";
import { roundMusicFor } from "@/lib/fx/theme";
import { roundMusicRemaining, useRoundMusic } from "@/lib/duel/useRoundMusic";
import { useHomeBed, useScreenMusic } from "@/lib/useScreenMusic";
import type { SubmitMeta } from "@/puzzles/types";
import type { MovesView } from "@/lib/duel/moves";
import { recordPracticeGoals } from "@/lib/duel/practiceGoals";
import { SaveProgressOffer } from "@/components/account/SaveProgress";
import { cachedAccount, useAccount } from "@/lib/account/accountApi";
import {
  bestOf,
  practiceRunRecord,
  provisionalProgress,
  runStarLine,
  starCountOf,
  type PracticeProgressView,
} from "@/lib/practice/progress";
import { PRACTICE_REFRESH_NOTE, STAR_TOTAL_MAX, levelOf } from "@/lib/practice/progressRules";
import {
  applyPracticeRun,
  notePracticeRefreshSeen,
  practiceProgressNow,
  usePracticeProgress,
} from "@/lib/practice/useProgress";
import { ChallengeMoments } from "@/components/app/PracticeChallenges";
import { queueChallengeMoments, useServerChallenges } from "@/lib/challenges/challengesClient";
import { notePracticeSent } from "@/lib/pass/practiceSent";
import { APP_NAME } from "@/lib/brand";
import { boardWinHoldUntil, finishHoldUntil, noteSignatureSubmit, signatureHoldUntil } from "@/lib/fx/signature";
import { playTimeoutFinish } from "@/lib/fx/finishMoment";
import { useSignatureVerdict } from "@/lib/fx/useSignature";
import { notePracticeDay, notePracticeFinished, notePracticeOpened, notePracticeStarted } from "@/lib/duel/practiceRecent";
import { gameMet, noteGameMet } from "@/lib/games/met";
import { inputTypeField } from "@/lib/inputType";
import { PageAside } from "@/components/app/PageAside";

import { OfflineInstallCard } from "@/components/offline/OfflineInstallCard";
import { OfflineRuns } from "@/components/offline/OfflineRuns";
import { PendingClock } from "@/components/offline/PendingClock";
import { useOfflinePractice } from "@/components/offline/useOfflinePractice";
import { isOnline, useOnline } from "@/lib/offline/online";
import { ONLINE_ONLY_TYPES } from "@/lib/offline/offlineStatus";
import { syncOffline } from "@/lib/offline/install";
import { notePracticeRoundFinished } from "@/lib/offline/packGrowth";
import { takePackDeal } from "@/lib/offline/packs";
import { keepOpenedGame } from "@/lib/offline/serviceWorker";
import { SAME_DEAL_TYPES } from "@/lib/duel/practiceSameDeal";
import { playLevel, setGameLevel, useLevelChoice } from "@/lib/levels/levelChoice";
import { LEVEL_LABEL, NORMAL, storedLevelKey, levelOfPuzzle, puzzleLevel, type Level } from "@/lib/levels/levels";
import { flushQueue, provisionalScore, queueRun } from "@/lib/offline/queue";
import { OPEN_DEAL_TYPES, phoneScores } from "@/config/offlineScoresConfig";
import { swapScreen } from "@/components/transitions/screenSwap";
import { HillPanel } from "@/components/leaderboards/Hills";
import { HILL_LEVEL, HILL_TEXT, hasHill, hillRule, ukWeekKey, type HillRunOutcome } from "@/lib/leaderboards/hills";
import { hillShown, noteHillShown } from "@/lib/leaderboards/hillShown";

/** How long a live deal may take before practice falls back to a saved pack deal (a weak signal underground). */
const LIVE_DEAL_TIMEOUT_MS = 10_000;
/** A finished board says its score is being checked after this long, and after SLOW_GRADE_MS gives way to the result screen. */
const SCORING_AFTER_MS = 500;
const SLOW_GRADE_MS = 4_000;

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("timeout")), ms);
    work.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export const Route = createFileRoute("/practice")({
  ssr: false,
  // Start the requested game's assets while the router fetches Practice. Only load() below
  // may ask for a deal. A cancelled navigation or a preload cannot start or spend one.
  beforeLoad: ({ search }) => {
    const game = search.game;
    if (typeof window === "undefined" || !isPlayable(game)) return;
    void import("@/lib/duel/gameLoader").then((m) => m.loadGameDef(game)).catch(() => undefined);
    void import("@/components/practice/practiceRound").then((m) => m.loadPracticeRound()).catch(() => undefined);
    if (game === "wordfall") void import("@/lib/duel/gamePreload").then((m) => m.preloadGameData(game)).catch(() => undefined);
  },
  // ?game=<type>: open that game's round at once (the Play tab's Warm up tiles).
  validateSearch: (search: Record<string, unknown>): { game?: string; q?: string; page?: string; quick?: string; first?: string } => ({
    // ?first=1: the first-time welcome's choice (lib/firstOpen.ts); on a device that isn't owed it, Home.
    ...(search["first"] === "1" || search["first"] === 1 ? { first: "1" } : {}),
    ...(typeof search["game"] === "string" ? { game: search["game"] } : {}),
    // ?quick=1 with ?game= (Home's Play, P1): the round's intro opens already in its 3-2-1, as a game page's Play does.
    // (TanStack reads a typed ?quick=1 as the number 1, a navigated one as the string "1".)
    ...(search["quick"] === "1" || search["quick"] === 1 ? { quick: "1" } : {}),
    // ?page=<type>: that game's page (src/lib/nav/gamePage.ts, phase 2 step 3).
    ...(typeof search["page"] === "string" && search["page"] ? { page: search["page"] } : {}),
    // The desktop rail's search (AppRail) opens the list with its words typed.
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: `${APP_NAME} practice — try any game` },
      {
        name: "description",
        content: `Practise any ${APP_NAME} game, earn stars and beat your best. Room scores are unaffected.`,
      },
      { property: "og:title", content: `${APP_NAME} practice — try any game` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: `Practise any ${APP_NAME} game, earn stars and beat your best.`,
      },
      {
        name: "twitter:description",
        content: `Practise any ${APP_NAME} game, earn stars and beat your best.`,
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PracticeScreen,
});

type Stage = "list" | "loading" | "intro" | "puzzle" | "reveal" | "offline" | "noclock";

interface Graded {
  puzzle: PuzzleData;
  isCorrect: boolean;
  score: number;
  msRemaining: number;
  reactionAvgMs: number | null;
  answer: string;
  extra?: Record<string, unknown> | null;
  /** The grade's own counts, beside `extra` (null for a game that stores none). */
  correctCount?: number | null;
  errors?: number | null;
  /** What a run on this week's hill deal did (Stage 7 PR 6); null for any other deal. */
  hill?: HillRunOutcome | null;
  /** This week's hill: its solution stays on the server until the week closes, so the reveal says so in its place. */
  solutionLocked?: boolean;
  /** The counted play's id (its deal kept for a one-game challenge, stage 8 PR 8); null when it wasn't counted. */
  playId?: number | null;
}

function useTicker(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  // Low-end performance (16 Oct 2026): 4 Hz instead of 10 while reduced effects are on in a live arena (lib/fx/lowEnd.ts).
  const tickMs = useArcadeScreenTickMs(100);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), tickMs);
    return () => window.clearInterval(id);
  }, [active, tickMs]);
  return now;
}

/**
 * A practice row's best under the game's current stamps, in the BEST column; "–" before a first run.
 * Kept out of the row's accessible name (aria-hidden; the button points at it with aria-describedby),
 * so the button is always named exactly the game, before and after a best.
 */


/**
 * The list's last line: an account's stars and bests are saved to it; a guest is offered the save-your-progress
 * sheet (SaveProgressOffer, as Profile's Customise does), since a guest's progress stays with this phone's guest.
 */
function PracticeFooter() {
  const account = useAccount();
  const [offer, setOffer] = useState(false);
  // Before the account is known: the device's cached account (an account's line from the first paint).
  const isAccount = account.kind === "account" || (account.kind === "unknown" && cachedAccount() !== null);
  if (isAccount) return <p className="jz-em-detail jz-caption text-center">Stars and bests are saved to your account.</p>;
  return (
    <p data-practice-save-progress className="jz-em-detail jz-caption text-center">
      <button type="button" onClick={() => setOffer(true)} className="jz-link press -my-3 inline-flex h-11 items-center align-middle">
        Save your progress
      </button>{" "}
      to keep your stars on any phone
      {offer ? <SaveProgressOffer onClose={() => setOffer(false)} /> : null}
    </p>
  );
}


/**
 * A tile's description: its stars (the tile is named exactly its game; Joe, 14 Nov 2026: the catalogue shows stars and
 * the best lives on the game's page). Not drawn. `data-card-best` / `data-none` / `data-pending` still carry the
 * account's best and a queued run's clock for the checks that read them.
 */
function TileBest({ type, pending, progress }: { type: PuzzleType; pending: boolean; progress: PracticeProgressView | null }) {
  // The best at the level this player plays the game at (the catalogue's difficulty switch).
  const best = bestOf(progress, type, storedLevelKey(playLevel(type)));
  return (
    <span
      id={tileDescriptionId(type)}
      data-card-best={best ?? undefined}
      data-none={best === null || undefined}
      data-pending={pending || undefined}
      className="sr-only"
    >
      {pending ? <PendingClock /> : null}
      {`${starCountOf(progress, type)} of 3 stars`}
    </span>
  );
}

/** The signature verdict for a graded practice run. */
function practiceVerdict(graded: Graded) {
  return {
    type: graded.puzzle.type,
    arcade: puzzleDef(graded.puzzle.type).category === "arcade",
    correct: graded.isCorrect,
    score: graded.score,
    msRemaining: graded.msRemaining,
    timeLimitMs: puzzleTimeLimitMs(graded.puzzle),
  };
}

const stateKeyOf = (run: number) => `practice-${run}`;

/** How long a round's code that didn't come is left before it is asked for again. */
const CODE_AGAIN_MS = 500;

/**
 * A round's code, asked for once more if it didn't come (25 Dec 2026): a browser may stop the offline worker while it is
 * handing a file over, and the same file comes at once from the worker it then starts. Null when it didn't come twice.
 */
const loadTwice = <T,>(ask: () => Promise<T>): Promise<T | null> =>
  ask()
    .catch(() => new Promise<void>((go) => setTimeout(go, CODE_AGAIN_MS)).then(ask))
    .catch(() => null);

/** A no-clock round's screen, on its own (components/practice/noClock): a page asks for it once it has settled. */
type NoClockScreen = typeof import("@/components/practice/noClock/NoClockRound").default;
const loadNoClockRound = (): Promise<NoClockScreen> => import("@/components/practice/noClock/NoClockRound").then((m) => m.default);

function PracticeScreen() {
  const search = Route.useSearch() as { game?: string; page?: string; quick?: string; first?: string };
  // A direct Play link used to mount the entire catalogue, its artwork and list queries
  // for a single frame. Leave the list as the return destination when terms are declined.
  const [stage, setStage] = useState<Stage>(() => isPlayable(search.game) && !practiceTermsDue() ? "loading" : "list");
  // The first-time welcome (docs/welcome.md), null for everyone but a brand new player: the choice, "your go", an ordinary round, the name, What next?.
  const [welcome, setWelcome] = useState<WelcomeStep | null>(() => (search.first === "1" && !search.game && welcomeOwed() ? "choice" : null));
  const welcomeNow = useRef(welcome);
  welcomeNow.current = welcome;
  // The catalogue's view (24 Dec 2026): the front, All or one list, kept here so Back from a game's page returns to it.
  // The level is chosen on each game's page (levelChoice.ts).
  const [gamesView, setGamesView] = useState<GamesView>("shelves");
  const levelChoice = useLevelChoice();
  // Tempo's track in Practice (beatRev 16): null shuffles.
  const [track, setTrack] = useState<SongKey | null>(null);
  const trackRef = useRef(track);
  trackRef.current = track;
  // Wave 2 E2: the player's own tile style on their game tiles, and the games early access holds back (Joulz Plus).
  const myTileStyle = useMyIdentity().loadout?.slots["tile-style"] ?? null;
  const heldBack = useEarlyAccessHeld();
  const railQuery = (Route.useSearch() as { q?: string }).q;
  const [query, setQuery] = useState(() => railQuery ?? "");
  const [searchOpen, setSearchOpen] = useState(() => Boolean(railQuery));
  useEffect(() => {
    if (railQuery === undefined) return;
    setQuery(railQuery);
    setSearchOpen(true);
  }, [railQuery]);
  const toggleSearch = useCallback(() => {
    setSearchOpen((open) => {
      if (open) setQuery("");
      return !open;
    });
  }, []);
  const navigate = useNavigate();
  const router = useRouter();
  // A game's page (?page=<type>, gamePage.ts): shown on the list stage in place of the catalogue. Opening one from the
  // catalogue pushes it (Back returns to the catalogue); the URL's parameter drives it, and this state follows.
  const [pageType, setPageType] = useState<PuzzleType | null>(() => (isPlayable(search.page) ? search.page : null));
  const pushedPage = useRef(false);
  // The page follows the URL's parameter in the SAME render the router commits it (not in an effect after it): the phone's
  // own Back (a popstate) must find the list already drawn when the router restores its scroll, or it clamps to a list
  // that is still a page long (motion audit M3, Dec 2026).
  const [followed, setFollowed] = useState(search.page);
  if (followed !== search.page) {
    setFollowed(search.page);
    setPageType(isPlayable(search.page) ? search.page : null);
  }
  const isAccountNow = useAccount().kind === "account";
  const openPage = useCallback(
    (next: PuzzleType) => {
      unlockAudio();
      // Fetch through the tile's flight. The page and Play reuse these same promises.
      void loadGameDef(next).catch(() => undefined);
      void loadPracticeRound().catch(() => undefined);
      setNotice(null);
      // The tile's art flies into the page, or a short crossfade under reduced motion (Lane D, components/transitions/screenSwap.ts).
      swapScreen(() => {
        setPageType(next);
        pushedPage.current = true;
        void navigate({ ...gamePageLink(next), state: (prev: unknown) => prev as never });
      }, { id: next, direction: "open" }, "[data-game-page-back]");
    },
    [navigate],
  );
  const shutPage = useCallback(() => {
    setNotice(null);
    setLastHill(null);
    setPageType(null);
    const history = (router as { history?: { back?: () => void } }).history;
    if (pushedPage.current && history?.back) {
      pushedPage.current = false;
      history.back();
      return;
    }
    void navigate({ to: "/practice", search: {}, replace: true, state: (prev: unknown) => prev as never });
  }, [navigate, router]);
  // Back flies the art home (same helper); a page with no known game just closes.
  const closePage = useCallback(() => (pageType ? swapScreen(shutPage, { id: pageType, direction: "close" }) : shutPage()), [shutPage, pageType]);
  // A new version reloads only on the list, never mid-run (lib/appUpdate).
  useUpdateGate(practiceUpdateGate(welcome ? "intro" : stage));
  // The first finished round's top-up, once back on the list (after the gate above has opened). Speed fix F8 (Dec
  // 2026): only once the player has stayed on the list, no game's page open, for FIRST_FILL_DELAY_MS, so the
  // download never lands on the second game a new player taps straight after their first (a game's page or a round
  // puts it off until they are back on the list).
  const firstPacks = useRef(false);
  useEffect(() => {
    if (stage !== "list" || pageType || !firstPacks.current) return;
    const timer = window.setTimeout(() => {
      firstPacks.current = false;
      void syncOffline().catch(() => {});
    }, FIRST_FILL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [stage, pageType]);
  const [type, setType] = useState<PuzzleType | null>(null);
  // Crash reports name the game on screen (lib/crashReporting.ts); practice has no round number.
  useCrashContext(type, null);
  const [puzzle, setPuzzle] = useState<PuzzleData | null>(null);
  const [sealed, setSealed] = useState("");
  const [startedAt, setStartedAt] = useState(0);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [deviceBest, setDeviceBest] = useState<number | null>(null);
  const [newBest, setNewBest] = useState(false);
  /** The best the reveal names: null on the game's first counted run, undefined while this run's count isn't known. */
  const [revealBest, setRevealBest] = useState<number | null | undefined>(undefined);
  // Practice progress (wave 2 C1a): the account's stars and bests, from the server.
  const progressView = usePracticeProgress();
  // The one-time refresh note: shown once on the list, then remembered on the server.
  const noteShown = useRef(false);
  useEffect(() => {
    if (stage !== "list" || welcome || !progressView || progressView.noteSeen || noteShown.current) return;
    noteShown.current = true;
    notePracticeRefreshSeen();
  }, [stage, welcome, progressView]);
  /** Practice goals: the star line this run earned ("Silver star earned"), with the new-best moment. */
  const [earnedStar, setEarnedStar] = useState<string | null>(null);
  const [stillSaving, setStillSaving] = useState(false);
  // Practice challenges (wave 2 C1b): the server's progress, asked again each time the list comes back.
  const serverChallenges = useServerChallenges(stage === "list" && !welcome);
  const [run, setRun] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  // Offline practice (31 Oct 2026): the pack seed of a run dealt from a saved pack (null: a live deal), the
  // run waiting for the server whose result is on screen, and a line for a game that can't be played now.
  /** This run is on this week's hill deal (Stage 7 PR 6): its reveal says what it did on the hill. */
  const hillRun = useRef(false);
  /** The last hill run's outcome, shown on its game's page after Back (cleared when the page closes). */
  const [lastHill, setLastHill] = useState<{ game: PuzzleType; outcome: HillRunOutcome } | null>(null);
  const packSeed = useRef<number | null>(null);
  /** The server's start token for this round (practiceReceipt.ts): asked for as the clock starts, sent with the answer. */
  const startToken = useRef<Promise<string | null> | null>(null);
  /** The same token, kept until the next round (Word Thief's checks after the answer is in, for the loss on the board). */
  const roundStart = useRef<Promise<string | null> | null>(null);
  /** Starts the round's clock, on the first frame it can be played (the effect below; startGate.ts). */
  const startClock = useRef<(() => void) | null>(null);
  const beginRound = useCallback(() => {
    startToken.current = null;
    roundStart.current = null;
    startClock.current = () => {
      // Live deals only: a pack run is queued and graded later on the phone's own clock.
      startToken.current =
        packSeed.current === null && sealed
          ? practiceStartFn({ data: { sealed } }).then(
              (r) => r?.start ?? null,
              () => null,
            )
          : null;
      roundStart.current = startToken.current;
      if (hillRun.current && type && hillRule(type) === "first") noteHillShown(type, ukWeekKey(Date.now()));
      setStartedAt(Date.now());
    };
    setStartedAt(Date.now());
    if (type) noteGameMet(type);
    setStage("puzzle");
  }, [sealed, type]);
  const [offlineRunId, setOfflineRunId] = useState<string | null>(null);
  /** An offline round the phone marked itself (phoneGrade.ts), until the server answers; `sealed`: its answer screen waits. */
  const [waitingRun, setWaitingRun] = useState<{ id: string; sealed: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** A deal that failed with a connection can be asked for again from its notice (journeys B4). */
  const [noticeRetry, setNoticeRetry] = useState<(() => void) | null>(null);
  const online = useOnline();
  const offlineStore = useOfflinePractice();
  const savedCounts = useRef(offlineStore.counts);
  savedCounts.current = offlineStore.counts;
  const savedLoaded = useRef(false);
  savedLoaded.current = offlineStore.loaded;
  const grading = useRef(false);
  const introCancelled = useRef(false);
  /** Every load's own number (24 Dec 2026): a deal, chunk or grade that comes back to another one changes nothing on screen. */
  const loadId = useRef(0);
  /** The load on screen again, for "Try again" on a slow one. */
  const reload = useRef<(() => void) | null>(null);
  /** A finished round's answer is with the server: "scoring" on the board first, then "waiting", the result screen without its score. */
  const [checking, setChecking] = useState<{ key: string; step: "sent" | "scoring" | "waiting"; provisional: number | null } | null>(null);
  const waiting = useRef(false);
  const draftAnswer = useRef("");
  /** The run whose round ended early (submitted); its music stops at once. */
  const [endedKey, setEndedKey] = useState("");
  /** When the beat fires, the reveal waits for it to finish (Date.now() clock). */
  const [revealAt, setRevealAt] = useState<number | null>(null);
  // Letterfall's word list starts downloading (or loads from the device cache) as soon as
  // the game list is shown, so the run never waits for it. Not while the game is retired: no one can open it.
  useEffect(() => {
    if (stage === "list" && isPlayable("wordfall")) void preloadGameData("wordfall");
  }, [stage]);
  const ticked = useTicker(stage === "puzzle" || stage === "reveal");
  const intro = useIntroClock(stage === "intro" && !welcome, useArcadeScreenTickMs(100), type !== null && threeViewWanted(type));
  // The intro runs on its own clock (introClock.ts), so its numbers are never skipped.
  const now = stage === "intro" ? startedAt + intro.elapsed : ticked;
  useEffect(() => {
    if (stage !== "puzzle") return;
    return whenStarted(() => {
      startClock.current?.();
      startClock.current = null;
    });
  }, [stage, run]);
  const { key: demoKey, status: demoStatus } = useDemoKey();
  const stateKey = stateKeyOf(run);
  // Dev only: "Intro examples" loads each game's fixed intro example and records touches.
  const [exampleMode, setExampleMode] = useState(false);
  const exampleRun = useRef(false);
  /** This round is the last one's deal again (practiceSameDeal.ts): graded, never counted. */
  const sameDealRun = useRef(false);
  const recorder = useRef<DemoRecorder | null>(null);
  const [recording, setRecording] = useState<PuzzleDemoLog | null>(null);
  const recordArea = useCallback(
    (el: HTMLDivElement | null) => {
      // The recorder and the demo list come with the round's screens (practiceRound.tsx), loaded before any round.
      const round = loadedPracticeRound();
      if (!el || !exampleRun.current || !demoKey || !puzzle || !round || round.hasIntroDemo(puzzle.type)) return;
      if (!recorder.current) {
        recorder.current = new round.DemoRecorder(startedAt);
        recorder.current.attach(el);
      }
    },
    [demoKey, puzzle, startedAt],
  );
  const stopRecording = useCallback(() => {
    const rec = recorder.current;
    recorder.current = null;
    setRecording(rec ? rec.finish() : null);
  }, []);

  const beginIntro = intro.begin;

  useEffect(() => setHelpOpen(false), [stage, type]);
  useEffect(() => {
    releaseRoomMusic();
    holdMusicBed("intro_loop");
    return () => {
      stopWarning10();
      releaseRoomMusic();
    };
  }, []);
  // Silent until the slots get files (docs/sound-cues/music.md).
  // The list holds the app-wide home bed (it carries on from the Play tab); a round's intro takes over from it.
  useHomeBed(stage === "list", screenMusic("music_practice"));
  useScreenMusic("music_reveal", stage === "reveal");

  // The beta terms (18 or over) before a device's first game, as every other entrance asks them (27 Dec 2026).
  const { ask: askTerms, screen: termsScreen } = useTermsFirst();

  const load = useCallback(
    /**
     * Deals a round of `next` and opens its intro. `quick` (Play on a game's page, or Play again): the intro opens
     * already in its 3-2-1 (Joe, 14 Nov 2026), since the page has just shown the game's goal and how to play; the
     * intro itself is unchanged. Otherwise (a ?game= link) the full intro, Goal / How / Ready, as before.
     *
     * The first time a player plays a game (lib/games/met.ts; Joe, 2 Jan 2027) it always opens on the full intro, which waits
     * for Ready and then counts 3-2-1; "goal" asks for that again (How to play on the game's page).
     */
    async (next: PuzzleType, quick: boolean | "goal" = false, levelOverride?: Level, hill = false, again?: { puzzle: PuzzleData; sealed: string }) => {
      unlockAudio();
      if (!exampleMode && practiceTermsDue()) return askTerms(() => void load(next, quick, levelOverride, hill, again));
      const id = ++loadId.current;
      const stale = () => id !== loadId.current;
      reload.current = () => void load(next, quick, levelOverride, hill, again);
      // The level this player plays the game at (levelChoice.ts; Normal where the game lacks it; the intro example
      // is always Normal).
      const level = hill ? HILL_LEVEL : exampleMode ? NORMAL : (levelOverride ?? playLevel(next));
      const hillDeal = hill && !exampleMode;
      const goalFirst = !exampleMode && (quick === "goal" || !gameMet(next));
      const unavailable = () => unavailableNotice(next, { hill: hillDeal, again: again !== undefined, level, saved: savedCounts.current });
      // Known before anything is asked for: with no connection this deal can't be made, so no loading screen opens.
      const packable = level === NORMAL && !hillDeal && !again && !ONLINE_ONLY_TYPES.has(next);
      if (!isOnline() && !exampleMode && (!packable || (savedLoaded.current && (savedCounts.current[next] ?? 0) === 0))) {
        setNoticeRetry(null);
        setNotice(unavailable());
        setType(null);
        setStage("list");
        return;
      }
      introCancelled.current = false;
      grading.current = false;
      waiting.current = false;
      setChecking(null);
      draftAnswer.current = "";
      setRun((count) => {
        clearStageState(`practice-${count}`);
        return count + 1;
      });
      setType(next);
      if (!exampleMode) notePracticeStarted(next);
      hillRun.current = hillDeal;
      setDeviceBest(bestOf(practiceProgressNow(), next, storedLevelKey(level)));
      setNewBest(false);
      setRevealBest(undefined);
      setEarnedStar(null);
      setStillSaving(false);
      setGraded(null);
      setRevealAt(null);
      setPuzzle(null);
      setStage("loading");
      recorder.current?.finish();
      recorder.current = null;
      setRecording(null);
      exampleRun.current = exampleMode;
      sameDealRun.current = again !== undefined;
      setNotice(null);
      setNoticeRetry(null);
      setOfflineRunId(null);
      setWaitingRun(null);
      packSeed.current = null;
      // The game's own code (gameLoader.ts), fetched alongside the deal (the service worker's copy offline), so the
      // intro and the round draw it from their first frame.
      const code = loadTwice(() => loadGameDef(next));
      // The round's own screens (intro, stage, reveal), fetched alongside too (speed fix F1).
      const screens = loadTwice(loadPracticeRound);
      // A live deal when there is a connection; else (or when it doesn't come) a deal from the game's saved pack.
      // A slow live deal with no saved deal to fall back on is still waited for: only a failed request (or no
      // connection) ends in the "not saved" notice.
      type Made = { puzzle: unknown; sealed: string };
      let made: Made | null = null;
      let live: Promise<Made | null> | null = null;
      let slow = false;
      // The deal was asked for and failed (journeys B4): with a connection, that is not "not saved for offline play".
      let liveFailed = false;
      if (isOnline() || exampleMode) {
        live = (again
          ? practiceSameDealFn({ data: again })
          : practiceGenerateFn({ data: { type: next, example: exampleMode, ...(hillDeal ? { hill: true } : level !== NORMAL ? { level } : {}), ...(hillDeal && hillShown(next, ukWeekKey(Date.now())) ? { shown: true } : {}), ...(next === "beat" && trackRef.current && !exampleMode ? { track: trackRef.current } : {}) } })
        ).then(
          (m) => m as Made,
          () => {
            liveFailed = true;
            return null;
          },
        );
        try {
          made = await withTimeout(live, LIVE_DEAL_TIMEOUT_MS);
        } catch {
          slow = true;
        }
      }
      if (stale()) return;
      // Saved packs hold Normal deals only, so another level needs a connection (and a hill deal always does).
      let pack: number | null = null;
      if (!made && !exampleMode && level === NORMAL && !hillDeal && !again) {
        const deal = await takePackDeal(next);
        if (deal) {
          made = { puzzle: deal.puzzle, sealed: deal.sealed };
          pack = deal.id;
          // The marking code, from the offline copy, ready for the finish (nothing while the switch is off).
          if (phoneScores(next)) void import("@/lib/offline/phoneGrade").then((m) => m.loadPhoneGrade());
        }
      }
      // Still coming: waited for, with Back and Try again on the loading screen (MakingPuzzle.tsx).
      if (!made && slow && live) made = await live;
      if (stale()) return;
      const ready = made ? await Promise.all([code, screens]) : null;
      if (stale()) return;
      // The round's screens or the game's own code didn't come: a dropped connection, or a page still on the version
      // before an update, whose files are gone. As a deal that didn't come, and a version check below.
      const codeGone = ready !== null && (!ready[0] || !ready[1]);
      if (codeGone) made = null;
      if (!made) {
        const name = PUZZLE_REGISTRY[next].name;
        const failedOnline = codeGone || (liveFailed && isOnline());
        setNoticeRetry(failedOnline ? () => () => void load(next, quick, levelOverride, hill, again) : null);
        setNotice(
          failedOnline
            ? `Couldn’t get a ${name} game. Check your signal, then try again.`
            : unavailable(),
        );
        setType(null);
        setStage("list");
        // The list is where the app may move to the new version (practiceUpdateGate), so it does so at once.
        if (codeGone) void appUpdater()?.check({ force: true });
        return;
      }
      // Back while the deal was coming ended this round already (journeys B14).
      if (introCancelled.current) return;
      setPuzzle(made.puzzle as PuzzleData);
      keepOpenedGame(next);
      if (!exampleMode) notePracticeDay();
      packSeed.current = pack;
      // The account's best on the level this puzzle was dealt on (Classic until wave 3.5).
      setDeviceBest(bestOf(practiceProgressNow(), next, levelOf((made.puzzle as { level?: unknown }).level)));
      setSealed(made.sealed);
      setStartedAt(Date.now());
      markWelcomeDone();
      // A new player's first game opens on "your go" (WelcomeTry), and its clock starts on Go.
      if (welcomeNow.current === "choice") setWelcome("try");
      // This screen stays, as a picture, until the intro has been drawn under it; then its clock starts (introClock.ts).
      else beginIntro(quick === true && !goalFirst, goalFirst);
      setStage("intro");
    },
    [exampleMode, beginIntro, askTerms],
  );

  /**
   * "No clock" on a puzzle's page (Joe's signed sheets, 25 Dec 2026; docs/build-dec-2026/no-clock/README.md): the lights come
   * up from the button while the deal and the round's own screen load, then that screen takes over (NoClockRound.tsx). It
   * shares nothing with a timed round but this route's Back, music and update gate, and none of the recording below.
   */
  const [noClock, setNoClock] = useState<NoClockPress | null>(null);
  const [noClockMusic, setNoClockMusic] = useState<string | null>(null);
  const NoClockRound = useRef<NoClockScreen | null>(null);
  const openNoClock = useCallback(async (next: PuzzleType, button: HTMLElement) => {
    unlockAudio();
    if (practiceTermsDue()) return askTerms(() => void openNoClock(next, button));
    const name = PUZZLE_REGISTRY[next].name;
    setNoticeRetry(null);
    if (!isOnline()) return setNotice(`${name} with no clock needs a connection.`);
    setNotice(null);
    const id = ++loadId.current;
    const level = playLevel(next);
    const deal = dealNoClock(next, level);
    // (Asked for the terms first, the button has gone with its page: the round opens with no spread.)
    const lights = prefersReducedMotion() || !button.isConnected ? null : spreadLights(button);
    const [screen] = await Promise.all([loadTwice(loadNoClockRound), lights?.up]);
    if (!screen || id !== loadId.current) {
      lights?.release();
      if (id !== loadId.current) return;
      setNotice(`Couldn’t get a ${name} game. Check your signal, then try again.`);
      // The page is where the app may move to a new version, whose files these would be (as a timed deal's own notice).
      void appUpdater()?.check({ force: true });
      return;
    }
    NoClockRound.current = screen;
    notePracticeOpened(next);
    markWelcomeDone();
    setNoClock({ id, type: next, level, deal, release: () => lights?.release() });
    setStage("noclock");
  }, [askTerms]);
  const leaveNoClock = useCallback(() => {
    loadId.current++;
    setNoClock(null);
    setStage("list");
  }, []);

  // A Warm up tile (?game=): start that game once, then drop the parameter so Back and a reload show the list.
  const openedFromSearch = useRef(false);
  useEffect(() => {
    const wanted = search.game;
    // Only a playable game: a retired one's link opens the list (catalogue.ts isPlayable).
    if (openedFromSearch.current || !wanted || !isPlayable(wanted)) return;
    openedFromSearch.current = true;
    // Home's Play asks for the quick start (?quick=1): straight into the 3-2-1; any other link shows the full intro.
    void load(wanted as PuzzleType, search.quick === "1");
    // Back from the round lands on the game's page (gamePage.ts), not straight on the catalogue.
    void navigate({
      to: "/practice",
      search: { page: wanted },
      replace: true,
      state: (prev: unknown) => prev as never,
    });
  }, [search.game, search.quick, load, navigate]);

  const cancelIntro = useCallback(() => {
    loadId.current++;
    introCancelled.current = true;
    waiting.current = false;
    setChecking(null);
    setOfflineRunId(null);
    setWaitingRun(null);
    grading.current = true;
    draftAnswer.current = "";
    clearStageState(stateKey);
    setPuzzle(null);
    setType(null);
    setSealed("");
    setGraded(null);
    setRevealAt(null);
    setStartedAt(0);
    setHelpOpen(false);
    setNoClock(null);
    setStage("list");
  }, [stateKey]);

  // Back during a round (journeys B14): the address drops from the game's page to the catalogue, so the round that was
  // being played ends with it, instead of carrying on under the Games list. A finished round's result leaves with its address
  // too (24 Dec 2026; a run waiting for the server stays queued), as does any round when Back lands on another game's page.
  const lastPage = useRef(search.page);
  useEffect(() => {
    const before = lastPage.current;
    lastPage.current = search.page;
    if (before && !search.page && (stage === "loading" || stage === "intro" || stage === "puzzle")) {
      stopWarning10();
      cancelIntro();
    } else if (before && search.page !== before && stage !== "list") {
      stopWarning10();
      cancelIntro();
    }
  }, [search.page, stage, cancelIntro]);

  const prepMs = puzzlePrepMs(puzzle ?? undefined);
  const durationMs = puzzleDurationMs(puzzle ?? undefined);
  const clockStart = stage === "puzzle" ? startedAt + prepMs : null;
  const timeLimitMs = puzzleTimeLimitMs(puzzle ?? undefined);
  // The shared signature beat, once this run's graded verdict lands.
  const signatureVerdict = useMemo(() => (graded ? practiceVerdict(graded) : null), [graded]);
  useSignatureVerdict(graded ? stateKey : null, signatureVerdict);
  const clockDeadline = clockStart === null ? null : clockStart + timeLimitMs;
  const msRemaining = clockDeadline === null ? timeLimitMs : Math.max(0, clockDeadline - now);
  const runMs = stage === "puzzle" ? puzzleRunMs(puzzle ?? undefined) : null;

  const grade = useCallback(
    async (answer: string, meta?: SubmitMeta) => {
      if (!puzzle || grading.current) return;
      grading.current = true;
      // This round's own load: its answer may come back after the player has gone on to something else.
      const mine = loadId.current;
      const here = () => mine === loadId.current;
      noteSignatureSubmit(puzzle.type);
      noteRoundEnded(puzzle.type, { answer, by: "submit" });
      setEndedKey(stateKey);
      stopWarning10();
      stopRecording();
      // Dev Orbit jump runs are never graded, stored or offered as demos.
      if (puzzle.type === "orbit" && orbitDevPlanet() !== null) {
        setRecording(null);
        clearStageState(stateKey);
        setPuzzle(null);
        setType(null);
        setGraded(null);
        setStage("list");
        return;
      }
      playLock();
      if (!exampleRun.current) notePracticeFinished(puzzle.type);
      const remaining =
        clockDeadline === null ? timeLimitMs : Math.max(0, clockDeadline - Date.now());
      // The same deal again (practiceSameDeal.ts) counts for nothing, as an intro example: never queued, never recorded.
      const wasExample = exampleRun.current || sameDealRun.current;
      // Offline practice: a pack deal (or any run with no connection) is queued on the phone and graded by the
      // server when there is one; the result screen waits on it. A live deal whose answer can't be sent too.
      const queueThisRun = async () => {
        const extra = { reactionAvgMs: meta?.reactionAvgMs, correctCount: meta?.correctCount, errors: meta?.errors };
        const playedAt = Date.now();
        // The phone's own result (behind src/config/offlineScoresConfig.ts; null while off): shown now, never sent.
        const marked = phoneScores(puzzle.type)
          ? await import("@/lib/offline/phoneGrade").then((m) => m.phoneGrade(puzzle, answer, remaining, extra)).catch(() => null)
          : null;
        const before = practiceProgressNow();
        const run = await queueRun({
          type: puzzle.type,
          packSeed: packSeed.current,
          puzzle,
          sealed,
          answer,
          msRemaining: remaining,
          extra,
          playedAt,
          arcade: isArcadeScreenType(puzzle.type),
          ...(marked ? { phone: marked.result } : {}),
        });
        void flushQueue();
        if (!here()) return;
        setChecking(null);
        if (marked) {
          const result: Graded = { ...marked.result, puzzle, answer: marked.answer, playId: null };
          const progress = provisionalProgress(before, { type: puzzle.type, level: levelOf((puzzle as { level?: unknown }).level), score: marked.result.score });
          setDeviceBest(progress.best);
          setNewBest(progress.improved);
          setRevealBest(progress.counted ? (progress.previousBest === null ? null : progress.best) : undefined);
          setEarnedStar(runStarLine(progress));
          setStillSaving(false);
          setGraded(result);
          setWaitingRun({ id: run.id, sealed: !OPEN_DEAL_TYPES.has(puzzle.type) });
          showResult(result);
          return;
        }
        setOfflineRunId(run.id);
        // A game with its own finish plays it first; the screen follows (roundEnd below).
        if (!roundEndArmed(puzzle.type)) setStage("offline");
      };
      if (!wasExample && (packSeed.current !== null || !isOnline())) {
        await queueThisRun();
        return;
      }
      let result: Awaited<ReturnType<typeof practiceGradeFn>>;
      notePracticeSent();
      setChecking({ key: stateKey, step: "sent", provisional: isArcadeScreenType(puzzle.type) ? provisionalScore(answer) : null });
      // The start token, if it has come (never waited on for long: the grade bounds the claim without it too).
      const start = startToken.current ? await withTimeout(startToken.current, 1_500).catch(() => null) : null;
      startToken.current = null;
      try {
        result = await practiceGradeFn({
          data: {
            puzzle,
            sealed,
            answer,
            msRemaining: remaining,
            ...(start ? { start } : {}),
            clientVersion: APP_BUILD_ID,
            ...inputTypeField(),
            extra: {
              reactionAvgMs: meta?.reactionAvgMs,
              correctCount: meta?.correctCount,
              errors: meta?.errors,
            },
          },
        });
      } catch (error) {
        if (wasExample) {
          // Never queued: the round goes, and says why.
          console.warn("practice: the grade failed", error);
          if (!here()) return;
          cancelIntro();
          setNotice("Couldn’t check that game. Check your signal, then try again.");
          return;
        }
        await queueThisRun();
        return;
      }
      const { extraJson, ...rest } = result as typeof result & { extraJson?: string | null };
      let extra: Record<string, unknown> | null = null;
      try {
        extra = extraJson ? (JSON.parse(extraJson) as Record<string, unknown>) : null;
      } catch {
        extra = null;
      }
      if (here()) {
        setChecking(null);
        setGraded({ ...(rest as Graded), extra });
      }
      // King of the Hill (Joe, 4 Dec 2026): what a hill run did is said on the game's page after Back, never on the
      // reveal, so nothing there can make the board smaller.
      const hill = (rest as Graded).hill;
      if (hill) setLastHill({ game: (rest as Graded).puzzle.type, outcome: hill });
      if (!wasExample) {
        // Stars and bests are the server's (the grade's own `progress`, counted on the account); intro examples never count.
        const record = practiceRunRecord(result.progress, deviceBest);
        applyPracticeRun(puzzle.type, result.progress);
        if (here()) {
          setDeviceBest(record.best);
          setNewBest(record.improved);
          setRevealBest(result.progress?.counted ? (result.progress.previousBest === null ? null : result.progress.best) : undefined);
        }
        // The device's challenge record (the list reads the server's progress, which wins wherever it has a row).
        recordPracticeGoals(puzzle.type, result.score, extra, record.best, undefined, result.classicClock);
        if (here()) {
          setEarnedStar(runStarLine(result.progress));
          setStillSaving(result.progress?.pending === true);
        }
        // The challenges the server completed on this run: their moment waits for the list (never over the reveal).
        queueChallengeMoments((result as { challenges?: unknown }).challenges);
        // This device's first finished round starts its offline packs (lib/offline/packGrowth.ts), not the app's
        // opening: the top-up runs once the player is back on the list (a round on screen holds it).
        if (notePracticeRoundFinished()) firstPacks.current = true;
      }
      if (!here()) return;
      showResult({ ...(rest as Graded), extra });

      /** What follows a round's result, the server's or the phone's own: its finish, the beat's hold, or the reveal at once. */
      function showResult(shown: Graded) {
        // The result screen was already up, waiting for this.
        if (waiting.current) {
          waiting.current = false;
          setStartedAt(Date.now());
          setStage("reveal");
          return;
        }
        // A game with its own finish: that, its performance box, then the reveal (roundEnd below).
        if (roundEndArmed(shown.puzzle.type)) return;
        // When the beat fires (a solve, a 120+ run) the board stays until it has finished
        // (at most 2 s from the solve; a tap skips the wait); otherwise the reveal is at once.
        // Stage 12's shared finish: a round with no beat holds for its finish ("At the buzzer", "Final tally") instead.
        const verdictNow = practiceVerdict(shown);
        const holdUntil = signatureHoldUntil(verdictNow) ?? finishHoldUntil(verdictNow) ?? boardWinHoldUntil(verdictNow);
        if (holdUntil !== null) {
          setRevealAt(holdUntil);
          return;
        }
        setStartedAt(Date.now());
        setStage("reveal");
      }
    },
    [puzzle, sealed, clockDeadline, timeLimitMs, stopRecording, stateKey, deviceBest, cancelIntro],
  );

  // A score that takes a while (24 Dec 2026): the finished board says so at once, then gives way to the result screen, which
  // has Back and Play again. The server's score still lands there, or on the player's record if they have gone.
  const checkingStep = checking?.step ?? null;
  const checkingKey = checking?.key ?? null;
  useEffect(() => {
    if (checkingKey === null || checkingStep === "waiting") return;
    const [ms, step] = checkingStep === "sent" ? ([SCORING_AFTER_MS, "scoring"] as const) : ([SLOW_GRADE_MS - SCORING_AFTER_MS, "waiting"] as const);
    const timer = window.setTimeout(() => setChecking((c) => (c ? { ...c, step } : c)), ms);
    return () => window.clearTimeout(timer);
  }, [checkingKey, checkingStep]);

  const showReveal = useCallback(() => {
    setRevealAt(null);
    setStartedAt(Date.now());
    setStage("reveal");
  }, []);
  const queuedRun = useQueuedRun(offlineRunId);
  // The phone's own result on screen (offlineScoresConfig.ts): the server's takes its place when it comes and differs.
  const answeredRun = useQueuedRun(waitingRun?.id ?? null);
  useEffect(() => {
    if (!waitingRun || !answeredRun || answeredRun.id !== waitingRun.id || answeredRun.status === "queued") return;
    if (answeredRun.status === "rejected") {
      // As today: the server couldn't check this run, so it doesn't count.
      setDeviceBest(bestOf(practiceProgressNow(), answeredRun.type, levelOf((answeredRun.puzzle as { level?: unknown }).level)));
      setNewBest(false);
      setEarnedStar(null);
      setOfflineRunId(waitingRun.id);
      setWaitingRun(null);
      setStage((s) => (s === "reveal" ? "offline" : s));
      return;
    }
    const { score, isCorrect, improved, serverExtra } = answeredRun;
    if (serverExtra !== undefined && typeof score === "number") {
      setGraded((g) => (g ? { ...g, score, isCorrect: isCorrect === true, extra: serverExtra } : g));
      setNewBest(improved === true);
      setRevealBest(undefined);
      setDeviceBest(bestOf(practiceProgressNow(), answeredRun.type, levelOf((answeredRun.puzzle as { level?: unknown }).level)));
      setEarnedStar(null);
    }
    if (!waitingRun.sealed) setWaitingRun(null);
  }, [waitingRun, answeredRun]);
  const roundEndResult = useMemo<RoundEndResult | null>(() => {
    if (offlineRunId) {
      const score = (queuedRun?.status === "confirmed" ? queuedRun.score : queuedRun?.provisional) ?? null;
      return { correct: false, score: null, msRemaining: 0, answer: "", extra: null, offline: { status: queuedRun?.status ?? "queued", score } };
    }
    if (!graded && checking?.step === "waiting") return { correct: false, score: null, msRemaining: 0, answer: "", extra: null, offline: { status: "queued", score: checking.provisional } };
    return graded ? { correct: graded.isCorrect, score: graded.score, msRemaining: graded.msRemaining, answer: graded.answer, extra: graded.extra ?? null, correctCount: graded.correctCount, errors: graded.errors, reactionAvgMs: graded.reactionAvgMs } : null;
  }, [offlineRunId, queuedRun, graded, checking]);
  const roundEnd = useRoundEndSequence({
    key: stage === "puzzle" ? stateKey : null,
    puzzle,
    answered: graded?.solutionLocked ? undefined : graded?.puzzle,
    playing: stage === "puzzle" && roundEndResult === null,
    result: roundEndResult,
    needsResult: true,
    msLeft: runMs !== null ? arcadeTimeLeft(runMs) : msRemaining,
    // A new player's first result: its box stays up behind the name (WelcomeName).
    onContinue: welcome === "play" ? () => setWelcome("name") : undefined,
  });
  useEffect(() => {
    if (!roundEnd.finished || stage !== "puzzle") return;
    if (offlineRunId) setStage("offline");
    else if (graded) showReveal();
    else if (checkingStep === "waiting") {
      waiting.current = true;
      setStage("offline");
    }
  }, [roundEnd.finished, stage, offlineRunId, graded, showReveal, checkingStep]);
  // A game with no finish of its own goes straight to the result screen.
  const finishing = roundEnd.holding || roundEnd.finished;
  useEffect(() => {
    if (stage !== "puzzle" || checkingStep !== "waiting" || finishing) return;
    waiting.current = true;
    setStage("offline");
  }, [stage, checkingStep, finishing]);
  const holding = stage === "puzzle" && (revealAt !== null || roundEnd.holding);
  useEffect(() => {
    if (!holding || revealAt === null) return;
    const timer = window.setTimeout(showReveal, Math.max(0, revealAt - Date.now()));
    // A tap anywhere goes to the reveal at once.
    const skip = () => showReveal();
    document.addEventListener("pointerdown", skip, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", skip, true);
    };
  }, [holding, revealAt, showReveal]);

  // Round music: the one owner is this practice round state (useRoundMusic).
  // It starts as the 3-2-1 begins (or at the game, when Ready skipped it) and
  // stops only at time up, an early end, the reveal, Back or leaving practice.
  const countdownBegun = stage === "intro" && !intro.held && now - startedAt >= INTRO_MS - INTRO_COUNTDOWN_MS;
  const musicRemaining =
    stage === "puzzle"
      ? roundMusicRemaining(msRemaining, runMs, clockStart, now, arcadeMsRemaining)
      : null;
  const roundEnded = endedKey === stateKey;
  useRoundMusic(
    {
      // A no-clock round's music plays on, with no build-up: its clock has a day on it.
      ...(noClock
        ? { key: noClockMusic ?? stateKey, track: roundMusicFor(noClock.type, puzzleDef(noClock.type).category), on: noClockMusic !== null, remainingMs: NO_CLOCK_LIMIT_MS, reason: "practice-back" }
        : {
      key: stateKey,
      track: type ? roundMusicFor(type, puzzleDef(type).category) : null,
      on: countdownBegun || (stage === "puzzle" && !roundEnded && (musicRemaining ?? 1) > 0),
      remainingMs: musicRemaining,
      reason:
        stage === "puzzle"
          ? roundEnded
            ? "early-end"
            : "timer"
          : stage === "reveal"
            ? "reveal"
            : "practice-back",
          }),
    },
    "left-practice",
  );

  // The intro runs for exactly as long as it does in a room.
  useEffect(() => {
    if (stage !== "intro" || introCancelled.current) return;
    if (intro.held || now - startedAt < INTRO_MS) return;
    beginRound();
  }, [stage, now, startedAt, beginRound, intro.held]);

  // Out of time: grade an empty answer, exactly as a room does.
  useEffect(() => {
    if (stage !== "puzzle" || !puzzle) return;
    if (now - startedAt <= durationMs) return;
    // Stage 12's shared finish: "At the buzzer" with what the draft achieved, while the board is still up. Once only:
    // this effect runs on every clock tick until the reveal, and a round already being graded has had its finish.
    if (!grading.current) {
      playTimeoutFinish(puzzle.type, draftAnswer.current, stateKey);
      noteRoundEnded(puzzle.type, { answer: draftAnswer.current, by: "clock" });
    }
    void grade(draftAnswer.current);
  }, [stage, now, startedAt, durationMs, puzzle, grade, stateKey]);

  // Practice's reveal stays until Play again or Back (27 Oct 2026): no separate result page.

  const welcomeView = useWelcome({
    step: welcome,
    setStep: setWelcome,
    asked: search.first === "1" && !search.game,
    stage,
    type,
    puzzle,
    score: graded?.score ?? null,
    notice,
    load,
    again: () => reload.current?.(),
    beginRound,
    endRound: cancelIntro,
  });
  if (termsScreen) return termsScreen;
  if (welcomeView.screen) return welcomeView.screen;

  if (stage === "list") {
    // Offline practice: which games wait on the server, and (with no connection) which can't be played now.
    const pendingTypes = new Set(offlineStore.runs.filter((r) => r.status === "queued").map((r) => r.type));
    const offlineMark = (key: PuzzleType) => {
      if (online || !offlineStore.loaded) return null;
      if (ONLINE_ONLY_TYPES.has(key))
        return (
          <span data-online-only className="of-mark">
            <Icon name="offline" size={18} style={{ width: 15, height: 15 }} />
            Online only
          </span>
        );
      if ((offlineStore.counts[key] ?? 0) === 0)
        return (
          <span data-none-saved className="of-mark">
            <Icon name="offline" size={18} style={{ width: 15, height: 15 }} />
            None saved
          </span>
        );
      return null;
    };
    // A game's page (phase 2 step 3): opened from a tile, the hero, Home's Recently played or Challenges.
    if (pageType && isPlayable(pageType)) {
      const pageMark = offlineMark(pageType);
      return (
        <PhoneShell skin="practice" railTab="practice">
              <GamePage
                type={pageType}
                name={PUZZLE_REGISTRY[pageType].name}
                progress={progressView}
                server={serverChallenges}
                account={serverChallenges?.account ?? isAccountNow}
                notice={notice}
                onNoticeRetry={noticeRetry}
                mark={pageMark}
                onBack={closePage}
                level={levelChoice.games[pageType] ?? levelChoice.catalogue}
                onLevel={(next) => setGameLevel(pageType, next)}
                onPlay={() => void load(pageType, true)}
                onIntro={gameMet(pageType) ? () => void load(pageType, "goal") : undefined}
                onNoClock={offersNoClock(pageType) ? (button) => void openNoClock(pageType, button) : undefined}
                options={pageType === "beat" ? <TrackRow track={track} onTrack={setTrack} /> : null}
                hill={hasHill(pageType) ? (
                    <HillPanel
                      game={pageType}
                      lastRun={lastHill?.game === pageType ? lastHill.outcome : null}
                      onPlay={() => void load(pageType, true, HILL_LEVEL, true)}
                    />
                  ) : null}
              />
        </PhoneShell>
      );
    }
    const stars = { earned: progressView?.stars ?? 0, total: STAR_TOTAL_MAX };
    return (
      <PhoneShell
        tabs="practice"
        title="Games"
        headerAction={
          <CatalogueHeaderTools stars={stars.earned} total={stars.total} searchOpen={searchOpen} onSearch={toggleSearch} />
        }
        aside={<PageAside panels={["public", "daily", "week"]} />}
      >
        <GamesCatalogue
          progress={progressView}
          query={query}
          onQuery={setQuery}
          searchOpen={searchOpen}
          view={gamesView}
          onView={setGamesView}
          hidden={heldBack}
          tileStyle={myTileStyle}
          onOpen={openPage}
          onPlay={(next) => void load(next, true)}
          tileExtra={(key) => {
            const mark = offlineMark(key);
            const pending = pendingTypes.has(key);
            return (
              <>
                {mark || pending ? (
                  <span aria-hidden={mark ? undefined : true} className="gm-tile-badge">
                    {/* Offline practice: a run of this game is waiting for the server (the best may still change). */}
                    {mark ?? <PendingClock />}
                  </span>
                ) : null}
                <TileBest type={key} pending={pending} progress={progressView} />
              </>
            );
          }}
          before={
            <>
              {/* The fresh start (10 Nov 2026): a one-time note, once per player (the server remembers it). */}
              {progressView && !progressView.noteSeen ? (
                <p role="status" data-practice-refresh-note className="jz-panel jz-empty-line">
                  {PRACTICE_REFRESH_NOTE}
                </p>
              ) : null}
              <DevKeyStatus status={demoStatus} />
              {/* Offline practice: Add to Home Screen (iPhone Safari only, shown from <html data-offline-install>). */}
              <OfflineInstallCard />
              {notice ? (
                <p role="status" data-practice-notice className="jz-panel jz-empty-line">
                  {notice}
                  {noticeRetry ? (
                    <span className="mt-2 block">
                      <Button variant="secondary" size={44} onClick={noticeRetry} data-practice-notice-retry>
                        Try again
                      </Button>
                    </span>
                  ) : null}
                </p>
              ) : null}
              {demoKey ? (
                <label className="jz-panel jz-row">
                  <span className="jz-row-text">
                    <span className="jz-row-title">Intro examples</span>
                    <span className="jz-row-sub whitespace-normal">
                      Each game loads its fixed intro example, for recording demos.
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={exampleMode}
                    onChange={(e) => setExampleMode(e.target.checked)}
                    className="h-5 w-5 shrink-0"
                    style={{ accentColor: "var(--primary)" }}
                  />
                </label>
              ) : null}
              <ChallengeMoments />
            </>
          }
          after={
            <>
              <OfflineRuns runs={offlineStore.runs} now={Date.now()} />
              {/* No Retired section (13 Nov 2026, Joe's rule): retired games are out of the app (catalogue.ts isPlayable). */}
              <PracticeFooter />
            </>
          }
        />
      </PhoneShell>
    );
  }

  if (stage === "noclock" && noClock && NoClockRound.current) {
    const Round = NoClockRound.current;
    return (
      <Round
        key={noClock.id}
        press={noClock}
        onLeave={leaveNoClock}
        onMusic={setNoClockMusic}
        onTimed={() => {
          setNoClock(null);
          void load(noClock.type, true, noClock.level);
        }}
      />
    );
  }

  if (stage === "offline" && type) {
    return (
      <RoundSuspense>
        <PhoneShell skin="room">
          <OfflineRunResult runId={offlineRunId} type={type} checking={offlineRunId === null ? checking : null} onPlayAgain={() => void load(type, true)} onBack={() => setStage("list")} />
        </PhoneShell>
      </RoundSuspense>
    );
  }

  if (stage === "loading" || !puzzle || !type) {
    return <MakingPuzzle key={stateKey} game={type ?? (isPlayable(search.game) ? search.game : null)} onBack={cancelIntro} onRetry={() => reload.current?.()} />;
  }

  if (stage === "intro") {
    return (
      // The intro draws the game frame's header itself (RoundIntro, Polish batch R).
      <RoundSuspense>
        <PhoneShell gameType={type} bare>
          <RoundIntro
            round={1}
            type={type}
            startedAt={startedAt}
            now={now}
            outcomes={[]}
            practice
            held={intro.held}
            autoStart={!intro.waiting}
            deviceBest={deviceBest}
            onBack={cancelIntro}
            puzzle={puzzle}
            onReady={() => {
              if (introCancelled.current || intro.held) return;
              playLock();
              if (intro.waiting) intro.count();
              else beginRound();
            }}
          />
        </PhoneShell>
      </RoundSuspense>
    );
  }

  // A puzzle whose solution is still sealed: its finish and performance box have shown; the answer screen waits for the server.
  if (stage === "reveal" && waitingRun?.sealed && type) {
    return (
      <RoundSuspense>
        <PhoneShell skin="room">
          <OfflineRunResult runId={waitingRun.id} type={type} onPlayAgain={() => void load(type, true)} onBack={() => setStage("list")} />
        </PhoneShell>
      </RoundSuspense>
    );
  }

  if (stage === "reveal" && graded) {
    return (
      <RoundSuspense>
        <PhoneShell constrained gameScreen reveal gameType={type}>
          <AnswerReveal
            round={1}
            practice
            puzzle={graded.puzzle}
            answersReady
            solutionLock={graded.solutionLocked ? HILL_TEXT.locked : null}
            myAnswer={graded.answer || null}
            myCorrect={graded.isCorrect}
            myReactionAvgMs={graded.reactionAvgMs}
            myMsRemaining={graded.msRemaining}
            myScore={graded.score}
            myExtra={graded.extra ?? null}
            personalBest={newBest}
            practiceBest={revealBest}
            starLine={earnedStar}
            stillSaving={stillSaving}
            startedAt={startedAt}
            now={now}
            onPlayAgain={() => void (hillRun.current && hillRule(type) === "best" ? load(type, true, HILL_LEVEL, true) : load(type, true))}
            onSameDeal={
              SAME_DEAL_TYPES.has(type) && waitingRun === null && !hillRun.current && !exampleMode && sealed
                ? () => void load(type, true, puzzleLevel(graded.puzzle), false, { puzzle: graded.puzzle, sealed })
                : undefined
            }
            onBack={() => setStage("list")}
            // A counted play can be sent as a one-game challenge (stage 8 PR 8): its deal is kept on the server.
            challenge={
              typeof graded.playId === "number" ? (
                <ChallengeAFriendButton
                  source={{ kind: "practice", ref: String(graded.playId) }}
                  type={graded.puzzle.type}
                  score={graded.score}
                  short
                />
              ) : undefined
            }
            onPlayLevel={(next) => {
              // The step-up card's "Play Hard": this game's level from now on (its page shows it too), then the round.
              setGameLevel(type, next);
              void load(type, true, next);
            }}
          />
          <SaveDemoButton
            demoKey={demoKey}
            puzzle={graded.puzzle}
            sealed={sealed}
            answer={graded.answer}
            recording={recording}
          />
        </PhoneShell>
      </RoundSuspense>
    );
  }

  const clockActive = clockStart !== null && now >= clockStart;
  return (
    <RoundSuspense>
      <PlayParts.Provider value={{
        timer: (
          <TimerBar
            msRemaining={roundEnd.clockMs !== null ? roundEnd.clockMs : holding ? 0 : runMs !== null ? arcadeMsRemaining(runMs) : msRemaining}
            totalMs={runMs ?? timeLimitMs}
            endedEarly={(runMs !== null && arcadeEndedEarly(runMs)) || (graded !== null && graded.msRemaining > 250)}
            runOver={runMs !== null && arcadeEndedEarly(runMs)}
            active={clockActive && !holding}
          />
        ),
        finish: (
          <>
            {roundEnd.layer}
            {checking?.step === "scoring" && (!holding || roundEnd.waiting) ? (
              <div role="status" data-practice-scoring="" className="pr-scoring">
                <LoadingLine label="Checking your score" size={24} />
              </div>
            ) : null}
          </>
        ),
        board: (
          <PracticeGameStage
            steady={isArcadeScreenType(puzzle.type)}
            key={stateKey}
            stateKey={stateKey}
            practice={!exampleMode}
            puzzle={puzzle}
            phaseStartedAt={startedAt}
            roundNow={Date.now}
            now={now}
            // As in a room: a line or a piece still in hand at the buzzer never changes the board the finish plays over.
            locked={roundEnded && !isArcadeScreenType(puzzle.type)}
            onSubmit={(answer, meta) => void grade(answer, meta)}
            onDraftAnswer={(answer) => {
              draftAnswer.current = answer;
            }}
            checkWord={async (word, found, path) => {
              const verdict = await practiceCheckWordFn({
                data: { puzzle, word, found, path: path ?? [], sealed },
              });
              recorder.current?.verdict(verdict);
              return verdict;
            }}
            checkMoves={async (moves) => {
              // Word Thief's letters arrive on the server's clock: the round's start token rides with each check.
              const start = puzzle.type === "wordthief" && roundStart.current ? await roundStart.current : null;
              return (await practiceCheckMovesFn({ data: { puzzle, sealed, moves, ...(start ? { start } : {}) } })) as MovesView | null;
            }}
          />
        ),
      }}>
        <PracticeFrame
          type={type}
          puzzle={puzzle}
          stateKey={stateKey}
          deviceBest={deviceBest}
          holding={holding}
          helpOpen={helpOpen}
          setHelpOpen={setHelpOpen}
          recordArea={recordArea}
        />
      </PlayParts.Provider>
      {welcomeView.over}
    </RoundSuspense>
  );
}


// Only the live parts consume the tick. Keep one shell, header, game menu and
// help tree across ticks. The timer and Stage still receive every sample and
// the latest callbacks, including on the exact tick that ends the round.
const PlayParts = createContext<{ timer: ReactNode; board: ReactNode; finish: ReactNode } | null>(null);

function LivePart({ name }: { name: "timer" | "board" | "finish" }) {
  return useContext(PlayParts)?.[name] ?? null;
}

const PracticeFrame = memo(function PracticeFrame({
  type, puzzle, stateKey, deviceBest, holding, helpOpen, setHelpOpen, recordArea,
}: {
  type: PuzzleType;
  puzzle: PuzzleData;
  stateKey: string;
  deviceBest: number | null;
  holding: boolean;
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;
  recordArea: (el: HTMLDivElement | null) => void;
}) {
  return (
    <PhoneShell constrained gameScreen play gameType={type}>
      <GameLayout
        label="Practice"
        level={puzzleLevel(puzzle)}
        title={puzzleName(puzzle.type)}
        onHelp={() => setHelpOpen(true)}
        // Practice has no live score: the block shows this device's best under today's stamps.
        score={<FrameScore label="Best" value={deviceBest} />}
        timer={puzzleShowsTimer(puzzle) ? <LivePart name="timer" /> : undefined}
        beforeGame={
          puzzle.type === "balance" ? (
            <div id={`balance-progress-${stateKey}`} className="h-3 w-full shrink-0" />
          ) : undefined
        }
        stageRef={recordArea}
        locked={holding}
        held={holding}
        overlay={
          <>
            <PuzzleHelp type={puzzle.type} open={helpOpen} onClose={() => setHelpOpen(false)} level={levelOfPuzzle(puzzle)} />
            <LivePart name="finish" />
          </>
        }
      >
        <LivePart name="board" />
      </GameLayout>
    </PhoneShell>
  );
});

/** Why a game can't be dealt with no connection, and one that can be played now, if any is saved. */
function unavailableNotice(type: PuzzleType, o: { hill: boolean; again: boolean; level: Level; saved: Partial<Record<PuzzleType, number>> }): string {
  const name = PUZZLE_REGISTRY[type].name;
  if (ONLINE_ONLY_TYPES.has(type)) return `${name} is online only.`;
  if (o.hill) return `${name}’s hill needs a connection.`;
  if (o.again) return "Playing the same deal again needs a connection.";
  if (o.level !== NORMAL) return `${name} on ${LEVEL_LABEL[o.level]} needs a connection. Normal games are saved for offline play.`;
  const other = (Object.keys(o.saved) as PuzzleType[]).find((t) => t !== type && isPlayable(t) && (o.saved[t] ?? 0) > 0);
  return `No ${name} games are saved for offline play yet.${other ? ` ${PUZZLE_REGISTRY[other].name} is saved and ready to play.` : ""}`;
}

/** The round's screens (practiceRound.tsx) are loaded beside the deal; until they are, the "Making a puzzle" line. */
/** How long a player stays on the Games list before the first offline download starts (speed fix F8). */
const FIRST_FILL_DELAY_MS = 8000;

function RoundSuspense({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={<MakingPuzzle />}
    >
      {children}
    </Suspense>
  );
}
