/**
 * Charge & Bank's stage, reveal and intro example (bankRev 1, Dec 2026), the first half: written, unregistered. Nothing
 * imports this file yet. The stage reads its stored puzzle through `chargebankDealOf` (a guard), so it compiles without
 * a change to the PuzzleData union; `chargebankPuzzleParts` is shaped for a PuzzleDefinition minus key, category and
 * generate, which the second half adds beside the registry entry (docs/arcade-standard/chargebank.md).
 */
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { canvasRatio } from "@/lib/battery";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ChargebankPads } from "@/components/puzzles/ChargebankPads";
import {
  CB_CHECKPOINT_INTERVAL, CB_INPUT_BANK, CB_INPUT_CHARGE, CB_TAP_GAP, cbCheckpoint, cbCycleAt, cbInit, cbNum, cbPhase, cbStep, type CbState,
} from "@/lib/arcade/chargebank";
import { CB_BG, CB_RUN_H, CB_RUN_W, CB_WORLD_H, CB_WORLD_W, chargebankArtGame, paintChargebankRun } from "@/lib/arcade/chargebank.renderer";
import { CHARGEBANK_TIME_MS, chargebankDealOf, encodeChargebankRun } from "@/lib/duel/chargebank";
import { chargebankTimeline, type ChargebankTimeline } from "@/lib/duel/chargebankTimeline";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";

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
  // Two thumbs: the pads are real buttons over the world (ChargebankPads, each its own pointerdown), so CHARGE and
  // BANK both land while the other is held. The canvas itself takes no press.
  const pointer = (): PointerPayload | null => null;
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
      overlay={(send) => <ChargebankPads locked={locked} onPress={(press) => send(press === "bank" ? BANK : CHARGE)} />}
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

/** The reveal's one line (screen readers, the room's text summaries): what was banked, in how many deposits, the clutches. */
export function chargebankLine(r: { banked: number; deposits: number; clutches: number; wipes: number }): string {
  return `${cbNum(r.banked)} banked in ${r.deposits} deposit${r.deposits === 1 ? "" : "s"} · ${r.clutches} clutch · ${r.wipes} wiped`;
}

/** The run as one picture, drawn by the game's renderer onto one canvas at the reveal's width (paintChargebankRun). */
function RunCanvas({ timeline }: { timeline: ChargebankTimeline }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(CB_RUN_W);
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(240, Math.round(node.clientWidth || CB_RUN_W)));
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  const cssH = Math.round((CB_RUN_H * width) / CB_RUN_W);
  useLayoutEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx) return;
    const ratio = canvasRatio();
    node.width = Math.round(width * ratio);
    node.height = Math.round(cssH * ratio);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, node.width, node.height);
    const k = (width * ratio) / CB_RUN_W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    paintChargebankRun(ctx, timeline);
  }, [timeline, width, cssH]);
  const t = timeline;
  return (
    <div ref={box} className="w-full">
      <canvas
        ref={canvas}
        className="reveal-run-picture"
        style={{ height: cssH }}
        role="img"
        data-chargebank-run-picture=""
        aria-label={`Your run: ${chargebankLine({ banked: t.banked, deposits: t.deposits.length, clutches: t.clutches, wipes: t.wipes.length })}`}
      />
    </div>
  );
}

const KEY_ITEM = { display: "inline-flex", alignItems: "center", gap: 6 } as const;

/**
 * Charge & Bank's picture of the run (PuzzleDefinition.RunPicture's shape, and the game's own Reveal): the four numbers
 * the score is made of, big, the minute drawn as one picture under them, a short key, then the parts small. Everything
 * comes from the stored log replayed through the real sim on the phone (chargebankTimeline); no score is worked out here.
 */
