/**
 * Charge & Bank's stage, reveal and intro example (bankRev 1, Dec 2026; bankRev 2, 22 Dec 2026: timed pulses, true and
 * false warnings; bankRev 4, 1 Jan 2027: the beat and the catch, each press placed and answered by chargebank4Hand.ts). The
 * stage reads its stored puzzle through
 * `chargebankDealOf` (a guard). The look is the signed gallery's (14 Dec 2026): the world fills the play box down to the
 * two thumb pads, the scene strips carry the board around it, and the run ends in a drawn win (gold) or loss (red)
 * finish and the RUN BANKED card before submit (`endHoldMs`). See docs/arcade-standard/chargebank.md, "Look".
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { puzzleLevel } from "@/lib/levels/levels";
import { arcadeCanvasRatio } from "@/lib/fx/lowEnd";
import { chargebank4Sounds, chargebankSounds } from "@/lib/fx/gameSounds";
import { revealOverflow } from "@/components/duel/revealOverflow";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { ChargebankPads } from "@/components/puzzles/ChargebankPads";
import {
  CB_CHECKPOINT_INTERVAL, CB_INPUT_BANK, CB_INPUT_CHARGE, cbCycleAt, cbNum, cbPhase, type CbState,
} from "@/lib/arcade/chargebank";
import { BANK_REV_DEALT, bankRevOf, cb2AtRisk, cb2Press, chargebank2Score, chargebankCheckpointOf, isCb2 } from "@/lib/arcade/chargebank2";
import { BANK_REV_CATCH, cb4Init, cb4Steady, cb4Step, chargebank4Score, isCb4 } from "@/lib/arcade/chargebank4";
import { Cb4Hand, holdCb4 } from "@/lib/arcade/chargebank4Hand";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import {
  CB_BG, CB_RUN_MIN_H, CB_WORLD_H, CB_WORLD_W, chargebankArtGame, chargebankEndHoldMs, chargebankScene, chargebankSceneKey, chargebankWon, paintChargebankRun,
} from "@/lib/arcade/chargebank.renderer";
import { CB_FINISH_LOSS_MS, CB_FINISH_WIN_MS, chargebankOutcome } from "@/lib/arcade/chargebankLook2.renderer";
import { ChargebankBox } from "@/components/joulz/ChargebankBox";
import { chargebankBoxLine } from "@/components/joulz/lines";
import { arcadeRoundEnd, scoreOutcome } from "@/lib/roundEnd/types";
import { CHARGEBANK_TIME_MS, chargebankDealOf, encodeChargebankRun } from "@/lib/duel/chargebank";
import { chargebankTimeline, type ChargebankTimeline } from "@/lib/duel/chargebankTimeline";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps, RunPictureProps } from "./types";
import type { ChargebankPuzzleData } from "@/lib/duel/types";
import { gameDisplayName } from "@/lib/duel/gameNames";

export const CHARGEBANK_NAME = "Charge & Bank";

const CHARGE: PointerPayload = { k: CB_INPUT_CHARGE, a: 0, b: 0, c: 0 };
const BANK: PointerPayload = { k: CB_INPUT_BANK, a: 0, b: 0, c: 0 };

/** The intro still's seed (its first warning is a real surge), and the first tick of its run with two warning lights lit. */
export const CB_STILL_SEED = 7;
/** The still's run: every beat met on the mark. */
const onTheBeat = (state: CbState): ArcadeInputEvent | null => (isCb4(state) ? cb4Steady(state) : null);
let stillTicks: number | null = null;
export function chargebankStillTicks(): number {
  if (stillTicks !== null) return stillTicks;
  let s = cb4Init(CB_STILL_SEED);
  for (let t = 1; t < 1800; t++) {
    s = cb4Step(s, onTheBeat(s));
    if (t > 60 && s.cycles[s.ci]?.surge && cbPhase(s.cycles, cbCycleAt(s.cycles, s.ci, t), t).lit === 2) {
      stillTicks = t + 4;
      return stillTicks;
    }
  }
  stillTicks = 300;
  return stillTicks;
}

