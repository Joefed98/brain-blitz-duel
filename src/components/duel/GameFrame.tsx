import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ElementType, type ReactNode } from "react";

import { ScoreBug } from "@/components/frame/ScoreBug";
import { boardBox } from "@/lib/boardBox";
import { puzzleGoal } from "@/lib/duel/catalogue";
import type { PuzzleCategory, PuzzleType } from "@/lib/duel/types";
import { showFar } from "@/lib/live/show/phoneShow";

/**
 * The game frame (Polish 2, 24 Oct 2026, display only; DESIGN.md "Game screens"): one
 * 60px header for every game's live round (GameLayout), the puzzles' goal line under it, and the
 * score block. Nothing here reads or writes a sim, a grade or a stamp.
 */

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const CATEGORY_NAMES: Record<PuzzleCategory, string> = {
  word: "Word",
  number: "Number",
  speed: "Speed",
  attention: "Attention",
  pattern: "Pattern",
  logic: "Logic",
  arcade: "Arcade",
};

/**
 * The goal line's text: each game's intro goal, shortened where it would not fit on one 13px line
 * beside its progress at 375px. Every other game shows its intro goal without the full stop.
 * Since the goal reads at 19 px it steps down to fit (GoalLine's data-fit); Integer Pyramid's and Trail's were shortened
 * again (22 Nov 2026) because they ran past the row even at 15 px on a 375 px phone.
 */
const SHORT_GOALS: Partial<Record<PuzzleType, string>> = {
  wordslide: "Make every row a word",
  numhunt: "Tap the numbers lowest to highest",
  spotdiff: "Find six differences in each",
  cups: "Pick the cup the charge is under",
  stopwatch: "Stop in the gold zone, ten times",
  flow: "Join every pair, fill every square",
  tubes: "Sort each flask to one colour",
  safe: "Find the code that fits every clue",
  nonogram: "Fill cells to match the numbers",
  shikaku: "Cut rectangles, one number each",
  fences: "Draw one loop round the numbers",
  fillomino: "Fill regions: each N is N squares",
  bridges: "Bridge every island to its number",
  kakuro: "Fill runs to add to their clues",
  snap: "Tap when the new card matches",
  blowfirst: "Cut the bomb that blows next",
  trio: "Find three tiles that make a trio",
  codebreaker: "Crack the code before tries run out",
  blueprint: "Stack cubes to match every shadow",
  untangle: "Uncross every thread",
  lightup: "Light every white square",
  wordsearch: "Find the hidden words",
  strikeout: "Reveal five long words",
  codeword: "Each number is one letter",
  swapword: "Swap tiles until every word reads",
  numpyramid: "Each cell sums the two below",
  trail: "Join the numbers through every square",
  gravity: "Roll every marble into its cup",
  tiles: "Swap tiles to rebuild the gradient",
  tilegrid: "Build a mini crossword",
  target: "Use the numbers to make the target",
  equation: "Make each equation true",
  symscan: "Find every matching eagle",
  countup: "Count the shapes asked for",
  unblock: "Get every glowing car to its gate",
  blockparty: "Fit every piece",
  maze: "Lead the marble to the flag",
  whack: "Bonk the hat shown under Now",
  chain: "Tap 40 charms in the order shown",
  tower: "Move every ring onto the gold post",
  checkout: "Score exactly the target",
  measure: "Measure out the target amount",
  laser: "Light all six gems with one shot",
  push: "Push every crate onto a mark",
  wordsmith: "Make words with the centre letter",
  wordthief: "Make words as the letters arrive",
  letterwheel: "Fill the crossword from the wheel",
  flood: "Flood the board with one colour",
};

export function frameGoal(type: PuzzleType): string {
  return SHORT_GOALS[type] ?? puzzleGoal(type).replace(/\.$/, "");
}

/**
 * A live round's own goal line, where the dealt puzzle decides it (16 Nov 2026: Counterweight names the scales its level
 * deals). Set by the stage while it is mounted, read by the goal line, the arena panel and the phone status; display only.
 */
const goalOverrides = new Map<PuzzleType, string>();
const goalListeners = new Set<() => void>();
function goalChanged(): void {
  for (const l of goalListeners) l();
}
function subscribeGoal(l: () => void): () => void {
  goalListeners.add(l);
  return () => goalListeners.delete(l);
}

