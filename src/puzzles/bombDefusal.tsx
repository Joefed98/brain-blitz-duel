import { inLongRound } from "@/lib/duel/longRound";
import { bombLine } from "@/components/puzzles/attention/signedLines";
import { FitText } from "@/components/app/FitText";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useBoardFinish } from "@/components/frame/PuzzleFrame";
import { useOwnClock } from "@/lib/gameFrame/frameTimer";
import { bombClueCards, bombClueDone, type BombClue } from "@/lib/duel/bombClues";
import { bombPlay, decodeBombLog, replayBombPlay } from "@/lib/duel/attentionPlay/bombDefusal";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import { clockLoss } from "@/components/puzzles/attention/clockLoss";
import { BombBox } from "./bombBox";
import { BombCase } from "./bombCase";
import { PhraseCard } from "./bombPhrases";
import { CaseBoard, CaseReveal } from "./bombCaseStage";
import { BOMB_FINISH_MS } from "./bombLook";
import { BombPlayReveal, BombPlayStage } from "./bombPlayStage";
import { BEAT_CLEAR_MS, FinishStamp, OWN_MOMENT_MS, SOLVE_FINISH_MS, useFamilyFinish, useLandedVerdict } from "@/components/puzzles/familyFinish";
import { holdForFamilyFinish } from "@/lib/fx/finishMoment";
import { perfectMomentName } from "@/lib/words/moments";
import { capSprite, wireSprite } from "@/components/puzzles/attention/attentionArt";
import { RevealStats } from "@/components/puzzles/attention/RevealParts";
import { useMoveSync } from "@/components/puzzles/useMoveSync";
import { useGoalProgress, useGoalText, useLevelGoal } from "@/components/duel/GameFrame";
import { leveled } from "@/lib/duel/attentionLevels";
import { attnSound, lightBoardFinish } from "@/components/puzzles/attention/attentionFx";
import { gameFx } from "@/lib/fx/kit";

import { Button } from "@/components/ui/button";
import {
  actionLabel,
  BOMB_SWITCH_POSITIONS,
  checkBombPlan,
  cutAction,
  decodeBombActions,
  decodeBombConstraints,
  encodeBombActions,
  isCut,
  pressAction,
  WIRE_HEX,
  type BombAction,
  type BombButton,
  type BombSwitch,
  type WireColour,
} from "@/lib/duel/bomb";
import { useStageState } from "@/lib/duel/stageState";
import { BOMB_MAX_SEQUENCE, BOMB_TIME_MS, BOMB_V2_TIME_MS, BOMB_WIRES, type BombPuzzleData } from "@/lib/duel/types";
import { playLock } from "@/lib/sound";
import { useGameKeys } from "@/lib/desktop";

import { soundCue } from "./logicFx";
import "@/polish-layout/polish-nov3-speedatt.css";
import "@/polish-attention/attention-redesign.css";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";

interface PanelProps {
  wires: WireColour[];
  buttons: BombButton[];
  light: boolean;
  serial: string;
  switchPosition: BombSwitch;
  cutWires?: number[];
  pressed?: ("A" | "B")[];
  onWire?: ((index: number) => void) | undefined;
  onButton?: ((label: "A" | "B") => void) | undefined;
  compact?: boolean;
  /** Live panel only: whole seconds left on the decorative LED timer (null = no timer). */
  ledSeconds?: number | null;
  /** True once DEFUSE is pressed: the LED freezes and the fuse spark dies. */
  frozen?: boolean;
  /** The last action, keyed by step count, for the cut and press animations. */
  lastAction?: { action: BombAction; key: number } | null;
}

/** The display at rest: a no-clock round has no countdown to show. */
export const NO_CLOCK_LED = "--:--";

