import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { ArrowModeOverride } from "@/components/puzzles/GridDrag";
import { GameColumnLayout } from "@/components/puzzles/gameColumn";
import { puzzleInputDemoCompatible } from "@/components/puzzles/wordInput";
import { getIntroDemoFn } from "@/lib/duel/introDemo.functions";
import {
  GAME_COLUMN_LAYOUT,
  PUZZLE_DEMO_HOLD_MS,
  expandActions,
  isPuzzleDemoLog,
  type DemoEvent,
  type DemoVerdict,
  type PuzzleDemoLog,
} from "@/lib/duel/puzzleDemo";
import { useGameDef } from "@/lib/duel/gameLoader";
import { puzzleInfo } from "@/lib/duel/catalogue";
import { GoalLineContext } from "./GameFrame";
import type { PuzzleStageProps } from "@/puzzles/types";
import { GameKeysOff } from "@/lib/desktop";
import { clearStageState } from "@/lib/duel/stageState";
import { hushForDemo, noteRealInput } from "@/lib/sound";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { canvasRatio } from "@/lib/battery";
import { paintedBounds, usableBounds, type Box } from "@/components/moments/demoBounds";
import { PuzzleFrameHost } from "@/components/frame/PuzzleFrame";

const POINTER_ID = 7331;
const TRAIL_MS = 220;
const APPROACH_MS = 350;
const BLOCKED = ["pointerdown", "pointermove", "pointerup", "click", "touchstart", "touchend", "mousedown", "mouseup", "keydown", "wheel"];

/** The saved puzzle demo for this type, or null (then the static example shows). */
export function usePuzzleDemo(type: PuzzleType, enabled = true): { puzzle: PuzzleData; log: PuzzleDemoLog } | null {
  const fetchDemo = useServerFn(getIntroDemoFn);
  const { data: demo } = useQuery({
    enabled,
    queryKey: ["intro-demo", type],
    queryFn: () => fetchDemo({ data: { type } }),
    staleTime: 5 * 60_000,
  });
  const log = demo?.input_log;
  if (!demo || demo.puzzle?.type !== type || !isPuzzleDemoLog(log)) return null;
  if (!puzzleInputDemoCompatible(type, log)) return null;
  return { puzzle: demo.puzzle, log };
}

/** A demo recorded in the game frame: its goal line takes the stage's progress (nothing to draw in a demo). */
const frameGoalLine = () => undefined;
/**
 * The Number overhaul's demos (15 Nov 2026, scripts/fixtures/number-demos.json): recorded on the practice screen, whose
 * play layout those games style under PhoneShell's surface (data-puzzle-play and friends) and its region and stage
 * boxes. A log carrying numberDemoRev is played inside the same elements, so its touches land where they were made;
 * every other demo is drawn exactly as before. Since the puzzle frame (14 Dec 2026, PuzzleFrame.tsx) the practice screen
 * centres the board group in the play area and keeps the big figure's room above it; the demo's copy runs the same
 * frame host on the same boxes (data-frame-root), so the board sits exactly where it did in the live round, the whole
 * copy scaled as one to fit the intro's box. A demo recorded elsewhere in the frame (`frameLayout`) is drawn this way too.
 */
const playScreenDemo = (log: PuzzleDemoLog): boolean =>
  Number((log as { numberDemoRev?: unknown }).numberDemoRev ?? 0) >= 1 || (log.frameLayout ?? 0) >= 1;
/** The practice screen's goal line takes the stage's progress (a stage counter leaves the board); the demo shows none. */
const QUIET_GOAL_LINE = () => undefined;

