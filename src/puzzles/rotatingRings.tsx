import { gameDisplayName } from "@/lib/duel/gameNames";
import { solvedMovesText } from "@/lib/duel/scoring";
import { useEffect, useMemo, useRef, useState } from "react";

import { RingsDeck as Rings } from "@/components/puzzles/pattern/ringsDeck";
import { Button } from "@/components/ui/button";
import {
  decodeRingTaps,
  encodeRingTap,
  encodeRingTaps,
  freshOffsets,
  replayRings,
  ringPattern,
} from "@/lib/duel/rings";
import { useStageState } from "@/lib/duel/stageState";
import {
  RINGS_COLOURS,
  RINGS_COUNT,
  RINGS_SEGMENTS,
  RINGS_TIME_MS,
  type RingsPuzzleData,
} from "@/lib/duel/types";
import { lastMoment } from "@/lib/duel/longRound";
import { useSolveMoment } from "@/lib/fx/patternFx";
import { useFrameProgress } from "@/components/puzzles/batchP/LiveSummary";
import { FramePills, parPills } from "@/components/puzzles/pattern/framePills";
import { playLock } from "@/lib/sound";
import { directionOf, useGameKeys } from "@/lib/desktop";

import { dealPinned } from "@/lib/duel/dealEra";
import { prePuzzlesBPinned, usesPuzzlesB } from "@/lib/duel/puzzlesB";
import { GEAR_TIME_MS, RINGS_REV_GEARS, gearDealOf, gearTrain, gearTrainOf, gearTurn, replayGear } from "@/lib/duel/ringsGear";
import { gearPlateLayout, gearPose } from "@/lib/three/ringsGearBoard";
import { count, type Achieved } from "@/lib/finish/achieved";
import type { PuzzleData } from "@/lib/duel/types";
import { RingsGearPlate } from "@/components/puzzles/rings/RingsGearPlate";
import { RingsGearStage } from "@/components/puzzles/rings/RingsGearStage";
import { RingsGearReveal } from "@/components/puzzles/rings/RingsGearReveal";
import { TurntableBoard } from "@/components/puzzles/pattern/looks/TurntableBoard";
import { TurntableBox } from "@/components/puzzles/pattern/looks/TurntableBox";
import { TurntableReveal } from "@/components/puzzles/pattern/looks/TurntableReveal";
import { useLookFinish } from "@/components/puzzles/pattern/looks/useLookFinish";
import { TURNTABLE_FINISH_MS, TurntableStage } from "@/components/puzzles/pattern/looks/TurntableStage";
import { prePatternDec22Pinned, usesPatternDec22 } from "@/lib/duel/patternDec22";
import { puzzleRoundEnd } from "@/lib/roundEnd/types";
import "@/polish-pattern/rings-gear.css";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** A ring's number in a small disc (1 = innermost), with the way it turns when "dir" is set. */
function RingChip({ ring, dir }: { ring: number; dir?: "same" | "opposite" }) {
  return (
    <span className="rings-legend-chip" data-turn={dir}>
      <span className="rings-legend-num">{ring + 1}</span>
      {dir ? <span aria-hidden="true" className="rings-legend-turn">{dir === "same" ? "↻" : "↺"}</span> : null}
    </span>
  );
}

/**
 * The link legend shown above the rings. Puzzle polish (3 Nov 2026, display only): a small diagram instead of tiny
 * monospace lines. One row per ring that drives others: its numbered disc turning clockwise (↻), an arrow, then each
 * linked ring's disc turning the same way (↻) or the opposite way (↺), with "same" / "opposite" spelt out. The legend
 * lines stay as the list's accessible name.
 */
