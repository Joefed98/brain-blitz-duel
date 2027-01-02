import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { burstOutcome, BURST_FINISH_MS } from "@/lib/arcade/burstChamber.renderer";
import { signedEndHoldMs } from "@/lib/arcade/signedEnd.renderer";
import { BurstBox } from "@/components/roundEnd/retro/BurstBox";
import { burstBoxLine } from "@/components/roundEnd/retro/lines";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { burstControls } from "@/lib/arcade/burstControls";
import { heldHorizontal, horizontalOf } from "@/lib/desktop";
import { useFissionThumb } from "@/lib/arcade/fissionThumb";
import { puzzleLevel } from "@/lib/levels/levels";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useRef, useMemo, type PointerEvent } from "react";

import { ArcadeControlButton } from "@/components/puzzles/ArcadeControlButton";

import {
  burstCheckpoint,
  BURST_BG,
  BURST_CHECKPOINT_INTERVAL,
  BURST_COLOURS,
  burstWorldHFor,
  BURST_GOLD,
  BURST_INPUT_FIRE,
  BURST_INPUT_MOVE,
  burstDirectional,
  isBurstRetro,
  BURST_V8_GOLDENS,
  BURST_V10_GOLDENS,
  burstStdParts,
  burstCleanBonus,
  burstCarryBonus,
  burstGoldenCount,
  BURST_TEAL,
  BURST_WORLD_W,
  type BurstState,
} from "@/lib/arcade/burst";
import { burstFusionParts, burstFusionRev, BURST_REV_DEALT } from "@/lib/arcade/burstFusion";
import { encodeBurstRun, replayBurstRun } from "@/lib/duel/burst";
import { BURST_TIME_MS, type BurstPuzzleData } from "@/lib/duel/types";
import { burstArtGameFor, burstScene } from "@/lib/arcade/burst.renderer";
import { fissionSides } from "@/lib/arcade/signedSides.renderer";
import { burstSounds } from "@/lib/fx/gameSounds";
import { expansionSounds } from "@/lib/fx/expansionSounds";

/** Fission's sounds plus burstRev 8's features (older rounds keep those counters at 0, so they stay silent). */
function burstAllSounds() {
  const base = burstSounds();
  const features = expansionSounds<BurstState>([
    { count: (s) => s.doubles ?? 0, sound: "zap" },
    { count: (s) => burstGoldenCount(s), sound: "chime" },
    { count: (s) => s.cleanWaves ?? 0, sound: "ding", volume: 0.8 },
    // burstRev 9: a wave cleared with a time bonus, and a BURST icon caught.
    { count: (s) => s.quickWaves ?? 0, sound: "ding", volume: 0.8 },
    { count: (s) => s.bursts ?? 0, sound: "zap" },
    { count: (s) => s.missed ?? 0, sound: "tick", volume: 0.5 },
  ]);
  return { frame: (state: BurstState, running: boolean) => { base.frame(state, running); features(state, running); }, stop: base.stop };
}
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** Fixed intro still: the player, one large ball mid-bounce and a shot line. */
/**
 * The intro still (the Retro overhaul, 15 Nov 2026: a real frame of today's game, not an old drawing): the dealt
 * stamp's own renderer a few seconds into a fixed seed's run, with no input, the first wave's atoms bouncing.
 */
function IntroExample() {
  return (
    <ArtStill
      game={burstArtGameFor(BURST_REV_DEALT)}
      worldW={BURST_WORLD_W}
      worldH={burstWorldHFor(BURST_REV_DEALT)}
      ticks={150}
      input={null}
      caption="Aim each split: atoms in a broken ring fuse with others of their size."
    />
  );
}

/** One of burstRev 18's two hold keys: a rounded pane of dark glass on the 2 px grid, brighter while it is held. */
function GlassKey({ dir }: { dir: -1 | 1 }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 22 22"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute size-11 opacity-85 group-active:opacity-100 group-active:brightness-150"
      style={{ bottom: "calc(3.66cqh + 13px)", ...(dir < 0 ? { left: 8 } : { right: 8 }), width: 44, height: 44 }}
    >
      <path d="M4 0H18V1H20V2H21V4H22V18H21V20H20V21H18V22H4V21H2V20H1V18H0V4H1V2H2V1H4Z" fill="#6A9A90" />
      <path d="M4 1H18V2H20V4H21V18H20V20H18V21H4V20H2V18H1V4H2V2H4Z" fill="#26423F" />
      <path d="M4 1H18V2H20V4H21V9H1V4H2V2H4Z" fill="#35544F" />
      <path d="M4 2H18V3H4Z" fill="#5E8078" />
      <path d={dir < 0 ? "M12 6H14V8H13V9H12V10H11V12H12V13H13V14H14V16H12V15H11V14H10V13H9V12H8V10H9V9H10V8H11V7H12Z" : "M10 6H8V8H9V9H10V10H11V12H10V13H9V14H8V16H10V15H11V14H12V13H13V12H14V10H13V9H12V8H11V7H10Z"} fill="#FFFFFF" />
    </svg>
  );
}

