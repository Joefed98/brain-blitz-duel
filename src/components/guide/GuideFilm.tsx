import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";

import { PuzzleFrameHost } from "@/components/frame/PuzzleFrame";
import { ThumbRowContext, ThumbRowHost } from "@/components/frame/ThumbRow";
import { boardFor, replyFor } from "@/components/duel/StagedDemo";
import { GoalLineContext, useBoardTray } from "@/components/duel/GameFrame";
import { ArrowModeOverride } from "@/components/puzzles/GridDrag";
import { GameColumnLayout } from "@/components/puzzles/gameColumn";
import { usePuzzleRejections } from "@/components/puzzles/usePuzzleRejections";
import { usePuzzleSurfaces } from "@/components/puzzles/usePuzzleSurfaces";
import { DEMO_STILL_MS, demoFeedTick, startDemoFeed, stopDemoFeed } from "@/lib/arcade/demoFeed";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { canvasRatio, setArenaAwake } from "@/lib/battery";
import { drawThumb, thumbAt, type Thumb } from "@/lib/demo/marks";
import { keyedByStart, shiftClock, type StagedClip } from "@/lib/demo/staged";
import { demoToPage, openDemoViewport, withDemoHits } from "@/lib/demo/viewport";
import { GameKeysOff } from "@/lib/desktop";
import { puzzleDef, usesArcadeClock } from "@/lib/duel/catalogue";
import { clockOffsetMs, serverNow, withDemoClock } from "@/lib/duel/clock";
import { gameDisplayName } from "@/lib/duel/gameNames";
import { captureStageState, clearStageState, fillStageState } from "@/lib/duel/stageState";
import { hasThumbRow } from "@/lib/gameFrame/thumbRow";
import { GuideClock } from "@/lib/guides/clock";
import { clipOf, lookOver, partEnd, partMs, stillOf, wallAt, type Guide, type GuideBox, type GuideLook, type GuidePart } from "@/lib/guides/types";
import { hushForDemo, noteRealInput } from "@/lib/sound";
import type { PuzzleStageProps } from "@/puzzles/types";
import { ghostOf } from "./ghost";
import { drawMarks } from "./marks";
import { partKey, type Start } from "./starts";

const POINTER_ID = 7331;
const BLOCKED = ["pointerdown", "pointermove", "pointerup", "click", "touchstart", "touchend", "mousedown", "mouseup", "keydown", "wheel"];
const quiet = () => undefined;

/** One clip melts into the next over this long, and the camera goes from the one's place to the other's. */
const MELT_MS = 340;
const GLIDE_MS = 480;
/** A run is carried forward to the next step's moment in about this long, this many times quicker at most. */
const FORWARD_MS = 480;
const FORWARD_MAX = 11;
/** Further ahead than this and it is a dissolve instead (sim ticks). */
const FORWARD_TICKS = 420;
/** Or on a phone whose frames come too slowly to get there in this long. */
const FORWARD_LONGEST_MS = 900;

/** A 3D game's own view is waited for this long at most (its flat one is drawn until then): the film opens on the real one. */
const VIEW_WAIT_MS = 2200;
const viewUp = (shell: HTMLElement | null): boolean => [...(shell?.querySelectorAll<HTMLElement>("canvas[data-three-view]") ?? [])].every((el) => el.style.visibility !== "hidden");

/** What the film is asked to show. `hold`: its first picture only, standing still (under the score). */
export interface FilmCue {
  step: number;
  /** Grows each time the same step is to be shown again. */
  replay: number;
  hold: boolean;
}

type Via = "cut" | "on" | "run";
interface Turn {
  id: number;
  step: number;
  part: number;
  start: number;
  mount: number;
  via: Via;
}
type View = GuideLook;

/** The part a step opens on: its first, or under Reduce Motion the one its still is of. */
const opensOn = (guide: Guide, step: number, calm: boolean): number => (calm && guide.steps[step]!.parts.length ? stillOf(guide, guide.steps[step]!)[0] : 0);

const ease = (f: number) => (f <= 0 ? 0 : f >= 1 ? 1 : f < 0.5 ? 4 * f * f * f : 1 - (-2 * f + 2) ** 3 / 2);
const mix = (a: View, b: View, f: number): View => ({ k: a.k * (b.k / a.k) ** f, x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f });

