/**
 * Who Blows First's stage, reveal and intro example (blowRev 1, Number, 27 Dec 2026; docs/history/puzzles.md).
 *
 * The stage runs the shared walk (blowFirst.ts) on the round clock and records every tap ("log1:socket@t,…"); the server
 * walks the same log against the stored deal. The phone never sends a score.
 */
import { useEffect, useId, useMemo, useReducer, useRef, useState, type CSSProperties } from "react";

import { NoInstructions } from "@/components/frame/Placement";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import {
  BLOW_CLIMB,
  BLOW_DROP,
  BLOW_LEAD_IN_MS,
  BLOW_LOG_MAX,
  BLOW_REV,
  BLOW_SHIELDS,
  BLOW_TIME_MS,
  blowAdvance,
  blowDealOf,
  blowLeft,
  blowLive,
  blowShields,
  blowTap,
  blowTimeLimitMs,
  blowWon,
  bombNumber,
  decodeBlowTaps,
  encodeBlowTaps,
  replayBlow,
  type BlowEvent,
  type BlowFirstPuzzleData,
  type BlowState,
  type BlowTap,
  type Bomb,
} from "@/lib/duel/blowFirst";
import { serverNow } from "@/lib/duel/clock";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useStageState } from "@/lib/duel/stageState";
import { count, type Achieved } from "@/lib/finish/achieved";
import { soundCue } from "@/lib/fx/soundCues";
import { levelNote } from "@/lib/levels/levelNotes";
import { puzzleLevel } from "@/lib/levels/levels";
import { useRoundEnd } from "@/lib/roundEnd/moment";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { blowArt, BlowBox, BlowFinish, BlowLamps, bombLook, BlowOrb, BlowStill, preloadBlowArt } from "./blowFirstLook";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How long each moment stays up on its socket (round-clock ms). */
const HOLD = { safe: 820, wrong: 820, blast: 900 } as const;
const HOLD_ALL = 900;

/** The words over a socket after a tap or a blast: what a cut paid, by how late it was. */
export const blowWord = (e: BlowEvent): string => (e.kind === "wrong" ? "Not next!" : e.kind === "blast" ? "Too late!" : e.pay === 3 ? "Last beat!" : e.pay > 0 ? `+${e.pay}` : "Safe");

