import { FitText } from "@/components/app/FitText";
import { useGameKeys } from "@/lib/desktop";
import { useGameColumnLayout } from "@/components/puzzles/gameColumn";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { AcceptedWordChip } from "./AcceptedWordChip";
import { HudPills, type HudPillItem } from "./HudPills";
import { WordsmithRing } from "./WordsmithRing";
import { toggleWordsmithTile } from "./wordInput";
import { Shuffle } from "lucide-react";
import { shuffleLetterOrder } from "./letterShuffle";
import { playFinish, useWordFinish, wordCue, WORD_FINISH_SCORE, type FinishStep } from "./wordFinish";
import { FinishWordWall, useFamilyFinish } from "./familyFinish";
import { comboWindow, effectCue, flyFrom, stagger, stepCue, wordFx } from "./wordFx";
import { cueHasFile } from "@/lib/sound";
import { scoreWordsmith, WORDSMITH_REV_DEPTH, WORDSMITH_V3_PANGRAM_BONUS } from "@/lib/duel/scoring";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { rightMoveFlash } from "@/lib/fx/gameToolkit";
import { useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { frameFinishes, useWordBoardFinish } from "./wordBoardFinish";
import { nucleusAfter, WORDSMITH_REV_CHARGE } from "@/lib/duel/wordRedesign";
import "@/polish-layout/batch-w-wordsmith.css";
import "@/polish-layout/polish-nov3-word.css";
import "@/polish-word/nucleus.css";

/** The pangram moment (wordsmithRev 3): the shared moment-card sting, not a completion cue (docs/sound-cues/word.md lists those). */
const PANGRAM_CUE = "shared.momentcard";
/** The Word overhaul's effects (stage 2): a valid word's note rises with its length, 4 letters low to 9+ high. */
const WORD_CUES = ["wordsmith.word4", "wordsmith.word5", "wordsmith.word6", "wordsmith.word7", "wordsmith.word8", "wordsmith.word9"] as const;

import {
  wordsmithFullAt,
  wordsmithMinLength,
  WORDSMITH_CENTRE_INDEX,
  WORDSMITH_TIME_MS,
  type WordsmithPuzzleData,
} from "@/lib/duel/types";
import type { CheckWord } from "@/puzzles/types";

import { useGoalProgress } from "@/components/duel/GameFrame";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { lookFinish } from "@/puzzles/looks/kit";
import { bankedStuck, NucleusLook } from "@/puzzles/looks/nucleus";
import { usesWordPlay } from "@/lib/duel/wordPlay/stamps";
import { nucleusPrice, runNucleus } from "@/lib/duel/wordPlay/nucleus";

/** How long Nucleus' word wall stays over the ring (inside the beat's 2.6 s finish hold). */
const WORDSMITH_WALL_MS = 1800;

interface WordsmithPuzzleProps {
  puzzle: WordsmithPuzzleData;
  phaseStartedAt: number;
  now: number;
  locked: boolean;
  onSubmit: (answer: string) => void;
  /** The answer as it stands, for the room's time-out (a reveal that arrives before this stage locks in). */
  onDraftAnswer?: ((answer: string) => void) | undefined;
  checkWord?: CheckWord;
  /** The room round's stage-state key (stageState.ts): the found words survive a re-render and, in a room, a reload. */
  stateKey?: string;
}

interface Found {
  word: string;
  points: number;
  /** wordsmithRev 5 (the Word overhaul): an obscure valid word, scored quietly, outside the board's counted words. */
  bonus?: boolean;
}

export function WordsmithPuzzle({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  checkWord,
  stateKey = "wordsmith",
}: WordsmithPuzzleProps) {
  const column = useGameColumnLayout();
  const letters = puzzle.letters;
  const [order, setOrder] = useShownState(stateKey, "order", () => letters.map((_, i) => i));
  const [selectedTiles, setSelectedTiles] = useShownState<number[]>(stateKey, "selectedTiles", []);
  const [found, setFound] = useStageState<Found[]>(stateKey, "wordsmithFound", () => []);
  const [message, setMessage] = useShownState<string | null>(stateKey, "message", null);
  const [acceptedWord, setAcceptedWord] = useShownState<string | null>(stateKey, "acceptedWord", null);
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  /** The server has the last word; `ahead` once a letter of the next has been tapped, which the answer then leaves alone. */
  const checking = useRef(false);
  const ahead = useRef(false);
  const [listOpen, setListOpen] = useState(false);
  const [runEnded, setRunEnded] = useState(false);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const wordBoxRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef<number[]>([]);
  const submitted = useRef(false);
  const closed = useRef(locked);
  closed.current = locked || submitted.current;
  useEffect(() => {
    closed.current = locked || submitted.current;
    return () => { closed.current = true; };
  }, [locked]);
  const foundRef = useRef<Found[]>([]);
  foundRef.current = found;
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const wordTimes = useRef<number[]>([]);

  selectedRef.current = selectedTiles;
  const word = selectedTiles.map((index) => letters[index] ?? "").join("");
  const points = found.reduce((sum, entry) => sum + entry.points, 0);
  // wordsmithRev 5: the counter counts the board's everyday words; obscure ones are bonus words (scored the same).
  const counted = found.filter((entry) => !entry.bonus).length;
  const bonusFinds = found.length - counted;
  // Word depth (wordsmithRev 3): the pangram badge, the phone's display of a public rule (the server scores it).
  const pangramRule = (puzzle.wordsmithRev ?? 0) >= WORDSMITH_REV_DEPTH;
  const pangramFound = found.some((entry) => entry.word.length >= letters.length);
  // The Word redesign's Charge (wordsmithRev 7): the outer letters' charges, replayed from the words in the order played
  // (found is newest first). The server replays the same list with the same rule (wordRedesign.ts nucleusSpend).
  const chargeOn = (puzzle.wordsmithRev ?? 0) >= WORDSMITH_REV_CHARGE;
  // Clock ticks change the deadline display, not the submitted words. Keep
  // the replay and the orbit stable until the player actually changes them.
  const played = useMemo(() => (chargeOn ? [...found].reverse() : found).map((entry) => entry.word), [found, chargeOn]);
  const charge = useMemo(() => chargeOn ? nucleusAfter(letters, played) : null, [chargeOn, letters, played]);
  const playedRef = useRef<string[]>(played);
  // wordsmithRev 8 (wordPlay/nucleus.ts): a target that ends the run, and the outer uses paid on the way.
  const play = usesWordPlay(puzzle, "wordsmith");
  const run = useMemo(() => play ? runNucleus(puzzle, played) : null, [play, puzzle, played]);
  const price = play && charge && word.length >= wordsmithMinLength(puzzle) && word.includes(letters[WORDSMITH_CENTRE_INDEX] ?? "") ? nucleusPrice(puzzle, charge, word) : null;
  // Nothing on the ring can still be made (the live check says so): the run may be banked.
  const [stuck, setStuck] = useStageState<boolean>(stateKey, "wordsmithStuck", () => false);
  playedRef.current = played;

  // wordsmithRev 7: the words in the order played, as the server replays the charges.
  const runAnswer = useCallback(() => (chargeOn ? [...foundRef.current].reverse() : foundRef.current).map((entry) => entry.word).join(","), [chargeOn]);
  const lockIn = useCallback(() => {
    if (submitted.current) return;
    closed.current = submitted.current = true;
    setRunEnded(true);
    onSubmit(runAnswer());
  }, [onSubmit, runAnswer]);

  // Every change goes to the room as a draft, so a reveal that arrives before this stage locks in
  // (a backgrounded phone, a stalled clock) still sends the answer as it stands, never "".
  useEffect(() => {
    onDraftAnswer?.((chargeOn ? [...found].reverse() : found).map((entry) => entry.word).join(","));
  }, [found, onDraftAnswer, chargeOn]);

  // A run worth 120+ on this phone's count: the atom spins up, outer tiles orbiting the centre (display only).
  const ownFinish = runEnded && (run ? run.reached : scoreWordsmith(points, puzzle.wordsmithRev, found.some((entry) => entry.word.length >= puzzle.letters.length), wordsmithFullAt(puzzle)) >= WORD_FINISH_SCORE);
  useWordFinish(ownFinish, () => {
    // The redesign (14 Dec 2026): on the puzzle frame the board's own finish plays instead (useWordBoardFinish below).
    if (frameFinishes()) return;
    wordCue("wordsmith.finish");
    const ring = ringRef.current?.querySelector(".wordsmith-ring");
    const spin = "cubic-bezier(.5,0,.2,1)";
    const steps: FinishStep[] = [
      { el: ring, keyframes: [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], delay: 0, duration: 1100, easing: spin },
      {
        el: ring?.querySelector(".wordsmith-ring-centre"),
        keyframes: [{ filter: "none" }, { filter: "drop-shadow(0 0 10px var(--primary)) brightness(1.2)", offset: 0.5 }, { filter: "none" }],
        delay: 0,
        duration: 1100,
      },
    ];
    ring?.querySelectorAll(".wordsmith-ring-letter").forEach((el) =>
      steps.push({ el, keyframes: [{ transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" }], delay: 0, duration: 1100, easing: spin }),
    );
    return playFinish(steps);
  });

  // Stage 12's family finish (F1): every run that found a word ends on the word wall over the ring, the count big, the
  // words dropping in longest first, the best on gold, a word using every tile stamped EVERY TILE (display only).
  // Joe's rule (5 Dec 2026): a 120+ run keeps its own spin and the beat, untouched; the wall fills the other runs.
  const wall = useFamilyFinish(runEnded && !ownFinish && found.length > 0, "wordsmith", WORDSMITH_WALL_MS);

  // The stage and the draft fallback use the same deadline.
  useEffect(() => {
    if (locked) return;
    // Levels (the Word overhaul, stage 3): a level's own clock rides on the puzzle; Normal's is WORDSMITH_TIME_MS.
    const remaining = phaseStartedAt + (puzzle.timeLimitMs ?? WORDSMITH_TIME_MS) - now;
    if (remaining <= 0) lockIn();
  }, [locked, now, phaseStartedAt, lockIn, puzzle.timeLimitMs]);

  const trySubmit = async (indices = selectedRef.current) => {
    if (closed.current || checking.current) return;
    const candidate = indices.map((index) => letters[index] ?? "").join("").trim().toUpperCase();
    if (candidate.length < wordsmithMinLength(puzzle)) {
      setMessage(`${wordsmithMinLength(puzzle)} letters or more`);
      setShake((n) => n + 1);
      wordFx("wrong", null, "wordsmith.invalid");
      return;
    }
    if (!checkWord) return;
    checking.current = true;
    ahead.current = false;
    setBusy(true);
    const before = charge;
    const verdict = await checkWord(candidate, playedRef.current).catch(() => null);
    if (closed.current) return;
    checking.current = false;
    setBusy(false);
    if (!verdict) {
      setMessage("Try again");
      return;
    }
    if (verdict.valid) {
      const next: Found[] = [{ word: verdict.word, points: verdict.points, ...(verdict.bonus ? { bonus: true } : {}) }, ...foundRef.current];
      foundRef.current = next;
      setFound(next);
      if (play && verdict.stuck) setStuck(true);
      if (!ahead.current) {
        selectedRef.current = [];
        setSelectedTiles([]);
      }
      setMessage(null);
      setAcceptedWord(verdict.bonus ? `Bonus · ${verdict.word}` : verdict.word);
      rightMoveFlash(wordBoxRef.current);
      if (chargeOn && before) {
        // Charge: the discs this word ran dry go dark with a soft thud; the first every-tile word recharges the ring.
        const after = nucleusAfter(letters, [...playedRef.current, verdict.word]);
        const ring = ringRef.current;
        if (!before.recharged && after.recharged) {
          // Every disc pops back to full, one after another round the ring (never the kit's "match": it fades its target).
          effectCue("wordsmith.recharge");
          stagger(letters.length, 45, (i) => wordFx("tap", ring?.querySelector(`[data-wordsmith-tile="${i}"] .wordsmith-ring-letter`), null));
        } else {
          after.charges.forEach((left, i) => {
            if (left === 0 && (before.charges[i] ?? 0) > 0) wordFx("drop", ring?.querySelector(`[data-wordsmith-tile="${i}"] .wordsmith-ring-letter`), "wordsmith.dark");
          });
        }
      }
      // Stage 2 effects: the word lifts from the strip and flies to the list (the HUD's chip), its note rising with
      // its length; three words inside 10 s is a combo on the counter; the pangram spins the ring once in gold.
      const from = wordBoxRef.current?.getBoundingClientRect();
      requestAnimationFrame(() => flyFrom(wordBoxRef.current?.parentElement?.querySelector(".accepted-word-chip"), from));
      effectCue(stepCue(WORD_CUES, verdict.word.length - 4));
      const streak = comboWindow(wordTimes.current, Date.now());
      if (streak >= 3) wordFx("combo", counterRef.current, "wordsmith.combo", { count: streak - 1 });
      if (pangramRule && verdict.word.length >= letters.length && !pangramFound) {
        // Joe (15 Nov 2026): the pangram's own recording replaces the shared moment-card sting once it is in; never both.
        if (cueHasFile("wordsmith.pangram")) effectCue("wordsmith.pangram");
        else {
          effectCue(PANGRAM_CUE);
          effectCue("wordsmith.pangram");
        }
        // Orbit the discs and their charge dots together. Rotating the entire square makes
        // its measured corners push the frame counter off compact screens mid-spin.
        const ring = ringRef.current?.querySelector(".wordsmith-ring");
        if (ring && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          ring.querySelectorAll<HTMLElement>("[data-wordsmith-tile], [data-ws-pips]").forEach((el) => {
            const x = parseFloat(el.style.left) - 50;
            const y = parseFloat(el.style.top) - 50;
            if ((x === 0 && y === 0) || el.dataset["wsPips"] === "centre") return;
            const orbit = Array.from({ length: 49 }, (_, i) => {
              const angle = i * Math.PI / 24;
              const dx = x * (Math.cos(angle) - 1) - y * Math.sin(angle);
              const dy = x * Math.sin(angle) + y * (Math.cos(angle) - 1);
              return { translate: `${dx}cqw ${dy}cqw` };
            });
            el.animate(orbit, { duration: 900, easing: "cubic-bezier(.5,0,.2,1)" });
          });
        }
      }
    } else {
      // The next word's letters are not covered by the last one's refusal: the shake and its sound say it.
      if (!ahead.current) setMessage(play && verdict.reason === "Already found" ? "Already banked" : (verdict.reason ?? "Not a word"));
      setShake((n) => n + 1);
      if (verdict.reason === "Out of charge") wordFx("wrong", null, "wordsmith.empty");
      else wordFx("wrong", null, "wordsmith.invalid");
    }
  };

  const tapTile = useCallback((index: number) => {
    if (closed.current) return;
    // While the last word is being checked, a letter starts the next one.
    if (checking.current && !ahead.current) {
      ahead.current = true;
      selectedRef.current = [];
    }
    // A dark disc can still complete a free every-tile word. The live check enforces ordinary spending.
    setMessage(null);
    const adding = !selectedRef.current.includes(index);
    selectedRef.current = toggleWordsmithTile(selectedRef.current, index);
    setSelectedTiles(selectedRef.current);
    // Stage 2: a letter rises out of the ring with a soft key click (the letter, never the disc's hit area).
    if (adding) wordFx("tap", ringRef.current?.querySelector(`[data-wordsmith-tile="${index}"] .wordsmith-ring-letter`), "wordsmith.letter");
  }, []);

  // Desktop keys: typing a letter prefers the fullest unused matching tile, Backspace taps the last tile again
  // (taking it off), Esc clears, Enter enters the word.
  useGameKeys((kind, key, event) => {
    if (/^[a-z]$/.test(key)) {
      if (kind === "down" && !closed.current) {
        const letter = key.toUpperCase();
        // Match nucleusTilesFor: centre first, then fullest, with stable index ties.
        const taken = checking.current && !ahead.current ? [] : selectedRef.current;
        const available = (i: number) => !charge ? 0 : i === WORDSMITH_CENTRE_INDEX ? Infinity : charge.charges[i] ?? 0;
        const index = letters.map((_, i) => i)
          .filter((i) => letters[i]?.toUpperCase() === letter && !taken.includes(i))
          .sort((a, b) => available(b) - available(a))[0] ?? -1;
        if (index >= 0) tapTile(index);
      }
      return true;
    }
    if (key === "Backspace") {
      const last = selectedRef.current[selectedRef.current.length - 1];
      if (kind === "down" && last !== undefined && (!checking.current || ahead.current)) tapTile(last);
      return true;
    }
    if (key === "Escape") {
      if (kind === "down" && !closed.current && !busy) {
        selectedRef.current = [];
        setSelectedTiles([]);
        setMessage(null);
      }
      return true;
    }
    if (key === "Enter") {
      if (kind === "down" && !event.repeat && selectedRef.current.length > 0) void trySubmit();
      return true;
    }
    return false;
  });

  // wordsmithRev 8: the target ends the run at once.
  useEffect(() => {
    if (run?.reached && !locked) lockIn();
  }, [run?.reached, locked, lockIn]);

  // The redesign (14 Dec 2026): the words found as the frame's one big figure.
  // The figure row (Joe's Word gallery, round 3): words found of the board's words at the left; Recharge (Charge only)
  // and Points as pills on the right, so the HUD row above the ring is gone while the frame shows it.
  const figureShown = usePuzzleFrameOn();
  // wordsmithRev 8's look (Dec 2026) says it on the board: the target left to reach, and the beads.
  useGoalProgress(run ? { done: run.value, total: puzzle.target ?? 0, text: `${run.value} of ${puzzle.target ?? 0} points` } : null);
  const fin = lookFinish(useRoundEnd("wordsmith"));
  useFrameFigure(run ? null : {
    layout: "row",
    value: counted,
    ...(typeof puzzle.wordCount === "number" ? { of: puzzle.wordCount } : {}),
    unit: "words",
    side: [
      ...(charge ? [{ label: "Recharge", value: charge.recharged ? "used" : 1, tone: "gold" as const }] : []),
      { label: "Points", value: points, tone: "gold" as const },
    ],
  });
  // The board's own finishes: a win lights the longest words' discs one word at a time; at the buzzer the discs still
  // holding charge (what was left to spend) are marked. Display only.
  const discsOf = (word: string) => {
    const ring = ringRef.current;
    const left = letters.map((_, i) => i);
    return [...word].map((ch) => {
      const at = left.findIndex((i) => (letters[i] ?? "").toUpperCase() === ch);
      if (at < 0) return null;
      const [i] = left.splice(at, 1);
      return ring?.querySelector(`[data-wordsmith-tile="${i}"] .wordsmith-ring-letter`) ?? null;
    });
  };
  useWordBoardFinish({
    win: () => [...foundRef.current].sort((a, b) => b.word.length - a.word.length).slice(0, 6).map((entry) => discsOf(entry.word)),
    loss: () => {
      const ring = ringRef.current;
      const live = chargeOn ? nucleusAfter(letters, playedRef.current).charges : letters.map(() => 1);
      return letters.map((_, i) => i).filter((i) => i !== WORDSMITH_CENTRE_INDEX && (live[i] ?? 0) > 0).map((i) => [ring?.querySelector(`[data-wordsmith-tile="${i}"] .wordsmith-ring-letter`) ?? null]);
    },
  });

  // Batch W live summary (display only): what the status line shows when no message is up.
  const longest = found.reduce((best, entry) => Math.max(best, entry.word.length), 0);
  // Puzzle polish (3 Nov 2026): the summary as separate pills, never one line with dots in it.
  const summary: Array<HudPillItem | null> = word
    ? [
        { id: "letters", label: word.length === 1 ? "Letter" : "Letters", value: word.length },
        word.length < wordsmithMinLength(puzzle) ? { id: "needed", label: "Need", value: wordsmithMinLength(puzzle), tone: "gold" } : null,
      ]
    : found.length > 0
      ? [
          { id: "words", label: found.length === 1 ? "Word" : "Words", value: found.length },
          { id: "longest", label: "Longest", value: longest, tone: "gold" },
        ]
      : [];

  if (run) {
    const last = played.at(-1) ?? "";
    const pool = letters.map((_, i) => i).filter((i) => i !== WORDSMITH_CENTRE_INDEX);
    const lastTiles: number[] = [];
    let centreUsed = false;
    for (const ch of last) {
      if (!centreUsed && ch === (letters[WORDSMITH_CENTRE_INDEX] ?? "").toUpperCase()) {
        centreUsed = true;
        continue;
      }
      const k = pool.findIndex((i) => (letters[i] ?? "").toUpperCase() === ch);
      if (k >= 0) lastTiles.push(...pool.splice(k, 1));
    }
    return (
      <NucleusLook
        wordsPlayed={found.length}
        ring={ringRef} wordBox={wordBoxRef} letters={letters} order={order} selected={selectedTiles} charges={run.state.charges} refilled={run.state.recharged}
        target={puzzle.target ?? 0} value={run.value} word={word} price={price} banked={found.some((entry) => entry.word === word)}
        message={message} shake={shake} words={run.words} locked={locked || runEnded} busy={busy} stuck={stuck}
        onTap={tapTile}
        onShuffle={() => {
          setOrder((current) => shuffleLetterOrder(current, WORDSMITH_CENTRE_INDEX));
          wordFx("slide", null, "wordsmith.shuffle");
        }}
        onClear={() => {
          selectedRef.current = [];
          setSelectedTiles([]);
          setMessage(null);
        }}
        onBank={() => { bankedStuck.answer = runAnswer(); lockIn(); }} onEnter={() => void trySubmit()} lastTiles={lastTiles} fin={fin}
      />
    );
  }

  return (
    <div data-stage-column="2" data-word-polish="wordsmith" data-ws-row={figureShown ? "" : undefined} className="flex min-h-0 flex-1 flex-col gap-2">
      <div data-ws-hud="" className="relative flex items-center justify-between font-mono text-xs uppercase tracking-widest text-muted-foreground">
        <span>
          points <span className="text-primary">{points}</span>
          {charge ? (
            <span data-ws-recharge={charge.recharged ? "used" : "ready"} className="ml-3">
              recharge <span className="text-primary">{charge.recharged ? "used" : "1"}</span>
            </span>
          ) : null}
        </span>
        {/* The accepted word shows in the HUD's empty middle, never over the board. */}
        <div className="word-moment-float inset-y-0 flex items-center" style={{ left: "28%", right: "28%" }}>
          {!figureShown && <AcceptedWordChip word={acceptedWord} hidden={listOpen} />}
        </div>
        <button
          type="button"
          onClick={() => setListOpen((open) => !open)}
          aria-expanded={listOpen}
          className="press rounded-full border border-border bg-card px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-foreground"
        >
          {/* The combo plays on this label, never on the button's own box (the kit's rule). */}
          <span ref={counterRef} className="inline-block">{figureShown ? "Words" : `Words ${counted} / ${puzzle.wordCount ?? "?"}`}</span>
        </button>
        {listOpen && (
          <>
            <div className="fixed inset-0 z-20" onPointerDown={() => setListOpen(false)} aria-hidden />
            <div className="absolute right-0 top-full z-30 mt-2 max-h-72 w-60 overflow-y-auto rounded-xl border border-border bg-card p-3 shadow-lg">
              <p className="mb-2 text-[11px] text-muted-foreground">
                {counted} of {puzzle.wordCount ?? "?"} words{bonusFinds > 0 ? ` · ${bonusFinds} bonus` : ""}
              </p>
              {found.length === 0 ? (
                <p className="text-sm normal-case tracking-normal text-muted-foreground">No words yet.</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {[...found]
                    .sort((a, b) => b.word.length - a.word.length || a.word.localeCompare(b.word))
                    .map((entry) => (
                      <li key={entry.word} className="flex justify-between text-sm text-foreground">
                        <span>{entry.word}{entry.bonus ? <span className="ml-1 text-[11px] text-muted-foreground">bonus</span> : null}</span>
                        <span className="text-primary">{entry.points}</span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>

      <div data-game-arena="word" data-word-first="" className="relative flex min-h-0 flex-1 flex-col items-center">
        {pangramRule && !play && !figureShown ? (
          // Its own reserved row above the ring (3 Nov 2026: laid over the corner it overlapped the plate), the same
          // fixed size open or found, so nothing moves when it lights.
          <div data-pangram-badge={pangramFound ? "found" : "open"} aria-label={pangramFound ? `Pangram found, plus ${WORDSMITH_V3_PANGRAM_BONUS}` : `Pangram: the word using every tile adds ${WORDSMITH_V3_PANGRAM_BONUS}`}
            className="pointer-events-none z-10 mb-1 flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 font-mono text-[11px] font-bold uppercase tracking-widest">
            <span>Pangram</span>
            <span className="tabular-nums">+{WORDSMITH_V3_PANGRAM_BONUS}</span>
          </div>
        ) : null}
        <div className="word-confirmation-board-space word-board-centre">
          <div ref={ringRef} className="word-confirmation-board">
            <WordsmithRing letters={letters} order={order} selected={selectedTiles} disabled={locked || runEnded} onTap={tapTile} {...(charge ? { charges: charge.charges } : {})} />
          </div>
          {wall && !figureShown ? (
            <FinishWordWall
              count={`${found.length} ${found.length === 1 ? "word" : "words"}`}
              words={found.map((entry) => ({ word: entry.word, everyTile: entry.word.length >= letters.length }))}
              stamp="Every tile"
            />
          ) : null}
        </div>
      </div>
      <div key={shake} ref={wordBoxRef} aria-live="polite" aria-label="Current word" data-bw-well={word ? undefined : ""}
        data-game-controls="input" data-word-controls-first="" className={`${play ? "relative " : ""}${price && !message ? "pb-4 " : ""}flex h-11 shrink-0 items-center justify-center rounded-lg border bg-card px-2 text-center font-mono text-xl uppercase text-foreground ${message ? "border-warn animate-shake" : "border-border"}`}>
        {figureShown && !wall && (
          <div className="word-moment-float inset-0 flex items-center">
            <AcceptedWordChip word={acceptedWord} hidden={!!word || !!message} />
          </div>
        )}
        {figureShown && wall ? (
          <FitText as="span" className="min-w-0 text-primary">
            {found.find((entry) => entry.word.length === longest)?.word}
          </FitText>
        ) : figureShown && message ? (
          <span data-ws-message="" className="text-warn">
            {message}
          </span>
        ) : (
          word || " "
        )}
        {/* wordsmithRev 8: the word's worth and the outer uses it would spend, before Enter. */}
        {price && !message ? (
          <span data-ws-price="" className={`absolute inset-x-0 bottom-0.5 text-center font-sans text-xs font-semibold normal-case ${price.uses === null ? "text-warn" : "text-primary"}`}>
            {found.some((entry) => entry.word === word) ? "Banked" : `+${price.value} · ${price.free ? "free" : price.uses === null ? "letter out" : `${price.uses} uses`}`}
          </span>
        ) : null}
      </div>
      {figureShown ? null : message ? (
        <FitText as="p" data-game-controls="status" data-live-summary="wordsmith" className="h-6 shrink-0 text-center font-mono text-xs leading-6 text-warn">{message}</FitText>
      ) : (
        <div data-game-controls="status" data-live-summary="wordsmith" className="h-6 shrink-0">
          <HudPills testId="wordsmith" items={summary} />
        </div>
      )}

      <div data-game-controls="actions" className={`${column ? "" : "mt-auto "}grid shrink-0 grid-cols-[44px_1fr_1fr] gap-2`}>
        <Button type="button" variant="outline" data-wa-btn="navy" className="h-11 w-11 p-0" aria-label="Shuffle letters" title="Shuffle letters" disabled={locked || runEnded || busy} onClick={() => {
          setOrder(current => shuffleLetterOrder(current, WORDSMITH_CENTRE_INDEX));
          wordFx("slide", null, "wordsmith.shuffle");
        }}><Shuffle className="h-5 w-5" /></Button>
        {stuck && word.length === 0 ? (
          // wordsmithRev 8: nothing left to make, so the run can be banked before the buzzer.
          <Button type="button" variant="outline" onClick={lockIn} disabled={locked || runEnded || busy} data-wa-btn="navy" className="h-11">Bank</Button>
        ) : <Button type="button" variant="outline" onClick={() => {
          selectedRef.current = [];
          setSelectedTiles([]);
          setMessage(null);
        }} disabled={locked || runEnded || busy || word.length === 0} data-wa-btn="navy" className="h-11" >Clear</Button>}
        <Button type="button" onClick={() => void trySubmit()} disabled={locked || runEnded || busy || word.length === 0}
          data-wa-btn="gold" className="h-11">Enter</Button>
      </div>
    </div>
  );
}