function Stage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: BurstPuzzleData | null = puzzle.type === "burst" ? puzzle : null;
  const fireFlip = useRef(0);
  /** Arrow press/release waiting to be sent: −1/1 = head for a wall, 0 = stop here. */
  const arrowEdge = useRef<number | null>(null);
  const keyMove = useRef(heldHorizontal());
  const retro = isBurstRetro(data?.burstRev);
  const directional = burstDirectional(data?.burstRev);
  /** burstRev 18: the signed December 2026 look (burstChamber.renderer.ts). */
  const signed = burstFusionRev(data?.burstRev);
  const thumb = useFissionThumb() && !retro;
  const controls = useMemo(burstControls, [data?.seed, data?.burstRev, puzzleLevel(data)]);
  useEffect(() => {
    if (!directional) return;
    if (locked) controls.clear();
    window.addEventListener("blur", controls.clear);
    document.addEventListener("visibilitychange", controls.clear);
    return () => {
      window.removeEventListener("blur", controls.clear);
      document.removeEventListener("visibilitychange", controls.clear);
      controls.clear();
    };
  }, [controls, directional, locked]);
  const thumbX = useRef<number | null>(null);

  const tickInput = (state: BurstState): PointerPayload | null => {
    if (directional) return controls.tick(state);
    // One thumb: the move towards the touch follows the fire on the next tick.
    if (thumbX.current !== null) {
      const a = thumbX.current;
      thumbX.current = null;
      return { k: BURST_INPUT_MOVE, a, b: 0, c: 0 };
    }
    const edge = arrowEdge.current;
    if (edge === null) return null;
    arrowEdge.current = null;
    const a = edge < 0 ? 0 : edge > 0 ? BURST_WORLD_W : Math.round(state.x / 256);
    return { k: BURST_INPUT_MOVE, a, b: 0, c: 0 };
  };

  const holdStart = (dir: -1 | 1) => (event: PointerEvent<HTMLButtonElement>) => {
    if (directional) controls.press("touch:" + event.pointerId, dir);
    else arrowEdge.current = dir;
  };
  const holdEnd = (event: PointerEvent<HTMLButtonElement>) => {
    if (directional) controls.release("touch:" + event.pointerId);
    else arrowEdge.current = 0;
  };

  const fire = (): PointerPayload => {
    fireFlip.current ^= 1;
    return { k: BURST_INPUT_FIRE, a: 0, b: fireFlip.current, c: 0 };
  };

  // Tuning B: no FIRE button. A tap anywhere on the arena fires (the stage's
  // pointer-down below), sending the same BURST_INPUT_FIRE event the button
  // did, so the input log format and every replay are unchanged.

  // One game object per stamp and level (stage 3 of the Retro overhaul: a level wraps init).
  const game = useMemo(() => burstArtGameFor(data?.burstRev, puzzleLevel(data)), [data?.burstRev, puzzleLevel(data)]);
  return (
    <div onPointerCancelCapture={(event) => {
      if (directional && event.target instanceof HTMLCanvasElement) controls.cancelTap();
    }} data-stage-column="2" className="relative flex min-h-0 w-full flex-1 flex-col gap-2" style={retro ? { containerType: "size", gap: 0 } : undefined}>
    <ArcadeCanvasStage
      diagKey="burst"
      scene={burstFusionRev(data?.burstRev) ? fissionSides(burstWorldHFor(data?.burstRev)) : burstScene(burstWorldHFor(data?.burstRev))}
      label={gameDisplayName("burst")}
      background="#000000"
      fitWorld
      portraitFill={retro}
      fillSlot={retro}
      renderAtCanvasSize={retro}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={BURST_WORLD_W}
      worldH={burstWorldHFor(data?.burstRev)}
      game={game}
      sounds={burstAllSounds}
      checkpoint={burstCheckpoint}
      interval={BURST_CHECKPOINT_INTERVAL}
      encodeRun={encodeBurstRun}
      // Stage 12 F4: every run holds for its finish (FLAWLESS! on a complete run, the RUN BANKED marquee otherwise; the
      // answer is fixed and sent first; display only).
      // burstRev 18: its signed finish, then RUN BANKED.
      endHoldMs={(state) => (signed ? signedEndHoldMs(burstOutcome(state), BURST_FINISH_MS) : retroFinishHoldMs("burst") + (retro ? 1050 : 0))}
      tickInput={tickInput}
      pointer={(kind, x) => {
        if (directional) {
          if (kind === "down") controls.shoot("tap");
          return null;
        }
        // One thumb (fissionThumb.ts): touching fires and heads for the thumb's x; dragging follows; lifting stops.
        if (thumb) {
          if (kind === "down") {
            thumbX.current = Math.round(x);
            return fire();
          }
          if (kind === "move") return { k: BURST_INPUT_MOVE, a: Math.round(x), b: 0, c: 0 };
          arrowEdge.current = 0;
          return null;
        }
        return kind === "down" ? fire() : null;
      }}
      keys={(kind, key, send, _state, event) => {
        if (directional) {
          if (key === " ") {
            if (kind === "down" && !event.repeat) controls.shoot("key");
            return true;
          }
          const dir = horizontalOf(key);
          if (!dir) return false;
          if (kind === "up") controls.release(key);
          else if (!event.repeat) controls.press(key, dir);
          return true;
        }
        // Space fires (a tap); ←/→ (A/D) are the two arrow buttons, held.
        if (key === " ") {
          if (kind === "down" && !event.repeat) send(fire());
          return true;
        }
        const before = keyMove.current.dir();
        if (!keyMove.current.key(kind, key)) return false;
        const after = keyMove.current.dir();
        if (after !== before) arrowEdge.current = after;
        return true;
      }}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
    {signed && (
      <div data-game-controls="pad" style={{ marginTop: -44, paddingInline: 0 }} className="relative z-10 grid h-11 shrink-0 touch-none select-none grid-cols-2 bg-transparent">
        {/* burstRev 17's two holds, touch for touch (half the width each, the bottom 18% of the chamber); each shows as a
            44 px glass key in its corner, just over the deck. */}
        {([-1, 1] as const).map((dir) => (
          <ArcadeControlButton variant="ghost" key={dir} type="button" aria-label={dir < 0 ? "Move left" : "Move right"} disabled={locked}
            className="group relative h-full w-full rounded-none border-0 bg-transparent p-0 hover:bg-transparent active:bg-transparent disabled:opacity-100 before:absolute before:inset-x-0 before:bottom-full before:h-[max(0px,calc(18cqh-44px))]"
            onPressStart={holdStart(dir)} onPressEnd={holdEnd}>
            <GlassKey dir={dir} />
          </ArcadeControlButton>
        ))}
      </div>
    )}
    {retro && !signed && (
      <div data-game-controls="pad" style={{marginTop:-44,paddingInline:0}} className="relative z-10 grid h-11 shrink-0 bg-transparent touch-none select-none grid-cols-2 font-['Press_Start_2P',ui-monospace,monospace] text-xs text-[#94ffba]">
        {/* Keep the labels below the cannon. Extend each button's touch surface into the chamber
            so the bottom 18% accepts a hold while another finger taps the glass above it. */}
        {([-1, 1] as const).map(dir => (
          <ArcadeControlButton variant="ghost" key={dir} type="button" aria-label={dir < 0 ? "Move left" : "Move right"} disabled={locked}
            className={`relative flex h-full w-full items-end pb-2 rounded-none bg-transparent text-xs text-[#94ffba] hover:bg-transparent hover:text-[#94ffba] border-dashed border-[#4be88a88] px-3 before:absolute before:inset-x-0 before:bottom-full before:h-[max(0px,calc(18cqh-44px))] before:border-t before:border-dashed before:border-[#4be88a88] before:bg-linear-to-b before:from-[#4be88a19] before:to-[#4be88a06] active:bg-[#4be88a26] ${dir < 0 ? "justify-start border-r before:border-r" : "justify-end"}`}
            onPressStart={holdStart(dir)} onPressEnd={holdEnd}>
            {dir < 0 ? "◀ HOLD" : "HOLD ▶"}
          </ArcadeControlButton>
        ))}
        <span className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#4be88a] bg-[#03140c] px-2 py-1">▲ TAP TO FIRE</span>
      </div>
    )}
    {/* Two large arrows (76 px tall, half the width each); the arcade play screen puts their bottom 16 px above the visible bottom (15 Oct 2026). */}
    {/* 3 Nov 2026 (Joe's audit; look only): the same 76 px row and tap boxes, drawn slim and translucent in the game's Retro cyan (a thin
        neon frame, a faint fill, the pixel font's arrows) in place of the chunky orange-outlined buttons. */}
    {thumb || retro ? null : <div data-home-bar-clear="32" data-game-controls="pad" className="grid h-[76px] shrink-0 touch-none select-none grid-cols-2 items-start gap-4">
      <ArcadeControlButton type="button" data-home-bar-fill="" aria-label="Move left" disabled={locked} className="h-[76px] w-full rounded-[10px] border border-[rgba(61,255,224,0.45)] bg-[rgba(61,255,224,0.06)] p-0 font-['Press_Start_2P',ui-monospace,monospace] text-[30px] leading-none text-[#3DFFE0] [text-shadow:0_0_8px_rgba(61,255,224,0.6)] active:border-[rgba(61,255,224,0.85)] active:bg-[rgba(61,255,224,0.18)] before:content-['◀']" onPressStart={holdStart(-1)} onPressEnd={holdEnd} />
      <ArcadeControlButton type="button" data-home-bar-fill="" aria-label="Move right" disabled={locked} className="h-[76px] w-full rounded-[10px] border border-[rgba(61,255,224,0.45)] bg-[rgba(61,255,224,0.06)] p-0 font-['Press_Start_2P',ui-monospace,monospace] text-[30px] leading-none text-[#3DFFE0] [text-shadow:0_0_8px_rgba(61,255,224,0.6)] active:border-[rgba(61,255,224,0.85)] active:bg-[rgba(61,255,224,0.18)] before:content-['▶']" onPressStart={holdStart(1)} onPressEnd={holdEnd} />
    </div>}
    </div>
  );
}