/** For a stage: the goal line it deals (cleared when the stage unmounts). */
export function useStageGoal(type: PuzzleType, goal: string | null): void {
  useIsoLayoutEffect(() => {
    if (!goal) return;
    goalOverrides.set(type, goal);
    goalChanged();
    return () => {
      if (goalOverrides.get(type) === goal) goalOverrides.delete(type);
      goalChanged();
    };
  }, [type, goal]);
}

/**
 * A level's own goal (the Attention overhaul's levels: "Find all 21 pairs" on Expert), published by the stage while it is
 * up and read by the goal line and the computer's side panel in place of the game's fixed goal. Display only.
 */
let levelGoal: { type: PuzzleType; text: string } | null = null;
export function publishLevelGoal(type: PuzzleType, text: string | null): void {
  const next = text ? { type, text } : null;
  if (levelGoal?.type === next?.type && levelGoal?.text === next?.text) return;
  levelGoal = next;
  // One change event for both kinds of stage goal (puzzle train combine, 16 Nov 2026).
  goalChanged();
}

/** A stage's level goal, published while it is mounted (null: the game's own goal). */
export function useLevelGoal(type: PuzzleType, text: string | null): void {
  useEffect(() => {
    publishLevelGoal(type, text);
    return () => publishLevelGoal(type, null);
  }, [type, text]);
}

/** The goal line to draw for a type: the live stage's own when it set one, else a level's own goal, else the game's. */
export function useFrameGoal(type: PuzzleType): string;
export function useFrameGoal(type: PuzzleType | undefined): string | null;
export function useFrameGoal(type: PuzzleType | undefined): string | null {
  const own = useSyncExternalStore(
    subscribeGoal,
    () => (type ? (goalOverrides.get(type) ?? (levelGoal && levelGoal.type === type ? levelGoal.text : null)) : null),
    () => null,
  );
  return type ? (own ?? frameGoal(type)) : null;
}

/**
 * Games whose goal line carries a 6px stage bar (they publish their stages through StageProgress).
 * Known before the first paint, so the line's height never changes.
 */
export const GOAL_BAR_GAMES: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "equation",
  "countup",
  "numpyramid",
  "measure",
  "symscan",
  "numline",
]);

/**
 * Puzzles whose arena may grow past its design cap to the whole height between the goal line and the
 * dock (data-board-fill, game-frame.css): their board sizes itself from the arena's height, so it
 * grows (keeping its aspect ratio) where every other board would stay at main's size. Chosen by
 * measuring every puzzle on main and with the cap lifted (scripts/shots/frame-probe.ts --fill): six
 * boxes grew, but only Tally's shapes and Don't Break the Chain's charms spread over the taller area;
 * Nucleus, Double Take, Roundabout and Checkout only grew an empty panel round a board of the same size,
 * so they keep main's cap.
 */
export const BOARD_FILL: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["countup", "chain"]);

/** The tray's padding round the board, its smallest side padding and screen margin, and its gap test. */
const TRAY_PAD = 10;
const TRAY_SIDE_MIN = 4;
const TRAY_MARGIN = 8;
/** Below this, the tray's 40px drop shadow would reach the game region's clipping bottom edge. */
const TRAY_SHADOW_REACH = 58;

/**
 * The tray (Polish 2): a plate drawn behind the puzzle board, hugging it. It is its own layer
 * ([data-game-tray], pointer-events none, under the stage in the game region), so the board's layout,
 * size and input are exactly main's. It is the board's box (boardBox) plus 10px all round, 8px clear
 * of the screen's sides; beside a board too wide for that, the side padding and margin shrink, the
 * padding to 4px, then the margin to 0 (a full-width board keeps main's width and the tray runs to the
 * screen's edge). Measured before the first paint and again whenever the board's box changes size.
 */
