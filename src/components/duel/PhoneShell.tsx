import { FitText } from "@/components/app/FitText";
import { useMomentEnter } from "@/components/fx/useMomentEnter";
import { createContext, Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";

import { GameMenu } from "./GameMenu";
import { BOARD_FILL, CATEGORY_NAMES, FrameName, GoalLine, useBoardTray } from "./GameFrame";
import { AppHeader } from "@/components/app/AppHeader";
import { holdDarkStatusBar } from "@/lib/appearance";
import { FxLayer } from "./FxLayer";
import type { PuzzleType } from "@/lib/duel/types";
import { revealPaletteStyle } from "@/lib/duel/revealPalette";
import { puzzleDef } from "@/lib/duel/catalogue";
import { usePuzzleSurfaces } from "@/components/puzzles/usePuzzleSurfaces";
import { GameLayoutDevOverlay } from "./GameLayoutDevOverlay";
import { GameColumnLayout } from "@/components/puzzles/gameColumn";
import { useTwoThumbTaps } from "@/components/puzzles/useTwoThumbTaps";
import { usePuzzleHaptics } from "@/components/puzzles/usePuzzleHaptics";
import { usePuzzleRejections } from "@/components/puzzles/usePuzzleRejections";
import { AppTabBar, type AppTab } from "@/components/app/AppTabBar";
import { DeletionNotice } from "@/components/account/DeletionNotice";
import { SaveProgressSlot } from "@/components/account/SaveProgressSlot";
import { NotificationAskSlot } from "@/components/push/NotificationAskSlot";
import { BadgeMoment } from "@/components/badges/BadgeMoment";
import { SeasonNotice } from "@/components/seasons/SeasonNotice";
import type { ThemeSkin } from "@/lib/theme";
import { OfflineBanner } from "@/components/offline/OfflineBanner";
import { AppRail } from "@/components/app/AppRail";
import { ScoreFrameContext } from "@/components/frame/ScoreBug";
import { scoreModeOf } from "@/lib/gameFrame/scoreBug";
import { ArenaGamePanel } from "./ArenaGamePanel";
import { PuzzleFrameHost } from "@/components/frame/PuzzleFrame";
import { ArenaScreenTools } from "./ArenaScreenTools";
import { ThumbRowContext, ThumbRowHost } from "@/components/frame/ThumbRow";
import { useKeyHints } from "@/components/frame/KeyHints";
import { hiddenPadFor, keyHintsOn } from "@/lib/gameFrame/desktopButtons";
import { hasThumbRow } from "@/lib/gameFrame/thumbRow";
import { hudBandFor } from "@/lib/gameFrame/hudBands";
import { useLandscapeChosen } from "@/lib/gameFrame/landscape";
import { useArenaPanelsHidden } from "@/lib/gameFrame/screenMode";
import { createPortal } from "react-dom";
import { arcadeGroupOf } from "@/lib/duel/arcadeGroups";
import type { DeskGeometry } from "@/lib/deskFrame/geometry";
import { DeskFigures, DeskFrameArt, DeskFrameBoards } from "@/components/deskFrame/lazy";
import { useDeskMounts } from "@/lib/deskFrame/useDeskMounts";
import { usePreloadDeskFrame, useDeskFrame } from "@/lib/deskFrame/useDeskFrame";
import { ArenaMount, useArenaLayout, useArenaMount, cabinetFits, cabinetLeftOn, ARENA_PANEL_LEFT_W, ARENA_PANEL_W } from "@/lib/gameFrame/arena";
import { TimerLookContext, useGameTimer } from "@/lib/gameFrame/headerStyle";
import { useFrameTimerHidden } from "@/lib/gameFrame/frameTimer";
import { BannerSlot } from "@/components/app/PageAside";
import { useLayoutMode } from "@/lib/layoutMode";
import { useHomeBeneath, useNavPlacement, useNavScroll } from "@/components/nav/navigation";
import { DESKTOP_MODES } from "@/lib/duel/desktopModes";
import { threeViewWanted } from "@/lib/three/gate";
import { ControlSchemeContext, useControlScheme } from "@/lib/gameControls";
import { GameKeysOff } from "@/lib/desktop";
import { DesktopPresentation, type DesktopPresentationValue } from "@/lib/desktopPresentation";
import { LevelMark } from "@/design/components/LevelMark";
import { FrameLabel } from "@/components/frame/FrameLabel";
import { HeaderLine } from "@/components/frame/HeaderLine";
import { OverchargeEvent } from "@/components/frame/OverchargeEvent";
import { GameMotif } from "@/design/components/GameMotif";
import { hasMotif } from "@/lib/gameFrame/motif";
import { RaceStripSlot } from "@/components/frame/RaceStrip";
import { useFinalRoundActive } from "@/components/moments/lastRoundSignal";
import { StageBackdrop } from "@/design/components/StageBackdrop";
import { levelsOf } from "@/lib/levels/gameLevels";
import { LEVEL_LABEL, type Level } from "@/lib/levels/levels";

interface PhoneShellProps {
  children: ReactNode;
  /**
   * The answer reveal (3 Nov 2026): its own screen, not an overlay on the game. The game's screen background
   * gives way to a gradient in the game's own colours (revealPalette.ts, from its tile; polish-layout/reveal-screen.css).
   */
  reveal?: boolean;
  /** Hide the slim top bar (the home screen carries its own big wordmark). */
  bare?: boolean;
  /** Lock active puzzle and reveal layouts to the device viewport. */
  constrained?: boolean;
  /** Suppress iOS selection/callouts throughout an active round screen. */
  gameScreen?: boolean;
  gameType?: PuzzleType | undefined;
  /** Room score summary that replaces the wordmark (screens other than a live round; the frame has its own score). */
  gameHeader?: ReactNode;
  /** A small control on the right of the top bar (a guest's Leave between rounds, the room's ⋯ menu). */
  topAction?: ReactNode;
  /** The tab pages' slate background on a page that isn’t a tab (the invite moment: the host alone). */
  slate?: boolean;
  /** A tab page's title, drawn in its header beside the avatar (the components step, 14 Nov 2026). */
  title?: string;
  /**
   * A page pushed from a tab (phase 2 step 3: a game's page from Games): where the rail is drawn, it is drawn full
   * with this tab current (as the tab's own page), not compact. No effect on a phone or without a rail.
   */
  railTab?: AppTab;
  /**
   * A page under a tab that keeps the tab bar but draws its own heading (the Ranked roster, 2 Jan 2027): no app header, and
   * tapping the current tab goes to the tab's own page through this, not to the top.
   */
  onTabHome?: () => void;
  /** One control on the right of a tab page's header (Profile's settings). */
  headerAction?: ReactNode;
  /**
   * The live round (GameLayout's play screen), as opposed to its intro or reveal. Its top bar
   * gives way to GameLayout's frame header (Polish 2); an arcade play screen (isArcadeScreenType)
   * also paints every gap the screen edge's black, a puzzle's (data-puzzle-play) draws the
   * category background and tray (display only).
   */
  play?: boolean;
  /**
   * A play screen drawn only to be copied (the picture behind the 3-2-1, components/moments/CountdownPreview.tsx): the same
   * elements and styles with none of the shell's effects on the page (selection lock, status bar, root height, haptics).
   */
  still?: boolean;
  /**
   * A no-clock practice round (practice/noClock): the live round on every layout in the phone's one column, never the
   * computer's arena, so its pale header with "No clock, no score" is always on screen.
   */
  noClock?: boolean;
  /** The live round on every layout in the phone's one column (a round played live, whose court is as wide as its header). */
  oneColumn?: boolean;
  /**
   * One of the app shell's tab screens (Play, Practice's list, Tournaments, Profile; and the Shop with its switch on): the
   * bottom tab bar is drawn and the page leaves room for it. Never set on a room or game screen.
   */
  tabs?: AppTab;
  /**
   * The page skin (polish-layout/theme.css): the tab screens take their own (from `tabs`); the
   * room's lobby, results, standings and podium pass "room". Never set on a round's intro or game.
   */
  skin?: ThemeSkin;
  /**
   * The stage backdrop between rounds (stage 4 PR 4.1, StageBackdrop's spotlight at this warmth, 0–1): round results
   * 0.25, standings 0.3. A game screen's reveal takes the backdrop's depth on its own (no prop).
   */
  backdrop?: number;
  /**
   * A results screen (24 Dec 2026): the one shared slate gradient and sheen (.jz-results-bg, src/design/backdrop.css)
   * behind the whole page, in place of the backdrop. Standings, head to head, the match finish and the leaderboards.
   */
  results?: boolean;
  /**
   * The computer layout (31 Oct 2026): a tab page's right column (PageAside), drawn beside the page
   * from 700 px wide (lib/layoutMode.ts); never on a phone.
   */
  aside?: ReactNode;
}

/**
 * A room's right panel (RoomPanel) on the computer layout: the room route provides it around every
 * screen it draws, and PhoneShell draws it on the right from 1024 px wide; never on a phone or tablet.
 */
export const RoomPanelSlot = createContext<ReactNode>(null);
/** A word beside the game's name in a live round's phone header (the room's TV lost); null: the header as ever. */
export const HeaderNoteSlot = createContext<ReactNode>(null);

/** Arcade games and the engine games on the arcade stage (Letterfall, Tenfall, Bonk, Pull!, Mixed Signals). */
export function isArcadeScreenType(type: PuzzleType | undefined): boolean {
  const definition = type ? puzzleDef(type) : undefined;
  return Boolean(definition && (definition.arcadeRun || definition.category === "arcade"));
}

/**
 * What a live round's shell hands to GameLayout's frame (null on every other screen): the game, and
 * whether it is an arcade play screen (the arena edge to edge under the header, no goal line).
 */
const GameFrameShell = createContext<{ type: PuzzleType | undefined; arcade: boolean; topAction?: ReactNode } | null>(null);

/** Inline no-select style for text on game screens (timer digits, HUD, banners). */
export const NO_SELECT_STYLE = {
  userSelect: "none",
  WebkitUserSelect: "none",
  WebkitTouchCallout: "none",
  WebkitTapHighlightColor: "transparent",
} as const;

const CONTROL = "button, a, input, textarea, select, [role='button']";

/**
 * Identical round geometry: mode-specific text cannot resize the game region.
 *
 * The game frame (Polish 2, 24 Oct 2026, display only; DESIGN.md "Game screens"): every
 * game's live round, puzzle or arcade, in practice, a room or the daily, has one 60px header
 * (polish-layout/game-frame.css): the game's name over a dot in its category colour and
 * "{Category} · {label}" (Practice, Round n of N, Daily) on the left, the 48px timer ring centred,
 * the score block, an empty slot (kept for live scores) and the game menu (GameMenu: sound, music, how to play) on the right. Puzzles add the goal line under it (GoalLine) and sit
 * on the tray; arcade worlds start directly under it.
 */
export function GameLayout({ label, level, title, onHelp, progress, score, ping, ticker, timer, opponent, beforeGame, children, overlay, stageRef, locked = false, held = false, finishing = false, header: ownHeader, bar }: {
  /** The context after the category: "Practice", "Round 2 of 6", "Daily". */
  label: ReactNode;
  /**
   * The round's level (puzzleLevel of its puzzle; P2, 22 Nov 2026): its level mark beside the label, for a game with
   * levels or a round off Normal. Left out: no mark.
   */
  level?: Level | undefined;
  title: ReactNode;
  /** Opens the game's help (the round's PuzzleHelp); the game menu's How to play calls it. */
  onHelp?: () => void;
  /** @deprecated The "?" button is gone (the game menu's How to play, 6 Nov 2026); pass `onHelp`. Kept so callers compile. */
  help?: ReactNode;
  /** A room's round pips: in the context line where the header has room for them (game-frame.css). */
  progress?: ReactNode;
  /** The header's score block (FrameScore). */
  score?: ReactNode;
  /**
   * A room's live "finished" ping (FinishedPingStrip), laid over the header's name and context
   * while it shows; never over the timer, the score, the game menu or the board.
   */
  ping?: ReactNode;
  /** A room's event ticker (EventTicker): a strip of its own between the header and the game, on phones and tablets only. */
  ticker?: ReactNode;
  /** @deprecated The frame's name and context line say the round and game; kept so callers compile. */
  roundLabel?: ReactNode;
  timer?: ReactNode;
  /**
   * A one-on-one room's opponent, drawn beside the score in the avatar header styles (the style guide's header):
   * their mini card (RoomMiniCard). Nothing in practice, the Daily or a room of 3+.
   */
  opponent?: ReactNode;
  beforeGame?: ReactNode;
  children: ReactNode;
  overlay?: ReactNode;
  stageRef?: Ref<HTMLDivElement>;
  locked?: boolean;
  /** A locked board held at full brightness while the signature beat plays (dims after). */
  held?: boolean;
  /** The game's own finish or performance box is up (components/roundEnd/): at full brightness too. */
  finishing?: boolean;
  /** A header of the screen's own in place of the live round's (a no-clock round's pale one, practice/noClock). */
  header?: ReactNode;
  /**
   * A ranked 1v1's score bar (components/rated/DuelScoreBar.tsx), in the header's and the ticker's place on phones: it draws the
   * round's timer and the game menu itself, and says Overcharge itself, in the 52 px the header has. Never in the arena.
   */
  bar?: ((parts: { timer: ReactNode; menu: ReactNode }) => ReactNode) | undefined;
}) {
  const frame = useContext(GameFrameShell);
  const arcade = Boolean(frame?.arcade);
  const type = frame?.type;
  const category = type ? puzzleDef(type).category : undefined;
  const regionRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const setRegion = (el: HTMLDivElement | null) => {
    regionRef.current = el;
    if (typeof stageRef === "function") stageRef(el);
    else if (stageRef) (stageRef as { current: HTMLDivElement | null }).current = el;
  };
  // Puzzles: the tray behind the board (GameFrame useBoardTray); arcade worlds have none.
  useBoardTray(regionRef, trayRef, Boolean(frame && !arcade && type));
  // Game controls on a computer (lib/gameControls.ts): input mapping only; null on phones and tablets.
  const layoutMode = useLayoutMode();
  const chosen = useControlScheme(type);
  const scheme = layoutMode === "desktop" ? chosen : null;
  // On-screen buttons on a computer (stage 2a PR 5): a direction-only pad hides, a choice pad gets key hints; both null / off elsewhere.
  const padHidden = frame ? hiddenPadFor(type, scheme) : null;
  useTwoThumbTaps(regionRef, Boolean(frame && type), arcade);
  useKeyHints(regionRef, type, Boolean(frame) && keyHintsOn(type, scheme));
  // The thumb row (stage 2a PR 3): the frame's row for a game that has on-screen buttons; empty, and not drawn, until a game moves its buttons in.
  const thumbRowOn = Boolean(frame && type && hasThumbRow(type));
  const [thumbHost, setThumbHost] = useState<HTMLElement | null>(null);
  const arenaMount = useArenaMount();
  const stage = (
    <div ref={setRegion} data-game-region data-pad-hidden={padHidden ?? undefined} className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {frame && !arcade && type ? <div ref={trayRef} data-game-tray aria-hidden="true" className="game-tray" /> : null}
      {/* The puzzle frame (the game redesign's foundation, 14 Dec 2026; components/frame/PuzzleFrame.tsx): the one big
          figure's slot above the board, the board centred under it, the finish on the board. Phones and tablets; a
          computer's arena has the side panel instead. */}
      <PuzzleFrameHost on={Boolean(frame && !arcade && type) && (ownHeader !== undefined || (layoutMode !== "desktop" && !arenaMount.arena))} type={type}>
      <div data-game-stage className={`game-column game-column-centred game-column-lifted flex min-h-0 flex-1 flex-col ${locked ? `pointer-events-none transition-opacity duration-200${held || finishing ? "" : " opacity-30"}` : ""}`} data-board-held={locked && (held || finishing) ? "" : undefined}>
        <ControlSchemeContext.Provider value={scheme}>
          <GameKeysOff.Provider value={scheme === "mouse" || scheme === "drag"}>
            <GameColumnLayout.Provider value>
              <ThumbRowContext.Provider value={thumbRowOn ? thumbHost : null}>{children}</ThumbRowContext.Provider>
            </GameColumnLayout.Provider>
          </GameKeysOff.Provider>
        </ControlSchemeContext.Provider>
        {thumbRowOn ? <ThumbRowHost setNode={setThumbHost} /> : null}
      </div>
      </PuzzleFrameHost>
      {overlay}
      {frame && !arenaMount.arena && !bar ? <OverchargeEvent /> : null}
    </div>
  );
  const nameLength = typeof title === "string" ? Math.max(6, title.length) : 12;
  const contextLength = (category ? CATEGORY_NAMES[category].length + 2 : 0) + (typeof label === "string" ? label.length : 12);
  // The header (the style guide's: avatars and score) with the player's game timer (Settings → Appearance; lib/gameFrame/
  // headerStyle.ts), and the arena (lib/gameFrame/arena.ts): in the arena the header is not drawn; its name, timer,
  // score and menu go to the side panel once (no doubled timer).
  const gameTimer = useGameTimer();
  // A stage that shows the round's clock in its own art (Bomb Defusal's case) hides the header's timer (lib/gameFrame/frameTimer.ts).
  const ownClock = useFrameTimerHidden();
  const inArena = arenaMount.arena && Boolean(frame);
  const avatars = true;
  const nameNode =
    typeof title === "string" ? (
      <FrameName data-frame-name text={title} />
    ) : (
      <span data-frame-name className="game-frame-name" style={{ ["--name-len" as string]: nameLength }}>{title}</span>
    );
  const contextNode = (
    <span data-frame-context data-fit={contextLength > 20 ? "short" : undefined} className="game-frame-context">
      <span aria-hidden="true" className="game-frame-dot" />
      {level && type && (levelsOf(type).length > 1 || level !== "normal") ? <LevelMark level={level} title={LEVEL_LABEL[level]} className="game-frame-level" /> : null}
      {/* Never cut (the computer's side panel said "Arcade, Pra…"): it shrinks to 10 px, then takes two lines. */}
      <FitText className="game-frame-context-text">
        {category ? <span className="game-frame-cat">{CATEGORY_NAMES[category]}, </span> : null}
        {label}
      </FitText>
      {progress ? <span data-frame-pips className="game-frame-pips">{progress}</span> : null}
    </span>
  );
  // The round's mode, and the final round (lane B's signal; a room only): "FINAL ROUND" stands ahead of the strip in the round line.
  const mode = scoreModeOf(label);
  const room = mode === "room";
  const headerNote = useContext(HeaderNoteSlot);
  const final = useFinalRoundActive() && room;
  // The live round's header (Hybrid A with the red countdown, signed Dec 2026; docs/mockups/game-header-dec-2026/final/README.md;
  // header-line.css): 52 px. Left, the 46 px timer ring round the game's 28 px motif (red seconds in its place for the last ten);
  // then the game's full name, with the race strip under it in a room's arcade round (FINAL and your own dot alone in the final
  // round); right, the gold score (or practice's best, or a room puzzle's place), a hairline and the 44 x 44 menu. One look for
  // every live phone header: the player's stored Bar / Ring / Chip now applies to the computer's side panel only.
  const motif = type && hasMotif(type) ? <GameMotif type={type} size={28} data-frame-motif="" /> : null;
  const header = ownHeader !== undefined ? ownHeader : inArena ? null : bar ? (
    <div data-round-heading data-game-topbar data-game-frame-header className="duel-bar" style={NO_SELECT_STYLE}>
      {bar({
        timer: timer && !ownClock ? <TimerLookContext.Provider value={{ kind: "bar", place: "header" }}>{timer}</TimerLookContext.Provider> : null,
        menu: <GameMenu type={type} onHelp={onHelp} />,
      })}
    </div>
  ) : (
    <div
      data-round-heading
      data-game-topbar
      data-game-frame-header
      data-header-style="mockup"
      data-header-layout="label"
      data-header-look="hybrid"
      data-game-timer="hybrid"
      data-arcade-header={arcade ? "" : undefined}
      data-header-strip={arcade && room ? "" : undefined}
      className="game-frame-header"
      style={NO_SELECT_STYLE}
    >
      <div data-frame-timer data-arcade-timer={arcade ? "" : undefined} data-own-clock={ownClock ? "" : undefined} data-no-clock={timer ? undefined : ""} className="game-frame-timer">
        {timer ? <TimerLookContext.Provider value={{ kind: "hybrid", place: "header", motif }}>{timer}</TimerLookContext.Provider> : null}
        {/* No clock, or a stage that owns it (Bomb Defusal's case): the motif alone, the ring's place kept. */}
        {!timer || ownClock ? <span aria-hidden="true" data-frame-motif-only="" className="game-frame-motif-only">{motif}</span> : null}
      </div>
      <div data-header-left className="game-frame-left">
        <FrameLabel type={type} title={title} />
        <HeaderLine arcade={arcade} room={room} final={final} />
        {ping}
      </div>
      {headerNote}
      <div data-header-right className="game-frame-right">
        {score}
        {frame?.topAction}
        <span aria-hidden="true" className="game-frame-rule" />
        <GameMenu type={type} onHelp={onHelp} />
      </div>
    </div>
  );
  // The framed game screen (lib/deskFrame/, 24 Dec 2026): its side boards and grooves take the panel's place.
  const desk = inArena ? (arenaMount.desk ?? null) : null;
  const panel = desk ? (
    <Suspense fallback={null}>
      <DeskFigures
        type={type}
        arcade={arcade}
        title={title}
        label={label}
        level={level}
        room={arenaMount.roomPanel}
        timer={timer}
        score={score}
        ping={ping}
        topAction={frame?.topAction}
        onHelp={onHelp}
        desk={desk}
      />
    </Suspense>
  ) : inArena && arenaMount.mount
      ? createPortal(
          <ArenaGamePanel
            type={type}
            arcade={arcade}
            name={nameNode}
            context={contextNode}
            strip={arcade && room ? <RaceStripSlot arcade={arcade} room={room} /> : null}
            ping={ping}
            timer={timer ? <TimerLookContext.Provider value={{ kind: gameTimer, place: "panel" }}>{timer}</TimerLookContext.Provider> : null}
            score={score}
            opponent={opponent}
            menu={
              <>
                {frame?.topAction}
                <GameMenu type={type} onHelp={onHelp} />
              </>
            }
            inRoom={arenaMount.roomPanel}
            practice={label === "Practice"}
            leftMount={arenaMount.leftMount}
            cards={Boolean(arenaMount.cardColumn)}
          />,
          arenaMount.mount,
        )
      : null;
  // The score bug (stage 2a PR 2; components/frame/ScoreBug.tsx): the round's game and mode, for the header's block and the arena panel's.
  const scoreFrame = useMemo(() => (frame ? { type, arcade, mode } : null), [frame, type, arcade, mode]);
  return (
    <ScoreFrameContext.Provider value={scoreFrame}>
      <div data-round-layout data-frame={arcade ? "arcade" : "puzzle"} className="flex min-h-0 flex-1 flex-col animate-round-in">
        {header}
        {inArena ? null : ticker}
        {panel}
        {!arcade && type ? (
          <GoalLine type={type}>
            {beforeGame}
            {stage}
          </GoalLine>
        ) : (
          <>
            {beforeGame}
            {stage}
          </>
        )}
        <GameLayoutDevOverlay />
      </div>
    </ScoreFrameContext.Provider>
  );
}

/** The framed game screen's numbers as custom properties (polish-layout/desktop-layout.css "The framed game screen"). */
function deskVars(at: DeskGeometry, worldMax: number | undefined): Record<string, string> {
  const px = (n: number) => `${Math.round(n * 100) / 100}px`;
  return { "--df-x": px(at.board.x), "--df-y": px(at.board.y), "--df-w": px(at.board.w), "--df-h": px(at.board.h), ...(worldMax ? { "--df-scale": String(at.board.w / worldMax) } : null) };
}

/** useLayoutEffect in the browser (before the first paint), a no-op on the server. */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * While any game screen is mounted, lock selection at the document root:
 * html/body get the `game-lock` class, `selectstart` is cancelled, and touches
 * that start inside a play area (`[data-play-area]`, not on controls) are
 * cancelled with a non-passive listener — React's own touch handlers are
 * passive, so they cannot do this.
 */
function useRootSelectionLock(active: boolean) {
  // Before paint (16 Oct 2026, display only): a round that starts on a timer (a room's
  // server deadline, practice's intro countdown) runs passive effects after its first
  // frame, which a scrolled intro page then drew offset before the scroll reset snapped it.
  useIsoLayoutEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const body = document.body;
    const count = Number(root.dataset["gameLocks"] ?? "0") + 1;
    root.dataset["gameLocks"] = String(count);
    root.classList.add("game-lock");
    body.classList.add("game-lock");
    // A scrolled pre-round page (room intro + chat bar) must not leave the
    // locked game column offset or with a collapsed-toolbar height.
    window.scrollTo(0, 0);
    const noSelect = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("input, textarea")) return;
      event.preventDefault();
    };
    const noMenu = (event: Event) => event.preventDefault();
    const noTouch = (event: TouchEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest("[data-scrollable]")) return;
      if (!target.closest("[data-play-area]") || target.closest(CONTROL)) return;
      if (event.cancelable) event.preventDefault();
    };
    document.addEventListener("selectstart", noSelect);
    document.addEventListener("contextmenu", noMenu);
    document.addEventListener("touchstart", noTouch, { passive: false });
    return () => {
      document.removeEventListener("selectstart", noSelect);
      document.removeEventListener("contextmenu", noMenu);
      document.removeEventListener("touchstart", noTouch);
      const left = Number(root.dataset["gameLocks"] ?? "1") - 1;
      root.dataset["gameLocks"] = String(Math.max(0, left));
      if (left <= 0) {
        root.classList.remove("game-lock");
        body.classList.remove("game-lock");
      }
    };
  }, [active]);
}

