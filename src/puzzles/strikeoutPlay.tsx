/**
 * Strikeout's live board on strikeoutRev 10 (the Word gameplay build, 22 Dec 2026; rules in lib/duel/wordPlay/strikeout.ts):
 * the five words together, played in any order. Tap a word, then a letter, or Solve it; Share picks one consonant, lights
 * the words it will be tried on, and confirms. The server replays every move; only its reply is ever drawn.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Delete } from "lucide-react";

import { FoundWordMoment, type AcceptedWordMoment } from "@/components/puzzles/FoundWordMoment";
import { useFrameFigure } from "@/components/frame/PuzzleFrame";
import { KeypadAction, LetterKeypad, type KeyTone } from "@/components/puzzles/LetterKeypad";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import { effectCue, wordFx } from "@/components/puzzles/wordFx";
import { Button } from "@/components/ui/button";
import { useStageState } from "@/lib/duel/stageState";
import type { SoView } from "@/lib/duel/strikeout";
import type { StrikeoutPuzzleData } from "@/lib/duel/types";
import { decodeStrikes, encodeStrikes, isVowel, letterKnown, shareRows, STRIKEOUT_PLAY_SHARES, strikeRules, strikeToken, type StrikeAction } from "@/lib/duel/wordPlay/strikeout";
import { completeFx, fx } from "@/lib/fx";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { prefersReducedMotion } from "@/lib/motion";

import { Row, Strikes, type TileLook } from "./strikeout";
import type { PuzzleStageProps } from "./types";

/** The longest word's tiles set every row's tile width. */
const MAX_TILES = 8;

