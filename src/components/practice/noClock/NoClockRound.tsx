/**
 * A practice round with no clock (Joe's signed sheets r2-nc-3 to r2-nc-11, 25 Dec 2026; docs/build-dec-2026/no-clock/README.md):
 * the lights full up, the board out of them, Show answer asked once, the answer, and the end. Loaded on its own.
 *
 * It is a screen of its own so that nothing timed practice records can be reached from it: no best, star, goal, challenge,
 * hill, pass, saved run or replay is imported here. The server is what enforces it (noClock.server.ts); this screen has no
 * score to show, because it is never sent one.
 */
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { FitText } from "@/components/app/FitText";
import { GameLayout, PhoneShell } from "@/components/duel/PhoneShell";
import { loadPracticeReveal, PracticeGameStage, PuzzleHelp } from "@/components/practice/practiceRound";
import { useRoundEndSequence } from "@/components/roundEnd/useRoundEndSequence";
import { Button, LoadingLine } from "@/design/components";
import { puzzleName, puzzlePrepMs } from "@/lib/duel/catalogue";
import { useGameDef } from "@/lib/duel/gameLoader";
import { setLongRound } from "@/lib/duel/longRound";
import type { MovesView } from "@/lib/duel/moves";
import { NO_CLOCK_LIMIT_MS, type NoClockFact, type NoClockResult } from "@/lib/duel/noClock";
import { NoClockAnswerContext } from "@/lib/duel/noClockAnswer";
import { practiceCheckMovesFn, practiceCheckWordFn, practiceNoClockEndFn, practiceNoClockStartFn } from "@/lib/duel/practice.functions";
import { clearStageState } from "@/lib/duel/stageState";
import { useReducedMotion } from "@/lib/motion";
import { LEVEL_LABEL, levelOfPuzzle, puzzleLevel } from "@/lib/levels/levels";
import { noteRoundEnded } from "@/lib/roundEnd/run";
import type { RoundEndResult } from "@/lib/roundEnd/result";
import { playLock } from "@/lib/sound";
import type { SubmitMeta } from "@/puzzles/types";

import { dealNoClock, type NoClockDeal, type NoClockPress } from "./deal";
import { answerLine, answersOnBoard, NoClockAnswer } from "./NoClockAnswer";
import { NoClockHeader } from "./NoClockHeader";
import "./no-clock.css";

/** "No clock, no score" is up at least this long, so it is read; then the board shows through it, and it goes. */
export const LIGHTS_READ_MS = 800;
export const LIGHTS_THROUGH_MS = 300;
export const LIGHTS_OUT_MS = 400;
/** A deal this slow offers a way out (as MakingPuzzle's). */
const SLOW_DEAL_MS = 4_000;
/** A game with no finish of its own holds its board this long before the sheet. */
const PLAIN_HOLD_MS = 900;
const TICK_MS = 100;

/** lights: "No clock, no score" is up, no board yet. through: the board is under it. play: the round. */
type Phase = "lights" | "through" | "play" | "ask" | "ending" | "end" | "answer";
type Trouble = "deal" | "slow" | "send" | null;

interface Round extends NoClockDeal {
  key: string;
  startedAt: number;
}

let rounds = 0;

