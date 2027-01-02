import { inkBridgeExtras } from "@/lib/arcade/arenaFills.renderer";
import { FrameStill } from "@/components/puzzles/FrameStill";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { useEffect, useRef, useState } from "react";

import {
  inkCheckpoint,
  inkLiveNow,
  INK_CHECKPOINT_INTERVAL,
  INK_INPUT_RELEASE,
  INK_INPUT_UNDO,
  INK_INPUT_RESET,
  INK_INPUT_DROP_AGAIN,
  INK_INPUT_STROKE,
  INK_STEP_PX,
  INK_WORLD_W,
  INK_SKY_H,
  INK_REV_PLUCK,
  inkWorldH,
  inkWorldHFor,
  INK_REV_HILLS,
  inkSixRev, INK_REV_D6, INK_REV_RIBBON, inkFlexRev, inkSkyWorld,
  INK_LEVEL_SETS,
  isInkDiff,
  type InkState,
} from "@/lib/arcade/inkBridge";
import { inkAnchorLiveFrom } from "@/lib/arcade/inkAnchors";
import { encodeInkBridgeRun, replayInkBridgeRun } from "@/lib/duel/inkBridge";
import { INKBRIDGE_TIME_MS, type InkBridgePuzzleData } from "@/lib/duel/types";
import { inkRunClosed, drawInkRainbowExample, inkArenaScene, inkBridgeArtGameFor, inkSceneGround, inkShowsFinish, inkSunset, INK_ART_BG } from "@/lib/arcade/inkBridge.renderer";
import { BOW_FINISH_MS, bowFinishLight, bowLayout, bowPoint, bowSky, drawBowRoundEnd } from "@/lib/arcade/inkRainbow.renderer";
import { useArenaMount } from "@/lib/gameFrame/arena";
import { drawBoxDim } from "@/lib/arcade/strategyBoxDim";
import { roundEndNow, roundEndProgress, useRoundEnd } from "@/lib/roundEnd/moment";
import type { StoredRun } from "@/lib/roundEnd/storedRun";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { InkBridgeBox } from "./inkBridgeBox";
import { finishPlaqueHoldMs } from "@/lib/arcade/finishPlaque.renderer";
import { INK_INPUT_PEN } from "@/lib/arcade/inkPluck";
import { InkPluckHand } from "@/lib/arcade/inkPluckHand";
import { inkBridgeSounds, inkPluckSounds } from "@/lib/fx/gameSounds";
import { ArcadeCanvasStage } from "@/components/puzzles/ArcadeCanvasStage";
import { Button } from "@/components/ui/button";
import { InkInputQueue, type InkPayload } from "@/lib/arcade/inkInputQueue";
import { useReducedMotion } from "@/lib/motion";
import { liveCue } from "@/lib/fx/momentCues";

import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

/** Fixed intro shares the rainbow sprites without changing demo inputs. */
function IntroExample() {
  // A fixed frame of today's recording (scripts/fixtures/staged-demos/inkbridge.json), exported by scripts/shots/ink-pluck-shots.ts --still.
  return <FrameStill type="inkbridge" src="/intro/inkbridge-v22.webp" ratio={730 / 390} caption="Pull the bridge back as the coin falls, then let go." />;
}

const artGames = new Map<string, ReturnType<typeof inkBridgeArtGameFor>>();
/** The art game for a stamp and (stage 3) the stored puzzle's level. */
function inkBirdsArt(rev?: number, level?: unknown) {
  const k = `${rev ?? 0}:${typeof level === "string" ? level : ""}`;
  let g = artGames.get(k);
  if (!g) {
    const own = inkBridgeArtGameFor(rev, level);
    // inkRev 19: the round's own finish plays on the same canvas once the round is over.
    g = !inkFlexRev(rev) ? own : { ...own, draw: (ctx, state, size) => {
      const end = state.ended ? roundEndNow("inkbridge") : null;
      if (!end) return own.draw(ctx, state, size);
      ctx.clearRect(0, 0, size.width, size.height);
      drawBowRoundEnd(ctx, state, size, end.outcome.result === "win", end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1);
      drawBoxDim(ctx, "inkbridge", performance.now(), true);
    } };
    artGames.set(k, g);
  }
  return g;
}

