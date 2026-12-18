/**
 * The page's entry: ?game=<id>&frame=<frame>[&t=<s>][&w=390&h=844]. Loads the game's run data and its page module,
 * draws the frame, then sets `window.__done` (or `window.__error`) for capture.ts.
 */
import { runData, type FrameId, type GameId } from "./kit";

declare global {
  interface Window {
    __done?: boolean;
    __error?: string;
    __meta?: unknown;
    __drawAt?: (t: number) => Promise<void>;
    __texts?: { text: string; px: number }[];
  }
}

const q = new URLSearchParams(location.search);
const game = q.get("game") as GameId;
const frame = (q.get("frame") ?? "today-play") as FrameId;
const t = Number(q.get("t") ?? 0);
const width = Number(q.get("w") ?? 390);
const height = Number(q.get("h") ?? 844);

// Every canvas text drawn, with its size on screen (CSS px: the font size times the transform's scale, over the
// device pixel ratio), for capture.ts's 10 px floor and no-ellipsis checks.
window.__texts = [];
for (const name of ["fillText", "strokeText"] as const) {
  const proto = CanvasRenderingContext2D.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
  const real = proto[name]!;
  proto[name] = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
    const m = this.getTransform();
    const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const px = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? NaN);
    const onScreen = this.canvas instanceof HTMLCanvasElement && this.canvas.isConnected;
    if (onScreen && this.globalAlpha > 0.05) window.__texts!.push({ text: String(a[0]), px: (px * scale) / (window.devicePixelRatio || 1) });
    return real.apply(this, a);
  };
}

async function go(): Promise<void> {
  await document.fonts.load('800 20px "Archivo"');
  await document.fonts.load('400 12px "Press Start 2P"');
  await document.fonts.load('700 12px "Silkscreen"');
  const mods = import.meta.glob("./games/*.page.ts");
  const load = mods[`./games/${game}.page.ts`];
  if (!load) throw new Error(`no page module for ${game}`);
  const mod = (await load()) as { draw: (frame: FrameId, k: { t: number; data: unknown; width: number; height: number }) => unknown; preload?: () => Promise<void> };
  const data = await runData(game);
  if (mod.preload) await mod.preload();
  window.__meta = await mod.draw(frame, { t, data, width, height });
  window.__drawAt = async (tt: number) => {
    await mod.draw("clip", { t: tt, data, width, height });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  };
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.__done = true;
}

go().catch((e: unknown) => {
  window.__error = String((e as Error)?.stack ?? e);
  console.error(e);
});
