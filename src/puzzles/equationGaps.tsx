import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { useBeforePaint } from "@/components/puzzles/useBeforePaint";

import { Button } from "@/components/ui/button";
import { useGameColumnLayout } from "@/components/puzzles/gameColumn";
import { soundCue, useSolveFx } from "@/components/puzzles/numberPolish";
import { BEAT_CLEAR_MS, FinishSteps, SOLVE_FINISH_MS, useFamilyFinish } from "@/components/puzzles/familyFinish";
import { useGameKeys } from "@/lib/desktop";
import { GoalLineContext } from "@/components/duel/GameFrame";
import { HudPills } from "@/components/puzzles/HudPills";
import { FitLine, useFitOneLine } from "@/components/puzzles/useFitOneLine";
import { StageProgress } from "@/components/puzzles/StageProgress";
import { useStageCorrectHold } from "@/components/puzzles/StageCorrect";
import { NUMBER_STAGE_MOMENT_SOUND, NumberStage, stageSkipCue } from "@/components/puzzles/number/overhaul";
import { gameFx } from "@/lib/fx/kit";
import { gapRunningTotal, operatorAllFirstTime } from "@/lib/duel/numberOverhaulFx";
import { RevealBoards, RevealFacts, RevealView, useRevealBoard, type BoardMark, type RevealSide } from "@/components/puzzles/number/RevealParts";
import { operatorFairTries } from "@/lib/duel/numberOverhaul";
import { countTry, nextOpenStage, operatorNextLabel, targetGap } from "@/lib/duel/operatorFairTries";
import { useStageState } from "@/lib/duel/stageState";
import { equationTryLimit, joinCountSuffix, limitText, splitCountSuffix } from "@/lib/duel/moveLimits";
import { joinStages, splitStages } from "@/lib/duel/stagedRounds";
import { gapSlots, gapStageCorrect, gapStageFull, gapStageValue, joinGapSegment, splitGapSegment, type GapSlot } from "@/lib/duel/operatorGaps";
import type { EquationPuzzleData, EquationStage, Operator } from "@/lib/duel/types";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";
import "@/polish-layout/operator-gaps.css";
import "@/polish-number/equation.css";
// The Number overhaul's shared look (darker background, navy and champagne controls), loaded with the game.
import "@/polish-layout/number-overhaul.css";

/**
 * Operator's gaps (puzzle polish, 3 Nov 2026; rules in src/lib/duel/operatorGaps.ts): equation 1 takes signs, 2 takes
 * numbers from a tray, 3 and 4 mix both. Sign gaps are gold circles, number gaps teal squares, everywhere (play, intro,
 * reveal). A sign key fills the leftmost empty sign gap, a tray number the leftmost empty number gap; tapping a filled
 * gap empties it (its number goes back to the tray). Every full fill is a try (as before).
 */

const SIGN_KEYS: readonly Operator[] = ["+", "-", "×", "÷"];
const EQ_PX = 32;
const EQ_FRAME_PX = 56;
const EQ_MIN_PX = 13;
/**
 * A live round's tap rule (22 Nov 2026, display only): an answer gap is at least 36 px. A sign gap is 1.4em and a number
 * gap 1.55em (polish-number/equation.css), so a line whose one-row fit drops below EQ_GAP_MIN_PX (1.4 × 26 = 36.4 px)
 * splits into two rows (GapLine `split`), fitted from EQ_SPLIT_PX, as low as that allows so the board stays its height.
 * Intros, demos and reveals keep one row, so recorded touches still land.
 */
const EQ_GAP_MIN_PX = 26;
const EQ_SPLIT_PX = 26;

export function signText(op: string): string {
  return op === "-" ? "−" : op;
}

/** Which tray chips the fills use (by index; a value fills the first unused chip holding it). */
function usedChips(tray: readonly number[], slots: readonly GapSlot[], fills: readonly (string | null)[]): boolean[] {
  const used = tray.map(() => false);
  slots.forEach((s, k) => {
    const f = fills[k];
    if (s.kind !== "number" || !f) return;
    const at = tray.findIndex((v, i) => !used[i] && String(v) === f);
    if (at >= 0) used[at] = true;
  });
  return used;
}

