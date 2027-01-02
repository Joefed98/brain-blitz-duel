/**
 * Bomb Defusal's stage for `bombVersion 4` (lib/duel/attentionPlay/bombDefusal.ts): the clue cards in words over the drawn
 * case, and Reset, the steps made and Defuse under it (the signed December 2026 look). A cut's change shows on the case the
 * moment it is made; a tap on a card lights the parts it means. Defuse reads the steps against the clues (public, so the
 * phone reads them itself; the server replays the same log); a failed attempt lights the first clue it broke, puts the panel
 * back and holds the case for a moment while the clock runs on. Expert's steps are read as they are made. The two finishes
 * are drawn by bombLook.ts.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useGoalText } from "@/components/duel/GameFrame";
import { useOwnClock } from "@/lib/gameFrame/frameTimer";
import { LooksStage } from "@/components/puzzles/attention/LooksStage";
import { looksEndMoving, looksEndSeconds, step, useLooksEnd } from "@/components/puzzles/attention/looksEnd";
import { attnSound } from "@/components/puzzles/attention/attentionFx";
import { RevealStats } from "@/components/puzzles/attention/RevealParts";
import { canvasRatio } from "@/lib/battery";
import {
  BOMB_RESTORE_MS,
  bombFirstBreak,
  bombPanelOf,
  bombPlay,
  bombPlayClues,
  encodeBombLog,
  replayBombPlay,
} from "@/lib/duel/attentionPlay/bombDefusal";
import { cutAction, decodeBombActions, isCut, pressAction, type BombAction, type BombButton, type WireColour } from "@/lib/duel/bomb";
import type { BombClue } from "@/lib/duel/bombClues";
import { useShownState, useStageState } from "@/lib/duel/stageState";
import { BOMB_TIME_MS, type BombPuzzleData } from "@/lib/duel/types";
import { useGameKeys } from "@/lib/desktop";
import type { RoundEndMoment } from "@/lib/roundEnd/moment";
import { playLock } from "@/lib/sound";
import { inLongRound } from "@/lib/duel/longRound";
import { bombActionAllowed, displayButtons, ledText, NO_CLOCK_LED, StepPicture, BombLamp } from "./bombDefusal";
import { caseGeometry, drawBombCase, type CaseProps } from "./bombCase";
import { CaseReveal } from "./bombCaseStage";
import {
  BOMB_FINISH_MS,
  bombPlan,
  cardOrder,
  cardStep,
  drawCaseMarks,
  drawLossFx,
  drawWinFx,
  stepGold,
  stepSafe,
  stillNeeded,
  type CaseMarks,
} from "./bombLook";
import { PhraseCard, phraseParts } from "./bombPhrases";
import { soundCue } from "./logicFx";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "./bombLook.css";

/** The last failed attempt: the card it broke, the step that broke it, the steps it had, and when the case is free again. */
interface Failure {
  rule: number;
  step: number;
  until: number;
  tried?: BombAction[];
}

