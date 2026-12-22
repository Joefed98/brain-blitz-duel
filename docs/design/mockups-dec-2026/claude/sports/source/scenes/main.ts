import { makeCtx, type Shot } from "./kit";
const q = new URLSearchParams(location.search);
const w = Number(q.get("w")),
  h = Number(q.get("h")),
  ratio = Number(q.get("dpr") ?? 2);
const stage = document.getElementById("stage")!;
stage.style.width = `${w}px`;
stage.style.height = `${h}px`;
const canvas = document.createElement("canvas");
canvas.style.cssText = `position:absolute;inset:0;width:${w}px;height:${h}px`;
const hud = document.createElement("div");
hud.style.cssText = "position:absolute;inset:0";
stage.append(canvas, hud);
export async function go(shots: Shot[]): Promise<void> {
  try {
    const c = makeCtx(canvas, hud, { w, h });
    await document.fonts.load("700 16px Archivo");
    await shots.find((s) => s.name === q.get("shot"))!.run(c);
    c.host.render(w, h, ratio);
    const i = c.host.renderer.info.render;
    (window as never as { __info: unknown }).__info = { calls: i.calls, triangles: i.triangles };
    // read back at once: the engine does not keep its drawing buffer
    const im = document.createElement("img");
    im.style.cssText = canvas.style.cssText;
    im.src = canvas.toDataURL("image/png");
    await im.decode();
    canvas.replaceWith(im);
  } catch (e) {
    console.error("SHOT FAILED", e instanceof Error ? e.stack : e);
    (window as never as { __err: string }).__err = String(e);
  }
  (window as never as { __done: boolean }).__done = true;
}
