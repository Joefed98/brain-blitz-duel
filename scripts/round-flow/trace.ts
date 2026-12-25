/**
 * What a player could see on every animation frame of a round's start and end (the practice and countdown flow fixes,
 * 24 Dec 2026; used by practice-flow-check, round-go-check and scripts/shots/round-flow-frames.ts). `FRAME_TRACE_INIT` is
 * put in the page before the app: from then on each animation frame notes, after the app's own frames have drawn, which
 * surfaces are really on screen (a surface covered by another, transparent or hidden is not), and only a change is kept.
 */
import type { CDPSession, Page } from "playwright";

export interface FlowFrame {
  /** performance.now() of the first frame that looked like this. */
  at: number;
  /** How many animation frames in a row looked like this. */
  frames: number;
  /** "Making a puzzle" (the deal's loader). */
  loader: boolean;
  /** The intro's Goal / How / demo and its Ready button. */
  instructions: boolean;
  /** The countdown's number, or null. */
  digit: string | null;
  /** The count without its numbers ("Get ready", "Connecting"). */
  note: string | null;
  /** GO! is on screen. */
  go: boolean;
  /** The countdown held over the play screen until its first frame (startGate.ts). */
  held: boolean;
  /** The live play screen is on screen. */
  play: boolean;
  /** Its arena or board has something drawn. */
  drawn: boolean;
  /** A tap in the middle of the play area would reach it. */
  takesInput: boolean;
  /** The answer reveal, the offline result, the list or a game's page. */
  reveal: boolean;
  list: boolean;
  /** The round's clock as the header says it. */
  clock: string | null;
  /** The longest wait for a frame since this one was first on screen, ms (up to the next entry's first frame). */
  stuck: number;
}

