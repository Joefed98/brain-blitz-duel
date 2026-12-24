/** The 3D Captain in a studio, on the repo's own engine: his master pictures (studio3d.mjs). */
import { Color, DirectionalLight, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, SphereGeometry, BackSide, Vector3 as Vec } from "three";
import { createHost } from "@/lib/three/host";
import { loadProps } from "@/lib/three/loader";
import { cameraMatrices, type Vec3 } from "@/lib/three/projection";
import { captain } from "./captain3d";

/** A dark room with soft boxes: what the armour and the glass have to reflect. */
function room(kind: string) {
  const s = new Scene(), day = kind === "day";
  s.add(new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ color: day ? "#7D8FA8" : "#262C38", side: BackSide })));
  const box = (x: number, y: number, z: number, w: number, h: number, c: string, k: number) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.lookAt(0, 1, 0); s.add(m); };
  box(-7, 8, 7, 6, 8, "#FFF6EA", 9); box(8, 4, 3, 2.4, 9, "#CFE0FF", 6); box(-9, 3, -5, 2, 9, "#BFD6FF", 7); box(7, 6, -8, 3, 8, "#FFE9CF", 8); box(0, 12, 0, 8, 8, "#FFFFFF", 2.6); box(0, -6, 4, 14, 6, "#8C97AC", 0.7);
  return s;
}
export interface Pic { pose: string; yaw: number; elev?: number; w: number; h: number; ratio: number; k: number; look: Vec3; floor?: boolean; room?: string; head?: string }
export async function shoot(canvas: HTMLCanvasElement, s: Pic): Promise<void> {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => {}, { alpha: true })!, { scene, renderer } = host;
  scene.environment = new PMREMGenerator(renderer).fromScene(room(s.room ?? "studio"), 0.03).texture;
  scene.environmentIntensity = 0.85;
  renderer.toneMappingExposure = 0.92;
  scene.add(new HemisphereLight("#DCE6FF", "#6A6258", 0.55));
  const cap = await loadProps(`/captain-${s.pose}.glb`), him = captain(cap, { air: 0.5 });
  him.rotation.y = -Math.PI / 2 + (s.yaw * Math.PI) / 180; // 0: he looks at us
  scene.add(him);
  const lamp = (c: string, k: number, at: Vec3, cast = false) => {
    const l = new DirectionalLight(c, k);
    l.position.set(...at); l.target.position.set(0, 1, 0);
    if (cast) { l.castShadow = true; Object.assign(l.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 1, far: 22 }); l.shadow.mapSize.set(4096, 4096); l.shadow.radius = 5; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; }
    scene.add(l, l.target);
  };
  lamp("#FFF3E2", 2.5, [-4, 10, 6], true); lamp("#BFD4FF", 1.7, [7, 4, -6]); lamp("#D9E6FF", 1.3, [-7, 5, -7]); lamp("#FFFFFF", 0.7, [3, 2, 9]);
  if (s.k < 200) { lamp("#A9C4FF", 5.5, [6, 0.5, -5]); lamp("#A9C4FF", 5.5, [-6, 0.5, -5]); lamp("#C9D8FF", 1.6, [0, -2, 8]); } // the phone pictures: more light from behind and below, so black boots read on a dark game
  if (s.floor) { const sm = new ShadowMaterial({ opacity: 0.5, color: "#0A0E1A" });
    sm.onBeforeCompile = (g) => { g.vertexShader = "varying vec2 vF;\n" + g.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvF = position.xy;"); g.fragmentShader = "varying vec2 vF;\n" + g.fragmentShader.replace("#include <fog_fragment>", "gl_FragColor.a *= (1.0 - smoothstep(0.15, 0.8, length(vF)));\n#include <fog_fragment>"); };
    const f = new Mesh(new PlaneGeometry(6, 6), sm); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f); }
  if (s.head) { // close on the helmet
    him.updateMatrixWorld(true);
    const g = cap.get("shellhelm")!.geometry; g.computeBoundingBox();
    const c = g.boundingBox!.getCenter(new Vec()).applyMatrix4(him.matrixWorld);
    s = { ...s, look: [c.x, c.y - 0.045, c.z] };
  }
  // a long lens: `k` px a unit at him
  const D = 9, el = ((s.elev ?? 5) * Math.PI) / 180, eye: Vec3 = [s.look[0], s.look[1] + D * Math.sin(el), s.look[2] + D * Math.cos(el)];
  const fov = (2 * Math.atan(s.h / s.k / 2 / D) * 180) / Math.PI;
  host.setCamera(cameraMatrices({ eye, target: s.look, up: el > 1.2 ? [0, 0, -1] : [0, 1, 0], fovY: fov, near: 0.5, far: 40, centreDown: 0.5 }, s.w, s.h));
  host.render(s.w, s.h, s.ratio);
}
(window as unknown as { shoot: typeof shoot }).shoot = shoot;
