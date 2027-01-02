import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";

import { ArrowModeOverride } from "@/components/puzzles/GridDrag";
import { usePuzzleSurfaces } from "@/components/puzzles/usePuzzleSurfaces";
import { usePuzzleRejections } from "@/components/puzzles/usePuzzleRejections";
import { GameColumnLayout } from "@/components/puzzles/gameColumn";
import { PuzzleFrameHost } from "@/components/frame/PuzzleFrame";
import { ThumbRowContext, ThumbRowHost } from "@/components/frame/ThumbRow";
import { GoalLineContext, useBoardTray } from "@/components/duel/GameFrame";
import { startDemoFeed, stopDemoFeed, demoFeedTick, DEMO_STILL_MS } from "@/lib/arcade/demoFeed";
import { TICKS_PER_SECOND, decodeInputEvents, type ArcadeGame, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { preloadGameArt } from "@/lib/arcade/gameArt.renderer";
import { setArenaAwake } from "@/lib/battery";
import { drawLights, drawThumb, thumbAt } from "@/lib/demo/marks";
import { shiftClock, type StagedClip, type StagedDemoLog } from "@/lib/demo/staged";
import { demoToPage, openDemoViewport, withDemoHits } from "@/lib/demo/viewport";
import { GameKeysOff } from "@/lib/desktop";
import { hasThumbRow } from "@/lib/gameFrame/thumbRow";
import { clockOffsetMs, serverNow, withDemoClock } from "@/lib/duel/clock";
import { clearStageState, fillStageState } from "@/lib/duel/stageState";
import type { PuzzleData } from "@/lib/duel/types";
import { hushForDemo } from "@/lib/sound";
import type { PuzzleStageProps } from "@/puzzles/types";

import { boxOf, clipEnd, partTotal, wallAt, type Box, type GuideGame, type Part } from "./lesson";

declare global {
  interface Window {
    __clock: { real: () => number; raf: (run: (t: number) => void) => number; now: () => number; rate: () => number; set: (rate: number) => void; until: (ms: number) => void };
    __treatment?: "board" | "ladder";
  }
}

const POINTER_ID = 7331;
const BLOCKED = ["pointerdown", "pointermove", "pointerup", "click", "touchstart", "touchend", "mousedown", "mouseup", "keydown", "wheel"];
const quiet = () => undefined;
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface Recorded {
  puzzle: PuzzleData;
  log: StagedDemoLog;
  notes: Record<string, unknown>;
}
export interface Loaded {
  game: GuideGame;
  rec: Recorded;
  Stage: ComponentType<PuzzleStageProps>;
  starts: Map<string, Start>;
}
interface Start {
  feed: { events: Map<number, ArcadeInputEvent>; taps: Set<number> };
  state: unknown;
  tick: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyArcade = ArcadeGame<any, any>;

/** The game's own stage and art, and an arcade game's recorded run stepped through its own sim to each clip's first tick. */
export async function loadFilm(game: GuideGame): Promise<Loaded> {
  const [rec, source] = await Promise.all([game.clips(), game.source(), preloadGameArt(game.id).catch(quiet)]);
  const starts = new Map<string, Start>();
  if (rec.log.runs && source.sim) {
    const sim = source.sim(rec.puzzle) as AnyArcade;
    for (const [index, run] of rec.log.runs.entries()) {
      const [seed, , field = ""] = run.split("|");
      const feed = { events: new Map(decodeInputEvents(field).map((e) => [e.t, e])), taps: new Set<number>() };
      const clips = rec.log.clips.filter((c) => (c.run ?? 0) === index).sort((a, b) => a.from! - b.from!);
      if (!clips.length) continue;
      let state = sim.init(Number(seed));
      let tick = 0;
      for (const clip of clips) {
        while (tick < clip.from! && !sim.isOver(state)) state = sim.step(state, feed.events.get(++tick) ?? null);
        starts.set(clip.caption, { feed, state: structuredClone(state), tick });
      }
    }
  }
  return { game, rec, Stage: source.Stage, starts };
}

const ease = (f: number) => (f <= 0 ? 0 : f >= 1 ? 1 : f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f));

/** The picture's window on the play region at `g` ms of the clip (region px): the camera's keys, eased between. */
function cameraAt(part: Part, notes: Record<string, unknown>, g: number, wall: number, clip: number): Box {
  const keys = part.cam;
  let box = boxOf(keys[0]!.on, notes);
  for (const key of keys.slice(1)) {
    const from = wallAt(part, key.at, clip);
    if (wall < from) break;
    const to = boxOf(key.on, notes);
    const k = calm() ? 1 : ease((wall - from) / (key.ms ?? 700));
    box = box.map((v, i) => v + (to[i]! - v) * k) as Box;
  }
  return box;
}

export function Film({ film, step, paused = false, again = 0, onWall, onEnd }: { film: Loaded; step: number; paused?: boolean; again?: number; onWall?: (ms: number) => void; onEnd?: () => void }) {
  const { game, rec, Stage, starts } = film;
  const { puzzle, log, notes } = rec;
  const engine = Boolean(log.runs);
  const parts = game.steps[step]!.parts;
  const boxRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const marksRef = useRef<HTMLCanvasElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const [thumbHost, setThumbHost] = useState<HTMLElement | null>(null);
  const [turn, setTurn] = useState(() => ({ id: 1, step, part: 0, again, start: Date.now() }));
  // A new step (or the same one again) is a cut to its first part.
  if (turn.step !== step || turn.again !== again) setTurn({ id: turn.id + 1, step, part: 0, again, start: Date.now() });
  const part = parts[Math.min(turn.part, parts.length - 1)]!;
  const clip = useMemo(() => {
    const whole = log.clips.find((c) => c.caption === part.clip)!;
    return { ...whole, ms: clipEnd(part, whole.ms) };
  }, [log, part]);
  const stateKey = `guide-${game.id}-${engine ? "run" : turn.id}`;
  const filled = useRef("");
  if (!engine && filled.current !== stateKey) {
    filled.current = stateKey;
    if (clip.state) {
      const by = turn.start + clockOffsetMs() - (clip.at ?? 0) - (log.epoch ?? 0);
      fillStageState(stateKey, clip.state, (v) => shiftClock(v, by));
    }
  }
  const phaseStartedAt = useMemo(() => turn.start + clockOffsetMs() - (engine ? 0 : (clip.at ?? 0)), [engine ? 0 : turn.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [now, setNow] = useState(() => Date.now());
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const calls = useRef({ onWall, onEnd });
  calls.current = { onWall, onEnd };
  const replies = useRef(0);

  useEffect(() => {
    hushForDemo(true);
    setArenaAwake(true);
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => {
      window.clearInterval(id);
      hushForDemo(false);
      setArenaAwake(false);
      stopDemoFeed();
      window.__clock.set(1);
      window.__clock.until(Infinity);
    };
  }, []);

  useBoardTray(regionRef, trayRef, !engine);
  usePuzzleSurfaces(shellRef, puzzle.type, !engine);
  usePuzzleRejections(shellRef, !engine, puzzle.type);
  // The stage inside measures itself unscaled, and no real touch reaches it.
  const holdShell = useMemo(() => {
    let close: (() => void) | null = null;
    const block = (e: Event) => {
      if (!e.isTrusted) return;
      e.stopPropagation();
    };
    return (el: HTMLDivElement | null) => {
      const last = shellRef.current;
      if (last) for (const type of BLOCKED) last.removeEventListener(type, block, true);
      close?.();
      close = null;
      shellRef.current = el;
      if (!el) return;
      for (const type of BLOCKED) el.addEventListener(type, block, true);
      close = openDemoViewport(el);
    };
  }, []);

  useEffect(() => {
    const clock = window.__clock;
    const start = starts.get(part.clip);
    if (start) startDemoFeed(start.feed, structuredClone(start.state), start.tick);
    replies.current = 0;
    const total = partTotal(part, clip.ms);
    const before = parts.slice(0, turn.part).reduce((sum, p) => sum + partTotal(p, clipEnd(p, log.clips.find((c) => c.caption === p.clip)!.ms)), 0);
    const held = { captured: null as Element | null, pressedOn: null as Element | null, down: null as { x: number; y: number } | null };
    let off = false;
    let next = 0;
    let frames = 0;
    let hold = 0;
    let holdLeft = part.holds?.[0]?.[1] ?? 0;
    let lastReal = clock.real();
    let begun = engine ? 0 : Date.now();
    let still = { tick: -1, since: 0 };
    let tail = 0;
    let scale = 1;
    let view = { x: 0, y: 0 };

    const fire = (kind: 0 | 1 | 2, x: number, y: number) => {
      const region = regionRef.current;
      if (!region) return;
      const at = { x: log.shell.x + x * log.w, y: log.shell.y + y * log.h };
      const page = demoToPage(at.x, at.y);
      // The picture is a window on the board: what it crops away is still played, so a touch there finds its target too.
      const clipped = [boxRef.current!, boxRef.current!.closest<HTMLElement>(".g-over")].filter((el) => el !== null);
      for (const el of clipped) el.style.overflow = "visible";
      const hits = document.elementsFromPoint(page.x, page.y);
      for (const el of clipped) el.style.overflow = "";
      const under = hits.find((el) => region.contains(el)) ?? null;
      const target = kind === 0 ? under : (held.captured ?? under);
      if (kind === 0) {
        held.captured = null;
        held.pressedOn = under;
        if (!under) console.warn(`[guide] ${part.clip}: a press met nothing`);
      }
      if (!target) return;
      const proto = Element.prototype;
      const saved = [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] as const;
      proto.setPointerCapture = function (this: Element) { held.captured = this; };
      proto.releasePointerCapture = function () { held.captured = null; };
      proto.hasPointerCapture = function (this: Element) { return held.captured === this; };
      try {
        const init = { bubbles: true, cancelable: true, composed: true, clientX: at.x, clientY: at.y, pointerId: POINTER_ID, pointerType: "touch", isPrimary: true, button: 0, buttons: kind === 2 ? 0 : 1 };
        withDemoHits(() => target.dispatchEvent(new PointerEvent(kind === 0 ? "pointerdown" : kind === 1 ? "pointermove" : "pointerup", init)));
        if (kind === 2) {
          let shared: Element | null = held.captured ?? under;
          while (shared && held.pressedOn && !shared.contains(held.pressedOn)) shared = shared.parentElement;
          if (shared && held.pressedOn && region.contains(shared)) withDemoHits(() => shared!.dispatchEvent(new MouseEvent("click", { ...init, detail: 1 })));
          held.captured = null;
          held.pressedOn = null;
        }
      } finally {
        [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] = saved;
      }
    };

    /** Puts the camera's window over the picture's box: always filled across and down, the asked part in the middle. */
    const frame = (want: Box) => {
      const box = boxRef.current;
      const shell = shellRef.current;
      if (!box || !shell) return;
      const W = box.clientWidth;
      const H = box.clientHeight;
      scale = Math.min(W / want[2], H / want[3]);
      const axis = (size: number, from: number, span: number, whole: number) => {
        const seen = size / scale;
        const at = from + span / 2 - seen / 2;
        return seen >= whole ? (whole - seen) / 2 : Math.max(0, Math.min(whole - seen, at));
      };
      view = { x: axis(W, want[0], want[2], log.w), y: axis(H, want[1], want[3], log.h) };
      shell.style.transform = `scale(${scale}) translate(${-log.shell.x - view.x}px, ${-log.shell.y - view.y}px)`;
    };

    const paint = (g: number, wall: number) => {
      const canvas = marksRef.current;
      const box = boxRef.current;
      if (!canvas || !box) return;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
      if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const place = (x: number, y: number) => ({ x: (x * log.w - view.x) * scale, y: (y * log.h - view.y) * scale });
      for (const mark of part.marks ?? []) {
        const t = wallAt(part, mark.at, clip.ms);
        const ms = mark.ms ?? total - t;
        if (wall < t || wall > t + ms) continue;
        if (mark.kind === "way") {
          // Where the ball goes, drawn from the sim's own path: dashes running out from the paddle.
          const way = notes[mark.on[0] as string] as [number, number][];
          const k = calm() ? 1 : Math.min(1, (wall - t) / 700);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, (t + ms - wall) / 200));
          ctx.setLineDash([2, 9]);
          ctx.lineCap = "round";
          for (const [style, width] of [["rgba(6,8,15,0.8)", 7], ["#ffffff", 4]] as const) {
            ctx.beginPath();
            for (const [i, [x, y]] of way.slice(0, Math.max(2, Math.round(way.length * k))).entries()) {
              const at = place(x / log.w, y / log.h);
              if (i) ctx.lineTo(at.x, at.y);
              else ctx.moveTo(at.x, at.y);
            }
            ctx.strokeStyle = style;
            ctx.lineWidth = width;
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }
        const boxes = mark.on.map((on) => boxOf(on, notes));
        if (mark.kind !== "say") drawLights(ctx, [{ kind: mark.kind === "dim" ? "dim" : mark.kind === "area" ? "glow" : "ring", t, ms, at: boxes.map(([x, y, bw, bh]) => [x / log.w, y / log.h, bw / log.w, bh / log.h]), ...(mark.round ? { round: true } : {}) } as never], wall, place, { w, h });
        if (mark.say) label(ctx, mark.say, boxes[0]!, mark.side ?? "above", Math.min(1, (wall - t) / 180, (t + ms - wall) / 180), (x, y) => place(x / log.w, y / log.h), w, h);
      }
      drawThumb(ctx, thumbAt(clip.touches, g), place);
      if (clip.second) drawThumb(ctx, thumbAt(clip.second, g), place);
    };

    const loop = () => {
      if (off) return;
      const real = clock.real();
      const dt = Math.min(100, real - lastReal);
      lastReal = real;
      const shell = shellRef.current;
      if (shell && !engine && frames === 0) {
        // A fresh board opens settled: nothing still popping in, and its clock starts when it is really up.
        for (const a of shell.getAnimations?.({ subtree: true }) ?? []) {
          try { a.finish(); } catch { /* an endless one runs on */ }
        }
        begun = Date.now();
      }
      // A board that keeps nothing (Common Ground) is played up to the clip at once, its clock told when each touch was.
      if (shell && !engine && clip.pre && frames === 2) {
        const from = begun - (clip.at ?? 0) + clockOffsetMs();
        for (const [i, [kind, x, y]] of clip.pre.entries()) withDemoClock(from + ((clip.at ?? 0) * (i + 1)) / (clip.pre.length + 1), () => flushSync(() => fire(kind, x, y)));
        begun = Date.now();
      }
      const tick = demoFeedTick();
      if (tick !== null && tick !== still.tick) still = { tick, since: Date.now() };
      const past = Date.now() - still.since;
      let g = start ? (tick === null ? 0 : ((tick - clip.from!) * 1000) / TICKS_PER_SECOND + (past > DEMO_STILL_MS ? past : 0)) : Date.now() - begun;
      const ready = !start || tick !== null;
      const due = part.holds?.[hold];
      // (A tick or two of slack: the sim steps in whole ticks.)
      // Until the game has taken its first tick, a slow first frame (a model loading) may not run it on unseen.
      clock.until(!ready ? clock.now() + 50 : g < (due?.[0] ?? clip.ms) ? clock.now() + Math.max(0, (due?.[0] ?? clip.ms) - g) + 34 : Infinity);
      let wall: number;
      if (due && ready && g >= due[0]) {
        g = Math.max(g, due[0]);
        clock.set(0);
        if (!pausedRef.current) holdLeft -= dt;
        wall = wallAt(part, due[0], clip.ms) + due[1] - Math.max(0, holdLeft);
        if (holdLeft <= 0) {
          hold++;
          holdLeft = part.holds?.[hold]?.[1] ?? 0;
        }
      } else {
        clock.set(!ready ? 1 : pausedRef.current ? 0 : (part.rate ?? []).reduce((r, [at, v]) => (g >= at ? v : r), 1));
        wall = wallAt(part, g, clip.ms) + (part.holds ?? []).slice(0, hold).filter(([at]) => at >= g).reduce((s, [, ms]) => s + ms, 0);
      }
      if (g >= clip.ms && !pausedRef.current && !due) {
        tail += dt;
        if (!engine || tail > 50) clock.set(engine ? 0 : 1);
        wall = total - (part.tail ?? 0) + Math.min(tail, part.tail ?? 0);
      }
      // (A touch must land on a board that is framed as it will be drawn.)
      frame(cameraAt(part, notes, g, wall, clip.ms));
      while (next < clip.touches.length && clip.touches[next]![1] <= clip.ms && clip.touches[next]![1] <= g) {
        const [kind, ms, x, y] = clip.touches[next++]!;
        const touch = () => (start ? fire(kind, x, y) : withDemoClock(begun + ms + clockOffsetMs(), () => fire(kind, x, y)));
        held.down = kind === 2 ? null : { x, y };
        if (kind === 1) touch();
        else flushSync(touch);
      }
      paint(g, wall);
      if (veilRef.current) veilRef.current.style.opacity = String(Math.max(0, 1 - Math.max(0, frames - 2) / 12));
      if (ready) frames++;
      calls.current.onWall?.(before + Math.min(wall, total));
      boxRef.current?.setAttribute("data-at", `${turn.step}.${turn.part}:${Math.round(wall)}/${Math.round(total)}`);
      if (g >= clip.ms && tail >= (part.tail ?? 0) && hold >= (part.holds?.length ?? 0) && !pausedRef.current) {
        if (held.down) flushSync(() => fire(2, held.down!.x, held.down!.y));
        held.down = null;
        if (!engine) clearStageState(stateKey);
        if (turn.part < parts.length - 1) {
          off = true;
          setTurn((t) => ({ ...t, id: t.id + 1, part: t.part + 1, start: Date.now() }));
        } else {
          off = true;
          calls.current.onEnd?.();
        }
        return;
      }
      clock.raf(loop);
    };
    clock.raf(loop);
    return () => {
      off = true;
      if (held.down) {
        const at = held.down;
        try { fire(2, at.x, at.y); } catch { /* the stage has gone */ }
      }
    };
  }, [turn.id, film]); // eslint-disable-line react-hooks/exhaustive-deps

  const thumbRow = hasThumbRow(puzzle.type);
  return (
    <div ref={boxRef} className="g-film" role="img" aria-label={`${game.name}: ${game.steps[step]!.title}`}>
      <div ref={holdShell} aria-hidden="true" className="game-screen g-shell bg-background text-start" {...(log.frame?.attrs ?? {})} style={{ width: log.shell.w, height: log.shell.h }}>
        <div className="screen-background"><div className="screen-drift" /></div>
        <div data-shell-column="game" data-game-column="" className="relative z-[1] flex h-full min-h-0 w-full flex-col justify-start overflow-hidden" style={{ padding: log.shell.pad.map((v) => `${v}px`).join(" ") }}>
          <div data-round-layout data-frame={engine ? "arcade" : "puzzle"} className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0" style={{ height: log.shell.head }} />
            <div ref={regionRef} data-game-region className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
              {engine ? null : <div ref={trayRef} data-game-tray aria-hidden="true" className="game-tray" />}
              <PuzzleFrameHost on={!engine} type={puzzle.type}>
                <div data-game-stage className="game-column game-column-centred game-column-lifted flex min-h-0 flex-1 flex-col">
                  <GoalLineContext.Provider value={engine ? null : quiet}>
                    <GameColumnLayout.Provider value>
                      <ArrowModeOverride.Provider value={false}>
                        <GameKeysOff.Provider value>
                          <ThumbRowContext.Provider value={thumbRow ? thumbHost : null}>
                            <Stage
                              key={stateKey}
                              stateKey={stateKey}
                              puzzle={puzzle}
                              phaseStartedAt={phaseStartedAt}
                              roundNow={serverNow}
                              now={now + clockOffsetMs()}
                              locked={false}
                              onSubmit={quiet}
                              checkWord={() => Promise.resolve({ valid: false, points: 0, word: "" } as never)}
                              checkMoves={() => Promise.resolve(JSON.parse(clip.moves?.[replies.current++] ?? "null") as never)}
                            />
                          </ThumbRowContext.Provider>
                        </GameKeysOff.Provider>
                      </ArrowModeOverride.Provider>
                    </GameColumnLayout.Provider>
                  </GoalLineContext.Provider>
                  {thumbRow ? <ThumbRowHost setNode={setThumbHost} /> : null}
                </div>
              </PuzzleFrameHost>
            </div>
          </div>
        </div>
      </div>
      <canvas ref={marksRef} className="g-marks" />
      <div ref={veilRef} className="g-veil" />
    </div>
  );
}

/** A few words beside what they name, on a dark plate, kept inside the picture. */
function label(ctx: CanvasRenderingContext2D, text: string, box: Box, side: "above" | "below" | "left" | "right", alpha: number, place: (x: number, y: number) => { x: number; y: number }, w: number, h: number): void {
  const a = place(box[0], box[1]);
  const b = place(box[0] + box[2], box[1] + box[3]);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = "700 15px Archivo, system-ui, sans-serif";
  const lines = text.split("\n");
  const tw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 18;
  const th = lines.length * 19 + 9;
  const mid = (a.x + b.x) / 2;
  const x = side === "left" ? a.x - tw - 10 : side === "right" ? b.x + 10 : mid - tw / 2;
  const y = side === "above" ? a.y - th - 10 : side === "below" ? b.y + 10 : (a.y + b.y) / 2 - th / 2;
  const px = Math.max(6, Math.min(w - tw - 6, x));
  const py = Math.max(6, Math.min(h - th - 6, y));
  ctx.beginPath();
  ctx.roundRect(px, py, tw, th, 8);
  ctx.fillStyle = "rgba(6,8,15,0.9)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  lines.forEach((l, i) => ctx.fillText(l, px + tw / 2, py + 5 + 19 * (i + 0.5)));
  ctx.restore();
}