export function useBoardTray(region: { current: HTMLElement | null }, tray: { current: HTMLElement | null }, enabled: boolean) {
  useIsoLayoutEffect(() => {
    const host = region.current;
    const plate = tray.current;
    if (!enabled || !host || !plate) return;
    let frame = 0;
    const place = () => {
      frame = 0;
      const arena = host.querySelector<HTMLElement>("[data-game-stage] [data-game-arena]");
      if (!arena) {
        delete plate.dataset["placed"];
        return;
      }
      const b = boardBox(arena);
      const r = host.getBoundingClientRect();
      const room = Math.max(0, Math.min(b.left, window.innerWidth - b.right));
      const side = room >= TRAY_PAD + TRAY_MARGIN ? TRAY_PAD : room >= TRAY_SIDE_MIN * 2 ? Math.min(TRAY_PAD, room - TRAY_SIDE_MIN) : Math.min(room, TRAY_SIDE_MIN);
      const top = Math.max(r.top, b.top - TRAY_PAD);
      const bottom = Math.min(r.bottom, b.bottom + TRAY_PAD);
      plate.dataset["placed"] = "";
      plate.style.left = `${b.left - side - r.left}px`;
      plate.style.top = `${top - r.top}px`;
      plate.style.width = `${b.right - b.left + side * 2}px`;
      plate.style.height = `${bottom - top}px`;
      plate.toggleAttribute("data-tray-low", r.bottom - bottom < TRAY_SHADOW_REACH);
    };
    place();
    const later = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const resize = new ResizeObserver(later);
    const watch = () => {
      resize.disconnect();
      resize.observe(host);
      const arena = host.querySelector("[data-game-stage] [data-game-arena]");
      if (!arena) return;
      resize.observe(arena);
      for (const child of Array.from(arena.children)) {
        resize.observe(child);
        for (const inner of Array.from(child.children)) resize.observe(inner);
      }
    };
    watch();
    // A board whose rows arrive or leave (a new stage): watch its new boxes and place again.
    const mutations = new MutationObserver(() => {
      watch();
      later();
    });
    const stage = host.querySelector("[data-game-stage]");
    if (stage) mutations.observe(stage, { childList: true, subtree: true });
    // A board that animates into place (Tally's shapes landing) is placed again when it settles.
    stage?.addEventListener("animationend", later);
    stage?.addEventListener("transitionend", later);
    window.addEventListener("resize", later);
    // The puzzle frame moved the board (components/frame/PuzzleFrame.tsx): follow it before the frame is drawn.
    host.addEventListener("duelz-board-moved", place);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("duelz-board-moved", place);
      resize.disconnect();
      mutations.disconnect();
      stage?.removeEventListener("animationend", later);
      stage?.removeEventListener("transitionend", later);
      window.removeEventListener("resize", later);
    };
  }, [enabled]);
}

/** The header name's largest size, and the smallest a one-line name shrinks to before it takes two lines. */
export const FRAME_NAME_MAX_PX = 19;
export const FRAME_NAME_MIN_PX = 13;

/**
 * The header's game name (31 Oct 2026): one line at 19px, shrunk to fit its half of the header (measured before the
 * first paint and again when the half changes size or the fonts arrive), never under FRAME_NAME_MIN_PX; a name that
 * still overflows there takes two 15px lines (data-long), and past that steps down to 10 px on two lines (never "…", Joe's rule
 * of 4 Dec 2026; no active name needs it). The CSS estimate from the
 * name's length (--name-len) is what a server-rendered first frame shows. `max` is a larger first size (the round intro's 22 px).
 */