export function burstLine(r: { wave: number; score: number; hits: number; livesLost: number }): string {
  return `Wave ${Math.max(1, r.wave)} · ${r.hits} atoms split or destroyed · ${r.livesLost} ${r.livesLost === 1 ? "life" : "lives"} lost`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "burst") return null;
  const result = replayBurstRun(puzzle.seed, myAnswer ?? "", puzzle.burstRev, puzzleLevel(puzzle));
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {burstLine(result)}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">Same waves for everyone</p>
      {result.state.fu ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${burstFusionParts(result.state)!.map((p) => `${p.label} ${p.points}`).join(" · ")} · ${result.state.fu.fusions} fusion${result.state.fu.fusions === 1 ? "" : "s"}`}
        </p>
      ) : result.state.std ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {(() => {
            const p = burstStdParts(result.state);
            return `${result.hits}/${p.atoms} atoms ${p.core} · wave clears ${p.clear} · golden ${burstGoldenCount(result.state)}/${BURST_V10_GOLDENS} ${p.gold}${p.lives ? ` · lives −${p.lives}` : ""}${p.misses ? ` · wasted beams −${p.misses}` : ""}`;
          })()}
        </p>
      ) : result.state.carry ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${result.state.quickWaves ?? 0} quick wave${result.state.quickWaves === 1 ? "" : "s"} · ${burstGoldenCount(result.state)}/${BURST_V8_GOLDENS} golden · bonus +${burstCarryBonus(result.state).total}`}
        </p>
      ) : result.state.exp ? (
        <p className="shrink-0 text-center font-mono text-sm text-muted-foreground">
          {`${result.state.cleanWaves ?? 0} clean wave${result.state.cleanWaves === 1 ? "" : "s"} · ${burstGoldenCount(result.state)}/${BURST_V8_GOLDENS} golden · bonus +${burstCleanBonus(result.state).total}`}
        </p>
      ) : null}
    </div>
  );
}

/** The seed is generated on the server; every run is replayed there for scoring. */
export const burstPuzzle: PuzzleDefinition = {
  key: "burst",
  name: gameDisplayName("burst"),
  category: "arcade",
  timeLimitMs: BURST_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "burst", seed: 1, burstRev: BURST_REV_DEALT }) satisfies BurstPuzzleData,
  check: () => false,
  revealHeading: "Your run",
  IntroExample,
  Stage,
  Reveal,
  roundEnd: arcadeRoundEnd<BurstState>({ outcome: (s) => (s.fu ? burstOutcome(s) : null), finishMs: BURST_FINISH_MS, Box: BurstBox, marquee: true, line: burstBoxLine }),
};