/**
 * iOS home-screen apps (15 Oct 2026, display only). With viewport-fit=cover and a
 * black-translucent status bar, WebKit lays a home-screen app out in a viewport short by
 * the top safe-area inset (https://bugs.webkit.org/show_bug.cgi?id=254868), drawn from the
 * top of the screen: on an iPhone 11, 100dvh is 848px of an 896px screen, so a 100dvh
 * shell ended 48px early. While an arcade play screen is up, this measures that shortfall
 * (the screen's height less 100dvh, at most the top inset, 0 anywhere but an iOS
 * home-screen app: navigator.standalone) into --standalone-short on the root, which the
 * play screen adds to its height (polish-layout/bottom.css). Once WebKit lays the app out
 * full height the shortfall measures 0 and nothing changes. arcade-device-bottom-check
 * proves it.
 *
 * No feedback (16 Oct 2026, fix-up of the home-screen bottom flash): the values are worked out once
 * per geometry (screen size, orientation and top inset, none of which the grown root can change)
 * and written only when they differ, so a resize the growth itself sets off (iOS may fire one when
 * the root outgrows its short viewport) changes nothing and the root never flips between heights.
 * Play screens share one root, so the values stay while any of them is up.
 *
 * Capped at the screen (18 Oct 2026, display only): the growth is the top inset and the grown
 * height never passes the screen's own height (--standalone-screen), so whichever way WebKit lays
 * the app out, short or (as it can after a few rounds, or once fixed) the whole screen, and even
 * when that changes while a play screen is up, the play screen is exactly the screen's height:
 * min(100dvh + inset, screen). Before, a 48px shortfall measured on a short viewport stayed on a
 * viewport that had grown to the whole screen and pushed the lowest controls (Fission's arrows)
 * 48px down, 32px off the bottom. Neither value depends on layout, so nothing can feed back.
 * arcade-repeat-play-check proves it over four practice runs and a mid-run viewport change.
 */