const LIVE_HINT_KEY = "duelz-inkbridge-live-hint";

/**
 * Polish A2 (display only): the four buttons as a dock: dark glass for Undo, Reset and Drop again
 * (the toolkit's glass piece look, `.gf-glass`, over a dark fill, inline so the row's markup that
 * play-control-clearance-check reads stays as it was), gold for Release. The row retains its button height and labels.
 */
const DOCK_BACKING: React.CSSProperties = {
  background: "linear-gradient(180deg, rgba(255,245,214,.56), rgba(45,43,54,.40))",
  border: "1px solid rgba(255,255,255,.56)",
  boxShadow: "inset 0 1px 7px rgba(255,243,195,.54), 0 3px 12px rgba(32,27,45,.25)",
  backdropFilter: "blur(6px)",
  WebkitBackdropFilter: "blur(6px)",
};
const DOCK_GLASS: React.CSSProperties = {
  touchAction: "none",
  position: "relative",
  color: "#F3F1EC",
  border: "1px solid rgba(255,255,255,0.11)",
  background: "linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04)), rgba(14,18,26,0.82)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2), 0 6px 14px rgba(0,0,0,0.5)",
};
/** inkRev 19: the row on a computer in the round buttons' navy. */
const DOCK_NAVY: React.CSSProperties = { ...DOCK_GLASS, color: "#FFFFFF", border: "1.5px solid #141750", background: "linear-gradient(180deg, #4456C8 0%, #26308C 48%, #1A2068 100%)", boxShadow: "inset 0 1.5px 0 rgba(255,255,255,.42), 0 4px 10px rgba(14,20,80,.45)" };
const DOCK_GOLD: React.CSSProperties = {
  touchAction: "none",
  position: "relative",
  color: "#2B1A00",
  border: "1px solid rgba(255,240,180,0.7)",
  background: "linear-gradient(180deg, #FFE68E 0%, #F5B82E 55%, #D4931A 100%)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.6), inset 0 -2px 0 rgba(120,70,0,0.25), 0 6px 16px rgba(245,184,46,0.35)",
};

/** The finish's light, and the box's dim, on the sky behind the play canvas. */
const bowEndLight = (ctx: CanvasRenderingContext2D, view: Parameters<typeof bowFinishLight>[1]): void => {
  const end = roundEndNow("inkbridge");
  if (!end) return;
  bowFinishLight(ctx, view, end.outcome.result === "win", end.phase === "finish" ? roundEndProgress(end, performance.now()) : 1);
  drawBoxDim(ctx, "inkbridge", performance.now());
};

/** inkRev 19's round buttons (December 2026): Undo and Reset at the left, Drop again (only while a coin falls) and Release at the right. */
const BOW_TOOLS = [
  { k: INK_INPUT_UNDO, label: "Undo", side: { left: 14 }, art: <path d="M-8.5-3H2.5a5.5 5.5 0 0 1 0 11H-4M-3.6-8.4-9-3l5.4 5.4" /> },
  { k: INK_INPUT_RESET, label: "Reset", side: { left: 68 }, art: <path d="M4.29-6.15A8 8 0 1 1-2.94-6.84M-7.8-8.6-3.2-6.8-5-1.9" /> },
  { k: INK_INPUT_DROP_AGAIN, label: "Drop again", side: { right: 70 }, art: <path d="M-6-6 6 6M6-6-6 6" /> },
  { k: INK_INPUT_RELEASE, label: "Release", side: { right: 16 }, art: <><circle cx="0" cy="-6.5" r="4.6" fill="currentColor" stroke="none" /><path d="M0 1.5V10M-5.4 5.4 0 10.6 5.4 5.4" /></> },
] as const;
const BOW_TOOL: React.CSSProperties = {
  position: "absolute",
  bottom: 12,
  width: 44,
  height: 44,
  padding: 0,
  borderRadius: "50%",
  display: "grid",
  placeItems: "center",
  touchAction: "none",
  color: "#FFFFFF",
  border: 0,
  background: "linear-gradient(180deg, #4456C8 0%, #26308C 48%, #1A2068 100%)",
  // One thin pale ring just inside the edge, as signed.
  boxShadow: "inset 0 0 0 1.6px rgba(214,226,255,.84), 0 5px 14px rgba(10,20,80,.45)",
};
const BOW_TOOL_GOLD: React.CSSProperties = { ...BOW_TOOL, color: "#4A2703", background: "linear-gradient(180deg, #FFF0A8 0%, #FFC936 50%, #F39A14 100%)", boxShadow: "inset 0 0 0 1.6px #FFFBE0, 0 5px 14px rgba(10,20,80,.45)" };

