/**
 * Touchdown's stage, reveal and intro example (touchdownRev 1 and 2, Retro, Dec 2026; docs/arcade-standard/touchdown.md).
 * touchdownRev 2 is the signed December 2026 look (lib/arcade/touchdownMoon.renderer.ts, the box in touchdownBox.tsx);
 * revision 1 keeps its own picture and its control band.
 *
 * The controls (kind 10, one event a tick, the sim's own input format: a = the slider's step 0 … 8, b = the thrust bit):
 *  - touchdownRev 2: two turn keys under the left thumb (left 0, right 8, for as long as one is held; the thumb may slide
 *    from one to the other; let go and the craft keeps its lean) and the burn key under the right, all over the picture;
 *  - revision 1: the tilt slider (left thumb), its knob's place the lean the craft turns towards, and THRUST;
 *  - keys (a computer): ← / A and → / D lean or turn (held), Space, ↑ or W thrust (held).
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ArtStill } from "@/components/puzzles/ArtStill";
import { ArcadeCanvasStage, type PointerPayload } from "@/components/puzzles/ArcadeCanvasStage";
import { useLayoutMode } from "@/lib/layoutMode";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { TOUCHDOWN_REV2, touchdownRevOf, TD_CHECKPOINT_INTERVAL, TD_INPUT, TD_SLIDER_LEVEL, TD_SLIDER_STEPS, touchdownCheckpoint, touchdownGameFor, type TouchdownState } from "@/lib/arcade/touchdown";
import { TOUCHDOWN_BG, TOUCHDOWN_WORLD_H, TOUCHDOWN_WORLD_W, touchdownFinishWords, touchdownPlayGame, touchdownScene } from "@/lib/arcade/touchdown.renderer";
import { drawTouchdownMoon, drawTouchdownWorld, TOUCHDOWN_FINISH_MS, touchdownMoonScene } from "@/lib/arcade/touchdownMoon.renderer";
import { BURN_KEY, burnKey, PX, TURN_KEY, turnKey } from "@/lib/arcade/touchdownArt.renderer";
import { retroFinishHoldMs } from "@/lib/arcade/retroFx.renderer";
import { retroFoot } from "@/lib/arcade/retroFoot.renderer";
import { arcadeRoundEnd } from "@/lib/roundEnd/types";
import { touchdownSounds } from "@/lib/fx/gameSounds";
import { encodeTouchdownRun, replayTouchdownRun, TOUCHDOWN_TIME_MS, touchdownDealOf, type TouchdownResult } from "@/lib/duel/touchdown";
import type { PuzzleInstructions } from "@/lib/duel/instructions";
import { gameDisplayName } from "@/lib/duel/gameNames";
import type { TouchdownPuzzleData } from "@/lib/duel/types";
import { TouchdownBox } from "./touchdownBox";
import type { PuzzleDefinition, PuzzleRevealProps, PuzzleStageProps } from "./types";

export const TOUCHDOWN_NAME = "Touchdown";
/** How long the finishes play in the world before the reveal (ms). */
export const TOUCHDOWN_WIN_HOLD_MS = 3000;
export const TOUCHDOWN_LOSS_HOLD_MS = 2600;
/** The slider's ends as a share of its track (the mockup's outer ticks): the knob's travel either side of the middle. */
const KNOB_TRAVEL = 0.36;

const send = (a: number, b: number): PointerPayload => ({ k: TD_INPUT, a, b, c: 0 });

/** The intro still's autopilot: drop in, burn to slow the fall (a picture only, never a run). */
function introInput(state: TouchdownState): ArcadeInputEvent | null {
  const want = state.vy > 300 ? 1 : 0;
  if (want === state.thrust) return null;
  return { t: state.tick + 1, k: TD_INPUT, a: TD_SLIDER_LEVEL, b: want, c: 0, d: 0 };
}

function TouchdownIntroExample() {
  const game = useMemo(() => ({ ...touchdownGameFor("normal", TOUCHDOWN_REV2), draw: drawTouchdownWorld }), []);
  return (
    <ArtStill
      game={game}
      worldW={TOUCHDOWN_WORLD_W}
      worldH={TOUCHDOWN_WORLD_H}
      seed={5}
      ticks={150}
      input={introInput}
      caption="Turn with the left thumb, hold the flame to burn. Land slow, level and on the centre mark, five pads in order."
    />
  );
}