const shortfall = { users: 0, key: "", px: 0, screen: 0 };

function standaloneGeometry(): { key: string; inset: number } | null {
  if ((navigator as Navigator & { standalone?: boolean }).standalone !== true) return null;
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  const inset = parseFloat(getComputedStyle(probe).paddingTop) || 0;
  probe.remove();
  // The viewport's aspect, not screen.orientation (which some browsers misreport); 48px of growth can never flip it.
  const portrait = window.innerHeight >= window.innerWidth;
  return { key: `${screen.width}x${screen.height}:${portrait ? "p" : "l"}:${inset}`, inset };
}

/** The screen's height for this orientation (iOS never swaps screen.width and screen.height). */
function screenHeight(key: string): number {
  const portrait = key.includes(":p:");
  return portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height);
}

const setRootVar = (name: string, value: string) => {
  const root = document.documentElement;
  if (root.style.getPropertyValue(name) === value) return;
  if (value) root.style.setProperty(name, value);
  else root.style.removeProperty(name);
};

function applyShortfall() {
  const geometry = standaloneGeometry();
  const key = geometry?.key ?? "";
  if (key !== shortfall.key) {
    shortfall.key = key;
    shortfall.screen = geometry ? screenHeight(key) : 0;
    // The growth: the top inset (WebKit bug 254868 lays the app out short by exactly that), capped below by the screen.
    shortfall.px = geometry && shortfall.screen > 0 ? Math.round(geometry.inset) : 0;
  }
  const want = shortfall.px > 0 ? `${shortfall.px}px` : "";
  setRootVar("--standalone-short", want);
  setRootVar("--standalone-screen", want ? `${shortfall.screen}px` : "");
}

