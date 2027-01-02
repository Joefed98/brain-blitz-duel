import { sameLockedBoard } from "./sameLockedBoard";
import { roomFor } from "@/lib/duel/longRound";
import { useGameKeys } from "@/lib/desktop";
import { puzzleLevel } from "@/lib/levels/levels";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

import { LW_JAR_DROPS, lwFreeMissesOf, lwDecode, lwDecodeLog, lwEncodeLog, lwGrade, lwJarDrops, lwJarKept, lwSlotCells, lwUsesJar, lwUsesLog, LW_MAX_TRACES } from "@/lib/duel/letterWheel";
import { openCrossings, replayRoundabout, withExposedWords } from "@/lib/duel/wordPlay/roundabout";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { LETTERWHEEL_TIME_MS, type LetterWheelPuzzleData, type LetterWheelSlot } from "@/lib/duel/types";
import { prefersReducedMotion } from "@/lib/motion";
import { Button } from "@/components/ui/button";
import { Check, Shuffle, X } from "lucide-react";
import { shuffleLetterOrder } from "@/components/puzzles/letterShuffle";
import { FoundWordMoment, type AcceptedWordMoment } from "@/components/puzzles/FoundWordMoment";
import { fx } from "@/lib/fx";
import { goldPulse, playFinish, useWordFinish, wordCue, type FinishStep } from "@/components/puzzles/wordFinish";
import { useGoalProgress } from "@/components/duel/GameFrame";
import { useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import { useWheelTrace } from "@/components/puzzles/wheelTrace";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { lookFinish } from "./looks/kit";
import { LetterHub, RoundaboutBoard, RoundaboutLook, RoundaboutWheel, slotLine, standsUp, useRimLetters } from "./looks/roundabout";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";
import { effectCue, flyFrom, stagger, stepCue, wordFx } from "@/components/puzzles/wordFx";

/** The redesign: the docked wheel's size (px) and the grown wheel's largest. */
const LW_PUCK = 112;
/** The docked wheel with the frame's figure row (Joe's Word gallery, final round). */
const LW_PUCK_ROW = 160;
const LW_WHEEL_MAX = 300;

/** Stage 2 effects: a note a letter while tracing, rising. */
const LW_TRACE_CUES = ["letterwheel.trace1", "letterwheel.trace2", "letterwheel.trace3", "letterwheel.trace4", "letterwheel.trace5", "letterwheel.trace6", "letterwheel.trace7", "letterwheel.trace8"] as const;
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import "@/polish-layout/batch-w-letterwheel.css";
import "@/polish-word/word-look.css";
import "@/polish-word/roundabout.css";
import { overhaulReveal, usesWordOverhaul } from "@/lib/duel/wordOverhaul";
import { RevealKey, RevealNumbers, stageCell, type CellSize } from "@/components/puzzles/WordReveal";
import "@/polish-layout/polish-nov3-word.css";
import { HudPills } from "@/components/puzzles/HudPills";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";

/** Crossword: only the slot cells are drawn; letters appear once a slot is filled. */
export function Crossword({
  cols,
  rows,
  slots,
  letters,
  missed,
  cellPx,
  art = false,
  sideways = false,
  picked,
  onCell,
}: {
  /** wheelRev 7: the picked slot's squares, ringed. */
  picked?: ReadonlySet<number>;
  /** wheelRev 7: a tap on a square picks its slot. */
  onCell?: (cell: number) => void;
  /** The redesign (14 Dec 2026): a board wider than tall is drawn on its side (across words read down). Display only:
      every square keeps its own cell id, so slots, answers and grading are unchanged. */
  sideways?: boolean;
  /** The Word overhaul's rendered wells and tiles (the live stage, the intro and wheelRev 5's reveal; older reveals as before). */
  art?: boolean;
  cols: number;
  rows: number;
  slots: readonly LetterWheelSlot[];
  /** cell → letter shown (gold). */
  letters: ReadonlyMap<number, string>;
  /** Reveal: cell → letter for unfilled slots. */
  missed?: ReadonlyMap<number, string>;
  /** A cell's size: px (the older reveals), or a CSS length from the reveal's stage (wheelRev 5's reveal, G2). */
  cellPx?: CellSize;
}) {
  const used = new Set(slots.flatMap((s) => lwSlotCells(s, cols)));
  const across = sideways ? rows : cols;
  const down = sideways ? cols : rows;
  // On its side, cell (r, c) is drawn at row c, column r.
  const place = (cell: number): CSSProperties | undefined =>
    sideways ? { gridRow: (cell % cols) + 1, gridColumn: Math.floor(cell / cols) + 1 } : undefined;
  return (
    <div
      className="grid h-full w-full"
      data-lw-sideways={sideways ? "" : undefined}
      style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${down}, minmax(0, 1fr))`, gap: 2 }}
    >
      {Array.from({ length: cols * rows }, (_, cell) => {
        if (!used.has(cell)) return <div key={cell} style={place(cell)} />;
        const ch = letters.get(cell);
        const miss = missed?.get(cell);
        return (
          <div
            key={cell}
            data-lw-cell={cell}
            data-lw-picked={picked?.has(cell) ? "" : undefined}
            onClick={onCell ? () => onCell(cell) : undefined}
            // Empty squares are low slate tiles (Joe, 15 Nov 2026: as readable as today's, never near-black wells).
            data-wa={art ? "tile" : undefined}
            data-wa-tone={art ? (ch ? "black" : miss ? "dim" : "slate") : undefined}
            className={`word-letter-tile flex items-center justify-center rounded-sm font-mono font-bold ${
              ch ? "bg-primary text-primary-foreground" : miss ? "bg-card text-muted-foreground ring-1 ring-inset ring-destructive" : "bg-card"
            }`}
            style={{ fontSize: typeof cellPx === "string" ? `calc(${cellPx} * 0.6)` : cellPx ? cellPx * 0.6 : "clamp(12px, 8cqmin, 24px)", ...(picked?.has(cell) ? { outline: "2px solid var(--primary)" } : {}), ...place(cell) }}
          >
            {ch ?? miss ?? ""}
          </div>
        );
      })}
    </div>
  );
}

function letterMap(cols: number, slots: readonly LetterWheelSlot[], words: readonly (string | undefined)[]) {
  const map = new Map<number, string>();
  slots.forEach((s, i) => {
    const w = words[i];
    if (w) lwSlotCells(s, cols).forEach((c, j) => map.set(c, w[j]!));
  });
  return map;
}

/** The wheel: drag through letters or tap them in sequence. */
export function Wheel({
  letters,
  path,
  onPath,
  onRelease,
  onCancel,
  onTap,
  disabled,
  shake,
  quietShake,
  order,
  missed = false,
}: {
  /** The Word overhaul: a miss (not a word) tints the discs red for a moment; a harmless repeat never does. */
  missed?: boolean;
  letters: string;
  path: readonly number[];
  onPath?: (path: number[]) => void;
  onRelease?: () => void;
  /** A drag lifted outside the wheel: the trace is dropped, not submitted. */
  onCancel?: () => void;
  onTap?: (index: number) => void;
  disabled?: boolean;
  shake?: boolean;
  /** A harmless repeat's shake: no sound (puzzleReject skips `[data-quiet-shake]`). */
  quietShake?: boolean;
  order?: readonly number[];
}) {
  const { ref, position, handlers } = useWheelTrace({ letters, order, disabled, onPath, onRelease, onCancel, onTap });

  return (
    <div
      ref={ref}
      data-play-area
      data-lw-wheel=""
      data-quiet-shake={quietShake ? "" : undefined}
      className={`relative aspect-square h-full max-h-full select-none rounded-full bg-card ${shake ? "animate-shake" : ""}`}
      style={{ touchAction: "none", overscrollBehavior: "none", WebkitUserSelect: "none" }}
      {...handlers}
    >
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full">
        {path.length > 1 && (
          <polyline
            points={path.map((i) => position(i).join(",")).join(" ")}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.6}
          />
        )}
      </svg>
      {[...letters].map((ch, i) => {
        const [x, y] = position(i);
        const on = path.includes(i);
        return (
          <div
            key={i}
            data-wa="disc"
            data-wa-tone={on ? "gold" : missed ? "red" : "black"}
            className={`word-letter-tile letter-shuffle-tile pointer-events-none absolute flex items-center justify-center rounded-full font-display font-bold ${
              on ? "bg-primary text-primary-foreground" : "text-foreground"
            }`}
            style={{ left: `${x - 12}%`, top: `${y - 12}%`, width: "24%", height: "24%", fontSize: "clamp(28px, 12cqmin, 32px)" }}
          >
            {ch}
          </div>
        );
      })}
    </div>
  );
}

/** wheelRev 2: a short glow on the jar as a word drops in (none under reduced motion or reduced effects). */
function jarPulse(el: HTMLElement | null): void {
  if (!el || typeof el.animate !== "function" || prefersReducedMotion()) return;
  if (typeof document !== "undefined" && document.documentElement.dataset["reducedEffects"]) return;
  el.animate(
    [
      { transform: "scale(1)", filter: "none" },
      { transform: "scale(1.12)", filter: "drop-shadow(0 0 6px color-mix(in oklab, var(--primary) 80%, transparent))", offset: 0.4 },
      { transform: "scale(1)", filter: "none" },
    ],
    { duration: 360, easing: "ease-out" },
  );
}

/**
 * wheelRev 2's bonus jar: a glass jar filling gold by drops (3 letters 1, 4 → 2, 5 → 3, 6+ → 4) and the count of
 * bonus words. Drawn from the first paint at its fixed size in the trace row's right end, so nothing moves.
 */
export function BonusJar({ drops, size, words }: { drops: number; size: number; words: number }) {
  const share = Math.max(0, Math.min(1, drops / Math.max(1, size)));
  const full = share >= 1;
  return (
    <div
      data-lw-jar={drops}
      data-lw-jar-size={size}
      role="img"
      aria-label={`Bonus jar: ${words} word${words === 1 ? "" : "s"}, ${Math.min(drops, size)} of ${size}`}
      data-lw-jar-full={full ? "" : undefined}
      className="flex h-8 items-center gap-1.5 font-mono text-xs font-bold tabular-nums"
    >
      {/* The Word overhaul: a rendered glass jar (public/word-art/jar.webp) that visibly fills with gold coins: the coin
          pile (jar-coins.webp) is shown up to the jar's level. 28 × 35, the size the 3 Nov 2026 jar took. */}
      <span aria-hidden="true" className="lw-jar-art" data-lw-jar-level={Math.round(share * 100)}>
        <span className="lw-jar-coins" style={{ clipPath: `inset(${share > 0 ? (12 + 82 * (1 - share)).toFixed(1) : 100}% 0 0 0)` }} />
        <span className="lw-jar-glass" />
      </span>
      <span className="lw-jar-count">{words}</span>
    </div>
  );
}

/** Fixed example: wheel T E A R, with TEA selected down through RATE. */
const EX_SLOTS: LetterWheelSlot[] = [
  { row: 0, col: 0, across: true, len: 4 },
  { row: 0, col: 2, across: false, len: 3 },
];
function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="rb-plate" data-look-sky="roundabout" style={{ width: 176 }}>
        <div style={{ width: 112, height: 84, containerType: "size" }}>
          <RoundaboutBoard cols={4} rows={3} slots={EX_SLOTS} letters={letterMap(4, EX_SLOTS, [undefined, "TEA"])} square />
        </div>
        <div style={{ width: 132, height: 132, containerType: "size" }}>
          <RoundaboutWheel letters="TEAR" path={[0, 1, 2]} disabled hub={<span className="rb-word" style={{ ["--n" as string]: 3, fontSize: 12 }}>TEA</span>} />
        </div>
      </div>
      <p className="max-w-[260px] text-center text-xs text-muted-foreground">
        T → E → A spells TEA, which fills its slot. RATE would fill the other.
      </p>
    </div>
  );
}

/**
 * The one sound a Roundabout trace's verdict plays (game review fix, 15 Nov 2026): a slot word or a new bonus word
 * (a real word not in the crossword, wheelRev 2's jar) is `correct`; a harmless repeat (a slot word already written, a
 * word already in the jar) plays nothing; a miss (not a word, or wheelRev 1's real word not in this puzzle) is `wrong`.
 */
export function letterWheelVerdictSound(
  verdict: { valid: boolean; reason?: string },
  usesJar: boolean,
  inJar: boolean,
): "correct" | "wrong" | null {
  if (verdict.valid) return "correct";
  if (verdict.reason === "Already found") return null;
  if (verdict.reason === "Not in this puzzle") return usesJar ? (inJar ? null : "correct") : "wrong";
  return "wrong";
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer, checkWord, stateKey }: PuzzleStageProps) {
  const lockedNow = useRef(locked);
  lockedNow.current = locked;
  useEffect(() => {
    lockedNow.current = locked;
    return () => { lockedNow.current = true; };
  }, [locked]);
  const data: LetterWheelPuzzleData | null = puzzle.type === "letterwheel" ? puzzle : null;
  const key = stateKey ?? "letterwheel";
  const play = usesWordPlay(data);
  const [traced, setFilled] = useStageState<(string | undefined)[]>(key, "lwFilled", () => []);
  // wheelRev 7: a slot whose every square its crossings filled is done too.
  const filled = useMemo(() => (play && data ? withExposedWords(data.slots, data.cols, traced) : traced), [play, data, traced]);
  /** wheelRev 7: the slot picked on the crossword. */
  const [slotAt, setSlotAt] = useShownState<number | null>(stateKey, "slotAt", null);
  // wheelRev 1: every submitted trace, in order (the answer), and the phone's own count of "Not a word" verdicts.
  const [log, setLog] = useStageState<string[]>(key, "lwLog", () => []);
  const [misses, setMisses] = useStageState<number>(key, "lwMisses", () => 0);
  // wheelRev 2: the bonus words in the jar, as the server's live check told them (the server scores the log itself).
  const [bonus, setBonus] = useStageState<string[]>(key, "lwBonus", () => []);
  const jarRef = useRef<HTMLDivElement | null>(null);
  const [path, setPath] = useShownState<number[]>(stateKey, "path", []);
  /** The word so far, read at once: a quick flick lets go before React has drawn its last letter. */
  const pathNow = useRef<number[]>([]);
  /** The word tapped before a trace began, put back if the trace proves a tap. */
  const tappedWord = useRef<number[] | null>(null);
  const [shake, setShake] = useState(false);
  const [quietShake, setQuietShake] = useState(false);
  // Keep just the latest trace's status in the hub. Every verdict still updates its
  // own slot, bonus or miss. An older reply must never blank a newer message.
  const [flash, setFlash] = useShownState<string | null>(stateKey, "flash", null);
  const latestTrace = useRef(0);
  useEffect(() => {
    if (!flash || flash === "Checking") return;
    const timer = window.setTimeout(() => setFlash(null), 3000);
    return () => window.clearTimeout(timer);
  }, [flash]);
  // The Word overhaul: a miss and a harmless repeat look different (a red tint and "Not a word" for a miss; a quiet
  // shake and a grey note for a repeat).
  const [missFlash, setMissFlash] = useShownState(stateKey, "missFlash", false);
  const [accepted, setAccepted] = useState<AcceptedWordMoment | null>(null);
  const [order, setOrder] = useShownState(stateKey, "order", () => Array.from({ length: data?.letters.length ?? 0 }, (_, i) => i));
  const submitted = useRef(false);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const wheel = data?.letters ?? "";
  // The look (Dec 2026, wheelRev 7; display only): its finish, and the letters its box carries round its rim.
  const fin = lookFinish(useRoundEnd("letterwheel"));
  useRimLetters(order.map((i) => wheel[i] ?? "").join(""));
  const slotCount = data?.slots.length ?? 0;
  const filledCount = filled.filter(Boolean).length;
  const words = filled.filter((w): w is string => !!w);
  const usesLog = lwUsesLog(data);
  const usesJar = lwUsesJar(data) && !play;
  const freeMisses = play ? 0 : lwFreeMissesOf(data);
  const jarSize = data?.jarSize ?? LW_JAR_DROPS;
  // Each miss after the free ones spills a drop (as the server counts it from the log).
  const jarDrops = lwJarKept(bonus.reduce((sum, w) => sum + lwJarDrops(w), 0), misses, lwFreeMissesOf(data));
  const encoded = usesLog ? lwEncodeLog(log) : words.join(",");

  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  useEffect(() => {
    if (submitted.current || locked || !slotCount || filledCount < slotCount) return;
    submitted.current = true;
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filledCount, locked]);

  // Stage 2: a note for each letter the trace takes, rising.
  const tracedLength = useRef(0);
  useEffect(() => {
    const grew = path.length > tracedLength.current;
    tracedLength.current = path.length;
    if (grew) effectCue(stepCue(LW_TRACE_CUES, path.length - 1));
  }, [path]);

  // Crossword complete: the wheel spins once, then the crossword lights corner to corner (display only).
  useWordFinish(slotCount > 0 && filledCount >= slotCount, () => {
    // The redesign: on the puzzle frame the board's own finish lights every word one by one (useWordBoardFinish).
    if (frameFinishes()) return;
    wordCue("letterwheel.finish");
    effectCue("letterwheel.spin");
    const root = stageRef.current;
    const cols = data?.cols ?? 1;
    const rows = data?.rows ?? 1;
    const spin = [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }];
    const counter = [{ transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" }];
    const steps: FinishStep[] = [{ el: root?.querySelector("[data-lw-wheel]"), keyframes: spin, delay: 0, duration: 700, easing: "cubic-bezier(.45,0,.25,1)" }];
    root?.querySelectorAll("[data-lw-wheel] .letter-shuffle-tile").forEach((el) =>
      steps.push({ el, keyframes: counter, delay: 0, duration: 700, easing: "cubic-bezier(.45,0,.25,1)" }),
    );
    const step = 420 / Math.max(1, rows + cols - 2);
    root?.querySelectorAll<HTMLElement>("[data-lw-cell]").forEach((el) => {
      const cell = Number(el.dataset["lwCell"]);
      steps.push({ el, keyframes: goldPulse(1.08), delay: 420 + Math.round((Math.floor(cell / cols) + (cell % cols)) * step), duration: 340 });
    });
    return playFinish(steps);
  });

  // Desktop keys: typing a letter taps the first unused wheel letter with it, Backspace steps back one
  // letter (as tracing back does), Esc clears, Enter lets go (checks the word), Space shuffles.
  useGameKeys((kind, key, event) => {
    if (!data) return false;
    const used = /^[a-z]$/.test(key) || key === "Backspace" || key === "Escape" || key === "Enter" || key === " ";
    if (!used || kind !== "down" || done) return used;
    if (key === "Enter") {
      if (!event.repeat && path.length > 0) release();
    } else if (key === "Escape") clear();
    else if (key === " ") {
      if (!event.repeat) setOrder((previous) => shuffleLetterOrder(previous));
    } else if (key === "Backspace") {
      const back = path.at(-2);
      if (back !== undefined) tapLetter(back);
      else clear();
    } else {
      const letter = key.toUpperCase();
      const i = [...wheel].findIndex((l, at) => l.toUpperCase() === letter && !path.includes(at));
      if (i >= 0) tapLetter(i);
    }
    return true;
  });

  // The redesign (Joe's Word gallery, final round, 14 Dec 2026): the crossword takes the space and the wheel docks as a
  // small puck in the controls row while you read; touch it and it grows under your thumb to trace, then docks again.
  // The wheel hit-tests in its own drawn box, so every letter is where its disc is drawn at any size. Display only.
  const [grown, setGrown] = useState(false);
  const [compact, setCompact] = useState(false);
  const [wheelPx, setWheelPx] = useState(LW_WHEEL_MAX);
  useBeforePaint(() => {
    const node = stageRef.current;
    if (!node) return;
    const measure = () => {
      setCompact(node.clientHeight < 540);
      setWheelPx(Math.max(LW_PUCK_ROW + 40, Math.min(LW_WHEEL_MAX, node.clientWidth - 32, node.clientHeight * 0.55)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const tracing = useRef(false);
  useEffect(() => {
    if (path.length === 0 && !tracing.current) setGrown(false);
  }, [path.length]);
  // Words found of the crossword's words: the frame's big figure.
  // The figure row (Joe's Word gallery, final round): crossword words filled at the left; the bonus jar's fill as a pill
  // on the right (Misses joins it from the first miss past none), so the row under the crossword keeps only the trace.
  const frameOn = usePuzzleFrameOn();
  const figureShown = useFrameFigure(
    data && !play
      ? {
          layout: "row",
          value: filledCount,
          of: slotCount,
          unit: "words",
          side: [
            ...(usesLog && misses > 0 ? [{ label: misses === 1 ? "Miss" : "Misses", value: misses, ...(misses > freeMisses ? { tone: "warn" as const } : {}) }] : []),
            ...(usesJar ? [{ icon: "/word-art/jar-coins.webp", value: `${Math.min(jarDrops, jarSize)}/${jarSize}` }] : []),
          ],
        }
      : null,
  );
  useGoalProgress(play ? { done: filledCount, total: slotCount, text: `${filledCount} of ${slotCount} words` } : null);
  // Measure independently of the counter visibility. Keep the smaller dock on short phones so the crossword retains its height.
  const puck = frameOn ? (compact ? 126 : 174) : LW_PUCK;
  // The finish on the board: a win lights every word gold one by one; at the buzzer the words not found are marked in
  // the loss colour, word by word (their letters show on the reveal).
  const latestFilled = useRef(filled);
  latestFilled.current = filled;
  const slotEls = (i: number) => (data ? lwSlotCells(data.slots[i]!, data.cols).map((c) => stageRef.current?.querySelector(`[data-lw-cell="${c}"]`)) : []);
  useWordBoardFinish({
    win: () => (data ? data.slots.map((_, i) => slotEls(i)) : null),
    loss: () => (data ? data.slots.flatMap((_, i) => (latestFilled.current[i] ? [] : [slotEls(i)])) : null),
  });

  if (!data) return null;
  const done = locked || filledCount >= slotCount;
  const sideways = data.cols > data.rows;
  const current = path.map((i) => wheel[i]).join("");
  // wheelRev 7: a word already played (in the crossword or not) is marked before it goes in.
  const have = play && current.length >= 3 && (words.includes(current) || bonus.includes(current));
  const slot = play && slotAt !== null ? data.slots[slotAt] : undefined;
  const shown = letterMap(data.cols, data.slots, filled);
  const pickCell = (cell: number) => {
    const at = data.slots.flatMap((s, i) => (lwSlotCells(s, data.cols).includes(cell) ? [i] : []));
    // A crossing's square goes from one slot to the other, then to none.
    const next = at.indexOf(slotAt ?? -1) + 1;
    setSlotAt(next < at.length ? at[next]! : null);
  };

  const tapLetter = (i: number) => {
    if (done) return;
    const p = tappedWord.current ?? pathNow.current;
    setWord(p.at(-1) !== i && p.at(-2) === i ? p.slice(0, -1) : p.includes(i) ? p : [...p, i]);
  };
  const setWord = (next: number[]) => {
    tappedWord.current = null;
    pathNow.current = next;
    setPath(next);
  };
  const traceWord = (next: number[]) => {
    tappedWord.current ??= pathNow.current;
    pathNow.current = next;
    setPath(next);
  };

  const clear = () => setWord([]);

  const release = () => {
    if (submitted.current || lockedNow.current) return;
    const word = pathNow.current.map((i) => wheel[i]).join("");
    setWord([]);
    const trace = ++latestTrace.current;
    setFlash(null);
    // wheelRev 7: a word already played goes nowhere: a quiet shake, no attempt logged.
    if (play && (words.includes(word) || bonus.includes(word))) {
      setQuietShake(true);
      setShake(true);
      if (!lockedNow.current) wordFx("nearMiss", null, "letterwheel.repeat", { noHaptic: true });
      setTimeout(() => {
        setShake(false);
        setQuietShake(false);
      }, 350);
      return;
    }
    if (word.length >= 3 && checkWord && usesLog && log.length < roomFor(LW_MAX_TRACES)) setLog((l) => [...l, word]);
    if (word.length < 3 || !checkWord) {
      if (word.length > 0 && word.length < 3) {
        setShake(true);
        setTimeout(() => setShake(false), 350);
      }
      return;
    }
    const say = (text: string | null) => {
      if (latestTrace.current === trace) setFlash(text);
    };
    say("Checking");
    void checkWord(word, words).then((v) => {
      say(null);
      if (submitted.current || lockedNow.current) return;
      // Game review fix (15 Nov 2026): the checks are silent in FeedbackStage (silentWordChecks); each trace plays its
      // one sound here (letterWheelVerdictSound): a bonus word is a positive sound, never `wrong`.
      const sound = play && v.reason === "Not in this puzzle" ? null : letterWheelVerdictSound(v, usesJar, bonus.includes(v.word.toUpperCase()));
      if (!lockedNow.current) {
        if (sound === "correct") fx.onCorrect();
        else if (sound === "wrong") fx.onWrong();
      }
      if (v.valid && v.reason?.startsWith("slot:")) {
        const i = Number(v.reason.slice(5));
        if (!play) setAccepted(previous => ({ word: v.word, points: data.slots.length === 8 ? 15 : 13, serial: (previous?.serial ?? 0) + 1 }));
        setFilled((f) => {
          const next = [...f];
          next[i] = v.word;
          return next;
        });
        setSlotAt(null);
        // Batch W: the toolkit's right-move glow on the slot's cells as the word lands (display only).
        const slot = data.slots[i];
        if (slot) for (const cell of lwSlotCells(slot, data.cols)) rightMoveFlash(stageRef.current?.querySelector(`[data-lw-cell="${cell}"]`));
        // Stage 2: the word's letters fly from the wheel into their squares, one after another.
        if (slot && !lockedNow.current) {
          const from = stageRef.current?.querySelector("[data-lw-wheel]")?.getBoundingClientRect();
          const cells = lwSlotCells(slot, data.cols);
          effectCue("letterwheel.fly");
          requestAnimationFrame(() => stagger(cells.length, 60, (k) => flyFrom(stageRef.current?.querySelector(`[data-lw-cell="${cells[k]}"]`), from)));
        }
      } else if (v.reason === "Not in this puzzle" && play) {
        // wheelRev 7: a real word that is not in the crossword is neutral: no shake and no points either way.
        const word = v.word.toUpperCase();
        setBonus((b) => (b.includes(word) ? b : [...b, word]));
        say("Real word, not in this one");
      } else if (v.reason === "Not in this puzzle" && usesJar && !bonus.includes(v.word.toUpperCase())) {
        // wheelRev 2: a real word not in the crossword drops into the bonus jar.
        const word = v.word.toUpperCase();
        setBonus((b) => (b.includes(word) ? b : [...b, word]));
        say(`Bonus · ${word}`);
        // In the figure row the jar is the figure's pill (the row's own jar is hidden), so that pill pulses.
        jarPulse(figureShown ? (document.querySelector<HTMLElement>(".figure-side-item:has(.figure-side-icon)") ?? jarRef.current) : jarRef.current);
        // Stage 2: the bonus word drops into the jar with a coin plink.
        if (!lockedNow.current) wordFx("drop", null, "letterwheel.jar", { silent: true });
      } else if (v.reason === "Not in this puzzle") {
        // Game review fix (15 Nov 2026): a word already in the jar is a harmless repeat: the wheel's own silent shake,
        // never the reject sound (wheelRev 1's word not in the puzzle plays its one `wrong` above).
        // The shared shake observer plays the quiet `wrong` on every shake; this one is marked quiet (data-quiet-shake).
        setQuietShake(true);
        setShake(true);
        // Stage 2: a harmless repeat is a gentle bump with a soft tick, never an error.
        if (!lockedNow.current) wordFx("nearMiss", null, "letterwheel.repeat", { noHaptic: true });
        setTimeout(() => {
          setShake(false);
          setQuietShake(false);
        }, 350);
        say(usesJar ? "Already in the jar" : "Not in this puzzle");
      } else {
        if (usesLog && v.reason === "Not a word") setMisses((m) => m + 1);
        setShake(true);
        setTimeout(() => setShake(false), 350);
        if (v.reason === "Not a word") {
          if (!lockedNow.current) effectCue("letterwheel.miss");
          setMissFlash(true);
          setTimeout(() => setMissFlash(false), 450);
          say("Not a word");
        } else if (v.reason) {
          say("Already found");
        }
      }
    }, () => {
      if (!submitted.current && !lockedNow.current) say("Check unavailable");
    });
  };

  if (play)
    return (
      <RoundaboutLook
        root={stageRef} cols={data.cols} rows={data.rows} slots={data.slots} square={puzzleLevel(data) === "easy"} letters={shown} filled={filledCount}
        picked={slot ? new Set(lwSlotCells(slot, data.cols)) : undefined} onCell={done ? undefined : pickCell}
        stateKey={key} wheel={wheel} order={order} path={path} onPath={traceWord} onRelease={release} onClear={clear} onTap={tapLetter}
        onShuffle={() => setOrder((previous) => shuffleLetterOrder(previous))}
        shake={shake} quietShake={quietShake} missFlash={missFlash} current={current} have={have} flash={flash} done={done} fin={fin}
      />
    );
  return (
    <div
      ref={stageRef}
      data-polish="letterwheel"
      data-word-polish="letterwheel"
      data-lw-docked=""
      data-lw-row={frameOn ? "" : undefined}
      data-stage-column="1"
      className="relative flex min-h-0 flex-1 flex-col items-center gap-1 py-1"
      // The bigger crosswords (up to 11 × 9) take height from the wheel: 180–240 px instead of 200–240 px.
      // Batch W (display only): past that the wheel grows into the height left empty, up to 340 px and 24 px
      // inside the stage's width, by 100cqh - 376 px (the crossword's 260 px plus 108 px of trace row, gaps and the 52 px
      // dock buttons, plus 8 px), so the crossword keeps its height (styles.css: min(260px, 100cqh - wheel - 80px)).
      // The wheel hit-tests in its own percentages, so taps and traces follow the bigger tiles.
      // 3 Nov 2026 (Joe's audit: tiny crossword cells under a large wheel): the wheel gives the crossword about 80 px,
      // 172–220 px plus growth up to 280 px only past a 380 px crossword (100cqh - 460 px); the crossword's cap is
      // 380 px tall (polish-nov3-word.css) and 400 px wide.
      // The Word overhaul (Joe, 15 Nov 2026): a bigger wheel than today's (180–224 px, up to 290 px on tall screens).
      style={{ "--lw-wheel": "max(clamp(180px, calc(100cqh - 400px), 224px), min(290px, calc(100cqw - 24px), calc(100cqh - 450px)))" } as CSSProperties}
    >
      <div data-arena-part="letterwheel-board" data-word-first=""
        // In the puzzle frame the crossword is the board the frame centres and lays the figure slot above (the wheel's
        // dock, the stage's other arena, sits in the controls row); elsewhere it is drawn as before.
        data-game-arena={frameOn ? "board" : undefined}
        className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div
          style={{
            width: `min(100cqw, calc(121cqh * ${(sideways ? data.rows : data.cols) / (sideways ? data.cols : data.rows)}))`,
            height: `min(100cqh - 4px, calc(124cqw * ${(sideways ? data.cols : data.rows) / (sideways ? data.rows : data.cols)}))`,
            containerType: "size",
          }}
        >
          <Crossword cols={data.cols} rows={data.rows} slots={data.slots} letters={shown} art sideways={sideways} {...(play && !done ? { onCell: pickCell, ...(slot ? { picked: new Set(lwSlotCells(slot, data.cols)) } : {}) } : {})} />
        </div>
      </div>
      {/* While the wheel is grown, a soft shade over the lower crossword (display only). */}
      <div aria-hidden="true" data-lw-shade={grown ? "" : undefined} className="lw-shade pointer-events-none absolute inset-x-0 bottom-0" />
      <div data-game-controls="status" data-arena-part="letterwheel-word" className="relative flex h-8 w-full shrink-0 items-center justify-center px-2 font-mono text-lg font-bold tracking-widest text-primary" aria-live="polite">
        <span data-lw-count="" className="absolute inset-y-0 left-2 flex items-center gap-1">
          <span data-figure-twin="">
            <HudPills testId="letterwheel" items={[{ id: "words", label: "Words", value: `${filledCount} / ${slotCount}`, tone: "gold" }]} />
          </span>
          {usesLog && misses > 0 ? (
            <span data-lw-misses={misses} title={play ? "Words that aren’t real" : `${freeMisses} misses are free`}>
              <HudPills testId="letterwheel-misses" items={[{ id: "misses", label: misses === 1 ? "Miss" : "Misses", value: misses, ...(misses > freeMisses ? { tone: "warn" as const } : {}) }]} />
            </span>
          ) : null}
        </span>
        <span data-lw-flash={!current && flash ? (flash === "Not a word" ? "miss" : flash.startsWith("Bonus") ? "bonus" : "repeat") : undefined}>
          {current ? (
            have ? <>{current} <span data-lw-have="" className="text-xs tracking-normal text-muted-foreground">Already in</span></> : current
          ) : flash ? (
            play ? <span className="text-sm tracking-normal">{flash}</span> : flash
          ) : slot ? (
            <span data-lw-slot={slotAt} className="flex items-baseline gap-2">
              {lwSlotCells(slot, data.cols).map((c) => shown.get(c) ?? "_").join("")}
              <span className="text-xs tracking-normal text-muted-foreground">Crosses {openCrossings(data.slots, data.cols, filled, slotAt!)} unsolved</span>
            </span>
          ) : ""}
        </span>
        {usesJar ? (
          <div ref={jarRef} className="absolute inset-y-0 right-2 flex items-center">
            <BonusJar drops={jarDrops} size={jarSize} words={bonus.length} />
          </div>
        ) : null}
        {/* The found-word chip shares the trace row (the trace is already cleared when a word lands). */}
        <div className="pointer-events-none absolute inset-0">
          <FoundWordMoment value={accepted} />
        </div>
      </div>
      {/* Raised inside the Stage (pb-3) so the controls sit clear of the screen's bottom edge. */}
      <div data-game-controls="actions" data-word-controls-first="" className="grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-2 pb-3 pt-1">
        <div className="flex items-center justify-self-start">
          <Button type="button" variant="outline" data-wa-btn="navy" className="h-11 w-11 p-0" title="Shuffle letters" aria-label="Shuffle letters" disabled={done || grown} onClick={() => setOrder(previous => shuffleLetterOrder(previous))}><Shuffle className="h-5 w-5" /></Button>
        </div>
        <div className="relative" style={{ width: puck, height: puck }}>
          <div
            data-game-arena="letterwheel-wheel"
            data-lw-grown={grown ? "" : undefined}
            className="lw-dock absolute bottom-0 left-1/2"
            style={{ width: wheelPx, height: wheelPx, containerType: "size", "--lw-dock-scale": String(puck / wheelPx) } as CSSProperties}
            onPointerDownCapture={() => {
              if (done) return;
              tracing.current = true;
              if (!grown) effectCue("letterwheel.grow");
              setGrown(true);
            }}
            onPointerUpCapture={() => {
              tracing.current = false;
            }}
            onPointerCancelCapture={() => {
              tracing.current = false;
              if (pathNow.current.length === 0) setGrown(false);
            }}
          >
            <Wheel letters={wheel} order={order} path={path} onPath={traceWord} onRelease={release} onCancel={clear} onTap={tapLetter} disabled={done} shake={shake} quietShake={quietShake} missed={missFlash} />
            {/* Spelled by taps: the word sits over the grown wheel, Submit in its centre and Clear at its corner (a traced
                word goes in on release, as today). */}
            {grown && path.length > 0 ? (
              <>
                <span className="lw-word" aria-hidden="true">{current}{have ? <span className="text-xs tracking-normal"> Already in</span> : null}</span>
                <Button
                  type="button"
                  aria-label="Submit"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={release}
                  disabled={done || current.length < 3}
                  data-wa-btn="gold"
                  className="lw-submit h-12 w-12 rounded-full p-0"
                >
                  <Check className="h-6 w-6" />
                </Button>
                <Button type="button" variant="outline" data-wa-btn="navy" className="lw-clear h-11 w-11 p-0" title="Clear letters" aria-label="Clear letters" data-lw-clear="" onPointerDown={(e) => e.stopPropagation()} onClick={clear}><X className="h-5 w-5" /></Button>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The Word overhaul's reveal (wheelRev 5+): the crossword large, the words you found gold and the letters of the words
 * you missed dimmed in red; the bonus jar as it filled; the numbers the score is made of: words found, bonus words and
 * misses (the first five free).
 */
function RevealOverhaul({ puzzle, myAnswer, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "letterwheel") return null;
  const words = puzzle.words ?? [];
  const play = usesWordPlay(puzzle);
  const traces = lwDecodeLog(myAnswer ?? "");
  const v = lwGrade(words, puzzle.slots, puzzle.cols, play ? replayRoundabout(puzzle, traces, () => true).filled.filter((w): w is string => !!w) : traces.filter((t) => words.includes(t)));
  const got = new Set(v.slots);
  const mine = letterMap(puzzle.cols, puzzle.slots, words.map((w, i) => (got.has(i) ? w : undefined)));
  const all = letterMap(puzzle.cols, puzzle.slots, words);
  const missed = new Map([...all].filter(([c]) => !mine.has(c)));
  const num = (k: string) => (typeof myExtra?.[k] === "number" ? (myExtra[k] as number) : Number(myExtra?.[k] ?? 0));
  const misses = num("misses");
  const bonusWords = num("bonusWords");
  // G2 (21 Nov 2026): the cell from the stage's width (was a fixed 340 × 300 px budget); a tall crossword is fitted to the
  // stage's height by the reveal (useRevealFit).
  // The answer stands the way the board was played.
  const turned = play && standsUp(puzzle.cols, puzzle.rows);
  const across = turned ? puzzle.rows : puzzle.cols;
  const px = stageCell(across, 0, 44);
  return (
    <div data-word-reveal="letterwheel" data-wr-version="overhaul" className="wr">
      <RevealNumbers
        items={[
          { id: "words", label: "Words found", value: `${v.slots.length}/${words.length}`, tone: v.slots.length === words.length ? "gold" : undefined },
          ...(play
            ? [{ id: "missing", label: "Still to find", value: words.length - v.slots.length }, { id: "misses", label: "Invalid words", value: misses, ...(misses > 0 ? { tone: "warn" as const } : {}) }]
            : [
                { id: "bonus", label: "Bonus words", value: bonusWords, tone: bonusWords > 0 ? ("gold" as const) : undefined },
                { id: "misses", label: `Misses (${lwFreeMissesOf(puzzle)} free)`, value: misses, tone: misses > lwFreeMissesOf(puzzle) ? ("warn" as const) : undefined },
              ]),
        ]}
      />
      {play ? (
        <div className="rb-plate" data-look-sky="roundabout">
          <div style={{ width: `calc(${px} * ${across})`, maxWidth: "100%", aspectRatio: `${across} / ${turned ? puzzle.cols : puzzle.rows}`, containerType: "size" }}>
            <RoundaboutBoard cols={puzzle.cols} rows={puzzle.rows} slots={puzzle.slots} letters={mine} missed={missed} square sideways={turned} />
          </div>
        </div>
      ) : (
        <div style={{ width: `calc(${px} * ${puzzle.cols})`, height: `calc(${px} * ${puzzle.rows})` }}>
          <Crossword cols={puzzle.cols} rows={puzzle.rows} slots={puzzle.slots} letters={mine} missed={missed} cellPx={px} art />
        </div>
      )}
      <div className="flex items-center gap-3">
        {play ? null : <BonusJar drops={Math.min(num("jarDrops"), num("jarSize") || 1)} size={num("jarSize") || 1} words={bonusWords} />}
        <RevealKey items={[{ tone: play ? "teal" : "gold", label: "Found" }, { tone: "dim", label: "Missed" }]} />
      </div>
    </div>
  );
}

/**
 * Stage 12's shared finish: crossword words found ("5 of 8 words"), the reveal's own count. Without the words (the
 * public half at the buzzer) no trace can be judged, so it counts the different words tried.
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "letterwheel") return null;
  const traces = lwUsesLog(puzzle) ? lwDecodeLog(answer ?? "") : lwDecode(answer ?? "");
  const words = puzzle.words;
  if (!words?.length) return count(new Set(traces).size, null, "words tried", { one: "word tried" });
  const got = usesWordPlay(puzzle) ? replayRoundabout(puzzle, traces, () => true).filled.filter((w): w is string => !!w) : traces.filter((t) => words.includes(t));
  const v = lwGrade(words, puzzle.slots, puzzle.cols, got);
  return count(v.slots.length, words.length, "words");
}

function Reveal(props: PuzzleRevealProps) {
  if (overhaulReveal(props.puzzle)) return <RevealOverhaul {...props} />;
  return <RevealOlder {...props} />;
}

function RevealOlder({ timeLimitMs, puzzle, myAnswer, myMsRemaining, myExtra }: PuzzleRevealProps) {
  if (puzzle.type !== "letterwheel") return null;
  const words = puzzle.words ?? [];
  // wheelRev 1: the answer is the attempt log; its slot words are the ones the server counted.
  const logged = lwUsesLog(puzzle);
  const v = lwGrade(words, puzzle.slots, puzzle.cols, logged ? lwDecodeLog(myAnswer ?? "").filter((t) => words.includes(t)) : lwDecode(myAnswer ?? ""));
  const storedMisses = logged ? Number(myExtra?.["misses"] ?? 0) : 0;
  const got = new Set(v.slots);
  const mine = letterMap(puzzle.cols, puzzle.slots, words.map((w, i) => (got.has(i) ? w : undefined)));
  const all = letterMap(puzzle.cols, puzzle.slots, words);
  const missed = new Map([...all].filter(([c]) => !mine.has(c)));
  const complete = v.totalCells > 0 && v.cells >= v.totalCells;
  const elapsed = Math.max(0, timeLimitMs - (myMsRemaining ?? 0));
  // As large as one 375×667 screen allows: up to 300px wide, 250px tall, 34px cells.
  const px = Math.floor(Math.min(300 / puzzle.cols, 250 / puzzle.rows, 34));
  return (
    <div data-word-reveal="letterwheel" className="flex w-full flex-col items-center gap-2">
      <div style={{ width: px * puzzle.cols, height: px * puzzle.rows }}>
        <Crossword cols={puzzle.cols} rows={puzzle.rows} slots={puzzle.slots} letters={mine} missed={missed} cellPx={px} art={usesWordOverhaul(puzzle, "letterwheel")} />
      </div>
      <p className="font-mono text-base text-primary">
        {complete
          ? `${words.length} / ${words.length} · ${(elapsed / 1000).toFixed(1)}s`
          : `${v.slots.length} / ${words.length} words`}
      </p>
      {storedMisses > 0 ? (
        <p data-lw-reveal-misses={storedMisses} className="font-mono text-xs text-muted-foreground">
          {storedMisses} miss{storedMisses === 1 ? "" : "es"} · {lwFreeMissesOf(puzzle)} free
        </p>
      ) : null}
      {lwUsesJar(puzzle) && myExtra?.["jarSize"] !== undefined ? (
        <p data-lw-reveal-jar={Number(myExtra["bonusWords"] ?? 0)} className="font-mono text-xs text-muted-foreground">
          Bonus jar: {Number(myExtra["bonusWords"] ?? 0)} word{Number(myExtra["bonusWords"] ?? 0) === 1 ? "" : "s"} · {Math.min(Number(myExtra["jarDrops"] ?? 0), Number(myExtra["jarSize"]))} / {Number(myExtra["jarSize"])}
        </p>
      ) : null}
    </div>
  );
}

export const letterWheelPuzzle: PuzzleDefinition = {
  key: "letterwheel",
  name: gameDisplayName("letterwheel"),
  category: "word",
  timeLimitMs: LETTERWHEEL_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({
      type: "letterwheel",
      cols: 4,
      rows: 3,
      letters: "TEAR",
      slots: EX_SLOTS,
    }) satisfies LetterWheelPuzzleData,
  check: (answer, puzzle) => {
    if (puzzle.type !== "letterwheel") return false;
    const v = lwGrade(puzzle.words ?? [], puzzle.slots, puzzle.cols, lwDecode(answer));
    return v.totalCells > 0 && v.cells >= v.totalCells;
  },
  revealHeading: "The crossword",
  IntroExample,
  Stage: memo(Stage, sameLockedBoard),
  Reveal,
  achieved,
  // Every slot filled is the win (the stored verdict); outcomes.data.ts.
  roundEnd: puzzleRoundEnd({ finishMs: { win: 3900, loss: 3400 }, Box: LetterHub, boxParts: ["Finish", "Progress", "Speed", "Accuracy"], line: slotLine }),
};
// Game review fix (15 Nov 2026): the stage plays each check's one sound itself (letterWheelVerdictSound).
(letterWheelPuzzle.Stage as { silentWordChecks?: boolean }).silentWordChecks = true;