/* ───────────────────────── revision 1's control band ───────────────────────── */

function TiltIcon() {
  return (
    <svg width={26} height={20} viewBox="0 0 26 20" aria-hidden="true">
      <path d="M3 10h20M7 5 2 10l5 5M19 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg width={22} height={26} viewBox="0 0 22 26" aria-hidden="true">
      <path d="M11 1C13 7 19 9 19 16a8 8 0 0 1-16 0c0-4 3-6 4-9 1 3 2 4 4 4-1-3-1-6 0-10Z" fill="currentColor" />
    </svg>
  );
}

/** The start's ghost thumb and reach ring over a control (the mockup's). */
function GhostThumb({ flip }: { flip: boolean }) {
  return (
    <svg aria-hidden="true" width={80} height={80} viewBox="-40 -40 80 80" style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -40, marginTop: -40, pointerEvents: "none", overflow: "visible", zIndex: 3 }}>
      <g transform={`scale(${flip ? -1 : 1} 1)`}>
        <circle cx={0} cy={0} r={30} fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth={1.5} strokeDasharray="4 4" />
        <path d="M-6 -4c6-8 18-8 24 0l22 34H6L-8 12c-3-6-2-12 2-16z" fill="rgba(255,220,190,0.22)" stroke="rgba(255,255,255,0.55)" strokeWidth={1.5} />
      </g>
    </svg>
  );
}

interface BandView {
  dry: boolean;
  over: boolean;
  fresh: boolean;
}

function bandOf(s: TouchdownState | null): BandView {
  // No state: the stage is between runs (or finished and cleared): no ghost thumbs.
  if (!s) return { dry: false, over: false, fresh: false };
  return { dry: s.dry === 1 && !s.ended, over: s.ended !== 0, fresh: !s.acted && s.pad === 0 };
}

/** The band's own gap under the controls on the edge-to-edge column: 16 px less any home-bar inset the column pads. */
const OWN_GAP = "max(0px, calc(16px - env(safe-area-inset-bottom, 0px)))";