export function FrameName({ as: Tag = "span", text, className = "", max = FRAME_NAME_MAX_PX, ...rest }: { as?: ElementType; text: string; className?: string; max?: number } & Record<string, unknown>) {
  const ref = useRef<HTMLElement | null>(null);
  const length = Math.max(6, text.length);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Fractional widths: scrollWidth is rounded, so a name a fraction of a pixel too wide would read as fitting and
    // still draw an ellipsis. The text's own width (a Range) against the box's, with a pixel to spare.
    const textWidth = () => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().width;
    };
    const fits = () => textWidth() <= el.getBoundingClientRect().width - 1;
    const fit = () => {
      el.removeAttribute("data-long");
      el.style.lineHeight = "";
      el.style.fontSize = `${max}px`;
      const room = el.getBoundingClientRect().width - 1;
      if (room <= 0 || fits()) return;
      // Text width scales with the font size: the size that fits, rounded down to a quarter pixel.
      let size = Math.floor(((max * room) / textWidth()) * 4) / 4;
      if (size >= FRAME_NAME_MIN_PX) {
        el.style.fontSize = `${size}px`;
        // Rounding in the browser's text layout: step down until it fits.
        while (!fits() && size > FRAME_NAME_MIN_PX) {
          size -= 0.25;
          el.style.fontSize = `${size}px`;
        }
        if (fits()) return;
      }
      el.style.fontSize = "";
      el.style.lineHeight = "";
      el.setAttribute("data-long", "");
      // Two lines at 15px still too long: smaller on two lines, down to 10px (a line 1.15 of the size), never cut.
      const twoLines = () => el.scrollHeight <= 2 * parseFloat(getComputedStyle(el).lineHeight) + 1 && el.scrollWidth <= el.clientWidth + 0.5;
      let two = 15;
      while (!twoLines() && two > 10) {
        two -= 0.5;
        el.style.fontSize = `${two}px`;
        el.style.lineHeight = `${Math.ceil(two * 1.15)}px`;
      }
    };
    fit();
    const host = el.parentElement;
    let frame = 0;
    let width = host?.clientWidth ?? 0;
    const resize = new ResizeObserver(() => {
      const w = host?.clientWidth ?? 0;
      if (w === width) return;
      width = w;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    if (host) resize.observe(host);
    // The header's font arriving after the first fit (a cold start) changes every width: fit again.
    let live = true;
    document.fonts?.ready.then(() => live && fit()).catch(() => {});
    const loaded = () => live && fit();
    document.fonts?.addEventListener?.("loadingdone", loaded);
    return () => {
      live = false;
      document.fonts?.removeEventListener?.("loadingdone", loaded);
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [text]);
  return (
    <Tag ref={ref} data-long={length > 15 ? "" : undefined} className={`game-frame-name ${className}`.trim()} style={{ ["--name-len" as string]: length }} {...rest}>
      {text}
    </Tag>
  );
}

export interface GoalProgress {
  /** Stages done (0-based index of the current one). */
  done: number;
  total: number;
  /** The text on the line's right, e.g. "Stage 2 of 3". */
  text: string;
}

/** Set inside a live round's frame: a stage publishes its progress to the goal line instead of drawing its own bar. */
export const GoalLineContext = createContext<((progress: GoalProgress | null) => void) | null>(null);


/**
 * A stage's progress for the goal line. Returns true when the frame shows it (the stage then draws
 * nothing of its own); false outside a live round (intros, demos, reveals keep their own bar).
 * Published before the first paint, so the line never fills in late.
 */
export function useGoalProgress(progress: GoalProgress | null): boolean {
  const publish = useContext(GoalLineContext);
  // null: nothing published (a stage whose own frame figure already says it, so no figure shows twice).
  const done = progress?.done ?? 0;
  const total = progress?.total ?? 0;
  const text = progress?.text ?? null;
  useIsoLayoutEffect(() => {
    if (!publish) return;
    publish(text === null ? null : { done, total, text });
  }, [publish, done, total, text]);
  useIsoLayoutEffect(() => (publish ? () => publish(null) : undefined), [publish]);
  return Boolean(publish);
}

/**
 * A stage's own goal for the goal line (the Speed overhaul's levels: Ascend's Expert counts down), published as stages
 * publish their progress; null keeps the game's goal. Display only.
 */
const GoalTextContext = createContext<((goal: string | null) => void) | null>(null);
export function useGoalText(goal: string | null): void {
  const publish = useContext(GoalTextContext);
  useIsoLayoutEffect(() => {
    if (!publish) return;
    publish(goal);
    return () => publish(null);
  }, [publish, goal]);
}

/**
 * The goal never ends in "…" where a smaller size fits (22 Nov 2026: Integer Pyramid's and Kakuro's goals were cut at
 * 19 px on a 375 px phone, and Counterweight's beside its "Scale 1 of 4"). After every render and on every resize the
 * row is measured: if the goal is wider than the room it has, `data-fit` steps it down, "compact" (17 px) then "tight"
 * (15 px, the progress 13 px), then "wrap" (two 12 px lines in the same height, never "…"); game-frame.css draws the steps. The line keeps its 24 px height, so nothing below moves.
 * The attribute is the DOM's alone (React never sets it), so a re-render doesn't undo a step before it is measured.
 */
function goalCut(row: HTMLElement): boolean {
  const text = row.querySelector<HTMLElement>("[data-goal-text]");
  return !!text && text.scrollWidth > text.clientWidth;
}
function fitGoal(row: HTMLElement) {
  row.removeAttribute("data-fit");
  if (goalCut(row)) row.setAttribute("data-fit", "compact");
  if (goalCut(row)) row.setAttribute("data-fit", "tight");
  // Still too long at 15 px: two 12 px lines inside the same 24 px (games audit G3, Dec 2026: Exact's "Use the numbers to
  // make the tar…" beside "Stage 1 of 2"). Never "…".
  if (goalCut(row)) row.setAttribute("data-fit", "wrap");
}

/**
 * Games whose live round shows no goal line (the intro already says it, and the world takes the room): Hundred Metres
 * (Joe, 18 Dec 2026: the stadium fills from just under the header to the controls). The line's contexts stay, so a
 * stage that publishes a goal or progress still can; nothing is drawn.
 */
export const NO_GOAL_LINE_GAMES: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["sprint"]);