function Legend({ pattern }: { pattern: number }) {
  const { links, legend } = ringPattern(pattern);
  const drivers = [...new Set(links.map((link) => link.from))];
  return (
    <ul className="rings-legend" data-rings-legend="" aria-label={legend.join(". ")}>
      {drivers.map((from) => {
        const targets = links.filter((link) => link.from === from);
        const ways = new Set(targets.map((link) => link.sign));
        return (
          <li key={from} className="rings-legend-row" aria-hidden="true">
            <RingChip ring={from} dir="same" />
            <span aria-hidden="true" className="rings-legend-arrow">→</span>
            {targets.map((link) => (
              <RingChip key={link.to} ring={link.to} dir={link.sign === 1 ? "same" : "opposite"} />
            ))}
            <span aria-hidden="true" className="rings-legend-word">
              {ways.size > 1 ? "" : targets[0]!.sign === 1 ? "same way" : "opposite way"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const EXAMPLE_ROW = [0, 1, 2, 3, 0, 1, 2, 3];
const EXAMPLE_PATTERN = 0;
/** Ring 2 is a turn behind, so is ring 4 (in the other direction) — one tap on ring 2 fixes both. */
const EXAMPLE_SEGMENTS = [0, 1, 0, 7, 0].map((offset) =>
  EXAMPLE_ROW.map((_c, index) => EXAMPLE_ROW[(index + offset) % 8]!),
);

/**
 * ringsRev 5's example (comebacks build 2): Easy's three big rings, flat, the middle ring picked with its reach marked
 * (the gallery's start frame), and the coach's line. Display only.
 */
const GEAR_EXAMPLE_TRAIN = gearTrain("easy");
const GEAR_EXAMPLE_LAYOUT = gearPlateLayout(GEAR_EXAMPLE_TRAIN, 300, 260, 0);
const GEAR_EXAMPLE_POS = [1, 7, 0];
/** ringsRev 7: the middle ring held to the right. */
const GEAR_EXAMPLE_GHOST = gearTurn(GEAR_EXAMPLE_TRAIN, GEAR_EXAMPLE_POS, 1, 1);
const GEAR_EXAMPLE_POSE = gearPose(GEAR_EXAMPLE_TRAIN, GEAR_EXAMPLE_POS, { picked: 1 });

function IntroExample() {
  if (dealPinned("ringsPreGears")) return <LegacyIntroExample />;
  // ringsRev 6 (the December 2026 looks build): the same three wheels as they are played.
  if (!prePatternDec22Pinned())
    return (
      <div className="rg-example" data-rg-example="">
        <div className="tt-example">
          <TurntableBoard train={GEAR_EXAMPLE_TRAIN} level="easy" pos={GEAR_EXAMPLE_POS} picked={1} ghost={prePuzzlesBPinned() ? null : GEAR_EXAMPLE_GHOST} />
        </div>
        <p className="rg-example-caption">{prePuzzlesBPinned() ? "Tap a ring, then turn it." : "Tap a ring, then hold an arrow to see where the jewels land. Let go to turn."} Only the rings it touches (lit blue) turn, the other way.</p>
      </div>
    );
  return (
    <div className="rg-example" data-rg-example="">
      <RingsGearPlate train={GEAR_EXAMPLE_TRAIN} layout={GEAR_EXAMPLE_LAYOUT} pose={GEAR_EXAMPLE_POSE} artHidden={false} tags={[]} ids="rg-example" />
      <p className="rg-example-caption">Tap a ring, then turn it. Only the rings it touches (lit blue) turn, the other way.</p>
    </div>
  );
}

/** Fixed intro example (ringsRev 4 and before) — one linked turn brings the rings into line. */
function LegacyIntroExample() {
  return (
    <div className="flex w-full flex-col items-center gap-2">
      <div className="flex items-center gap-3">
        <Rings segments={EXAMPLE_SEGMENTS} offsets={[0, 0, 0, 0, 0]} size={86} />
        <span className="font-mono text-xs text-muted-foreground">→</span>
        <Rings segments={EXAMPLE_SEGMENTS} offsets={[0, 7, 0, 1, 0]} size={86} />
      </div>
      <Legend pattern={EXAMPLE_PATTERN} />
      <p className="text-center text-xs text-muted-foreground">
        One turn of ring 2 also turns ring 4 the other way – every spoke is one colour and every strobe dot lights.
      </p>
    </div>
  );
}

/**
 * ringsRev 5 (comebacks build 2, 18 Dec 2026): the gear train (src/components/puzzles/rings/); every older round keeps the
 * concentric rings' stage and reveal below, unchanged.
 */
function Stage(props: PuzzleStageProps) {
  const deal = useMemo(() => gearDealOf(props.puzzle.type === "rings" ? props.puzzle : null), [props.puzzle]);
  const looks = !!deal && usesPatternDec22(props.puzzle, "rings");
  useLookFinish("rings", !looks);
  if (looks) return <TurntableStage {...props} deal={deal} holds={usesPuzzlesB(props.puzzle, "rings")} />;
  if (deal) return <RingsGearStage {...props} deal={deal} />;
  return <LegacyStage {...props} />;
}

function LegacyStage({
  puzzle,
  phaseStartedAt,
  now,
  locked,
  onSubmit,
  onDraftAnswer,
  stateKey = "rings",
}: PuzzleStageProps) {
  const data: RingsPuzzleData | null = puzzle.type === "rings" ? puzzle : null;
  const [taps, setTaps] = useStageState<number[]>(stateKey, "ringTaps", () => []);
  const [selectedRing, setSelectedRing] = useState(0);
  const submitted = useRef(false);
  const replay = useMemo(() => (data ? replayRings(data.segments, data.pattern, taps) : null), [data, taps]);
  const celebrate = useSolveMoment(replay?.solved ?? false, "rings.solve");
  const inFrame = useFrameProgress(replay?.aligned ?? 0, RINGS_SEGMENTS, "spokes");

  useEffect(() => {
    onDraftAnswer?.(encodeRingTaps(taps));
  }, [taps, onDraftAnswer]);

  useEffect(() => {
    if (!data || locked || submitted.current) return;
    if (now < phaseStartedAt + lastMoment(RINGS_TIME_MS) - 400) return;
    submitted.current = true;
    onSubmit(encodeRingTaps(taps));
  }, [now, phaseStartedAt, locked, data, taps, onSubmit]);

  // Desktop keys: ↑ ↓ (W/S) select the next ring out / in, ← → (A/D) turn it anticlockwise / clockwise (↺ ↻).
  useGameKeys((kind, key) => {
    if (!data || !replay) return false;
    const dir = directionOf(key);
    if (dir === null) return false;
    if (kind !== "down") return true;
    if (dir === "up") setSelectedRing((ring) => Math.min(RINGS_COUNT - 1, ring + 1));
    else if (dir === "down") setSelectedRing((ring) => Math.max(0, ring - 1));
    else turn(selectedRing, dir === "right");
    return true;
  });

  if (!data || !replay) return null;

  const turn = (ring: number, clockwise: boolean) => {
    if (locked || submitted.current || replay.solved) return;
    const next = [...taps, encodeRingTap(ring, clockwise)];
    setTaps(next);
    const after = replayRings(data.segments, data.pattern, next);
    if (after.solved) {
      submitted.current = true;
      playLock();
      onSubmit(encodeRingTaps(next));
      return;
    }
  };

  return (
    <div data-stage-column="2" data-polish="rings" className="flex min-h-0 w-full flex-1 flex-col items-center gap-2 pt-1">
      <div className="flex min-h-10 shrink-0 items-center justify-center py-1"><Legend pattern={data.pattern} /></div>
      <div data-game-arena="board" className="puzzle-square-space flex min-h-0 w-full flex-1 items-center justify-center">
        <div className="puzzle-square-board aspect-square [&>svg]:h-full [&>svg]:w-full">
        <Rings
          segments={data.segments}
          offsets={replay.offsets}
          size={351}
          selectedRing={selectedRing}
          onSelect={setSelectedRing}
          solved={replay.solved}
          celebrate={celebrate}
        />
        </div>
      </div>
      {inFrame ? (
        <FramePills
          testId="rings"
          items={[
            { id: "ring", label: "Ring", value: selectedRing + 1 },
            // ringsRev 1 (depth batch 4): "Turns n" and "Par p".
            ...((data.ringsRev ?? 0) >= 1 && (data.par ?? 0) > 0
              ? parPills("Turns", replay.moves, data.par!, "turns")
              : [{ id: "turns", label: "Turns", value: replay.moves }]),
          ]}
        />
      ) : (
        <p data-game-controls="status" className="shrink-0 font-mono text-xs uppercase tracking-widest text-muted-foreground">
          ring {selectedRing + 1} selected · turns{" "}
          <span className="text-primary">{replay.moves}</span> · spokes{" "}
          <span className="text-primary">
            {replay.aligned} / {RINGS_SEGMENTS}
          </span>
        </p>
      )}
      <div data-game-controls="actions" className="grid h-[52px] w-full shrink-0 grid-cols-2 gap-3 px-2">
        <Button
          type="button"
          variant="outline"
          aria-label="Rotate selected ring anticlockwise"
          className="h-[52px] text-2xl"
          onClick={() => turn(selectedRing, false)}
        >
          ↺
        </Button>
        <Button
          type="button"
          variant="outline"
          aria-label="Rotate selected ring clockwise"
          className="h-[52px] text-2xl"
          onClick={() => turn(selectedRing, true)}
        >
          ↻
        </Button>
      </div>
    </div>
  );
}

function Reveal(props: PuzzleRevealProps) {
  const deal = gearDealOf(props.puzzle.type === "rings" ? props.puzzle : null);
  if (deal && usesPatternDec22(props.puzzle, "rings")) return <TurntableReveal deal={deal} answer={props.myAnswer ?? ""} turns={props.myExtra?.["answerTurns"]} />;
  if (deal) return <RingsGearReveal deal={deal} answer={props.myAnswer ?? ""} />;
  return <LegacyReveal {...props} />;
}

function LegacyReveal({ timeLimitMs, puzzle, myAnswer, myCorrect, myMsRemaining, scoreParts }: PuzzleRevealProps) {
  if (puzzle.type !== "rings") return null;
  const replay = replayRings(puzzle.segments, puzzle.pattern, decodeRingTaps(myAnswer ?? ""));
  const elapsed =
    myMsRemaining === undefined ? null : Math.round((timeLimitMs - myMsRemaining) / 100) / 10;
  const min = puzzle.minMoves ?? 0;
  const solvedOffsets = replay.solved
    ? replay.offsets
    : replayRings(puzzle.segments, puzzle.pattern, puzzle.solution ?? []).offsets;

  return (
    <div className="rings-reveal flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <div className="rings-reveal-space">
        <Rings
          segments={puzzle.segments}
          offsets={puzzle.solution || replay.solved ? solvedOffsets : freshOffsets()}
          size={200}
          solved={replay.solved}
        />
      </div>
       <p className="font-mono text-base text-muted-foreground">Solved rings</p>
       {!replay.solved && (
         <>
           <div className="rings-reveal-space rings-reveal-mine">
             <Rings segments={puzzle.segments} offsets={replay.offsets} size={160} />
           </div>
           <p className="font-mono text-base text-muted-foreground">Your result</p>
         </>
       )}
      <p
        className={`whitespace-normal break-words text-center font-mono text-base font-bold ${myCorrect ? "text-primary" : "text-foreground"}`}
      >
        {replay.solved
          ? solvedMovesText(replay.moves, min, myMsRemaining, timeLimitMs, "B", scoreParts)
          : `${replay.aligned} / ${RINGS_SEGMENTS} spokes`}
      </p>
       {!replay.solved && <p className="font-mono text-base text-muted-foreground">{replay.moves} moves · {(puzzle.ringsRev ?? 0) >= 1 ? "par" : "min"} {min}</p>}
    </div>
  );
}

/** ringsRev 5's intro line for a level other than Normal ("3 big rings, par 3"); null on Normal and older stamps. */
function gearIntroLine(puzzle: PuzzleData): string | null {
  const deal = gearDealOf(puzzle.type === "rings" ? puzzle : null);
  if (!deal || deal.level === "normal") return null;
  const t = gearTrainOf(deal);
  const pins = t.rings.filter(([k]) => k === "P").length;
  return `${t.rings.length} rings${pins ? `, ${pins} pinion${pins === 1 ? "" : "s"}` : ""}${t.locked >= 0 ? ", one locked" : ""}, par ${deal.par}`;
}

/** Stage 12's puzzle finish (ringsRev 5): jewels placed on their marks, "3 of 4 jewels placed" (24 characters at most). Display only. */
function achieved(puzzle: PuzzleData, answer: string): Achieved | null {
  const deal = gearDealOf(puzzle.type === "rings" ? puzzle : null);
  if (!deal) return null;
  const r = replayGear(deal, answer);
  return count(r.onMarks, deal.start.length, "jewels placed", { one: "jewel placed" });
}

/** The fallback deal (never dealt to a room; the server deals): Normal's train on a fixed start, par 4. */
const FALLBACK_DEAL: RingsPuzzleData = { type: "rings", pattern: 0, segments: [], ringsRev: RINGS_REV_GEARS, start: [6, 2, 0, 2], par: 4 };

/**
 * The gear train's layout and par are public; one shortest turn order stays private (secrets.ts). Older rounds: the
 * rings are public; the minimum and one shortest turn order stay private.
 */
export const rotatingRingsPuzzle: PuzzleDefinition = {
  key: "rings",
  name: gameDisplayName("rings"),
  category: "pattern",
  timeLimitMs: RINGS_TIME_MS,
  revealMs: 5_000,
  generate: () => FALLBACK_DEAL,
  check: () => false,
  revealHeading: "In line",
  introLine: gearIntroLine,
  IntroExample,
  Stage,
  Reveal,
  achieved,
  roundEnd: puzzleRoundEnd({ finishMs: TURNTABLE_FINISH_MS, Box: TurntableBox }),
};