function ControlBand({ live, finished, push, held }: { live: { current: TouchdownState | null }; finished: { current: boolean }; push: (p: PointerPayload) => void; held: { current: { a: number; b: number } } }) {
  const [view, setView] = useState<BandView>(() => (finished.current ? { dry: false, over: true, fresh: false } : bandOf(live.current)));
  const [knob, setKnob] = useState(TD_SLIDER_LEVEL);
  const [burn, setBurn] = useState(false);
  const [short, setShort] = useState(false);
  // The edge-to-edge (portraitFill) column pads only the home-bar inset, so there the band keeps its own 16 px under the
  // controls; elsewhere the column's own 16 px does it.
  const band = useRef<HTMLDivElement | null>(null);
  const [ownGap, setOwnGap] = useState(true);
  useEffect(() => {
    const read = () => {
      const s = live.current;
      const done = finished.current;
      const next: BandView = done ? { dry: false, over: true, fresh: false } : bandOf(s);
      setView((old) => (old.dry === next.dry && old.over === next.over && old.fresh === next.fresh ? old : next));
      // With no finger down the controls show what the sim holds (keys, or a replayed log); a finger's own place shows at once.
      if (tiltFinger.current === null) setKnob(s && !done ? s.slider : TD_SLIDER_LEVEL);
      if (thrustFingers.current.size === 0) setBurn(Boolean(s && !done && s.thrust === 1));
    };
    const measure = () => {
      setShort(typeof window !== "undefined" && window.innerHeight < 700);
      const column = band.current?.closest("[data-game-column]");
      setOwnGap(!column || column.querySelector("[data-arena-fill]") !== null);
    };
    const id = setInterval(() => {
      read();
      measure();
    }, 100);
    measure();
    window.addEventListener("resize", measure);
    return () => {
      clearInterval(id);
      window.removeEventListener("resize", measure);
    };
  }, [live, held, finished]);

  const update = (a: number, b: number) => {
    if (a === held.current.a && b === held.current.b) return;
    held.current = { a, b };
    setKnob(a);
    setBurn(b === 1);
    push(send(a, b));
  };

  // The slider: the finger's place along the track is the step; lifting springs it back to level.
  const track = useRef<HTMLDivElement | null>(null);
  const tiltFinger = useRef<number | null>(null);
  const stepAt = (clientX: number): number => {
    const r = track.current?.getBoundingClientRect();
    if (!r || r.width === 0) return TD_SLIDER_LEVEL;
    const f = (clientX - r.left) / r.width;
    const u = Math.max(-1, Math.min(1, (f - 0.5) / KNOB_TRAVEL));
    return Math.max(0, Math.min(TD_SLIDER_STEPS - 1, TD_SLIDER_LEVEL + Math.round(u * TD_SLIDER_LEVEL)));
  };
  const tiltDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    tiltFinger.current = e.pointerId;
    update(stepAt(e.clientX), held.current.b);
  };
  const tiltMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (tiltFinger.current !== e.pointerId) return;
    update(stepAt(e.clientX), held.current.b);
  };
  const tiltUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (tiltFinger.current !== e.pointerId) return;
    tiltFinger.current = null;
    update(TD_SLIDER_LEVEL, held.current.b);
  };
  const thrustFingers = useRef(new Set<number>());
  const thrDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    thrustFingers.current.add(e.pointerId);
    update(held.current.a, 1);
  };
  const thrUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!thrustFingers.current.delete(e.pointerId)) return;
    if (thrustFingers.current.size === 0) update(held.current.a, 0);
  };

  const leaning = knob !== TD_SLIDER_LEVEL;
  const knobF = 0.5 + ((knob - TD_SLIDER_LEVEL) / TD_SLIDER_LEVEL) * KNOB_TRAVEL;
  return (
    <div ref={band} data-touchdown-band="" className="w-full shrink-0" style={{
        // Under a home bar the column already pads its inset, so the band's own gap is only what the inset leaves of 16 px.
        height: `calc(${short ? 70 : 80}px + ${ownGap ? OWN_GAP : "0px"})`,
        padding: `0 12px ${ownGap ? OWN_GAP : "0px"}`,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        opacity: view.over ? 0.5 : 1,
      }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, width: "100%", maxWidth: 440, height: "100%", position: "relative" }}>
        <div
          ref={track}
          data-touchdown-tilt=""
          role="slider"
          aria-label="Lean"
          aria-valuemin={0}
          aria-valuemax={TD_SLIDER_STEPS - 1}
          aria-valuenow={knob}
          onPointerDown={tiltDown}
          onPointerMove={tiltMove}
          onPointerUp={tiltUp}
          onPointerCancel={tiltUp}
          onContextMenu={(e) => e.preventDefault()}
          style={{ position: "relative", flex: "0 0 46%", height: 66, borderRadius: 33, background: "linear-gradient(180deg,#15123a,#221e52)", border: "2px solid rgba(255,255,255,0.24)", boxShadow: "inset 0 3px 8px rgba(0,0,0,0.55), 0 1px 0 rgba(255,255,255,0.08)", touchAction: "none" }}
        >
          {[0.14, 0.32, 0.68, 0.86].map((f) => (
            <i key={f} aria-hidden="true" style={{ position: "absolute", top: "50%", left: `${f * 100}%`, width: 2, height: 12, marginTop: -6, background: "rgba(255,255,255,0.25)" }} />
          ))}
          <i aria-hidden="true" style={{ position: "absolute", top: "50%", left: "50%", width: 2, height: 22, marginTop: -11, background: "rgba(75,255,122,0.7)" }} />
          <div
            aria-hidden="true"
            data-touchdown-knob={knob}
            style={{
              position: "absolute",
              top: 5,
              left: `${knobF * 100}%`,
              width: 56,
              height: 52,
              marginLeft: -28,
              borderRadius: 26,
              display: "grid",
              placeItems: "center",
              background: leaning ? "linear-gradient(180deg,#ffe7a8,#e2c07a)" : "linear-gradient(180deg,#3a3478,#1e1a4a)",
              border: `2px solid ${leaning ? "#fff3cf" : "rgba(255,255,255,0.45)"}`,
              color: leaning ? "#06080f" : "#eef2ff",
              boxShadow: leaning ? "0 0 16px rgba(226,192,122,0.65)" : "0 3px 0 #05040e, inset 0 1px 0 rgba(255,255,255,0.2)",
            }}
          >
            <TiltIcon />
          </div>
          {view.fresh ? <GhostThumb flip /> : null}
        </div>
        <button
          type="button"
          data-touchdown-thrust=""
          aria-label="Thrust"
          aria-pressed={burn}
          onPointerDown={thrDown}
          onPointerUp={thrUp}
          onPointerCancel={thrUp}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: "relative",
            flex: "1 1 auto",
            height: 66,
            borderRadius: 20,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            fontSize: 17,
            fontWeight: 900,
            letterSpacing: 0.6,
            touchAction: "none",
            background: view.dry ? "linear-gradient(180deg,#3a1420,#22101a)" : burn ? "linear-gradient(180deg,#ffe7a8,#e2c07a)" : "linear-gradient(180deg,#2a2656,#17143a)",
            border: `2px solid ${view.dry ? "rgba(255,59,92,0.7)" : burn ? "#fff3cf" : "rgba(255,255,255,0.3)"}`,
            color: view.dry ? "#ff8a9a" : burn ? "#06080f" : "#eef2ff",
            boxShadow: burn && !view.dry ? "0 2px 0 #7a5a20, 0 0 22px rgba(255,160,60,0.6)" : "0 5px 0 #05040e, inset 0 1px 0 rgba(255,255,255,0.14)",
            transform: burn && !view.dry ? "translateY(3px)" : undefined,
          }}
        >
          <FlameIcon />
          {view.dry ? "EMPTY" : "THRUST"}
          {view.fresh ? <GhostThumb flip={false} /> : null}
        </button>
      </div>
    </div>
  );
}