export function installFrameTrace(): void {
  type Out = Record<string, unknown>;
  const w = window as unknown as { __flow: { frames: Out[]; stop: boolean } };
  w.__flow = { frames: [], stop: false };
  const seen = (el: Element | null | undefined): boolean => {
    if (!el) return false;
    const box = el.getBoundingClientRect();
    if (box.width < 1 || box.height < 1 || box.bottom <= 0 || box.top >= innerHeight) return false;
    for (let n: Element | null = el; n; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.visibility === "hidden" || s.display === "none" || Number(s.opacity) < 0.05) return false;
      if (s.visibility === "visible" && n !== el && getComputedStyle(el).visibility === "hidden") return false;
    }
    return true;
  };
  const canvasDrawn = new WeakMap<HTMLCanvasElement, boolean>();
  // A WebGL canvas reads back empty once its frame is on screen, so its draws are noted as they happen.
  const glDrawn = new WeakSet<object>();
  for (const Kind of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    const proto = Kind?.prototype as unknown as Record<string, ((...a: unknown[]) => unknown) | undefined> | undefined;
    for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
      const real = proto?.[name];
      if (real)
        proto![name] = function (this: { canvas: object }, ...a: unknown[]) {
          glDrawn.add(this.canvas);
          return real.apply(this, a);
        };
    }
  }
  const probe = document.createElement("canvas");
  probe.width = probe.height = 12;
  const hasPixels = (c: HTMLCanvasElement): boolean => {
    if (canvasDrawn.get(c) || glDrawn.has(c)) return true;
    const g = probe.getContext("2d", { willReadFrequently: true })!;
    g.clearRect(0, 0, 12, 12);
    try {
      if (c.width && c.height) g.drawImage(c, 0, 0, 12, 12);
    } catch {
      return false;
    }
    const d = g.getImageData(0, 0, 12, 12).data;
    let any = false;
    for (let i = 3; i < d.length && !any; i += 4) any = d[i]! > 0;
    if (any) canvasDrawn.set(c, true);
    return any;
  };
  const big = (c: Element) => c.getBoundingClientRect().height > 60;
  const drawn = (stage: Element): boolean => {
    if (stage.querySelector("[data-game-loading]")) return false;
    const own = [...stage.querySelectorAll("canvas")].filter(big);
    if (own.length === 0) return stage.getElementsByTagName("*").length > 6;
    if (own.some(hasPixels)) return true;
    // A world painted on the screen's own canvas, behind the game's (Pull!'s range, a 3D view). The game's canvas may have nothing
    // on it yet (no clay in the air), so its first draw must have sized it and the painting behind must be there.
    const behind = [...(stage.closest("[data-particle-shape]") ?? stage).querySelectorAll("canvas")].filter((c) => !stage.contains(c) && !c.closest("[data-start-hold],[data-countdown-preview]") && big(c));
    return behind.some((c) => glDrawn.has(c)) || (own.every((c) => c.width !== 300 || c.height !== 150) && behind.some(hasPixels));
  };
  const live = (sel: string) => [...document.querySelectorAll(sel)].find((e) => !e.closest("[data-start-hold],[data-countdown-preview]")) ?? null;
  const look = (): Out => {
    const hold = document.querySelector("[data-start-hold]");
    // A still held over the app is all the player sees (GO's layer apart).
    const shown = (sel: string) => [...(hold ?? document).querySelectorAll(sel)].filter((e) => (hold || !e.closest("[data-countdown-preview]")) && seen(e));
    const loaderEl = shown("[data-loading-line]").find((e) => /Making a puzzle/.test(e.textContent ?? ""));
    const instructions = shown(".round-intro .round-intro-content").length > 0;
    const digitEl = shown(".intro-countdown-number:not([data-go-hidden])")[0];
    const stage = live("[data-game-stage]");
    const box = stage?.getBoundingClientRect();
    const hit = box && box.height > 0 ? document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) : null;
    const play = Boolean(stage && !hold && seen(stage));
    return {
      loader: Boolean(loaderEl),
      instructions,
      digit: digitEl ? (digitEl.textContent ?? "").trim() : null,
      note: shown("[data-intro-count-note]")[0]?.textContent?.trim() ?? null,
      go: seen(document.querySelector("[data-go-release] .go-release-word")) || Boolean(document.querySelector("[data-go-release]")),
      held: Boolean(hold),
      play,
      drawn: play && drawn(stage!),
      takesInput: Boolean(play && hit && stage!.contains(hit)),
      reveal: seen(document.querySelector("[data-answer-reveal], [data-reveal-screen], [data-offline-result]")),
      list: seen(document.querySelector("[data-games-catalogue], [data-game-page]")),
      clock: document.querySelector("[data-frame-timer]")?.textContent?.trim().slice(0, 12) ?? null,
    };
  };
  let last = "";
  let at = 0;
  let wait = 0;
  // Read just after each frame is painted: what the page holds then is what the player was shown.
  const painted = new MessageChannel();
  painted.port1.onmessage = () => {
    if (!document.body || w.__flow.stop) return;
    const now = look();
    const { clock: _clock, ...rest } = now;
    const key = JSON.stringify(rest);
    const list = w.__flow.frames;
    const top = list[list.length - 1];
    if (top) top["stuck"] = Math.max(top["stuck"] as number, wait);
    if (key === last && top) top["frames"] = (top["frames"] as number) + 1;
    else list.push({ at: Math.round(at), frames: 1, stuck: 0, ...now });
    last = key;
  };
  const tick = (time: number) => {
    wait = Math.round(time - at);
    at = time;
    painted.port2.postMessage(0);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export async function flowFrames(page: Page): Promise<FlowFrame[]> {
  return page.evaluate(() => (window as unknown as { __flow: { frames: unknown[] } }).__flow.frames as never);
}
export async function clearFlow(page: Page): Promise<void> {
  await page.evaluate(() => void ((window as unknown as { __flow: { frames: unknown[] } }).__flow.frames.length = 0));
}

export function describe(f: FlowFrame): string {
  const on = [f.loader && "loader", f.instructions && "INSTRUCTIONS", f.digit && `digit ${f.digit}`, f.note && `"${f.note}"`, f.go && "GO", f.held && "held", f.play && (f.drawn ? "arena" : "EMPTY arena"), f.play && !f.takesInput && "(no input)", f.reveal && "reveal", f.list && "list"].filter(Boolean);
  return on.length ? on.join(" + ") : "(nothing)";
}
export function printFlow(frames: FlowFrame[], from = frames[0]?.at ?? 0): string {
  return frames.map((f, i) => `${String(f.at - from).padStart(7)} ms  ${String((frames[i + 1]?.at ?? f.at) - f.at).padStart(6)} ms  ${describe(f)}${f.clock ? `  [${f.clock}]` : ""}`).join("\n");
}

/** Every painted frame Chromium hands out, with its time: the frames kept as evidence. */
export async function startCast(cdp: CDPSession, width: number, height: number) {
  const shots: { at: number; data: string }[] = [];
  cdp.on("Page.screencastFrame", (f: { data: string; sessionId: number; metadata: { timestamp?: number } }) => {
    shots.push({ at: Math.round((f.metadata.timestamp ?? 0) * 1000), data: f.data });
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => undefined);
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 70, maxWidth: width, maxHeight: height, everyNthFrame: 1 });
  return { shots, stop: () => cdp.send("Page.stopScreencast").catch(() => undefined) };
}