/** One equation drawn left to right: given numbers and signs as text, gaps as their marked shapes. */
/** A reveal mark on one gap (GapLine `marks`). */
export type GapMark = "ok" | "bad" | "miss" | "fix";

export function GapLine({ stage, fills, onGap, nextGap, chosen, fresh, mark, marks, split = false }: {
  stage: EquationStage;
  /**
   * Two rows (a live round's long line): the first half of the terms (the extra one on a line of five), then the rest
   * and "= target". The gaps keep their order, left to right then down.
   */
  split?: boolean;
  fills: readonly (string | null)[];
  onGap?: ((k: number) => void) | undefined;
  nextGap?: number;
  /** gapsRev 2: the empty gap the player chose for the next tile. */
  chosen?: number | null;
  fresh?: number | null;
  /** Reveal: colour the filled gaps as right ("ok") or wrong ("bad"). */
  mark?: "ok" | "bad";
  /**
   * Reveal (the Number overhaul), one mark per gap, over `mark`: "bad" a wrong piece, "miss" a gap left empty, "fix" a
   * piece of the true fill the player didn't have.
   */
  marks?: readonly (GapMark | undefined)[];
}) {
  const slots = gapSlots(stage);
  const at = (kind: GapSlot["kind"], index: number) => slots.findIndex((s) => s.kind === kind && s.index === index);
  const gap = (k: number) => {
    const slot = slots[k]!;
    const value = fills[k] ?? null;
    return (
      <button
        key={`g${k}`}
        type="button"
        className="opg-gap"
        data-kind={slot.kind}
        data-filled={value ? "true" : undefined}
        data-next={nextGap === k ? "true" : undefined}
        data-chosen={chosen === k ? "true" : undefined}
        data-mark={marks?.[k] ?? mark}
        disabled={!onGap}
        onClick={onGap ? () => onGap(k) : undefined}
        aria-label={value ? `${slot.kind === "sign" ? "Sign" : "Number"} ${signText(value)}, tap to clear` : slot.kind === "sign" ? "Empty sign gap, tap to fill it next" : "Empty number gap, tap to fill it next"}
      >
        {value ? <span className="opg-fill" data-drop={fresh === k ? "true" : undefined}>{signText(value)}</span> : <span className="opg-hint" aria-hidden="true">{slot.kind === "sign" ? "±" : "#"}</span>}
      </button>
    );
  };
  const terms = stage.numbers.map((n, i) => {
    const nk = at("number", i);
    const sk = at("sign", i);
    return (
      <span key={i} className="opg-term">
        {nk >= 0 ? gap(nk) : <span className="opg-num">{n}</span>}
        {i < stage.numbers.length - 1 ? (sk >= 0 ? gap(sk) : <span className="opg-sign">{signText(stage.signs?.[i] ?? "")}</span>) : null}
      </span>
    );
  });
  const goal = <span className="opg-goal">= {stage.target}</span>;
  if (split) {
    const cut = Math.ceil(stage.numbers.length / 2);
    return (
      <>
        <span className="opg-part">{terms.slice(0, cut)}</span>
        <span className="opg-part">
          {terms.slice(cut)}
          {goal}
        </span>
      </>
    );
  }
  return (
    <>
      {terms}
      {goal}
    </>
  );
}

/** The line's "=" (and its target), for the kit's gold pop. */
function goalEl(line: HTMLElement | null): HTMLElement | null {
  return line?.querySelector<HTMLElement>(".opg-goal") ?? null;
}

/** The red outline the shared reject paints, for a moment (display only; the kit does the shake). */
function flashRed(el: HTMLElement | null): void {
  if (!el) return;
  el.setAttribute("data-puzzle-rejected", "true");
  setTimeout(() => el.removeAttribute("data-puzzle-rejected"), 240);
}