/* ───────────────────────── touchdownRev 2's keys ───────────────────────── */

/** One of the cockpit's own pixel pictures, at the picture's size on a 390 px screen. */
function Pixels({ make, art }: { make: () => HTMLCanvasElement | null; art: number }) {
  const node = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = node.current;
    const from = make();
    const x = c?.getContext("2d");
    if (!c || !from || !x) return;
    c.width = from.width;
    c.height = from.height;
    x.drawImage(from, 0, 0);
  }, [make]);
  return <canvas ref={node} aria-hidden="true" style={{ display: "block", width: art * PX, height: art * PX, imageRendering: "pixelated", pointerEvents: "none" }} />;
}
const KEY_ART = {
  left: [() => turnKey(false, false), () => turnKey(false, true)],
  right: [() => turnKey(true, false), () => turnKey(true, true)],
  burn: [() => burnKey(false), () => burnKey(true)],
} as unknown as Record<"left" | "right" | "burn", readonly [() => HTMLCanvasElement | null, () => HTMLCanvasElement | null]>;
/** The shape of revision 2's picture on the computer layout (a phone's fills its slot): the world with its sky above it. */
const MOON_VIEW_H = 610;
/** The signed places: the keys' centres from the slot's sides, and how far they stand off its foot (it ends 16 px up). */
const TURN_AT = [45, 119] as const;
/** The thumb may stray this far round the keys. */
const REACH = 10;

