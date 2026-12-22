/**
 * Bomb Defusal's stage for `bombVersion 4` (lib/duel/attentionPlay/bombDefusal.ts): the drawn case and the clue cards as
 * before, on a panel that changes. A cut's change shows on the case the moment it is made; Defuse reads the steps against
 * the clues (public, so the phone reads them itself; the server replays the same log); a failed attempt names the first
 * clue it broke, puts the panel back and holds the case for a moment while the clock runs on. Expert's steps are read as
 * they are made. Plain drawing only: the look is built later.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { useGoalText } from "@/components/duel/GameFrame";
import { useOwnClock } from "@/lib/gameFrame/frameTimer";
import { BEAT_CLEAR_MS, FinishStamp, SOLVE_FINISH_MS, useFamilyFinish, useLandedVerdict } from "@/components/puzzles/familyFinish";
import { attnSound, lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { RevealStats } from "@/components/puzzles/attention/RevealParts";
import { Button } from "@/components/ui/button";
import {
  BOMB_RESTORE_MS,
  bombFirstBreak,
  bombPanelOf,
  bombPlay,
  bombPlayClues,
  encodeBombLog,
  replayBombPlay,
} from "@/lib/duel/attentionPlay/bombDefusal";
import { cutAction, decodeBombActions, isCut, pressAction, type BombAction } from "@/lib/duel/bomb";
import { bombClueCards } from "@/lib/duel/bombClues";
import { useStageState } from "@/lib/duel/stageState";
import { BOMB_TIME_MS } from "@/lib/duel/types";
import { useGameKeys } from "@/lib/desktop";
import { holdForFamilyFinish } from "@/lib/fx/finishMoment";
import { gameFx } from "@/lib/fx/kit";
import { playLock } from "@/lib/sound";
import { perfectMomentName } from "@/lib/words/moments";
import { bombActionAllowed, displayButtons, ledText, StepPicture, BombLamp } from "./bombDefusal";
import { CaseBoard, CaseReveal } from "./bombCaseStage";
import { soundCue } from "./logicFx";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

/** The last failed attempt: the card it broke, the step that broke it, and when the case is free again. */
interface Failure {
  rule: number;
  step: number;
  until: number;
}