/** The same growth as style properties for one element, the root untouched (a `still` play screen's own height). */
export function standaloneRoom(): Record<string, string> | undefined {
  const geometry = standaloneGeometry();
  const inset = geometry ? Math.round(geometry.inset) : 0;
  return geometry && inset > 0 ? { "--standalone-short": `${inset}px`, "--standalone-screen": `${screenHeight(geometry.key)}px` } : undefined;
}

function useStandaloneShortfall(active: boolean) {
  // Before paint (17 Oct 2026, display only): the play screen's first frame already has its full height.
  useIsoLayoutEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    if (shortfall.users++ === 0) {
      // Each new play screen measures afresh; the listeners are shared by every play screen up.
      shortfall.key = "\u0000";
      window.addEventListener("resize", applyShortfall);
      window.addEventListener("orientationchange", applyShortfall);
      window.visualViewport?.addEventListener("resize", applyShortfall);
    }
    applyShortfall();
    return () => {
      if (--shortfall.users > 0) return;
      window.removeEventListener("resize", applyShortfall);
      window.removeEventListener("orientationchange", applyShortfall);
      window.visualViewport?.removeEventListener("resize", applyShortfall);
      root.style.removeProperty("--standalone-short");
      root.style.removeProperty("--standalone-screen");
    };
  }, [active]);
}

