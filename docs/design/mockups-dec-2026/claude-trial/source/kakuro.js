/* Kakuro: porcelain squares and emerald clues, modelled and lit in the repo's 3D engine; the same board carries the finishes. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createHost } from "@/lib/three/host";
import { cameraMatrices } from "@/lib/three/projection";
import { W, H, SS, frame, world, canvas, header, rng, lerp, clamp, smooth, done } from "./kit.js";
window.__DUELZ_3D_FULL__ = true; await document.fonts.load('700 40px "Archivo"'); await document.fonts.ready;
const FONT = getComputedStyle(document.querySelector("#hd") ?? document.body).fontFamily || "sans-serif", C = 63, OY = 315;
// The deal: digit 2 is out, 6 may be used once (one answer; see README).
const SOL = ["#19#14", "#57389", "##879#", "#76543", "#13#74"], ACROSS = { "1,0": 10, "1,3": 5, "2,0": 32, "3,1": 24, "4,0": 25, "5,0": 4, "5,3": 11 }, DOWN = { "0,1": 6, "0,2": 33, "0,4": 29, "0,5": 13, "1,3": 15, "3,1": 8, "3,5": 7 };
const sol = (r, c) => (r && SOL[r - 1][c] !== "#" ? +SOL[r - 1][c] : 0), px = (c) => (c - 2.5) * C, pz = (r) => (r - 2.5) * C;
const runOf = (r, c, dr, dc) => { while (sol(r - dr, c - dc)) (r -= dr), (c -= dc); const o = []; while (r < 6 && c < 6 && sol(r, c)) (o.push([r, c])), (r += dr), (c += dc); return o; };
const cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; world().append(cv);
const host = createHost(cv, () => {}), { renderer, scene, camera } = host, col = (h) => new THREE.Color(h);
function face(draw) { const g = canvas(C, C, 8); g.clearRect(0, 0, C, C); draw(g); const t = new THREE.CanvasTexture(g.canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; }
const text = (g, s, x, y, z, c, w = 700) => { g.font = `${w} ${z}px ${FONT}`; g.fillStyle = c; g.textAlign = "center"; g.textBaseline = "alphabetic"; const m = g.measureText(s); g.fillText(s, x, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); };
function decal(t, x, y, z, { glow = 0, parent = scene, size = C } = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: new THREE.Color(1 + glow, 1 + glow, 1 + glow), toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m; }
const box = (w, h, d, r, m) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, r), m); o.castShadow = o.receiveShadow = true; return o; };
const phys = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: col(c), roughness: 0.42, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.16, ...o });
const INK = "#0b2a26", IVORY = "#fff6e4";
export async function board(o) {
  const { state = {}, cam, bloom = 0.18 } = o; renderer.setPixelRatio(SS); renderer.setSize(W, H, false); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.setCamera(cameraMatrices(cam, W, H));
  { const g = canvas(W, H, SS), a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, "#0f5a50"); a.addColorStop(0.45, "#0a3f3c"); a.addColorStop(1, "#052224"); g.fillStyle = a; g.fillRect(0, 0, W, H); const b = g.createRadialGradient(90, 60, 0, 90, 60, 520); b.addColorStop(0, "rgba(120,235,200,0.32)"); b.addColorStop(1, "rgba(120,235,200,0)"); g.fillStyle = b; g.fillRect(0, 0, W, H); const t = new THREE.CanvasTexture(g.canvas); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
  const e = canvas(512, 256, 1), g = e.createLinearGradient(0, 0, 0, 256); for (const [k, c] of [[0, "#3c5a54"], [0.22, "#7fb5a8"], [0.5, "#2a6a62"], [1, "#062020"]]) g.addColorStop(k, c); e.fillStyle = g; e.fillRect(0, 0, 512, 256); e.fillStyle = "#ffffff"; e.filter = "blur(6px)"; e.fillRect(60, 20, 130, 34); e.fillRect(320, 40, 60, 20); const et = new THREE.CanvasTexture(e.canvas); et.mapping = THREE.EquirectangularReflectionMapping; et.colorSpace = THREE.SRGBColorSpace; scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(et).texture; scene.environmentIntensity = o.env ?? 0.55;
  const s = new THREE.DirectionalLight("#fff4e2", o.sun ?? 3.5); s.position.set(-230, 420, -260); s.castShadow = true; s.shadow.mapSize.set(4096, 4096); Object.assign(s.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 1400 }); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.6; s.shadow.radius = 5; scene.add(s, s.target);
  const tray = box(C * 6 + 5, 16, C * 6 + 5, 7, phys("#04201f", { roughness: 0.5 })); if (!o.holes) { tray.position.y = -9; scene.add(tray); } else { for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (!o.holes(r, c)) { const b = box(C + 0.6, 40, C + 0.6, 2, phys("#04201f", { roughness: 0.5 })); b.position.set(px(c), -21, pz(r)); scene.add(b); } }
  const M = { em: phys("#067a54", { clearcoat: 0.6, roughness: 0.4 }), dk: phys("#034534", { roughness: 0.6, clearcoat: 0.3, envMapIntensity: 0.5 }), iv: phys(IVORY) };
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
    const v = sol(r, c), x = px(c), z = pz(r), k = `${r},${c}`, a = ACROSS[k], d = DOWN[k];
    if (!v) {
      const h = a || d ? 7 : 4, y = o.clueY?.(r, c) ?? 0, t = box(C - 2, h, C - 2, 3, a || d ? M.em : M.dk); t.position.set(x, h / 2 - 1 + y, z); scene.add(t); if (!a && !d) continue;
      const la = o.lit?.(r, c, "a"), ld = o.lit?.(r, c, "d"); decal(face((q) => { q.strokeStyle = "rgba(2,26,22,0.75)"; q.lineWidth = 1.7; q.beginPath(); q.moveTo(4, 4); q.lineTo(C - 4, C - 4); q.stroke(); q.strokeStyle = "rgba(160,255,220,0.30)"; q.lineWidth = 0.8; q.beginPath(); q.moveTo(5.4, 4); q.lineTo(C - 4, C - 5.4); q.stroke(); for (const [n, X, Y, on] of [[a, 43, 19, la], [d, 20, 45, ld]]) if (n) { const cl = on ? (o.gold ? "#ffd76a" : "#7dffc4") : "#eafff6"; if (on) { q.shadowColor = o.gold ? "#ffb52e" : "#2dffa4"; q.shadowBlur = 40; } text(q, String(n), X, Y, 20, cl); q.shadowBlur = 0; } }), x, h - 0.9 + y, z, { glow: (la || ld) && o.gold ? 0.35 : 0 }); continue;
    }
    const st = state(r, c, v); if (!st) continue; const { y = 0, tilt, tone, digit, notes, stack = 1, em = 0, emc = "#ffb84a", dy = 0 } = st, g2 = new THREE.Group(); g2.position.set(x + (st.dx ?? 0), y + dy, z + (st.dz ?? 0)); if (tilt) g2.rotation.set(...tilt); scene.add(g2);
    const ST = stack > 1 ? (o.step ?? 21) : 13.4, bh = ST - 1.4; for (let i = 0; i < stack; i++) { const m = tone || em ? phys(tone ?? IVORY, { emissive: col(emc), emissiveIntensity: em * (stack > 1 ? lerp(1.0, 0.12, i / stack) : 1) }) : M.iv, b = box(C - 4, bh, C - 4, 3.5, m); b.position.y = bh / 2 + i * ST; g2.add(b); if (i < stack - 1) { const q = box(C - 9, 2.4, C - 9, 1, new THREE.MeshBasicMaterial({ color: col(emc).multiplyScalar(o.seam ?? 1.6) })); q.castShadow = false; q.position.y = bh + 0.6 + i * ST; g2.add(q); } }
    const top = bh + 0.2 + (stack - 1) * ST; if (digit) decal(face((q) => text(q, String(digit), C / 2, C / 2, 36, st.ink ?? INK, 700)), 0, top, 0, { parent: g2 }); if (notes) decal(face((q) => notes.forEach((n) => text(q, String(n), 14.5 + ((n - 1) % 3) * 17, 15 + Math.floor((n - 1) / 3) * 16.5, 13, "#167a66", 700))), 0, top, 0, { parent: g2 });
    if (st.sel) { const s2 = new THREE.Shape(), q = (sh, w, rr) => { sh.moveTo(-w + rr, -w); sh.lineTo(w - rr, -w); sh.quadraticCurveTo(w, -w, w, -w + rr); sh.lineTo(w, w - rr); sh.quadraticCurveTo(w, w, w - rr, w); sh.lineTo(-w + rr, w); sh.quadraticCurveTo(-w, w, -w, w - rr); sh.lineTo(-w, -w + rr); sh.quadraticCurveTo(-w, -w, -w + rr, -w); }; q(s2, 28.5, 6); const ho = new THREE.Path(); q(ho, 25.3, 4); s2.holes.push(ho); const rg = new THREE.Mesh(new THREE.ShapeGeometry(s2, 12), new THREE.MeshBasicMaterial({ color: "#12c9a0", toneMapped: false })); rg.rotation.x = -Math.PI / 2; rg.position.y = top + 0.3; g2.add(rg); }
  }
  await o.extra?.();
  const cp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 8 })); cp.setPixelRatio(1); cp.setSize(W * SS, H * SS); cp.addPass(new RenderPass(scene, camera)); if (bloom) cp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), bloom, 0.55, 1.0)); cp.addPass(new OutputPass()); cp.render();
}
const D0 = H / 2 / Math.tan((14 * Math.PI) / 360), FLAT = { eye: [0, D0 + 12, H / 2 - OY + 0.01], target: [0, 0, H / 2 - OY], up: [0, 0, -1], fovY: 14, near: 50, far: 9000 };
/** The keys: 57 by 60, digit 2 out of play (its cap gone), a small badge on the one 6. */
function keys({ six = 1, pen = false } = {}) {
  const g = canvas(), w = 57.2, h = 60, X = (i) => 6 + i * (w + 6.96), Y = [640, 707]; g.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; world().append(g.canvas);
  const cap = (x, y, cw, lit) => { g.save(); g.shadowColor = "rgba(0,14,14,0.55)"; g.shadowBlur = 8 * SS; g.shadowOffsetY = 4 * SS; g.fillStyle = "#05302b"; g.beginPath(); g.roundRect(x, y + 3, cw, h - 3, 11); g.fill(); g.restore(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, lit ? "#2ad0a6" : "#1d7d69"); q.addColorStop(1, lit ? "#13977a" : "#11574b"); g.fillStyle = q; g.beginPath(); g.roundRect(x, y, cw, h - 4, 11); g.fill(); g.strokeStyle = "rgba(190,255,232,0.45)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 9, y + 0.8); g.lineTo(x + cw - 9, y + 0.8); g.stroke(); };
  const t = (s, x, y, z, c) => text(g, s, x, y, z, c, 700);
  for (let n = 1; n <= 9; n++) { const i = n <= 5 ? n - 1 : n - 6, x = X(i), y = Y[n <= 5 ? 0 : 1], off = n === 2 || (n === 6 && !six); if (off) { g.save(); g.fillStyle = "rgba(1,20,20,0.55)"; g.beginPath(); g.roundRect(x, y, w, h - 1, 11); g.fill(); g.clip(); g.strokeStyle = "rgba(0,8,8,0.8)"; g.lineWidth = 5; g.filter = `blur(${2 * SS}px)`; g.beginPath(); g.roundRect(x - 1, y - 1, w + 2, h + 3, 11); g.stroke(); g.restore(); t(String(n), x + w / 2, y + h / 2 - 1, 26, "rgba(160,215,200,0.34)"); } else { cap(x, y, w); t(String(n), x + w / 2, y + h / 2 - 2, 28, "#ffffff"); } if (n === 6) { const bx = x + w - 11, by = y + 10; g.save(); g.shadowColor = "rgba(0,10,10,0.6)"; g.shadowBlur = 5 * SS; g.fillStyle = six ? "#ffc94a" : "#4d6a62"; g.beginPath(); g.arc(bx, by, 10, 0, 7); g.fill(); g.restore(); t(String(six), bx, by, 13, six ? "#3a2400" : "#0a2622"); } }
  cap(X(5), Y[0], w, pen); g.save(); g.translate(X(5) + w / 2, Y[0] + 28); g.rotate(0.7); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-4.2, -15, 8.4, 5, 1.8); g.fill(); g.fillRect(-4.2, -8.4, 8.4, 15.5); g.beginPath(); g.moveTo(-4.2, 8.6); g.lineTo(4.2, 8.6); g.lineTo(0, 16); g.fill(); g.restore();
  const bx = X(4), bw = w * 2 + 6.96; cap(bx, Y[1], bw); g.save(); g.translate(bx + bw / 2, Y[1] + 28); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-18, 0); g.lineTo(-8, -11); g.lineTo(15, -11); g.quadraticCurveTo(18, -11, 18, -8); g.lineTo(18, 8); g.quadraticCurveTo(18, 11, 15, 11); g.lineTo(-8, 11); g.closePath(); g.fill(); g.strokeStyle = "#13614f"; g.lineWidth = 2.6; g.lineCap = "round"; g.beginPath(); g.moveTo(-1, -4.6); g.lineTo(8.2, 4.6); g.moveTo(8.2, -4.6); g.lineTo(-1, 4.6); g.stroke(); g.restore();
}
const HD = (o) => header({ id: "kakuro", name: "Kakuro", ...o });
const FILL = ["#19#14", "#57.8.", "##8..#", "#7...3", "#13#74"], at = (r, c) => { const f = FILL[r - 1][c]; return f === "." ? 0 : +f; }, SEL = [4, 2], inRun = (r, c) => runOf(...SEL, 0, 1).concat(runOf(...SEL, 1, 0)).some(([a, b]) => a === r && b === c);
const full = (r, c, k) => { const q = k === "a" ? runOf(r, c + 1, 0, 1) : runOf(r + 1, c, 1, 0); return q.length && q.every(([a, b]) => at(a, b)); };
const FR = {
  async mid() { await HD({ score: "", left: 0.62 }); await board({ cam: FLAT, lit: full, state: (r, c) => ({ digit: at(r, c), notes: r === 2 && c === 3 ? [3, 5] : r === 3 && c === 3 ? [7, 9] : null, tone: r === SEL[0] && c === SEL[1] ? "#ffffff" : inRun(r, c) ? "#a9f5d6" : null, sel: r === SEL[0] && c === SEL[1], y: r === SEL[0] && c === SEL[1] ? 3 : 0 }) }); keys(); },
};
if (FR[frame]) await FR[frame](); else { const m = await import("./kakuro-end.js"); await m.run({ board, HD, sol, at, full, runOf, px, pz, C, scene, THREE, keys }); }
await done();
