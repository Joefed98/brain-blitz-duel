/**
 * Codebreaker (Logic, Dec 2026, codebreakerRev 1): the stage, the reveal and the intro picture.
 *
 * The player fills the gold row from the glass-peg tray (a tap places a colour in the next hole; a tap on a placed peg
 * lifts it; keys 1–8, Backspace and Enter on a computer) and presses Check. The try is logged on the round clock and the
 * whole log goes to the server's live check (moves.server.ts), which answers only each try's marks: a red pin a peg in
 * the right place, a yellow ring a right colour in the wrong place (codebreaker.ts). The phone never holds the code: it
 * learns it only once cracked (or, in practice, once every row is used). The stage submits the log when the code is
 * cracked or the rows run out; the server grades the same log (standard/codebreaker.server.ts). The phone never sends a
 * score.
 *
 * codebreakerRev 2 (22 Dec 2026, agreed/codebreaker.ts) starts from a free opening row, already marked: it is drawn as
 * row 0 above the player's own, and a row already on the board cannot be checked again (the button says "Tried").
 * codebreakerRev 3 (26 Dec 2026, puzzlesB/codebreaker.ts) starts from two of them.
 *
 * Tray notes: the key under a colour (or a long-press on it) strikes it out, again ticks it in, again clears it (the
 * player's own notes, display only, never sent).
 *
 * The look is the signed December 2026 cabinet (components/puzzles/codebreaker/): the board, its win and loss, and the
 * peg reader that shows the stored score. The count over it is tries used and the target.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { CB_GLASS, CodeBoard, codeGeometry, pegX, rowMid, TrayPeg, type CodeGeometry, type CodeRow } from "@/components/puzzles/codebreaker/CodeBoard";
import { CodebreakerBox } from "@/components/puzzles/codebreaker/CodebreakerBox";
import { CodeFinish } from "@/components/puzzles/codebreaker/CodeFinish";
import { setLastRow } from "@/components/puzzles/codebreaker/lastRow";
import { PlayActions, PlayButton, PlayCount } from "@/components/frame/Placement";
import { codebreakerLine } from "@/components/puzzles/looksA/lines";
import { useLookFinish } from "@/components/puzzles/looksA/play";
import { RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { serverNow } from "@/lib/duel/clock";
import {
  codebreakerDealOf,
  codebreakerPegMarks,
  codebreakerTimeLimitMs,
  decodeCodebreakerLog,
  encodeCodebreakerLog,
  replayCodebreaker,
  type CodebreakerPuzzleData,
  type CodebreakerTry,
} from "@/lib/duel/codebreaker";
import { codebreakerInstructions } from "@/lib/duel/codebreakerText";
import { codebreakerFreeRows } from "@/lib/duel/puzzlesB/codebreaker";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { SoundId } from "@/lib/fx/manifest";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { playGameCue } from "@/lib/sound";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./codebreaker.css";

/** A long-press on a tray peg (ms) cycles its note, as its key does. */
const NOTE_PRESS_MS = 450;
/** With every row used and no answer from the server, lock in after this long (ms). */
const OUT_WAIT_MS = 2_000;
/** The widest the cabinet is drawn (px): a computer's board stays a cabinet. */
const MAX_W = 520;

type Note = "out" | "in";

function cbSound(cue: SoundId, volume = 0.6): void {
  playGameCue(cue, volume);
}

/* ================================ The tray ================================ */