/**
 * A reopened iOS home-screen app (17 Oct 2026, fix-up after #95, display only) settles its
 * geometry after a round's first frame: laid out the whole screen with no safe-area insets,
 * then short by the top inset (WebKit bug 254868) with the insets, so a puzzle board drawn on
 * the first frame jumped up a few px. In a home-screen app (navigator.standalone) a puzzle's
 * live round is held hidden (data-geometry-hold: the game column invisible, its entrance fade
 * paused) from before its first paint until the geometry is known: the safe-area insets have
 * arrived (a home-screen app always has one) and the layout viewport, 100dvh and the insets
 * have read the same for three frames in a row, at most 400 ms from the round's first frame. On a settled launch that is
 * three frames under the fade's transparent start. Safari and every other browser never hold.
 * first-paint-check's standalone pass proves it.
 */
const HOLD_STABLE_FRAMES = 3;
const HOLD_MAX_MS = 400;

/** The element the geometry is read from: one for the whole hold, as adding and removing one every frame restyles the page each time. */
function geometryProbe(): HTMLElement {
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;left:0;top:0;width:1px;height:100dvh;box-sizing:content-box;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  return probe;
}

function geometryReading(probe: HTMLElement): { key: string; insets: boolean } {
  const cs = getComputedStyle(probe);
  const insets = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) => parseFloat(v) || 0);
  const dvh = parseFloat(cs.height) || 0;
  // The puzzle frame placing its board (components/frame/PuzzleFrame.tsx): unsettled until its placement is confirmed.
  const region = document.querySelector("[data-game-region]");
  const placing = region ? `:${region.hasAttribute("data-frame-pending") ? "placing" : (region.getAttribute("data-frame-placed") ?? "")}` : "";
  return { key: `${window.innerWidth}x${window.innerHeight}:${dvh}:${insets.join(",")}${placing}`, insets: insets.some((v) => v > 0) };
}