/** What the camera looks at, `wall` ms into a part: its keys, eased between. */
function lookingAt(guide: Guide, part: GuidePart, wall: number, end: number): { from: GuideBox; to: GuideBox; f: number } {
  const { w, h, crop } = guide.log;
  const whole: GuideBox = crop ? [crop.x, crop.y, crop.w, crop.h] : [0, 0, w, h];
  const keys = part.cam ?? [];
  let from = keys[0]?.on ?? whole;
  for (const key of keys.slice(1)) {
    const at = wallAt(part, key.at, end);
    if (wall < at) break;
    const f = ease((wall - at) / (key.ms ?? 700));
    if (f < 1) return { from, to: key.on, f };
    from = key.on;
  }
  return { from, to: from, f: 1 };
}

/**
 * For scripts/guides.ts, on its own page: the board a puzzle's clip leaves, as the next one starts from it, its times moved
 * to the recorder's clock. Nothing otherwise.
 */
function bake(clip: number, stateKey: string, startedAt: number, epoch: number, used: { words: number; moves: number }): void {
  const take = (window as unknown as { __guideBake?: (clip: number, state: string, at: number, used: { words: number; moves: number }) => void }).__guideBake;
  if (!take) return;
  const own = `${stateKey}-bake`;
  fillStageState(own, captureStageState(stateKey), (v) => shiftClock(v, epoch - startedAt));
  const state = captureStageState(own);
  clearStageState(own);
  take(clip, state, Date.now() + clockOffsetMs() - startedAt, { ...used });
}

/**
 * A guide's picture: the game's real play screen, laid out at the size it was recorded at, playing the clips its steps are
 * about, with the camera, the thumb and the marks over it. Silent; real input never reaches it. It shows whatever step its
 * cue names, and goes from one to the next without a cut (ghost.ts; a run that goes on is carried forward in place).
 */