export function BombPlayStage({ puzzle, phaseStartedAt, now, locked, onSubmit, onDraftAnswer, stateKey = "bomb" }: PuzzleStageProps) {
  const bomb = puzzle.type === "bomb" ? puzzle : null;
  const play = bombPlay(puzzle);
  const [attempts, setAttempts] = useStageState<BombAction[][]>(stateKey, "bombAttempts", () => []);
  const [actions, setActions] = useStageState<BombAction[]>(stateKey, "bombActions", () => []);
  const [failure, setFailure] = useStageState<Failure | null>(stateKey, "bombFailure", () => null);
  const [frozenAt, setFrozenAt] = useState<number | null>(null);
  const [tapped, setTapped] = useShownState<number | null>(stateKey, "tapped", null);
  const submitted = useRef(false);
  const clues = useMemo(() => (bomb && bombPlayClues(bomb)) || [], [bomb]);
  const buttons = useMemo(() => (bomb ? displayButtons(bomb, true) : []), [bomb]);
  const steps = bomb?.stepCount ?? 0;
  const limitMs = bomb?.timeLimitMs ?? BOMB_TIME_MS;
  const held = !!failure && now < failure.until;
  const checks = !!play?.checks;

  useOwnClock(true);
  const counter = `Steps ${actions.length}/${steps}${attempts.length && !submitted.current ? ` · ${attempts.length} failed` : ""}`;
  useGoalText(counter);
  const end = useLooksEnd("bomb", BOMB_FINISH_MS, (outcome) => {
    if (outcome.result === "win") attnSound("bomb.caseSafe", { volume: 0.7 });
  });

  useEffect(() => {
    onDraftAnswer?.(encodeBombLog({ attempts, draft: actions }));
  }, [attempts, actions, onDraftAnswer]);

  const send = (log: { attempts: BombAction[][]; draft: BombAction[] }) => {
    submitted.current = true;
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
      setFailure({ rule: broke.rule, step: broke.step, until: now + (play?.restoreMs ?? BOMB_RESTORE_MS), tried: seq });
      setActions([]);
      setTapped(null);
      return;
    }
    playLock();
    setFrozenAt(now);
    soundCue("bomb.defuse");
    send({ attempts: next, draft: [] });
  };

  const free = !locked && !submitted.current && !held;
  const act = (action: BombAction) => {
    if (!bomb || !free || !bombActionAllowed(actions, action, steps)) return;
    if (isCut(action)) soundCue("bomb.cut");
    else attnSound("bomb.press", { volume: 0.75 });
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
  const why = failure ? (failure.rule >= 0 ? bomb.rules[failure.rule]?.text : `The bomb needs ${steps} steps.`) : null;
  const lost = end?.outcome.result === "loss";
  const time = lost ? 0 : Math.ceil(Math.max(0, phaseStartedAt + limitMs - (frozenAt ?? now)) / 1000);
  return (
    <LooksStage
      className="bomb-look"
      data-game-arena="logic"
      data-logic-stage="bomb"
      data-bomb-play=""
      data-bomb-checks={checks ? "" : undefined}
      data-bomb-fails={attempts.length}
      data-bomb-defused={end?.outcome.result === "win" ? "" : undefined}
      data-ending={end?.outcome.result}
    >
      {({ w, h }) => (
        <>
          <BombBoard
            bomb={bomb}
            clues={clues}
            buttons={buttons}
            w={w}
            h={h}
            actions={actions}
            failed={held && !end ? failure : null}
            tapped={end ? null : tapped}
            onCard={(i) => setTapped((t) => (t === i ? null : i))}
            time={inLongRound() ? NO_CLOCK_LED : ledText(time)}
            free={free}
            end={end}
            onAction={act}
            onReset={reset}
            onDefuse={defuse}
          />
          <span className="sr-only" role="status">{counter}</span>
          {held && failure ? (
            <span className="sr-only" role="status" data-bomb-broke={failure.rule}>
              {failure.rule < 0 ? why : failure.step < steps ? `Broken at step ${failure.step + 1}: “${why}”` : `Not done: “${why}”`}
            </span>
          ) : null}
        </>
      )}
    </LooksStage>
  );
}

interface BoardProps {
  bomb: BombPuzzleData;
  clues: BombClue[];
  buttons: BombButton[];
  w: number;
  h: number;
  actions: BombAction[];
  failed: Failure | null;
  tapped: number | null;
  onCard: (index: number) => void;
  time: string;
  free: boolean;
  end: RoundEndMoment | null;
  onAction: (action: BombAction) => void;
  onReset: () => void;
  onDefuse: () => void;
}

const NONE: BombAction[] = [];

