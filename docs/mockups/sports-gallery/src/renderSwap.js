// "Render vs live": the same page and HUD, with the live canvas swapped for a Blender (Cycles) render of the same
// moment (?render=1), and a hook the render script uses to export the scene at that moment as glTF.
import { THREE, Q } from "./kit.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

export function renderSwap(name, scene, camera, renderer) {
  window.__exportScene = async () => {
    const glb = await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true });
    const bytes = new Uint8Array(glb);
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    camera.updateMatrixWorld();
    return { glb: btoa(s), camera: { matrix: camera.matrixWorld.elements, fov: camera.fov, aspect: camera.aspect }, info: { ...renderer.info.render, ...renderer.info.memory } };
  };
  if (Q.get("note")) note(name, Q.get("note"));
  if (!Q.has("render")) return;
  const cv = document.getElementById("scene");
  const img = document.createElement("img");
  const w = innerWidth;
  const h = innerHeight;
  img.src = `assets/render-${name}-${w}x${h}.webp`;
  img.alt = "";
  img.style.cssText = getComputedStyle(cv).cssText || "";
  img.style.position = "absolute";
  img.style.left = cv.offsetLeft + "px";
  img.style.top = cv.offsetTop + "px";
  img.style.width = cv.clientWidth + "px";
  img.style.height = cv.clientHeight + "px";
  img.style.zIndex = 0;
  cv.after(img);
  cv.style.visibility = "hidden";
  window.__texWanted = (window.__texWanted || 0) + 1;
  img.onload = () => (window.__texLoaded = (window.__texLoaded || 0) + 1);
}

// What each version costs and what the live one loses (measured here: sizes, render times, draw calls; the iPhone 11
// line is an estimate for Joe to confirm on the phone).
const NOTES = {
  "cue-render": [
    "Blender render (Cycles, 96 samples, denoised)",
    "<b>27 KB</b> WebP for this 780 × 1584 frame (23 KB at 375 × 667), 1.5 min to render on 4 CPU cores. On an iPhone 11 it is only an image: no GPU cost at all. But it is one fixed camera: the rolling balls, the win close-up and the dimmed loss would each need their own frames or sprites over it.",
  ],
  "cue-live": [
    "Live three.js",
    "<b>About 195 KB</b> gzipped for the page, of which three.js is about 170 KB and is shared by every 3D game; no image files (cloth, wood and balls are drawn in code at load). 62 draw calls, 28k triangles, three soft-shadow lamps. An iPhone 11 should hold 60 fps at 2× pixels (to confirm on the phone). <b>It loses:</b> bounce light (the felt's green on the rails), soft contact shadows, the lamp reflected in every ball, the cloth's sheen.",
  ],
  "curl-render": [
    "Blender render (Cycles, 96 samples, denoised)",
    "<b>85 KB</b> WebP for this 780 × 1584 frame (76 KB at 375 × 667), 2.4 min to render. As an image it costs an iPhone 11 nothing, but the throw camera travels with the stone: as renders that is a 4 s clip (about 120 frames, several MB) or a fixed background with a flat stone sprite, which loses the travelling camera and the cut to the house.",
  ],
  "curl-live": [
    "Live three.js",
    "<b>About 196 KB</b> gzipped for the page (three.js about 170 KB of it, shared), plus the 115 KB arena crowd image. 51 draw calls, 12k triangles, one shadow map. An iPhone 11 should hold 60 fps at 2× pixels (to confirm on the phone). <b>It loses:</b> the crowd mirrored in the ice (a real mirror would cost a second pass of the scene each frame), the granite's soft studio highlights, light falling off along the sheet.",
  ],
};

function note(name, mode) {
  const [title, body] = NOTES[`${name}-${mode}`] || [];
  if (!title) return;
  const n = document.createElement("div");
  n.className = "note";
  n.style.bottom = "86px";
  n.innerHTML = `<div class="t">${title.toUpperCase()}</div>${body}`;
  document.getElementById("hud").appendChild(n);
}