export function GuideFilm({ guide, Stage, starts, cue, paused, calm, onReady, onEnd }: { guide: Guide; Stage: ComponentType<PuzzleStageProps>; starts: Map<string, Start>; cue: FilmCue; paused: boolean; calm: boolean; onReady: () => void; onEnd: (step: number) => void }) {
  const { puzzle, log } = guide;
  const engine = Boolean(log.runs);
  const arcade = usesArcadeClock(puzzle.type);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const regionRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const marksRef = useRef<HTMLCanvasElement | null>(null);
  const [thumbHost, setThumbHost] = useState<HTMLElement | null>(null);
  const [turn, setTurn] = useState<Turn>(() => ({ id: 1, step: cue.step, part: opensOn(guide, cue.step, calm), start: Date.now(), mount: 1, via: "cut" }));
  const part = guide.steps[turn.step]!.parts[turn.part]!;
  const clip = clipOf(guide, part);
  const stateKey = `guide-${puzzle.type}-${engine ? "run" : turn.mount}`;
  const filled = useRef("");
  if (!engine && filled.current !== stateKey) {
    filled.current = stateKey;
    if (clip.state) {
      const by = turn.start + clockOffsetMs() - (clip.at ?? 0) - (log.epoch ?? 0);
      fillStageState(stateKey, clip.state, (v) => shiftClock(v, by));
    }
  }
  // A mount that drew late starts its round that much later, or its board would run ahead of the thumb (StagedDemo.tsx).
  const [slip, setSlip] = useState({ mount: 0, ms: 0 });
  const mountedAt = useMemo(() => turn.start + clockOffsetMs() - (engine ? 0 : (clip.at ?? 0)), [engine ? 0 : turn.mount]); // eslint-disable-line react-hooks/exhaustive-deps
  const phaseStartedAt = mountedAt + (slip.mount === turn.mount ? slip.ms : 0);
  const [now, setNow] = useState(() => Date.now());

  const live = useRef({ cue, paused, onReady, onEnd, turn, clip, phaseStartedAt });
  live.current = { cue, paused, onReady, onEnd, turn, clip, phaseStartedAt };
  const replies = useRef({ words: 0, moves: 0 });
  const clock = useRef<GuideClock | null>(null);
  const finger = useRef<{ captured: Element | null; pressedOn: Element | null; down: { x: number; y: number } | null }>({ captured: null, pressedOn: null, down: null });
  const view = useRef<View | null>(null);
  const glide = useRef<{ from: View; at: number } | null>(null);
  const ghost = useRef<HTMLElement | null>(null);
  const last = useRef<{ thumb: Thumb | null; at: number }>({ thumb: null, at: 0 });
  const ended = useRef(false);
  const begun = useRef(false);
  const told = useRef(false);

  useLayoutEffect(() => {
    const own = new GuideClock();
    clock.current = own;
    const close = own.open();
    return () => {
      close();
      clock.current = null;
    };
  }, []);
  useEffect(() => {
    hushForDemo(true);
    if (arcade) setArenaAwake(true);
    const real = (e: Event) => {
      if (e.isTrusted) noteRealInput();
    };
    window.addEventListener("pointerdown", real, true);
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => {
      hushForDemo(false);
      if (arcade) setArenaAwake(false);
      stopDemoFeed();
      window.removeEventListener("pointerdown", real, true);
      window.clearInterval(id);
    };
  }, [arcade]);

  const puzzleSurface = !arcade && puzzleDef(puzzle.type).category !== "arcade";
  useBoardTray(regionRef, trayRef, !arcade);
  usePuzzleSurfaces(shellRef, puzzle.type, puzzleSurface);
  usePuzzleRejections(shellRef, puzzleSurface, puzzle.type);
  // The stage inside measures itself unscaled, from before it first lays itself out (viewport.ts); real input stays out.
  const holdShell = useMemo(() => {
    let close: (() => void) | null = null;
    const block = (e: Event) => {
      if (!e.isTrusted) return;
      e.stopPropagation();
      if (e.cancelable && e.type !== "pointerdown") e.preventDefault();
    };
    return (el: HTMLDivElement | null) => {
      if (shellRef.current) for (const type of BLOCKED) shellRef.current.removeEventListener(type, block, true);
      close?.();
      close = null;
      shellRef.current = el;
      if (!el) return;
      for (const type of BLOCKED) el.addEventListener(type, block, true);
      close = openDemoViewport(el);
    };
  }, []);

  /* ------------------------------------------------------------------------------------------- from one clip to the next */

  const place = (v: View) => {
    view.current = v;
    const box = boxRef.current;
    if (!box) return;
    const to = `scale(${v.k}) translate(${box.clientWidth / 2 / v.k - log.shell.x - v.x}px, ${box.clientHeight / 2 / v.k - log.shell.y - v.y}px)`;
    if (shellRef.current) shellRef.current.style.transform = to;
    if (ghost.current) ghost.current.style.transform = to;
  };
  /** The picture's box over `want`, always filled across and down where the region reaches, `want` in the middle. */
  const over = (want: GuideBox): View => lookOver(boxRef.current!.clientWidth, boxRef.current!.clientHeight, log, want);

  const go = (step: number, index: number) => {
    const from = live.current.turn;
    const next = guide.steps[step]!.parts[index]!;
    const to = clipOf(guide, next);
    // The part before it, the score step (which has none) passed over.
    let prior = index > 0 ? step : step - 1;
    while (prior > 0 && !guide.steps[prior]!.parts.length) prior--;
    const follows = from.step === prior && from.part === (index > 0 ? index : (guide.steps[prior]?.parts.length ?? 0)) - 1;
    const tick = demoFeedTick();
    const cueNow = live.current.cue;
    const ahead = (to.from ?? 0) - (tick ?? Infinity);
    const via: Via = calm || !next.join || !follows ? "cut" : next.join === "on" ? (ended.current ? "on" : "cut") : ahead >= 0 && ahead <= FORWARD_TICKS && (cueNow.hold || (ahead / FORWARD_MAX) * Math.max(1, clock.current?.frameMs ?? 16) < FORWARD_LONGEST_MS) ? "run" : "cut";
    const turnTo = () => {
      if (via === "cut") {
        // A clip left while the thumb is down: it is lifted, so nothing stays held into the next.
        const at = finger.current.down;
        finger.current = { captured: null, pressedOn: null, down: null };
        if (at && shellRef.current) shellRef.current.dispatchEvent(new CustomEvent("guide-lift", { detail: at }));
        if (!engine) clearStageState(`guide-${puzzle.type}-${from.mount}`);
      }
      setTurn((t) => ({ id: t.id + 1, step, part: index, start: Date.now(), mount: via === "cut" ? t.mount + 1 : t.mount, via }));
    };
    if (via !== "cut") return turnTo();
    let done = false;
    const copy = () => {
      if (done) return;
      done = true;
      if (clock.current) clock.current.drawn = null;
      // (A board that waited under the score opens again under its own first picture, which already stands there.)
      if (shellRef.current && !(from.step === step && from.part === index && ghost.current)) {
        ghost.current?.remove();
        ghost.current = ghostOf(shellRef.current);
      }
      turnTo();
    };
    // An arcade game's canvas is copied in the frame that drew it; one that no longer draws is copied as it is.
    if (!engine || !clock.current) return copy();
    clock.current.drawn = copy;
    window.setTimeout(copy, 160);
  };
  const goRef = useRef(go);
  goRef.current = go;

  const asked = useRef({ step: cue.step, replay: cue.replay });
  useEffect(() => {
    if (asked.current.step === cue.step && asked.current.replay === cue.replay) return;
    asked.current = { step: cue.step, replay: cue.replay };
    // (An arcade run still being stepped to that moment: as soon as it is there.)
    const wait = () => {
      const first = opensOn(guide, cue.step, calm);
      if (engine && !starts.has(partKey(cue.step, first))) id = window.setTimeout(wait, 40);
      else goRef.current(cue.step, first);
    };
    let id = 0;
    // The words start to slide first: a new board laying itself out may take a few frames.
    const paint = requestAnimationFrame(() => (id = window.setTimeout(wait, 0)));
    return () => {
      cancelAnimationFrame(paint);
      window.clearTimeout(id);
    };
  }, [cue.step, cue.replay]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => ghost.current?.remove(), []);
  // A board on the real clock ran on under the score: it opens again as that goes (one not up yet opens then anyway).
  const waited = useRef(cue.hold);
  useEffect(() => {
    const was = waited.current;
    waited.current = cue.hold;
    const on = live.current.turn;
    if (was && !cue.hold && !calm && on.step === cue.step && guide.steps[on.step]!.parts[on.part]!.fresh) goRef.current(on.step, on.part);
  }, [cue.hold]); // eslint-disable-line react-hooks/exhaustive-deps

  /* --------------------------------------------------------------------------------------------------------- one clip */

  useEffect(() => {
    const own = clock.current!;
    const start = starts.get(partKey(turn.step, turn.part));
    const end = partEnd(guide, part);
    const total = partMs(guide, part);
    const still = calm ? stillOf(guide, guide.steps[turn.step]!) : null;
    const stillAt = still && still[0] === turn.part ? still[1] : null;
    const current: StagedClip = clip;
    const held = finger.current;
    const parts = guide.steps[turn.step]!.parts;
    const mountAt = turn.start;
    ended.current = false;
    if (start && turn.via === "cut") startDemoFeed(start.feed, structuredClone(start.state), start.tick);
    replies.current = { words: 0, moves: 0 };
    let off = false;
    let frame = 0;
    let frames = 0;
    let next = 0;
    let hold = 0;
    let holdLeft = part.holds?.[0]?.[1] ?? 0;
    let heldMs = 0;
    let lastReal = performance.now();
    let g = 0;
    let base = Date.now();
    let tail = 0;
    let up = turn.via !== "cut";
    let moving = { tick: -1, since: 0 };
    let settled = turn.via !== "cut" || engine;

    const fire = (kind: 0 | 1 | 2, x: number, y: number) => {
      const region = regionRef.current;
      const shell = shellRef.current;
      const box = boxRef.current;
      if (!region || !shell || !box) return;
      const at = { x: log.shell.x + x * log.w, y: log.shell.y + y * log.h };
      // The picture is a window on the play screen: a touch outside it is made with the screen moved under the window.
      const rect = box.getBoundingClientRect();
      let page = demoToPage(at.x, at.y);
      const seen = shell.style.transform;
      const out = page.x < rect.left + 2 || page.x > rect.right - 2 || page.y < rect.top + 2 || page.y > rect.bottom - 2;
      if (out && view.current) {
        const k = view.current.k;
        shell.style.transform = `scale(${k}) translate(${box.clientWidth / 2 / k - at.x}px, ${box.clientHeight / 2 / k - at.y}px)`;
        page = demoToPage(at.x, at.y);
      }
      const proto = Element.prototype;
      const saved = [proto.setPointerCapture, proto.releasePointerCapture, proto.hasPointerCapture] as const;
      try {
        const under = document.elementsFromPoint(page.x, page.y).find((el) => region.contains(el)) ?? null;
        const target = kind === 0 ? under : (held.captured ?? under);
        if (kind === 0) {
          held.captured = null;
          held.pressedOn = under;
          // A press that met nothing: scripts/guides-check.ts reports it.
          if (!under) box.setAttribute("data-guide-missed", `${box.getAttribute("data-guide-missed") ?? ""} ${turn.step}.${turn.part}`);
        }
        if (!target) return;
        proto.setPointerCapture = function (this: Element) {
          held.captured = this;
        };
        proto.releasePointerCapture = function () {
          held.captured = null;
        };
        proto.hasPointerCapture = function (this: Element) {
          return held.captured === this;
        };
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
        if (out) shell.style.transform = seen;
      }
    };
    const safely = (touch: () => void) => {
      try {
        if (engine) own.run(touch);
        else touch();
      } catch (error) {
        console.error("[guide] touch failed", error);
      }
    };
    const lift = (e: Event) => {
      const at = (e as CustomEvent<{ x: number; y: number }>).detail;
      safely(() => flushSync(() => fire(2, at.x, at.y)));
    };
    const shell = shellRef.current;
    shell?.addEventListener("guide-lift", lift);

    /** A puzzle's fresh board as the clip opens: played up to it where the stage keeps nothing, with nothing still popping in. */
    const settle = () => {
      const pre = current.pre ?? [];
      const from = mountAt + clockOffsetMs() - (current.at ?? 0);
      for (const [i, [kind, x, y]] of pre.entries()) safely(() => withDemoClock(from + ((current.at ?? 0) * (i + 1)) / (pre.length + 1), () => flushSync(() => fire(kind, x, y))));
      for (const a of shellRef.current?.getAnimations?.({ subtree: true }) ?? []) {
        try {
          a.finish();
        } catch {
          // An endless one (a pulse) runs on.
        }
      }
    };

    const paint = (wall: number) => {
      const canvas = marksRef.current;
      const box = boxRef.current;
      const v = view.current;
      if (!canvas || !box || !v) return;
      const ratio = canvasRatio();
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
      if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const at = (x: number, y: number) => ({ x: (x * log.w - v.x) * v.k + w / 2, y: (y * log.h - v.y) * v.k + h / 2 });
      if (up && g >= 0) drawMarks(ctx, part, wall, end, log, at, { w, h }, stillAt !== null);
      const thumb = up && g >= 0 && !live.current.cue.hold ? thumbAt(current.touches, g) : null;
      const real = performance.now();
      if (thumb) last.current = { thumb, at: real };
      // The last clip's thumb lifts away as its picture goes.
      const leaving = !thumb && last.current.thumb && real - last.current.at < 200 ? { ...last.current.thumb, trail: [], pressed: false, alpha: last.current.thumb.alpha * (1 - (real - last.current.at) / 200) } : null;
      drawThumb(ctx, thumb ?? leaving, at);
      if (current.second && up && g >= 0) drawThumb(ctx, thumbAt(current.second, g), at);
    };

    const loop = () => {
      if (off) return;
      const real = performance.now();
      const dt = Math.min(100, real - lastReal);
      lastReal = real;
      const { paused: stopped, cue: wanted } = live.current;
      const standing = stopped || wanted.hold;

      if (!engine && !settled) {
        // The first showing's clock starts when its screen is really up, or a slow load would swallow the first touches.
        if (!begun.current && frames === 0) {
          begun.current = true;
          if (Date.now() - turn.start > 60) {
            clearStageState(stateKey);
            setTurn((t) => ({ ...t, id: t.id + 1, start: Date.now(), mount: t.mount + 1 }));
            return;
          }
        }
        // Earlier touches played again on a stage that keeps nothing wait for it to have measured itself.
        if (frames >= (current.pre ? 2 : 0)) {
          const late = Math.max(0, Date.now() - turn.start - 30);
          if (late > 40 && !keyedByStart(current.state)) flushSync(() => setSlip({ mount: turn.mount, ms: late }));
          settle();
          settled = true;
          frames = 0;
          base = Date.now();
        }
      }

      const tick = engine ? demoFeedTick() : null;
      if (engine) {
        if (tick !== null && tick !== moving.tick) moving = { tick, since: real };
        // Once its round is over the sim stands still, and the clip's last moments run on the wall's clock.
        const past = own.rate > 0 ? real - moving.since : 0;
        g = tick === null ? 0 : ((tick - (current.from ?? 0)) * 1000) / TICKS_PER_SECOND + (past > DEMO_STILL_MS ? past : 0);
      }
      if (!up && engine && real - begunAt < VIEW_WAIT_MS && !viewUp(shellRef.current)) frames = 0;
      if (!up && settled && (engine ? tick !== null : true) && frames >= (engine ? 3 : 1)) {
        up = true;
        frames = 0;
        base = Date.now();
        const gone = ghost.current;
        ghost.current = null;
        if (gone) {
          if (calm) gone.remove();
          else {
            if (view.current) glide.current = { from: view.current, at: real };
            gone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MELT_MS, easing: "ease-in-out", fill: "forwards" }).finished.then(() => gone.remove(), () => gone.remove());
            // It moves with the camera while it goes.
            melting = gone;
          }
        }
        // It runs on under the score: what is seen there, and melts away after, is its first moment.
        if (part.fresh && live.current.cue.hold && !calm && shellRef.current) ghost.current = ghostOf(shellRef.current);
        if (!told.current) {
          told.current = true;
          live.current.onReady();
        }
      } else if (up && frames === 0 && turn.via !== "cut" && view.current) glide.current = { from: view.current, at: real };

      let wall = 0;
      if (up && stillAt !== null) {
        // Reduce Motion: this one moment of it, standing still.
        if (!engine && g === 0) {
          g = stillAt;
          if (own.rate > 0) own.at = real + stillAt;
          for (const [kind, ms, x, y] of current.touches) if (ms <= stillAt) safely(() => withDemoClock(base + ms + clockOffsetMs(), () => flushSync(() => fire(kind, x, y))));
        }
        own.rate = 0;
        wall = wallAt(part, g, end);
      } else if (g < 0) {
        // The run is carried on to this clip's first moment.
        own.rate = stopped ? 0 : Math.min(FORWARD_MAX, Math.max(2, -g / Math.max(60, FORWARD_MS - (real - begunAt))));
        own.cap = own.at + Math.max(0, -g) + 17;
      } else {
        const due = part.holds?.[hold];
        const stop = due && due[0] < end ? due[0] : end;
        if (!engine && up && !standing && g < stop) {
          g += Math.min(dt, stop - g);
        }
        const atHold = up && due && due[0] < end && g >= due[0] - 8;
        // A puzzle's board runs on while its thumb waits: the touches after it count that much later.
        if (!engine && up && (standing || atHold)) heldMs += dt;
        if (atHold) {
          own.rate = 0;
          if (!standing) holdLeft -= dt;
          wall = wallAt(part, due[0], end) + due[1] - Math.max(0, holdLeft);
          if (holdLeft <= 0) {
            hold++;
            holdLeft = part.holds?.[hold]?.[1] ?? 0;
          }
        } else if (up && g >= end - 8) {
          // Its last picture: the game comes to rest, it doesn't freeze.
          own.rate = engine ? Math.max(0, own.rate - dt / 260) : 0;
          own.cap = own.at + 120;
          if (!standing) tail += dt;
          wall = Math.min(total, total - (part.tail ?? 0) + tail);
        } else {
          const rate = (part.rate ?? []).reduce((r, [at, v]) => (g >= at ? v : r), 1);
          // Until the game has taken its first tick, a slow first frame (a model loading) may not run it on unseen.
          own.rate = up ? (standing ? 0 : rate) : g > 20 ? 0 : 1;
          own.cap = up ? own.at + Math.max(0, stop - g) + (stop === end ? 120 : 9) : own.at + 34;
          wall = wallAt(part, g, end) + (part.holds ?? []).slice(0, hold).filter(([at]) => at >= g).reduce((s, [, ms]) => s + ms, 0);
        }
      }

      // A puzzle's board keeps the round's time, holds and all, so a stage that draws from the arena's loop (Hundred Metres) does too.
      if (!engine && !(up && stillAt !== null)) {
        own.rate = 1;
        own.cap = Infinity;
        own.at = Math.max(own.at, real);
      }

      // The camera: where this moment looks, or on its way there from where the last clip left it.
      const look = lookingAt(guide, part, calm ? Infinity : wall, end);
      let to = look.f >= 1 ? over(look.to) : mix(over(look.from), over(look.to), look.f);
      if (!up && view.current) to = view.current;
      else if (glide.current) {
        const f = ease((real - glide.current.at) / GLIDE_MS);
        if (f >= 1) glide.current = null;
        else to = mix(glide.current.from, to, f);
      }
      place(to);
      if (melting) melting.style.transform = shellRef.current?.style.transform ?? "";

      if (up && stillAt === null)
        while (next < current.touches.length && current.touches[next]![1] <= g && current.touches[next]![1] <= end) {
          const [kind, ms, x, y] = current.touches[next++]!;
          // A puzzle's touch counts at its recorded moment, not at this frame's.
          const touch = () => (engine ? fire(kind, x, y) : withDemoClock(base + ms + heldMs + clockOffsetMs(), () => fire(kind, x, y)));
          held.down = kind === 2 ? null : { x, y };
          // Each press and release is committed before the next is aimed, however late its frame.
          safely(kind === 1 ? touch : () => flushSync(touch));
        }
      paint(wall);
      boxRef.current?.setAttribute("data-guide-at", `${turn.step}.${turn.part}:${Math.round(wall)}/${Math.round(total)}:${up ? 1 : 0}`);
      frames++;
      if (up && !ended.current && !standing && (stillAt !== null || (g >= end - 8 && wall >= total - 1))) {
        ended.current = true;
        if (!engine) bake(part.clip, stateKey, live.current.phaseStartedAt, log.epoch ?? 0, replies.current);
        if (stillAt === null && turn.part < parts.length - 1) goRef.current(turn.step, turn.part + 1);
        else live.current.onEnd(turn.step);
      }
      frame = requestAnimationFrame(loop);
    };
    let melting: HTMLElement | null = null;
    const begunAt = performance.now();
    frame = requestAnimationFrame(loop);
    return () => {
      off = true;
      cancelAnimationFrame(frame);
      shell?.removeEventListener("guide-lift", lift);
    };
  }, [turn.id, guide, calm]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearStageState(stateKey), [stateKey]);

  const thumbRow = hasThumbRow(puzzle.type);
  return (
    <div ref={boxRef} className="guide-film" role="img" aria-label={`${gameDisplayName(puzzle.type)}: ${guide.steps[turn.step]!.title}`}>
      {/* The play screen's own surface, region and stage (PhoneShell), the size it was recorded at. */}
      <div ref={holdShell} aria-hidden="true" className="game-screen guide-shell bg-background text-start" {...(log.frame?.attrs ?? {})} data-guide-board={arcade ? undefined : ""} style={{ width: log.shell.w, height: log.shell.h, ...(arcade ? { clipPath: `inset(${log.shell.y}px ${log.shell.w - log.shell.x - log.w}px ${log.shell.h - log.shell.y - log.h}px ${log.shell.x}px round 16px)` } : {}) }}>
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
                  <GoalLineContext.Provider value={arcade ? null : quiet}>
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
                              checkWord={(word) => {
                                const v = replyFor(log, live.current.clip, word, replies.current);
                                return Promise.resolve({ ...(v ?? { valid: false }), points: v?.points ?? 0, word: v?.word ?? word });
                              }}
                              checkMoves={(sent) => Promise.resolve(JSON.parse(boardFor(log, live.current.clip, sent, replies.current) ?? "null") as never)}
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
      <canvas ref={marksRef} data-guide-marks="" className="guide-marks" />
    </div>
  );
}
