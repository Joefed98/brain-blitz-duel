import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
/** The crowd's cards: poses × coats, facing the camera and turned to its side, on one sheet. */
declare const window: { GLB: string; DONE?: string; CFG: { cw: number; ch: number; W: number; H: number } };
(async () => {
  const { cw, ch, W, H } = window.CFG;
  const bin = Uint8Array.from(atob(window.GLB), (c) => c.charCodeAt(0)).buffer;
  const g = await new GLTFLoader().parseAsync(bin, "");
  g.scene.updateMatrixWorld(true);
  const coats = ["#2c55c4", "#1d3b8f", "#e8b23a", "#d43a45", "#e9edf4", "#5b77b8", "#28406e", "#8c2f45"];
  const skins = ["#f0c5a4", "#d9a07c", "#a86f4c", "#7a4a30", "#e6b592"], hairs = ["#2a1c14", "#4a3222", "#16120f", "#8a6236", "#b9b2a8", "#2c3a66"];
  const trs = ["#3b4d7d", "#2b3658", "#56617f", "#6d6a74"], shoes = ["#e8ecf4", "#2a3352", "#8a93ad"];
  const poses = ["sit", "clap", "up"], yaws = [Math.PI, Math.PI + 0.95];
  const c = document.createElement("canvas"); document.body.appendChild(c);
  const r = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false });
  const cols = coats.length, rows = poses.length * yaws.length;
  r.setPixelRatio(1); r.setSize(cw * cols, ch * rows); r.setClearColor(0, 0); r.autoClear = false; r.clear();
  r.toneMapping = T.NeutralToneMapping;
  const cam = new T.OrthographicCamera(-W / 2, W / 2, H, 0, 0.1, 20); cam.position.set(0, 0, 8);
  const s = new T.Scene();
  s.add(new T.HemisphereLight("#cfe0ff", "#3a5ba8", 1.15));
  const k = new T.DirectionalLight("#fff6e6", 2.3); k.position.set(-2, 6, 3.4); s.add(k);
  const e = new T.DirectionalLight("#8fc0ff", 0.9); e.position.set(3, 3, -2); s.add(e);
  const box: number[] = [];
  poses.forEach((p, pi) => yaws.forEach((yaw, yi) => coats.forEach((coat, i) => {
    const n = pi * 5 + i * 3 + yi;
    const G = new T.Group();
    g.scene.traverse((o) => {
      const m = o as T.Mesh; if (!m.isMesh) return;
      let q: T.Object3D | null = m; while (q && q.parent !== g.scene) q = q.parent;
      const nm = q?.name ?? ""; if (!nm.startsWith(p + "_")) return;
      const part = nm.slice(p.length + 1);
      const col = part === "coat" ? coat : part === "cskin" || part === "chand" ? skins[n % 5]! : part === "chair" ? hairs[n % 6]! : part === "ctr" ? trs[n % 4]! : shoes[n % 3]!;
      const x = new T.Mesh(m.geometry, new T.MeshStandardMaterial({ color: col, roughness: 0.85 })); x.applyMatrix4(m.matrixWorld); G.add(x);
    });
    if (!i && !yi) { const b = new T.Box3().setFromObject(G); box.push(b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z); }
    G.rotation.y = yaw + ((n * 37) % 11 - 5) * 0.03; s.add(G);
    const row = pi * 2 + yi;
    r.setViewport(i * cw, ch * (rows - 1 - row), cw, ch); r.setScissor(i * cw, ch * (rows - 1 - row), cw, ch); r.setScissorTest(true);
    r.render(s, cam); s.remove(G);
  })));
  console.log("boxes " + box.map((v) => v.toFixed(2)).join(" "), g.scene.children.map((c) => c.name).slice(0, 5).join());
  window.DONE = c.toDataURL("image/png");
})();
