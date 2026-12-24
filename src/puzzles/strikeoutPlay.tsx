/**
 * Strikeout's live board on strikeoutRev 10 (the Word gameplay build, 22 Dec 2026; rules in lib/duel/wordPlay/strikeout.ts):
 * the five words together, played in any order. Tap a word, then a letter, or Solve it; Share picks one consonant, lights
 * the words it will be tried on, and confirms. The server replays every move; only its reply is ever drawn.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { FoundWordMoment, type AcceptedWordMoment } from "@/components/puzzles/FoundWordMoment";
import { useFrameFigure } from "@/components/frame/PuzzleFrame";
import { KeypadAction, LetterKeypad, type KeyTone } from "@/components/puzzles/LetterKeypad";
import { NO_SCROLL_STYLE, useNoTouchScroll } from "@/components/puzzles/noScroll";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { useWordBoardFinish } from "@/components/puzzles/wordBoardFinish";
import { effectCue, wordFx } from "@/components/puzzles/wordFx";
import { PlayActions, WordButton } from "@/components/frame/Placement";
import { WordScene } from "@/components/puzzles/wordScene/WordScene";
import { useSceneEnd } from "@/components/puzzles/wordScene/sceneEnd";
import { useStageState } from "@/lib/duel/stageState";
import type { SoView } from "@/lib/duel/strikeout";
import type { StrikeoutPuzzleData } from "@/lib/duel/types";
import { decodeStrikes, encodeStrikes, isVowel, letterKnown, shareRows, STRIKEOUT_PLAY_SHARES, strikeRules, strikeToken, type StrikeAction } from "@/lib/duel/wordPlay/strikeout";
import { completeFx, fx } from "@/lib/fx";
import { puzzleReject } from "@/lib/fx/puzzleReject";
import { prefersReducedMotion } from "@/lib/motion";

import { setStrikeoutLamps, StrikePips, StrikeoutFinish, StrikeoutRow, strikeoutPlace } from "./strikeoutLook";
import type { PuzzleStageProps } from "./types";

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
      wordFx("drop", strikeRef.current?.querySelectorAll("i")[rules.maxStrikes - next.strikes], "strikeout.strike", { silent: true });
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
  // The December 2026 look draws its own count, straight on the ground.
  useFrameFigure(null);
  const scene = useSceneEnd("strikeout");
  useEffect(() => setStrikeoutLamps(solved, rows.length), [solved, rows.length]);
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
    <WordScene
      game="strikeout"
      rootRef={root}
      attrs={{ "data-strikeout-rev": String(data.strikeoutRev), "data-so-sharing": sharing !== null && !scene.end ? "" : undefined, ...scene.attrs }}
      style={{ ...NO_SCROLL_STYLE, touchAction: "manipulation", ...scene.style }}
    >
      {({ w: sceneW, h: sceneH }) => {
        const place = strikeoutPlace(sceneW, sceneH, rows.length, Math.max(...rows.map((r) => r.length)));
        return (
          <>
            <StrikePips pips={strikeRef} left={left} max={rules.maxStrikes} />
            <div
              ref={board}
              data-game-arena="strikeout"
              data-so-stack=""
              className="absolute inset-0"
              style={{ height: place.buttons, ["--so-letter" as string]: `${place.letter}px`, ["--so-tile-h" as string]: `${place.tileH}px` }}
            >
              {rows.map((r, w) => {
                const open = r.includes("_");
                const here = !done && open && sharing === null && w === at;
                let k = 0;
                const typedAt = new Set<number>();
                const letters = [...r].map((ch, i) => {
                  if (ch !== "_") return ch;
                  const t = here && isSolving ? (typed[k++] ?? "") : "";
                  if (t) typedAt.add(i);
                  return t;
                });
                return (
                  <StrikeoutRow
                    key={w}
                    w={w}
                    place={place}
                    maxVowels={rules.maxVowels}
                    ended={scene.end}
                    onTap={done || !open || sharing !== null ? undefined : () => pick(w)}
                    row={{ letters, state: open ? "open" : "solved", here: !done && open && w === at, lit: here || target.includes(w), typed: typedAt, vowels: vowels[w] ?? 0 }}
                  />
                );
              })}
            </div>
            <div className="so-actions" style={{ top: place.buttons }}>
              <PlayActions>
              {sharing ? (
                <WordButton tone="steel" data-so-share-cancel="" disabled={done} onClick={() => setSharing(null)}>Cancel</WordButton>
              ) : null}
              <WordButton
                tone={sharing === "" ? "steel" : "honey"}
                data-so-share=""
                data-face={sharing === "" ? undefined : "cream"}
                disabled={done || sharesLeft < 1}
                aria-pressed={sharing !== null}
                aria-label={sharing ? `Share ${sharing} with ${target.length} ${target.length === 1 ? "word" : "words"}` : undefined}
                onClick={share}
              >
                {sharing ? `Share ${sharing}` : sharing === "" ? "Cancel" : sharesLeft < 1 ? "Shared" : "Share a letter"}
              </WordButton>
              </PlayActions>
              {note ? <span role="status" className="so-note">{note}</span> : null}
              <div className="pointer-events-none absolute inset-x-0" style={{ top: -30 }}>
                <FoundWordMoment value={accepted} />
              </div>
            </div>
            {scene.end ? <StrikeoutFinish end={scene.end} rows={rows.map((r) => r.length)} place={place} /> : null}
            <div className="absolute inset-x-0" style={{ top: place.keys, ["--so-key-gap" as string]: `${place.keyGap}px` }}>
              <LetterKeypad
                keyCue="strikeout.key"
                onLetter={press}
                tone={tone}
                disabled={keyOff}
                locked={done}
                keyHeight={place.keyH}
                left={
                  <KeypadAction keyCue="strikeout.key" label="Delete" keyHeight={place.keyH} disabled={!isSolving} onPress={() => (typed.length === 0 ? setSolving(false) : setTyped((t) => t.slice(0, -1)))}>
                    <svg aria-hidden="true" width="30" height="22" viewBox="0 0 30 22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 1.5H28.5V20.5H8.5L1.5 11ZM13 11h9" /></svg>
                  </KeypadAction>
                }
                right={
                  <KeypadAction keyCue="strikeout.key" label="Solve" emphasis keyHeight={place.keyH} disabled={done || holes === 0 || (isSolving && typed.length !== holes)} onPress={solve}>
                    Solve
                  </KeypadAction>
                }
              />
            </div>
          </>
        );
      }}
    </WordScene>
  );
}