export function ledText(seconds: number): string {
  const s = Math.max(0, seconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** The dark bomb box: thick coloured wires, two round caps, an LED and a plate. */
export function Panel({
  wires,
  buttons,
  light,
  serial,
  switchPosition,
  cutWires = [],
  pressed = [],
  onWire,
  onButton,
  compact = false,
  ledSeconds = null,
  frozen = false,
  lastAction = null,
}: PanelProps) {
  return (
    <div className={`bomb-plate logic-bomb relative flex h-full w-full flex-col justify-between rounded-2xl border-2 border-border p-2 ${frozen ? "logic-bomb-frozen" : ""}`}>
      <span aria-hidden="true" data-corner="tl" className="bomb-screw" />
      <span aria-hidden="true" data-corner="tr" className="bomb-screw" />
      <span aria-hidden="true" data-corner="bl" className="bomb-screw" />
      <span aria-hidden="true" data-corner="br" className="bomb-screw" />
      <div className="flex items-center justify-between gap-2 px-1">
        <span
          aria-hidden="true"
          className="rounded-full"
          style={{
            width: compact ? 8 : 12,
            height: compact ? 8 : 12,
            backgroundColor: light ? WIRE_HEX.YELLOW : "#3A3A3A",
            boxShadow: light ? `0 0 8px ${WIRE_HEX.YELLOW}` : "none",
          }}
        />
        {ledSeconds !== null && (
          <span className="logic-bomb-led-wrap" aria-hidden="true">
            <span className="logic-bomb-spark"><i /><i /><i /></span>
            <span className="logic-bomb-led font-mono font-bold">{ledText(ledSeconds)}</span>
          </span>
        )}
        <span
          className="bomb-serial logic-bomb-serial rounded bg-muted px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-foreground/90"
          style={{ backgroundColor: "#5A5A5A22" }}
        >
          {serial}
        </span>
        <span
          className="flex items-center gap-0.5 rounded border border-border bg-card p-0.5"
          role="img"
          aria-label={`Switch ${switchPosition}`}
        >
          {BOMB_SWITCH_POSITIONS.map((position) => (
            <span
              key={position}
              className={`h-3 w-3.5 rounded-sm ${position === switchPosition ? "bg-primary" : "bg-border"}`}
              title={position}
            />
          ))}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center gap-1 py-1">
        {wires.map((colour, index) => {
          const isCutWire = cutWires.includes(index);
          const justCut = isCutWire && lastAction?.action === `w${index}`;
          const strand = (style: CSSProperties, end?: "left" | "right") => (
            <span
              key={`${end ?? "whole"}-${justCut ? lastAction?.key : 0}`}
              className={`logic-wire rounded-full ${end ? `logic-wire-cut logic-wire-${end}` : ""} ${justCut ? "logic-wire-snap" : ""}`}
              style={{
                height: compact ? 4 : 10,
                backgroundColor: WIRE_HEX[colour],
                // The Attention overhaul: a braided, insulated sleeve rendered in Blender, repeated along the wire.
                backgroundImage: `url(${wireSprite(colour)})`,
                backgroundSize: "auto 100%",
                backgroundRepeat: "repeat-x",
                boxShadow: colour === "BLACK" ? "0 0 0 1px #6A6A74" : undefined,
                ...style,
              }}
            />
          );
          return (
            <button
              key={index}
              type="button"
              disabled={!onWire || isCutWire}
              onClick={() => onWire?.(index)}
              // 7 Nov 2026 (accessibility audit #16): the rules name colours, so the label does too.
              aria-label={`Wire ${index + 1}, ${colour.toLowerCase()}${isCutWire ? ", cut" : ""}`}
              className="bomb-wire-row flex w-full items-center gap-1"
              data-bomb-wire-row={index + 1}
            >
              <span className="bomb-wire-index font-mono text-sm font-bold text-muted-foreground">{index + 1}</span>
              <span className="relative flex flex-1 items-center">
                {!compact && <span aria-hidden="true" className="logic-terminal logic-terminal-left" />}
                {strand({ flex: isCutWire ? "0 0 42%" : 1, opacity: isCutWire ? 0.75 : 1 }, isCutWire ? "left" : undefined)}
                {isCutWire && <span className="relative flex-1">{justCut && !compact && <span aria-hidden="true" className="logic-wire-sparks"><i /><i /><i /><i /></span>}</span>}
                {isCutWire && strand({ flex: "0 0 42%", opacity: 0.75 }, "right")}
                {!compact && <span aria-hidden="true" className="logic-terminal logic-terminal-right" />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-4 pt-1">
        {buttons.map((button) => {
          const isDown = pressed.includes(button.label);
          const justPressed = lastAction?.action === `b${button.label}`;
          return (
            <button
              key={`${button.label}-${justPressed ? lastAction?.key : 0}`}
              type="button"
              disabled={!onButton}
              onClick={() => onButton?.(button.label)}
              aria-label={`Button ${button.label}, ${button.colour.toLowerCase()}${isDown ? ", pressed" : ""}`}
              className={`logic-bomb-cap flex items-center justify-center rounded-full border-2 font-mono text-xs font-bold ${justPressed ? "logic-bomb-cap-press" : ""}`}
              style={{
                width: compact ? 24 : 44,
                height: compact ? 24 : 44,
                backgroundColor: compact ? WIRE_HEX[button.colour] : "transparent",
                // The Attention overhaul: a domed cap in a steel bezel, rendered in Blender; pressed, a gold ring.
                backgroundImage: compact ? undefined : `url(${capSprite(button.colour)})`,
                backgroundSize: "100% 100%",
                borderColor: isDown ? "#E2C07A" : "transparent",
                color: button.colour === "BLACK" ? "#F2F2F2" : "#111",
                boxShadow: "none",
              }}
            >
              {button.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}


const TOKEN_RE = /(wires \d and \d\b|wire \d\b|button [AB]\b|press [AB]\b|\b(?:Red|Blue|Green|Yellow|White|Black)\b)/gi;

function Swatch({ colour }: { colour: WireColour }) {
  return (
    <span
      className="mx-0.5 inline-block h-2.5 w-4 shrink-0 rounded-[2px] align-middle shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
      style={{
        backgroundColor: WIRE_HEX[colour],
        border: colour === "BLACK" ? "1px solid #8A8A94" : "none",
      }}
    />
  );
}

/** The Attention overhaul: a wire or button named in a clue as a chip in its own colour, bold, easy to find. */
function Chip({ colour, children }: { colour: WireColour; children: ReactNode }) {
  return (
    <span className="bomb-chip" data-bomb-chip={colour.toLowerCase()} style={{ backgroundColor: WIRE_HEX[colour], color: CHIP_INK[colour] }}>
      {children}
    </span>
  );
}

/** Ink on each chip colour (dark on the light wires, light on the dark ones). */
const CHIP_INK: Record<WireColour, string> = { RED: "#140A0A", BLUE: "#06101F", GREEN: "#04140B", YELLOW: "#191400", WHITE: "#121216", BLACK: "#F2F2F2" };

function RuleText({
  text,
  wires,
  buttons,
}: {
  text: string;
  wires: WireColour[];
  buttons: { label: "A" | "B"; colour: WireColour }[];
}) {
  const parts = text.split(TOKEN_RE);
  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 0) return <span key={index}>{part}</span>;
        const lower = part.toLowerCase();
        
        if (lower.startsWith("wires ")) {
          const [a, b] = (part.match(/\d/g) ?? []).map(Number);
          const c1 = wires[(a ?? 1) - 1] ?? "WHITE";
          const c2 = wires[(b ?? 1) - 1] ?? "WHITE";
          return (
            <span key={index} className="inline-flex items-center font-bold text-foreground/90">
              <Chip colour={c1}>wire {a}</Chip>
              &nbsp;and&nbsp;
              <Chip colour={c2}>wire {b}</Chip>
            </span>
          );
        }
        
        if (lower.startsWith("wire ")) {
          const n = Number(part.slice(5));
          const colour = wires[n - 1] ?? "WHITE";
          return (
            <Chip key={index} colour={colour}>{part}</Chip>
          );
        }
        
        if (lower.startsWith("button ") || lower.startsWith("press ")) {
          const label = part.slice(-1) as "A" | "B";
          const colour = buttons.find((b) => b.label === label)?.colour ?? "WHITE";
          return (
            <Chip key={index} colour={colour}>{part}</Chip>
          );
        }
        
        const colour = part.toUpperCase() as WireColour;
        return (
          <Chip key={index} colour={colour}>{part.toLowerCase()}</Chip>
        );
      })}
    </>
  );
}

/** Fixed intro example — never randomised. */
const INTRO_CLUE: BombClue = { kind: "step", n: 1, a: "w1" };
const INTRO_WIRES: WireColour[] = ["RED", "BLUE"];
const INTRO_BUTTONS: BombButton[] = [
  { label: "A", colour: "RED" },
  { label: "B", colour: "BLUE" },
];
const INTRO_CUT = [1];

function IntroExample() {
  return (
    <div className="flex flex-col items-center gap-3">
      <PhraseCard clue={INTRO_CLUE} text="Step 1: cut wire 2." wires={INTRO_WIRES} steps={4} style={{ width: 186, height: 46 }} />
      <BombCase wires={INTRO_WIRES} buttons={INTRO_BUTTONS} switchPosition="MID" cut={INTRO_CUT} pressed={[]} time="01:30" status="live" width={290} height={204} snug />
      <p className="text-xs text-muted-foreground">
        Clue: “Step 1: cut wire 2.” So wire 2 is cut first. Work out every step and its order, then tap Defuse.
      </p>
    </div>
  );
}

// Only the parsed icon rules use buttons solely by letter. Older text
// rules can depend on the actual colour, so they keep the dealt caps.
export function displayButtons(puzzle: BombPuzzleData, icons: boolean): BombButton[] {
  if (!icons || (puzzle.bombVersion ?? 1) < 3) return puzzle.buttons;
  return puzzle.buttons.map((button) => ({
    ...button,
    colour: button.label === "A" ? "RED" : "BLUE",
  }));
}

/** bombVersion 4 plays on its own stage (bombPlayStage.tsx); every older bomb keeps this one. */
function Stage(props: PuzzleStageProps) {
  return bombPlay(props.puzzle) ? <BombPlayStage {...props} /> : <OlderStage {...props} />;
}

function OlderStage({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  checkMoves,
  stateKey = "bomb",
}: PuzzleStageProps) {
  const isBomb = puzzle.type === "bomb";
  const [actions, setActions] = useStageState<BombAction[]>(stateKey, "bombActions", () => []);
  const [frozenAt, setFrozenAt] = useState<number | null>(null);
  const submitted = useRef(false);
  const stepTotal = (isBomb ? puzzle.stepCount || BOMB_MAX_SEQUENCE : BOMB_MAX_SEQUENCE);
  // Expert (the Attention overhaul's levels): every step is checked live on the server; the first wrong one sets the
  // bomb off at once and sends the steps made (the server grades the same list). No Reset.
  const instant = isBomb && !!puzzle.bombInstant;
  const [blown, setBlown] = useState(false);
  // Stage 12 F2: a visible defuse once the server says so (the timer freezes green, the panel lights in turn, the
  // casing's screws spin out), with Clean cut stamped when no Reset was needed.
  const resets = useRef(0);
  const verdict = useLandedVerdict("bomb");
  const defused = verdict === true && submitted.current && !blown;
  // The Attention redesign (14 Dec 2026): a bomb whose every rule has an icon card is played on the drawn case.
  const cards = useMemo(() => (isBomb ? bombClueCards(puzzle.rules) : null), [isBomb, puzzle]);
  // The case's display shows the round's clock, so the header's timer steps aside (Joe, 14 Dec 2026).
  useOwnClock(!!cards);
  const buttons = useMemo(
    () => (isBomb ? displayButtons(puzzle, !!cards) : []),
    [isBomb, puzzle, cards],
  );
  const [blastAt, setBlastAt] = useState<number | null>(null);
  const [caseWon, setCaseWon] = useState(false);
  const counter = `Steps ${actions.length}/${stepTotal}`;
  useGoalText(cards ? counter : null);
  const goOff = () => {
    setBlastAt((at) => {
      if (at !== null) return at;
      attnSound("bomb.blast", { volume: 0.8 });
      return performance.now();
    });
  };
  // Each clue card's tick, sounded as it lands on the case.
  const doneCount = cards ? cards.filter(({ clue }) => bombClueDone(clue, puzzle.type === "bomb" ? puzzle.wires : [], actions)).length : 0;
  const lastDone = useRef(doneCount);
  useEffect(() => {
    if (doneCount > lastDone.current) attnSound("bomb.clueDone", { volume: 0.45 });
    lastDone.current = doneCount;
  }, [doneCount]);
  useEffect(() => {
    if (cards && verdict === false && submitted.current) goOff();
  }, [cards, verdict]); // eslint-disable-line react-hooks/exhaustive-deps
  useBoardFinish(
    cards
      ? {
          win: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            setCaseWon(true);
            attnSound("bomb.caseSafe", { volume: 0.7 });
            if (!reduced) gameFx("win", document.querySelector("[data-bomb-case-board] .bomb-case-wrap"), { silent: true });
            return reduced ? 240 : 1200;
          },
          loss: (fin) => {
            lightBoardFinish(fin);
            const { reduced } = fin;
            goOff();
            return reduced ? 240 : 1600;
          },
        }
      : {},
  );
  // Joe's rule (5 Dec 2026): the defuse shows once the signature beat is over, BEAT_CLEAR_MS after the press (the
  // verdict lands somewhere inside that), and the beat's hold is stretched to its end at the press itself, before the
  // verdict's hold is worked out.
  const pressedAt = useRef<number | null>(null);
  const afterPress = defused && pressedAt.current !== null ? Math.max(0, pressedAt.current + BEAT_CLEAR_MS - Date.now()) : 0;
  const finale = useFamilyFinish(defused, "bomb", SOLVE_FINISH_MS, false, afterPress);
  // Joe's rule (5 Dec 2026): Expert's instant blow-up is the round's own moment: it holds the round's finish, so the
  // shared Final tally never plays over the explosion.
  useFamilyFinish(blown, "bomb", OWN_MOMENT_MS);
  const live = useMoveSync(checkMoves, "bomb", (view) => {
    if (view.live || submitted.current) return;
    submitted.current = true;
    setBlown(true);
    attnSound("bomb.instant", { volume: 0.8 });
    if (cards) setBlastAt(performance.now());
    setFrozenAt(Date.now());
    onSubmit(encodeBombActions(latestActions.current));
  });
  const latestActions = useRef<BombAction[]>([]);
  const inFrame = useGoalProgress(
    cards ? null : { done: Math.min(actions.length, stepTotal), total: stepTotal, text: `${Math.min(actions.length, stepTotal)} / ${stepTotal} steps` },
  );
  useLevelGoal("bomb", !cards && isBomb && leveled(puzzle) ? `Defuse the bomb in ${stepTotal} steps` : null);

  useEffect(() => {
    onDraftAnswer?.(encodeBombActions(actions));
  }, [actions, onDraftAnswer]);

  const act = (action: BombAction) => {
    if (locked || submitted.current) return;
    // The Attention overhaul (15 Nov 2026, input only): no more steps than the bomb needs, and a button presses once.
    if (!bombActionAllowed(actions, action, stepTotal)) return;
    // The Attention overhaul (stage 2): a cut snips (its recording, with the sparks); a press is a heavy click on the
    // cap itself; each step fills the next pip of the frame's step bar with a small relay tick. Nothing reacts beyond
    // that: the order is judged at DEFUSE.
    if (isCut(action)) {
      soundCue("bomb.cut");
      gameFx("tap", document.querySelector(`[data-bomb-wire-row="${Number.parseInt(action.slice(1), 10) + 1}"]`), { silent: true });
    }
    else {
      attnSound("bomb.press", { volume: 0.75 });
      gameFx("tap", document.querySelector(`[aria-label^="Button ${action.slice(1)},"]`), { silent: true });
    }
    window.setTimeout(() => attnSound("bomb.step", { volume: 0.35, rate: 1 + actions.length * 0.04 }), 90);
    const next = [...actions, action];
    setActions(next);
    latestActions.current = next;
    if (instant) live(encodeBombActions(next));
  };

  useEffect(() => {
    if (locked || submitted.current || !isBomb) return;
    if (now < phaseStartedAt + (puzzle.timeLimitMs ?? BOMB_TIME_MS) - 400) return;
    submitted.current = true;
    pressedAt.current = Date.now();
    onSubmit(encodeBombActions(actions));
  }, [now, phaseStartedAt, actions, locked, isBomb, onSubmit]);

  const defuse = () => {
    if (locked || submitted.current) return;
    submitted.current = true;
    playLock();
    // The panel freezes at the press; whether it is defused is the server's verdict.
    setFrozenAt(Date.now());
    soundCue("bomb.defuse");
    pressedAt.current = Date.now();
    holdForFamilyFinish("bomb", pressedAt.current + BEAT_CLEAR_MS + SOLVE_FINISH_MS);
    onSubmit(encodeBombActions(actions));
  };

  // Desktop keys: 1–n cut that wire, A / B press that button, Enter = Defuse, R = Reset.
  useGameKeys((kind, key, event) => {
    if (!isBomb) return false;
    const wire = /^[1-9]$/.test(key) && Number(key) <= puzzle.wires.length ? Number(key) - 1 : null;
    const button = puzzle.buttons.find((b) => b.label.toLowerCase() === key);
    const used = wire !== null || button !== undefined || key === "Enter" || key === "r";
    if (!used || kind !== "down" || event.repeat) return used;
    if (wire !== null) {
      if (!actions.filter(isCut).some((action) => Number.parseInt(action.slice(1), 10) === wire)) act(cutAction(wire));
    } else if (button) act(pressAction(button.label));
    else if (key === "Enter") {
      if (!(locked || !actions.length)) defuse();
    } else if (!instant && !(locked || !actions.length || submitted.current)) {
      resets.current += 1;
      setActions([]);
    }
    return true;
  });

  if (!isBomb) return null;

  const cutWires = actions.filter(isCut).map((action) => Number.parseInt(action.slice(1), 10));
  const pressed = actions
    .filter((action) => !isCut(action))
    .map((action) => action.slice(1) as "A" | "B");
  const limitMs = puzzle.timeLimitMs ?? BOMB_TIME_MS;
  const ledSeconds = Math.ceil(Math.max(0, phaseStartedAt + limitMs - (frozenAt ?? now)) / 1000);
  const last = actions.at(-1);

  return (
    <div data-stage-column="2" data-logic-stage="bomb" data-bomb-blown={blown ? "" : undefined} data-bomb-instant={instant ? "" : undefined} data-bomb-defused={finale ? "" : undefined} className="relative flex min-h-0 flex-1 flex-col gap-2">
      {cards ? (
        <div data-game-arena="logic" data-bomb-redesign="">
          <CaseBoard
            cards={cards}
            wires={puzzle.wires}
            buttons={buttons}
            switchPosition={puzzle.switchPosition}
            actions={actions}
            cut={cutWires}
            pressed={pressed}
            time={inLongRound() ? NO_CLOCK_LED : ledText(ledSeconds)}
            status={blown || blastAt !== null ? "dead" : defused || finale || caseWon ? "safe" : "live"}
            blastAt={blastAt}
            disabled={locked || submitted.current}
            onAction={act}
          />
        </div>
      ) : (
      <div data-game-arena="logic">
        {/* The Attention overhaul: a clean matte card, each clue numbered on its own pip, names as coloured chips. */}
        <ol className="logic-bomb-rules bomb-clues w-full shrink-0 rounded-xl p-2" data-bomb-clues="">
          {puzzle.rules.map((rule, index) => (
            <li key={rule.id} className="bomb-clue">
              <span className="bomb-clue-pip" aria-hidden="true">{index + 1}</span>
              <span className="bomb-clue-text">
                <RuleText text={rule.text} wires={puzzle.wires} buttons={puzzle.buttons} />
              </span>
            </li>
          ))}
        </ol>

        <div className="logic-bomb-board flex w-full">
          <Panel
            wires={puzzle.wires}
            buttons={puzzle.buttons}
            light={puzzle.light}
            serial={puzzle.serial}
            switchPosition={puzzle.switchPosition}
            cutWires={cutWires}
            pressed={pressed}
            onWire={(index) => act(cutAction(index))}
            onButton={(label) => act(pressAction(label))}
            ledSeconds={ledSeconds}
            frozen={frozenAt !== null}
            lastAction={last ? { action: last, key: actions.length } : null}
          />
        </div>
      </div>
      )}
      {finale ? <FinishStamp text={resets.current === 0 ? (perfectMomentName("bomb") ?? "Defused") : "Defused"} sub={`${actions.length} steps`} /> : null}

      <div data-game-controls="actions" className="flex shrink-0 items-center justify-between">
        {cards && <span className="sr-only" role="status">{counter}</span>}
        {cards && (blown || blastAt !== null) ? (
          <strong role="status" className="bomb-loss-reason">
            {blown
              ? `Wrong action at step ${actions.length}`
              : frozenAt === null
                ? "Time ran out"
                : actions.length < stepTotal
                  ? "Incomplete sequence"
                  : "Incorrect sequence"}
          </strong>
        ) : (
          <>
            {inFrame ? null : (
              <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                steps <span className="text-primary">{actions.length}</span> /{" "}
                {puzzle.stepCount || BOMB_MAX_SEQUENCE}
              </p>
            )}
            <div className="flex flex-1 items-center justify-center">
              <Button
                type="button"
                disabled={locked || !actions.length}
                onClick={defuse}
                data-attn-action="primary"
                className="attn-action h-11 w-3/4 rounded-lg px-4 font-display text-sm font-bold uppercase tracking-widest disabled:opacity-40"
              >
                Defuse
              </Button>
            </div>
            {instant ? null : (
              <button
                type="button"
                disabled={locked || !actions.length || submitted.current}
                onClick={() => {
                  resets.current += 1;
                  setActions([]);
                }}
                data-attn-action="secondary"
                className="attn-action h-11 rounded-xl px-4 font-display text-xs font-bold uppercase tracking-widest disabled:opacity-40"
              >
                Reset
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/**
 * The Attention overhaul (input only): a step is taken only while fewer than the bomb's steps are made, a wire is cut
 * once and a button pressed once. No bank plan ever repeats an action or runs past its steps
 * (attention-overhaul-check), so this never blocks a defusing order.
 */
export function bombActionAllowed(actions: readonly BombAction[], action: BombAction, steps: number): boolean {
  return actions.length < steps && !actions.includes(action);
}

/** One step as a small picture: a wire's braided sleeve with its number, or a button's cap with its letter; "—" for none. */
export function StepPicture({
  action,
  wires,
  buttons,
  mine = false,
}: {
  action: BombAction | undefined;
  wires: WireColour[];
  buttons: { label: "A" | "B"; colour: WireColour }[];
  mine?: boolean;
}) {
  if (!action) return <span className="bomb-rv-pic bomb-rv-none">{mine ? "—" : ""}</span>;
  if (isCut(action)) {
    const index = Number.parseInt(action.slice(1), 10);
    const colour = wires[index] ?? "WHITE";
    return (
      <span className="bomb-rv-pic" aria-label={actionLabel(action, wires)}>
        <span className="bomb-rv-wire" style={{ backgroundImage: `url(${wireSprite(colour)})`, backgroundColor: WIRE_HEX[colour] }} aria-hidden="true">
          <i />
        </span>
        <FitText className="bomb-rv-word">Cut {index + 1}</FitText>
      </span>
    );
  }
  const label = action.slice(1) as "A" | "B";
  const colour = buttons.find((b) => b.label === label)?.colour ?? "WHITE";
  return (
    <span className="bomb-rv-pic" aria-label={actionLabel(action, wires)}>
      <span className="bomb-rv-cap" style={{ backgroundImage: `url(${capSprite(colour)})`, color: colour === "BLACK" ? "#F2F2F2" : "#111" }} aria-hidden="true">
        {label}
      </span>
      <FitText className="bomb-rv-word">Press {label}</FitText>
    </span>
  );
}

/** The reveal's status lamp: red, turning green on a verified defuse. */
export function BombLamp({ defused }: { defused: boolean }) {
  const cued = useRef(false);
  useEffect(() => {
    if (!defused || cued.current) return;
    cued.current = true;
    soundCue("bomb.solve");
  }, [defused]);
  return <span aria-hidden="true" className={`logic-bomb-lamp ${defused ? "logic-bomb-lamp-green" : ""}`} />;
}

/** Whether a revealed plan replays as an explosion; the answer reveal plays its cue. */
export function bombRevealExploded(puzzle: PuzzleRevealProps["puzzle"], answer: string | null | undefined): boolean {
  // bombVersion 4: a failed attempt puts the panel back; nothing goes off before the buzzer.
  if (puzzle.type !== "bomb" || bombPlay(puzzle)) return false;
  const required = decodeBombActions(puzzle.required ?? puzzle.sequence ?? "");
  return checkBombPlan(required, decodeBombConstraints(puzzle.constraints ?? ""), decodeBombActions(answer ?? "")).exploded;
}

/**
 * Stage 12's shared finish: the steps right in order ("Defused 3 of 6 steps"), the reveal's own line; on the public half
 * (no required plan) the steps made of the counter's total ("3 of 6 steps").
 */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  if (puzzle.type !== "bomb") return null;
  if (bombPlay(puzzle)) {
    const log = decodeBombLog(answer);
    // The public half: the steps on the case, never how many are right.
    if (!puzzle.sequence) return count(log.draft.length, puzzle.stepCount, "steps made", { one: "step made" });
    return count(replayBombPlay(puzzle, answer, decodeBombActions(puzzle.sequence)).best, puzzle.stepCount, "steps", { verb: "Defused" });
  }
  const mine = decodeBombActions(answer);
  const plan = puzzle.required ?? puzzle.sequence;
  // The public half has no plan to check against: the steps made, said as such.
  if (!plan) return count(mine.length, puzzle.stepCount, "steps made", { one: "step made" });
  const required = decodeBombActions(plan);
  const replay = checkBombPlan(required, decodeBombConstraints(puzzle.constraints ?? ""), mine);
  return count(replay.correctPrefix, required.length, "steps", { verb: "Defused" });
}

function Reveal(props: PuzzleRevealProps) {
  return bombPlay(props.puzzle) ? <BombPlayReveal {...props} /> : <OlderReveal {...props} />;
}

function OlderReveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining }: PuzzleRevealProps) {
  if (puzzle.type !== "bomb") return null;
  const cards = bombClueCards(puzzle.rules);
  const buttons = displayButtons(puzzle, !!cards);
  const required = decodeBombActions(puzzle.required ?? puzzle.sequence ?? "");
  const constraints = decodeBombConstraints(puzzle.constraints ?? "");
  const shown = decodeBombActions(puzzle.sequence ?? "");
  const mine = decodeBombActions(myAnswer ?? "");
  const replay = checkBombPlan(required, constraints, mine);
  const elapsed =
    myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;

  const rows = Math.max(shown.length, mine.length);
  const right = replay.correctPrefix;
  // The Attention overhaul's reveal (15 Nov 2026): one step track, the right action beside yours on each row, each a
  // small picture of the wire (its braided colour and number) or the button (its cap and letter); the first wrong step
  // ringed red and the steps after it dimmed. No "Solution" / "Yours" columns side by side, so no switch is needed.
  return (
    <div className="attn-rv" data-attn-reveal="bomb">
      <p className="flex items-center justify-center gap-2 font-display text-xl font-bold" data-bomb-outcome="">
        <BombLamp defused={myCorrect && replay.defused} />
        <span className={myCorrect ? "text-ok" : "text-warn"}>
          {/* Stage 12 (Joe): what was achieved, never "Exploded at step 4". */}
          {replay.exploded
            ? `Defused ${replay.correctPrefix} of ${required.length} step${required.length === 1 ? "" : "s"}`
            : replay.defused
              ? "Defused"
              : `${replay.correctPrefix} of ${required.length} steps right`}
        </span>
      </p>
      {cards && shown.length ? (
        <CaseReveal
          wires={puzzle.wires}
          buttons={buttons}
          switchPosition={puzzle.switchPosition}
          order={shown}
          defused={myCorrect && replay.defused}
          time={myCorrect && myMsRemaining !== undefined ? ledText(Math.ceil(myMsRemaining / 1000)) : "00:00"}
        />
      ) : null}
      <ol className="bomb-rv-steps" aria-label="The steps" data-bomb-steps="">
        <li className="bomb-rv-head" aria-hidden="true">
          <span />
          <span>Right order</span>
          <span>Your steps</span>
        </li>
        {Array.from({ length: rows }, (_, index) => {
          const state = replay.firstWrong === index ? "wrong" : replay.firstWrong !== null && index > replay.firstWrong ? "after" : index < right ? "right" : "open";
          return (
            <li key={index} className="bomb-rv-step" data-step-state={state}>
              <span className="bomb-rv-num">{index + 1}</span>
              <StepPicture action={shown[index]} wires={puzzle.wires} buttons={buttons} />
              <StepPicture action={mine[index]} wires={puzzle.wires} buttons={buttons} mine />
            </li>
          );
        })}
      </ol>
      <RevealStats
        game="bomb"
        items={[
          { id: "right", label: "Steps right", value: `${right} of ${required.length}`, tone: replay.defused ? "good" : right < required.length ? "bad" : undefined },
          { id: "made", label: "Steps made", value: mine.length },
          myCorrect && elapsed !== null ? { id: "time", label: "Time", value: `${elapsed.toFixed(1)} s` } : null,
        ]}
      />
    </div>
  );
}

/** The rules and panel are public; the required sequence is server-side only. */
export const bombDefusalPuzzle: PuzzleDefinition = {
  key: "bomb",
  name: gameDisplayName("bomb"),
  // Attention since 3 Nov 2026 (Joe's decision; Logic before).
  category: "attention",
  // New six-step rounds carry their own 90 s clock; this default covers stored four-step rounds.
  timeLimitMs: BOMB_TIME_MS,
  revealMs: 8_000,
  generate: () =>
    ({
      type: "bomb",
      wires: new Array<WireColour>(BOMB_WIRES).fill("RED"),
      buttons: [
        { label: "A", colour: "WHITE" },
        { label: "B", colour: "RED" },
      ],
      light: false,
      serial: "000",
      switchPosition: "MID",
      rules: [],
      stepCount: 0,
    }) satisfies BombPuzzleData,
  check: () => false,
  revealHeading: "The right moves",
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: BOMB_FINISH_MS, outcome: clockLoss, Box: BombBox, line: bombLine }),
};