export function BombPlayStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey = "bomb" }: PuzzleStageProps) {
  const bomb = puzzle.type === "bomb" ? puzzle : null;
  const play = bombPlay(puzzle);
  const [attempts, setAttempts] = useStageState<BombAction[][]>(stateKey, "bombAttempts", () => []);
  const [actions, setActions] = useStageState<BombAction[]>(stateKey, "bombActions", () => []);
  const [failure, setFailure] = useStageState<Failure | null>(stateKey, "bombFailure", () => null);
  const [frozenAt, setFrozenAt] = useState<number | null>(null);
  const [blastAt, setBlastAt] = useState<number | null>(null);
  const [caseWon, setCaseWon] = useState(false);
  const submitted = useRef(false);
  const clues = useMemo(() => (bomb && bombPlayClues(bomb)) || [], [bomb]);
  const cards = useMemo(() => (bomb && bombClueCards(bomb.rules)) || [], [bomb]);
  const buttons = useMemo(() => (bomb ? displayButtons(bomb, true) : []), [bomb]);
  const steps = bomb?.stepCount ?? 0;
  const limitMs = bomb?.timeLimitMs ?? BOMB_TIME_MS;
  const held = !!failure && now < failure.until;
  const checks = !!play?.checks;
  const verdict = useLandedVerdict("bomb");
  const defused = verdict === true && submitted.current;

  useOwnClock(true);
  const counter = `Steps ${actions.length}/${steps}${attempts.length && !submitted.current ? ` · ${attempts.length} failed` : ""}`;
  useGoalText(counter);
  const goOff = () => {
    setBlastAt((at) => {
      if (at !== null) return at;
      attnSound("bomb.blast", { volume: 0.8 });
      return performance.now();
    });
  };
  useEffect(() => {
    if (verdict === false && submitted.current) goOff();
  }, [verdict]);
  useBoardFinish({
    win: (fin) => {
      lightBoardFinish(fin);
      setCaseWon(true);
      attnSound("bomb.caseSafe", { volume: 0.7 });
      if (!fin.reduced) gameFx("win", document.querySelector("[data-bomb-case-board] .bomb-case-wrap"), { silent: true });
      return fin.reduced ? 240 : 1200;
    },
    loss: (fin) => {
      lightBoardFinish(fin);
      goOff();
      return fin.reduced ? 240 : 1600;
    },
  });
  const pressedAt = useRef<number | null>(null);
  const afterPress = defused && pressedAt.current !== null ? Math.max(0, pressedAt.current + BEAT_CLEAR_MS - Date.now()) : 0;
  const finale = useFamilyFinish(defused, "bomb", SOLVE_FINISH_MS, false, afterPress);

  useEffect(() => {
    onDraftAnswer?.(encodeBombLog({ attempts, draft: actions }));
  }, [attempts, actions, onDraftAnswer]);

  const send = (log: { attempts: BombAction[][]; draft: BombAction[] }) => {
    submitted.current = true;
    pressedAt.current = Date.now();
    onSubmit(encodeBombLog(log));
  };

  /** The attempt goes to the clues: a defuse is sent, a failure names its first broken clue and puts the panel back. */
  const commit = (seq: BombAction[], whole: boolean) => {
    if (!bomb) return;
    const broke = bombFirstBreak(bomb, clues, seq, whole);
    if (!broke && !whole) return;
    const next = [...attempts, seq];
    setAttempts(next);
    if (broke) {
      attnSound("bomb.instant", { volume: 0.6 });
      setFailure({ rule: broke.rule, step: broke.step, until: now + (play?.restoreMs ?? BOMB_RESTORE_MS) });
      setActions([]);
      return;
    }
    playLock();
    setFrozenAt(now);
    soundCue("bomb.defuse");
    send({ attempts: next, draft: [] });
    holdForFamilyFinish("bomb", Date.now() + BEAT_CLEAR_MS + SOLVE_FINISH_MS);
  };

  const free = !locked && !submitted.current && !held;
  const act = (action: BombAction) => {
    if (!bomb || !free || !bombActionAllowed(actions, action, steps)) return;
    if (isCut(action)) {
      soundCue("bomb.cut");
      gameFx("tap", document.querySelector(`[data-bomb-wire-row="${Number(action.slice(1)) + 1}"]`), { silent: true });
    } else {
      attnSound("bomb.press", { volume: 0.75 });
      gameFx("tap", document.querySelector(`[aria-label^="Button ${action.slice(1)},"]`), { silent: true });
    }
    window.setTimeout(() => attnSound("bomb.step", { volume: 0.35, rate: 1 + actions.length * 0.04 }), 90);
    const seq = [...actions, action];
    setActions(seq);
    if (checks) commit(seq, false);
  };
  const defuse = () => {
    if (free && actions.length) commit(actions, true);
  };
  const reset = () => {
    if (free && actions.length) setActions([]);
  };

  useEffect(() => {
    if (locked || submitted.current || !bomb || now < phaseStartedAt + limitMs - 400) return;
    send({ attempts, draft: actions });
  }, [now, phaseStartedAt, limitMs, attempts, actions, locked, bomb]); // eslint-disable-line react-hooks/exhaustive-deps

  // Desktop keys: 1–n cut that wire, A / B press that button, Enter = Defuse, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!bomb) return false;
    const wire = /^[1-9]$/.test(key) && Number(key) <= bomb.wires.length ? Number(key) - 1 : null;
    const button = bomb.buttons.find((b) => b.label.toLowerCase() === key);
    const used = wire !== null || button !== undefined || key === "Enter" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (wire !== null) act(cutAction(wire));
    else if (button) act(pressAction(button.label));
    else if (key === "Enter") defuse();
    else reset();
    return true;
  });

  if (!bomb) return null;
  const panel = bombPanelOf(bomb, clues, actions);
  const ledSeconds = Math.ceil(Math.max(0, phaseStartedAt + limitMs - (frozenAt ?? now)) / 1000);
  const why = failure ? (failure.rule >= 0 ? bomb.rules[failure.rule]?.text : `The bomb needs ${steps} steps.`) : null;

  return (
    <div data-stage-column="2" data-logic-stage="bomb" data-bomb-play="" data-bomb-checks={checks ? "" : undefined} data-bomb-fails={attempts.length} data-bomb-defused={finale ? "" : undefined} className="relative flex min-h-0 flex-1 flex-col gap-2">
      <div data-game-arena="logic" data-bomb-redesign="">
        <CaseBoard
          cards={cards}
          wires={panel.wires}
          buttons={buttons}
          switchPosition={panel.switchPosition}
          actions={actions}
          cut={actions.filter(isCut).map((a) => Number(a.slice(1)))}
          pressed={actions.filter((a) => !isCut(a)).map((a) => a.slice(1) as "A" | "B")}
          time={ledText(ledSeconds)}
          status={blastAt !== null ? "dead" : defused || finale || caseWon ? "safe" : "live"}
          blastAt={blastAt}
          disabled={!free}
          onAction={act}
          broken={failure && actions.length === 0 && !submitted.current ? failure.rule : null}
        />
      </div>
      {finale ? <FinishStamp text={attempts.length <= 1 ? (perfectMomentName("bomb") ?? "Defused") : "Defused"} sub={`${steps} steps`} /> : null}
      <div data-game-controls="actions" className="relative flex shrink-0 items-center justify-between">
        <span className="sr-only" role="status">{counter}</span>
        {blastAt !== null ? (
          <strong role="status" className="bomb-loss-reason">Time ran out</strong>
        ) : (
          <>
            {held && failure ? (
              <p role="status" data-bomb-broke={failure.rule} className="absolute inset-0 z-10 flex items-center justify-center text-center text-[13px] font-bold leading-tight text-warn">
                {failure.rule < 0 ? why : failure.step < steps ? `Broken at step ${failure.step + 1}: “${why}”` : `Not done: “${why}”`}
              </p>
            ) : null}
            <div className={`flex flex-1 items-center justify-center ${held ? "invisible" : ""}`}>
              <Button
                type="button"
                disabled={!free || !actions.length}
                onClick={defuse}
                data-attn-action="primary"
                className="attn-action h-11 w-3/4 rounded-lg px-4 font-display text-sm font-bold uppercase tracking-widest disabled:opacity-40"
              >
                Defuse
              </Button>
            </div>
            <button
              type="button"
              disabled={!free || !actions.length}
              onClick={reset}
              data-attn-action="secondary"
              className={`attn-action h-11 rounded-xl px-4 font-display text-xs font-bold uppercase tracking-widest disabled:opacity-40 ${held ? "invisible" : ""}`}
            >
              Reset
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** The right order played back on the changing case, beside the player's last attempt, and what the failures cost. */
export function BombPlayReveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining }: PuzzleRevealProps) {
  if (puzzle.type !== "bomb") return null;
  const clues = bombPlayClues(puzzle) ?? [];
  const order = decodeBombActions(puzzle.sequence ?? "");
  const buttons = displayButtons(puzzle, true);
  const run = replayBombPlay(puzzle, myAnswer ?? "", order);
  const won = myCorrect && run.defused;
  const firstWrong = run.shown.findIndex((a, i) => a !== order[i]);
  const elapsed = myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;
  return (
    <div className="attn-rv" data-attn-reveal="bomb">
      <p className="flex items-center justify-center gap-2 font-display text-xl font-bold" data-bomb-outcome="">
        <BombLamp defused={won} />
        <span className={won ? "text-ok" : "text-warn"}>{won ? "Defused" : `${run.best} of ${order.length} steps right`}</span>
      </p>
      {order.length ? (
        <CaseReveal
          wires={puzzle.wires}
          buttons={buttons}
          switchPosition={puzzle.switchPosition}
          order={order}
          defused={won}
          time={won && myMsRemaining !== undefined ? ledText(Math.ceil(myMsRemaining / 1000)) : "00:00"}
          panelAfter={(done) => bombPanelOf(puzzle, clues, done)}
        />
      ) : null}
      <ol className="bomb-rv-steps" aria-label="The steps" data-bomb-steps="">
        <li className="bomb-rv-head" aria-hidden="true">
          <span />
          <span>Right order</span>
          <span>{won ? "Your steps" : "Your last try"}</span>
        </li>
        {order.map((right, index) => {
          const mine = run.shown[index];
          const state = firstWrong === index ? "wrong" : firstWrong >= 0 && index > firstWrong ? "after" : mine === right ? "right" : "open";
          return (
            <li key={index} className="bomb-rv-step" data-step-state={state}>
              <span className="bomb-rv-num">{index + 1}</span>
              <StepPicture action={right} wires={bombPanelOf(puzzle, clues, order.slice(0, index)).wires} buttons={buttons} />
              <StepPicture action={mine} wires={bombPanelOf(puzzle, clues, run.shown.slice(0, index)).wires} buttons={buttons} mine />
            </li>
          );
        })}
      </ol>
      <RevealStats
        game="bomb"
        items={[
          { id: "right", label: "Steps right", value: `${won ? order.length : run.best} of ${order.length}`, tone: won ? "good" : "bad" },
          { id: "fails", label: "Failed attempts", value: run.fails, tone: run.fails === 0 ? "good" : undefined },
          won && elapsed !== null ? { id: "time", label: "Time", value: `${elapsed.toFixed(1)} s` } : null,
        ]}
      />
    </div>
  );
}
