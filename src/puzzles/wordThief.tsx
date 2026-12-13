/**
 * Word Thief's stage, reveal and intro example (Dec 2026, thiefRev 1), the first half: written, unregistered. Nothing
 * imports this file until the second half adds Word Thief to the registry (see the PR body's list). It reads the
 * stored deal through the type guard `isWordThiefPuzzle`, so it needs no change to the PuzzleData union, and the
 * exports are shaped for PuzzleDefinition (`wordThiefPuzzleParts`).
 *
 * Letters arrive into the pool on the round clock (the stored feed). Tap pool letters to spell a word and Enter to
 * bank it; tap a banked word first to grow it (its letters join the build, and every one must be used). The phone
 * never decides whether a word counts: each Enter sends the whole move list to the server's live check (`checkMoves`;
 * the second half routes it to `checkThiefMoves`) and the bank, points and verdicts on screen are the server's answer.
 * Until it answers, a sent word shows as "checking" and its letters leave the pool. Typing works on a computer
 * (letters, Backspace, Enter, Escape).
 */
import { useEffect, useMemo, useRef, useState } from "react";

import { serverNow } from "@/lib/duel/clock";
import {
  THIEF_MAX_LEN,
  THIEF_MOVES_MAX,
  THIEF_VERDICT_TEXT,
  encodeThiefLog,
  isThiefView,
  thiefDealOf,
  thiefArrivalMs,
  thiefArrivedBy,
  thiefPoints,
  thiefPoolLetters,
  type ThiefMove,
  type ThiefView,
  type WordThiefPuzzleData,
} from "@/lib/duel/wordThief";
import { thiefScoreLine } from "@/lib/duel/standard/wordThiefRules";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { HudPills } from "@/components/puzzles/HudPills";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./wordThief.css";
import "@/polish-word/word-look.css";

export const WORD_THIEF_NAME = "Word Thief";

/** A picked tile: a pool letter (by its feed index) or a letter of the word being grown (by position). */
type Pick = { src: "pool"; index: number; letter: string } | { src: "word"; pos: number; letter: string };

/** The bank as it will stand if every sent but unanswered move counts (letters leave the pool at once). */
function hopefulBank(view: ThiefView | null, moves: readonly ThiefMove[], covered: number): { bank: string[]; pending: Set<number> } {
  const bank = [...(view?.bank ?? [])];
  const pending = new Set<number>();
  for (const m of moves.slice(covered)) {
    if (m.slot === null) {
      bank.push(m.word);
      pending.add(bank.length - 1);
    } else if (m.slot < bank.length) {
      bank[m.slot] = m.word;
      pending.add(m.slot);
    }
  }
  return { bank, pending };
}

function Tile({ letter, onTap, tone, fresh, testId }: { letter: string; onTap?: (() => void) | undefined; tone?: "gold" | "dim" | undefined; fresh?: boolean; testId: string }) {
  return (
    <button
      type="button"
      className="thief-tile"
      data-thief-tile={testId}
      data-wa="tile"
      {...(tone ? { "data-wa-tone": tone } : {})}
      {...(fresh ? { "data-fresh": "" } : {})}
      disabled={!onTap}
      onClick={onTap}
    >
      {letter}
    </button>
  );
}

function WordThiefStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, checkMoves }: PuzzleStageProps) {
  const deal = thiefDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.letters}` : "";
  const moves = useRef<ThiefMove[]>([]);
  const submitted = useRef("");
  const [, setMovesVersion] = useState(0);
  const [view, setView] = useState<{ view: ThiefView; covers: number } | null>(null);
  const [picked, setPicked] = useState<Pick[]>([]);
  const [growSlot, setGrowSlot] = useState<number | null>(null);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);

  useEffect(() => {
    moves.current = [];
    setMovesVersion((v) => v + 1);
    setView(null);
    setPicked([]);
    setGrowSlot(null);
  }, [key]);

  // A 10 Hz clock: letters arrive every couple of seconds, and the bar to the next one moves smoothly enough.
  useEffect(() => {
    const id = setInterval(() => setT(serverNow() - phaseStartedAt), 100);
    return () => clearInterval(id);
  }, [phaseStartedAt]);

  const limit = deal?.timeLimitMs ?? 0;
  const now = Math.min(t, limit);
  const over = !!deal && t >= limit;
  const covers = view?.covers ?? 0;
  const { bank, pending } = useMemo(() => hopefulBank(view?.view ?? null, moves.current, covers), [view, moves.current, covers]); // eslint-disable-line react-hooks/exhaustive-deps
  const pool = useMemo(() => (deal ? thiefPoolLetters(deal, bank, now) : []), [deal, bank, now]);

  const send = (finish: boolean) => {
    if (!deal || locked || submitted.current === key) return;
    const answer = encodeThiefLog(moves.current);
    if (finish) {
      submitted.current = key;
      onSubmit(answer);
    } else onDraftAnswer?.(answer);
  };

  // The buzzer: send the list once.
  useEffect(() => {
    if (over) send(true);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const word = picked.map((p) => p.letter).join("");
  const growing = growSlot !== null ? bank[growSlot] ?? null : null;
  const usedWord = picked.filter((p) => p.src === "word").length;
  const canEnter =
    !!deal && !locked && !over && word.length >= deal.minLen && word.length <= THIEF_MAX_LEN && (growing === null || (usedWord === growing.length && word.length > growing.length));

  const enter = () => {
    if (!deal || !canEnter || moves.current.length >= THIEF_MOVES_MAX) return;
    const last = moves.current[moves.current.length - 1]?.ms ?? 0;
    const mv: ThiefMove = { slot: growSlot, word, ms: Math.max(last, Math.round(serverNow() - phaseStartedAt)) };
    moves.current = [...moves.current, mv];
    const sent = moves.current.length;
    setMovesVersion((v) => v + 1);
    setPicked([]);
    setGrowSlot(null);
    send(false);
    const answer = encodeThiefLog(moves.current);
    void checkMoves?.(answer).then((res) => {
      const v = res as unknown;
      if (!isThiefView(v)) return;
      setView((cur) => (cur && cur.covers >= sent ? cur : { view: v, covers: sent }));
    });
  };

  const tapPool = (index: number, letter: string) => {
    if (locked || over || picked.length >= THIEF_MAX_LEN) return;
    if (picked.some((p) => p.src === "pool" && p.index === index)) return;
    setPicked((cur) => [...cur, { src: "pool", index, letter }]);
  };
  const tapWordLetter = (pos: number, letter: string) => {
    if (locked || over || picked.some((p) => p.src === "word" && p.pos === pos)) return;
    setPicked((cur) => [...cur, { src: "word", pos, letter }]);
  };
  const unpick = (i: number) => setPicked((cur) => cur.filter((_, j) => j !== i));
  const chooseGrow = (slot: number) => {
    if (locked || over || pending.has(slot)) return;
    setPicked([]);
    setGrowSlot((cur) => (cur === slot ? null : slot));
  };

  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        enter();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        setPicked((cur) => cur.slice(0, -1));
      } else if (e.key === "Escape") {
        setPicked([]);
        setGrowSlot(null);
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        const L = e.key.toUpperCase();
        if (growing) {
          const pos = [...growing].findIndex((c, i) => c === L && !picked.some((p) => p.src === "word" && p.pos === i));
          if (pos >= 0) return tapWordLetter(pos, L);
        }
        const tile = pool.find((x) => x.letter === L && !picked.some((p) => p.src === "pool" && p.index === x.index));
        if (tile) tapPool(tile.index, L);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (!deal) return null;

  const arrived = thiefArrivedBy(deal, now);
  const nextAt = arrived < deal.letters.length ? thiefArrivalMs(deal, arrived) : null;
  const prevAt = arrived > 0 ? thiefArrivalMs(deal, arrived - 1) : 0;
  const toNext = nextAt === null ? 1 : Math.max(0, Math.min(1, (now - prevAt) / Math.max(1, nextAt - prevAt)));
  const net = view?.view.net ?? 0;
  const reached = view?.view.reached ?? false;
  const lastVerdict = view ? view.view.verdicts[view.covers - 1] : undefined;
  const lastMove = view ? moves.current[view.covers - 1] : undefined;
  const line =
    pending.size > 0
      ? "Checking…"
      : lastVerdict === "ok" && lastMove
        ? `${lastMove.word} banked${lastMove.slot !== null ? " (grown)" : ""}`
        : lastVerdict
          ? THIEF_VERDICT_TEXT[lastVerdict]
          : growing
            ? `Grow ${growing}: use all its letters, plus pool letters`
            : "Spell a word from the pool";
  const tone = pending.size > 0 ? "none" : lastVerdict === "ok" ? "good" : lastVerdict ? "warn" : "none";
  const free = Math.max(0, deal.freeRejects - (view?.view.rejects ?? 0));

  return (
    <div className="thief-stage" data-thief-stage="" data-level={deal.level ?? "normal"} data-reached={reached ? "" : undefined}>
      <HudPills
        testId="thief"
        items={[
          { id: "points", label: "Points", value: `${net}/${deal.goal}`, tone: reached ? ("good" as const) : ("gold" as const) },
          { id: "words", label: "Words", value: bank.length },
          { id: "letters", label: "Letters", value: `${arrived}/${deal.letters.length}` },
          { id: "free", label: "Free tries", value: free, ...(free === 0 ? { tone: "warn" as const } : {}) },
        ]}
      />
      <div className="thief-bank" data-thief-bank="">
        {bank.length === 0 ? <p className="thief-empty">Your words land here. Tap one to grow it.</p> : null}
        {bank.map((w, slot) => (
          <button
            key={`${slot}:${w}`}
            type="button"
            className="thief-word"
            data-thief-word={w}
            data-selected={growSlot === slot ? "" : undefined}
            data-pending={pending.has(slot) ? "" : undefined}
            onClick={() => chooseGrow(slot)}
            disabled={locked || over || pending.has(slot)}
            aria-label={`${w}, ${thiefPoints(w)} points${growSlot === slot ? ", growing" : ""}`}
          >
            <span className="thief-word-letters">{w}</span>
            <span className="thief-word-points">{thiefPoints(w)}</span>
          </button>
        ))}
      </div>
      <div className="thief-build" data-thief-build="" aria-live="polite">
        {growing ? (
          <div className="thief-grow-rack" data-thief-grow={growing}>
            {[...growing].map((c, pos) => (
              <Tile key={pos} testId={`word-${pos}`} letter={c} tone={picked.some((p) => p.src === "word" && p.pos === pos) ? "dim" : "gold"} onTap={() => tapWordLetter(pos, c)} />
            ))}
          </div>
        ) : null}
        <div className="thief-build-row" data-thief-word-built={word}>
          {picked.length === 0 ? <span className="thief-build-hint">{growing ? "Spell the longer word" : "Tap letters"}</span> : null}
          {picked.map((p, i) => (
            <Tile key={i} testId={`built-${i}`} letter={p.letter} tone="gold" onTap={() => unpick(i)} />
          ))}
        </div>
      </div>
      <p className="thief-line" data-thief-line="" data-tone={tone}>
        {line}
      </p>
      <div className="thief-pool-wrap">
        <div className="thief-next" data-thief-next="" aria-hidden="true">
          <span style={{ transform: `scaleX(${toNext})` }} />
        </div>
        <div className="thief-pool" data-thief-pool="">
          {pool.map((x) => (
            <Tile
              key={x.index}
              testId={`pool-${x.index}`}
              letter={x.letter}
              fresh={x.index === arrived - 1 && now - prevAt < 600}
              {...(picked.some((p) => p.src === "pool" && p.index === x.index) ? { tone: "dim" as const } : {})}
              onTap={() => tapPool(x.index, x.letter)}
            />
          ))}
          {pool.length === 0 ? <span className="thief-build-hint">Letters arrive here</span> : null}
        </div>
      </div>
      <div className="thief-actions">
        <button type="button" data-wa-btn="navy" className="thief-btn" onClick={() => (setPicked([]), setGrowSlot(null))} disabled={picked.length === 0 && growSlot === null}>
          Clear
        </button>
        {reached ? (
          <button type="button" data-wa-btn="navy" className="thief-btn" data-thief-done="" onClick={() => send(true)} disabled={locked || over}>
            Done
          </button>
        ) : null}
        <button type="button" data-wa-btn="gold" className="thief-btn" data-thief-enter="" onClick={enter} disabled={!canEnter}>
          Enter
        </button>
      </div>
    </div>
  );
}

/** A fixed example for the round intro: a pool, and CAT growing into CART and then TRACE. */
function WordThiefIntroExample() {
  return (
    <div className="thief-example" data-thief-example="">
      <div className="thief-example-row">
        {["CAT", "CART", "TRACE"].map((w, i) => (
          <span key={w} className="thief-example-step">
            {i > 0 ? <span className="thief-example-arrow" aria-hidden="true">→</span> : null}
            <span className="thief-word" data-thief-word={w}>
              <span className="thief-word-letters">{w}</span>
              <span className="thief-word-points">{thiefPoints(w)}</span>
            </span>
          </span>
        ))}
      </div>
      <p>Bank a word from the pool, then grow it with new letters. Longer words score more.</p>
    </div>
  );
}

interface ThiefFigures {
  words: string[];
  net: number;
  goal: number;
  rejects: number;
  longest: string;
  couldHave: string[];
  reachedMs: number | null;
}

function thiefRevealFigures(puzzle: WordThiefPuzzleData, extra: Record<string, unknown> | null | undefined): ThiefFigures {
  const words = Array.isArray(extra?.["words"]) ? (extra!["words"] as string[]) : [];
  return {
    words,
    net: Number(extra?.["net"] ?? 0),
    goal: puzzle.goal,
    rejects: Number(extra?.["rejects"] ?? 0),
    longest: typeof extra?.["longest"] === "string" ? (extra!["longest"] as string) : "",
    couldHave: Array.isArray(extra?.["couldHave"]) ? (extra!["couldHave"] as string[]) : [],
    reachedMs: typeof extra?.["reachedMs"] === "number" ? (extra!["reachedMs"] as number) : null,
  };
}

function Chips({ words, testId, gold }: { words: readonly string[]; testId: string; gold?: string }) {
  return (
    <div className="thief-chips" data-thief-chips={testId}>
      {words.map((w, i) => (
        <span key={`${i}:${w}`} className="thief-word" data-thief-word={w} data-gold={w === gold ? "" : undefined}>
          <span className="thief-word-letters">{w}</span>
          <span className="thief-word-points">{thiefPoints(w)}</span>
        </span>
      ))}
    </div>
  );
}

/** The reveal reads the server's stored extra (words, net, rejected tries, the words the deal held). */
function WordThiefReveal({ puzzle: deal, myExtra }: PuzzleRevealProps) {
  const stored = thiefDealOf(deal);
  if (!stored) return null;
  const f = thiefRevealFigures(stored, myExtra);
  const sorted = [...f.words].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return (
    <>
      <RevealNumbers
        testId="thief"
        items={[
          { id: "points", label: "Points", value: `${f.net} of ${f.goal}`, tone: "gold" },
          { id: "words", label: "Words", value: f.words.length },
          f.longest ? { id: "longest", label: "Longest", value: f.longest } : null,
          { id: "rejected", label: "Refused", value: f.rejects, ...(f.rejects > stored.freeRejects ? { tone: "warn" as const } : {}) },
        ]}
      />
      <RevealPanel title="Your bank" testId="thief-bank">
        {sorted.length ? <Chips words={sorted} testId="mine" gold={f.longest} /> : <RevealCaption>No words banked</RevealCaption>}
        {f.reachedMs !== null ? <RevealCaption tone="good">{`Goal reached at ${Math.round(f.reachedMs / 1000)} s`}</RevealCaption> : null}
      </RevealPanel>
      {f.couldHave.length ? (
        <RevealPanel title="The letters also held" testId="thief-could">
          <Chips words={f.couldHave} testId="could" />
          <RevealCaption>Same letters, same order, for everyone</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("wordthief"), category ("word") and generate
 * (`generateWordThief(gameSeed(...), level)`), which the second half adds beside the registry entry. `timeLimitMs` is
 * Normal's; each stored deal carries its own.
 */
export const wordThiefPuzzleParts = {
  name: WORD_THIEF_NAME,
  timeLimitMs: 90_000,
  /** Graded from the move list, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your words",
  instructions: {
    goal: "Bank words from the letters as they arrive, and grow them into longer ones.",
    how: [
      { action: "Tap pool letters,", detail: "then Enter, to bank a word of 3 or more letters." },
      { action: "Tap a banked word", detail: "to grow it: add pool letters and rearrange (CAT → CART → TRACE)." },
      { action: "Longer words", detail: "score more: 3 letters 1, 5 letters 4, 7 letters 9." },
      { action: "A grow must rearrange:", detail: "letters only on the end (TRACE → TRACED) don’t count; TRACE → CRATER does.", helpOnly: true },
      { action: "Wrong tries", detail: "cost a point each after the free ones.", helpOnly: true },
      { action: "Same letters,", detail: "in the same order, for everyone.", helpOnly: true },
    ],
    score: thiefScoreLine(),
  } satisfies PuzzleInstructions,
  IntroExample: WordThiefIntroExample,
  Stage: WordThiefStage,
  Reveal: WordThiefReveal,
};

export { WordThiefStage, WordThiefReveal, WordThiefIntroExample };
