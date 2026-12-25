/** One scene on the page: /scene.html?scene=prepare-A&n=2&r=1&mode=full|short|battery. window.seek(ms) draws a moment of it. */
import "../../../../../src/styles.css";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { type Env, type Light, type Put, type Scene, frontCanvas, lightRig, mix } from "./engine";
import { CSS } from "./parts";
import { SCENES } from "./scenes";
const q = new URLSearchParams(location.search);
const id = q.get("scene")!,
  mode = q.get("mode") ?? "full",
  W = innerWidth,
  H = innerHeight;
const base = SCENES.find((s) => s.id === id)!;
const n = Number(q.get("n") ?? base.n?.[0] ?? 2),
  size = `${W}x${H}`,
  dir = "/docs/design/mockups-dec-2026/room-moments/source";
const rects = (await fetch(`${dir}/stills/rects.json`).then((r) => r.json())) as Record<
  string,
  never
>;
const env: Env = {
  W,
  H,
  n,
  r: Number(q.get("r") ?? 1),
  still: (name, m = Math.max(2, n === 16 ? 16 : n)) => `${dir}/stills/${m}-${size}/${name}.webp`,
  rect: (name) => (rects[`${n}-${size}/${name}`] ?? []) as never,
  cap: (name) => `${dir}/captain/${name}.webp`,
};
const scene: Scene = base;
const root = document.getElementById("root")!;
flushSync(() =>
  createRoot(root).render(
    <div id="stage">
      <style>{CSS}</style>
      <canvas id="light" />
      <div id="pieces">{scene.render(env)}</div>
      <canvas id="front" />
    </div>,
  ),
);
const light = lightRig(
  document.getElementById("light") as HTMLCanvasElement,
  W,
  H,
  Number(q.get("rig") ?? 1),
);
const fx = frontCanvas(
  document.getElementById("front") as HTMLCanvasElement,
  W,
  H,
  2,
  mode === "battery",
);
const els = new Map(
  [...document.querySelectorAll<HTMLElement>("[data-k]")].map((e) => [e.dataset.k!, e]),
);
const put = (k: string, p: Put) => {
  const e = els.get(k);
  if (!e) throw new Error(`no piece ${k}`);
  const s = e.style;
  s.opacity = String(p.o ?? 1);
  s.visibility = (p.o ?? 1) <= 0.002 ? "hidden" : "visible";
  s.transform = `translate3d(${p.x ?? 0}px,${p.y ?? 0}px,${p.z ?? 0}px)${p.r ? ` rotate(${p.r}deg)` : ""}${p.rx ? ` rotateX(${p.rx}deg)` : ""}${p.ry ? ` rotateY(${p.ry}deg)` : ""}${p.sk ? ` skewX(${p.sk}deg)` : ""} scale(${(p.s ?? 1) * (p.sx ?? 1)},${(p.s ?? 1) * (p.sy ?? 1)})`;
  s.filter =
    (p.br !== undefined && Math.abs(p.br - 1) > 0.004) || p.blur
      ? `brightness(${p.br ?? 1})${p.blur ? ` blur(${p.blur}px)` : ""}`
      : "none";
  if (p.clip !== undefined) s.clipPath = p.clip;
  if (p.text !== undefined && e.textContent !== p.text) e.textContent = p.text;
  if (p.w !== undefined) s.width = `${p.w}px`;
  if (p.h !== undefined) s.height = `${p.h}px`;
  if (p.track !== undefined) s.letterSpacing = `${p.track}em`;
};
/** Sets the band of light crossing player i's card: 0 to 1 across, hidden outside. */
(globalThis as never as { sweep: unknown }).sweep = (i: number, k: number) =>
  document.querySelectorAll<HTMLElement>(`[data-sweep="${i}"]>i`).forEach((e) => {
    e.style.opacity = k <= 0 || k >= 1 ? "0" : String(Math.sin(k * Math.PI) * 0.9);
    e.style.transform = `translateX(${mix(-130, 250, k)}%) skewX(-14deg)`;
  });
const warp = (t: number) => {
  if (mode !== "short" || !scene.short) return t;
  const m = scene.short;
  for (let i = 1; i < m.length; i++)
    if (t <= m[i]![0])
      return mix(m[i - 1]![1], m[i]![1], (t - m[i - 1]![0]) / (m[i]![0] - m[i - 1]![0] || 1));
  return m[m.length - 1]![1];
};
const lerpL = (a: Light, b: Light, k: number): Light => ({
  dim: mix(a.dim, b.dim, k),
  floorY: b.floorY,
  floor: mix(a.floor, b.floor, k),
  wall: mix(a.wall, b.wall, k),
  haze: 0,
  stage: mix(a.stage ?? 0, b.stage ?? 0, k),
  tone: b.tone,
  toneI: mix(a.toneI ?? 1, b.toneI ?? 1, k),
  line: { ...b.line, hw: mix(a.line.hw, b.line.hw, k), i: mix(a.line.i, b.line.i, k) },
  beams: [
    ...a.beams.map((x) => ({ ...x, i: x.i * (1 - k) })),
    ...b.beams.map((x) => ({ ...x, i: x.i * k })),
  ],
  glows: [
    ...a.glows.map((x) => ({ ...x, i: x.i * (1 - k) })),
    ...b.glows.map((x) => ({ ...x, i: x.i * k })),
  ],
});
const draw = (t0: number) => {
  const t = warp(t0);
  fx.clear();
  let l = scene.tick(env, { t, put, fx });
  if (mode === "battery") {
    // The lights rest at each hold and cross-fade between them; the front canvas draws nothing.
    let i = 0;
    while (i < scene.holds.length - 1 && t >= scene.holds[i + 1]![0]) i++;
    const at = (j: number) => scene.tick(env, { t: scene.holds[j]![1], put: () => undefined, fx });
    const k = Math.min(1, (t - scene.holds[i]![0]) / 200);
    l = i && k < 1 ? lerpL(at(i - 1), at(i), k) : { ...at(i), haze: 0 };
    scene.tick(env, { t, put, fx });
  }
  light(l, mode === "battery" ? 0 : t);
};
const w = window as never as Record<string, unknown>;
w.seek = draw;
w.info = {
  ms: mode === "short" && scene.short ? scene.short[scene.short.length - 1]![0] : scene.ms,
  holds: scene.holds,
  keys: scene.keys,
};
await document.fonts.ready;
await Promise.all(
  [...document.images].map((i) =>
    i.complete
      ? 0
      : new Promise((r) => {
          i.onload = i.onerror = r;
        }),
  ),
);
draw(0);
w.done = 1;