interface KeysView {
  turn: number;
  burn: boolean;
  dry: boolean;
  over: boolean;
}
/** Each key's light is lifted off its foot: the slot ends there, and would cut it in a straight line. */
/** The two turn keys and the burn key. One finger holds the turn side and may slide across it; the other burns. */
function Keys({ live, finished, push, held }: { live: { current: TouchdownState | null }; finished: { current: boolean }; push: (p: PointerPayload) => void; held: { current: { a: number; b: number } } }) {
  const [view, setView] = useState<KeysView>({ turn: 0, burn: false, dry: false, over: false });
  const turnFinger = useRef<number | null>(null);
  const burnFingers = useRef(new Set<number>());
  const show = (next: KeysView) => setView((old) => (old.turn === next.turn && old.burn === next.burn && old.dry === next.dry && old.over === next.over ? old : next));
  const now = (a: number, b: number): KeysView => {
    const s = live.current;
    return { turn: Math.sign(a - TD_SLIDER_LEVEL), burn: b === 1, dry: Boolean(s && s.dry === 1 && !s.ended), over: finished.current || Boolean(s?.ended) };
  };
  useEffect(() => {
    // What the sim holds, looked at ten times a second (a finger's own press shows at once).
    const id = setInterval(() => {
      const s = live.current;
      const over = finished.current || !s;
      show(now(turnFinger.current === null ? (over ? TD_SLIDER_LEVEL : s!.slider) : held.current.a, burnFingers.current.size ? held.current.b : over ? 0 : s!.thrust));
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, held, finished]);
  const update = (a: number, b: number) => {
    if (a === held.current.a && b === held.current.b) return;
    held.current = { a, b };
    show(now(a, b));
    push(send(a, b));
  };
  const side = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX < r.left + r.width / 2 ? 0 : TD_SLIDER_STEPS - 1;
  };
  const turnUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (turnFinger.current !== e.pointerId) return;
    turnFinger.current = null;
    update(TD_SLIDER_LEVEL, held.current.b);
  };
  const burnUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!burnFingers.current.delete(e.pointerId)) return;
    if (burnFingers.current.size === 0) update(held.current.a, 0);
  };
  const key = TURN_KEY * PX;
  const burn = BURN_KEY * PX;
  return (
    <div data-touchdown-keys="" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 0, zIndex: 2, opacity: view.over ? 0.45 : 1, transition: "opacity 200ms linear" }}>
      <div
        data-touchdown-tilt=""
        role="group"
        aria-label="Turn left or right"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          turnFinger.current = e.pointerId;
          update(side(e), held.current.b);
        }}
        onPointerMove={(e) => {
          if (turnFinger.current === e.pointerId) update(side(e), held.current.b);
        }}
        onPointerUp={turnUp}
        onPointerCancel={turnUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{ position: "absolute", left: 0, bottom: 0, width: TURN_AT[0] + TURN_AT[1], height: key + REACH, touchAction: "none" }}
      >
        {(["left", "right"] as const).map((k, i) => (
          <span key={k} data-touchdown-turn={k} style={{ position: "absolute", left: TURN_AT[i]! - key / 2, bottom: 0, filter: "drop-shadow(0 -4px 6px rgba(142,124,236,0.4))" }}>
            <Pixels make={KEY_ART[k][view.turn === (i ? 1 : -1) ? 1 : 0]} art={TURN_KEY} />
          </span>
        ))}
      </div>
      <button
        type="button"
        data-touchdown-thrust=""
        aria-label={view.dry ? "Thrust: the tank is empty" : "Thrust"}
        aria-pressed={view.burn}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture?.(e.pointerId);
          burnFingers.current.add(e.pointerId);
          update(held.current.a, 1);
        }}
        onPointerUp={burnUp}
        onPointerCancel={burnUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{ position: "absolute", right: 50 - burn / 2 - REACH, bottom: 0, width: burn + REACH * 2, height: burn + REACH, padding: 0, display: "flex", alignItems: "flex-end", justifyContent: "center", border: 0, background: "transparent", touchAction: "none", filter: view.dry ? "grayscale(0.85) brightness(0.7)" : view.burn ? "drop-shadow(0 -6px 8px rgba(255,154,60,0.75))" : "drop-shadow(0 -4px 6px rgba(255,154,60,0.35))" }}
      >
        <Pixels make={KEY_ART.burn[view.burn && !view.dry ? 1 : 0]} art={BURN_KEY} />
      </button>
    </div>
  );
}

/* ───────────────────────── the stage ───────────────────────── */

const LEAN_KEYS: Record<string, number> = { ArrowLeft: -1, a: -1, A: -1, ArrowRight: 1, d: 1, D: 1 };
const THRUST_KEYS = new Set([" ", "ArrowUp", "w", "W"]);