/** The intro still: the game's own renderer on a fixed seed, every beat met, a real warning two lights in. */
function ChargebankIntroExample() {
  return (
    <ArtStill
      game={chargebankArtGame("normal", BANK_REV_DEALT)}
      worldW={CB_WORLD_W}
      worldH={CB_WORLD_H}
      seed={CB_STILL_SEED}
      ticks={chargebankStillTicks()}
      input={onTheBeat}
      caption="Chevrons pointing in: a real surge. Pointing out: a false alarm."
    />
  );
}

function ChargebankStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = chargebankDealOf(puzzle);
  const level = puzzleLevel(data);
  const rev = bankRevOf(data?.bankRev);
  const game = useMemo(() => chargebankArtGame(level, rev), [level, rev]);
  // The presses waiting for the next tick: one event a tick, and a bank that has something to bank goes before a charge
  // pressed on the same tick (the charge is then dropped).
  const waiting = useRef({ bank: false, charge: false });
  // bankRev 4: the hand places each press on the run's own clock and answers it at once, in the picture and the sound.
  const beat = useMemo(() => {
    if (rev < BANK_REV_CATCH) return null;
    const hand = new Cb4Hand();
    return { hand, sounds: chargebank4Sounds(hand) };
  }, [rev, game, data?.seed]);
  useEffect(() => {
    waiting.current = { bank: false, charge: false };
    return beat && data ? holdCb4(beat.hand, data.seed) : undefined;
  }, [game, data?.seed, beat]);
  const press = (kind: "bank" | "charge", at: number) => {
    if (!beat) {
      waiting.current[kind] = true;
      return;
    }
    // The event's own time, unless the browser's clock for it is not ours.
    const now = performance.now();
    const when = now - at >= 0 && now - at < 250 ? at : now;
    const told = beat.hand.press(kind === "bank" ? CB_INPUT_BANK : CB_INPUT_CHARGE, when);
    if (told) beat.sounds.answer(told);
  };
  const nextPress = (state: CbState, endsAt: number): PointerPayload | null => {
    if (beat) return isCb4(state) ? beat.hand.next(state, endsAt) : null;
    const k = cb2Press(waiting.current.bank, waiting.current.charge, state.charge);
    if (k !== null) waiting.current = { bank: false, charge: false };
    return k === null ? null : k === CB_INPUT_BANK ? BANK : CHARGE;
  };
  // Two thumbs: the pads are real buttons over the world (ChargebankPads, each its own pointerdown), so CHARGE and
  // BANK both land while the other is held. The canvas itself takes no press.
  const pointer = (): PointerPayload | null => null;
  return (
    <ArcadeCanvasStage
      sounds={beat ? () => beat.sounds : chargebankSounds}
      diagKey="chargebank"
      label={`${CHARGEBANK_NAME}: ${rev >= BANK_REV_CATCH ? "tap Charge on the beat to fill the dial, tap Bank to keep it before a real surge hits, or tap Charge as the bolts meet to double it" : "tap Charge as the ring meets the mark to fill the meter, tap Bank to keep it before a real surge hits"}`}
      background={CB_BG}
      fitWorld
      fillSlot={rev >= 2}
      scene={chargebankScene}
      sceneKey={chargebankSceneKey}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={CB_WORLD_W}
      worldH={CB_WORLD_H}
      game={game}
      checkpoint={chargebankCheckpointOf}
      liveRisk={rev >= 2 ? cb2AtRisk : undefined}
      interval={CB_CHECKPOINT_INTERVAL}
      encodeRun={encodeChargebankRun}
      discrete
      inputKind={CB_INPUT_CHARGE}
      pointer={pointer}
      discreteTick={nextPress}
      overlay={() => <ChargebankPads locked={locked} onPress={press} look2={rev >= 2} />}
      keys={(kind, key, _send, _state, event) => {
        const charge = key === " " || key === "j" || key === "J";
        const bank = key === "b" || key === "B" || key === "Enter";
        if (!charge && !bank) return false;
        // Held keys don't repeat: every counted press is a real press.
        if (kind === "down" && !event.repeat && !locked) press(charge ? "charge" : "bank", event.timeStamp);
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
      endHoldMs={chargebankEndHoldMs}
    />
  );
}

/** The reveal's one line (screen readers, the room's text summaries): what was banked, in how many deposits, the clutches. */
export function chargebankLine(r: { banked: number; deposits: number; clutches: number; wipes: number; catches?: number | undefined }): string {
  const counted = r.catches === undefined ? `${r.clutches} clutch` : `${r.catches} caught`;
  return `${cbNum(r.banked)} banked in ${r.deposits} deposit${r.deposits === 1 ? "" : "s"} · ${counted} · ${r.wipes} wiped`;
}

/** The nearest ancestor that scrolls (the reveal's body column), else the page. */
function scrollerOf(node: HTMLElement | null): HTMLElement | null {
  for (let el = node?.parentElement ?? null; el; el = el.parentElement) {
    const o = getComputedStyle(el).overflowY;
    if (o === "auto" || o === "scroll") return el;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

/**
 * The run as one picture, drawn by the game's renderer (paintChargebankRun) at the card's width and as tall as the
 * reveal has room for: it starts at a square and gives back whatever the reveal overflows its column, never below
 * CB_RUN_MIN_H (then the reveal scrolls).
 */
function RunCanvas({ timeline }: { timeline: ChargebankTimeline }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [fit, setFit] = useState(0);
  /** Passes this fit has given height back in: one that has not settled in a few goes straight to the least height. */
  const passes = useRef(0);
  /** The column's size the picture was last fitted to. */
  const fitted = useRef("");
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    passes.current = 0;
    const w = Math.max(240, Math.round(node.clientWidth || 340));
    setSize({ w, h: Math.round(w * 1.05) });
  }, [fit, timeline]);
  useLayoutEffect(() => {
    if (!size) return;
    const scroller = scrollerOf(box.current);
    if (!scroller) return;
    fitted.current = `${scroller.clientWidth}x${scroller.clientHeight}`;
    const over = revealOverflow(scroller);
    if (over > 0 && size.h > CB_RUN_MIN_H) setSize({ ...size, h: ++passes.current > 8 ? CB_RUN_MIN_H : Math.max(CB_RUN_MIN_H, size.h - over - 1) });
  }, [size]);
  useEffect(() => {
    const scroller = scrollerOf(box.current);
    if (!scroller || typeof ResizeObserver === "undefined") return;
    // Against the size it was fitted to: the column can settle between that fit and this observer's start.
    const watch = new ResizeObserver(() => {
      if (`${scroller.clientWidth}x${scroller.clientHeight}` !== fitted.current) setFit((n) => n + 1);
    });
    watch.observe(scroller);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    const node = canvas.current;
    const ctx = node?.getContext("2d");
    if (!node || !ctx || !size) return;
    const ratio = arcadeCanvasRatio();
    node.width = Math.round(size.w * ratio);
    node.height = Math.round(size.h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    paintChargebankRun(ctx, timeline, size.w, size.h);
  }, [timeline, size]);
  const t = timeline;
  return (
    <div ref={box} className="w-full shrink-0">
      <canvas
        ref={canvas}
        className="block w-full"
        style={{ height: size?.h ?? 240 }}
        role="img"
        data-chargebank-run-picture=""
        aria-label={`Your run: ${chargebankLine({ banked: t.banked, deposits: t.deposits.length, clutches: t.clutches, wipes: t.wipes.length, catches: t.catches?.length })}`}
      />
    </div>
  );
}

const KEY_ITEM = { display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" } as const;
const TILE = { background: "color-mix(in srgb, var(--jz-surface) 70%, transparent)", borderRadius: 12, padding: "7px 10px", minWidth: 0 } as const;

/**
 * Charge & Bank's picture of the run (PuzzleDefinition.RunPicture's shape, and the game's own Reveal), as the signed
 * gallery: BANKED, the one big figure, three small ones (Clutched, Biggest, Under a light; bankRev 2: Wiped; bankRev 4: Caught for Clutched), then the minute drawn as one
 * picture filling the spare height, a short key, the parts small and what was lost. Everything comes from the stored log
 * replayed through the real sim on the phone (chargebankTimeline); no score is shown or worked out here (the reveal's
 * own score is the stored one).
 */
export function ChargebankRunView({ timeline }: { timeline: ChargebankTimeline }) {
  const t = timeline;
  const stats: { key: string; value: string; label: string }[] = [
    t.catches ? { key: "caught", value: `${t.catches.length} / ${t.tries ?? 0}`, label: "Caught" } : { key: "clutch", value: `${t.clutches} / ${t.chances}`, label: "Clutched" },
    { key: "biggest", value: cbNum(t.biggest), label: "Biggest" },
    t.rev >= 2 ? { key: "wiped", value: `${t.wipes.length}`, label: "Wiped" } : { key: "pressure", value: `${t.pressured}`, label: "Under a light" },
  ];
  const lost = t.wiped + t.lostEnd;
  return (
    <div data-chargebank-run="" className="flex w-full flex-col gap-2.5">
      <div data-reveal-stat="banked" className="flex flex-col">
        <span className="uppercase" style={{ fontSize: 13, lineHeight: "16px", fontWeight: 700, letterSpacing: "0.08em", color: "var(--jz-text-3)" }}>
          Banked
        </span>
        <span className="whitespace-nowrap tabular-nums" style={{ fontSize: 46, lineHeight: "50px", fontWeight: 900, fontStretch: "118%", color: "var(--jz-gold)" }}>
          {cbNum(t.banked)}
        </span>
      </div>
      <div data-reveal-stats="" className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.key} data-reveal-stat={stat.key} style={TILE}>
            <span className="block whitespace-nowrap tabular-nums" style={{ fontSize: 20, lineHeight: "24px", fontWeight: 800, fontStretch: "112%", color: "var(--jz-text)" }}>
              {stat.value}
            </span>
            <span className="block whitespace-nowrap" style={{ fontSize: 13, lineHeight: "16px", fontWeight: 600, color: "var(--jz-text-3)" }}>
              {stat.label}
            </span>
          </div>
        ))}
      </div>
      <RunCanvas timeline={t} />
      <div data-chargebank-run-key="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", columnGap: 14, rowGap: 4, fontSize: 13, fontWeight: 600, color: "var(--jz-text-2)" }}>
        <span style={KEY_ITEM}>
          <svg width="12" height="12" viewBox="-6 -6 12 12" aria-hidden="true"><path d="M0 -5.5L5.5 0L0 5.5L-5.5 0Z" fill="var(--jz-gold)" /></svg>
          {t.catches ? "Surge caught" : "Clutch"}
        </span>
        <span style={KEY_ITEM}>
          <svg width="11" height="11" viewBox="-5.5 -5.5 11 11" aria-hidden="true"><circle r={5.5} fill="var(--jz-gold)" /></svg>
          {t.rev >= 2 ? "Deposit" : "Under a light"}
        </span>
        {t.rev >= 2 ? null : (
          <span style={KEY_ITEM}>
            <svg width="11" height="11" viewBox="-5.5 -5.5 11 11" aria-hidden="true"><circle r={5.5} fill="var(--jz-text-3)" /></svg>
            In a calm
          </span>
        )}
        <span style={KEY_ITEM}>
          <svg width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><rect width="11" height="11" rx="2" fill="var(--jz-red)" opacity={0.35} /></svg>
          {t.rev >= 2 ? "Real surge" : "Surge"}
        </span>
        <span style={KEY_ITEM}>
          <svg width="11" height="11" viewBox="0 0 11 11" aria-hidden="true"><rect width="11" height="11" rx="2" fill="var(--jz-cyan)" opacity={0.3} /></svg>
          {t.rev >= 2 ? "False alarm" : "Fizzle"}
        </span>
        {t.wipes.length > 0 ? (
          <span style={KEY_ITEM}>
            <svg width="11" height="11" viewBox="0 0 10 10" aria-hidden="true"><path d="M4 0H10L5.5 4.5H8.5L2 10L4 5.5H1Z" fill="var(--jz-red)" /></svg>
            {t.wipes.length === 1 ? "Wipe" : `${t.wipes.length} wipes`}
          </span>
        ) : null}
      </div>
      <div data-chargebank-parts="" style={{ display: "grid", gridTemplateColumns: "1fr auto", columnGap: 12, fontSize: 15, lineHeight: "24px", fontWeight: 600, color: "var(--jz-text-2)" }}>
        {t.parts.map((part) => (
          <div key={part.key} className="contents" data-chargebank-part={part.key}>
            <span className="min-w-0">{part.label}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--jz-text)", fontWeight: 800, textAlign: "right" }}>{`${part.points} / ${part.max}`}</span>
          </div>
        ))}
        {lost > 0 ? (
          <span style={{ gridColumn: "1 / -1", fontSize: 13, lineHeight: "20px", color: "var(--jz-text-3)" }}>
            {t.lostEnd > 0 ? `Lost ${cbNum(t.wiped)} to surges, ${cbNum(t.lostEnd)} unbanked at the buzzer` : `Lost ${cbNum(t.wiped)} to surges`}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/** The arcade reveal's run picture (PuzzleDefinition.RunPicture; the second half registers it). */
export function ChargebankRunPicture({ puzzle, myAnswer }: RunPictureProps) {
  const data = chargebankDealOf(puzzle);
  const timeline = useMemo(() => (data ? chargebankTimeline(data.seed, myAnswer, puzzleLevel(data), data.bankRev) : null), [data?.seed, data?.level, data?.bankRev, myAnswer]);
  if (!timeline) return null;
  return (
    <div data-run-picture="chargebank" className="flex w-full shrink-0 justify-center animate-fade-in">
      <ChargebankRunView timeline={timeline} />
    </div>
  );
}

function ChargebankReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = chargebankDealOf(puzzle);
  const timeline = useMemo(() => (data ? chargebankTimeline(data.seed, myAnswer ?? "", puzzleLevel(data), data.bankRev) : null), [data?.seed, data?.level, data?.bankRev, myAnswer]);
  if (!timeline) return null;
  return (
    <div data-chargebank-reveal="" className="flex min-h-0 w-full flex-1 flex-col items-center justify-start overflow-y-auto">
      <ChargebankRunView timeline={timeline} />
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("chargebank"), category and generate (the server's
 * `generateChargebank2(roomSeed, level)` in chargebank2Deal.server.ts), which the second half adds beside the registry entry.
 */
export const chargebankPuzzleParts = {
  name: CHARGEBANK_NAME,
  timeLimitMs: CHARGEBANK_TIME_MS,
  revealMs: 6_000,
  /** Graded from the replayed run, so check() never decides anything; the score is the server's. */
  check: () => false,
  revealHeading: "Your run",
  /** The finish is drawn by chargebankLook2.renderer.ts on the round end's moment; bankRev 1's rounds end as they did. */
  roundEnd: arcadeRoundEnd<CbState>({
    // No win on its page, so 150 or more is the win (Joe, 24 Dec 2026); below it, the surge if one ever took a charge.
    outcome: (s) => (isCb4(s) ? scoreOutcome(chargebank4Score(s), chargebankOutcome(s) === "time" ? "clock" : "wiped") : isCb2(s) ? scoreOutcome(chargebank2Score(s), chargebankOutcome(s) === "time" ? "clock" : "wiped") : null),
    finishMs: { win: CB_FINISH_WIN_MS, loss: CB_FINISH_LOSS_MS },
    Box: ChargebankBox,
    line: chargebankBoxLine,
  }),
  IntroExample: ChargebankIntroExample,
  Stage: ChargebankStage,
  Reveal: ChargebankReveal,
  RunPicture: ChargebankRunPicture,
};

/** Charge & Bank's registry entry (the second half, 18 Dec 2026): the deal is the server's (`generateChargebank`). */
export const chargebankPuzzle: PuzzleDefinition = {
  key: "chargebank",
  category: "arcade",
  ...chargebankPuzzleParts,
  name: gameDisplayName("chargebank"),
  generate: () => ({ type: "chargebank", seed: 1, bankRev: BANK_REV_DEALT }) satisfies ChargebankPuzzleData,
};

export { ChargebankStage, ChargebankReveal, ChargebankIntroExample };
