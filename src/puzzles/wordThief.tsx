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
import { useShownRef, useShownState, useStageState } from "@/lib/duel/stageState";
import {
  THIEF_MAX_LEN,
  THIEF_MOVES_MAX,
  THIEF_VERDICT_TEXT,
  decodeThiefLog,
  encodeThiefLog,
  isThiefView,
  thiefDealOf,
  thiefArrivalMs,
  thiefArrivedBy,
  thiefFeedLength,
  thiefPoints,
  thiefPoolLetters,
  type ThiefMove,
  type ThiefView,
  type WordThiefPuzzleData,
} from "@/lib/duel/wordThief";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { usesWordPlay, wordPlayDealt } from "@/lib/duel/wordPlay/stamps";
import { thiefOffer } from "@/lib/duel/wordPlay/thief";
import { useBoardFinish, useFrameFigure, usePuzzleFrameOn } from "@/components/frame/PuzzleFrame";
import { playWordWin } from "@/components/puzzles/wordBoardFinish";
import { soundCue } from "@/lib/fx/soundCues";
import { claimFinishMoment } from "@/lib/fx/finishMoment";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { TIMELINE_MARK } from "@/lib/duel/standard/timeline";
import { count, type Achieved } from "@/lib/finish/achieved";
import { useGoalProgress } from "@/components/duel/GameFrame";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { lookFinish } from "./looks/kit";
import { depositLine, THIEF_FINISH_MS, ThiefLook, ThiefRow, VaultDoor } from "./looks/thief";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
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

/** A word as lit tiles (the Word kit's `data-wa` pieces). */
export function WordTiles({ word, tone, pick, used, slot }: { word: string; tone?: "gold" | "dim"; pick?: ((pos: number) => void) | undefined; used?: ReadonlySet<number> | undefined; slot: string }) {
  return (
    <span className="thief-tiles">
      {[...word].map((c, pos) => {
        const dim = used?.has(pos);
        const t = dim ? "dim" : tone;
        return pick ? (
          <button key={pos} type="button" className="thief-tile" data-wa="tile" data-thief-tile={`${slot}-${pos}`} {...(t ? { "data-wa-tone": t } : {})} disabled={dim} onClick={() => pick(pos)}>
            {c}
          </button>
        ) : (
          <span key={pos} className="thief-tile" data-wa="tile" data-thief-tile={`${slot}-${pos}`} {...(t ? { "data-wa-tone": t } : {})}>
            {c}
          </span>
        );
      })}
    </span>
  );
}

/** The largest word tile (28 to 46 px) whose rows fit the well (the signed gallery's rule, round 1). */
function bankTile(words: readonly string[], width: number, height: number, extraH: number): { b: number; need: number } {
  const need = (b: number) => {
    const ww = (w: string) => w.length * b + (w.length - 1) * 3 + 6 + 4 + 24;
    let rows = words.length ? 1 : 0;
    let x = 0;
    for (const w of words) {
      const v = ww(w);
      if (x && x + 12 + v > width - 20) {
        rows++;
        x = v;
      } else x += (x ? 12 : 0) + v;
    }
    return rows * (b * 1.08 + 6) + Math.max(0, rows - 1) * 10 + 24 + extraH;
  };
  let b = 46;
  while (b > 28 && need(b) > height) b--;
  // `need` above the bank's room: the bank grows by that much and the letter tray gives it up (never a word cut off).
  return { b, need: need(b) };
}

/** How long the loss on the board runs: the pool closes, then the best words the letters held drop in. */
const THIEF_LOSS_MS = 2400;
const THIEF_DROP_STEP_MS = 70;

function WordThiefStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, checkMoves, stateKey }: PuzzleStageProps) {
  const deal = thiefDealOf(puzzle);
  const total = deal ? thiefFeedLength(deal) : 0;
  const key = deal ? `${phaseStartedAt}:${total}:${deal.goal}:${deal.level ?? ""}` : "";
  // The feed lives on the server (the deal's private half): it reaches the phone one letter at a time from the live
  // check, once the server's own round clock has passed it. Only an intro demo or a check's page holds it locally.
  const local = deal?.letters ?? "";
  const moves = useRef<ThiefMove[]>([]);
  // The words entered are kept for the round, so a reload carries on from them (stageState.ts; the server has them all).
  const [kept, keep] = useStageState<{ key: string; moves: ThiefMove[]; from: (string | null)[] } | null>(stateKey ?? `wordthief:${phaseStartedAt}`, "entered", () => null);
  const grownFrom = useRef<(string | null)[]>([]);
  const submitted = useRef("");
  const asking = useRef(false);
  const lastAsk = useRef(0);
  const couldTries = useRef(0);
  const [movesVersion, setMovesVersion] = useState(0);
  useShownRef(stateKey, "moves", moves, movesVersion);
  const [view, setView] = useShownState<{ view: ThiefView; covers: number } | null>(stateKey, "view", null);
  const [feed, setFeed] = useShownState(stateKey, "feed", "");
  const [couldHave, setCouldHave] = useShownState<string[] | null>(stateKey, "couldHave", null);
  const [picked, setPicked] = useShownState<Pick[]>(stateKey, "picked", []);
  const [growSlot, setGrowSlot] = useShownState<number | null>(stateKey, "growSlot", null);
  const [finish, setFinish] = useState<"win" | "loss" | null>(null);
  const [t, setT] = useState(() => serverNow() - phaseStartedAt);
  const [box, setBox] = useState<{ w: number; h: number }>({ w: 340, h: 260 });
  const bankRef = useRef<HTMLDivElement>(null);
  const frameOn = usePuzzleFrameOn();

  useEffect(() => {
    const before = kept?.key === key ? kept : null;
    moves.current = before?.moves ?? [];
    grownFrom.current = before?.from ?? [];
    asking.current = false;
    couldTries.current = 0;
    setMovesVersion((v) => v + 1);
    setView(null);
    setFeed("");
    setCouldHave(null);
    setPicked([]);
    setGrowSlot(null);
    setFinish(null);
    if (before) void ask(moves.current.length);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // thiefRev 2: with every extra point banked nothing more can be earned, so the run ends.
  const full = usesWordPlay(deal, "wordthief") && !!deal && (view?.view.points ?? 0) >= deal.goal + deal.bonusSpan;
  // thiefRev 2's finish is registered with the round's end.
  const fin = lookFinish(useRoundEnd("wordthief"));
  // A 10 Hz clock: letters arrive every couple of seconds, and the next one's pip breathes. It stops at the finish, so no
  // letter lands on a round that is over.
  const finished = full || !!fin || finish !== null;
  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => setT(serverNow() - phaseStartedAt), 100);
    return () => clearInterval(id);
  }, [phaseStartedAt, finished]);

  // The well's size, for the word tiles' size (the gallery's rule).
  useEffect(() => {
    const el = bankRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    // The room is read only while the bank is not grown (no min-height of its own), so growing never feeds back into it.
    const ro = new ResizeObserver(() => setBox((b) => ({ w: el.clientWidth, h: el.style.minHeight ? b.h : el.clientHeight })));
    ro.observe(el);
    return () => ro.disconnect();
  }, [deal !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const limit = deal?.timeLimitMs ?? 0;
  const now = Math.min(t, limit);
  const over = !!deal && t >= limit;
  const clockArrived = deal ? thiefArrivedBy(deal, now) : 0;
  const letters = (local || feed).slice(0, clockArrived);
  const covers = view?.covers ?? 0;
  const { bank, pending } = useMemo(() => hopefulBank(view?.view ?? null, moves.current, covers), [view, moves.current, covers]); // eslint-disable-line react-hooks/exhaustive-deps
  const pool = useMemo(() => (deal ? thiefPoolLetters({ firstMs: deal.firstMs, everyMs: deal.everyMs, letters }, bank, now) : []), [deal, letters, bank, now]);

  // thiefRev 2 (wordPlay/thief.ts).
  const play = usesWordPlay(deal, "wordthief");

  /** Asks the server for the board as the moves leave it, and the letters its own clock has reached. */
  const ask = (sent: number) => {
    if (!checkMoves) return Promise.resolve();
    asking.current = true;
    lastAsk.current = Date.now();
    return checkMoves(encodeThiefLog(moves.current.slice(0, sent)))
      .then((res) => {
        const v = res as unknown;
        if (!isThiefView(v)) return;
        if (v.couldHave?.length) setCouldHave(v.couldHave);
        if (v.after) return;
        setFeed((f) => (typeof v.feed === "string" && v.feed.length > f.length ? v.feed : f));
        setView((cur) => (cur && cur.covers > sent ? cur : { view: v, covers: sent }));
      })
      .catch(() => undefined)
      .finally(() => {
        asking.current = false;
      });
  };

  // The drip: ask on each letter's beat (and again shortly if the server's clock was a hair behind the phone's); after a
  // loss, once more for the best words the letters held.
  useEffect(() => {
    if (!deal || local || !checkMoves || asking.current || Date.now() - lastAsk.current < 400) return;
    const wantLetter = !over && clockArrived > feed.length;
    const wantCould = !play && over && !(view?.view.reached ?? false) && couldHave === null && couldTries.current < 6;
    if (!wantLetter && !wantCould) return;
    if (wantCould) couldTries.current += 1;
    void ask(moves.current.length);
  });

  const send = (finishNow: boolean) => {
    if (!deal || locked || submitted.current === key) return;
    const answer = encodeThiefLog(moves.current);
    if (finishNow) {
      submitted.current = key;
      onSubmit(answer);
    } else onDraftAnswer?.(answer);
  };

  // The buzzer: send the list once.
  useEffect(() => {
    if (over) send(true);
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const word = picked.map((p) => p.letter).join("");
  const growing = growSlot !== null ? (bank[growSlot] ?? null) : null;
  const usedWord = picked.filter((p) => p.src === "word").length;
  const live = !!deal && !locked && !over && !finished;
  // thiefRev 2: what the word would add before it is sent, and a short wait after a refused one. The
  // wait runs from the last word sent until the server accepts it (or its lock is over), so nothing sent falls inside one.
  const sent = moves.current;
  const lastSent = sent[sent.length - 1];
  const accepted = covers >= sent.length && view?.view.verdicts[sent.length - 1] === "ok";
  const waiting = play && !!lastSent && !accepted && now < lastSent.ms + (deal?.lockMs ?? 0);
  const made = new Set(play ? sent.filter((_, i) => view?.view.verdicts[i] === "ok" || i >= covers).map((m) => m.word) : []);
  const offer = play && deal && word.length > 0 ? thiefOffer(deal, word, growing, made) : null;
  const canEnter = live && !waiting && (!offer || "gain" in offer) && word.length >= deal!.minLen && word.length <= THIEF_MAX_LEN && (growing === null || (usedWord === growing.length && word.length > growing.length));

  const enter = () => {
    if (!deal || !canEnter || moves.current.length >= THIEF_MOVES_MAX) return;
    const last = moves.current[moves.current.length - 1]?.ms ?? 0;
    const mv: ThiefMove = { slot: growSlot, word, ms: Math.max(last, Math.round(serverNow() - phaseStartedAt)) };
    grownFrom.current = [...grownFrom.current, growing];
    moves.current = [...moves.current, mv];
    keep({ key, moves: moves.current, from: grownFrom.current });
    setMovesVersion((v) => v + 1);
    setPicked([]);
    setGrowSlot(null);
    send(false);
    void ask(moves.current.length);
  };

  const tapPool = (index: number, letter: string) => {
    if (!live || picked.length >= THIEF_MAX_LEN) return;
    if (picked.some((p) => p.src === "pool" && p.index === index)) return;
    setPicked((cur) => [...cur, { src: "pool", index, letter }]);
  };
  const tapWordLetter = (pos: number, letter: string) => {
    if (!live || picked.some((p) => p.src === "word" && p.pos === pos)) return;
    setPicked((cur) => [...cur, { src: "word", pos, letter }]);
  };
  const unpick = (i: number) => setPicked((cur) => cur.filter((_, j) => j !== i));
  const chooseGrow = (slot: number) => {
    if (!live || pending.has(slot)) return;
    setPicked([]);
    setGrowSlot((cur) => (cur === slot ? null : slot));
  };
  const clear = () => {
    setPicked([]);
    setGrowSlot(null);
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
        clear();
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

  useEffect(() => {
    if (full) send(true);
  }, [full]); // eslint-disable-line react-hooks/exhaustive-deps

  const net = view?.view.net ?? 0;
  const reached = view?.view.reached ?? false;

  // The sounds (silent slots until recorded: docs/sound-cues/wordthief.md): a letter in, the server's verdict, the goal.
  const heard = useRef({ letters: 0, covers: 0, reached: false });
  useEffect(() => {
    const h = heard.current;
    if (letters.length > h.letters && letters.length > 0 && !over) soundCue("wordthief.letter");
    h.letters = letters.length;
  }, [letters.length, over]);
  useEffect(() => {
    const h = heard.current;
    if (!view || view.covers <= h.covers) return;
    h.covers = view.covers;
    const v = view.view.verdicts[view.covers - 1];
    if (v === "ok") soundCue(moves.current[view.covers - 1]?.slot !== null ? "wordthief.grow" : "wordthief.bank");
    else if (v) soundCue("wordthief.refused");
    if (view.view.reached && !h.reached) soundCue("wordthief.goal");
    h.reached = view.view.reached;
  }, [view]);
  useEffect(() => {
    heard.current = { letters: 0, covers: 0, reached: false };
  }, [key]);
  const free = Math.max(0, (deal?.freeRejects ?? 0) - (view?.view.rejects ?? 0));
  // The one big figure (the signed gallery): points of the goal, gold once reached; the free tries beside it.
  const inSlot = useFrameFigure(
    deal && !play
      ? {
          layout: "row" as const,
          value: net,
          of: deal.goal,
          unit: "points",
          ...(reached && finish === null ? { tone: "gold" as const } : {}),
          side: [{ label: "Tries", value: free, ...(free === 0 ? { tone: "warn" as const } : {}) }],
        }
      : null,
  );

  // thiefRev 2's look (Dec 2026) says the points on the board.
  useGoalProgress(play && deal ? { done: net, total: deal.goal, text: `${net} of ${deal.goal} points` } : null);

  // The finish on the board: a win lights the banked words gold one by one; a loss closes the pool and drops the best
  // words the letters held into the board, letter by letter, in the loss colour (the reveal follows).
  useBoardFinish({
    replacesTally: true,
    win: (ctx) => {
      setFinish("win");
      soundCue("wordthief.finish");
      const words = Array.from(bankRef.current?.querySelectorAll("[data-thief-word]") ?? []).map((w) => Array.from(w.querySelectorAll("[data-wa]")));
      return playWordWin(words, ctx) || undefined;
    },
    loss: ({ reduced }) => {
      setFinish("loss");
      return reduced ? 240 : THIEF_LOSS_MS;
    },
  });

  // The stage sends its own list when its clock runs out, so the shell's buzzer finish does not run (it is already
  // grading): a round that ends short of the goal plays its loss on the board itself and claims the round's finish for
  // it (Snap and Trio do the same), once a round. thiefRev 2's loss is its registered finish instead.
  const lossPlayed = useRef("");
  useEffect(() => {
    if (!deal || play || !over || reached || finish !== null || lossPlayed.current === key) return;
    lossPlayed.current = key;
    if (claimFinishMoment("wordthief", THIEF_LOSS_MS)) setFinish("loss");
  }, [over, reached, finish, key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!deal) return null;

  if (play) {
    const usedPoolNow = new Set(picked.flatMap((p) => (p.src === "pool" ? [p.index] : [])));
    const usedWordNow = new Set(picked.flatMap((p) => (p.src === "word" ? [p.pos] : [])));
    const verdict = view ? view.view.verdicts[view.covers - 1] : undefined;
    const last = view ? moves.current[view.covers - 1] : undefined;
    const complete = growing === null || (usedWord === growing.length && word.length > growing.length);
    const why = offer && "why" in offer && complete && word.length >= deal.minLen ? offer.why : null;
    const note =
      picked.length > 0 ? (why ? { text: why, warn: true } : null)
      : pending.size > 0 ? { text: "Checking", warn: false }
      : verdict && verdict !== "ok" && growing === null ? { text: `${THIEF_VERDICT_TEXT[verdict]}: nothing lost`, warn: true }
      : null;
    const nextAt = clockArrived < total ? thiefArrivalMs(deal, clockArrived) - now : null;
    const beat = clockArrived === 0 ? deal.firstMs : deal.everyMs;
    return (
      <ThiefLook
        bankRef={bankRef} level={deal.level ?? "normal"} bank={bank} pending={pending} growSlot={growSlot} usedWord={usedWordNow}
        pool={pool} fresh={clockArrived > 0 && now - thiefArrivalMs(deal, clockArrived - 1) < 700 ? clockArrived - 1 : null} usedPool={usedPoolNow}
        picked={picked} value={net} goal={deal.goal} span={deal.bonusSpan}
        next={nextAt === null || over ? null : { seconds: Math.max(0, nextAt / 1000), share: Math.min(1, Math.max(0, 1 - nextAt / beat)) }}
        arrived={clockArrived} total={total} gain={offer && "gain" in offer && complete ? offer.gain : null} note={note}
        line={note ? note.text : verdict === "ok" && last && picked.length === 0 ? `${last.word} banked` : ""}
        live={live} canEnter={canEnter} reached={reached}
        onGrow={chooseGrow} onWordLetter={tapWordLetter} onPool={tapPool} onUnpick={unpick} onClear={clear} onDone={() => send(true)} onEnter={enter} fin={fin}
      />
    );
  }

  const missed = finish === "loss" || (over && !reached) ? (couldHave ?? []).filter((w) => !bank.includes(w)).slice(0, 3) : [];
  const closed = finish !== null || over;
  const fit = bankTile([...bank, ...missed], box.w, box.h, missed.length ? 52 : 0);
  const tile = fit.b;
  const cols = pool.length > 18 ? 7 : 6;
  const poolRows = Math.max(1, Math.ceil(pool.length / cols));
  // A bank that needs more than its room at the smallest tiles takes the rest from the tray: the pool's tiles shrink
  // (to 26 px at the least) by just enough, so every banked word stays whole.
  const deficit = Math.max(0, Math.ceil(fit.need - box.h));
  // A closed pool shows every letter it dealt, in rows of up to 12, its tiles as small as that needs (never off the edge).
  const trayCols = closed ? Math.max(1, Math.min(12, pool.length)) : cols;
  const trayRows = closed ? Math.max(1, Math.ceil(pool.length / trayCols)) : Math.max(2, poolRows);
  const fitW = Math.floor((box.w - 28 - (closed ? 4 : 7) * (trayCols - 1)) / trayCols);
  const p0 = Math.min(56, Math.max(36, fitW));
  const deficitCap = deficit > 0 ? Math.max(26, Math.floor((trayRows * p0 * 1.08 - deficit) / (trayRows * 1.08))) : null;
  const widthCap = fitW < (closed ? 28 : 36) ? Math.max(16, fitW) : null;
  const pCap = deficitCap === null ? widthCap : widthCap === null ? deficitCap : Math.min(deficitCap, widthCap);
  const usedPool = new Set(picked.flatMap((p) => (p.src === "pool" ? [p.index] : [])));
  const usedWordPos = new Set(picked.flatMap((p) => (p.src === "word" ? [p.pos] : [])));

  const lastVerdict = view ? view.view.verdicts[view.covers - 1] : undefined;
  const lastMove = view ? moves.current[view.covers - 1] : undefined;
  const lastFrom = view ? (grownFrom.current[view.covers - 1] ?? null) : null;
  const longest = bank.reduce((a, w) => (w.length > a.length ? w : a), "");
  const best = missed[0];
  const [line, tone] = ((): [string, "ok" | "warn" | ""] => {
    if (closed && reached) {
      const at = view?.view.reachedMs;
      return [`Longest ${longest}${typeof at === "number" ? ` · the goal at ${Math.round(at / 1000)} s` : ""}`, "ok"];
    }
    if (closed) return [best ? `The best you missed: ${best}, +${thiefPoints(best)}` : `${net} of ${deal.goal} points`, ""];
    if (pending.size > 0) return ["Checking the word", ""];
    if (offer && (growing === null || (usedWord === growing.length && word.length > growing.length)) && word.length >= deal.minLen) {
      if ("why" in offer) return [offer.why, "warn"];
      return [growing ? `${growing} → ${word}: ${thiefPoints(growing)} to ${thiefPoints(word)}, +${offer.gain}` : `${word}: +${offer.gain}`, ""];
    }
    if (growing) return [`Grow ${growing}: all its letters + a new one`, ""];
    if (picked.length === 0 && lastVerdict === "ok" && lastMove) {
      const gain = thiefPoints(lastMove.word) - (lastFrom ? thiefPoints(lastFrom) : 0);
      return [`${lastMove.word} banked, +${gain}${lastFrom ? " for the grow" : ""}`, "ok"];
    }
    if (play && picked.length === 0 && lastVerdict && lastVerdict !== "ok") return [`${THIEF_VERDICT_TEXT[lastVerdict]}: nothing lost`, "warn"];
    if (picked.length === 0 && lastVerdict && lastVerdict !== "ok") return [`${THIEF_VERDICT_TEXT[lastVerdict]} · ${free} ${free === 1 ? "try" : "tries"} left`, "warn"];
    if (reached) return ["Goal reached: keep going or tap Done", "ok"];
    if (bank.length) return ["Tap a word to grow it", ""];
    return [`Spell a word of ${deal.minLen} or more letters`, ""];
  })();

  return (
    <div
      className="thief-stage"
      data-stage-column="thief"
      data-frame={frameOn ? "" : undefined}
      data-thief-stage=""
      data-level={deal.level ?? "normal"}
      data-reached={reached ? "" : undefined}
      data-finish={finish ?? undefined}
    >
      <div className="thief-board" data-game-arena="tall">
        {!inSlot ? (
          <div className="thief-twin" data-figure-twin="" aria-live="polite">
            <b data-thief-net="">{net}</b>
            <span>/{deal.goal} points</span>
            <span className="thief-twin-tries">{play ? `Extra ${Math.min(deal.bonusSpan, Math.max(0, net - deal.goal))}/${deal.bonusSpan}` : `Tries ${free}`}</span>
          </div>
        ) : null}
        <div className="thief-sec">
          <span>Your words</span>
        </div>
        <div className="thief-bank" ref={bankRef} data-thief-bank="" style={{ "--b": `${tile}px`, ...(deficit > 0 ? { minHeight: `${Math.ceil(fit.need)}px` } : {}) } as React.CSSProperties}>
          {bank.length === 0 && !missed.length ? (
            <p className="thief-ghost">
              <span>Your words land here</span>
              <span className="thief-ghost-sub">Tap one to grow it</span>
            </p>
          ) : null}
          {bank.map((w, slot) => {
            const sel = growSlot === slot;
            return (
              <div
                key={`${slot}:${w}`}
                className="thief-word"
                data-thief-word={w}
                data-selected={sel ? "" : undefined}
                data-pending={pending.has(slot) ? "" : undefined}
                data-growable={play && !closed && growSlot === null && !pending.has(slot) && w.length < THIEF_MAX_LEN && pool.length > 0 ? "" : undefined}
                role={sel ? undefined : "button"}
                tabIndex={sel || !live ? undefined : 0}
                aria-label={`${w}, ${thiefPoints(w)} points${sel ? ", growing" : ""}`}
                onClick={sel ? undefined : () => chooseGrow(slot)}
              >
                <WordTiles word={w} slot={`word-${slot}`} used={sel ? usedWordPos : undefined} pick={sel ? (pos) => tapWordLetter(pos, w[pos]!) : undefined} />
                <span className="thief-pt">+{thiefPoints(w)}</span>
              </div>
            );
          })}
          {missed.length ? (
            <div className="thief-missed" data-thief-missed="">
              <p className="thief-div">The letters held</p>
              {missed.map((w, i) => (
                <div key={w} className="thief-word" data-thief-miss={w}>
                  <span className="thief-tiles">
                    {[...w].map((c, k) => (
                      <span key={k} className="thief-tile thief-drop" data-wa="tile" style={{ animationDelay: `${(missed.slice(0, i).join("").length + k) * THIEF_DROP_STEP_MS + 300}ms` }}>
                        {c}
                      </span>
                    ))}
                  </span>
                  <span className="thief-pt">+{thiefPoints(w)}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="thief-sec">
          <span>Pool</span>
          {play && !closed && clockArrived < total ? (
            <span data-thief-next="" className="thief-next">{`Next in ${Math.max(1, Math.ceil((thiefArrivalMs(deal, clockArrived) - now) / 1000))} s`}</span>
          ) : null}
          <span className="thief-feed" data-thief-feed={`${clockArrived}/${total}`} aria-label={`${clockArrived} of ${total} letters out`}>
            {Array.from({ length: total }, (_, i) => (
              <i key={i} data-on={i < clockArrived ? "" : undefined} data-next={!closed && i === clockArrived ? "" : undefined} />
            ))}
          </span>
        </div>
        <div className="thief-tray" data-thief-pool="" data-closed={closed ? "" : undefined} style={{ "--rows": trayRows, "--cols": trayCols, "--used": closed ? trayCols : Math.max(1, Math.min(cols, pool.length)), ...(pCap !== null ? { "--pcap": `${pCap}px` } : {}) } as React.CSSProperties}>
          {pool.length ? (
            <div className="thief-pool">
              {pool.map((x) =>
                closed ? (
                  <span key={x.index} className="thief-tile" data-wa="tile" data-wa-tone="dim" data-thief-tile={`pool-${x.index}`}>
                    {x.letter}
                  </span>
                ) : (
                  <button
                    key={x.index}
                    type="button"
                    className="thief-tile"
                    data-wa="tile"
                    data-thief-tile={`pool-${x.index}`}
                    data-fresh={x.index === clockArrived - 1 && now - thiefArrivalMs(deal, x.index) < 700 ? "" : undefined}
                    {...(usedPool.has(x.index) ? { "data-wa-tone": "dim" } : {})}
                    disabled={usedPool.has(x.index) || !live}
                    onClick={() => tapPool(x.index, x.letter)}
                  >
                    {x.letter}
                  </button>
                ),
              )}
            </div>
          ) : (
            <span className="thief-empty">{clockArrived >= total && total > 0 ? "Every letter is out" : "Letters arrive here"}</span>
          )}
        </div>
      </div>
      <div className="thief-controls" data-game-controls="word">
        <p className="thief-line" data-thief-line="" data-tone={tone || undefined} aria-live="polite">
          {line}
        </p>
        {!closed ? (
          <div className="thief-well" data-thief-build="" data-thief-word-built={word}>
            {picked.length ? (
              <span className="thief-tiles">
                {picked.map((p, i) => (
                  <button key={i} type="button" className="thief-tile" data-wa="tile" data-thief-tile={`built-${i}`} {...(p.src === "word" ? { "data-wa-tone": "teal" } : {})} onClick={() => unpick(i)}>
                    {p.letter}
                  </button>
                ))}
              </span>
            ) : (
              <span className="thief-ph">Tap letters to spell a word</span>
            )}
          </div>
        ) : null}
        <div className="thief-actions">
          <button type="button" data-wa-btn="navy" className="thief-btn" onClick={clear} disabled={!live || (picked.length === 0 && growSlot === null)}>
            Clear
          </button>
          {reached && !closed ? (
            <button type="button" data-wa-btn="navy" className="thief-btn thief-done" data-thief-done="" onClick={() => send(true)} disabled={!live}>
              Done
            </button>
          ) : null}
          <button type="button" data-wa-btn="gold" className="thief-btn" data-thief-enter="" onClick={enter} disabled={!canEnter}>
            Enter
          </button>
        </div>
      </div>
    </div>
  );
}

/** One line of grows, each word with its points (CAT → CART → TRACE), wrapping whole words. */
function GrowChain({ words }: { words: readonly string[] }) {
  return (
    <div className="thief-chips" data-thief-chain={words.join(">")}>
      {words.map((w, i) => (
        <span key={w} className="thief-example-step">
          {i > 0 ? <span className="thief-example-arrow" aria-hidden="true">→</span> : null}
          <span className="thief-word" data-thief-word={w}>
            <span className="thief-word-letters">{w}</span>
            <span className="thief-word-points">{thiefPoints(w)}</span>
          </span>
        </span>
      ))}
    </div>
  );
}

/** A fixed example for the round intro: a pool, and CAT growing into CART and then TRACE. */
function WordThiefIntroExample() {
  if (wordPlayDealt("wordthief"))
    return (
      <div className="thief-example" data-thief-example="">
        <div className="th-plate" data-look-sky="thief">
          <div className="th-bank">
            {["CAT", "CART", "TRACE"].map((w, i) => <ThiefRow key={w} word={w} at={i} />)}
          </div>
        </div>
        <p>Bank a word from the pool, then grow it with new letters, mixed up. A wrong word costs no points.</p>
      </div>
    );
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
  /** thiefRev 2: the run's longest line of grows, or the best the letters held where it made none. */
  chain: string[];
  couldChain: string[];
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
    chain: Array.isArray(extra?.["chain"]) ? (extra!["chain"] as string[]) : [],
    couldChain: Array.isArray(extra?.["couldChain"]) ? (extra!["couldChain"] as string[]) : [],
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
          { id: "rejected", label: "Refused", value: f.rejects, ...(stored.freeRejects !== undefined && f.rejects > stored.freeRejects ? { tone: "warn" as const } : {}) },
        ]}
      />
      <RevealPanel title="Your bank" testId="thief-bank">
        {sorted.length && usesWordPlay(stored, "wordthief") ? (
          // The bank as the round left it.
          <div className="th-plate" data-look-sky="thief" data-thief-chips="mine">
            <div className="th-bank">{sorted.map((w, i) => <ThiefRow key={`${i}:${w}`} word={w} at={i} data-thief-word={w} />)}</div>
          </div>
        ) : sorted.length ? <Chips words={sorted} testId="mine" gold={f.longest} /> : <RevealCaption>No words banked</RevealCaption>}
        {f.reachedMs !== null ? <RevealCaption tone="good">{`Goal reached at ${Math.round(f.reachedMs / 1000)} s`}</RevealCaption> : null}
      </RevealPanel>
      {f.chain.length || f.couldChain.length ? (
        <RevealPanel title={f.chain.length ? "Your best grow" : "A grow the letters held"} testId="thief-chain">
          <GrowChain words={f.chain.length ? f.chain : f.couldChain} />
        </RevealPanel>
      ) : null}
      {/* What the letters also held, for a goal missed; a goal reached is the bank and its best grow (30 Dec 2026). */}
      {f.couldHave.length && f.reachedMs === null ? (
        <RevealPanel title="The letters also held" testId="thief-could">
          <Chips words={f.couldHave.slice(0, 4)} testId="could" />
        </RevealPanel>
      ) : null}
    </>
  );
}

/**
 * Stage 12's shared finish in plain words: the words tried ("Tried 5 words"), read from the move list alone. Points need
 * the server's dictionary (and the letters, which the phone's half never holds), so the line counts tries, the same on
 * the phone's half and on the reveal; the points are the server's stored score, shown on the reveal.
 */
function achieved(puzzle: unknown, answer: string): Achieved | null {
  const deal = thiefDealOf(puzzle);
  if (!deal) return null;
  const log = typeof answer === "string" ? answer.split(TIMELINE_MARK)[0]! : "";
  const tries = decodeThiefLog(log, deal.timeLimitMs).moves.length;
  return count(tries, null, "words", { verb: "Tried" });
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
  achieved,
  IntroExample: WordThiefIntroExample,
  Stage: WordThiefStage,
  Reveal: WordThiefReveal,
};

/** Word Thief's registry entry (the second half, Dec 2026). The deal is generate.server.ts's `generateWordThief`. */
export const wordThiefPuzzle: PuzzleDefinition = {
  ...wordThiefPuzzleParts,
  key: "wordthief",
  // The bank at its goal is the win (the stored verdict), whatever it goes on to add; short of it is the clock's loss.
  roundEnd: puzzleRoundEnd({
    finishMs: THIEF_FINISH_MS,
    Box: VaultDoor,
    boxParts: ["Finish", "Progress", "Speed", "Extra points"],
    line: depositLine,
    // The stage banks its own run as the time ends, so a loss is always the clock's.
    outcome: (end) => (end.correct === null ? null : end.correct ? { result: "win" } : { result: "loss", cause: "clock" }),
  }),
  name: gameDisplayName("wordthief"),
  category: "word",
  generate: () => ({ type: "wordthief", thiefRev: 1, letters: "", letterCount: 0, firstMs: 1500, everyMs: 2400, timeLimitMs: 90_000, minLen: 3, goal: 12, bonusSpan: 6, freeRejects: 4, fullByMs: 70_000 }),
};

export { WordThiefStage, WordThiefReveal, WordThiefIntroExample };