function BlowFirstStage({ puzzle, phaseStartedAt, roundNow = serverNow, locked, onSubmit, onDraftAnswer, stateKey }: PuzzleStageProps) {
  const deal = blowDealOf(puzzle);
  const key = deal ? `${phaseStartedAt}:${deal.bombs.length}:${deal.live}` : "";
  // The round's taps live outside the component (a room update cannot reset them); a stage with no round key keeps its own.
  const localKey = useId();
  const [taps, setTaps] = useStageState<BlowTap[]>(stateKey ?? `blow-local:${localKey}`, `blowTaps:${key}`, () => []);
  const clock = () => Math.floor(roundNow() - phaseStartedAt);
  // The walk so far, carried on from frame to frame and started again only when the taps under it change.
  const walk = useRef<{ key: string; taps: readonly BlowTap[]; s: BlowState } | null>(null);
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const now = (): BlowState | null => {
    if (!deal) return null;
    const t = Math.max(0, clock());
    if (walk.current?.key !== key || walk.current.taps !== taps) walk.current = { key, taps, s: replayBlow(deal, taps, Math.max(t, taps.at(-1)?.t ?? 0)) };
    else blowAdvance(deal, walk.current.s, t);
    return walk.current.s;
  };
  const shown = useRef("");
  const heard = useRef<{ key: string; events: number; beat: number }>({ key: "", events: 0, beat: 0 });
  useEffect(() => preloadBlowArt(), []);
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      const s = now();
      if (s) {
        // What is on the screen: it draws again only when that changes, not every frame.
        const next = `${s.beat}|${s.over ? 1 : 0}|${s.sockets.map((q) => `${q.id},${q.age},${blowLive(q, s.t) ? 1 : 0},${q.jamTill > s.t ? 1 : 0}`).join(";")}|${s.events.filter((e) => s.t - e.t < HOLD_ALL).length}|${s.t >= BLOW_LEAD_IN_MS ? 1 : 0}`;
        if (next !== shown.current) {
          shown.current = next;
          draw();
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [key, taps, roundNow, phaseStartedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const s = now();
  const over = s?.over ?? false;

  useEffect(() => {
    if (deal) onDraftAnswer?.(encodeBlowTaps(taps));
  }, [taps]); // eslint-disable-line react-hooks/exhaustive-deps

  // The run is over: send the log once.
  const submitted = useRef("");
  useEffect(() => {
    if (!deal || locked || !over || submitted.current === key) return;
    submitted.current = key;
    onSubmit(encodeBlowTaps(taps));
  }, [over, locked, key]); // eslint-disable-line react-hooks/exhaustive-deps

  // The beat and the blasts are heard as the clock brings them (a tap is heard as it is made).
  useEffect(() => {
    if (!s) return;
    const h = heard.current;
    if (h.key !== key) heard.current = { key, events: s.events.length, beat: s.beat };
    else {
      if (s.events.slice(h.events).some((e) => e.kind === "blast")) soundCue("blowfirst.blast");
      else if (s.beat > h.beat && !s.over) soundCue("blowfirst.beat");
      heard.current = { key, events: s.events.length, beat: s.beat };
    }
  });

  const end = useRoundEnd("blowfirst");
  const ending = end?.phase === "finish" ? end.outcome.result : null;
  useEffect(() => {
    if (ending) soundCue(ending === "win" ? "blowfirst.finish" : "blowfirst.fail");
  }, [ending]);

  // A computer's keys: 1 to 6 are the sockets, left to right and down (DESKTOP_KEYS).
  const tapRef = useRef<(i: number) => void>(() => undefined);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!/^[1-6]$/.test(e.key) || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      e.preventDefault();
      tapRef.current(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!deal || !s) return null;

  const tap = (i: number) => {
    const at = now();
    if (locked || !at || at.over || taps.length >= BLOW_LOG_MAX || i >= deal.live) return;
    const t = Math.max(clock(), taps.at(-1)?.t ?? 0, at.t);
    const e = blowTap(deal, at, i, t);
    // A press on an empty socket, or on a jammed bomb, is nothing: it is not logged.
    if (!e) return;
    const log = [...taps, { socket: i, t }];
    walk.current = { key, taps: log, s: at };
    heard.current.events = at.events.length;
    setTaps(log);
    if (e.kind === "safe") soundCue("blowfirst.cut", 1 + e.pay * 0.08);
    else soundCue("blowfirst.wrong");
    draw();
  };
  tapRef.current = tap;

  const t = s.t;
  const won = blowWon(deal, s);
  const rows = Math.ceil(deal.live / 2);
  const recent = s.events.filter((e) => t - e.t < HOLD[e.kind]);
  const lastAt = s.events.at(-1)?.socket ?? 0;
  const shake = recent.filter((e) => e.kind === "blast").at(-1);
  const togo = deal.bombs.length - s.safe - s.blasts;
  const finished = over && end;

  return (
    <div className="blw-stage" data-stage-column="blowfirst" data-blow-stage="" data-blow-outcome={over ? (won ? "win" : "loss") : ""}>
      <NoInstructions />
      <div className="blw-play" data-game-arena="tall">
        <div className="blw-fit" data-shake={shake ? shake.id & 1 : undefined}>
          <BlowLamps shields={blowShields(s)} />
          <div className="blw-rack" data-rows={rows} data-blow-rack="">
            {s.sockets.map((q, i) => {
              const live = blowLive(q, t);
              const bomb: Bomb | null = q.id >= 0 && (live || q.jamTill > t) ? deal.bombs[q.id]! : null;
              const jam = q.jamTill > t;
              const hot = Boolean(bomb && deal.tell && blowLeft(deal, q) === 1);
              const out = q.id >= 0 && q.outTill > 0;
              const mine = recent.filter((e) => e.socket === i);
              const last = mine.at(-1);
              const state = finished ? (won ? "safe" : "out") : out ? "out" : bomb ? undefined : "empty";
              return (
                <button
                  key={i}
                  type="button"
                  className="blw-cell"
                  data-blow-socket={i}
                  data-kind={bomb && !state ? bombLook(bomb) : undefined}
                  data-hot={hot || undefined}
                  data-jam={jam || undefined}
                  data-fresh={bomb && q.age === 0 ? "" : undefined}
                  data-live={live || undefined}
                  data-end={finished ? "" : undefined}
                  style={{ "--i": i } as CSSProperties}
                  disabled={locked || over}
                  aria-label={bomb ? `Socket ${i + 1}, ${bombNumber(bomb, q.age)}` : `Socket ${i + 1}, empty`}
                  onPointerDown={() => tap(i)}
                >
                  {/* A new number remounts, so each beat's step plays. */}
                  <span className="blw-orb" key={`${q.id}:${q.age}:${state ?? ""}`}>
                    <BlowOrb bomb={bomb} age={q.age} beat={s.beat} plate={deal.plates} hot={hot} jam={jam} {...(state ? { state } : {})} />
                  </span>
                  {last && !finished ? (
                    <span className="blw-note" key={`${last.kind}:${last.t}`} aria-hidden="true">
                      {last.kind === "safe" ? <img className="blw-cut" src={blowArt("cut")} alt="" /> : last.kind === "blast" ? <img className="blw-blast" src={blowArt("blast")} alt="" /> : null}
                      <span className="blw-word" data-tone={last.kind !== "safe" ? "wrong" : last.pay === 3 ? "top" : undefined}>{blowWord(last)}</span>
                    </span>
                  ) : null}
                </button>
              );
            })}
            {finished ? <BlowFinish key={end.phase} win={won} at={lastAt} rows={rows} still={end.still || end.phase === "box"} /> : null}
          </div>
          <p className="blw-togo" aria-live="off">
            <b>{togo}</b> to go
          </p>
          <span data-board-finished={over ? "" : undefined} hidden />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ The intro and the reveal */

const STILL: { bombs: Bomb[]; ages: number[] } = {
  bombs: [{ k: BLOW_DROP, n: 60, r: 10 }, { k: BLOW_DROP, n: 9, r: 1 }, { k: BLOW_CLIMB, n: 40, r: 8 }, { k: BLOW_DROP, n: 24, r: 3 }],
  ages: [4, 2, 3, 3],
};

/** The intro still: four bombs, where the biggest number but one goes first (fixed, identical every time). */
function BlowFirstIntroExample() {
  useEffect(() => preloadBlowArt(), []);
  return (
    <div className="flex w-full flex-col items-center gap-2" data-blow-example="">
      <BlowStill bombs={STILL.bombs} ages={STILL.ages} plates />
      <p className="text-center text-xs text-muted-foreground">20 loses 10 a beat, so it blows in 2 beats. The 7 has 7 beats left: leave it. Cut the 20 on its last beat.</p>
    </div>
  );
}

function runOf(deal: BlowFirstPuzzleData, answer: string | null): BlowState {
  return replayBlow(deal, answer?.startsWith("log1:") ? decodeBlowTaps(answer, blowTimeLimitMs(deal)).taps : []);
}

function BlowFirstReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const deal = blowDealOf(puzzle);
  const run = useMemo(() => (deal ? runOf(deal, myAnswer) : null), [deal, myAnswer]);
  if (!deal || !run) return null;
  const cuts = run.events.filter((e) => e.kind !== "wrong");
  return (
    <>
      <RevealNumbers
        testId="blowfirst"
        items={[
          { id: "safe", label: "Made safe", value: `${run.safe} of ${deal.bombs.length}`, tone: "good" },
          { id: "last", label: "On the last beat", value: run.last, tone: "gold" },
          { id: "wrong", label: "Wrong taps", value: run.wrong, tone: run.wrong ? "warn" : "good" },
          { id: "blasts", label: "Blew up", value: run.blasts, tone: run.blasts ? "warn" : "good" },
        ]}
      />
      {cuts.length ? (
        <RevealPanel title="Bomb by bomb" testId="blowfirst">
          <RevealBars
            testId="blowfirst"
            label="How late you cut each bomb"
            bars={cuts.map((e, i) =>
              e.kind === "safe"
                ? { share: Math.max(0.12, e.pay / 3), text: String(e.shown), tone: e.pay === 3 ? ("gold" as const) : e.pay ? ("good" as const) : ("slow" as const), label: `Bomb ${i + 1}: cut on ${e.shown}, ${e.left === 1 ? "its last beat" : `${e.left} beats left`}` }
                : { share: 0.06, text: "0", tone: "miss" as const, label: `Bomb ${i + 1}: blew up` },
            )}
          />
          <RevealCaption>The number you cut each on · gold is the last beat</RevealCaption>
        </RevealPanel>
      ) : null}
    </>
  );
}

/** The shared finish in plain words: the bombs made safe, from the same walk the server runs. */
function achieved(puzzle: unknown, answer: string): Achieved | null {
  const deal = blowDealOf(puzzle);
  return deal ? count(runOf(deal, answer).safe, deal.bombs.length, "bombs") : null;
}

/** The deal is blowFirst.server.ts's `generateBlowFirst(gameSeed, level)`. */
export const blowFirstPuzzle: PuzzleDefinition = {
  key: "blowfirst",
  name: gameDisplayName("blowfirst"),
  category: "number",
  timeLimitMs: BLOW_TIME_MS,
  /** Graded from the tap log, so any answer "passes" check(); the score is the server's. */
  check: () => true,
  revealHeading: "Your cuts",
  introLine: (puzzle) => levelNote("blowfirst", puzzleLevel(puzzle)),
  achieved,
  generate: () => ({ type: "blowfirst", blowRev: BLOW_REV, bombs: [], live: 5, plates: true, tell: false }),
  IntroExample: BlowFirstIntroExample,
  Stage: BlowFirstStage,
  Reveal: BlowFirstReveal,
  roundEnd: puzzleRoundEnd({
    // The finish rule read from the run's own walk (the server grades the same log).
    outcome: ({ puzzle, answer }) => {
      const deal = blowDealOf(puzzle);
      if (!deal) return null;
      const run = runOf(deal, answer);
      // Every bomb is cut or blows well inside the clock, so the only loss is the last lamp going out.
      return blowWon(deal, run) ? { result: "win" } : { result: "loss", cause: "answer" };
    },
    line: ({ extra: { safe, total, last } }) => (typeof safe !== "number" || typeof total !== "number" ? null : safe === total && typeof last === "number" ? `${last} of ${total} on the last beat` : `${safe} of ${total} bombs made safe`),
    finishMs: { win: 3_600, loss: 3_200 },
    Box: BlowBox,
  }),
};

export { BlowFirstStage, BlowFirstReveal, BlowFirstIntroExample };
