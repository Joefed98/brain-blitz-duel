/** The page behind stage-frames.ts: a game's own Stage on a clock moved by hand, a frame a sim tick. Never part of the app. */
import { createRoot } from "react-dom/client";

import { loadGameDef } from "@/lib/duel/gameLoader";

type Touch = [tick: number, kind: "down" | "move" | "up", x: number | string, y: number];

let now = 1000;
const start = Date.UTC(2026, 11, 30, 12);
const frames = new Map<number, FrameRequestCallback>();
let id = 0;
window.requestAnimationFrame = (cb) => (frames.set(++id, cb), id);
window.cancelAnimationFrame = (n) => void frames.delete(n);
performance.now = () => now;
Date.now = () => start + now;

let touches: Touch[] = [];
let ticks = 0;
const settle = () => new Promise((done) => setTimeout(done, 0));

function touch([, kind, at, down]: Touch): void {
  const box = typeof at === "string" ? document.querySelector(at)?.getBoundingClientRect() : null;
  const x = box ? box.x + box.width / 2 : Number(at);
  const y = box ? box.y + box.height / 2 : down;
  const el = (Number.isFinite(x) ? document.elementFromPoint(x, y) : null) ?? document.body;
  el.dispatchEvent(new PointerEvent(`pointer${kind}`, { bubbles: true, cancelable: true, composed: true, pointerId: 1, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, button: kind === "move" ? -1 : 0, buttons: kind === "up" ? 0 : 1 }));
}

/** One frame of the screen, a hair over one tick of the sim. */
async function frame(): Promise<void> {
  while (touches.length && touches[0]![0] <= ticks) touch(touches.shift()!);
  now += 1000 / 60 + 0.001;
  const due = [...frames.values()];
  frames.clear();
  for (const cb of due) cb(now);
  ticks++;
  await settle();
}

// Nothing is painted on the way to a frame (a whole run of software drawing takes minutes); the last 150 ticks are, so whatever is still glowing is there.
let quiet = false;
const P = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
for (const n of ["drawImage", "fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText"]) {
  const draw = P[n]!;
  P[n] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
    if (!quiet || !this.canvas.isConnected) return draw.apply(this, a);
  };
}

const api = {
  async mount(type: string, puzzle: unknown, events: unknown[], played: Touch[] | null): Promise<void> {
    if (events.length) (window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events };
    touches = [...(played ?? [])];
    const def = await loadGameDef(type as never);
    const Stage = def.Stage as unknown as (p: Record<string, unknown>) => JSX.Element;
    const host = document.getElementById("root")!;
    host.innerHTML = '<div data-arcade-play="" data-game-region="" style="position:relative;flex:1;display:flex;flex-direction:column;min-height:0;width:100%"><div data-shell-column="game" data-game-column="" style="position:relative;z-index:1;flex:1;display:flex;flex-direction:column;min-height:0;width:100%"></div></div>';
    createRoot(host.firstElementChild!.firstElementChild!).render(<Stage puzzle={puzzle} phaseStartedAt={start + now} roundNow={() => Date.now()} now={start + now} locked={false} onSubmit={() => undefined} />);
    // The stage, its sheets and its fonts arrive on the real clock.
    for (let i = 0; i < 40; i++) await new Promise((done) => setTimeout(done, 25));
    await document.fonts.ready;
    ticks = 0;
  },
  async to(tick: number): Promise<void> {
    while (ticks < tick) {
      quiet = tick - ticks > 150;
      await frame();
    }
    quiet = false;
  },
  frame,
};
(window as unknown as { stageFrames: typeof api }).stageFrames = api;
