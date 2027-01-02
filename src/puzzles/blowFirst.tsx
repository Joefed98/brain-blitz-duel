/**
 * Who Blows First's stage, reveal and intro example (Number, 27 Dec 2026, blowRev 2 since 30 Dec 2026; docs/history/puzzles.md).
 *
 * The stage runs the shared walk (blowFirst.ts) on the round clock and records every tap ("log1:socket@t,…"); the server
 * walks the same log against the stored deal. The phone never sends a score.
 */
import { sameLockedBoard } from "./sameLockedBoard";
import { memo, useEffect, useId, useMemo, useReducer, useRef, useState, type CSSProperties } from "react";

import { NoInstructions } from "@/components/frame/Placement";
import { RevealBars, RevealCaption, RevealNumbers, RevealPanel } from "@/components/puzzles/SpeedRevealKit";
import {
  BLOW_CALL_SHUT,
  BLOW_CLIMB,
  BLOW_DROP,
  BLOW_LEAD_IN_MS,
  BLOW_LOG_MAX,
  BLOW_REV_DEALT,
  BLOW_SHIELDS,
  BLOW_TIME_MS,
  blowAdvance,
  blowDealOf,
  blowGoing,
  blowLeft,
  blowLive,
  blowShields,
  blowSlips,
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
import { blowArt, BlowBox, bombPlate, BlowFinish, BlowLamps, bombLook, BlowOrb, BlowRing, BlowStill, preloadBlowArt } from "./blowFirstLook";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** How long each moment stays up on its socket (round-clock ms). */
const HOLD = { safe: 820, wrong: 1_000, blast: 1_400, call: 1_200 } as const;
const HOLD_ALL = 1_400;

/** The words over a socket after a tap, a call or a blast: what a cut paid, by how late it was. */
const CALLED = { right: "Called it!", wrong: "Not first!", missed: "Call missed!" } as const;
export const blowWord = (e: BlowEvent): string => (e.kind === "call" ? CALLED[e.how] : e.kind === "wrong" ? "Not next!" : e.kind === "blast" ? "Too late!" : e.pay === 3 ? "Last beat! +3" : e.pay > 0 ? `+${e.pay}` : "Safe");

/** Cuts on the last beat in a row, up to the event at `i`: a call named right on the way keeps the run going. */
export function blowRow(events: readonly BlowEvent[], i: number): number {
  let n = 0;
  for (let k = i; k >= 0; k--) {
    const e = events[k]!;
    if (e.kind === "safe" && e.pay === 3) n += 1;
    else if (!(e.kind === "call" && e.how === "right")) break;
  }
  return n;
}
/** Did it put a lamp out? */
const lampOut = (e: BlowEvent): boolean => e.kind === "wrong" || e.kind === "blast" || (e.kind === "call" && e.how !== "right");

/** The socket a moment shows on: a wrong call's is the one that was tapped. */
const spotOf = (e: BlowEvent): number => (e.kind === "call" && e.how === "wrong" ? e.other : e.socket);
const toneOf = (e: BlowEvent): string | undefined => (e.kind === "call" ? (e.how === "right" ? "top" : "wrong") : e.kind !== "safe" ? "wrong" : e.pay === 3 ? "top" : undefined);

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
  const heard = useRef<{ key: string; events: number; beat: number; call: number }>({ key: "", events: 0, beat: 0, call: -1 });
  useEffect(() => preloadBlowArt(), []);
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      const s = now();
      if (s) {
        // What is on the screen: it draws again only when that changes, not every frame.
        const next = `${s.beat}|${s.over ? 1 : 0}|${s.sockets.map((q) => `${q.id},${q.age},${blowLive(q, s.t) ? 1 : 0},${q.jamTill > s.t ? 1 : 0}`).join(";")}|${s.events.filter((e) => s.t - e.t < HOLD_ALL).length}|${s.t >= BLOW_LEAD_IN_MS ? 1 : 0}|${s.call ? `${s.call.first},${s.call.other}` : ""}`;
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

  // The beat, a call and the blasts are heard as the clock brings them (a tap is heard as it is made).
  useEffect(() => {
    if (!s) return;
    const h = heard.current;
    const call = s.call ? s.call.beat : -1;
    if (h.key === key) {
      const fresh = s.events.slice(h.events);
      if (fresh.some((e) => e.kind === "blast")) soundCue("blowfirst.blast");
      else if (fresh.some((e) => e.kind === "call" && e.how === "missed")) soundCue("blowfirst.wrong");
      else if (call >= 0 && call !== h.call) soundCue("blowfirst.call");
      else if (s.beat > h.beat && !s.over) soundCue("blowfirst.beat");
    }
    heard.current = { key, events: s.events.length, beat: s.beat, call };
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
    else if (e.kind === "call" && e.how === "right") soundCue("blowfirst.named");
    else soundCue("blowfirst.wrong");
    draw();
  };
  tapRef.current = tap;

  const t = s.t;
  const won = blowWon(deal, s);
  const rows = Math.ceil(deal.live / 2);
  const recent = s.events.filter((e) => t - e.t < HOLD[e.kind]);
  // The lamp that has just gone out, and the flash that goes with it.
  const slip = recent.filter(lampOut).at(-1);
  const lastEvent = s.events.at(-1);
  const lastAt = lastEvent ? spotOf(lastEvent) : 0;
  const shake = recent.filter((e) => e.kind === "blast").at(-1);
  const togo = deal.bombs.length - s.safe - s.blasts;
  const finished = over && end;
  const call = over ? null : s.call;
  // How much of the call's time is left, in beats.
  const callLeft = call ? blowLeft(deal, s.sockets[call.first]!) - BLOW_CALL_SHUT : 0;

  return (
    <div className="blw-stage" data-stage-column="blowfirst" data-blow-stage="" data-blow-outcome={over ? (won ? "win" : "loss") : ""}>
      <NoInstructions />
      <div className="blw-play" data-game-arena="tall">
        <div className="blw-fit" data-shake={shake ? shake.id & 1 : undefined} data-calling={call ? "" : undefined}>
          {/* The beat, felt: both rails of the crate light and run down to the next one. */}
          {!over && t >= BLOW_LEAD_IN_MS ? (
            <span className="blw-pulse" key={s.beat} aria-hidden="true">
              <i />
              <i />
            </span>
          ) : null}
          {slip && !finished ? <span className="blw-hurt" key={`hurt:${slip.t}`} aria-hidden="true" /> : null}
          <BlowLamps shields={blowShields(s)} {...(slip ? { lost: slip.t } : {})} />
          <div className="blw-rack" data-rows={rows} data-blow-rack="">
            {s.sockets.map((q, i) => {
              const live = blowLive(q, t);
              const bomb: Bomb | null = q.id >= 0 && (live || q.jamTill > t) ? deal.bombs[q.id]! : null;
              const jam = q.jamTill > t;
              // In its grace (blowRev 2) it holds the number it blows from, white hot.
              const going = Boolean(bomb && blowGoing(deal, q));
              const age = going ? q.age - 1 : q.age;
              // Easy alone shows how near the end a bomb is: warm with two beats left, hot on the last.
              const left = bomb && deal.tell ? blowLeft(deal, q) : 9;
              const hot = left <= 1;
              const out = q.id >= 0 && q.outTill > 0;
              const mine = recent.filter((e) => spotOf(e) === i);
              const last = mine.at(-1);
              const row = last?.kind === "safe" && last.pay === 3 ? blowRow(s.events, s.events.indexOf(last)) : 0;
              // After a wrong name, which of the two it was.
              const other = recent.find((e) => e.kind === "call" && e.how === "wrong" && e.socket === i);
              const blown = out && !finished ? deal.bombs[q.id]! : null;
              const ringed = Boolean(call && bomb && (i === call.first || i === call.other));
              const named = Boolean(bomb && q.named && !over);
              const state = finished ? (won ? "safe" : "out") : out ? "out" : bomb ? undefined : "empty";
              return (
                <button
                  key={i}
                  type="button"
                  className="blw-cell"
                  data-blow-socket={i}
                  data-kind={bomb && !state ? bombLook(bomb) : undefined}
                  data-hot={hot || undefined}
                  data-warm={left === 2 || undefined}
                  data-going={going || undefined}
                  data-jam={jam || undefined}
                  data-fresh={bomb && q.age === 0 ? "" : undefined}
                  data-live={live || undefined}
                  data-call={ringed ? "open" : named ? "named" : undefined}
                  data-end={finished ? "" : undefined}
                  style={{ "--i": i } as CSSProperties}
                  disabled={locked || over}
                  aria-label={bomb ? `Socket ${i + 1}, ${bombNumber(bomb, q.age)}${ringed ? ", ringed: tap it if it blows first" : named ? ", named first" : ""}` : `Socket ${i + 1}, empty`}
                  onPointerDown={() => tap(i)}
                >
                  {/* A new number remounts, so each beat's step plays. */}
                  <span className="blw-orb" key={`${q.id}:${age}:${state ?? ""}`}>
                    <BlowOrb bomb={bomb} age={age} beat={s.beat} plate={deal.plates} hot={hot} jam={jam} {...(state ? { state } : {})} />
                  </span>
                  {/* What blew: the number it stood on and what it did next. */}
                  {blown ? (
                    <span className="blw-was" aria-hidden="true">
                      {bombNumber(blown, q.age - 1)}
                      <i>{bombPlate(blown)}</i>
                    </span>
                  ) : null}
                  {ringed || named ? <BlowRing open={ringed} /> : null}
                  {other && !last && !finished ? (
                    <span className="blw-note" key={`was:${other.t}`} aria-hidden="true">
                      <span className="blw-word" data-long="">This one first</span>
                    </span>
                  ) : null}
                  {last && !finished ? (
                    <span className="blw-note" key={`${last.kind}:${last.t}`} aria-hidden="true">
                      {last.kind === "safe" ? <img className="blw-cut" src={blowArt("cut")} alt="" /> : last.kind === "blast" ? <img className="blw-blast" src={blowArt("blast")} alt="" /> : last.kind === "call" && last.how === "right" ? <i className="blw-lock" /> : null}
                      <span className="blw-word" data-tone={toneOf(last)} data-long={lampOut(last) ? "" : undefined}>
                        {blowWord(last)}
                        {lampOut(last) ? <small>1 lamp out</small> : row >= 3 ? <small>{row} in a row</small> : null}
                      </span>
                    </span>
                  ) : null}
                </button>
              );
            })}
            {finished ? <BlowFinish key={end.phase} close={!won && togo <= 1} win={won} at={lastAt} rows={rows} still={end.still || end.phase === "box"} /> : null}
          </div>
          <div className="blw-foot">
            <p className="blw-togo" aria-live="off" data-under={call ? "" : undefined}>
              <b>{togo}</b> to go
            </p>
            {call ? (
              <p className="blw-ask" data-blow-ask="">
                Which blows first?
                <i style={{ "--left": callLeft / (deal.callAt - BLOW_CALL_SHUT) } as CSSProperties} />
              </p>
            ) : null}
          </div>
          <span data-board-finished={over ? "" : undefined} hidden />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ The intro and the reveal */

const STILL: { bombs: Bomb[]; ages: number[] } = {
  bombs: [{ k: BLOW_DROP, n: 60, r: 10 }, { k: BLOW_DROP, n: 9, r: 1 }, { k: BLOW_CLIMB, n: 40, r: 8 }, { k: BLOW_DROP, n: 24, r: 3 }],
  ages: [3, 2, 3, 3],
};

/** The intro still: four bombs with a call open, where the bigger of the two goes first (fixed, identical every time). */
function BlowFirstIntroExample() {
  useEffect(() => preloadBlowArt(), []);
  return (
    <div className="flex w-full flex-col items-center gap-2" data-blow-example="">
      <BlowStill bombs={STILL.bombs} ages={STILL.ages} plates call={[0, 1]} />
      <p className="text-center text-xs text-muted-foreground">Two bombs ringed: name the one that blows first. 30 loses 10 a beat, so 3 beats; the 7 loses 1, so 7. Tap the 30, then cut it on its last beat.</p>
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
  const cuts = run.events.filter((e) => e.kind === "safe" || e.kind === "blast");
  return (
    <>
      <RevealNumbers
        testId="blowfirst"
        items={[
          { id: "safe", label: "Made safe", value: `${run.safe} of ${deal.bombs.length}`, tone: "good" },
          { id: "last", label: "On the last beat", value: run.last, tone: "gold" },
          { id: "called", label: "Named first", value: `${run.called} of ${deal.calls.length}`, tone: run.called === deal.calls.length ? "gold" : "warn" },
          { id: "slips", label: "Lamps out", value: Math.min(BLOW_SHIELDS, blowSlips(run)), tone: blowSlips(run) ? "warn" : "good" },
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
          <RevealCaption>Your cuts · Gold marks the last beat · 0 means a blast</RevealCaption>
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
  generate: () => ({ type: "blowfirst", blowRev: BLOW_REV_DEALT, bombs: [], live: 5, plates: true, tell: false, calls: [], callAt: 4, callGap: [2, 5] }),
  IntroExample: BlowFirstIntroExample,
  Stage: memo(BlowFirstStage, sameLockedBoard),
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