export function GapsStage({ puzzle, locked, onSubmit, onDraftAnswer, stateKey = "equation" }: PuzzleStageProps) {
  const column = useGameColumnLayout();
  const inFrame = useContext(GoalLineContext) !== null;
  const data = puzzle.type === "equation" ? (puzzle as EquationPuzzleData) : null;
  const total = data?.stages.length ?? 4;
  // gapsRev 2 (the Number overhaul, numberOverhaul.ts): tries only for a new fill, any open equation can be gone back to.
  const fair = operatorFairTries(data);
  const [stage, setStage] = useStageState<number>(stateKey, "gapStage", () => 0);
  const [answers, setAnswers] = useStageState<string[]>(stateKey, "gapAnswers", () => Array.from({ length: total }, () => ""));
  const [fills, setFills] = useStageState<(string | null)[]>(stateKey, "gapFills", () => Array(data?.stages[0] ? gapSlots(data.stages[0]).length : 0).fill(null));
  const tryLimit = data ? equationTryLimit(data) : null;
  const [tries, setTries] = useStageState<number[]>(stateKey, "gapTries", () => Array.from({ length: total }, () => 0));
  const [tried, setTried] = useStageState<string[][]>(stateKey, "gapTried", () => Array.from({ length: total }, () => []));
  const [chosen, setChosen] = useState<number | null>(null);
  const done = useRef(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [entered, setEntered] = useState(false);
  const [cracked, setCracked] = useState<number | null>(null);
  const [finale, setFinale] = useState<string[] | null>(null);
  const finaleOn = useSolveFx(finale !== null, "equation.solve", 1200);
  // Stage 12 F1, Joe's rule (5 Dec 2026): the finale and the signature beat play first and in full; the four results
  // land after them, the last one striking (the reveal holds for it).
  const resultsRow = useFamilyFinish(finale !== null, "equation", SOLVE_FINISH_MS, false, BEAT_CLEAR_MS);

  const current = data?.stages[Math.min(stage, total - 1)];
  const slots = current ? gapSlots(current) : [];
  const segment = joinGapSegment(fills);
  const liveAnswers = answers.map((a, i) => (i === stage ? segment : a));
  const draft = tryLimit !== null ? joinCountSuffix(joinStages(liveAnswers, total), tries) : joinStages(liveAnswers, total);
  const complete = !!current && gapStageCorrect(current, segment);
  const triesUsed = tries[stage] ?? 0;
  const outOfTries = tryLimit !== null && !complete && triesUsed >= tryLimit;
  const solvedAt = (i: number) => !!data?.stages[i] && gapStageCorrect(data.stages[i]!, liveAnswers[i] ?? "");
  const outAt = (i: number) => tryLimit !== null && !solvedAt(i) && (tries[i] ?? 0) >= tryLimit;
  const openAt = (i: number) => !solvedAt(i) && !outAt(i);
  // After a solve: the next open equation, round to the start; Next: the next open one after this, or the round ends.
  const nextOpen = fair ? nextOpenStage(stage, total, openAt) : stage >= total - 1 ? null : stage + 1;
  const nextOnNext = fair ? nextOpenStage(stage, total, openAt, false) : nextOpen;
  const solvedCount = data ? data.stages.filter((_, i) => solvedAt(i)).length : 0;
  const runningTotal = current ? gapRunningTotal(current, fills) : null;
  const holding = useStageCorrectHold({
    complete,
    finalStage: nextOpen === null,
    locked: locked || done.current,
    stateKey,
    onAdvance: () => advance(segment, true),
  });
  useEffect(() => {
    onDraftAnswer?.(draft);
  }, [draft, onDraftAnswer]);


  const box = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const lineKey = `${stage}:${current?.numbers.join(",")}=${current?.target}`;
  // A live round's line that would fit only with gaps under 36 px goes to two rows (EQ_GAP_MIN_PX); decided before the
  // first paint of each line, so it never shows the one-row form first.
  const [splitFor, setSplitFor] = useState<string | null>(null);
  const split = inFrame && splitFor === lineKey;
  useFitOneLine(box, line, split ? EQ_SPLIT_PX : inFrame ? EQ_FRAME_PX : EQ_PX, EQ_MIN_PX, `${lineKey}${split ? ":split" : ""}`);
  useBeforePaint(() => {
    if (!inFrame || split || (current?.numbers.length ?? 0) < 4 || !box.current) return;
    const fs = parseFloat(box.current.style.getPropertyValue("--fit-fs"));
    if (fs > 0 && fs < EQ_GAP_MIN_PX) setSplitFor(lineKey);
  }, [inFrame, split, lineKey, current]);

  // Stage 2 (the effects kit), display only. A tile drops into its gap (its own `equation.drop` cue plays, so the
  // kit's sound is left out). A true line's "=" pops gold with sparks in place() (the shared stage moment plays the
  // chime), or, on the last of four right first time, the kit's combo at its fourth step.
  useEffect(() => {
    if (fresh === null) return;
    const gap = line.current?.querySelectorAll<HTMLElement>(".opg-gap")[fresh];
    gameFx("drop", gap?.querySelector(".opg-fill") ?? gap ?? null, { silent: true });
  }, [fresh, fills]);

  // Desktop: + − × ÷ (also - * x /) fill the next sign gap; digits type a tray number (it goes in as soon as no other
  // tray number starts with what was typed, or after a short pause); Backspace empties the last filled gap; Enter = Next.
  const typed = useRef<{ text: string; timer: ReturnType<typeof setTimeout> | null }>({ text: "", timer: null });
  useEffect(() => () => {
    if (typed.current.timer) clearTimeout(typed.current.timer);
  }, []);

  const frozen = locked || done.current || holding;
  const keysFrozen = frozen || outOfTries;
  const tray = current?.tray ?? [];
  const used = usedChips(tray, slots, fills);
  const kinds = slots.map((s) => s.kind);
  const emptySign = targetGap(kinds, fills, "sign", chosen);
  const emptyNumber = targetGap(kinds, fills, "number", chosen);
  const hasSigns = slots.some((s) => s.kind === "sign");
  const hasNumbers = slots.some((s) => s.kind === "number");
  const nextGap = keysFrozen ? -1 : chosen !== null && !fills[chosen] ? chosen : fills.findIndex((f) => !f);

  const place = (k: number, value: string) => {
    if (keysFrozen || k < 0 || !current) return;
    const next = [...fills];
    next[k] = value;
    setFills(next);
    setFresh(k);
    setChosen(null);
    soundCue("equation.drop");
    const seg = joinGapSegment(next);
    if (tryLimit !== null && gapStageFull(current, seg)) {
      const counted = countTry(fair, tried[stage] ?? [], seg);
      setTried(tried.map((t, i) => (i === stage ? counted.tried : t)));
      const usedNow = triesUsed + (counted.uses ? 1 : 0);
      if (counted.uses) setTries(tries.map((n, i) => (i === stage ? usedNow : n)));
      if (gapStageCorrect(current, seg)) {
        // Stage 2: the last of four right first time gets the kit's combo, at its fourth step.
        const solvedNow = (data?.stages ?? []).map((st, i) => (i === stage ? true : gapStageCorrect(st, liveAnswers[i] ?? "")));
        const triesNow = tries.map((n, i) => (i === stage ? usedNow : n));
        const four = operatorAllFirstTime(triesNow, solvedNow, total);
        gameFx("combo", goalEl(line.current), four ? { count: 4 } : { count: 1, silent: true });
      }
      if (!gapStageCorrect(current, seg)) {
        // A new wrong line cracks a try pip with its own sound (the last one the out-of-tries thunk); the same fill
        // again uses no try and gets the shared reject only.
        // Stage 2 (the effects kit): the line shakes and flashes red. A new wrong fill plays its own crack cue below
        // (the kit's sound left out); the same fill again, which uses no try, takes the kit's quiet wrong.
        gameFx("wrong", line.current, { silent: counted.uses });
        flashRed(box.current);
        if (counted.uses) {
          setCracked(usedNow - 1);
          soundCue(usedNow >= tryLimit ? "equation.fail" : "equation.tryCracked");
        }
      }
    }
  };
  const tapSign = (op: Operator) => place(emptySign, op);
  const tapChip = (t: number) => {
    if (used[t]) return;
    place(emptyNumber, String(tray[t]));
  };
  const tapGap = (k: number) => {
    if (keysFrozen) return;
    if (!fills[k]) {
      // An empty gap: choose it as where the next tile of its kind goes (a second tap lets go).
      setChosen(chosen === k ? null : k);
      soundCue("equation.chooseGap");
      return;
    }
    const next = [...fills];
    next[k] = null;
    setFills(next);
    setFresh(null);
    soundCue("equation.clearGap");
  };

  /** Moves to stage `to` (null: the round ends), keeping this stage's fills in its answer. */
  const goTo = (seg: string, to: number | null) => {
    if (!data) return;
    const next = [...answers];
    next[stage] = seg;
    setAnswers(next);
    setChosen(null);
    setCracked(null);
    if (to === null) {
      done.current = true;
      onSubmit(tryLimit !== null ? joinCountSuffix(joinStages(next, total), tries) : joinStages(next, total));
      if (data.stages.every((st, i) => gapStageCorrect(st, next[i] ?? ""))) setFinale(next);
      return;
    }
    setStage(to);
    setEntered(true);
    setFresh(null);
    const st = data.stages[to];
    if (st) setFills(splitGapSegment(next[to] ?? "", gapSlots(st).length).map((f) => f || null));
  };
  const advance = (seg: string, solved = false) => {
    if (!data) return;
    const to = solved ? nextOpen : nextOnNext;
    goTo(seg, to);
    if (to === null) return;
    soundCue("equation.advance");
    // Game review fix (15 Nov 2026): a skip (Next on an unsolved equation) never plays a solve's sound; StageProgress
    // stays quiet for it. The Number overhaul (Joe's approval, 15 Nov 2026): it plays its own flat swish, the shared
    // skip moment's `equation.skip`.
    if (!gapStageCorrect(data.stages[stage]!, seg)) soundCue(stageSkipCue("equation"));
  };
  const goBack = (to: number) => {
    if (!fair || frozen || to === stage || !openAt(to)) return;
    soundCue("equation.goBack");
    goTo(segment, to);
  };

  useGameKeys((kind, key, event) => {
    if (!data || !current) return false;
    const op: Operator | null = key === "+" ? "+" : key === "-" ? "-" : key === "*" || key === "x" || key === "×" ? "×" : key === "/" || key === "÷" ? "÷" : null;
    const digit = /^[0-9]$/.test(key);
    const used = op !== null || digit || key === "Backspace" || key === "Enter";
    if (!used || kind !== "down") return used;
    if (op) {
      if (!event.repeat) tapSign(op);
    } else if (digit) {
      const t = typed.current;
      if (t.timer) clearTimeout(t.timer);
      t.text += key;
      const free = tray.map((v, i) => ({ v: String(v), i })).filter((c) => !used_(c.i));
      const exact = free.find((c) => c.v === t.text);
      const longer = free.some((c) => c.v !== t.text && c.v.startsWith(t.text));
      const commit = () => {
        const hit = tray.map((v, i) => ({ v: String(v), i })).find((c) => c.v === typed.current.text && !used_(c.i));
        if (hit) tapChip(hit.i);
        typed.current = { text: "", timer: null };
      };
      if (exact && !longer) commit();
      else if (!exact && !longer) typed.current = { text: "", timer: null };
      else t.timer = setTimeout(commit, 700);
    } else if (key === "Backspace") {
      let k = fills.length - 1;
      while (k >= 0 && !fills[k]) k--;
      if (k >= 0) tapGap(k);
    } else if (!event.repeat && !frozen) advance(segment);
    return true;
  });
  // The key handler reads the latest chip use through this (it is rebuilt each render).
  function used_(i: number): boolean {
    return used[i] ?? false;
  }

  if (!data || !current) return null;
  const caption = hasSigns && hasNumbers ? "Signs in the circles, numbers in the squares" : hasNumbers ? "Fill the squares from the numbers below" : "Fill the circles with signs";

  return (
    <div data-polish="equation" data-operator-gaps="" data-number-overhaul="" data-stage-column="3" className="opg-stage flex min-h-0 flex-1 flex-col gap-3">
      {/* A skip moves on quietly; a true equation's moment is the shared NumberStage's, with its own sound. The bar counts
          the equations solved (gapsRev 2's skips and going back make the stage reached a poor count; Joe, 15 Nov 2026). */}
      <StageProgress stage={stage} total={total} done={fair ? solvedCount : undefined} quiet={stage > 0 && !gapStageCorrect(data.stages[stage - 1]!, answers[stage - 1] ?? "") || NUMBER_STAGE_MOMENT_SOUND} />
      {column ? <div className="opg-spacer" aria-hidden /> : null}
      <div data-game-arena="fixed" className="op-board opg-board">
        {fair ? (
          <div className="opg-stages" role="group" aria-label="Equations">
            {data.stages.map((_, i) => {
              const state = i === stage ? "current" : solvedAt(i) ? "solved" : outAt(i) ? "out" : liveAnswers[i] ? "started" : "open";
              return (
                <button
                  key={i}
                  type="button"
                  className="opg-stage-chip"
                  data-stage-chip={i}
                  data-state={state}
                  disabled={frozen || i === stage || !openAt(i)}
                  onClick={() => goBack(i)}
                  aria-label={`Equation ${i + 1}${state === "solved" ? ", solved" : state === "out" ? ", out of tries" : i === stage ? ", showing" : ", go to it"}`}
                >
                  {state === "solved" ? "✓" : i + 1}
                </button>
              );
            })}
          </div>
        ) : null}
        <NumberStage type="equation" index={stage} exit={holding ? "clear" : null}>
          <p className="opg-caption">{caption} · left to right</p>
          <div
            key={stage}
            ref={box}
            data-enter={entered ? "true" : undefined}
            data-correct={holding || finale ? "true" : undefined}
            className="opg-equation"
          >
            <span ref={line} className="opg-line" data-split={split ? "true" : undefined}>
              {/* The kit drops the fresh tile (stage 2), so the CSS drop is left off here. */}
              <GapLine stage={current} fills={fills} onGap={keysFrozen ? undefined : tapGap} nextGap={nextGap} chosen={chosen} fresh={null} split={split} />
            </span>
          </div>
          {/* The running total, worked left to right over the filled prefix (display only; blank until a step works). */}
          <p className="opg-running" data-running-total={runningTotal ?? ""} aria-live="polite">
            {runningTotal !== null ? <>So far <b>{runningTotal}</b></> : "\u00a0"}
          </p>
        </NumberStage>
        <div data-game-controls="operators" data-equation-pad className="opg-pad">
          {hasSigns ? (
            <div className="opg-row" data-row="signs">
              {SIGN_KEYS.map((op) => (
                <Button key={op} variant="ghost" type="button" disabled={keysFrozen || emptySign < 0} onClick={() => tapSign(op)} aria-label={`Sign ${signText(op)}`} className="press opg-key" data-kind="sign">
                  {signText(op)}
                </Button>
              ))}
            </div>
          ) : null}
          {hasNumbers ? (
            <div className="opg-row" data-row="tray" style={{ "--chips": Math.max(1, tray.length) } as CSSProperties}>
              {tray.map((v, t) => (
                <Button key={t} variant="ghost" type="button" disabled={keysFrozen || used[t] || emptyNumber < 0} data-used={used[t] ? "true" : undefined} onClick={() => tapChip(t)} aria-label={`Number ${v}`} className="press opg-key" data-kind="number">
                  {v}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
        <HudPills
          testId="equation"
          items={[
            tryLimit !== null
              ? outOfTries
                ? { id: "tries", value: "No tries left", tone: "warn", limit: tryLimit }
                : { id: "tries", label: "Tries", value: <TryPips used={triesUsed} limit={tryLimit} cracked={cracked} />, limit: tryLimit }
              : null,
            { id: "gaps", label: "Gaps", value: `${fills.filter(Boolean).length}/${slots.length}` },
            { id: "right", label: "Right", value: `${solvedCount}/${total}`, tone: solvedCount > 0 ? "good" : undefined },
          ]}
        />
        {finaleOn && finale && (
          <div className="op-finale" aria-hidden="true">
            {data.stages.map((st, i) => (
              <div key={i} className="op-finale-row" style={{ "--i": i } as CSSProperties}>
                <span className="opg-finale-line"><GapLine stage={st} fills={splitGapSegment(finale[i] ?? "", gapSlots(st).length)} /></span>
                <span className="op-tick">✓</span>
              </div>
            ))}
          </div>
        )}
        {resultsRow && data ? (
          <FinishSteps kind="result" count={data.stages.length} labels={data.stages.map((st) => `= ${st.target}`)} line={`${data.stages.length} of ${data.stages.length} equations`} />
        ) : null}
      </div>
      {column ? <div className="opg-spacer" aria-hidden /> : null}

      <Button
        data-game-controls="submit"
        variant="ghost"
        type="button"
        onClick={() => !frozen && advance(segment)}
        disabled={frozen}
        className="opg-next tap-target w-full"
      >
        {operatorNextLabel(fair, nextOnNext, stage, total)}
      </Button>
    </div>
  );
}

/** The try pips: one per try, a used try cracked (the one just used cracks as it is drawn). */
function TryPips({ used, limit, cracked }: { used: number; limit: number; cracked: number | null }) {
  return (
    <span className="opg-tries" aria-label={limitText(used, limit)}>
      {Array.from({ length: limit }, (_, i) => (
        <span key={i} className="opg-try" data-used={i < used ? "true" : undefined} data-cracking={cracked === i ? "true" : undefined} />
      ))}
    </span>
  );
}

/** The gaps intro example: a mixed equation with one sign gap and one number gap filled in. */
export function GapsIntroExample() {
  const stage: EquationStage = { numbers: [7, 0, 2], target: 20, signs: [null, "×"], tray: [3, 5] };
  return (
    <div className="flex flex-col items-center gap-3" data-operator-gaps="" data-number-overhaul="">
      <div className="opg-equation opg-intro">
        <span className="opg-line"><GapLine stage={stage} fills={[null, null]} /></span>
      </div>
      <p className="opg-intro-key">
        <span className="opg-chipkey" data-kind="sign">±</span> a sign <span className="opg-chipkey" data-kind="number">#</span> a number
      </p>
      <p className="font-mono text-sm text-muted-foreground">
        answer <span className="font-bold text-primary">7 + 3 × 2 = 20</span>
      </p>
    </div>
  );
}

/** One equation's reveal state (the Number overhaul): its verdict, the player's fill and a true fill to show. */
export interface GapsRevealBoard {
  mark: BoardMark;
  mine: string[];
  /** A true fill: the player's own when right, else the stored answer's (absent where the reveal has no answers). */
  truth: string[] | null;
  /** The value the player's full line makes, worked left to right (null: not full, or not a whole number). */
  makes: number | null;
  tries: number | null;
  kind: "Signs" | "Numbers" | "Signs and numbers";
}

/** Each equation's reveal state, from the stored answer; any stamp with gaps (gapsRev 1 and 2). */
export function gapsRevealBoards(puzzle: EquationPuzzleData, myAnswer: string | null): GapsRevealBoard[] {
  const tryLimit = equationTryLimit(puzzle);
  const { body, counts: tries } = tryLimit !== null ? splitCountSuffix(myAnswer) : { body: myAnswer ?? "", counts: [] as number[] };
  const parts = splitStages(body, puzzle.stages.length);
  return puzzle.stages.map((stage, i) => {
    const n = gapSlots(stage).length;
    const segment = parts[i] ?? "";
    const mine = splitGapSegment(segment, n);
    const ok = gapStageCorrect(stage, segment) && (tryLimit === null || (tries[i] ?? 0) <= tryLimit);
    const stored = puzzle.gapAnswers?.[i];
    const truth = ok ? mine : stored ? splitGapSegment(stored, n) : null;
    const signsGap = stage.signs?.some((x) => x === null) ?? !stage.tray;
    const kind = stage.tray ? (signsGap ? "Signs and numbers" : "Numbers") : "Signs";
    return {
      mark: ok ? "right" : mine.some(Boolean) || (tries[i] ?? 0) > 0 ? "wrong" : "open",
      mine,
      truth,
      makes: gapStageFull(stage, segment) ? gapStageValue(stage, segment) : null,
      tries: tryLimit === null ? null : (tries[i] ?? 0),
      kind,
    };
  });
}

/** Per-gap marks: on "yours", wrong pieces and empty gaps; on "solution", the pieces the player didn't have. */
export function gapsRevealMarks(board: GapsRevealBoard, side: RevealSide): (GapMark | undefined)[] {
  return board.mine.map((m, k) => {
    const t = board.truth?.[k] ?? null;
    if (board.mark === "right") return "ok";
    if (side === "yours") return !m ? "miss" : t !== null && m !== t ? "bad" : board.truth ? "ok" : "bad";
    return t !== null && m !== t ? "fix" : "ok";
  });
}

/** The line under the equation, in plain words. */
function gapsRevealNote(board: GapsRevealBoard, stage: EquationStage, side: RevealSide): string {
  if (board.mark === "right") return board.tries !== null && board.tries <= 1 ? "True first try" : "True";
  if (board.mark === "open") return side === "solution" ? "One way to make it true" : "Not reached";
  if (side === "solution") return "One way to make it true";
  const empty = board.mine.filter((m) => !m).length;
  if (empty) return `${empty} ${empty === 1 ? "gap" : "gaps"} left empty`;
  return board.makes === null ? `Doesn't make a whole number` : `Makes ${board.makes}, not ${stage.target}`;
}

export function GapsReveal({ puzzle, myAnswer, myMsRemaining, timeLimitMs }: PuzzleRevealProps) {
  const data = puzzle.type === "equation" ? puzzle : null;
  const boards = data ? gapsRevealBoards(data, myAnswer) : [];
  const [index, setIndex] = useRevealBoard(boards.map((b) => b.mark));
  const [side, setSide] = useState<RevealSide>("solution");
  if (!data || !boards.length) return null;
  const board = boards[index]!;
  const stage = data.stages[index]!;
  const tryLimit = equationTryLimit(data);
  // Right: the player's own true fill, nothing to compare. Otherwise both sides where a true fill is known.
  const both = board.mark !== "right" && board.truth !== null;
  const view: RevealSide = board.mark === "right" || !board.truth ? "yours" : side;
  const fills = view === "solution" ? board.truth! : board.mine;
  const right = boards.filter((b) => b.mark === "right").length;
  const triesUsed = boards.reduce((sum, b) => sum + (b.tries ?? 0), 0);
  const used = myMsRemaining === undefined ? null : Math.max(0, (timeLimitMs - myMsRemaining) / 1000);
  return (
    <div className="opr-reveal" data-operator-gaps="" data-number-overhaul="" data-operator-reveal="">
      <RevealBoards noun="Equation" marks={boards.map((b) => b.mark)} index={index} onIndex={(i) => { setIndex(i); setSide("solution"); }}>
        <p className="opr-kind" data-operator-reveal-kind>{board.kind}</p>
        {both ? <RevealView value={view} onChange={setSide} /> : null}
        <FitLine className="opr-line opg-equation" basePx={36} minPx={16} fitKey={`${index}:${view}:${fills.join(",")}`}>
          <GapLine stage={stage} fills={fills} marks={gapsRevealMarks(board, view)} />
        </FitLine>
        <p className="opr-note" data-mark={view === "yours" ? board.mark : "right"} data-operator-reveal-note>
          {gapsRevealNote(board, stage, view)}
        </p>
        {tryLimit !== null && board.tries !== null ? (
          <span className="opr-tries">
            <span className="opr-tries-label">Tries</span>
            <TryPips used={Math.min(board.tries, tryLimit)} limit={tryLimit} cracked={null} />
          </span>
        ) : null}
      </RevealBoards>
      <RevealFacts
        facts={[
          { label: "Right", value: `${right} of ${boards.length}`, ...(right === boards.length ? { tone: "good" as const } : {}) },
          tryLimit !== null && { label: "Tries used", value: triesUsed },
          used !== null && { label: "Time", value: `${used.toFixed(1)} s` },
        ]}
      />
    </div>
  );
}
