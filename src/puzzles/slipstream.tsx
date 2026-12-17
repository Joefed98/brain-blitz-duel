/**
 * Slipstream's stage, reveal and intro example (slipstreamRev 1, Sports, Dec 2026; docs/arcade-standard/slipstream.md),
 * the first half: written, unregistered. Nothing imports this file yet; the second half adds the registry entry from
 * `slipstreamPuzzleParts` (everything a PuzzleDefinition needs but key, category and generate).
 *
 * The controls, both written into one input (kind 10: `a` sprint, `b` lane), sent only on ticks where either changes:
 *  - SPRINT (right thumb): hold to sprint, let go to cruise;
 *  - LANE (left thumb): tap to swing out to the outside lane, tap again to tuck back in;
 *  - keys (a computer): hold Space or ↑ to sprint; → swings out, ← tucks in.
 *
 * Live racing (later): other players' bikes would be drawn on the track from their stored runs on this seed (display
 * only, as Apex's ghost cars); the rivals stay scripted and the sim never sees another player.
 */
import { useMemo, useRef, useState } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { rivalAt, slipstreamCheckpoint, slipstreamSeconds, SS_CHECKPOINT_INTERVAL, SS_DIST, SS_INPUT_RIDE, SS_M, SS_RIVALS, type SlipstreamState } from "@/lib/arcade/slipstream";
import { ordinal, SLIPSTREAM_BG, SLIPSTREAM_WORLD_H, SLIPSTREAM_WORLD_W, slipstreamAmbient, slipstreamArtGame, slipstreamPlayGame, slipstreamScene } from "@/lib/arcade/slipstream.renderer";
import { encodeSlipstreamRun, replaySlipstreamRun, slipstreamDealOf, SLIPSTREAM_TIME_MS, type SlipstreamResult } from "@/lib/duel/slipstream";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import type { PuzzleRevealProps, PuzzleStageProps } from "./types";

export const SLIPSTREAM_NAME = "Slipstream";

/** The intro still's autopilot: sit on the wheel ahead, jump out of it once rested (a picture only, never a run). */
function introInput(state: SlipstreamState): ArcadeInputEvent | null {
  let lane = state.lane;
  let sprint = 0;
  if (state.draft >= 0) {
    const o = rivalAt(state.rivals, state.draft, state.tick);
    lane = o.lat >= 128 ? 1 : 0;
    if (state.tick > 300 && state.energy > 500) {
      lane = 1 - lane;
      sprint = 1;
    }
  } else if (state.lat >= 128) sprint = 1;
  if (SS_DIST - state.pos < 120 * SS_M) sprint = 1;
  return sprint === state.sprint && lane === state.lane ? null : { t: state.tick + 1, k: SS_INPUT_RIDE, a: sprint, b: lane, c: 0, d: 0 };
}

function SlipstreamIntroExample() {
  const game = useMemo(() => slipstreamArtGame(), []);
  return (
    <ArtStill
      game={game}
      worldW={SLIPSTREAM_WORLD_W}
      worldH={SLIPSTREAM_WORLD_H}
      seed={11}
      ticks={420}
      input={introInput}
      caption="Sit in a rival's slipstream to save energy, then swing out and sprint past. Beat all five to the line."
    />
  );
}

const btnBase = "absolute z-10 select-none rounded-full text-sm font-extrabold uppercase tracking-wide";