function TrayKey({ c, notes, onPlace, onNote, disabled }: { c: number; notes: Partial<Record<number, Note>>; onPlace: (c: number) => void; onNote: (c: number) => void; disabled: boolean }) {
  const timer = useRef<number | null>(null);
  const noted = useRef(false);
  const note = notes[c];
  const name = CB_GLASS[c]?.[2] ?? "colour";
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button > 0) return;
    noted.current = false;
    timer.current = window.setTimeout(() => {
      noted.current = true;
      onNote(c);
    }, NOTE_PRESS_MS);
  };
  const cancel = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };
  return (
    <button
      type="button"
      className="cb-key"
      data-cb-key={c}
      data-note={note}
      disabled={disabled}
      aria-label={`${name}${note === "out" ? ", struck out" : note === "in" ? ", ticked in" : ""}`}
      onPointerDown={down}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (noted.current) {
          noted.current = false;
          return;
        }
        onPlace(c);
      }}
    >
      <TrayPeg c={c} size={44} />
    </button>
  );
}

/** The key under a colour: a pencil, then a cross, then a tick. */
function NoteKey({ c, note, onNote, disabled }: { c: number; note: Note | undefined; onNote: (c: number) => void; disabled: boolean }) {
  const name = CB_GLASS[c]?.[2] ?? "colour";
  return (
    <button type="button" className="cb-note" data-cb-note={c} data-note={note} disabled={disabled} aria-label={`Note on ${name}: ${note === "out" ? "struck out" : note === "in" ? "ticked in" : "none"}`} onClick={() => onNote(c)}>
      <span>
        <svg width="24" height="24" viewBox="-12 -12 24 24" fill="none" strokeLinecap="round" aria-hidden="true">
          {note === "out" ? (
            <path d="M-7.4 -7.4L7.4 7.4M7.4 -7.4L-7.4 7.4" stroke="#ff6f66" strokeWidth="3" /> // design-lint-ignore: game art (the player's own cross)
          ) : note === "in" ? (
            <path d="M-7.6 1.2L-2.2 6.6L8 -8" stroke="#58e6b4" strokeWidth="2.2" strokeLinejoin="round" /> // design-lint-ignore: game art (the player's own tick)
          ) : (
            <>
              <path d="M-4.2 4.8L6.6 -6" stroke="#cfd9ea" strokeWidth="4" />{/* design-lint-ignore: game art (a pencil) */}
              <circle cx="-7.4" cy="8" r="1.7" fill="#fff" />{/* design-lint-ignore: game art (a pencil) */}
            </>
          )}
        </svg>
      </span>
    </button>
  );
}

/* ================================ The stage ================================ */

interface CbResult {
  marks: [number, number][];
  cracked: boolean;
  out: boolean;
  code: number[] | null;
}