/** inkRev 22's round buttons: nothing but these on the play screen, and gone while a coin is dropping. */
const PLUCK_TOOLS = [BOW_TOOLS[0], { ...BOW_TOOLS[1], label: "Clear" }, { ...BOW_TOOLS[3], label: "Drop" }] as const;

/** inkRev 22 (inkPluck.ts): draw firm bridges, drop the coin, then pull down anywhere and let go as it lands. */
function PluckStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data = puzzle.type === "inkbridge" ? puzzle : null;
  const hand = useRef(new InkPluckHand());
  const root = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  // What the buttons need of the run: whether they show, and whether there is a bridge to take away or drop on.
  const [idle, setIdle] = useState(true);
  const [drawn, setDrawn] = useState(false);
  const [ended, setEnded] = useState(false);
  useEffect(() => {
    hand.current = new InkPluckHand();
    setEnded(false);
  }, [data?.seed]);
  const fills = !useArenaMount().arena;
  const roundEnd = useRoundEnd("inkbridge");
  const show = idle && !ended;
  /** A touch in world px, as fine as the screen gives it, and how deep the screen is there. */
  const placeOf = (x: number, y: number): { x: number; y: number; foot: number } => {
    const box = fills ? root.current?.querySelector("[data-game-arena]")?.getBoundingClientRect() : null;
    if (!box || !box.width) return { x, y, foot: INK_SKY_H };
    const at = bowLayout(box);
    return { x: ((x / INK_WORLD_W) * box.width - at.x) / at.k, y: ((y / INK_SKY_H) * box.height) / at.k, foot: box.height / at.k };
  };
  const press = (k: (typeof PLUCK_TOOLS)[number]["k"]) => hand.current.press(k);
  return (
    <div ref={root} data-stage-column="2" className={`flex min-h-0 w-full flex-1 flex-col ${fills ? "" : "gap-2"}`}>
      <ArcadeCanvasStage
        diagKey="inkbridge"
        label={gameDisplayName("inkbridge")}
        background="transparent"
        fitWorld
        fillSlot={fills}
        renderAtCanvasSize
        wholeSlot={fills}
        {...(roundEnd ? { ambient: { region: "all" as const, draw: bowEndLight } } : {})}
        scene={(ctx, view) => bowSky(ctx, view)}
        sceneKey={() => "bow"}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={INK_WORLD_W}
        worldH={INK_SKY_H}
        game={inkBirdsArt(data?.inkRev, (data as { level?: unknown } | null)?.level)}
        sounds={inkPluckSounds}
        checkpoint={inkCheckpoint}
        interval={INK_CHECKPOINT_INTERVAL}
        encodeRun={encodeInkBridgeRun}
        endHoldMs={() => {
          setEnded(true);
          return 0;
        }}
        inputKind={INK_INPUT_PEN}
        tickInput={(state) => {
          const waiting = (state.pluck?.cheer ?? 0) > 0 || state.ended === 1;
          const free = !state.dropping && !waiting, some = state.segs.length > 0;
          if (free !== idle) setIdle(free);
          if (some !== drawn) setDrawn(some);
          return hand.current.next(state.dropping ? "drop" : waiting ? "wait" : "draw");
        }}
        pointer={(kind, x, y, at) => {
          const p = placeOf(x, y);
          return hand.current.pointer(kind, p.x, p.y, at, p.foot);
        }}
        cancelPointer={() => hand.current.cancel()}
        keys={(kind, key, _send, _state, event) => {
          const k = key === "z" || key === "Backspace" ? INK_INPUT_UNDO : key === "r" ? INK_INPUT_RESET : key === "Enter" || key === " " ? INK_INPUT_RELEASE : null;
          if (k === null) return false;
          if (kind === "down" && !event.repeat) press(k);
          return true;
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
        overlay={fills && (
          <div data-game-controls="tools" className="pointer-events-none absolute inset-0" style={{ opacity: show ? 1 : 0, visibility: show ? "visible" : "hidden", transition: reduced || !ended ? undefined : "opacity .4s, visibility 0s .4s" }}>
            {PLUCK_TOOLS.map(({ k, label, side, art }) => (
              <button key={k} type="button" aria-label={label} disabled={locked || !drawn} className="pointer-events-auto disabled:opacity-60" style={{ ...(k === INK_INPUT_RELEASE ? BOW_TOOL_GOLD : BOW_TOOL), ...side }} onPointerDown={(e) => {
                e.preventDefault();
                press(k);
              }}>
                <svg viewBox="-13 -13 26 26" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
              </button>
            ))}
          </div>
        )}
      />
      {fills ? null : (
        <div data-home-bar-clear="4" data-game-controls="tools" className="flex h-12 shrink-0 gap-1.5" style={{ position: "relative", marginInline: 12, visibility: show ? "visible" : "hidden" }}>
          <span aria-hidden="true" className="pointer-events-none absolute -inset-x-1 -inset-y-1 rounded-2xl" style={DOCK_BACKING} />
          {PLUCK_TOOLS.map(({ k, label }) => (
            <Button key={k} type="button" data-home-bar-fill="" disabled={locked || !drawn} variant={k === INK_INPUT_RELEASE ? "default" : "outline"} className="h-12 min-w-0 flex-1 rounded-xl px-1 text-xs font-bold" style={k === INK_INPUT_RELEASE ? DOCK_GOLD : DOCK_NAVY} onPointerDown={(e) => {
              e.preventDefault();
              press(k);
            }}>{label}</Button>
          ))}
        </div>
      )}
    </div>
  );
}

function Stage(props: PuzzleStageProps) {
  return props.puzzle.type === "inkbridge" && props.puzzle.inkRev === INK_REV_PLUCK ? <PluckStage {...props} /> : <DrawStage {...props} />;
}

/** Every stamp before inkRev 22. */
function DrawStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  const data: InkBridgePuzzleData | null = puzzle.type === "inkbridge" ? puzzle : null;
  // Stroke points and button presses waiting to be sent, one a tick (see InkInputQueue).
  const input = useRef(new InkInputQueue());
  // Live drops: what the last sent event was, to explain a stroke the sim refused.
  const lastSent = useRef<{ payload: InkPayload; penDown: number; lifts: number } | null>(null);
  const [reject, setReject] = useState<{ label: string; at: number } | null>(null);
  const reduced = useReducedMotion();
  // Levels 9–10 only: whether the current level is live (drawing continues while the ball falls).
  const liveLevelRef = useRef(false);
  const liveDroppingRef = useRef(false);
  const [liveLevel, setLiveLevel] = useState(false);
  const [liveDropping, setLiveDropping] = useState(false);
  // Any drop under way: DROP AGAIN (end this drop as a miss and draw again) shows only then (3 Nov 2026, Joe's audit).
  const [ended,setEnded]=useState(false);
  useEffect(()=>setEnded(false),[data?.seed]);
  const [dropping, setDropping] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const hintSeen = useRef(false);
  useEffect(() => {
    if (!reject) return;
    const timer = window.setTimeout(() => setReject(null), 700);
    return () => window.clearTimeout(timer);
  }, [reject]);
  useEffect(() => {
    hintSeen.current = window.localStorage.getItem(LIVE_HINT_KEY) === "1";
  }, []);
  /** inkRev 19 on: the December 2026 look (inkRainbow.renderer.ts), which fills the slot on a phone. */
  const bow = inkFlexRev(data?.inkRev);
  const fills = !useArenaMount().arena && bow;
  const roundEnd = useRoundEnd("inkbridge");
  const root = useRef<HTMLDivElement | null>(null);
  /** The slot's own shape is not the world's: a touch over it, back to the world px the stroke records. */
  const strokeAt = (kind: "down" | "move" | "up", x: number, y: number) => {
    const box = fills ? root.current?.querySelector("[data-game-arena]")?.getBoundingClientRect() : null;
    if (!box) return { x, y };
    return bowPoint((x / INK_WORLD_W) * box.width, (y / inkWorldHFor(data?.inkRev)) * box.height, box, kind !== "down");
  };
  return (
    <div ref={root} data-stage-column="2" className={`flex min-h-0 w-full flex-1 flex-col ${fills ? "" : "gap-2"}`}>
      <ArcadeCanvasStage
        diagKey="inkbridge"
        label={gameDisplayName("inkbridge")}
        background={data?.inkRev===INK_REV_RIBBON||bow?"transparent":INK_ART_BG}
        fitWorld
        fillSlot={fills}
        renderAtCanvasSize={bow}
        wholeSlot={fills}
        {...(bow && roundEnd ? { ambient: { region: "all" as const, draw: bowEndLight } } : {})}
        scene={(ctx, view, state) => {
          if (inkFlexRev(state.rev)) return bowSky(ctx, view);
          inkArenaScene(ctx, view, inkSceneGround(state), inkWorldH(state), inkSunset(state));
          if (!inkSkyWorld(state.rev)) inkBridgeExtras(ctx, view);
        }}
        sceneKey={(state) => inkFlexRev(state.rev) ? "bow" : inkSceneGround(state) + 10_000 * inkWorldH(state) + 10_000_000 * Math.round(inkSunset(state) * 9)}
        seed={data?.seed ?? 1}
        enabled={data !== null}
        locked={locked}
        worldW={INK_WORLD_W}
        worldH={inkWorldHFor(data?.inkRev)}
        game={inkBirdsArt(data?.inkRev, (data as { level?: unknown } | null)?.level)}
        sounds={inkBridgeSounds}
        checkpoint={inkCheckpoint}
        interval={INK_CHECKPOINT_INTERVAL}
        encodeRun={encodeInkBridgeRun}
        // Stage 12 F5 (5 Dec 2026): a run short of every level holds for the finish plaque (display only).
        endHoldMs={(state) => {
          if (inkRunClosed(state)) setEnded(true);
          return inkShowsFinish(state) ? finishPlaqueHoldMs("inkbridge") : 0;
        }}
        inputKind={INK_INPUT_STROKE}
        tickInput={(state) => {
          const live = inkLiveNow(state);
          liveLevelRef.current = live;
          liveDroppingRef.current = live && state.dropping === 1;
          if (live !== liveLevel) setLiveLevel(live);
          if ((state.dropping === 1) !== dropping) setDropping(state.dropping === 1);
          if (liveDroppingRef.current !== liveDropping) setLiveDropping(liveDroppingRef.current);
          if (live && !bow && !hintSeen.current && !showHint) {
            hintSeen.current = true;
            window.localStorage.setItem(LIVE_HINT_KEY, "1");
            setShowHint(true);
          }
          // Explain the previous live event if the sim refused it (never a silent fade).
          const sent = lastSent.current;
          lastSent.current = null;
          if (sent && liveDroppingRef.current) {
            const p = sent.payload;
            if (p.k === INK_INPUT_STROKE && state.draftPenDown === 0 && (p.c === 1 || sent.penDown === 1)) {
              setReject({ label: state.ink < 2 * 256 ? "No ink" : "Too close", at: Date.now() });
              liveCue("inkbridge.reject", 300);
            }
          }
          const next = input.current.next(liveDroppingRef.current);
          if (next && liveDroppingRef.current) lastSent.current = { payload: next, penDown: state.draftPenDown, lifts: state.liveLifts };
          return next;
        }}
        pointer={(kind, x, y) => {
          const p = strokeAt(kind, x, y);
          return p ? input.current.pointer(kind, p.x, p.y, liveDroppingRef.current) : null;
        }}
        keys={(kind, key, _send, _state, event) => {
          // The four buttons; drawing stays with the mouse (a pen is a pointer, not keys).
          const k = key === "z" || key === "Backspace" ? INK_INPUT_UNDO : key === "r" ? INK_INPUT_RESET : key === "Enter" || key === " " ? INK_INPUT_RELEASE : key === "d" ? INK_INPUT_DROP_AGAIN : null;
          if (k === null) return false;
          if (kind === "down" && !event.repeat && !(k === INK_INPUT_UNDO && liveDroppingRef.current)) input.current.press(k);
          return true;
        }}
        onSubmit={(answer) => onSubmit(answer)}
        onDraftAnswer={onDraftAnswer}
        overlay={
          <>
            {!ended && reject && (
              <>
                <span
                  key={`flash-${reject.at}`}
                  className={`pointer-events-none absolute inset-0 rounded-xl border-2 border-destructive ${reduced ? "" : "animate-ink-reject"}`}
                  aria-hidden="true"
                />
                <span
                  role="status"
                  className={bow ? "sr-only" : "pointer-events-none absolute left-1/2 top-20 -translate-x-1/2 rounded-full bg-destructive px-3 py-1 text-xs font-bold uppercase tracking-wide text-destructive-foreground"}
                >
                  {reject.label}
                </span>
              </>
            )}
            {!ended && showHint && (
              <p className="pointer-events-none absolute bottom-2 left-1/2 w-[90%] -translate-x-1/2 rounded-md bg-background/80 px-2 py-1 text-center text-xs text-foreground">
                Draw one line, release, then keep drawing as it falls.
              </p>
            )}
            {fills && (
              <div data-game-controls="tools" className="pointer-events-none absolute inset-0" style={{ opacity: ended ? 0 : 1, visibility: ended ? "hidden" : "visible", transition: reduced ? undefined : "opacity .4s, visibility 0s .4s" }}>
                {BOW_TOOLS.filter(({ k }) => k !== INK_INPUT_DROP_AGAIN || dropping).map(({ k, label, side, art }) => (
                  <button key={k} type="button" aria-label={label} disabled={locked || (k === INK_INPUT_UNDO && liveDropping)} className="pointer-events-auto disabled:opacity-60" style={{ ...(k === INK_INPUT_RELEASE ? BOW_TOOL_GOLD : BOW_TOOL), ...side }} onPointerDown={(e) => {
                    e.preventDefault();
                    input.current.press(k);
                  }}>
                    <svg viewBox="-13 -13 26 26" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
                  </button>
                ))}
              </div>
            )}
          </>
        }
      />
      {fills ? null : (
      <div data-home-bar-clear="4" data-game-controls="tools" className="flex h-12 shrink-0 gap-1.5" style={{ position: "relative", marginInline: 12, visibility: ended ? "hidden" : "visible" }}>
        {/* The backing surrounds the inset row without taking height from the playfield. */}
        <span aria-hidden="true" className="pointer-events-none absolute -inset-x-1 -inset-y-1 rounded-2xl" style={DOCK_BACKING} />
        {/* DROP AGAIN only while a drop is under way (it ends that drop as a miss); the row keeps its 48 px height. */}
        {([ [INK_INPUT_UNDO, "UNDO"], [INK_INPUT_RESET, "RESET"], [INK_INPUT_RELEASE, "RELEASE"], [INK_INPUT_DROP_AGAIN, "DROP AGAIN"] ] as const).filter(([k]) => k !== INK_INPUT_DROP_AGAIN || dropping).map(([k, label]) => (
          <Button key={k} type="button" data-home-bar-fill="" disabled={locked || (k === INK_INPUT_UNDO && liveDropping)} variant={k === INK_INPUT_RELEASE ? "default" : "outline"} className="h-12 min-w-0 flex-1 rounded-xl px-1 text-xs font-bold" style={k === INK_INPUT_RELEASE ? DOCK_GOLD : bow ? DOCK_NAVY : DOCK_GLASS} onPointerDown={(e) => {
            e.preventDefault();
            input.current.press(k);
          }}>{label}</Button>
        ))}
      </div>
      )}
    </div>
  );
}

