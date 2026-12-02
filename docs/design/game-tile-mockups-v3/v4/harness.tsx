/** Browser side of run.ts: mounts every v4 scene in its own 208 px box (scenes.tsx). A design tool, never imported by the app. */
import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";

import { preloadGameArt } from "@/lib/arcade/gameArt.renderer";

import { T, V4, light, type V4Scene } from "./scenes";

function CanvasBox({ scene }: { scene: Extract<V4Scene, { kind: "canvas" }> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const cv = ref.current, c = cv?.getContext("2d");
    if (!cv || !c) return;
    cv.width = cv.height = T * 2; c.setTransform(2, 0, 0, 2, 0, 0); c.imageSmoothingEnabled = true;
    c.fillStyle = "#000"; c.fillRect(0, 0, T, T);
    scene.bg?.(c); scene.paint(c, 2); light(c);
  }, [scene]);
  return <canvas ref={ref} style={{ width: T, height: T, display: "block" }} />;
}
function Shade() {
  return <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "radial-gradient(90% 90% at 22% 8%, rgba(255,248,236,.08), transparent 60%), radial-gradient(85% 85% at 50% 45%, transparent 55%, rgba(0,0,0,.32))" }} />;
}

export async function mountScenes(): Promise<string[]> {
  const ids = Object.keys(V4);
  await Promise.all(["breaker", "pool", "freecell", "skyline"].map((t) => preloadGameArt(t).catch(() => undefined)));
  const { sportsSprite } = await import("@/lib/arcade/sportsSprites");
  for (let i = 0; i < 200 && !sportsSprite("pool", "table"); i++) await new Promise((r) => setTimeout(r, 50));
  await document.fonts.ready;
  const host = document.createElement("div");
  host.style.cssText = `position:absolute;left:0;top:0;z-index:99999;display:grid;grid-template-columns:repeat(4,${T}px);gap:16px;padding:16px;background:#222`;
  document.body.appendChild(host);
  document.documentElement.style.overflow = "visible"; document.body.style.overflow = "visible";
  flushSync(() => createRoot(host).render(<>{ids.map((id) => {
    const s = V4[id]!;
    return (
      <div key={id} data-v4={id} style={{ position: "relative", width: T, height: T, overflow: "hidden", background: s.kind === "dom" ? s.bg : "#000", contain: "strict" }}>
        {s.kind === "canvas" ? <CanvasBox scene={s} /> : <><div style={{ position: "absolute", inset: 0 }}>{s.render()}</div><Shade /></>}
      </div>
    );
  })}</>));
  for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r(null)));
  for (const a of document.getAnimations()) { try { a.finish(); } catch { a.cancel(); } }
  await new Promise((r) => setTimeout(r, 2500));
  return ids;
}