function CodebreakerStage({ puzzle, phaseStartedAt, locked, onSubmit, onDraftAnswer, checkMoves, stateKey }: PuzzleStageProps) {
  const deal = codebreakerDealOf(puzzle);
  const key = stateKey ?? `codebreaker:${phaseStartedAt}`;
  const pegs = deal?.pegs ?? 4;
  const free = useMemo(() => codebreakerFreeRows(deal), [deal]);
  const [tries, setTries] = useStageState<CodebreakerTry[]>(key, "cbTries", () => []);
  const [result, setResult] = useStageState<CbResult>(key, "cbResult", () => ({ marks: [], cracked: false, out: false, code: null }));
  const [cur, setCur] = useStageState<(number | null)[]>(key, "cbCur", () => new Array<number | null>(pegs).fill(null));
  const [notes, setNotes] = useStageState<Partial<Record<number, Note>>>(key, "cbNotes", () => ({}));
  const submitted = useRef(false);
  const end = useLookFinish("codebreaker");
  // The board's own end cues, once, as the finish starts.
  const ended = end ? (end.win ? "win" : "loss") : null;
  useEffect(() => {
    if (ended) cbSound(ended === "win" ? "codebreaker.unlock" : "codebreaker.locked", ended === "win" ? 0.7 : 0.6);
  }, [ended]);

  const encoded = encodeCodebreakerLog(tries);
  useEffect(() => {
    if (deal) onDraftAnswer?.(encoded);
  }, [encoded]); // eslint-disable-line react-hooks/exhaustive-deps

  const latestTries = useRef(tries);
  latestTries.current = tries;
  const sync = useMoveSync(checkMoves, "codebreaker", (view, sent) => {
    if (sent !== encodeCodebreakerLog(latestTries.current)) return;
    setResult((prev) => {
      if (view.marks.length > prev.marks.length) cbSound("codebreaker.mark", 0.5);
      return { marks: view.marks, cracked: view.cracked, out: view.out, code: view.code ?? prev.code };
    });
  });

  // After a remount with tries still unanswered, ask again.
  useEffect(() => {
    if (deal && tries.length > result.marks.length) sync(encodeCodebreakerLog(tries));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const waiting = tries.length > result.marks.length;
  const over = result.cracked || result.out;
  const rowsLeft = deal ? deal.tries - tries.length : 0;

  // Cracked or out of rows: send the log once (with every row used and no answer, after a short wait).
  useEffect(() => {
    if (!deal || submitted.current || locked) return;
    if (over) {
      submitted.current = true;
      onSubmit(encoded);
      return;
    }
    if (rowsLeft <= 0) {
      const timer = window.setTimeout(() => {
        if (submitted.current) return;
        submitted.current = true;
        onSubmit(encodeCodebreakerLog(latestTries.current));
      }, OUT_WAIT_MS);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [over, rowsLeft, locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const playing = !!deal && !locked && !over && !end && rowsLeft > 0;

  /** The filled row is already on the board (refused since codebreakerRev 2). */
  const tried = free.length > 0 && [...free, ...tries].some((x) => x.pegs.join("") === cur.join(""));

  const place = (c: number) => {
    if (!playing || !deal || c >= deal.colours) return;
    const i = cur.indexOf(null);
    if (i < 0) return;
    if (!deal.repeats && cur.includes(c)) return;
    const next = cur.slice();
    next[i] = c;
    setCur(next);
    cbSound("codebreaker.place", 0.45);
  };
  const lift = (i: number) => {
    if (!playing || cur[i] === null) return;
    const next = cur.slice();
    next[i] = null;
    setCur(next);
    cbSound("codebreaker.lift", 0.4);
  };
  const liftLast = () => {
    for (let i = cur.length - 1; i >= 0; i--) if (cur[i] !== null) return lift(i);
  };
  const clear = () => {
    if (!playing) return;
    setCur(new Array<number | null>(pegs).fill(null));
  };
  const check = () => {
    if (!playing || waiting || cur.some((c) => c === null) || tried) return;
    const at = Math.max(Math.round(serverNow() - phaseStartedAt), tries[tries.length - 1]?.t ?? 0);
    const next = [...tries, { pegs: cur.map((c) => c!), t: at }];
    setTries(next);
    setCur(new Array<number | null>(pegs).fill(null));
    cbSound("codebreaker.check", 0.55);
    sync(encodeCodebreakerLog(next));
  };
  const note = (c: number) => {
    setNotes((prev) => {
      const now = prev[c];
      const nx: Note | undefined = now === undefined ? "out" : now === "out" ? "in" : undefined;
      const out = { ...prev };
      if (nx) out[c] = nx;
      else delete out[c];
      return out;
    });
    cbSound("codebreaker.note", 0.35);
  };

  useEffect(() => {
    if (!deal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[1-8]$/.test(e.key)) {
        e.preventDefault();
        place(Number(e.key) - 1);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        liftLast();
      } else if (e.key === "Enter") {
        e.preventDefault();
        check();
      } else if (e.key === "Escape") {
        clear();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // The board fills the space between the count and the tray.
  const space = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const read = () => {
      const w = Math.min(MAX_W, Math.max(240, el.clientWidth - 8));
      const h = Math.max(200, el.clientHeight - 2);
      setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const used = result.marks.length;
  const boardRows = (deal?.tries ?? 0) + free.length;
  const g = useMemo(() => (box && boardRows ? codeGeometry(pegs, boardRows, box.w, box.h) : null), [box, pegs, boardRows]);

  // The last checked row's marks, for the peg reader's pins.
  const lastMarks = result.marks[used - 1];
  useEffect(() => {
    setLastRow(lastMarks ? { marks: lastMarks, pegs } : null);
  }, [lastMarks, pegs]);

  // A try waiting for its marks shows as checked with an empty window; the draft row waits below it.
  const at = tries.length;
  const rows = useMemo<CodeRow[]>(() => {
    if (!deal) return [];
    return [
      ...free.map((r) => ({ kind: "free" as const, label: "Free", pegs: r.pegs, marks: [r.beads, r.rings] as const })),
      ...Array.from({ length: deal.tries }, (_, t): CodeRow => {
        const label = String(t + 1);
        const tryRow = tries[t];
        if (tryRow) return { kind: "try", label, pegs: tryRow.pegs, marks: result.marks[t] ?? null };
        if (t === at && !over) return { kind: "now", label, pegs: cur, marks: null };
        return { kind: "blank", label, pegs: new Array<null>(pegs).fill(null), marks: null };
      }),
    ];
  }, [deal, free, tries, result.marks, at, over, cur, pegs]);

  if (!deal) return null;
  const full = !cur.some((c) => c === null);
  const empty = cur.every((c) => c === null);
  const won = result.cracked;
  const lost = end?.win === false || (result.out && !won);
  const colours = Array.from({ length: deal.colours }, (_, c) => c);
  const status = tried ? "You have already tried this row" : won ? "Cracked" : lost ? "Out of tries" : waiting ? "Checking" : `Try ${Math.min(tries.length + 1, deal.tries)} of ${deal.tries}`;
  return (
    <div
      className="cb-stage"
      data-look-a="codebreaker"
      data-stage-column="2"
      data-cb-stage=""
      data-level={deal.level ?? "normal"}
      data-cb-finish={end ? (end.win ? "win" : "loss") : undefined}
      data-cb-tries={tries.length}
      data-cb-marks={used}
      style={end?.style}
    >
      <PlayCount>
        <span>
          {used} / {deal.tries} tries
        </span>
        <span>Target {deal.par}</span>
      </PlayCount>
      <div ref={space} data-game-arena="codebreaker" className="cb-space">
        {g ? (
          <CodeBoard g={g} rows={rows} drop finish={end ? (id) => <CodeFinish id={id} g={g} rows={rows} win={end.win} /> : undefined}>
            {playing
              ? cur.map((c, i) =>
                  c === null ? null : (
                    <button
                      key={i}
                      type="button"
                      className="cb-lift"
                      data-cb-slot={i}
                      aria-label={`Lift peg ${i + 1}`}
                      style={{ left: pegX(g, i) - g.col / 2, top: rowMid(g, at + free.length) - g.pitch / 2, width: g.col, height: g.pitch }}
                      onClick={() => lift(i)}
                    />
                  ),
                )
              : null}
          </CodeBoard>
        ) : null}
      </div>
      <div className="cb-tray" data-cb-tray="" data-game-controls="buttons">
        <span className="sr-only" role="status">
          {status}
        </span>
        <div className="cb-tray-row">
          {colours.map((c) => (
            <TrayKey key={c} c={c} notes={notes} onPlace={place} onNote={note} disabled={!playing} />
          ))}
        </div>
        <div className="cb-rule" />
        <div className="cb-tray-row">
          {colours.map((c) => (
            <NoteKey key={c} c={c} note={notes[c]} onNote={note} disabled={!playing} />
          ))}
        </div>
      </div>
      <PlayActions>
        <PlayButton tone="steel" className="la-btn" data-cb-lift-last="" disabled={!playing || empty} onClick={liftLast}>
          Lift
        </PlayButton>
        <PlayButton tone="steel" className="la-btn" data-cb-clear="" disabled={!playing || empty} onClick={clear}>
          Clear
        </PlayButton>
        <PlayButton tone="gold" className="la-btn" data-cb-check="" disabled={!playing || !full || waiting || tried} onClick={check}>
          {tried ? "Tried" : "Check"}
        </PlayButton>
      </PlayActions>
    </div>
  );
}

/* ================================ The intro picture ================================ */

/** The board's width to its box, for the views that are not the play screen. */
function useWidth() {
  const el = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const d = el.current;
    if (!d) return;
    const read = () => setW(Math.min(MAX_W, Math.floor(d.clientWidth) || 320));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(d);
    return () => ro.disconnect();
  }, []);
  return [el, w] as const;
}

/** The reveal's word for each peg against the code. */
const TRUTH = { bead: "right", ring: "place", none: "out" } as const;

const EXAMPLE_ROWS: CodeRow[] = [
  { kind: "free", label: "Free", pegs: [1, 0, 1, 0], marks: [0, 0] },
  { kind: "free", label: "Free", pegs: [3, 4, 3, 5], marks: [1, 1] },
  { kind: "try", label: "1", pegs: [5, 4, 5, 2], marks: [1, 0] },
  { kind: "try", label: "2", pegs: [3, 3, 2, 2], marks: [2, 2] },
  { kind: "now", label: "3", pegs: [2, 3, null, null], marks: null },
];

/** A fixed picture for the round intro: Normal's board two tries in. */
function CodebreakerIntroExample() {
  const [el, w] = useWidth();
  const g = useMemo(() => (w > 0 ? codeGeometry(4, EXAMPLE_ROWS.length, w, Math.round(Math.min(330, Math.max(230, w * 0.8)))) : null), [w]);
  return (
    <div ref={el} className="cb-example" data-cb-example="">
      {g ? <CodeBoard g={g} rows={EXAMPLE_ROWS} /> : null}
    </div>
  );
}

/* ================================ The reveal ================================ */

function CodebreakerReveal({ puzzle: stored, myAnswer }: PuzzleRevealProps) {
  const deal = codebreakerDealOf(stored);
  const [el, w] = useWidth();
  const replay = useMemo(() => {
    if (!deal || !deal.code) return null;
    const limit = codebreakerTimeLimitMs(deal);
    return replayCodebreaker(deal.code, decodeCodebreakerLog(myAnswer ?? "", deal, limit).tries, deal.tries);
  }, [deal, myAnswer]);
  if (!deal) return null;
  const code = deal.code ?? null;
  const blank = new Array<null>(deal.pegs).fill(null);
  const row = (kind: "free" | "try", label: string, r: { pegs: readonly number[]; beads: number; rings: number }): CodeRow => ({
    kind,
    label,
    pegs: r.pegs,
    marks: [r.beads, r.rings],
    ...(code ? { truth: codebreakerPegMarks(code, [...r.pegs]).map((m) => TRUTH[m]) } : {}),
  });
  // The code on the gold shelf, the free rows the deal has, then the player's tries.
  const rows: CodeRow[] = [
    ...(code ? [{ kind: "code" as const, label: "Code", pegs: code, marks: null }] : []),
    ...codebreakerFreeRows(deal).map((r) => row("free", "Free", r)),
    ...Array.from({ length: deal.tries }, (_, t): CodeRow => {
      const r = replay?.rows[t];
      return r ? row("try", String(t + 1), r) : { kind: "blank", label: String(t + 1), pegs: blank, marks: null };
    }),
  ];
  // On a short phone the shelves close up (never under 31 px) before the reveal's fit shrinks the board, so the shelf
  // names stay 10 px or more; with room to spare they stand as tall as in play. 210 px: the figures, title and line.
  const room = el.current?.closest<HTMLElement>("[data-reveal-stage]")?.clientHeight ?? 0;
  const shelf = room ? Math.max(31, Math.min(46, (room - 210) / rows.length)) : 44;
  const g: CodeGeometry | null = w > 0 ? codeGeometry(deal.pegs, rows.length, w, Math.round(rows.length * shelf + 14)) : null;
  const used = replay?.rows.length ?? 0;
  const secs = replay?.crackMs != null ? Math.round(replay.crackMs / 1000) : null;
  return (
    <>
      <RevealNumbers
        testId="codebreaker"
        items={[
          { id: "tries", label: replay?.cracked ? "Cracked in" : "Tries", value: `${used} of ${deal.tries}`, tone: replay?.cracked ? "gold" : "warn" },
          { id: "par", label: "Target", value: deal.par, ...(replay?.cracked && used <= deal.par ? { tone: "good" as const } : {}) },
          secs !== null ? { id: "time", label: "Time", value: `${secs} s` } : null,
        ]}
      />
      <RevealPanel title="The code" testId="codebreaker">
        <div ref={el} className="cb-reveal-board" data-cb-reveal="">
          {g ? <CodeBoard g={g} rows={rows} /> : null}
        </div>
        <RevealCaption>{`${deal.pegs} pegs · ${deal.colours} colours${deal.repeats ? "" : " · no repeats"} · same code for everyone`}</RevealCaption>
      </RevealPanel>
    </>
  );
}

/** Stage 12's shared finish: the try that cracked it, or the tries used, from the same replay the server grades with. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = codebreakerDealOf(puzzle);
  if (!deal) return null;
  const limit = codebreakerTimeLimitMs(deal);
  const tries = decodeCodebreakerLog(answer ?? "", deal, limit).tries;
  if (!deal.code) return count(Math.min(tries.length, deal.tries), deal.tries, "tries", { one: "try" });
  const r = replayCodebreaker(deal.code, tries, deal.tries);
  // A crack reads as the mockup's toast ("Cracked on try 5"): a count of the tries would read short of its total on a
  // correct finish (puzzle-finish-check).
  if (r.cracked) return { text: `Cracked on try ${r.crackedOn ?? r.rows.length}` };
  return count(r.rows.length, deal.tries, "tries", { one: "try" });
}

export const codebreakerPuzzle: PuzzleDefinition = {
  key: "codebreaker",
  name: gameDisplayName("codebreaker"),
  category: "logic",
  // Normal's clock; each stored deal carries its level's (`timeLimitMs`, codebreakerLevels.ts).
  timeLimitMs: 120_000,
  revealMs: 6_000,
  generate: () => ({ type: "codebreaker", codebreakerRev: 1, pegs: 4, colours: 6, repeats: true, tries: 8, par: 5, timeLimitMs: 120_000, fullByMs: 40_000 }) satisfies CodebreakerPuzzleData,
  /** Graded from the try log on the server; the score is the server's. */
  check: () => false,
  revealHeading: "The code",
  IntroExample: CodebreakerIntroExample,
  Stage: CodebreakerStage,
  Reveal: CodebreakerReveal,
  achieved,
  // The round's end (December 2026 looks): the pegs lock or the rack goes dark (CodeFinish.tsx), then the peg reader. The
  // stored verdict decides it; a wrong one with every row used was lost on tries, otherwise on the clock.
  roundEnd: puzzleRoundEnd({
    outcome: (end) => {
      if (end.correct === null) return null;
      if (end.correct) return { result: "win" };
      const deal = codebreakerDealOf(end.puzzle);
      const used = deal ? decodeCodebreakerLog(end.answer, deal, codebreakerTimeLimitMs(deal)).tries.length : 0;
      return { result: "loss", cause: deal && used >= deal.tries ? "tries" : "clock" };
    },
    finishMs: { win: 3_700, loss: 3_800 },
    Box: CodebreakerBox,
    line: codebreakerLine,
  }),
};

/** The definition's parts with its help words (codebreakerText.ts), as the first half's checks read them. */
export const codebreakerPuzzleParts = { ...codebreakerPuzzle, instructions: codebreakerInstructions() };

export { CodebreakerStage, CodebreakerReveal, CodebreakerIntroExample };