/** The puzzles' goal line: the goal left, the progress right, a stage bar under both where the game has stages. */
export function GoalLine({ type, children }: { type: PuzzleType; children: ReactNode }) {
  const [progress, setProgress] = useState<GoalProgress | null>(null);
  const goalText = useFrameGoal(type);
  const [goal, setGoal] = useState<string | null>(null);
  const bar = GOAL_BAR_GAMES.has(type);
  const row = useRef<HTMLDivElement | null>(null);
  // A goal or progress that changes (a stage's own goal, "Scale 2 of 4") re-fits the line before it paints. Only then:
  // fitGoal clears and re-sets data-fit to measure, and the practice screen re-renders this line ten times a second, so
  // a fit that ran on every render rewrote the attribute ten times a second on an idle screen (battery-check, Box Six:
  // 10 drawn frames a second against 1.5). A resize is still caught by the ResizeObserver below.
  const progressText = progress ? progress.text : null;
  // The room's TV, when there is one on the show channel: how far along, as a share and no more (live/show/phoneShow.ts).
  const far = progress && progress.total > 0 ? progress.done / progress.total : null;
  useEffect(() => {
    if (far !== null) showFar(far);
  }, [far]);
  useIsoLayoutEffect(() => {
    if (row.current) fitGoal(row.current);
  }, [type, goal, goalText, progressText]);
  useEffect(() => {
    const el = row.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => fitGoal(el));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <GoalTextContext.Provider value={setGoal}>
    <GoalLineContext.Provider value={setProgress}>
      {NO_GOAL_LINE_GAMES.has(type) ? null : (
      <div data-goal-line data-goal-bar={bar ? "" : undefined} className="game-goal-line">
        <div ref={row} className="game-goal-row">
          {/* A stage's own goal text (the Speed overhaul's useGoalText) first, then a stage or level goal, then the game's. */}
          <span data-goal-text className="game-goal-text">{goal ?? goalText}</span>
          {progress ? <span data-goal-progress className="game-goal-progress">{progress.text}</span> : null}
        </div>
        {bar ? (
          <div className="game-goal-bar" aria-label={progress ? progress.text : undefined}>
            {progress
              ? Array.from({ length: progress.total }, (_, i) => (
                  <span key={i} data-done={i < progress.done ? "" : undefined} data-current={i === progress.done ? "" : undefined} />
                ))
              : null}
          </div>
        ) : null}
      </div>
      )}
      {children}
    </GoalLineContext.Provider>
    </GoalTextContext.Provider>
  );
}

/**
 * The header's score block, now the score bug (stage 2a PR 2; components/frame/ScoreBug.tsx, rules in
 * lib/gameFrame/scoreBug.ts): a small label over the number, and an optional note under it (a room's place). Every
 * caller keeps these props.
 */
export function FrameScore(props: {
  label?: ReactNode;
  value: number | null;
  note?: ReactNode;
  /** Drawn over the block's corner (a room's unread-chat dot); takes no space. */
  extra?: ReactNode;
  /** The round's stored score once this player's result is in (ScoreBug). */
  stored?: number | null;
}) {
  return <ScoreBug {...props} />;
}