export function inkBridgeLine(r: { levels: number; total: number; score: number; stars?: number; starLevels?: number; tricks?: number; cloudLevels?: number; silver?: number; silverTotal?: number; shamrock?: number }, rev?: number, liveFrom = 8): string {
  const stars =
    (r.starLevels ? ` · ${r.stars ?? 0} / ${r.starLevels} ${r.silverTotal ? "ink" : "gold"} stars` : "") +
    (r.cloudLevels ? ` · ${r.tricks ?? 0} / ${r.cloudLevels} trick shots` : "") +
    (r.silverTotal ? ` · ${r.silver ?? 0} / ${r.silverTotal} silver${r.shamrock ? " · shamrock" : ""}` : "");
  // inkRev 22: six drops, each a coin.
  if (rev === INK_REV_PLUCK) return r.levels >= r.total ? `All ${r.total} coins potted` : `${r.levels} of ${r.total} coins potted`;
  if (r.levels >= r.total) return `All ${r.total} levels${stars}`;
  if (rev === undefined || rev < 3) return `Level ${r.levels}${stars}`;
  // inkRev 20: six levels, each its own question, so no word fits a run of them.
  if (inkSixRev(rev)) return r.levels >= liveFrom ? `Stopped on level ${r.levels + 1} (live drawing)` : `Stopped on level ${r.levels + 1} of ${r.total}`;
  // Which kind of level the run stopped on, in plain words.
  const kind = r.levels >= liveFrom ? "live drawing" : r.levels < 4 ? "the pot stands still" : "the pot moves";
  return `Stopped on level ${r.levels + 1} (${kind})${stars}`;
}

function Reveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  if (puzzle.type !== "inkbridge") return null;
  const result = replayInkBridgeRun(puzzle.seed, myAnswer ?? "", puzzle.inkRev, (puzzle as { level?: unknown }).level);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-start gap-3 overflow-y-auto">
      <p className="whitespace-normal break-words text-center font-mono text-base font-bold text-foreground">
        {inkBridgeLine(result, puzzle.inkRev, inkLiveFromOf(puzzle))}
      </p>
      <p className="shrink-0 text-center font-mono text-base text-muted-foreground">{puzzle.inkRev === INK_REV_PLUCK ? "Same six drops for everyone" : "Same levels for everyone"}</p>
    </div>
  );
}

/** Stage 3: the first live level (0-based) of the stored puzzle's level (today's 8 on Normal and every older round). */
function inkLiveFromOf(puzzle: InkBridgePuzzleData): number {
  const level = (puzzle as { level?: unknown }).level;
  if (puzzle.inkRev === INK_REV_PLUCK) return 7;
  if (inkSixRev(puzzle.inkRev)) return inkAnchorLiveFrom(isInkDiff(level) ? level : "normal");
  return (puzzle.inkRev === INK_REV_HILLS || puzzle.inkRev === INK_REV_D6 || inkSkyWorld(puzzle.inkRev)) && isInkDiff(level) ? INK_LEVEL_SETS[level].liveFrom : 8;
}

