/**
 * Charge & Bank's stage, reveal and intro example (bankRev 1, Dec 2026), the first half: written, unregistered. Nothing
 * imports this file yet. The stage reads its stored puzzle through `chargebankDealOf` (a guard), so it compiles without
 * a change to the PuzzleData union; `chargebankPuzzleParts` is shaped for a PuzzleDefinition minus key, category and
 * generate, which the second half adds beside the registry entry (docs/arcade-standard/chargebank.md).
 */
import { useMemo } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import {
  CB_CHECKPOINT_INTERVAL, CB_CLEAN_WIPE, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_TAP_GAP, cbCheckpoint, cbCycleAt, cbInit, cbNum, cbPhase, cbStep,
  type CbState,
} from "@/lib/arcade/chargebank";
import { CB_BG, CB_WORLD_H, CB_WORLD_W, cbPadAt, chargebankArtGame } from "@/lib/arcade/chargebank.renderer";
import { CHARGEBANK_TIME_MS, chargebankDealOf, encodeChargebankRun, replayChargebankRun } from "@/lib/duel/chargebank";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

export const CHARGEBANK_NAME = "Charge & Bank";

const CHARGE: PointerPayload = { k: CB_INPUT_CHARGE, a: 0, b: 0, c: 0 };
const BANK: PointerPayload = { k: CB_INPUT_BANK, a: 0, b: 0, c: 0 };

/** The intro still's seed, and the first tick of its run (CHARGE hammered) with two warning lights lit. */
export const CB_STILL_SEED = 7;
let stillTicks: number | null = null;
export function chargebankStillTicks(): number {
  if (stillTicks !== null) return stillTicks;
  let s = cbInit(CB_STILL_SEED);
  for (let t = 1; t < 1800; t++) {
    s = cbStep(s, t % CB_TAP_GAP === 0 ? { t, k: CB_INPUT_CHARGE, a: 0, b: 0, c: 0, d: 0 } : null);
    if (t > 240 && cbPhase(s.cycles, cbCycleAt(s.cycles, s.ci, t), t).lit === 2) {
      stillTicks = t + 4;
      return stillTicks;
    }
  }
  stillTicks = 300;
  return stillTicks;
}

/** The intro still: the game's own renderer on a fixed seed, CHARGE hammered, a warning two lights in. */
function ChargebankIntroExample() {
  return (
    <ArtStill
      game={chargebankArtGame("normal")}
      worldW={CB_WORLD_W}
      worldH={CB_WORLD_H}
      seed={CB_STILL_SEED}
      ticks={chargebankStillTicks()}
      input={(state: CbState) => ((state.tick + 1) % CB_TAP_GAP === 0 ? { t: state.tick + 1, k: CB_INPUT_CHARGE, a: 0, b: 0, c: 0, d: 0 } : null)}
      caption="Hammer CHARGE, then BANK before the third light’s surge hits."
    />
  );
}

function ChargebankStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = chargebankDealOf(puzzle);
  const level = puzzleLevel(data);
  const game = useMemo(() => chargebankArtGame(level), [level]);
  // A press acts the moment it lands (on the way down), as a real button does.
  const pointer = (kind: "down" | "move" | "up", x: number, y: number): PointerPayload | null => {
    if (kind !== "down") return null;
    const pad = cbPadAt(x, y);
    return pad === "bank" ? BANK : pad === "charge" ? CHARGE : null;
  };
  return (
    <ArcadeCanvasStage
      diagKey="chargebank"
      label={`${CHARGEBANK_NAME}: tap CHARGE fast to fill the meter, tap BANK to keep it before a surge hits`}
      background={CB_BG}
      fitWorld
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={CB_WORLD_W}
      worldH={CB_WORLD_H}
      game={game}
      checkpoint={cbCheckpoint}
      interval={CB_CHECKPOINT_INTERVAL}
      encodeRun={encodeChargebankRun}
      discrete
      inputKind={CB_INPUT_CHARGE}
      pointer={pointer}
      keys={(kind, key, send, _state, event) => {
        const charge = key === " " || key === "j" || key === "J";
        const bank = key === "b" || key === "B" || key === "Enter";
        if (!charge && !bank) return false;
        // Held keys don't repeat: every counted press is a real press.
        if (kind === "down" && !event.repeat) send(charge ? CHARGE : BANK);
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's one line: what was banked, in how many deposits, and the clutches. */
export function chargebankLine(r: { banked: number; deposits: number; clutches: number; wipes: number }): string {
  return `${cbNum(r.banked)} banked in ${r.deposits} deposit${r.deposits === 1 ? "" : "s"} · ${r.clutches} clutch · ${r.wipes} wiped`;
}

function ChargebankReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = chargebankDealOf(puzzle);
  if (!data) return null;
  const result = replayChargebankRun(data.seed, myAnswer ?? "", puzzleLevel(data));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto px-3">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{chargebankLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      {result.lostWiped + result.lostEnd > 0 ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`Lost: ${cbNum(result.lostWiped)} to surges, ${cbNum(result.lostEnd)} unbanked at the buzzer`}</p>
      ) : null}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">Same surges for everyone</p>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("chargebank"), category and generate (the server's
 * `generateChargebank(roomSeed, level)` in chargebankDeal.server.ts), which the second half adds beside the registry entry.
 */
export const chargebankPuzzleParts = {
  name: CHARGEBANK_NAME,
  timeLimitMs: CHARGEBANK_TIME_MS,
  revealMs: 6_000,
  /** Graded from the replayed run, so check() never decides anything; the score is the server's. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Bank as much charge as you can in 60 seconds.",
    how: [
      { action: "Tap CHARGE fast", detail: "to fill the meter; it leaks when you stop. Hold it and the multiplier climbs to ×6." },
      { action: "Tap BANK", detail: "to keep what you hold. Three red lights, then a surge wipes anything unbanked." },
      { action: "Bank after the third light,", detail: "just before the surge, for a clutch bank: +25 %." },
      { action: "Some warnings fizzle", detail: "after one or two lights. Hold your nerve.", helpOnly: true },
      { action: "BANK seals the pad", detail: "for half a second.", helpOnly: true },
      { action: "Anything unbanked", detail: "at the buzzer is lost.", helpOnly: true },
      { action: "Same surges, same moments,", detail: "for everyone.", helpOnly: true },
    ],
    score: `Banked: what you bank, up to 130. Clutch banks: an equal share of 40 for each surge you clutch. Biggest deposit: up to 15. Clean run: up to 15, ${CB_CLEAN_WIPE} off for every wipe. Total 200.`,
  } satisfies PuzzleInstructions,
  IntroExample: ChargebankIntroExample,
  Stage: ChargebankStage,
  Reveal: ChargebankReveal,
};

export { ChargebankStage, ChargebankReveal, ChargebankIntroExample };