function useGeometryHold(ref: { current: HTMLElement | null }, active: boolean) {
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!active || !el || (navigator as Navigator & { standalone?: boolean }).standalone !== true) return;
    el.dataset["geometryHold"] = "";
    // Counted from the round's first frame, not from here: on a slow phone that frame alone could use the time up.
    let started: number | null = null;
    const probe = geometryProbe();
    let last = geometryReading(probe).key;
    let stable = 0;
    let frame = requestAnimationFrame(function check() {
      started ??= performance.now();
      const reading = geometryReading(probe);
      if (reading.key === last) stable++;
      else {
        last = reading.key;
        stable = 0;
      }
      if ((reading.insets && stable >= HOLD_STABLE_FRAMES) || performance.now() - started >= HOLD_MAX_MS) {
        delete el.dataset["geometryHold"];
        probe.remove();
        return;
      }
      frame = requestAnimationFrame(check);
    });
    return () => {
      cancelAnimationFrame(frame);
      probe.remove();
      delete el.dataset["geometryHold"];
    };
  }, [active]);
}

/** Mobile-first column, centred on larger screens, with a little depth behind. */
export function PhoneShell({ children, reveal = false, bare = false, constrained = false, gameScreen = false, gameType, gameHeader, topAction, title, headerAction, play = false, still = false, noClock = false, oneColumn = false, tabs, skin, slate = false, backdrop, results = false, aside, railTab, onTabHome }: PhoneShellProps) {
  useRootSelectionLock(gameScreen && !still);
  // Page transitions (15 Nov 2026, the effects pass): a tab page, or a page pushed from one, fades in (opacity only, so
  // nothing moves); with the celebrations on and full effects only (useMomentEnter).
  const pageEnter = Boolean(useMomentEnter("fade")["data-moment-enter"]) && !gameScreen && Boolean(tabs || railTab);
  // The computer layout (31 Oct 2026, presentation only): every slot below is null on a phone, so a
  // phone's markup is exactly as before; children keep their place in the tree on every layout, so
  // crossing a breakpoint never remounts a page or a running game.
  const layout = useLayoutMode();
  const desktop = layout === "desktop";
  const wider = layout !== "phone";
  const roomPanel = useContext(RoomPanelSlot);
  const tabPage = Boolean(tabs && !gameScreen);
  // The navigation step (14 Nov 2026): the rail on a computer (every screen; compact on rooms and games) and on a
  // sideways tablet's main screens; the bottom tab bar everywhere else a main screen is drawn.
  const placement = useNavPlacement();
  const railHere = desktop || (placement === "rail" && tabPage);
  useHomeBeneath(tabPage ? tabs : undefined);
  useNavScroll(tabPage);
  // The arena (phase 2 step 4 pass 2): a live round on a computer or a sideways tablet; the header's timer, score and
  // menu move to one side panel (the room panel's top in a room), and the world fills the height.
  const arena = useArenaLayout(layout, Boolean(gameScreen && play && !noClock && !oneColumn));
  // Full screen and hidden panels (P4, desktop size PR 1): the corner tools on the arena's live round; hidden panels
  // give the world the whole screen (lib/gameFrame/screenMode.ts).
  const panelsHiddenChoice = useArenaPanelsHidden();
  const panelsHidden = arena && panelsHiddenChoice;
  const panel = (desktop || arena) && !tabPage && roomPanel ? roomPanel : null;
  const [arenaMountNode, setArenaMountNode] = useState<HTMLElement | null>(null);
  // The Cabinet (polish plan B1): the left panel on arcade play screens outside a room (arenaLeft, below the screen flags).
  const [arenaLeftNode, setArenaLeftNode] = useState<HTMLElement | null>(null);
  const modeInfo = gameType ? DESKTOP_MODES[gameType] : undefined;
  const presented = Boolean((desktop && gameScreen) || arena);
  // The landscape board (P4 desktop size PR 2; lib/gameFrame/landscape.ts): a portrait game the player turned on its
  // side, on a computer only, drawn and keyed as a `rotate` game while the round is live.
  const landscapeChoice = useLandscapeChosen(gameType);
  const landscape = Boolean(desktop && gameScreen && landscapeChoice && modeInfo?.landscape);
  // Cue Ball's 3D view stands behind the white (poolRev 9, 23 Dec 2026), so its table is not laid on its side.
  const upright = gameType === "pool" && threeViewWanted("pool");
  const turnedPlay = Boolean(presented && play && ((modeInfo?.mode === "rotate" && !upright) || landscape));
  const presentation: DesktopPresentationValue = {
    mode: presented && modeInfo ? (turnedPlay ? "rotate" : upright ? "tall" : modeInfo.mode) : null,
    rotate: turnedPlay,
    keys: desktop && gameScreen && play ? (modeInfo?.mode === "rotate" && !upright ? (modeInfo.keys ?? null) : landscape ? (modeInfo?.landscape?.keys ?? null) : null) : null,
  };
  const definition = gameType ? puzzleDef(gameType) : undefined;
  const theme = definition?.theme;
  const puzzleSurface = Boolean(gameScreen && !oneColumn && definition && !definition.retired && !definition.arcadeRun && definition.category !== "arcade");
  /** Arcade games and the engine games on the arcade stage (their live round is the arcade play screen, polish-layout/bottom.css), and a round of any game played live. */
  const arcadeScreen = Boolean(gameScreen && (oneColumn || isArcadeScreenType(gameType)));
  /** The live round of an arcade play screen: GameLayout owns the one compact header row. */
  const arcadePlay = arcadeScreen && play;
  useStandaloneShortfall(arcadePlay && constrained && !still);
  // A turned world (a landscape board, `rotate`) keeps the whole width for itself: one panel, as before.
  // Computers only: a sideways tablet keeps its one panel (its touch screen has the phone's controls on the world).
  // The framed game screen (24 Dec 2026; lib/deskFrame/): a computer's live round of a game that is turned on.
  const framed = useDeskFrame(gameType, desktop && arena && !panelsHidden && !turnedPlay);
  usePreloadDeskFrame(gameType, desktop && gameScreen && !play && !reveal);
  const deskMounts = useDeskMounts(Boolean(framed), framed?.at.sides === "one");
  const cabinetWanted = !framed && cabinetLeftOn() && desktop && arena && !panel && arcadePlay && modeInfo?.mode !== "rotate" && !turnedPlay;
  // Only where it draws the world no smaller than the single panel does (cabinetFits; read before paint, and on resize).
  const [cabinetRoom, setCabinetRoom] = useState(false);
  const arenaLeft = cabinetWanted && cabinetRoom;
  // A landscape board's one panel takes the Cabinet's cards in one column (P4 desktop size PR 2), outside a room.
  const landscapeCards = Boolean(landscape && turnedPlay && arena && !panel && arcadePlay);
  const cabinetGroup = (arenaLeft || landscapeCards) && gameType ? arcadeGroupOf(gameType) : null;
  const arenaValue = useMemo(
    () => ({
      arena,
      mount: arenaMountNode,
      setMount: setArenaMountNode,
      leftMount: arenaLeft ? arenaLeftNode : null,
      setLeftMount: setArenaLeftNode,
      roomPanel: Boolean(panel),
      hudBand: arena && arcadePlay && !turnedPlay ? hudBandFor(gameType) : undefined,
      // A framed board that shows its whole world (Mahjong's top row reaches into the band).
      ...(framed?.spec.whole ? { hudBand: undefined } : null),
      cardColumn: landscapeCards,
      desk: deskMounts,
    }),
    [arena, arenaMountNode, arenaLeft, arenaLeftNode, panel, arcadePlay, gameType, turnedPlay, framed?.spec.whole, landscapeCards, deskMounts],
  );
  /** Every game's live round (Polish 2): GameLayout's frame header replaces the app's top bar. */
  const framePlay = Boolean(gameScreen && play);
  /** A puzzle's game screen, intro or reveal: its edges and the page behind share the screen's own colour (polish-layout/bottom.css). */
  const puzzleScreen = Boolean(definition && !oneColumn && !definition.arcadeRun && definition.category !== "arcade");
  const shellRef = useRef<HTMLDivElement | null>(null);
  // A `still` screen is only copied: its page effects (geometry hold, rejections, haptics) are given no screen to act on.
  const nowhere = useRef<HTMLDivElement | null>(null);
  const surfaceRef = still ? nowhere : shellRef;
  useIsoLayoutEffect(() => {
    if (!cabinetWanted) return;
    let found = false;
    const read = () => {
      const slot = surfaceRef.current?.querySelector("[data-arena-slot]");
      if (!slot) return;
      found = true;
      const style = getComputedStyle(slot);
      const fits = cabinetFits({
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
        worldW: Number(style.getPropertyValue("--arena-w")),
        worldH: Number(style.getPropertyValue("--arena-h")),
        mode: modeInfo?.mode === "wide" ? "wide" : "tall",
        ...(modeInfo?.maxWorldWidth ? { maxWorldWidth: modeInfo.maxWorldWidth } : {}),
      });
      setCabinetRoom((prev) => (prev === fits ? prev : fits));
    };
    read();
    // The stage can arrive after the shell (its game's chunk): read once its arena slot is there.
    const watch = new MutationObserver(() => {
      if (found) return watch.disconnect();
      read();
    });
    if (!found && surfaceRef.current) watch.observe(surfaceRef.current, { subtree: true, childList: true });
    window.addEventListener("resize", read);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [cabinetWanted, gameType]); // eslint-disable-line react-hooks/exhaustive-deps
  useGeometryHold(surfaceRef, Boolean(play && constrained && gameScreen && !arcadeScreen));
  usePuzzleSurfaces(shellRef, gameType, puzzleSurface);
  usePuzzleRejections(surfaceRef, Boolean(gameScreen && definition && !definition.arcadeRun && definition.category !== "arcade"), gameType);
  usePuzzleHaptics(surfaceRef, Boolean(gameScreen && definition && !definition.arcadeRun && definition.category !== "arcade"));
  // Game screens stay dark in every theme (2b): the status bar over one stays dark too.
  useEffect(() => (gameScreen && !still ? holdDarkStatusBar() : undefined), [gameScreen, still]);
  return (
    <ArenaMount.Provider value={arenaValue}>
    <div
      ref={shellRef}
      className={`relative w-full bg-background ${gameScreen ? "game-screen" : ""}${tabPage && (tabs === "more" || tabs === "you") ? " jz-nav" : ""} ${
        constrained ? "no-overscroll game-viewport overflow-hidden" : "min-h-[100dvh]"
      }`}
      data-category={theme?.accent}
      data-puzzle-surface={puzzleSurface ? gameType : undefined}
      data-arcade-screen={arcadeScreen ? "" : undefined}
      data-arcade-play={arcadePlay ? "" : undefined}
      data-arcade-group={arcadePlay && gameType ? arcadeGroupOf(gameType) ?? undefined : undefined}
      data-puzzle-screen={puzzleScreen ? "" : undefined}
      data-reveal-screen={reveal && gameScreen ? "" : undefined}
      data-still-screen={still ? "" : undefined}
      data-puzzle-play={framePlay && puzzleScreen ? "" : undefined}
      data-no-clock-play={noClock ? "" : undefined}
      data-board-fill={framePlay && puzzleScreen && gameType && BOARD_FILL.has(gameType) ? "" : undefined}
      data-particle-shape={theme?.particleShape ?? "disc"}
      data-tab-screen={tabs && !gameScreen ? tabs : undefined}
      data-skin={gameScreen ? undefined : (skin ?? tabs)}
      data-results-screen={results && !gameScreen ? "" : undefined}
      data-layout={wider ? layout : undefined}
      data-nav-rail={railHere && !desktop ? "" : undefined}
      data-desktop-mode={presentation.mode ?? undefined}
      data-landscape-board={landscape && turnedPlay ? "" : undefined}
      data-room-panel={panel ? "" : undefined}
      data-arena={arena ? "" : undefined}
      data-arena-left={arenaLeft ? "" : undefined}
      data-panels-hidden={panelsHidden ? "" : undefined}
      data-desk-frame={framed ? framed.spec.kit : undefined}
      data-desktop-cap={desktop && gameScreen && modeInfo?.maxWorldWidth ? "" : undefined}
      data-desktop-column={desktop && gameScreen && modeInfo?.wideColumn ? "" : undefined}
      style={
        gameScreen
          ? {
              ...NO_SELECT_STYLE,
              ...(desktop && modeInfo?.maxWorldWidth ? { ["--dk-world-max" as string]: `${modeInfo.maxWorldWidth}px` } : null),
              ...(framed ? deskVars(framed.at, modeInfo?.maxWorldWidth) : null),
              ...(reveal ? revealPaletteStyle(gameType) : null),
              ...(arenaLeft
                ? {
                    ["--arena-panel-left-w" as string]: `${ARENA_PANEL_LEFT_W}px`,
                    ["--arena-left" as string]: desktop ? "var(--dk-rail-compact, 76px)" : "0px",
                    // The Cabinet's cards take one edge colour: the game's arcade group (the engine games' cyan).
                    ["--cab-edge" as string]: cabinetGroup ? `var(--group-${cabinetGroup})` : "var(--jz-cyan)",
                  }
                : null),
              ...(landscapeCards ? { ["--cab-edge" as string]: cabinetGroup ? `var(--group-${cabinetGroup})` : "var(--jz-cyan)" } : null),
            }
          : undefined
      }
    >
      {framed ? (
        <Suspense fallback={null}>
          <DeskFrameArt spec={framed.spec} at={framed.at} />
        </Suspense>
      ) : null}
      {railHere && !framed ? <AppRail current={tabPage ? tabs : (railTab && !gameScreen ? railTab : undefined)} compact={!tabPage && !(railTab && !gameScreen)} onHome={onTabHome} /> : null}
      <div aria-hidden="true" className={tabPage || slate ? "screen-background jz-results-bg jz-slate" : results && !gameScreen ? "screen-background jz-results-bg" : "screen-background"}>
        <div className="screen-drift" />
        {/* The stage backdrop (stage 4 PR 4.1): the spotlight between rounds, depth alone on a reveal's own gradient; inside the
            screen background, so its black home-bar strip (::after) stays on top. */}
        {backdrop !== undefined && !gameScreen && !results ? <StageBackdrop mode="spotlight" warmth={backdrop} /> : reveal && gameScreen ? <StageBackdrop mode="depth" /> : null}
      </div>
      {/* Desktop arcade play (31 Oct 2026): the game's scenery fades out at the edges of the centre (one static layer over it). */}
      {/* The Cabinet carries the scenery behind both panels instead (no fade). */}
      {desktop && arcadePlay && !arenaLeft && !framed ? <div aria-hidden="true" data-dk-fade="" /> : null}
      <div
        data-game-column={constrained ? "" : undefined}
        data-shell-column={gameScreen ? "game" : "page"}
        data-app-page={tabs && !gameScreen ? tabs : undefined}
        data-page-enter={pageEnter ? "" : undefined}
        className={`relative flex min-h-0 w-full flex-col justify-start ${gameScreen ? "pad-game-safe" : "mx-auto max-w-[430px] pad-safe"} ${
          constrained ? "no-overscroll h-full overflow-hidden" : "min-h-[100dvh]"
        }`}
      >
        {/* The four tab screens: their own header (Prompt R; none on the computer layout, where the rail has the logo and sound); every other screen keeps the top bar. */}
        {/* The reveal's own screen (3 Nov 2026) has no top bar: its header row carries the game and the sound button. */}
        {/* Joe, 14 Nov 2026: no wordmark and no sound controls in any page header (Settings and each game's menu have them). */}
        {onTabHome ? null : <>{tabs && !gameScreen ? <AppHeader title={title} action={headerAction} /> : !bare && !framePlay && !(reveal && gameScreen) && (gameHeader || topAction) ? (
          <div data-game-topbar={gameScreen ? "" : undefined} className="mb-2 grid h-9 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2" style={gameScreen ? NO_SELECT_STYLE : undefined}>
            <div className="min-w-0">{gameHeader}</div>
            <div className="flex shrink-0 items-center">{topAction}</div>
          </div>
        ) : null}</>}
        {/* Offline practice: the slim banner, drawn only while <html data-offline> is set (never on a game screen). */}
        {gameScreen ? null : <OfflineBanner />}
        {/* An account waiting to be deleted: when, and the button that keeps it (tab pages only). */}
        {tabs && !gameScreen ? <DeletionNotice /> : null}
        {desktop && tabPage && tabs !== "profile" && tabs !== "shop" ? <BannerSlot page={tabs as "play" | "practice" | "tournaments"} /> : null}
        <DesktopPresentation.Provider value={presentation}>
          {framePlay ? <GameFrameShell.Provider value={{ type: gameType, arcade: arcadeScreen, topAction }}>{children}</GameFrameShell.Provider> : children}
        </DesktopPresentation.Provider>
        {wider && tabPage && aside ? aside : null}
      </div>
      {framed && deskMounts ? (
        <Suspense fallback={null}>
          <DeskFrameBoards at={framed.at} mounts={deskMounts}>{panel}</DeskFrameBoards>
        </Suspense>
      ) : (
        panel
      )}
      {/* The Cabinet's left panel (polish plan B1): arcade play screens outside a room; the game block's head, timer and score go here. */}
      {arenaLeft ? (
        <aside data-arena-panel-left aria-label="Score" className="arena-panel-left">
          <div ref={setArenaLeftNode} className="arena-panel-mount" />
        </aside>
      ) : null}
      {arena ? <ArenaScreenTools turned={presentation.rotate} keysOnly={Boolean(framed)} /> : null}
      {/* The arena's side panel outside a room (a room's game block is at the top of its room panel). */}
      {arena && !panel && !framed ? (
        <aside data-arena-panel aria-label="Game" className="arena-panel" style={{ ["--arena-panel-w" as string]: `${ARENA_PANEL_W}px` }}>
          <div ref={setArenaMountNode} className="arena-panel-mount" />
        </aside>
      ) : null}
      {tabPage && !railHere ? <AppTabBar current={tabs!} onHome={onTabHome} /> : null}
      {/* "Save your progress" shows only here, on the tab pages (src/components/account/SaveProgressSlot.tsx). */}
      {tabs && !gameScreen ? <SaveProgressSlot /> : null}
      {/* The notification ask (B2): the tab pages only, accounts only, nothing while the switch is off. */}
      {tabs && !gameScreen ? <NotificationAskSlot /> : null}
      {/* The badge-earned moment, also tab pages only (src/components/badges/BadgeMoment.tsx). */}
      {tabs && !gameScreen ? <BadgeMoment /> : null}
      {/* The season reward notice, also tab pages only (src/components/seasons/SeasonNotice.tsx). */}
      {tabs && !gameScreen ? <SeasonNotice /> : null}
      <FxLayer theme={theme} />
    </div>
    </ArenaMount.Provider>
  );
}