function TouchdownStage({ puzzle, locked, onSubmit, onDraftAnswer }: PuzzleStageProps) {
  // Revision 1's arena fills its slot on a phone or tablet; on the computer layout its world keeps its 390:448 shape (a
  // width-limited column: the desktop rotor keeps the fixed world, as bottom.css says). Revision 2 fills it everywhere.
  const phone = useLayoutMode() !== "desktop";
  const data = touchdownDealOf(puzzle);
  const level = data?.level ?? null;
  const rev = touchdownRevOf(data?.touchdownRev);
  // The latest state, read by the control band (display only; the stage's own loop owns the run).
  const live = useRef<TouchdownState | null>(null);
  /** Latched once the run ends (the band stays dimmed, no ghost thumbs, even if it remounts). */
  const finished = useRef(false);
  const held = useRef({ a: TD_SLIDER_LEVEL, b: 0 });
  const moon = rev === TOUCHDOWN_REV2;
  const foot = useMemo(() => retroFoot<TouchdownState>(drawTouchdownMoon), []);
  const game = useMemo(() => {
    const g = moon ? { ...touchdownGameFor(level, rev), draw: foot.draw } : touchdownPlayGame(level, rev);
    return {
      ...g,
      // The stage calls init on every render (its useRef's argument): only the first feeds the band; steps feed the rest.
      init: (seed: number) => {
        const s = g.init(seed);
        if (!live.current) live.current = s;
        return s;
      },
      step: (s: TouchdownState, input: ArcadeInputEvent | null) => {
        const n = g.step(s, input);
        live.current = n;
        if (n.ended) finished.current = true;
        return n;
      },
    };
  }, [level, rev, moon, foot]);
  // A new deal (another round on the same stage) starts the band afresh.
  useEffect(() => {
    finished.current = false;
    live.current = null;
    held.current = { a: TD_SLIDER_LEVEL, b: 0 };
  }, [data?.seed, level, rev]);
  const keysHeld = useRef<{ lean: string[]; thrust: Set<string> }>({ lean: [], thrust: new Set() });

  return (
    <ArcadeCanvasStage
      diagKey="touchdown"
      label={`${TOUCHDOWN_NAME}: ${moon ? "turn with the two keys" : "lean with the slider"}, hold ${moon ? "the flame" : "THRUST"} to burn; land each pad slow, level and central`}
      background={TOUCHDOWN_BG}
      fitWorld
      portraitFill={!moon}
      fillSlot={moon || phone}
      renderAtCanvasSize
      scene={(ctx, view) => {
        if (!moon) return touchdownScene(ctx, view);
        touchdownMoonScene(ctx, view);
        foot.attach(ctx, view);
      }}
      sounds={touchdownSounds}
      endHoldMs={(state: TouchdownState) => (state.ended && moon ? retroFinishHoldMs("touchdown") : state.ended === 1 ? TOUCHDOWN_WIN_HOLD_MS : state.ended === 2 ? TOUCHDOWN_LOSS_HOLD_MS : 0)}
      seed={data?.seed ?? 1}
      enabled={data !== null}
      locked={locked}
      worldW={TOUCHDOWN_WORLD_W}
      worldH={moon ? MOON_VIEW_H : TOUCHDOWN_WORLD_H}
      game={game}
      checkpoint={touchdownCheckpoint}
      interval={TD_CHECKPOINT_INTERVAL}
      encodeRun={encodeTouchdownRun}
      inputKind={TD_INPUT}
      discrete
      pointer={() => null}
      keys={(kind, key, push, _state, event) => {
        const lean = LEAN_KEYS[key];
        const k = keysHeld.current;
        if (lean === undefined && !THRUST_KEYS.has(key)) return false;
        if (kind === "down" && event.repeat) return true;
        if (lean !== undefined) k.lean = kind === "down" ? [...k.lean.filter((x) => x !== key), key] : k.lean.filter((x) => x !== key);
        else if (kind === "down") k.thrust.add(key);
        else k.thrust.delete(key);
        const last = k.lean.at(-1);
        const a = last ? TD_SLIDER_LEVEL + LEAN_KEYS[last]! * TD_SLIDER_LEVEL : TD_SLIDER_LEVEL;
        const b = k.thrust.size > 0 ? 1 : 0;
        if (a !== held.current.a || b !== held.current.b) {
          held.current = { a, b };
          push(send(a, b));
        }
        return true;
      }}
      overlay={moon ? (push) => <Keys live={live} finished={finished} push={push} held={held} /> : undefined}
      footer={moon ? undefined : (push) => <ControlBand live={live} finished={finished} push={push} held={held} />}
      onSubmit={(answer) => onSubmit(answer)}
      onDraftAnswer={onDraftAnswer}
    />
  );
}