function BombBoard({ bomb, clues, buttons, w, h, actions, failed, tapped, onCard, time, free, end, onAction, onReset, onDefuse }: BoardProps) {
  const n = bomb.wires.length;
  const steps = bomb.stepCount;
  const plan = useMemo(() => bombPlan(w, h, clues.length, n), [w, h, clues.length, n]);
  const geo = useMemo(() => caseGeometry(plan.case.w, plan.case.h, n, true), [plan, n]);
  const order = useMemo(() => cardOrder(clues), [clues]);
  const panel = useMemo(() => bombPanelOf(bomb, clues, actions), [bomb, clues, actions]);
  const cut = useMemo(() => actions.filter(isCut).map((a) => Number(a.slice(1))), [actions]);
  const pressed = useMemo(() => actions.filter((a) => !isCut(a)).map((a) => a.slice(1) as "A" | "B"), [actions]);
  const result = end?.outcome.result ?? null;
  const need = useMemo(() => (result === "loss" ? stillNeeded(bomb, clues, actions) : null), [result, bomb, clues, actions]);

  const chosen = failed ? failed.rule : tapped;
  const parts = chosen !== null && chosen >= 0 ? phraseParts(clues[chosen]!, panel.wires) : null;
  const kept = need ? actions.slice(0, need.right).filter((a) => !isCut(a)) : null;
  const marks: CaseMarks = {
    lit: kept?.slice(-1) ?? parts?.acts ?? NONE,
    gate: kept ? bomb.switchPosition !== panel.switchPosition : !!parts?.gate,
    broken: !!failed,
    from: bomb.switchPosition,
    at: panel.switchPosition,
  };

  const canvas = useRef<HTMLCanvasElement>(null);
  const fx = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => {
    document.fonts?.load("800 20px Archivo").then(() => setFontTick((t) => t + 1), () => undefined);
  }, []);

  // The case, drawn again only when it changes; at the end, once as it stood and once as it will rest, one faded into the other.
  const markKey = JSON.stringify(marks);
  const ratio = canvasRatio() * plan.k;
  const live: CaseProps = {
    wires: panel.wires as WireColour[],
    buttons,
    switchPosition: panel.switchPosition,
    cut,
    pressed,
    time,
    status: "live",
    width: plan.case.w,
    height: plan.case.h,
    snug: true,
    serial: bomb.serial,
  };
  useLayoutEffect(() => {
    const c = canvas.current;
    const over = fx.current;
    if (!c || !over) return;
    const paint = (el: HTMLCanvasElement, props: CaseProps, m: CaseMarks | null) => {
      el.width = Math.round(props.width * ratio);
      el.height = Math.round(props.height * ratio);
      const g = el.getContext("2d");
      if (!g) return;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawBombCase(g, props);
      if (m) drawCaseMarks(g, geo, m);
    };
    if (!end) {
      paint(c, live, marks);
      over.width = 0;
      return;
    }
    const win = end.outcome.result === "win";
    const was = document.createElement("canvas");
    const rest = document.createElement("canvas");
    paint(was, live, marks);
    const keys = (kept ?? NONE).map((a) => a.slice(1) as "A" | "B");
    const next = need?.next ?? null;
    paint(
      rest,
      win
        ? { ...live, status: "safe" }
        : { ...live, dusk: { gate: marks.from !== marks.at, wires: [...cut.filter((i) => actions.indexOf(`w${i}`) < (need?.right ?? 0)), ...(next && isCut(next) ? [Number(next.slice(1))] : [])], keys: next && !isCut(next) ? [...keys, next.slice(1) as "A" | "B"] : keys } },
      marks,
    );
    c.width = was.width;
    c.height = was.height;
    over.width = Math.round(plan.w * ratio);
    over.height = Math.round(plan.h * ratio);
    const g = c.getContext("2d");
    const o = over.getContext("2d");
    if (!g || !o) return;
    const scene = { w: plan.w, h: plan.h, x: plan.case.x, y: plan.case.y, geo, wires: n };
    const slots = [...(root.current?.querySelectorAll<HTMLElement>(".bomb-steps li") ?? [])];
    const go = root.current?.querySelector<HTMLElement>(".bomb-go");
    const at = clues.map((clue) => cardStep(clue, phraseParts(clue, panel.wires).acts, actions));
    const set = (el: HTMLElement | null | undefined, name: string, v: number) => el?.style.setProperty(name, v.toFixed(3));
    const frame = (t: number) => {
      const s = looksEndSeconds(end, BOMB_FINISH_MS, t);
      const turn = win ? step(s, 0.02, 0.22) : step(s, 0.05, 1.1);
      g.globalAlpha = 1;
      g.clearRect(0, 0, c.width, c.height);
      g.drawImage(was, 0, 0);
      g.globalAlpha = turn;
      g.drawImage(rest, 0, 0);
      o.setTransform(1, 0, 0, 1, 0, 0);
      o.clearRect(0, 0, over.width, over.height);
      o.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (win) {
        drawWinFx(o, scene, actions, s);
        cards.current.forEach((el, i) => {
          set(el, "--gold", stepGold(s, at[i] ?? 0, actions.length));
          set(el, "--safe", stepSafe(s, at[i] ?? 0, actions.length));
        });
        slots.forEach((el, i) => {
          set(el, "--gold", stepGold(s, i, actions.length));
          set(el, "--safe", stepSafe(s, i, actions.length));
        });
        set(go, "--safe", step(s, 0.05, 0.4));
      } else {
        drawLossFx(o, scene, next, s);
        const dusk = step(s, 0.05, 1.1);
        cards.current.forEach((el, i) => set(el, "--dusk", i === need?.card ? step(s, 0.2, 0.5) : dusk));
        slots.forEach((el, i) => set(el, "--blue", i < (need?.right ?? 0) ? step(s, 0.2 + i * 0.12, 0.4) : 0));
        set(root.current, "--dusk", dusk);
      }
    };
    let raf = 0;
    const loop = () => {
      const t = performance.now();
      frame(t);
      if (looksEndMoving(end, t)) raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [plan, geo, panel, cut, pressed, time, markKey, ratio, end, fontTick, buttons, bomb]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = failed?.tried ?? actions;
  const keyBox = Math.max(44, geo.kz * 2 + 6);
  const { cards: deck, bar } = plan;
  const slotW = Math.min(52, (bar.w - 53 - 11 - 83 - 6) / Math.max(1, steps), steps > 5 ? 33 : 52);
  let row = 0;
  let col = 0;
  return (
    <div ref={root} className="bomb-look-in" style={{ width: plan.w, height: plan.h, transform: plan.k === 1 ? undefined : `scale(${plan.k})` }}>
      {order.map((i) => {
        const inRow = deck.rows[row] ?? 1;
        const cw = (deck.w - deck.gap * (inRow - 1)) / inRow;
        const style = { left: deck.x + col * (cw + deck.gap), top: deck.y + row * (deck.rowH + deck.gap), width: cw, height: deck.rowH };
        if (++col >= inRow) {
          col = 0;
          row++;
        }
        return (
          <PhraseCard
            key={i}
            clue={clues[i]!}
            text={bomb.rules[i]?.text ?? ""}
            wires={panel.wires}
            steps={steps}
            lit={!failed && tapped === i}
            broken={failed?.rule === i}
            next={need?.card === i}
            tight={inRow > 2}
            style={style}
            onTap={() => onCard(i)}
            cardRef={(el) => {
              cards.current[i] = el;
            }}
          />
        );
      })}
      <div className="bomb-case-wrap" data-bomb-case-board="" data-bomb-status={result === "win" ? "safe" : result === "loss" ? "dead" : "live"} style={{ left: plan.case.x, top: plan.case.y, width: plan.case.w, height: plan.case.h }}>
        <canvas
          ref={canvas}
          className="bomb-case"
          data-bomb-case=""
          role="img"
          aria-label={`The bomb: ${n} wires, ${cut.length} cut; buttons A and B; the display reads ${time}`}
          style={{ width: plan.case.w, height: plan.case.h }}
        />
        {panel.wires.map((colour, i) => (
          <button
            key={i}
            type="button"
            className="bomb-case-hit"
            disabled={!free || cut.includes(i)}
            onClick={() => onAction(cutAction(i))}
            aria-label={`Wire ${i + 1}, ${colour.toLowerCase()}${cut.includes(i) ? ", cut" : ""}`}
            data-bomb-wire-row={i + 1}
            style={{ left: geo.tl - 26, width: geo.tr - geo.tl + 52, top: geo.band(i).top, height: geo.band(i).height }}
          />
        ))}
        {buttons.map((b) => (
          <button
            key={b.label}
            type="button"
            className="bomb-case-hit"
            disabled={!free}
            onClick={() => onAction(pressAction(b.label))}
            aria-label={`Button ${b.label}, ${b.colour.toLowerCase()}${pressed.includes(b.label) ? ", pressed" : ""}`}
            data-bomb-key={b.label}
            style={{ left: geo.keys[b.label].x - keyBox / 2, top: geo.keys[b.label].y - keyBox / 2, width: keyBox, height: keyBox, borderRadius: 12 }}
          />
        ))}
      </div>
      <div className="bomb-bar" data-game-controls="actions" style={{ left: bar.x, top: bar.y, width: bar.w, height: bar.h }}>
        <button type="button" className="bomb-reset" aria-label="Reset" disabled={!free || !actions.length} onClick={onReset}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3.9 1.2V9.2H11.7M6.3 5.7A8.8 8.8 0 1 1 3.8 13.5" />
          </svg>
        </button>
        <ol className="bomb-steps" aria-hidden="true" data-short={failed && failed.rule < 0 ? "" : undefined}>
          {Array.from({ length: steps }, (_, i) => {
            const a = shown[i];
            return (
              <li key={i} data-made={a ? "" : undefined} data-wrong={failed && failed.rule >= 0 && failed.step === i ? "" : undefined} style={{ width: slotW }}>
                <b>{a ? (isCut(a) ? Number(a.slice(1)) + 1 : a.slice(1)) : "·"}</b>
              </li>
            );
          })}
        </ol>
        <button type="button" className="bomb-go" disabled={!free || !actions.length} onClick={onDefuse}>
          <span>DEFUSE</span>
        </button>
      </div>
      <canvas ref={fx} className="bomb-fx" aria-hidden="true" style={{ width: plan.w, height: plan.h }} />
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
          time={won && myMsRemaining !== undefined ? ledText(Math.ceil(myMsRemaining / 1000)) : inLongRound() ? NO_CLOCK_LED : "00:00"}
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