/** The seed is generated on the server; every run is replayed there for scoring. */
/** The box's signed line, from the stored coins potted and the round's own number of levels. */
function potLine({ extra }: StoredRun): string | null {
  const coins = extra["levels"], total = extra["total"];
  if (typeof coins !== "number" || typeof total !== "number") return null;
  return coins >= total ? `All ${total} coins landed in the pot.` : `${coins} of ${total} coins landed in the pot.`;
}

export const inkBridgePuzzle: PuzzleDefinition = {
  key: "inkbridge",
  name: gameDisplayName("inkbridge"),
  category: "arcade",
  timeLimitMs: INKBRIDGE_TIME_MS,
  revealMs: 6_000,
  generate: () => ({ type: "inkbridge", seed: 1, inkRev: INK_REV_HILLS }) satisfies InkBridgePuzzleData,
  check: () => false,
  revealHeading: "Your run",
  // Won when every coin is potted (ten on inkRev 19, six from inkRev 20); any other end is the clock (outcomes.data.ts).
  roundEnd: arcadeRoundEnd<InkState>({
    // An older deal keeps the end it always had.
    outcome: (state) => (!inkFlexRev(state.rev) ? null : state.levels >= state.list.length ? { result: "win" } : { result: "loss", cause: "clock" }),
    finishMs: BOW_FINISH_MS,
    line: potLine,
    Box: InkBridgeBox,
  }),
  IntroExample,
  Stage,
  Reveal,
};