export default function NoClockRound({ press, onLeave, onTimed, onMusic }: {
  press: NoClockPress;
  /** Back to the game's page. */
  onLeave: () => void;
  /** "Play it timed": a fresh puzzle, for a score. */
  onTimed: () => void;
  /** The round whose music plays, or null (the route owns round music). */
  onMusic: (key: string | null) => void;
}) {
  const { type, level } = press;
  const name = puzzleName(type);
  const still = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("lights");
  const [round, setRound] = useState<Round | null>(null);
  const [trouble, setTrouble] = useState<Trouble>(null);
  const [result, setResult] = useState<NoClockResult | null>(null);
  /** The player asked for the answer: no finish plays, and the sheet is the answer's. */
  const [shown, setShown] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const draft = useRef("");
  const start = useRef<Promise<string | undefined>>(Promise.resolve(undefined));
  const sent = useRef<{ answer: string; shown: boolean; meta?: SubmitMeta | undefined } | null>(null);
  const alive = useRef(true);
  const turn = useRef(0);

  // The move lists have a no-clock round's room while this screen is up, and only then.
  useLayoutEffect(() => {
    alive.current = true;
    setLongRound(true);
    // The picture of the pale page goes once this screen has been drawn under it.
    const frame = requestAnimationFrame(() => requestAnimationFrame(press.release));
    return () => {
      alive.current = false;
      cancelAnimationFrame(frame);
      press.release();
      setLongRound(false);
    };
  }, [press]);
  useEffect(() => () => onMusic(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (phase !== "play" && phase !== "ask" && phase !== "through") return;
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, [phase]);

  const begin = useCallback(
    async (deal: Promise<NoClockDeal | null>) => {
      const mine = ++turn.current;
      const here = () => alive.current && mine === turn.current;
      onMusic(null);
      setPhase("lights");
      setTrouble(null);
      setResult(null);
      setShown(false);
      setHelpOpen(false);
      sent.current = null;
      draft.current = "";
      const read = wait(LIGHTS_READ_MS);
      const slow = window.setTimeout(() => here() && setTrouble("slow"), SLOW_DEAL_MS);
      const made = await deal;
      window.clearTimeout(slow);
      if (!here()) return;
      if (!made) return setTrouble("deal");
      setTrouble(null);
      await read;
      if (!here()) return;
      // Its own key on every visit: a stage may resume what an earlier page kept under the same one (FeedbackStage).
      const key = `practice-noclock-${Date.now().toString(36)}-${++rounds}`;
      clearStageState(key);
      const cover = still ? 0 : LIGHTS_THROUGH_MS + LIGHTS_OUT_MS;
      // The board's own time starts as the light leaves it (Matchmaker's opening look is seen whole).
      const startedAt = Date.now() + (puzzlePrepMs(made.puzzle) > 0 ? cover : 0);
      setNow(Date.now());
      setRound({ ...made, key, startedAt });
      setPhase("through");
      onMusic(key);
      await wait(still ? 0 : LIGHTS_THROUGH_MS);
      if (!here()) return;
      start.current = practiceNoClockStartFn({ data: { sealed: made.sealed } }).then(
        (r) => r.start,
        () => undefined,
      );
      setPhase("play");
      // What the answer is drawn with, so it is in memory by the time it is asked for.
      if (!answersOnBoard(made.puzzle)) void loadPracticeReveal().catch(() => undefined);
    },
    [still, onMusic],
  );
  useEffect(() => void begin(press.deal), [press]); // eslint-disable-line react-hooks/exhaustive-deps

  const end = async (answer: string, asked: boolean, meta?: SubmitMeta) => {
    if (!round || (sent.current && trouble !== "send")) return;
    const mine = turn.current;
    sent.current = { answer, shown: asked, meta };
    setTrouble(null);
    setShown(asked);
    setPhase("ending");
    onMusic(null);
    if (!asked) {
      playLock();
      noteRoundEnded(type, { answer, by: "submit" });
    }
    const token = await start.current;
    try {
      const got = await practiceNoClockEndFn({
        data: {
          puzzle: round.puzzle,
          sealed: round.sealed,
          answer,
          shown: asked,
          extra: { reactionAvgMs: meta?.reactionAvgMs ?? undefined, correctCount: meta?.correctCount ?? undefined, errors: meta?.errors ?? undefined },
          ...(token ? { start: token } : {}),
        },
      });
      if (!alive.current || mine !== turn.current) return;
      setResult(got as NoClockResult);
      if (asked) setPhase("answer");
    } catch {
      if (alive.current && mine === turn.current) setTrouble("send");
    }
  };

  const verdict: RoundEndResult | null = result && !shown ? { correct: result.solved, score: result.solved ? 1 : 0, msRemaining: 1, answer: result.answer, extra: null } : null;
  const finish = useRoundEndSequence({
    key: round && !shown && phase !== "answer" && phase !== "lights" ? round.key : null,
    puzzle: round?.puzzle,
    answered: result?.puzzle,
    playing: phase === "through" || phase === "play" || phase === "ask",
    result: verdict,
    needsResult: true,
  });
  const definition = useGameDef(type);
  // The game's own finish is over (its box would be next): the pale end sheet takes the box's place, and has no score.
  const finished = finish.layer !== null || finish.finished;
  const plain = definition !== null && !definition.roundEnd;
  useEffect(() => {
    if (phase !== "ending" || !result || shown) return;
    if (finished) return setPhase("end");
    if (!plain) return;
    const timer = window.setTimeout(() => setPhase("end"), PLAIN_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [phase, result, shown, finished, plain]);

  const again = () => void begin(dealNoClock(type, level));
  const retry = () => (trouble === "send" && sent.current ? void end(sent.current.answer, sent.current.shown, sent.current.meta) : again());
  const puzzle = round?.puzzle ?? null;
  const answering = phase === "answer" && result !== null;
  const onBoard = puzzle !== null && answersOnBoard(puzzle);

  return (
    <Suspense fallback={null}>
      <PhoneShell constrained gameScreen play noClock gameType={type}>
        <GameLayout
          label="No clock"
          title={name}
          header={
            <NoClockHeader
              type={type}
              name={name}
              onHelp={() => setHelpOpen(true)}
              onLeave={onLeave}
              action={
                phase === "play" ? (
                  <button type="button" data-no-clock-show="" className="nc-show" onClick={() => setPhase("ask")}>
                    Show answer
                  </button>
                ) : null
              }
            />
          }
          beforeGame={round && puzzle?.type === "balance" ? <div id={`balance-progress-${round.key}`} className="h-3 w-full shrink-0" /> : undefined}
          locked={phase !== "play" && phase !== "through"}
          held
          overlay={
            // On its own: while its code loads, the pale header stays where it is.
            <Suspense fallback={null}>
              <PuzzleHelp type={type} open={helpOpen} onClose={() => setHelpOpen(false)} level={puzzle ? levelOfPuzzle(puzzle) : null} />
            </Suspense>
          }
        >
          {round && puzzle && (!answering || onBoard) ? (
            <Suspense fallback={null}>
            <NoClockAnswerContext.Provider value={answering ? result.puzzle : null}>
              <PracticeGameStage
                key={round.key}
                steady={false}
                stateKey={round.key}
                practice
                puzzle={puzzle}
                phaseStartedAt={round.startedAt}
                roundNow={Date.now}
                now={now}
                locked={phase === "ending" || phase === "end" || phase === "answer"}
                onSubmit={(answer, meta) => void end(answer, false, meta)}
                onDraftAnswer={(answer) => {
                  if (!sent.current) draft.current = answer;
                }}
                checkWord={(word, found, path) => practiceCheckWordFn({ data: { puzzle, word, found, path: path ?? [], sealed: round.sealed } })}
                checkMoves={async (moves) => (await practiceCheckMovesFn({ data: { puzzle, sealed: round.sealed, moves } })) as MovesView | null}
              />
            </NoClockAnswerContext.Provider>
            </Suspense>
          ) : null}
        </GameLayout>
        <span aria-hidden="true" className="nc-frame" />
        {answering && !onBoard ? <NoClockAnswer result={result} /> : null}
        <LightsUp phase={phase} busy={trouble === null} />
        {trouble ? (
          <Foot title={trouble === "deal" ? `Couldn’t get a ${name} game. Check your signal, then try again.` : trouble === "slow" ? "This is taking longer than usual." : "Couldn’t reach Joulz. Check your signal, then try again."}>
            <InkButton onClick={retry} data-no-clock-retry="">
              Try again
            </InkButton>
            <InkButton quiet onClick={onLeave}>
              Leave
            </InkButton>
          </Foot>
        ) : phase === "ask" ? (
          <Foot title="Show the answer? This ends the puzzle." onEscape={() => setPhase("play")}>
            <InkButton onClick={() => void end(draft.current, true)} data-no-clock-show-it="">
              Show it
            </InkButton>
            <InkButton quiet onClick={() => setPhase("play")} data-no-clock-keep="">
              Keep going
            </InkButton>
          </Foot>
        ) : phase === "ending" && shown ? (
          <Foot title="Getting the answer">
            <LoadingLine label="" size={24} />
          </Foot>
        ) : answering ? (
          <Foot title={answerLine(result.puzzle)} data-no-clock-answer-foot="">
            <InkButton onClick={again} data-no-clock-again="">
              Another one
            </InkButton>
            <InkButton quiet onClick={onLeave} data-no-clock-done="">
              Done
            </InkButton>
          </Foot>
        ) : phase === "end" && result ? (
          <EndSheet
            solved={result.solved}
            placed={type === "numline"}
            facts={[...result.facts, { label: "Level", value: LEVEL_LABEL[puzzleLevel(result.puzzle)] }]}
            onAgain={again}
            onTimed={onTimed}
            onAnswer={() => setPhase("answer")}
          />
        ) : null}
      </PhoneShell>
    </Suspense>
  );
}

const wait = (ms: number) => new Promise<void>((go) => window.setTimeout(go, ms));

/** The lights full up: "No clock, no score" over the play area, until the board comes out of them. */
function LightsUp({ phase, busy }: { phase: Phase; busy: boolean }) {
  const on = phase === "lights" || phase === "through";
  const [there, setThere] = useState(on);
  useEffect(() => {
    if (on) return setThere(true);
    const timer = window.setTimeout(() => setThere(false), LIGHTS_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [on]);
  if (!on && !there) return null;
  return (
    <div role="status" data-no-clock-lights={on ? phase : "out"} aria-busy={phase === "lights" && busy} data-skin="room" className="nc-lights">
      <p className="nc-lights-title">
        No clock, <br />
        no score
      </p>
      <p className="nc-lights-line">Take as long as you like.</p>
    </div>
  );
}

function InkButton({ quiet = false, children, onClick, ...data }: { quiet?: boolean; children: ReactNode; onClick: () => void } & Record<`data-${string}`, string>) {
  return (
    <button type="button" className="nc-ink" data-quiet={quiet ? "" : undefined} onClick={onClick} {...data}>
      <FitText>{children}</FitText>
    </button>
  );
}

/** The pale foot: one line and two buttons, the board still in view above it. */
function Foot({ title, children, onEscape, ...data }: { title: string; children: ReactNode; onEscape?: () => void } & Record<`data-${string}`, string>) {
  const sheet = useSheetFocus(onEscape);
  return (
    <section ref={sheet} tabIndex={-1} role="dialog" aria-label={title} data-no-clock-foot="" data-skin="room" className="nc-foot" {...data}>
      <h2 data-wrap-ok="" className="nc-foot-title">{title}</h2>
      <div className="nc-two">{children}</div>
    </section>
  );
}

function EndSheet({ solved, placed, facts, onAgain, onTimed, onAnswer }: { solved: boolean; placed: boolean; facts: NoClockFact[]; onAgain: () => void; onTimed: () => void; onAnswer: () => void }) {
  const sheet = useSheetFocus();
  const title = placed ? "Placed, in your own time" : solved ? "Solved, in your own time" : "Not solved this time";
  return (
    <section ref={sheet} tabIndex={-1} role="dialog" aria-label={title} data-no-clock-end={solved ? "solved" : "unsolved"} data-skin="room" className="nc-end">
      <h2 data-wrap-ok="" className="nc-end-title">{title}</h2>
      <dl className="nc-facts" data-n={facts.length}>
        {facts.map((fact) => (
          <div key={fact.label}>
            <dt>{fact.label}</dt>
            <dd>
              <FitText>{fact.value}</FitText>
            </dd>
          </div>
        ))}
      </dl>
      <div className="nc-two">
        <InkButton onClick={onAgain} data-no-clock-again="">
          Another one
        </InkButton>
        {solved || placed ? (
          <Button variant="gold" size={52} onClick={onTimed} data-no-clock-timed="">
            Play it timed
          </Button>
        ) : (
          <InkButton quiet onClick={onAnswer} data-no-clock-see="">
            See the answer
          </InkButton>
        )}
      </div>
      <p className="nc-end-note">No clock, so nothing was scored.</p>
    </section>
  );
}

/** A sheet takes the focus as it opens (a screen reader reads it); Escape is its way back where it has one. */
function useSheetFocus(onEscape?: () => void) {
  const sheet = useRef<HTMLElement | null>(null);
  const back = useRef(onEscape);
  back.current = onEscape;
  useEffect(() => {
    sheet.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") back.current?.();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return sheet;
}