export function ChargebankRunView({ timeline }: { timeline: ChargebankTimeline }) {
  const t = timeline;
  const stats: { key: string; value: string; label: string }[] = [
    { key: "banked", value: cbNum(t.banked), label: "Banked" },
    { key: "clutch", value: `${t.clutches} / ${t.chances}`, label: t.chances === 1 ? "Surge clutched" : "Surges clutched" },
    { key: "biggest", value: cbNum(t.biggest), label: "Biggest deposit" },
    { key: "pressure", value: `${t.pressured}`, label: "Under pressure" },
  ];
  const lost = t.wiped + t.lostEnd;
  return (
    <div data-chargebank-run="" className="reveal-run">
      <div className="reveal-stats" data-reveal-stats="">
        {stats.map((stat) => (
          <div key={stat.key} className="reveal-stat" data-reveal-stat={stat.key}>
            <span className="reveal-stat-value">{stat.value}</span>
            <span className="reveal-stat-label">{stat.label}</span>
          </div>
        ))}
      </div>
      <RunCanvas timeline={t} />
      <div data-chargebank-run-key="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 14, rowGap: 4, fontSize: 13, fontWeight: 600, color: "var(--reveal-text-2, var(--jz-text-2))" }}>
        <span style={KEY_ITEM}>
          <svg width="12" height="14" viewBox="-6 -7 12 14" aria-hidden="true"><path d="M0 -7L6 0L0 7L-6 0Z" fill="var(--jz-gold)" /></svg>
          Clutch bank
        </span>
        <span style={KEY_ITEM}>
          <svg width="10" height="10" viewBox="-5 -5 10 10" aria-hidden="true"><circle r={3.5} fill="var(--jz-gold)" /></svg>
          Under a light
        </span>
        <span style={KEY_ITEM}>
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><rect width="14" height="12" rx="2" fill="var(--jz-red)" opacity={0.35} /></svg>
          Warning
        </span>
        <span style={KEY_ITEM}>
          <svg width="14" height="12" viewBox="0 0 14 12" aria-hidden="true"><rect width="14" height="12" rx="2" fill="var(--jz-cyan)" opacity={0.3} /></svg>
          Fizzle
        </span>
        {t.wipes.length > 0 ? (
          <span style={KEY_ITEM}>
            <svg width="14" height="14" viewBox="-7 -7 14 14" aria-hidden="true"><circle r={6} fill="var(--jz-red)" /></svg>
            {t.wipes.length === 1 ? "Wipe" : `${t.wipes.length} wipes`}
          </span>
        ) : null}
      </div>
      <div data-chargebank-parts="" style={{ display: "grid", gridTemplateColumns: "1fr auto", columnGap: 12, rowGap: 2, fontSize: 13, lineHeight: "18px", color: "var(--reveal-text-2, var(--jz-text-2))" }}>
        {t.parts.map((part) => (
          <div key={part.key} className="contents" data-chargebank-part={part.key}>
            <span className="min-w-0 truncate">{part.label}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--jz-text)", fontWeight: 700 }}>{`${part.points} / ${part.max}`}</span>
          </div>
        ))}
        {lost > 0 ? (
          <span style={{ gridColumn: "1 / -1" }}>{`Lost ${cbNum(t.wiped)} to surges, ${cbNum(t.lostEnd)} unbanked at the buzzer`}</span>
        ) : null}
      </div>
    </div>
  );
}

/** The arcade reveal's run picture (PuzzleDefinition.RunPicture; the second half registers it). */
export function ChargebankRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = chargebankDealOf(puzzle);
  const timeline = useMemo(() => (data ? chargebankTimeline(data.seed, myAnswer, puzzleLevel(data)) : null), [data?.seed, data?.level, myAnswer]);
  if (!timeline) return null;
  return (
    <div data-run-picture="chargebank" className="flex w-full shrink-0 justify-center animate-fade-in">
      <ChargebankRunView timeline={timeline} />
    </div>
  );
}

function ChargebankReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = chargebankDealOf(puzzle);
  const timeline = useMemo(() => (data ? chargebankTimeline(data.seed, myAnswer ?? "", puzzleLevel(data)) : null), [data?.seed, data?.level, myAnswer]);
  if (!timeline) return null;
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start overflow-y-auto px-3">
      <ChargebankRunView timeline={timeline} />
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
      { action: "Bank while a light is lit", detail: "(a fizzle’s too) for Banked under pressure.", helpOnly: true },
      { action: "BANK seals the pad", detail: "for half a second.", helpOnly: true },
      { action: "Anything unbanked", detail: "at the buzzer is lost.", helpOnly: true },
      { action: "Same surges, same moments,", detail: "for everyone.", helpOnly: true },
    ],
    score: "Banked: what you bank, up to 130. Clutch banks: an equal share of 40 for each surge you clutch. Biggest deposit: up to 15. Banked under pressure: deposits made while a warning light is lit, up to 15. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: ChargebankIntroExample,
  Stage: ChargebankStage,
  Reveal: ChargebankReveal,
  RunPicture: ChargebankRunPicture,
};

export { ChargebankStage, ChargebankReveal, ChargebankIntroExample };