/** The two thumb buttons over the band under the energy bar. */
function RideButtons({ sprinting, outside, onSprint, onLane }: { sprinting: boolean; outside: boolean; onSprint: (on: boolean) => void; onLane: () => void }) {
  const release = (e: React.PointerEvent) => {
    e.stopPropagation();
    onSprint(false);
  };
  return (
    <>
      <button
        type="button"
        data-slipstream-lane={outside ? "out" : "in"}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onLane();
        }}
        aria-pressed={outside}
        aria-label={outside ? "Outside lane: tap to tuck back in" : "Inside lane: tap to swing out"}
        className={`${btnBase} bottom-4 left-4`}
        style={{ minHeight: 64, minWidth: 128, background: outside ? "var(--jz-surface-2)" : "var(--jz-surface)", color: "var(--jz-text)", border: "1px solid var(--jz-text-3)" }}
      >
        {outside ? "Tuck in" : "Swing out"}
      </button>
      <button
        type="button"
        data-slipstream-sprint={sprinting ? "on" : "off"}
        onPointerDown={(e) => {
          e.stopPropagation();
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          onSprint(true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onContextMenu={(e) => e.preventDefault()}
        aria-pressed={sprinting}
        aria-label="Sprint: hold"
        className={`${btnBase} bottom-4 right-4`}
        style={{ minHeight: 64, minWidth: 148, background: sprinting ? "var(--jz-gold)" : "var(--jz-surface)", color: sprinting ? "var(--jz-on-gold)" : "var(--jz-text)", border: "1px solid var(--jz-gold)" }}
      >
        Sprint
      </button>
    </>
  );
}

function SlipstreamStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = slipstreamDealOf(puzzle);
  const level = data?.level ?? null;
  const game = useMemo(() => slipstreamPlayGame(level), [level]);
  const ride = useRef({ sprint: 0, lane: 0, keys: new Set<string>(), button: false, started: false });
  const [shown, setShown] = useState({ sprint: false, outside: false });

  const sync = () => {
    const r = ride.current;
    r.sprint = r.button || r.keys.has(" ") || r.keys.has("ArrowUp") ? 1 : 0;
    setShown({ sprint: r.sprint === 1, outside: r.lane === 1 });
  };

  const tickInput = (): PointerPayload | null => {
    const r = ride.current;
    if (!r.started) return null;
    return { k: SS_INPUT_RIDE, a: r.sprint, b: r.lane, c: 0 };
  };

  return (
    <ArcadeCanvasStage
      diagKey="slipstream"
      label={`${SLIPSTREAM_NAME}: hold Sprint to sprint, tap Swing out to change lane`}
      background={SLIPSTREAM_BG}
      fitWorld
      scene={slipstreamScene}
      ambient={slipstreamAmbient}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={SLIPSTREAM_WORLD_W}
      worldH={SLIPSTREAM_WORLD_H}
      game={game}
      checkpoint={slipstreamCheckpoint}
      interval={SS_CHECKPOINT_INTERVAL}
      encodeRun={encodeSlipstreamRun}
      pointer={() => null}
      tickInput={tickInput}
      keys={(kind, key) => {
        const r = ride.current;
        if (key === " " || key === "ArrowUp") {
          r.started = true;
          if (kind === "down") r.keys.add(key);
          else r.keys.delete(key);
          sync();
          return true;
        }
        if (key === "ArrowLeft" || key === "ArrowRight") {
          if (kind === "down") {
            r.started = true;
            r.lane = key === "ArrowRight" ? 1 : 0;
            sync();
          }
          return true;
        }
        return false;
      }}
      overlay={
        <RideButtons
          sprinting={shown.sprint}
          outside={shown.outside}
          onSprint={(on) => {
            ride.current.started = true;
            ride.current.button = on;
            sync();
          }}
          onLane={() => {
            ride.current.started = true;
            ride.current.lane = 1 - ride.current.lane;
            sync();
          }}
        />
      }
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function slipstreamLine(r: Pick<SlipstreamResult, "finished" | "time" | "par" | "place" | "draftTicks" | "slingshots">): string {
  const how = r.finished ? `${ordinal(r.place)} in ${slipstreamSeconds(r.time)} (fastest rival ${slipstreamSeconds(r.par)})` : "Out of time";
  return `${how} · ${slipstreamSeconds(r.draftTicks)} in a slipstream · ${r.slingshots} slingshot${r.slingshots === 1 ? "" : "s"}`;
}

function SlipstreamReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = slipstreamDealOf(puzzle);
  if (!data) return null;
  const result = replaySlipstreamRun(data.seed, myAnswer ?? "", data.level ?? null);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-2 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">{`${result.score} points`}</p>
      <p className="whitespace-normal break-words text-center font-mono text-sm text-foreground">{slipstreamLine(result)}</p>
      {result.parts.map((part) => (
        <p key={part.key} className="shrink-0 text-center font-mono text-sm text-foreground">{`${part.label}: ${part.detail} · ${part.points} of ${part.max}`}</p>
      ))}
      <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">{`The same ${SS_RIVALS} rivals for everyone`}</p>
    </div>
  );
}

/**
 * Everything a PuzzleDefinition needs but key ("slipstream"), category (Sports, added in the second half) and generate
 * (`generateSlipstream(roomSeed, level)` from src/lib/duel/slipstream.server.ts). `timeLimitMs` is the round's clock.
 */
export const slipstreamPuzzleParts = {
  name: SLIPSTREAM_NAME,
  timeLimitMs: SLIPSTREAM_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your race",
  instructions: {
    goal: "Three laps against five rivals: beat them all to the line.",
    how: [
      { action: "Ride close behind", detail: "a rival in your lane: their slipstream saves your energy, and cruising there recovers it." },
      { action: "Hold Sprint", detail: "to go faster; it burns energy, three times slower in a slipstream." },
      { action: "Swing out", detail: "to the outside lane to pass (a slightly longer way round), then tuck back in." },
    ],
    score: "Rivals beaten: 20 for each of 5, up to 100. Slipstream: up to 40 for 20 seconds in one. Slingshots: 6 for each rival you pass straight out of their slipstream, up to 30. Speed: up to 30 for beating the fastest rival's time. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: SlipstreamIntroExample,
  Stage: SlipstreamStage,
  Reveal: SlipstreamReveal,
};

export { SlipstreamStage, SlipstreamReveal, SlipstreamIntroExample };
