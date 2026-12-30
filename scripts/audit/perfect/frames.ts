/**
 * Observe the time a Play click spends in each visible part of Practice.
 * Install before navigation in a clean Chromium context. No clock replacement
 * or readback of pixels in the frame loop. Openings and the first contacts
 * are deliberately measured separately from the puzzle's rules.
 */
interface Trace {
  pressed: number;
  stage: number;
  go: number;
  stopped: boolean;
  phases: [number, string][];
  frames: number[];
  tasks: [number, number][];
  slow: unknown[];
  taps: { at: number; source: string; onStage: boolean; delay: number; next: number }[];
}

declare global {
  interface Window {
    playTrace: Trace;
  }
}

export function watchPlay() {
  performance.setResourceTimingBufferSize(6000);
  const trace: Trace = {
    pressed: 0,
    stage: 0,
    go: 0,
    phases: [],
    frames: [],
    taps: [],
    tasks: [],
    slow: [],
    stopped: false,
  };
  window.playTrace = trace;
  if (PerformanceObserver.supportedEntryTypes.includes("longtask")) {
    const obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (trace.pressed && !trace.stopped && e.startTime + e.duration >= trace.pressed)
          trace.tasks.push([e.startTime, e.duration]);
      }
    });
    obs.observe({ type: "longtask" });
  }
  if (PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")) {
    const obs = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (trace.pressed && !trace.stopped && e.duration >= 80) trace.slow.push(e.toJSON());
      }
    });
    obs.observe({ type: "long-animation-frame" });
  }
  const present = (selector: string) => document.querySelector(selector) !== null;
  function frame() {
    if (trace.stopped) return;
    const now = performance.now();
    if (!trace.go) {
      const stage = present("[data-game-stage]");
      const hold = present("[data-start-hold]");
      if (stage && !trace.stage) trace.stage = now;
      if (stage && !hold) trace.go = now;
      const phase = trace.go
        ? "play"
        : hold
          ? stage
            ? "holding count"
            : "holding loader"
          : present("[data-countdown-block],[data-countdown-stage]")
            ? "count"
            : present("[data-making-puzzle]")
              ? "loading"
              : present("[data-game-page-play]")
                ? "page"
                : present("[data-intro-stage],[data-intro-short],[data-intro-score-row]")
                  ? "intro"
                  : document.body.innerText.trim() || present("canvas,img,svg")
                    ? "other"
                    : "empty";
      if (phase !== trace.phases.at(-1)?.[1]) trace.phases.push([now, phase]);
    }
    trace.frames.push(now);
    requestAnimationFrame(frame);
  }
  window.addEventListener(
    "click",
    (e) => {
      if (
        trace.pressed ||
        !(e.target instanceof Element) ||
        !e.target.closest("[data-game-page-play]")
      )
        return;
      trace.pressed = performance.now();
      requestAnimationFrame(frame);
    },
    true,
  );
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (!trace.go || trace.stopped || !(e.target instanceof Element)) return;
      const at = performance.now();
      const tap = {
        at,
        source: e.pointerType,
        onStage: !!e.target.closest("[data-game-stage]"),
        delay: at - e.timeStamp,
        next: -1,
      };
      trace.taps.push(tap);
      requestAnimationFrame(() => {
        tap.next = performance.now() - e.timeStamp;
      });
    },
    true,
  );
}

const ms = (v: number) => Math.round(v * 10) / 10;
function summary(values: number[]) {
  if (!values.length) return null;
  const a = [...values].sort((x, y) => x - y);
  const q = (k: number) => ms(a[Math.ceil(k * a.length) - 1]!);
  return {
    n: a.length,
    mean: ms(a.reduce((sum, x) => sum + x, 0) / a.length),
    p50: q(0.5),
    p95: q(0.95),
    max: q(1),
    over50: a.filter((x) => x > 50).length,
  };
}

export function describeTrace(t: Trace) {
  const { pressed, stage, go } = t;
  if (!go || !stage || !pressed) throw new Error("Missing Play, stage or Go");
  const sequence = t.phases.map(([at, name], i) => ({
    name,
    from: ms(at - pressed),
    duration: ms((t.phases[i + 1]?.[0] ?? go) - at),
  }));
  const before = [pressed, ...t.frames.filter((v) => v <= go)];
  const during = t.frames.filter((v) => v >= go);
  const deltas = (values: number[]) => summary(values.slice(1).map((x, i) => x - values[i]!));
  const taps = t.taps.filter((e) => e.onStage);
  return {
    toStage: ms(stage - pressed),
    toPlay: ms(go - pressed),
    empty: Math.max(0, ...sequence.filter((p) => p.name === "empty").map((p) => p.duration)),
    sequence,
    startFrames: deltas(before),
    playFrames: deltas(during),
    longStart: summary(t.tasks.filter(([a]) => a < go).map(([, n]) => n)),
    longPlay: summary(t.tasks.filter(([a]) => a >= go).map(([, n]) => n)),
    contacts: t.taps.length,
    routed: taps.length,
    input: summary(taps.map((e) => e.delay)),
    nextFrame: summary(taps.filter((e) => e.next >= 0).map((e) => e.next)),
  };
}