/** The reveal's headline for a replayed run. */
export function touchdownLine(r: Pick<TouchdownResult, "state">): string {
  const w = touchdownFinishWords(r.state);
  return `${w.title}: ${w.sub}`;
}

function TouchdownReveal({ puzzle, myAnswer }: PuzzleRevealProps) {
  const data = touchdownDealOf(puzzle);
  if (!data || !myAnswer) return null;
  const r = replayTouchdownRun(data.seed, myAnswer, data.level ?? null, undefined, data.touchdownRev);
  return <p className="text-center text-sm font-bold" style={{ color: "var(--jz-text-2)" }}>{touchdownLine(r)}</p>;
}

/**
 * Everything a PuzzleDefinition needs but key, category and generate (`generateTouchdown(roomSeed, level)` from
 * src/lib/duel/touchdown.server.ts). `timeLimitMs` is the round's clock (the 75 s run + 3 s).
 */
export const touchdownPuzzleParts = {
  name: TOUCHDOWN_NAME,
  timeLimitMs: TOUCHDOWN_TIME_MS,
  revealMs: 6_000,
  /** Graded by the server's replay, never by the phone. */
  check: () => false,
  revealHeading: "Your run",
  instructions: {
    goal: "Land on every lunar pad in order with fuel to spare.",
    how: [
      { action: "Turn", detail: "with the left thumb, either way. The craft keeps its lean until you turn it back." },
      { action: "Hold the flame", detail: "with the right thumb: it pushes the way the craft’s nose points." },
      { action: "Land", detail: "slow, level and central, with both feet on the pad. Too fast or too tilted is a crash." },
      { action: "One tank", detail: "lasts all five pads. Each pad but the last puts some back." },
    ],
    score: "Landings: up to 100. Precision: 60. Efficiency: 20. Speed: 20. Total 200.",
  } satisfies PuzzleInstructions,
  IntroExample: TouchdownIntroExample,
  Stage: TouchdownStage,
  Reveal: TouchdownReveal,
};

export { TouchdownStage, TouchdownReveal, TouchdownIntroExample };

/** The round end of the signed December 2026 pictures (docs/build-dec-2026/README.md): display only. */
export const touchdownRoundEnd = arcadeRoundEnd<TouchdownState>({
  outcome: (s) => (s.rev !== TOUCHDOWN_REV2 ? null : s.ended === 1 ? { result: "win" } : { result: "loss", cause: s.why === 2 ? "fuel" : "clock" }),
  finishMs: { win: TOUCHDOWN_FINISH_MS, loss: TOUCHDOWN_FINISH_MS },
  marquee: true,
  // The signed result lines, from the stored landings and the stored reason the run ended.
  line: ({ extra }) =>
    extra["landedAll"] === true && extra["pads"] === 5 ? "Five safe landings"
    : extra["landedAll"] !== false ? null
    : extra["why"] === 2 ? "Stranded off pad" : "Time ran out on approach",
  Box: TouchdownBox,
});

/** The seed is dealt on the server from the level's proved list; every run is replayed there for scoring. */
export const touchdownPuzzle: PuzzleDefinition = {
  key: "touchdown",
  category: "arcade",
  ...touchdownPuzzleParts,
  name: gameDisplayName("touchdown"),
  generate: () => ({ type: "touchdown", seed: 1, touchdownRev: 2 }) satisfies TouchdownPuzzleData,
  roundEnd: touchdownRoundEnd,
};
