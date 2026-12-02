/** Browser side of run.ts: mounts every v4 scene in its own 208 px box (scenes.tsx). A design tool, never imported by the app. */
import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

import { preloadGameArt } from "@/lib/arcade/gameArt.renderer";

import { T, V4, V5, light, type Lift, type V4Scene } from "./scenes";

function CanvasBox({ scene }: { scene: Extract<V4Scene, { kind: "canvas" }> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c) return;
    cv.width = cv.height = T * 2; c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = true;
    c.fillStyle = "#000"; c.fillRect(0, 0, T, T);
    scene.bg?.(c); scene.paint(c, 2);
    if (scene.lift) {
      const copy = document.createElement("canvas"); copy.width = copy.height = T * 2; copy.getContext("2d")!.drawImage(cv, 0, 0);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = scene.lift.grade ?? "saturate(1.25) contrast(1.1)"; c.drawImage(copy, 0, 0); c.restore();
      spotlight(c, scene.lift);
    } else light(c);
  }, [scene]);
  return <canvas ref={ref} style={{ width: T, height: T, display: "block" }} />;
}
/** v5's light: a soft spotlight on the hero, everything else falling away into a gentle vignette. */
function spotlight(c: CanvasRenderingContext2D, lift: Lift) {
  const [x, y, r] = lift.spot;
  const g = c.createRadialGradient(x, y, r * 0.35, x, y, r * 2.1);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.55, "rgba(0,0,0,0.22)"); g.addColorStop(1, "rgba(0,0,0,0.6)");
  c.fillStyle = g; c.fillRect(0, 0, T, T);
  const w = c.createRadialGradient(x, y, 0, x, y, r);
  w.addColorStop(0, "rgba(255,246,228,0.14)"); w.addColorStop(1, "rgba(255,246,228,0)");
  c.save(); c.globalCompositeOperation = "screen"; c.fillStyle = w; c.fillRect(0, 0, T, T); c.restore();
}
function SpotShade({ lift }: { lift: Lift }) {
  const [x, y, r] = lift.spot;
  return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: `radial-gradient(circle at ${x}px ${y}px, rgba(255,246,228,.14) 0, transparent ${r}px), radial-gradient(circle at ${x}px ${y}px, transparent ${r * 0.4}px, rgba(0,0,0,.22) ${r * 1.15}px, rgba(0,0,0,.6) ${r * 2.1}px)` }} />;
}
function Shade() {
  return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(90% 90% at 22% 8%, rgba(255,248,236,.08), transparent 60%), radial-gradient(85% 85% at 50% 45%, transparent 55%, rgba(0,0,0,.32))" }} />;
}

export async function mountScenes(): Promise<string[]> {
  const ALL: Record<string, V4Scene> = { ...V4, ...Object.fromEntries(Object.entries(V5).map(([k, v]) => [`${k}-5`, v])) };
  const ids = Object.keys(ALL);
  await Promise.all(["breaker", "pool", "freecell", "skyline"].map((t) => preloadGameArt(t).catch(() => undefined)));
  const { sportsSprite } = await import("@/lib/arcade/sportsSprites");
  for (let i = 0; i < 200 && !sportsSprite("pool", "table"); i++) await new Promise((r) => setTimeout(r, 50));
  await document.fonts.ready;
  const host = document.createElement("div");
  host.style.cssText = `position:absolute;left:0;top:0;z-index:99999;display:grid;grid-template-columns:repeat(4,${T}px);gap:16px;padding:16px;background:#222`;
  document.body.appendChild(host);
  document.documentElement.style.overflow = "visible"; document.body.style.overflow = "visible";
  flushSync(() => createRoot(host).render(<>{ids.map((id) => {
    const s = ALL[id]!;
    return (
      <div key={id} data-v4={id} style={{ position: "relative", width: T, height: T, overflow: "hidden", background: s.kind === "dom" ? s.bg : "#000", contain: "strict" }}>
        {s.kind === "canvas" ? <CanvasBox scene={s} /> : <><div style={{ position: "absolute", inset: 0, filter: s.lift ? (s.lift.grade ?? "saturate(1.2) contrast(1.08)") : undefined }}>{s.render()}</div>{s.lift ? <SpotShade lift={s.lift} /> : <Shade />}</>}
      </div>
    );
  })}</>));
  for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r(null)));
  for (const a of document.getAnimations()) { try { a.finish(); } catch { a.cancel(); } }
  await new Promise((r) => setTimeout(r, 2500));
  return ids;
}