export function StrikeoutPlayStage({ data, locked, onSubmit, onDraftAnswer, checkMoves, stateKey }: PuzzleStageProps & { data: StrikeoutPuzzleData }) {
  const key = stateKey ?? "strikeout";
  const rules = strikeRules(data);
  const givens = data.givens ?? [];
  const [actions, setActions] = useStageState<StrikeAction[]>(key, "so10Actions", () => []);
  const [view, setView] = useStageState<SoView | null>(key, "so10View", () => null);
  const [at, setAt] = useStageState<number>(key, "so10Word", () => 0);
  const [solving, setSolving] = useStageState<boolean>(key, "so10Solving", () => false);
  const [typed, setTyped] = useStageState<string>(key, "so10Typed", () => "");
  /** Sharing: picking the consonant (""), or the one picked and not confirmed yet. */
  const [sharing, setSharing] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<AcceptedWordMoment | null>(null);
  const submitted = useRef(false);
  const root = useRef<HTMLDivElement | null>(null);
  const strikeRef = useRef<HTMLDivElement | null>(null);
  const board = useRef<HTMLDivElement | null>(null);
  const shownBefore = useRef<string[] | null>(view?.rows ?? null);
  useNoTouchScroll(root);

  const encoded = encodeStrikes(actions);
  useEffect(() => {
    onDraftAnswer?.(encoded);
  }, [encoded, onDraftAnswer]);

  const flash = (text: string) => {
    setNote(text);
    window.setTimeout(() => setNote((n) => (n === text ? null : n)), 1300);
  };
  const rowEl = (w: number) => board.current?.querySelector(`[data-so-row="${w}"]`) ?? null;

  const sync = useMoveSync(checkMoves, "strikeout", (next, sentMoves) => {
    if (locked || submitted.current) return;
    const before = view?.rows ?? givens;
    setView(next);
    const open = (w: number) => !!next.rows[w]?.includes("_");
    const finished = next.rows.findIndex((r, w) => !r.includes("_") && !!before[w]?.includes("_"));
    // The word in hand is done (its own guess, a Solve or a shared letter): on to the next one still open.
    if (!open(at) && !next.done) {
      setAt([...next.rows.keys()].map((k) => (at + 1 + k) % next.rows.length).find(open) ?? 0);
      setSolving(false);
      setTyped("");
    }
    if (next.last === "notword" || next.last === "vowels") {
      // No effect on the board: take the refused action back out of the list.
      const refused = decodeStrikes(sentMoves)[next.count - 1];
      if (refused) {
        setActions((list) => {
          const i = list.map(strikeToken).lastIndexOf(strikeToken(refused));
          return i < 0 ? list : [...list.slice(0, i), ...list.slice(i + 1)];
        });
      }
      puzzleReject(board.current);
      flash(next.last === "notword" ? "Not in the word list" : "No vowel guesses left on this word");
    } else if (next.strikes > (view?.strikes ?? 0)) {
      puzzleReject(strikeRef.current, false);
      fx.onWrong();
      flash(next.last === "wrong" ? "Wrong word: strike" : decodeStrikes(sentMoves)[next.count - 1]?.kind === "share" ? "In none of them: strike" : "Not in the word: strike");
      wordFx("drop", strikeRef.current?.children[next.strikes - 1], "strikeout.strike", { silent: true });
    } else if (finished >= 0) {
      setAccepted((a) => ({ word: next.rows[finished] ?? "", points: 30, serial: (a?.serial ?? 0) + 1 }));
      fx.onCorrect();
      effectCue("strikeout.solve");
    } else if (next.last === "hit") {
      fx.onPlace();
      effectCue("strikeout.flip");
    }
  });

  // A remount mid-round (reconnect) asks the server for the current board again.
  useEffect(() => {
    if (actions.length > 0 && !view) sync(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (submitted.current || locked || !view || (!view.done && !view.over)) return;
    submitted.current = true;
    if (view.done) completeFx("strikeout.finish");
    onSubmit(encoded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, locked]);

  // Newly shown tiles flip in, on whichever words the guess reached.
  useLayoutEffect(() => {
    const rows = view?.rows ?? null;
    const prev = shownBefore.current ?? givens;
    shownBefore.current = rows;
    if (!rows || !board.current || prefersReducedMotion()) return;
    rows.forEach((r, w) =>
      [...r].forEach((ch, i) => {
        if (ch === "_" || prev[w]?.[i] !== "_") return;
        board.current
          ?.querySelector(`[data-so-tile="${w}-${i}"]`)
          ?.animate([{ transform: "rotateX(90deg)" }, { transform: "rotateX(0deg)" }], { duration: 280, delay: i * 30, easing: "ease-out", fill: "backwards" });
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const rows = view?.rows ?? givens;
  const tried = view?.play?.tried ?? givens.map(() => "");
  const vowels = view?.play?.vowels ?? givens.map(() => rules.maxVowels);
  const solved = rows.filter((r) => !r.includes("_")).length;
  const strikes = view?.strikes ?? 0;
  const left = Math.max(0, rules.maxStrikes - strikes);
  const vowelsLeft = vowels[at] ?? 0;
  const figureShown = useFrameFigure({
    layout: "row",
    value: solved,
    of: rows.length,
    unit: "words",
    side: [{ kind: "big", pips: { on: vowelsLeft, of: rules.maxVowels }, value: left, unit: "strikes left", ...(left <= 2 ? { tone: "warn" as const } : left <= 4 ? { tone: "caution" as const } : {}) }],
  });
  const rowTiles = (w: number) => Array.from(rowEl(w)?.querySelectorAll("[data-so-tile]") ?? []);
  useWordBoardFinish({
    win: () => rows.map((_, w) => rowTiles(w)),
    loss: () => rows.flatMap((r, w) => (r.includes("_") ? [rowTiles(w)] : [])),
  });

  const done = locked || submitted.current || !!view?.done || !!view?.over;
  const row = rows[at] ?? "";
  // Actions the server has not answered yet still count as tried, so a key is never sent twice.
  const pending = actions.slice(view ? Math.min(actions.length, view.count) : 0);
  const triedAt = (w: number) => (tried[w] ?? "") + pending.map((a) => (a.kind === "share" ? a.letter : a.kind === "guess" && a.word === w ? a.letter : "")).join("");
  const sharesLeft = (view?.play?.sharesLeft ?? STRIKEOUT_PLAY_SHARES) - pending.filter((a) => a.kind === "share").length;
  const holes = [...row].filter((ch) => ch === "_").length;
  const isSolving = solving && !done && sharing === null && holes > 0;
  const reach = (letter: string) => shareRows(rows, rows.map((_, w) => triedAt(w)), letter);
  const target = sharing ? reach(sharing) : [];

  const send = (action: StrikeAction) => {
    const next = [...actions, action];
    setActions(next);
    sync(encodeStrikes(next));
  };
  const pick = (w: number) => {
    if (done || sharing !== null || !rows[w]?.includes("_")) return;
    if (w !== at) setTyped("");
    setSolving(w === at ? !solving : false);
    setAt(w);
  };
  const vowelLocked = (letter: string) => isVowel(letter) && vowelsLeft <= 0 && !letterKnown(row, triedAt(at), letter);
  const keyOff = (letter: string) => (sharing !== null ? isVowel(letter) || reach(letter).length === 0 : !isSolving && (letterKnown(row, triedAt(at), letter) || vowelLocked(letter)));
  const press = (letter: string) => {
    if (done) return;
    if (isSolving) return setTyped((t) => (t.length < holes ? t + letter : t));
    if (keyOff(letter)) return;
    if (sharing !== null) setSharing(letter);
    else send({ kind: "guess", word: at, letter });
  };
  const share = () => {
    if (done || sharesLeft < 1) return;
    if (sharing && target.length) {
      send({ kind: "share", letter: sharing });
      setSharing(null);
    } else {
      setSolving(false);
      setTyped("");
      setSharing(sharing === null ? "" : null);
    }
  };
  const solve = () => {
    if (!isSolving) {
      setSharing(null);
      setTyped("");
      setSolving(true);
      return;
    }
    if (typed.length !== holes) return;
    let k = 0;
    send({ kind: "solve", word: at, guess: [...row].map((ch) => (ch === "_" ? typed[k++]! : ch)).join("") });
    setTyped("");
    setSolving(false);
  };
  const tone = (letter: string): KeyTone => {
    if (sharing !== null) return letter === sharing ? "gold" : keyOff(letter) ? "used" : "plain";
    if (row.includes(letter)) return "gold";
    if ((tried[at] ?? "").includes(letter)) return "red";
    if (triedAt(at).includes(letter)) return "pending";
    return vowelLocked(letter) ? "used" : "plain";
  };

  return (
    <div
      ref={root}
      data-stage-column="1"
      data-word-polish="strikeout"
      data-strikeout-rev={data.strikeoutRev}
      data-so-figure-row={figureShown ? "" : undefined}
      data-so-exhausted={view?.over && !view.done ? "" : undefined}
      className="flex min-h-0 flex-1 flex-col items-center gap-1 py-1"
      style={{ ...NO_SCROLL_STYLE, touchAction: "manipulation" }}
    >
      {figureShown ? null : (
        <div className="flex w-full shrink-0 flex-col items-center gap-1">
          <Strikes used={strikes} max={rules.maxStrikes} markerRef={strikeRef} art />
          <p className="text-xs font-semibold text-muted-foreground">Vowel guesses left on this word: {vowelsLeft}</p>
        </div>
      )}
      <div data-game-arena="strikeout" className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div
          ref={board}
          data-so-stack=""
          className="flex h-full w-full flex-col items-center justify-center"
          style={{
            ["--so-stack-tile" as string]: `min(37px, calc((100cqw - ${16 + (MAX_TILES - 1) * 6}px) / ${MAX_TILES}))`,
            ["--so-stack-h" as string]: "min(60px, calc((100cqh - 24px - 4 * 4.5cqh) / 5.22))",
          }}
        >
          {rows.map((r, w) => {
            const open = r.includes("_");
            const here = !done && open && sharing === null && w === at;
            const lit = target.includes(w);
            let k = 0;
            const letters = [...r].map((ch) => (ch === "_" ? (here && isSolving ? (typed[k++] ?? "") : "") : ch));
            k = 0;
            const looks = [...r].map((ch, i): TileLook => {
              if (!open) return "solved";
              if (ch === "_") return here && isSolving && typed[k++] ? "typed" : "hidden";
              return givens[w]?.[i] !== "_" ? "given" : "shown";
            });
            return (
              <div key={w} data-so-row={w} data-so-row-state={!open ? "solved" : here ? "current" : "ahead"} data-so-share-target={lit ? "" : undefined} aria-current={here ? "true" : undefined}>
                <Row letters={letters} looks={looks} selected={here || lit} rowIndex={w} tile="var(--so-stack-tile)" tileH="var(--so-stack-h)" fontScale={0.58} onTap={done || !open || sharing !== null ? undefined : () => pick(w)} art />
              </div>
            );
          })}
        </div>
      </div>
      <div data-game-controls="status" className="relative flex h-11 w-full shrink-0 items-center justify-between gap-2 px-2" aria-live="polite">
        <span className={`min-w-0 text-sm font-semibold ${note ? "text-destructive" : "text-muted-foreground"}`}>
          {note ??
            (sharing === ""
              ? "Pick a consonant to try on every open word"
              : sharing
                ? target.length === 1
                  ? "Tried on 1 word, lit above"
                  : `Tried on ${target.length} words, lit above`
                : isSolving
                  ? `Type the missing letters, ${typed.length} of ${holes}`
                  : pending.length
                    ? "Checking"
                    : "")}
        </span>
        <span className="flex shrink-0 gap-2">
          {sharing ? (
            <Button type="button" data-so-share-cancel="" variant="secondary" className="h-11 px-3" disabled={done} onClick={() => setSharing(null)}>
              Cancel
            </Button>
          ) : null}
          <Button type="button" data-so-share="" variant={sharing ? "default" : "secondary"} className="h-11 flex-col gap-0 px-3" disabled={done || sharesLeft < 1} aria-pressed={sharing !== null} onClick={share}>
            <span className="font-bold">{sharing ? `Share ${sharing}` : sharing === "" ? "Cancel" : "Share a letter"}</span>
            <span className="text-xs">{sharesLeft < 1 ? "Used" : sharing === "" ? "Keep it" : sharing ? "Miss: 1 strike" : `${sharesLeft} left`}</span>
          </Button>
        </span>
        <div className="pointer-events-none absolute inset-0">
          <FoundWordMoment value={accepted} />
        </div>
      </div>
      <LetterKeypad
        keyCue="strikeout.key"
        onLetter={press}
        tone={tone}
        disabled={keyOff}
        locked={done}
        left={
          <KeypadAction keyCue="strikeout.key" label="Delete" disabled={!isSolving} onPress={() => (typed.length === 0 ? setSolving(false) : setTyped((t) => t.slice(0, -1)))}>
            <Delete className="h-5 w-5" />
          </KeypadAction>
        }
        right={
          <KeypadAction keyCue="strikeout.key" label="Solve" emphasis disabled={done || holes === 0 || (isSolving && typed.length !== holes)} onPress={solve}>
            Solve
          </KeypadAction>
        }
      />
    </div>
  );
}