/** Intro slot for non-engine puzzles: the saved demo over the fixed intro example. */
export function PuzzleIntroDemo({
  demo,
  onReady,
  onAspect,
  onDemoSubmit,
}: {
  demo: { puzzle: PuzzleData; log: PuzzleDemoLog };
  onReady?: () => void;
  /** The demo's own width / height once it has framed its content (the empty bands cropped away): the intro's box takes it. */
  onAspect?: (aspect: number) => void;
  /** Checks only (number-demos-check): what the demo's Stage submits. The intro never passes it. */
  onDemoSubmit?: (answer: string) => void;
}) {
  // The game's own chunk (gameLoader.ts): the intro keeps its still until it is here and the demo is ready.
  const definition = useGameDef(demo.puzzle.type);
  return (
    <div className="flex h-full w-full justify-center">
      {definition ? <PuzzleDemoPlayer Stage={definition.Stage} puzzle={demo.puzzle} log={demo.log} onReady={onReady} onAspect={onAspect} onDemoSubmit={onDemoSubmit} /> : null}
    </div>
  );
}

function PuzzleDemoPlayer({
  Stage,
  puzzle,
  log,
  onReady,
  onAspect,
  onDemoSubmit,
}: {
  Stage: ComponentType<PuzzleStageProps>;
  puzzle: PuzzleData;
  log: PuzzleDemoLog;
  onReady?: (() => void) | undefined;
  onAspect?: ((aspect: number) => void) | undefined;
  onDemoSubmit?: ((answer: string) => void) | undefined;
}) {
  const events = useMemo(() => expandActions(log.actions), [log]);
  const loopMs = (events.at(-1)?.t ?? 0) + PUZZLE_DEMO_HOLD_MS;
  const boxRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLCanvasElement | null>(null);
  const [scale, setScale] = useState(0);
  // Where the content really is (demoBounds.ts): the frame hugs it. undefined: not measured yet; null: the whole stage.
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [crop, setCrop] = useState<Box | null | undefined>(undefined);
  const [loop, setLoop] = useState({ id: 0, start: 0 });
  // Whether the running loop has already fired a touch: a restart then needs a fresh stage (see the [scale] effect).
  const firedRef = useRef(false);
  const [now, setNow] = useState(() => Date.now());
  const verdictIndex = useRef(0);
  const stateKey = `intro-demo-${puzzle.type}-${loop.id}`;
  const mounted = scale > 0 && loop.id > 0;
  const playScreen = playScreenDemo(log);

  // Silent while mounted; real taps briefly lift the hush for Ready/Back.
  useEffect(() => {
    hushForDemo(true);
    const real = (e: Event) => {
      if (e.isTrusted) noteRealInput();
    };
    window.addEventListener("pointerdown", real, true);
    return () => {
      hushForDemo(false);
      window.removeEventListener("pointerdown", real, true);
    };
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const cw = crop?.w ?? log.w;
    const ch = crop?.h ?? log.h;
    const fit = () => setScale(Math.min(box.clientWidth / cw, box.clientHeight / ch));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [log.w, log.h, crop]);

  // Real input never reaches the demo's puzzle.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const block = (e: Event) => {
      if (!e.isTrusted) return;
      e.stopPropagation();
      if (e.cancelable && e.type !== "pointerdown") e.preventDefault();
    };
    for (const type of BLOCKED) el.addEventListener(type, block, true);
    return () => {
      for (const type of BLOCKED) el.removeEventListener(type, block, true);
    };
  }, [mounted]);

  useEffect(() => {
    if (!scale) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    // A re-fit (the frame hugging its content, a resize) restarts the clock. On a slow device the first touches have
    // already landed by then; replaying them from 0 onto a stage that holds them spoils the whole loop, so a restart
    // after a touch also takes a new loop id, which remounts the stage and clears its state (as the loop's own wrap does).
    setLoop((l) => ({ id: l.id === 0 ? 1 : firedRef.current ? l.id + 1 : l.id, start: Date.now() }));
    return () => window.clearInterval(id);
  }, [scale]);

  useEffect(() => {
    if (!loop.start) return;
    verdictIndex.current = 0;
    firedRef.current = false;
    let frame = 0;
    let next = 0;
    let pressed = false;
    let captured: Element | null = null;
    let pos: { x: number; y: number } | null = null;
    const trail: { x: number; y: number; at: number }[] = [];

    const client = (x: number, y: number) => {
      const r = stageRef.current!.getBoundingClientRect();
      return { cx: r.left + x * r.width, cy: r.top + y * r.height };
    };
    const fire = (ev: Extract<DemoEvent, { x: number }>) => {
      const { cx, cy } = client(ev.x, ev.y);
      const hit = document.elementFromPoint(cx, cy);
      const inside = hit && stageRef.current?.contains(hit) ? hit : null;
      const target = ev.kind === "down" ? inside : (captured ?? inside);
      if (ev.kind === "down") captured = null;
      if (!target) return;
      const proto = Element.prototype;
      const saved = [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] as const;
      proto.setPointerCapture = function (this: Element) {
        captured = this;
      };
      proto.releasePointerCapture = function () {
        captured = null;
      };
      proto.hasPointerCapture = function (this: Element) {
        return captured === this;
      };
      try {
        const init = {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: cx,
          clientY: cy,
          pointerId: POINTER_ID,
          pointerType: "touch",
          isPrimary: true,
          button: 0,
          buttons: ev.kind === "up" ? 0 : 1,
        };
        const name = ev.kind === "down" ? "pointerdown" : ev.kind === "move" ? "pointermove" : "pointerup";
        target.dispatchEvent(new PointerEvent(name, init));
        if (ev.kind === "up") {
          const clickTarget = inside ?? target;
          // A finger's click carries detail 1; without it a game reads the tap as a key press (Pipeline's left half).
          if (ev.tap !== false) clickTarget.dispatchEvent(new MouseEvent("click", { ...init, detail: 1 }));
          captured = null;
        }
      } finally {
        [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] = saved;
      }
    };
    const typeText = (text: string) => {
      const root = stageRef.current;
      if (!root) return;
      const input = root.querySelector("input, textarea") as HTMLInputElement | null;
      for (const ch of text) {
        const key = ch === "\n" ? "Enter" : ch === "\b" ? "Backspace" : ch;
        const target = input ?? root;
        target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
        if (input && key.length === 1) {
          const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set;
          setter?.call(input, input.value + key);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        } else if (input && key === "Backspace") {
          const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value")?.set;
          setter?.call(input, input.value.slice(0, -1));
          input.dispatchEvent(new Event("input", { bubbles: true }));
        } else if (input && key === "Enter") {
          input.form?.requestSubmit();
        }
        target.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
      }
    };
    const select = (option: string) => {
      const root = stageRef.current;
      if (!root) return;
      const wanted = option.trim().toLowerCase();
      const el = [...root.querySelectorAll("button, [role=button], [data-option]")].find(
        (node) => (node.textContent ?? "").trim().toLowerCase() === wanted || node.getAttribute("data-option") === option,
      ) as HTMLElement | undefined;
      el?.click();
      if (el) {
        const r = el.getBoundingClientRect();
        const s = stageRef.current!.getBoundingClientRect();
        pos = { x: (r.left + r.width / 2 - s.left) / s.width, y: (r.top + r.height / 2 - s.top) / s.height };
      }
    };

    const draw = (elapsed: number) => {
      const canvas = cursorRef.current;
      const box = boxRef.current;
      const stage = stageRef.current;
      if (!canvas || !box || !stage) return;
      const dpr = canvasRatio();
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
      if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      // Hovering finger glides to the next press before it lands.
      let shown = pos;
      if (!pressed) {
        const upcoming = events.slice(next).find((e): e is Extract<DemoEvent, { x: number }> => e.kind === "down");
        if (upcoming && upcoming.t - elapsed < APPROACH_MS) {
          const f = 1 - Math.max(0, upcoming.t - elapsed) / APPROACH_MS;
          const from = pos ?? { x: upcoming.x, y: upcoming.y + 0.08 };
          shown = { x: from.x + (upcoming.x - from.x) * f, y: from.y + (upcoming.y - from.y) * f };
        }
      }
      if (!shown) return;
      const b = box.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      // Rects are on-screen (inside any scaling around the demo); the cursor canvas
      // draws in the box's own unscaled pixels.
      const k = b.width > 0 ? w / b.width : 1;
      const px = (s.left - b.left + shown.x * s.width) * k;
      const py = (s.top - b.top + shown.y * s.height) * k;
      const at = performance.now();
      trail.push({ x: px, y: py, at });
      while (trail.length && at - trail[0]!.at > TRAIL_MS) trail.shift();
      for (let i = 0; i < trail.length - 1; i++) {
        const p = trail[i]!;
        const fade = 1 - (at - p.at) / TRAIL_MS;
        ctx.fillStyle = `rgba(255,255,255,${0.18 * fade})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6 * fade + 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(255,255,255,${pressed ? 0.55 : 0.32})`;
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, pressed ? 9 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    const tick = () => {
      const elapsed = Date.now() - loop.start;
      while (next < events.length && events[next]!.t <= elapsed) {
        const ev = events[next++]!;
        firedRef.current = true;
        try {
          if (ev.kind === "type") typeText(ev.text);
          else if (ev.kind === "select") select(ev.option);
          else {
            pos = { x: ev.x, y: ev.y };
            pressed = ev.kind !== "up";
            // A delayed frame can deliver a press and its release together. Commit
            // each selection before the next hit test in the tagged Number demos.
            if (log.frame?.attrs?.["data-number-pointer"] === "discrete" && ev.kind !== "move") {
              flushSync(() => fire(ev));
            } else {
              fire(ev);
            }
          }
        } catch (error) {
          console.error("[intro demo] action failed", error);
        }
      }
      draw(elapsed);
      if (elapsed >= loopMs) {
        clearStageState(stateKey);
        setLoop((l) => ({ id: l.id + 1, start: Date.now() }));
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loop, events, loopMs, stateKey]);

  useEffect(() => () => clearStageState(stateKey), [stateKey]);

  // Ready as the demo's Stage mounts, before that frame paints (the intro shows its still until then), so the stage is
  // visible before its first recorded touch is aimed at it. The content is measured first (demoBounds.ts): with empty
  // bands to crop, the intro's box takes the content's shape and the demo is ready two frames later, once it has
  // re-fitted; with none (or no layout to measure) it is ready at once, as before.
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  const aspectRef = useRef(onAspect);
  aspectRef.current = onAspect;
  const measured = useRef(false);
  useEffect(() => {
    if (!mounted || measured.current) return;
    measured.current = true;
    const outer = outerRef.current;
    // The game's stage lays itself out over its first frames (boards measure their container), so the content is read until
    // it holds still (two frames the same), for up to 20 frames; then the frame is settled and the demo is ready.
    let frame = 0;
    let last: Box | null = null;
    let steady = 0;
    let tries = 0;
    const settle = (bounds: Box | null) => {
      setCrop(bounds);
      if (bounds) aspectRef.current?.(bounds.w / bounds.h);
      // Two frames for the box to take its new shape and the demo to re-fit, then ready.
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => readyRef.current?.());
      });
    };
    const same = (a: Box, b: Box) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.w - b.w) < 1 && Math.abs(a.h - b.h) < 1;
    const look = () => {
      const raw = outer ? paintedBounds(outer) : null;
      tries++;
      if (raw && last && same(raw, last)) steady++;
      else steady = 0;
      last = raw;
      if (steady >= 2) return settle(usableBounds(raw, { w: log.w, h: log.h }));
      // No layout to measure (a test's DOM): ready at once, whole stage, as before.
      if (!outer || !outer.getBoundingClientRect().width) {
        setCrop(null);
        readyRef.current?.();
        return;
      }
      if (tries >= 20) return settle(null);
      frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [mounted, log.w, log.h]);

  // The stage is centred in the box on its content's centre and scaled so the content fills the box.
  const shift = crop ? `translate(${(log.w / 2 - (crop.x + crop.w / 2)) * scale}px, ${(log.h / 2 - (crop.y + crop.h / 2)) * scale}px) ` : "";

  const verdict = (fallback: DemoVerdict): Promise<DemoVerdict> => {
    const v = log.verdicts?.[verdictIndex.current++];
    return Promise.resolve(v ?? fallback);
  };

  return (
    <div
      ref={boxRef}
      className="intro-demo relative overflow-hidden rounded-lg border border-border bg-background"
      style={{ aspectRatio: crop ? `${crop.w} / ${crop.h}` : `${log.w} / ${log.h}` }}
      // A demo recorded in the game frame (PuzzleDemoLog.frame) draws its stage under the play shell's own attributes,
      // so the stage lays out as it did when the touches were recorded; older demos draw as before.
      {...(log.frame?.attrs ?? {})}
      aria-label="Demo of the puzzle being solved"
    >
      {mounted && !playScreen ? (
        <div
          ref={(el) => {
            stageRef.current = el;
            outerRef.current = el;
          }}
          aria-hidden="true"
          className={`absolute left-1/2 top-1/2 flex flex-col overflow-hidden ${(log.layout ?? 0) >= 1 ? "game-column" : ""} ${(log.layout ?? 0) >= 2 ? "game-column-centred" : ""} ${(log.layout ?? 0) >= GAME_COLUMN_LAYOUT ? "game-column-lifted" : ""}`}
          style={{
            width: log.w,
            height: log.h,
            transform: `translate(-50%, -50%) ${shift}scale(${scale})`,
            transformOrigin: "center center",
          }}
        >
          <GameColumnLayout.Provider value={(log.layout ?? 0) >= 1}>
          <GoalLineContext.Provider value={log.frame ? frameGoalLine : null}>
          <ArrowModeOverride.Provider value={log.joystick ?? false}>
          <GameKeysOff.Provider value>
            <Stage
              key={stateKey}
              stateKey={stateKey}
              puzzle={puzzle}
              phaseStartedAt={loop.start}
              roundNow={Date.now}
              now={now}
              locked={false}
              onSubmit={(answer) => onDemoSubmit?.(answer)}
              checkWord={(word) => verdict({ valid: false, points: 0, word }).then((v) => ({ ...v, points: v.points ?? 0, word: v.word ?? word }))}
              checkMoves={() => Promise.resolve(null)}
            />
          </GameKeysOff.Provider>
          </ArrowModeOverride.Provider>
          </GoalLineContext.Provider>
          </GameColumnLayout.Provider>
        </div>
      ) : null}
      {mounted && playScreen ? (
        // PhoneShell's surface, region and stage (the practice screen these demos were recorded on).
        <div
          ref={outerRef}
          aria-hidden="true"
          className="game-screen absolute left-1/2 top-1/2 flex flex-col overflow-hidden bg-background"
          data-frame-root=""
          data-category={puzzleInfo(puzzle.type).theme.accent}
          data-puzzle-surface={puzzle.type}
          data-puzzle-screen=""
          data-puzzle-play=""
          style={{
            width: log.w,
            height: log.h,
            transform: `translate(-50%, -50%) ${shift}scale(${scale})`,
            transformOrigin: "center center",
          }}
        >
          <div ref={stageRef} data-game-region="" className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            <PuzzleFrameHost on type={puzzle.type}>
            <div data-game-stage="" className="game-column game-column-centred game-column-lifted flex min-h-0 flex-1 flex-col">
              <GoalLineContext.Provider value={QUIET_GOAL_LINE}>
              <GameColumnLayout.Provider value={(log.layout ?? 0) >= 1}>
              <ArrowModeOverride.Provider value={log.joystick ?? false}>
              <GameKeysOff.Provider value>
                <Stage
                  key={stateKey}
                  stateKey={stateKey}
                  puzzle={puzzle}
                  phaseStartedAt={loop.start}
                  roundNow={Date.now}
                  now={now}
                  locked={false}
                  onSubmit={(answer) => onDemoSubmit?.(answer)}
                  checkWord={(word) => verdict({ valid: false, points: 0, word }).then((v) => ({ ...v, points: v.points ?? 0, word: v.word ?? word }))}
                  checkMoves={() => Promise.resolve(null)}
                />
              </GameKeysOff.Provider>
              </ArrowModeOverride.Provider>
              </GameColumnLayout.Provider>
              </GoalLineContext.Provider>
            </div>
            </PuzzleFrameHost>
          </div>
        </div>
      ) : null}
      <canvas ref={cursorRef} className="pointer-events-none absolute inset-0 h-full w-full" />
      <span className="pointer-events-none absolute right-1.5 top-1 font-mono text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Demo
      </span>
    </div>
  );
}
