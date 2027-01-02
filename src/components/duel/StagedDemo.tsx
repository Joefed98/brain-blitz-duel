import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { ArrowModeOverride } from "@/components/puzzles/GridDrag";
import { usePuzzleRejections } from "@/components/puzzles/usePuzzleRejections";
import { usePuzzleSurfaces } from "@/components/puzzles/usePuzzleSurfaces";
import { GameColumnLayout } from "@/components/puzzles/gameColumn";
import { PuzzleFrameHost } from "@/components/frame/PuzzleFrame";
import { startDemoFeed, stopDemoFeed, demoFeedTick, DEMO_STILL_MS } from "@/lib/arcade/demoFeed";
import { TICKS_PER_SECOND, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { preloadGameArt } from "@/lib/arcade/gameArt.renderer";
import { canvasRatio, setArenaAwake } from "@/lib/battery";
import { drawLights, drawThumb, thumbAt } from "@/lib/demo/marks";
import { STAGED_LOOP_GAP_MS, isStagedDemo, shiftClock, type StagedClip, type StagedDemoLog } from "@/lib/demo/staged";
import { demoToPage, openDemoViewport, withDemoHits } from "@/lib/demo/viewport";
import { GameKeysOff } from "@/lib/desktop";
import { hasThumbRow } from "@/lib/gameFrame/thumbRow";
import { puzzleDef, usesArcadeClock } from "@/lib/duel/catalogue";
import { clockOffsetMs, serverNow, withDemoClock } from "@/lib/duel/clock";
import { useGameDef } from "@/lib/duel/gameLoader";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { preloadGameData } from "@/lib/duel/gamePreload";
import type { DemoVerdict } from "@/lib/duel/puzzleDemo";
import { clearStageState, fillStageState } from "@/lib/duel/stageState";
import { getIntroDemoFn } from "@/lib/duel/introDemo.functions";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { hushForDemo, noteRealInput } from "@/lib/sound";
import type { PuzzleStageProps } from "@/puzzles/types";
import { GoalLineContext, useBoardTray } from "./GameFrame";
import { ThumbRowContext, ThumbRowHost } from "@/components/frame/ThumbRow";

const POINTER_ID = 7331;
const BLOCKED = ["pointerdown", "pointermove", "pointerup", "click", "touchstart", "touchend", "mousedown", "mouseup", "keydown", "wheel"];
/** The slice of each frame spent stepping ahead to the clips' first moments (ms). */
const STEP_SLICE_MS = 6;
const quietGoalLine = () => undefined;

export interface StagedDemoRow {
  puzzle: PuzzleData;
  log: StagedDemoLog;
}

/** The saved staged demo for this type, or null (then the older demo or the still shows). */
export function useStagedDemo(type: PuzzleType): StagedDemoRow | null {
  const fetchDemo = useServerFn(getIntroDemoFn);
  const { data: demo } = useQuery({ queryKey: ["intro-demo", type], queryFn: () => fetchDemo({ data: { type } }), staleTime: 5 * 60_000 });
  return useMemo(() => (demo && demo.puzzle?.type === type && isStagedDemo(demo.input_log) ? { puzzle: demo.puzzle, log: demo.input_log } : null), [demo, type]);
}

/** The staged demo's width / height: what its content fills (`crop`), or the whole play region. */
export const stagedAspect = (log: StagedDemoLog): number => (log.crop ? log.crop.w / log.crop.h : log.w / log.h);

/**
 * A staged intro demo (src/lib/demo/staged.ts): the game's real play screen, laid out at the size it was recorded at and
 * scaled into the intro's box, playing its clips in turn, with the thumb drawn over it. Silent; real input never reaches it.
 */
export function StagedDemo({ demo, onReady, onCaption }: { demo: StagedDemoRow; onReady?: () => void; onCaption?: (caption: string) => void }) {
  const definition = useGameDef(demo.puzzle.type);
  const starts = useClipStarts(demo);
  return definition && starts ? <Player Stage={definition.Stage} demo={demo} starts={starts} onReady={onReady} onCaption={onCaption} /> : null;
}

/**
 * The kept board reply for what the stage sent: the clip's next one. Word Thief also asks on each letter's beat, which
 * falls between its words by a hair either way, so it is answered by how many words were sent (the last kept such reply:
 * its board, and the most letters; the stage shows only those its clock has reached).
 */
export function boardFor(log: StagedDemoLog, clip: StagedDemoLog["clips"][number], sent: string, used: { moves: number }): string | undefined {
  if (!sent.startsWith("wt1:")) return clip.moves?.[used.moves++];
  const words = sent.slice(4).split(",").filter(Boolean).length;
  return log.clips.flatMap((c) => c.moves ?? []).filter((m) => (JSON.parse(m) as { verdicts?: unknown[] }).verdicts?.length === words).at(-1);
}

/**
 * The server's recorded reply to a word: this clip's next one for that word, else any clip's (a stage that keeps no
 * replies asks again about the words on its board after a cut), else this clip's next (a path's word is not its own).
 */
export function replyFor(log: StagedDemoLog, clip: StagedDemoLog["clips"][number], word: string, used: { words: number }): DemoVerdict | undefined {
  const same = (v: DemoVerdict) => Boolean(word) && v.word?.toLowerCase() === word.toLowerCase();
  const list = clip.verdicts ?? [];
  const next = list.findIndex((v, i) => i >= used.words && same(v));
  if (next >= 0) {
    used.words = next + 1;
    return list[next];
  }
  return list.find(same) ?? log.clips.flatMap((c) => c.verdicts ?? []).find(same) ?? list[used.words++];
}

type Feed = { events: Map<number, ArcadeInputEvent>; taps: Set<number> };
/** One per clip: what its stage starts from. Null for a puzzle's clip (its own kept inputs). */
type ClipStart = { feed: Feed; state: unknown; tick: number } | null;

/** Steps each recorded run through the game's own sim to its clips' first ticks, a slice a frame. */
function useClipStarts(demo: StagedDemoRow): ClipStart[] | null {
  const [starts, setStarts] = useState<ClipStart[] | null>(null);
  useEffect(() => {
    let off = false;
    const { puzzle, log } = demo;
    if (!log.runs) {
      setStarts(log.clips.map(() => null));
      return;
    }
    const runs = log.runs;
    void (async () => {
      const [{ makeStepper, parseRun }, { decodeInputEvents }] = await Promise.all([import("@/lib/replay/steppers"), import("@/lib/arcade/engine"), preloadGameArt(puzzle.type), preloadGameData(puzzle.type)]);
      const out: ClipStart[] = log.clips.map(() => null);
      let sliceEnds = performance.now() + STEP_SLICE_MS;
      for (const [index, run] of runs.entries()) {
        const stepper = makeStepper(puzzle, run);
        if (!stepper) throw new Error(`no replay for ${puzzle.type}`);
        const field = parseRun(run).inputField;
        // A tap game's log is its ticks alone; every other game's events carry a kind and their values.
        const tapLog = !field.includes(":");
        const feed: Feed = {
          events: new Map(tapLog ? [] : decodeInputEvents(field).map((e) => [e.t, e])),
          taps: new Set(tapLog ? field.split(",").filter(Boolean).map(Number) : []),
        };
        const wanted = log.clips.map((clip, i) => ({ i, from: clip.from ?? 0, run: clip.run ?? 0 })).filter((c) => c.run === index).sort((a, b) => a.from - b.from);
        let state = stepper.init();
        let tick = 0;
        for (const clip of wanted) {
          while (tick < clip.from && !stepper.isOver(state)) {
            state = stepper.step(state, ++tick);
            if (performance.now() > sliceEnds) {
              await new Promise(requestAnimationFrame);
              if (off) return;
              sliceEnds = performance.now() + STEP_SLICE_MS;
            }
          }
          out[clip.i] = { feed, state: structuredClone(state), tick };
        }
      }
      if (!off) setStarts(out);
    })().catch((error) => console.error("[intro demo] could not step its run", error));
    return () => {
      off = true;
    };
  }, [demo]);
  return starts;
}

function Player({ Stage, demo, starts, onReady, onCaption }: { Stage: ComponentType<PuzzleStageProps>; demo: StagedDemoRow; starts: ClipStart[]; onReady?: (() => void) | undefined; onCaption?: ((caption: string) => void) | undefined }) {
  const { puzzle, log } = demo;
  const arcade = usesArcadeClock(puzzle.type);
  const engine = Boolean(log.runs);
  const crop = log.crop ?? { x: 0, y: 0, w: log.w, h: log.h };
  const boxRef = useRef<HTMLDivElement | null>(null);
  const screenRef = useRef<HTMLDivElement | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const marksRef = useRef<HTMLCanvasElement | null>(null);
  const [scale, setScale] = useState(0);
  const [thumbHost, setThumbHost] = useState<HTMLElement | null>(null);
  // Which showing of which clip (`id` grows for good). An arcade game's stage stays up and is cut in place; a puzzle's
  // is mounted afresh on the clip's own board.
  const [turn, setTurn] = useState(() => ({ id: 1, clip: 0, start: Date.now(), mount: 1 }));
  const [now, setNow] = useState(() => Date.now());
  const clip = log.clips[turn.clip]!;
  const stateKey = `intro-demo-staged-${puzzle.type}-${engine ? "run" : turn.mount}`;
  const filled = useRef("");
  if (!engine && filled.current !== stateKey) {
    filled.current = stateKey;
    if (clip.state) {
      const by = turn.start + clockOffsetMs() - (clip.at ?? 0) - (log.epoch ?? 0);
      fillStageState(stateKey, clip.state, (v) => shiftClock(v, by));
    }
  }
  // The stage reads a round's clock (serverNow), as in a room: a phone whose own clock is out shows the same demo.
  // A mount that drew late starts its round that much later (`slip`), or its board would run ahead of the thumb.
  const [slip, setSlip] = useState({ mount: 0, ms: 0 });
  const mountedAt = useMemo(() => turn.start + clockOffsetMs() - (engine ? 0 : (clip.at ?? 0)), [engine ? 0 : turn.mount]); // eslint-disable-line react-hooks/exhaustive-deps
  const phaseStartedAt = mountedAt + (slip.mount === turn.mount ? slip.ms : 0);
  const replies = useRef({ words: 0, moves: 0 });
  // The recorded finger, kept across clips that follow straight on.
  const finger = useRef<{ captured: Element | null; pressedOn: Element | null; down: { x: number; y: number } | null }>({ captured: null, pressedOn: null, down: null });
  const begun = useRef(false);
  const callbacks = useRef({ onReady, onCaption });
  const told = useRef(false);
  callbacks.current = { onReady, onCaption };

  useEffect(() => {
    hushForDemo(true);
    if (arcade) setArenaAwake(true);
    const real = (e: Event) => {
      if (e.isTrusted) noteRealInput();
    };
    window.addEventListener("pointerdown", real, true);
    return () => {
      hushForDemo(false);
      if (arcade) setArenaAwake(false);
      stopDemoFeed();
      window.removeEventListener("pointerdown", real, true);
    };
  }, [arcade]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => setScale(box.clientWidth / crop.w);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    return () => watch.disconnect();
  }, [crop.w]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, []);

  const shown = scale > 0;
  // What the play screen adds round a puzzle's stage (PhoneShell): the tray, the cells' and buttons' surfaces, the wrong shake.
  const puzzleSurface = shown && !arcade && puzzleDef(puzzle.type).category !== "arcade";
  useBoardTray(regionRef, trayRef, shown && !arcade);
  usePuzzleSurfaces(screenRef, puzzle.type, puzzleSurface);
  usePuzzleRejections(screenRef, puzzleSurface, puzzle.type);
  // The stage inside measures itself unscaled, from before it first lays itself out (viewport.ts); real input stays out.
  const holdScreen = useMemo(() => {
    let close: (() => void) | null = null;
    const block = (e: Event) => {
      if (!e.isTrusted) return;
      e.stopPropagation();
      if (e.cancelable && e.type !== "pointerdown") e.preventDefault();
    };
    return (el: HTMLDivElement | null) => {
      const last = screenRef.current;
      if (last) for (const type of BLOCKED) last.removeEventListener(type, block, true);
      close?.();
      close = null;
      screenRef.current = el;
      if (!el) return;
      for (const type of BLOCKED) el.addEventListener(type, block, true);
      close = openDemoViewport(el);
    };
  }, []);

  useEffect(() => {
    if (!shown) return;
    const current: StagedClip = log.clips[turn.clip]!;
    const start = starts[turn.clip];
    if (start && !(current.on && turn.id > 1)) startDemoFeed(start.feed, structuredClone(start.state), start.tick);
    replies.current = { words: 0, moves: 0 };
    callbacks.current.onCaption?.(current.caption);
    let frame = 0;
    let frames = 0;
    let next = 0;
    const held = finger.current;
    const last = turn.clip === log.clips.length - 1;

    const fire = (kind: 0 | 1 | 2, x: number, y: number) => {
      const region = regionRef.current;
      if (!region) return;
      const at = { x: log.shell.x + x * log.w, y: log.shell.y + y * log.h };
      const page = demoToPage(at.x, at.y);
      // The topmost of the stage's own: the intro's still picture lies over the demo until it is ready.
      const hits = document.elementsFromPoint(page.x, page.y);
      const hit = hits[0];
      const under = hits.find((el) => region.contains(el)) ?? null;
      const target = kind === 0 ? under : (held.captured ?? under);
      if (kind === 0) {
        held.captured = null;
        held.pressedOn = under;
        // A press that met nothing: for the watcher (scripts/staged-demos-watch.ts), which reports it.
        if (!under) boxRef.current?.setAttribute("data-staged-missed", `${boxRef.current.getAttribute("data-staged-missed") ?? ""} ${turn.id}:${turn.clip}:${hit ? `${hit.tagName}.${hit.getAttribute("class") ?? ""}`.slice(0, 60).replace(/ /g, "_") : "off-page"}`);
      }
      if (!target) return;
      const proto = Element.prototype;
      const saved = [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] as const;
      proto.setPointerCapture = function (this: Element) {
        held.captured = this;
      };
      proto.releasePointerCapture = function () {
        held.captured = null;
      };
      proto.hasPointerCapture = function (this: Element) {
        return held.captured === this;
      };
      try {
        const init = { bubbles: true, cancelable: true, composed: true, clientX: at.x, clientY: at.y, pointerId: POINTER_ID, pointerType: "touch", isPrimary: true, button: 0, buttons: kind === 2 ? 0 : 1 };
        withDemoHits(() => target.dispatchEvent(new PointerEvent(kind === 0 ? "pointerdown" : kind === 1 ? "pointermove" : "pointerup", init)));
        if (kind === 2) {
          // A browser's own click: on what the press and the release share. detail 1: a finger's, not a key's.
          let shared: Element | null = held.captured ?? under;
          const pressedOn = held.pressedOn;
          while (shared && pressedOn && !shared.contains(pressedOn)) shared = shared.parentElement;
          if (shared && pressedOn && region.contains(shared)) withDemoHits(() => shared!.dispatchEvent(new MouseEvent("click", { ...init, detail: 1 })));
          held.captured = null;
          held.pressedOn = null;
        }
      } finally {
        [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] = saved;
      }
    };

    const paint = (elapsed: number) => {
      const canvas = marksRef.current;
      const box = boxRef.current;
      if (!canvas || !box) return;
      const ratio = canvasRatio();
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
      if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const place = (x: number, y: number) => ({ x: (x * log.w - crop.x) * scale, y: (y * log.h - crop.y) * scale });
      drawLights(ctx, current.lights ?? [], elapsed, place, { w, h });
      drawThumb(ctx, thumbAt(current.touches, elapsed), place);
      if (current.second) drawThumb(ctx, thumbAt(current.second, elapsed), place);
    };

    // A puzzle's fresh mount: the board as the clip opens, with nothing still popping in.
    const settle = () => {
      for (const [kind, x, y] of current.pre ?? []) {
        try {
          flushSync(() => fire(kind, x, y));
        } catch (error) {
          console.error("[intro demo] touch failed", error);
        }
      }
      for (const a of screenRef.current?.getAnimations?.({ subtree: true }) ?? []) {
        try {
          a.finish();
        } catch {
          // An endless one (a pulse) runs on.
        }
      }
    };
    const fresh = !engine && !current.on;
    // Earlier touches played again on a stage that keeps nothing wait for it to have measured itself.
    const settleAt = current.pre && !current.state ? 2 : 0;

    let still = { tick: -1, since: 0 };
    // How long a cut's fresh stage took to draw itself: its touches wait for it.
    let late = 0;
    const loop = () => {
      // The first showing's clock starts when its screen is really up, or a slow load would swallow the first touches.
      if (!start && !begun.current) {
        begun.current = true;
        if (Date.now() - turn.start > 60) {
          clearStageState(stateKey);
          setTurn((t) => ({ ...t, start: Date.now(), mount: t.mount + 1 }));
          return;
        }
      }
      if (fresh && frames === settleAt) {
        late = Math.max(0, Date.now() - turn.start - 60);
        // (A stage that keeps its play under its round's start time, as Triads does, stays where it is.)
        if (late > 0 && !Object.keys(current.state ?? {}).some((name) => /\d{13}/.test(name))) flushSync(() => setSlip({ mount: turn.mount, ms: late }));
        settle();
      }
      const tick = demoFeedTick();
      // An arcade clip runs on its sim's own clock (a slow phone's demo plays slower, never out of step with its thumb).
      // Once its round is over the sim stands still, and the clip's last moments run on the wall's.
      if (tick !== null && tick !== still.tick) still = { tick, since: Date.now() };
      const past = Date.now() - still.since;
      const elapsed = start ? (tick === null ? 0 : ((tick - (current.from ?? start.tick)) * 1000) / TICKS_PER_SECOND + (past > DEMO_STILL_MS ? past : 0)) : Date.now() - turn.start - late;
      while (next < current.touches.length && current.touches[next]![1] <= elapsed) {
        const [kind, ms, x, y] = current.touches[next++]!;
        // A puzzle's touch counts at its recorded moment, not at this frame's.
        const touch = () => (start ? fire(kind, x, y) : withDemoClock(turn.start + late + ms + clockOffsetMs(), () => fire(kind, x, y)));
        held.down = kind === 2 ? null : { x, y };
        try {
          // Each press and release is committed before the next is aimed, however late its frame.
          if (kind === 1) touch();
          else flushSync(touch);
        } catch (error) {
          console.error("[intro demo] touch failed", error);
        }
      }
      paint(elapsed);
      // Where the demo is, for the tools that watch it (scripts/staged-demos-watch.ts).
      boxRef.current?.setAttribute("data-staged-at", `${turn.id}:${turn.clip}:${Math.round(elapsed)}`);
      frames++;
      // A device too slow for four frames in the first clip shows the demo from the second.
      if (!told.current && (frames >= 4 || turn.id > 1)) {
        told.current = true;
        callbacks.current.onReady?.();
      }
      const wall = Date.now() - turn.start;
      if (elapsed >= current.ms + (last ? STAGED_LOOP_GAP_MS : 0) || wall > current.ms * 3 + 4000) {
        const follows = !last && log.clips[turn.clip + 1]!.on === 1;
        if (!follows) {
          // A clip cut while the thumb is down (a long drag's best part): lift it, so nothing stays held into the next.
          const at = held.down;
          if (at) flushSync(() => fire(2, at.x, at.y));
          held.down = null;
          if (!engine) clearStageState(stateKey);
        }
        setTurn((t) => ({ id: t.id + 1, clip: last ? 0 : t.clip + 1, start: follows ? t.start + late + current.ms : Date.now(), mount: follows ? t.mount : t.mount + 1 }));
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [turn, shown]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearStageState(stateKey), [stateKey]);

  const stage = (
    <Stage
      key={stateKey}
      stateKey={stateKey}
      puzzle={puzzle}
      phaseStartedAt={phaseStartedAt}
      roundNow={serverNow}
      now={now + clockOffsetMs()}
      locked={false}
      onSubmit={() => undefined}
      checkWord={(word) => {
        const v = replyFor(log, clip, word, replies.current);
        return Promise.resolve({ ...(v ?? { valid: false }), points: v?.points ?? 0, word: v?.word ?? word });
      }}
      checkMoves={(sent) => Promise.resolve(JSON.parse(boardFor(log, clip, sent, replies.current) ?? "null") as never)}
    />
  );
  const thumbRow = hasThumbRow(puzzle.type);
  return (
    <div ref={boxRef} className="intro-demo relative h-full w-full overflow-hidden rounded-lg border border-border bg-background" role="img" aria-label={`${gameDisplayName(puzzle.type)} demo`}>
      {shown ? (
        // The practice screen's own surface, region and stage (PhoneShell), the size it was recorded at.
        <div
          ref={holdScreen}
          aria-hidden="true"
          className="game-screen absolute left-0 top-0 flex text-start flex-col overflow-hidden bg-background"
          {...(log.frame?.attrs ?? {})}
          style={{ width: log.shell.w, height: log.shell.h, transform: `scale(${scale}) translate(${-log.shell.x - crop.x}px, ${-log.shell.y - crop.y}px)`, transformOrigin: "0 0" }}
        >
          <div className="screen-background">
            <div className="screen-drift" />
          </div>
          <div data-shell-column="game" data-game-column="" className="relative z-[1] flex h-full min-h-0 w-full flex-col justify-start overflow-hidden" style={{ padding: log.shell.pad.map((v) => `${v}px`).join(" ") }}>
          <div data-round-layout data-frame={arcade ? "arcade" : "puzzle"} className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0" style={{ height: log.shell.head }} />
          <div ref={regionRef} data-game-region className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {arcade ? null : <div ref={trayRef} data-game-tray aria-hidden="true" className="game-tray" />}
            <PuzzleFrameHost on={!arcade} type={puzzle.type}>
              <div data-game-stage className="game-column game-column-centred game-column-lifted flex min-h-0 flex-1 flex-col">
                <GoalLineContext.Provider value={arcade ? null : quietGoalLine}>
                  <GameColumnLayout.Provider value>
                    <ArrowModeOverride.Provider value={false}>
                      <GameKeysOff.Provider value>
                        <ThumbRowContext.Provider value={thumbRow ? thumbHost : null}>{stage}</ThumbRowContext.Provider>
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
      ) : null}
      <canvas ref={marksRef} data-demo-marks="" className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
