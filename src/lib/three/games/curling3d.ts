/**
 * Curl Champ's 3D view (the signed redesign, gallery #715 round 3, Dec 2026; curlRev 5; display only, never read by the
 * sim or the server). Built procedurally after the gallery's three.js (docs/mockups/sports-gallery/src/curlScene.js on
 * the gallery branch): the lit arena (three sheets, the padded dividers with their cyan edge, the boards, the light rig
 * and the stands with every seat of the crowd drawn from a seed per stand), the granite stones (gold handles yours, red
 * theirs) drawn at the sim's own radius, and Captain Joulz as a jointed figure (black lacquer suit with gold piping,
 * gold gloves, boots and belt, the cyan visor) with a cloth cape pinned at his shoulders, simulated for display only.
 *
 * The cameras and every placement come from curling3dLayout.ts (three-free, so the bounds check projects the same
 * numbers). Over the world the stage's own HUD is drawn on the 2D canvas (CURL_PRESENT.overlay): the STONE chip, the
 * house view, the power bar, the red team's chip, the tap ripples, the CARRY chip and the finish words.
 *
 * In the world: the dotted aim line while aiming, the red team's path (dashed red, a ring where it stops) while it
 * shows, a gold ring under each stone of yours that counts as it settles, and at the end the house lit gold under your
 * counting stones (a win) or red rings glowing round the reds holding shot and your stones dimmed grey (a loss).
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Fog,
  FrontSide,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  RingGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
  CatmullRomCurve3,
  TubeGeometry,
  type Material,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { CU, CURL_AIM, CURL_OPP_SHOW, CURL_SLIDE, CURL_START_MAX, CURL_TRAVEL, CURL7_SLIDE_TICKS, CURL7_SWING_TICKS, curlHeldAt, CURLING_H_V5, CURLING_W, HOG_NEAR, TEAM_MINE, curlRedIntent, curlRedPath, type CurlingState } from "@/lib/arcade/curling";
import { CURL_PRESENT } from "@/lib/arcade/curling.renderer";
import { curlEndCounting, curlEndOutcome } from "@/lib/arcade/curlingFx";
import { createHost, type ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import { project } from "../projection";
import type { ThreeView, ThreeViewModule } from "../view";
import { CURL_RAIL_Z } from "@/lib/arcade/curlingView";
import { CURL3D_FAR_HOG, CURL3D_STONE_H, CURL3D_STONE_R, CURL3D_TEE, CURL3D_W, curl3dCamera, curl3dPoint, curl3dShot, curl3dStoneAt, curl3dStoneProfile } from "./curling3dLayout";

const W = CURL3D_W;
const TEE = CURL3D_TEE;
const R12 = 1.83;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => {
  const t = clamp(k, 0, 1);
  return t * t * (3 - 2 * t);
};

/** A seeded random stream (display only: the same crowd every time). */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { repeat?: [number, number]; srgb?: boolean } = {}): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g, w, h);
  const t = new CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

/** The ice: the far house, the near house's top, the hog, tee, back and centre lines, pebble and scratches. */
function iceTexture(): CanvasTexture {
  const Z0 = -8;
  const Z1 = TEE + 6;
  const PX = 64;
  const w = Math.round(W * PX);
  const h = Math.round((Z1 - Z0) * PX);
  return canvasTex(w, h, (g) => {
    const X = (x: number) => (x + W / 2) * PX;
    const Y = (z: number) => (z - Z0) * PX;
    const R = rng(4);
    g.fillStyle = "#EEF3F8";
    g.fillRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, "rgba(120,150,190,0.18)");
    gr.addColorStop(0.2, "rgba(120,150,190,0)");
    gr.addColorStop(0.8, "rgba(120,150,190,0)");
    gr.addColorStop(1, "rgba(120,150,190,0.18)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    const rings: [number, string][] = [
      [R12, "#1F63C9"],
      [1.22, "#F4F7FB"],
      [0.61, "#D42A3C"],
      [0.15, "#F4F7FB"],
    ];
    for (const z of [TEE, (HOG_NEAR - 3475) / 100]) {
      for (const [r, c] of rings) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(X(0), Y(z), r * PX, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.fillStyle = "#D42A3C";
    g.fillRect(0, Y(0) - 4, w, 8);
    g.fillRect(0, Y(CURL3D_FAR_HOG) - 4, w, 8);
    g.fillStyle = "#26324A";
    g.fillRect(0, Y(TEE) - 1.2, w, 2.4);
    g.fillRect(0, Y(TEE + R12) - 1.2, w, 2.4);
    g.fillRect(X(0) - 1, 0, 2, h);
    for (let i = 0; i < w * h * 0.03; i++) {
      const a = R() * 0.07;
      g.fillStyle = R() > 0.5 ? `rgba(255,255,255,${a * 2})` : `rgba(60,80,110,${a})`;
      const s = 1 + R() * 1.4;
      g.fillRect(R() * w, R() * h, s, s);
    }
    g.strokeStyle = "rgba(90,110,140,0.08)";
    for (let i = 0; i < 120; i++) {
      g.lineWidth = 0.6 + R();
      const x = R() * w;
      const y = R() * h;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (R() - 0.5) * 30, y + 60, x + (R() - 0.5) * 40, y + 140 + R() * 200);
      g.stroke();
    }
  });
}

/** One stand's crowd, every seat drawn from the stand's own seed (the gallery's crowdTex, at 20 px a seat). */
function crowdTex(seed: number, widthM: number, slopeM: number): CanvasTexture {
  const R = rng(seed);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(R() * a.length)]!;
  const team = ["#D8314C", "#F2C75C", "#2F6FE0"];
  const cols = Math.round(widthM / 0.55);
  const rows = Math.round(slopeM / 0.78);
  const Wt = Math.min(2048, cols * 20);
  const sw = Wt / cols;
  const rh = Math.round(sw * 1.6);
  const Ht = Math.min(1024, rows * rh);
  const skins = ["#F3CFB3", "#EAB894", "#D49A74", "#B57A55", "#8A5638", "#5E3A26"];
  const hairs = ["#1C1410", "#3A2516", "#6B4A2B", "#B88A4A", "#D9C08A", "#8A8A8A", "#A33A1E"];
  const shirts = ["#E8E8EC", "#26324F", "#4A5468", "#7A2230", "#1F6B4A", "#C8A050", "#3A3A3A", "#6A7FB0", "#B0B8C8", "#8A5A9A", "#D87A2A", "#2A8AA0"];
  return canvasTex(Wt, Ht, (g) => {
    g.fillStyle = "#141A2A";
    g.fillRect(0, 0, Wt, Ht);
    const blockOf: (string | null)[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: (string | null)[] = [];
      let c = 0;
      while (c < cols) {
        const len = 4 + Math.floor(R() * 14);
        const col = R() < 0.45 ? pick(team) : null;
        for (let i = 0; i < len && c < cols; i++, c++) row.push(col);
      }
      blockOf.push(row);
    }
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      g.fillStyle = r % 2 ? "#1B2338" : "#1E2740";
      g.fillRect(0, y0 + rh * 0.78, Wt, rh * 0.22);
      for (let c = 0; c < cols; c++) {
        const x = c * sw + (R() - 0.5) * sw * 0.18;
        const cx = x + sw / 2;
        g.fillStyle = "#24477A";
        g.fillRect(x + sw * 0.1, y0 + rh * 0.52, sw * 0.8, rh * 0.3);
        if (R() < 0.06) continue;
        const tall = 0.9 + R() * 0.2;
        const standing = R() < 0.12;
        const top = y0 + rh * (standing ? 0.12 : 0.3) * (2 - tall);
        const block = blockOf[r]![c] ?? null;
        const shirt = block && R() < 0.85 ? block : pick(shirts);
        g.fillStyle = shirt;
        const bw = sw * (0.62 + R() * 0.16);
        g.beginPath();
        g.roundRect(cx - bw / 2, top + rh * 0.22, bw, rh * 0.62, sw * 0.18);
        g.fill();
        if (R() < 0.3) {
          g.fillStyle = block ?? pick(team);
          g.fillRect(cx - bw * 0.42, top + rh * 0.22, bw * 0.84, rh * 0.06);
        }
        if (R() < 0.1) {
          g.fillStyle = shirt;
          g.fillRect(cx - bw / 2 - sw * 0.04, top - rh * 0.12, sw * 0.12, rh * 0.38);
          g.fillRect(cx + bw / 2 - sw * 0.08, top - rh * 0.12, sw * 0.12, rh * 0.38);
        }
        const hr = sw * (0.17 + R() * 0.04);
        g.fillStyle = pick(skins);
        g.beginPath();
        g.arc(cx + (R() - 0.5) * sw * 0.08, top + rh * 0.12, hr, 0, Math.PI * 2);
        g.fill();
        const hat = R();
        g.fillStyle = hat < 0.28 ? (block ?? pick(shirts)) : pick(hairs);
        g.beginPath();
        g.arc(cx, top + rh * 0.12 - hr * 0.25, hr * (hat < 0.28 ? 1.05 : 0.98), Math.PI, 0);
        g.fill();
        if (R() < 0.04) {
          g.fillStyle = "#E8F4FF";
          g.fillRect(cx + bw * 0.3, top - rh * 0.04, sw * 0.16, rh * 0.14);
        }
      }
    }
    const lg = g.createLinearGradient(0, 0, 0, Ht);
    lg.addColorStop(0, "rgba(0,0,0,.35)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = lg;
    g.fillRect(0, 0, Wt, Ht);
  });
}

/** A stand: the seating slope (its crowd), the back wall and the side walls. */
function grandstand(tex: Texture, w: number, h: number, d: number): Group {
  const g = new Group();
  const shell = new MeshStandardMaterial({ color: 0x2a3550, roughness: 0.8 });
  const slope = Math.hypot(h, d);
  const face = new Mesh(new PlaneGeometry(w, slope), new MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, side: DoubleSide }));
  face.rotation.set(Math.atan2(d, h), Math.PI, 0);
  face.position.set(0, h / 2, d / 2);
  g.add(face);
  const back = new Mesh(new BoxGeometry(w, h + 3, 0.8), shell);
  back.position.set(0, (h + 3) / 2, d + 0.4);
  g.add(back);
  for (const s of [-1, 1]) {
    const side = new Mesh(new BoxGeometry(0.8, h + 3, d + 0.8), shell);
    side.position.set((s * w) / 2, (h + 3) / 2, d / 2);
    g.add(side);
  }
  return g;
}

/** The arena: the environment, the lights, the three sheets, dividers, boards, stands and the light rig. */
function buildRink(scene: Scene, host: ThreeHost, owned: { dispose(): void }[]): DirectionalLight {
  scene.background = new Color(0x070a14);
  scene.fog = new Fog(0x0b0f1c, 40, 90);
  const pmrem = new PMREMGenerator(host.renderer);
  const env = new Scene();
  env.background = new Color(0x10141f);
  const stripM = new MeshBasicMaterial({ color: 0xffffff });
  for (let i = -3; i <= 3; i++) {
    const s = new Mesh(new BoxGeometry(0.6, 0.1, 30), stripM);
    s.position.set(i * 2.2, 8, 0);
    env.add(s);
  }
  env.add(new Mesh(new BoxGeometry(40, 20, 40), new MeshBasicMaterial({ color: 0x2a3a62, side: BackSide })));
  const envTex = pmrem.fromScene(env, 0.03).texture;
  owned.push(envTex, pmrem);
  env.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh) {
      m.geometry.dispose();
      (m.material as Material).dispose();
    }
  });
  scene.environment = envTex;
  scene.add(new HemisphereLight(0xdfe9ff, 0x404a60, 1.1));
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 14, TEE - 4);
  key.target.position.set(0, 0, TEE - 6);
  if (host.renderer.shadowMap.enabled) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 22, bottom: -22, far: 50 });
    key.shadow.bias = -0.0003;
  }
  scene.add(key, key.target);

  const ice = iceTexture();
  owned.push(ice);
  const iceMat = new MeshPhysicalMaterial({ map: ice, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.55 });
  for (const k of [-1, 0, 1]) {
    const m = k === 0 ? iceMat : iceMat.clone();
    if (k !== 0) m.color = new Color(0xc8d2e2);
    const sheet = new Mesh(new PlaneGeometry(W, TEE + 14), m);
    sheet.rotation.set(-Math.PI / 2, 0, 0);
    sheet.position.set(k * (W + 0.35), 0, (TEE + 6 - 8) / 2);
    sheet.receiveShadow = true;
    scene.add(sheet);
  }
  const padM = new MeshStandardMaterial({ color: 0x142454, roughness: 0.6 });
  const edgeM = new MeshBasicMaterial({ color: 0x22e4ff, toneMapped: false });
  for (const s of [-1, 1]) {
    for (const k of [0.5, 1.5]) {
      const x = s * (W / 2 + 0.17 + (k - 0.5) * (W + 0.35));
      const pad = new Mesh(new BoxGeometry(0.22, 0.14, TEE + 14), padM);
      pad.position.set(x, 0.07, (TEE + 6 - 8) / 2);
      scene.add(pad);
      const edge = new Mesh(new BoxGeometry(0.03, 0.02, TEE + 14), edgeM);
      edge.position.set(x, 0.145, (TEE + 6 - 8) / 2);
      scene.add(edge);
    }
  }
  for (const s of [-1, 1]) {
    const board = new Mesh(new BoxGeometry(0.2, 1.1, TEE + 30), new MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.4 }));
    board.position.set(s * (W * 1.5 + 1.2), 0.55, TEE / 2);
    scene.add(board);
    const band = new Mesh(new PlaneGeometry(TEE + 30, 0.5), new MeshBasicMaterial({ color: 0x142454 }));
    band.position.set(s * (W * 1.5 + 1.09), 0.7, TEE / 2);
    band.rotation.y = (-s * Math.PI) / 2;
    scene.add(band);
    const tex = crowdTex(s > 0 ? 41 : 17, TEE + 40, Math.hypot(9, 9));
    owned.push(tex);
    const gs = grandstand(tex, TEE + 40, 9, 9);
    gs.position.set(s * (W * 1.5 + 3.2), 0, TEE / 2);
    gs.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    scene.add(gs);
  }
  const farTex = crowdTex(73, W * 3 + 10, Math.hypot(10, 9));
  owned.push(farTex);
  const far = grandstand(farTex, W * 3 + 10, 10, 9);
  far.position.set(0, 0, TEE + 7.5);
  scene.add(far);
  // The stand behind the thrower (seen in the house camera's edges and the aim camera's reflections).
  const fitM = new MeshBasicMaterial({ color: 0xfff8ec, toneMapped: false });
  const fitG = new BoxGeometry(0.5, 0.12, 1.6);
  for (let z = -4; z < TEE + 8; z += 4.5)
    for (const x of [-W, 0, W]) {
      const f = new Mesh(fitG, fitM);
      f.position.set(x, 9, z);
      scene.add(f);
    }
  const glow = new Mesh(new PlaneGeometry(W * 3 + 10, 1.2), new MeshBasicMaterial({ color: 0x2f4a94 }));
  glow.position.set(0, 13.6, TEE + 17);
  scene.add(glow);
  return key;
}

/** The granite's speckle. */
function graniteTex(): CanvasTexture {
  return canvasTex(256, 256, (g, w, h) => {
    const R = rng(9);
    g.fillStyle = "#808690";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const v = Math.floor(54 + R() * 184);
      g.fillStyle = `rgba(${v},${v + 2},${v + 6},${0.35 + R() * 0.5})`;
      // Occasional long pale crystals interrupt the finer dark grains.
      g.fillRect(R() * w, R() * h, 1 + R() * (v > 220 ? 5 : 2.2), 1 + R() * 2);
    }
  }, { repeat: [3, 1] });
}

interface StoneMesh {
  group: Group;
  body: Mesh;
  handle: Mesh[];
  mine: boolean;
}

/** One stone at the sim's radius: the lathe body, its running band, the handle and its cap. */
function buildStone(mine: boolean, granite: Texture): StoneMesh {
  const grp = new Group();
  const h = CURL3D_STONE_H;
  const r = CURL3D_STONE_R;
  const pts = curl3dStoneProfile().map(([x, y]) => new Vector2(x, y));
  const body = new Mesh(new LatheGeometry(pts, 40), new MeshPhysicalMaterial({ map: granite, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.07, envMapIntensity: 0.9 }));
  body.castShadow = true;
  grp.add(body);
  // The running band, a hair inside the widest point (so nothing drawn reaches past the collision circle).
  const band = new Mesh(new CylinderGeometry(r - 0.0005, r - 0.0005, 0.016, 40, 1, true), new MeshStandardMaterial({ color: 0x3a3f48, roughness: 0.4 }));
  band.position.y = h / 2;
  grp.add(band);
  const col = mine ? 0xe2b450 : 0xd8232f;
  const handleM = new MeshPhysicalMaterial({ color: col, roughness: 0.19, metalness: mine ? 0.48 : 0.1, clearcoat: 1, emissive: col, emissiveIntensity: 0 });
  const curve = new CatmullRomCurve3([new Vector3(0, h, -0.035), new Vector3(0, h + 0.05, -0.03), new Vector3(0, h + 0.06, 0.02), new Vector3(0, h + 0.05, 0.085)]);
  const handle = new Mesh(new TubeGeometry(curve, 16, 0.014, 8), handleM);
  grp.add(handle);
  const cap = new Mesh(new CylinderGeometry(0.032, 0.036, 0.012, 20), handleM);
  cap.position.y = h + 0.004;
  grp.add(cap);
  grp.visible = false;
  return { group: grp, body, handle: [handle, cap], mine };
}

/** A flat ring on the ice (a counting stone's gold ring, a red holding shot's red ring). */
function iceRing(inner: number, outer: number, color: number): Mesh {
  const m = new Mesh(new RingGeometry(inner, outer, 48), new MeshBasicMaterial({ color, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  m.renderOrder = 3;
  m.visible = false;
  return m;
}

/** A pool of light on the ice (the house lighting under a stone). */
function lightPool(tex: Texture, color: number, radius: number): Mesh {
  const m = new Mesh(new PlaneGeometry(radius * 2, radius * 2), new MeshBasicMaterial({ map: tex, color, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.005;
  m.renderOrder = 2;
  m.visible = false;
  return m;
}

/* ------------------------------------------------------------------ Captain Joulz */

/** Where the stone sits in his local frame (m down the sheet from his hips). */
const CAPTAIN_REACH = 0.66;
type Pose = Record<string, Vector3>;
const V3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
const POSES: Record<"aim" | "slide" | "follow", Pose> = {
  aim: {
    hip: V3(0, 0.5, -0.2), chest: V3(0, 0.64, -0.02), neck: V3(0, 0.73, 0.08), head: V3(0, 0.86, 0.2),
    sHip: V3(-0.08, 0.49, -0.18), sKnee: V3(-0.09, 0.42, 0.14), sAnkle: V3(-0.09, 0.08, 0.04), sToe: V3(-0.09, 0.03, 0.18),
    tHip: V3(0.08, 0.49, -0.22), tKnee: V3(0.15, 0.24, -0.36), tAnkle: V3(0.17, 0.08, -0.6), tToe: V3(0.17, 0.02, -0.5),
    rSh: V3(0.16, 0.69, 0.04), rEl: V3(0.13, 0.46, 0.3), rHand: V3(0.0, 0.27, 0.6),
    lSh: V3(-0.16, 0.69, 0.04), lEl: V3(-0.36, 0.52, 0.1), lHand: V3(-0.5, 0.38, 0.22), pad: V3(-0.66, 0.04, 0.62),
  },
  slide: {
    hip: V3(0, 0.4, -0.06), chest: V3(0, 0.56, 0.14), neck: V3(0, 0.65, 0.25), head: V3(0, 0.78, 0.38),
    sHip: V3(-0.08, 0.4, -0.04), sKnee: V3(-0.09, 0.36, 0.3), sAnkle: V3(-0.09, 0.08, 0.14), sToe: V3(-0.09, 0.03, 0.3),
    tHip: V3(0.08, 0.4, -0.08), tKnee: V3(0.14, 0.16, -0.48), tAnkle: V3(0.18, 0.07, -0.9), tToe: V3(0.19, 0.02, -1.02),
    rSh: V3(0.16, 0.6, 0.2), rEl: V3(0.12, 0.42, 0.44), rHand: V3(0.0, 0.27, 0.6),
    lSh: V3(-0.16, 0.6, 0.2), lEl: V3(-0.4, 0.5, 0.24), lHand: V3(-0.58, 0.34, 0.32), pad: V3(-0.76, 0.04, 0.76),
  },
  follow: {
    hip: V3(0, 0.43, -0.06), chest: V3(0, 0.6, 0.14), neck: V3(0, 0.7, 0.24), head: V3(0, 0.83, 0.36),
    sHip: V3(-0.08, 0.43, -0.04), sKnee: V3(-0.09, 0.38, 0.3), sAnkle: V3(-0.09, 0.08, 0.14), sToe: V3(-0.09, 0.03, 0.3),
    tHip: V3(0.08, 0.43, -0.08), tKnee: V3(0.14, 0.17, -0.48), tAnkle: V3(0.18, 0.07, -0.9), tToe: V3(0.19, 0.02, -1.02),
    rSh: V3(0.16, 0.65, 0.2), rEl: V3(0.12, 0.55, 0.5), rHand: V3(0.04, 0.48, 0.8),
    lSh: V3(-0.16, 0.65, 0.2), lEl: V3(-0.4, 0.52, 0.22), lHand: V3(-0.6, 0.36, 0.28), pad: V3(-0.78, 0.04, 0.72),
  },
};
/** He holds the handle this long into the slide (s; the mockup's RELEASE), then lets go and glides. */
export const RELEASE_S = 0.9;
/** After the release he fades out over this window (s), gone before the mockup's 1.4 s frame. */
const CAPTAIN_FADE: [number, number] = [1.0, 1.35];
/** His outline is kept this far inside the world box's edges (px). */
const CAPTAIN_MARGIN = 14;
/** He fades out over his last this-many px (outline to the margin) before the frame's edge. */
const CAPTAIN_EDGE_FADE = 36;

interface Captain {
  group: Group;
  /** Poses him at delivery time t (s; ≤ 0 crouched in the hack) with his speed down the sheet (m/s) driving the cape. */
  update(t: number, speed: (t: number) => number): void;
  /** His outline points as last posed (joints and every cape vertex), in the group's own frame before its scale. */
  outline(): Vector3[];
  /** Fades him (1 solid … 0 gone; display only). */
  fade(a: number): void;
}

/** Exported for three-curling-captain-check (a display-only figure; builds no renderer). */
export function buildCaptain(owned: { dispose(): void }[]): Captain {
  const g = new Group();
  const black = new MeshPhysicalMaterial({ color: 0x0b0d13, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = new MeshStandardMaterial({ color: 0xd9b25a, metalness: 1, roughness: 0.28 });
  const visor = new MeshStandardMaterial({ color: 0x5fe6ff, emissive: 0x2fd8ff, emissiveIntensity: 1.6, roughness: 0.2 });
  const cyl = new CylinderGeometry(1, 1, 1, 14, 1, true);
  const sph = new SphereGeometry(1, 16, 10);
  owned.push(cyl, sph);
  const up = V3(0, 1, 0);
  const bones: { a: string; b: string; r: number; m: Mesh; p: Mesh | null; e: [string, Mesh][] }[] = [];
  const bone = (a: string, b: string, r: number, mat: Material = black, piping = true) => {
    const m = new Mesh(cyl, mat);
    m.castShadow = true;
    g.add(m);
    const p = piping ? new Mesh(cyl, gold) : null;
    if (p) g.add(p);
    const e = [a, b].map((k) => {
      const s = new Mesh(sph, mat);
      s.scale.setScalar(r);
      g.add(s);
      return [k, s] as [string, Mesh];
    });
    bones.push({ a, b, r, m, p, e });
  };
  bone("hip", "chest", 0.135, black, false);
  bone("chest", "neck", 0.12, black, false);
  bone("sHip", "sKnee", 0.066);
  bone("sKnee", "sAnkle", 0.056);
  bone("tHip", "tKnee", 0.066);
  bone("tKnee", "tAnkle", 0.056);
  bone("sAnkle", "sToe", 0.06, gold, false);
  bone("tAnkle", "tToe", 0.06, gold, false);
  bone("rSh", "rEl", 0.05);
  bone("rEl", "rHand", 0.044);
  bone("lSh", "lEl", 0.05);
  bone("lEl", "lHand", 0.044);
  const knob = (r: number, mat: Material) => {
    const m = new Mesh(sph, mat);
    m.scale.setScalar(r);
    g.add(m);
    return m;
  };
  const gloves = [knob(0.056, gold), knob(0.056, gold)];
  const pads = [knob(0.075, gold), knob(0.075, gold)];
  const belt = new Mesh(new TorusGeometry(0.13, 0.019, 8, 24), gold);
  g.add(belt);
  const shaft = new Mesh(new CylinderGeometry(0.014, 0.014, 1, 8), new MeshStandardMaterial({ color: 0x1b1f28, metalness: 0.6, roughness: 0.3 }));
  g.add(shaft);
  const pad = new Mesh(new BoxGeometry(0.3, 0.05, 0.1), new MeshStandardMaterial({ color: 0x142454, roughness: 0.7 }));
  g.add(pad);
  const head = new Group();
  const helmet = new Mesh(sph, black);
  helmet.scale.set(0.105, 0.11, 0.114);
  const vz = new Mesh(new SphereGeometry(0.108, 20, 8, -0.9, 1.8, 1.15, 0.55), visor);
  const crest = new Mesh(new TorusGeometry(0.107, 0.012, 6, 20, Math.PI), gold);
  crest.rotation.y = Math.PI / 2;
  head.add(helmet, vz, crest);
  g.add(head);

  // The cape: a cloth of COLS × ROWS particles, the top row pinned across his shoulders (display only).
  const COLS = 11;
  const ROWS = 17;
  const WIDTH = 0.5;
  const LEN = 0.9;
  const capeGeo = new PlaneGeometry(1, 1, COLS - 1, ROWS - 1);
  const capeOut = new Mesh(capeGeo, new MeshPhysicalMaterial({ color: 0xf0bd52, emissive: 0x2a1800, metalness: 0.3, roughness: 0.36, sheen: 1, sheenColor: 0xfff0b0, sheenRoughness: 0.3, side: FrontSide }));
  const capeIn = new Mesh(capeGeo, new MeshPhysicalMaterial({ color: 0xa8741f, metalness: 0.15, roughness: 0.55, sheen: 0.6, sheenColor: 0xffd27a, side: BackSide }));
  capeOut.castShadow = true;
  capeOut.frustumCulled = capeIn.frustumCulled = false;
  g.add(capeOut, capeIn);
  const n = COLS * ROWS;
  const pos = new Float32Array(n * 3);
  const prev = new Float32Array(n * 3);
  const at = (c: number, r: number) => r * COLS + c;
  const rest: [number, number][] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) rest.push([(c / (COLS - 1) - 0.5) * WIDTH * (0.8 + 0.55 * (r / (ROWS - 1))), (-r / (ROWS - 1)) * LEN]);
  const links: [number, number, number, number][] = [];
  const link = (i: number, j: number, k: number) => links.push([i, j, Math.hypot(rest[i]![0] - rest[j]![0], rest[i]![1] - rest[j]![1]), k]);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      if (c + 1 < COLS) link(at(c, r), at(c + 1, r), 1);
      if (r + 1 < ROWS) link(at(c, r), at(c, r + 1), 1);
      if (c + 1 < COLS && r + 1 < ROWS) {
        link(at(c, r), at(c + 1, r + 1), 0.6);
        link(at(c + 1, r), at(c, r + 1), 0.6);
      }
      if (c + 2 < COLS) link(at(c, r), at(c + 2, r), 0.02);
      if (r + 2 < ROWS) link(at(c, r), at(c, r + 2), 0.03);
    }
  const lerpPose = (A: Pose, B: Pose, k: number): Pose => {
    const o: Pose = {};
    for (const key in A) o[key] = A[key]!.clone().lerp(B[key]!, k);
    return o;
  };
  const poseAt = (t: number): Pose => {
    let o: Pose;
    if (t <= 0) o = lerpPose(POSES.aim, POSES.aim, 0);
    else if (t < 0.3) o = lerpPose(POSES.aim, POSES.slide, smooth(t / 0.3));
    else if (t < RELEASE_S) o = lerpPose(POSES.slide, POSES.slide, 0);
    else o = lerpPose(POSES.slide, POSES.follow, smooth((t - RELEASE_S) / 0.5));
    const breath = t <= 0 ? Math.sin(t * 3.2) * 0.012 : 0;
    for (const k of ["chest", "neck", "head", "rSh", "lSh", "lEl"]) o[k]!.y += breath;
    const sway = t > 0 ? Math.sin(t * 5.5) * 0.025 * clamp(t / 0.4, 0, 1) : Math.sin(t * 2.1) * 0.01;
    o["lHand"]!.x += sway;
    o["lHand"]!.y += sway * 0.5;
    o["lEl"]!.y += sway * 0.4;
    o["pad"]!.x += sway * 1.6;
    return o;
  };
  const pinsOf = (P: Pose) => {
    const axis = P["neck"]!.clone().sub(P["hip"]!).normalize();
    const back = axis.clone().cross(V3(1, 0, 0)).normalize();
    const pins: Vector3[] = [];
    for (let c = 0; c < COLS; c++) {
      const u = c / (COLS - 1);
      const p = P["lSh"]!.clone().lerp(P["rSh"]!, u).add(V3(0, 0.03, 0));
      p.addScaledVector(back, 0.05 + 0.05 * Math.sin(Math.PI * u));
      p.x *= 0.85;
      pins.push(p);
    }
    return pins;
  };
  const bodiesOf = (P: Pose) => {
    const b: [Vector3, number][] = [];
    for (let i = 0; i <= 4; i++) b.push([P["hip"]!.clone().lerp(P["neck"]!, i / 4), 0.165]);
    b.push([P["rSh"]!, 0.09], [P["lSh"]!, 0.09], [P["head"]!, 0.13]);
    for (const [h, k] of [["tHip", "tKnee"], ["sHip", "sKnee"]] as const) for (let i = 0; i <= 3; i++) b.push([P[h]!.clone().lerp(P[k]!, i / 3), 0.085]);
    return b;
  };
  const resetCloth = (P: Pose) => {
    const pins = pinsOf(P);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = at(c, r) * 3;
        const p = pins[c]!;
        pos[i] = p.x * (1 + r * 0.02);
        pos[i + 1] = p.y + 0.05 - (r / (ROWS - 1)) * LEN * 0.4 + (c % 2 ? 1 : -1) * 0.03 * (0.3 + r / (ROWS - 1));
        pos[i + 2] = p.z - (r / (ROWS - 1)) * LEN * 0.9;
        prev[i] = pos[i]!;
        prev[i + 1] = pos[i + 1]!;
        prev[i + 2] = pos[i + 2]!;
      }
  };
  const DT = 1 / 120;
  let simT: number | null = null;
  const step = (t: number, speed: number) => {
    const P = poseAt(t);
    const pins = pinsOf(P);
    const bodies = bodiesOf(P);
    const wind = Math.min(speed, 8) * 0.45;
    for (let r = 1; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const i = at(c, r) * 3;
        const x = pos[i]!, y = pos[i + 1]!, z = pos[i + 2]!;
        const vx = (x - prev[i]!) / DT, vy = (y - prev[i + 1]!) / DT, vz = (z - prev[i + 2]!) / DT;
        const v = r / (ROWS - 1);
        const ripple = Math.sin(t * 17 - r * 1.05 + c * 0.35);
        const gust = wind * (0.55 * ripple + 0.2 * Math.sin(t * 6.3 + c * 0.9));
        const drag = 3.2 + 2.5 * v;
        const ax = drag * (gust * 0.3 - vx);
        const ay = -9.8 + drag * (gust * (0.6 + 1.2 * v) + wind * 0.22 - vy);
        const az = drag * (-wind * (1 + 0.25 * ripple) - vz);
        prev[i] = x;
        prev[i + 1] = y;
        prev[i + 2] = z;
        pos[i] = x + vx * DT * 0.995 + ax * DT * DT;
        pos[i + 1] = y + vy * DT * 0.995 + ay * DT * DT;
        pos[i + 2] = z + vz * DT * 0.995 + az * DT * DT;
      }
    for (let it = 0; it < 6; it++) {
      for (let c = 0; c < COLS; c++) {
        const i = at(c, 0) * 3;
        pos[i] = pins[c]!.x;
        pos[i + 1] = pins[c]!.y;
        pos[i + 2] = pins[c]!.z;
      }
      for (const [a, b, L, k] of links) {
        const ia = a * 3, ib = b * 3;
        const dx = pos[ib]! - pos[ia]!, dy = pos[ib + 1]! - pos[ia + 1]!, dz = pos[ib + 2]! - pos[ia + 2]!;
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const f = ((d - L) / d) * 0.5 * k;
        const pa = a < COLS ? 0 : 1, pb = b < COLS ? 0 : 1;
        const wa = (pa / (pa + pb || 1)) * 2, wb = (pb / (pa + pb || 1)) * 2;
        pos[ia] = pos[ia]! + dx * f * wa;
        pos[ia + 1] = pos[ia + 1]! + dy * f * wa;
        pos[ia + 2] = pos[ia + 2]! + dz * f * wa;
        pos[ib] = pos[ib]! - dx * f * wb;
        pos[ib + 1] = pos[ib + 1]! - dy * f * wb;
        pos[ib + 2] = pos[ib + 2]! - dz * f * wb;
      }
      for (let i = COLS * 3; i < n * 3; i += 3) {
        for (const [cpt, rad] of bodies) {
          const dx = pos[i]! - cpt.x, dy = pos[i + 1]! - cpt.y, dz = pos[i + 2]! - cpt.z;
          const d = Math.hypot(dx, dy, dz);
          if (d < rad && d > 1e-6) {
            const f = rad / d;
            pos[i] = cpt.x + dx * f;
            pos[i + 1] = cpt.y + dy * f;
            pos[i + 2] = cpt.z + dz * f;
          }
        }
        if (pos[i + 1]! < 0.012) pos[i + 1] = 0.012;
      }
    }
  };
  const simTo = (t: number, speed: (t: number) => number) => {
    // Back in time (a new throw) or far ahead (a long wait): start again from a settled drape just before t.
    if (simT === null || t < simT - 1e-6 || t - simT > 0.6) {
      simT = t - 0.6;
      resetCloth(poseAt(simT));
    }
    while (simT + DT <= t + 1e-9) {
      simT += DT;
      step(simT, speed(simT));
    }
  };
  const tmp = V3(0, 0, 0);
  const place = (P: Pose) => {
    for (const bn of bones) {
      const a = P[bn.a]!, b = P[bn.b]!;
      const d = tmp.copy(b).sub(a);
      const len = d.length();
      bn.m.position.copy(a).add(b).multiplyScalar(0.5);
      bn.m.quaternion.setFromUnitVectors(up, d.normalize());
      bn.m.scale.set(bn.r, len, bn.r);
      for (const [k, s] of bn.e) s.position.copy(P[k]!);
      if (bn.p) {
        bn.p.position.copy(bn.m.position).add(V3(Math.sign(a.x + b.x || 1) * bn.r * 0.92, bn.r * 0.3, 0));
        bn.p.quaternion.copy(bn.m.quaternion);
        bn.p.scale.set(bn.r * 0.22, len * 0.9, bn.r * 0.22);
      }
    }
    gloves[0]!.position.copy(P["rHand"]!);
    gloves[1]!.position.copy(P["lHand"]!);
    pads[0]!.position.copy(P["rSh"]!);
    pads[1]!.position.copy(P["lSh"]!);
    belt.position.copy(P["hip"]!).lerp(P["chest"]!, 0.15);
    belt.quaternion.setFromUnitVectors(V3(0, 0, 1), P["chest"]!.clone().sub(P["hip"]!).normalize());
    shaft.position.copy(P["lHand"]!).lerp(P["pad"]!, 0.45);
    const sd = P["pad"]!.clone().sub(P["lHand"]!);
    shaft.scale.set(1, sd.length() + 0.25, 1);
    shaft.quaternion.setFromUnitVectors(up, sd.normalize());
    pad.position.copy(P["pad"]!);
    pad.rotation.y = 0.5;
    head.position.copy(P["head"]!);
    head.rotation.x = -0.15;
  };
  let lastPose: Pose = poseAt(-1);
  const update = (t: number, speed: (t: number) => number) => {
    lastPose = poseAt(t);
    place(lastPose);
    simTo(t, speed);
    const p = capeGeo.attributes["position"]!.array as Float32Array;
    for (let i = 0; i < n * 3; i++) p[i] = pos[i]!;
    capeGeo.attributes["position"]!.needsUpdate = true;
    capeGeo.computeVertexNormals();
    capeGeo.computeBoundingSphere();
  };
  const outline = () => {
    const pts = Object.values(lastPose).map((v) => v.clone());
    for (let i = 0; i < n * 3; i += 3) pts.push(V3(pos[i]!, pos[i + 1]!, pos[i + 2]!));
    return pts;
  };
  let faded = 1;
  const fade = (a: number) => {
    if (a === faded) return;
    faded = a;
    g.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (m.transparent !== a < 1) {
          m.transparent = a < 1;
          m.needsUpdate = true;
        }
        m.opacity = a;
      }
    });
  };
  update(-1, () => 0);
  g.scale.setScalar(1.05);
  return { group: g, update, outline, fade };
}

/** A flat ribbon along a path on the ice (scene m), dashed: every other `dash` m left out. */
function ribbon(points: readonly Vector3[], width: number, dash: number): BufferGeometry {
  const pos: number[] = [];
  let run = 0;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1]!;
    const b = points[k]!;
    const len = a.distanceTo(b);
    const on = Math.floor(run / dash) % 2 === 0;
    run += len;
    if (!on || len < 1e-6) continue;
    const nx = -(b.z - a.z) / len;
    const nz = (b.x - a.x) / len;
    const hw = width / 2;
    const y = 0.007;
    pos.push(a.x + nx * hw, y, a.z + nz * hw, a.x - nx * hw, y, a.z - nz * hw, b.x + nx * hw, y, b.z + nz * hw);
    pos.push(b.x + nx * hw, y, b.z + nz * hw, a.x - nx * hw, y, a.z - nz * hw, b.x - nx * hw, y, b.z - nz * hw);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}

/**
 * How far (px) Captain Joulz, his outline `local` (his own frame, before his 1.05 scale) placed at (x, 0, z), reaches
 * past the edges of a world box of `w` × `h` px (less CAPTAIN_MARGIN) through `cam`: 0 or less when he is wholly inside.
 * Each point is padded by 0.1 m across, up and along the sheet for the bones' and cape's thickness; a point behind the camera counts as far out.
 */
export function captainOverflow(cam: ReturnType<typeof curl3dCamera>, local: readonly Vector3[], x: number, z: number, w: number, h: number): number {
  const pad = 0.1;
  let over = -Infinity;
  for (const p of local) {
    const cx = x + p.x * 1.05;
    const cy = p.y * 1.05;
    const cz = z + p.z * 1.05;
    for (const [dx, dy, dz] of [[-pad, 0, 0], [pad, 0, 0], [0, pad, 0], [0, 0, -pad], [0, 0, pad]] as const) {
      const q = project(cam, [cx + dx, cy + dy, cz + dz]);
      if (q.depth <= -1 || q.depth >= 1) return 1e6;
      over = Math.max(over, CAPTAIN_MARGIN - q.x, q.x - (w - CAPTAIN_MARGIN), CAPTAIN_MARGIN - q.y, q.y - (h - CAPTAIN_MARGIN));
    }
  }
  return over;
}

/** Where Captain Joulz is (scene x, z) at delivery time `t` (s) of a stone now at `stone` thrown at `v0` m/s: holding
 * the handle until RELEASE_S, then from where the stone was then, gliding to a stop (before the frame's own clamp). */
export function curlCaptainPlace(stone: readonly number[], t: number, v0: number): [number, number] {
  if (t < RELEASE_S) return [stone[0]!, stone[2]! - CAPTAIN_REACH * 1.05];
  const rel = Math.max(0, stone[2]! - (t - RELEASE_S) * v0 * 0.98);
  const glide = v0 * 0.55 * (1 - Math.exp(-(t - RELEASE_S) / 0.55));
  return [stone[0]!, rel - CAPTAIN_REACH * 1.05 + glide];
}

/** His speed down the sheet (m/s) through the delivery, driving the cape: the stone's while he holds it, then dying away. */
export function curlCaptainSpeed(v0: number): (u: number) => number {
  return (u) => (u <= 0 ? 0 : u < RELEASE_S ? v0 * Math.min(1, u / 0.3) : v0 * Math.exp(-(u - RELEASE_S) / 0.55));
}

/**
 * Captain Joulz after the release (display only), at delivery time `t` (s): from his gliding place `z` (scene m) he
 * falls back no further than he sat while holding the stone (`held`), and he fades out with time (CAPTAIN_FADE) and,
 * sooner if need be, over his last CAPTAIN_EDGE_FADE px before the frame's margin, so no part of him is ever drawn
 * across the world box's edge (as the camera eases in behind the stone even his held place swings out of the frame).
 * `local` is his outline (`Captain.outline()`), `x` his place across the sheet. Exported for three-curling-captain-check.
 */
export function curlCaptainAfterRelease(cam: ReturnType<typeof curl3dCamera>, local: readonly Vector3[], x: number, z: number, held: number, t: number, w: number, h: number): { z: number; fade: number } {
  const limit = Math.max(0, captainOverflow(cam, local, x, held, w, h));
  const fits = (q: number) => captainOverflow(cam, local, x, q, w, h) <= limit;
  let at = z;
  if (!fits(at)) {
    let lo = held;
    let hi = at;
    for (let it = 0; it < 18; it++) {
      const mid = (lo + hi) / 2;
      if (fits(mid)) lo = mid;
      else hi = mid;
    }
    at = lo;
  }
  const over = captainOverflow(cam, local, x, at, w, h);
  const fade = Math.min(1 - smooth((t - CAPTAIN_FADE[0]) / (CAPTAIN_FADE[1] - CAPTAIN_FADE[0])), smooth(-over / CAPTAIN_EDGE_FADE));
  return { z: at, fade };
}

/* ------------------------------------------------------------------ the view */

const UP = new Vector3(0, 1, 0);

class CurlingView implements ThreeView<CurlingState> {
  private readonly owned: { dispose(): void }[] = [];
  private readonly stones: StoneMesh[] = [];
  private readonly turns: number[] = [];
  private turnTick = -1;
  private readonly rings: Mesh[] = [];
  private readonly ringEdges: Mesh[] = [];
  private readonly redRings: Mesh[] = [];
  private readonly pools: Mesh[] = [];
  private readonly captain: Captain;
  private readonly waiting: StoneMesh;
  private readonly rail = new Group();
  private readonly railRing: Mesh;
  private readonly aimDots: Mesh[] = [];
  private readonly houseGlow: Mesh;
  private readonly redPath: Mesh;
  private readonly redEnd: Mesh;
  private redPathKey = "";
  private readonly granite: Texture;
  private readonly dimHandle = new Color(0x3a3324);
  private throwKey = "";
  private throwSpeed = 0;
  private aimClock0 = 0;

  constructor(private readonly host: ThreeHost, state: Readonly<CurlingState>) {
    const scene = host.scene;
    buildRink(scene, host, this.owned);
    this.granite = graniteTex();
    this.owned.push(this.granite);
    const n = state.x.length + 8;
    for (let i = 0; i < n; i++) {
      // Index order is the sim's: the reds first, then your eight.
      const st = buildStone(i >= state.theirs, this.granite);
      scene.add(st.group);
      this.stones.push(st);
      // The counting ring: a solid gold band (the 2D view's #E8B53A family) with a thin darker rim outside it, so it
      // reads on the white ice and over the win's gold light pool (the mockup's and the 2D win's ring).
      const ring = iceRing(CURL3D_STONE_R * 1.14, CURL3D_STONE_R * 1.5, 0xffc542);
      ring.renderOrder = 5;
      scene.add(ring);
      this.rings.push(ring);
      const edge = iceRing(CURL3D_STONE_R * 1.5, CURL3D_STONE_R * 1.62, 0xa8741a);
      edge.renderOrder = 5;
      scene.add(edge);
      this.ringEdges.push(edge);
      const red = iceRing(CURL3D_STONE_R * 1.25, CURL3D_STONE_R * 1.55, 0xe83048);
      scene.add(red);
      this.redRings.push(red);
    }
    const poolTex = canvasTex(128, 128, (g) => {
      const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.45, "rgba(255,255,255,0.45)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
    });
    this.owned.push(poolTex);
    for (let i = 0; i < n; i++) {
      const pool = lightPool(poolTex, 0xffc85a, 0.5);
      scene.add(pool);
      this.pools.push(pool);
    }
    this.houseGlow = lightPool(poolTex, 0xffb840, 1.3);
    this.houseGlow.position.set(0, 0.004, TEE);
    scene.add(this.houseGlow);
    this.waiting = buildStone(true, this.granite);
    scene.add(this.waiting.group);
    // The start rail: the whole range the stone may start from, and a ring where it starts (the stone is off the
    // bottom of the raised picture while you aim).
    const railMat = new MeshBasicMaterial({ color: 0x1fa8ff, toneMapped: false });
    const bar = new Mesh(new BoxGeometry((CURL_START_MAX * 2) / 100, 0.006, 0.06), railMat);
    this.rail.add(bar);
    for (const side of [-1, 1]) {
      const end = new Mesh(new CylinderGeometry(0.06, 0.06, 0.008, 20), railMat);
      end.position.x = (side * CURL_START_MAX) / 100;
      this.rail.add(end);
    }
    this.rail.position.set(0, 0.006, CURL_RAIL_Z);
    this.railRing = iceRing(CURL3D_STONE_R * 1.3, CURL3D_STONE_R * 1.6, 0xffffff);
    scene.add(this.rail, this.railRing);
    this.captain = buildCaptain(this.owned);
    scene.add(this.captain.group);
    const dotGeo = new CylinderGeometry(0.035, 0.035, 0.004, 12);
    const dotMat = new MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false });
    for (let i = 0; i < 26; i++) {
      const d = new Mesh(dotGeo, dotMat);
      d.visible = false;
      d.renderOrder = 4;
      scene.add(d);
      this.aimDots.push(d);
    }
    this.redPath = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ color: 0xd8314c, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, side: DoubleSide }));
    this.redPath.renderOrder = 4;
    scene.add(this.redPath);
    this.redEnd = iceRing(CURL3D_STONE_R * 1.2, CURL3D_STONE_R * 1.45, 0xff8a80);
    scene.add(this.redEnd);
    if (host.software) liteMaterials(scene);
  }

  private stoneMat(st: StoneMesh): { body: MeshStandardMaterial; handle: MeshStandardMaterial } {
    return { body: st.body.material as MeshStandardMaterial, handle: st.handle[0]!.material as MeshStandardMaterial };
  }

  draw(state: Readonly<CurlingState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const s = state as CurlingState;
    const aim = CURL_PRESENT.aim;
    const startX = aim?.startX ?? 0;
    const cam = curl3dCamera(s, size.width, size.height, startX);
    const shot = curl3dShot(s);
    const fx = CURL_PRESENT.fx;
    const end = s.over && fx?.end ? fx.end : null;
    const tEnd = end ? nowMs - end.at : 0;
    const k = end ? clamp((tEnd - 300) / 1300, 0, 1) : 0;
    const out = end ? curlEndOutcome(s) : null;
    const counting = new Set(curlEndCounting(s).map((c) => c.stone));
    // Keep each handle where it stopped when the sim clears its curl.
    // A takeout then translates that stone without restarting its turn.
    if (s.tick < this.turnTick) this.turns.length = 0;
    this.turnTick = s.tick;
    for (let i = 0; i < this.stones.length; i++) {
      const st = this.stones[i]!;
      const live = i < s.x.length && s.live[i] === 1;
      st.group.visible = live;
      this.rings[i]!.visible = false;
      this.ringEdges[i]!.visible = false;
      this.redRings[i]!.visible = false;
      this.pools[i]!.visible = false;
      if (!live) continue;
      const p = curl3dStoneAt(s, i);
      st.group.position.set(p[0], 0, p[2]);
      if (s.rev >= 7) {
        const turn = s.curl[i] ?? 0;
        if (turn) this.turns[i] = turn * 0.9 * p[2];
        st.group.rotation.y = this.turns[i] ?? 0;
      } else st.group.rotation.y = -(Math.hypot(s.x[i]!, s.y[i]!) / CU / 100) * 0.9;
      const mine = s.team[i] === TEAM_MINE;
      const mats = this.stoneMat(st);
      const dim = out?.kind === "red" && mine ? k : 0;
      mats.body.color.setScalar(1 - 0.55 * dim);
      mats.handle.color.setHex(mine ? 0xe2b450 : 0xd8232f).lerp(this.dimHandle, dim * 0.8);
      if ("emissiveIntensity" in mats.handle) mats.handle.emissiveIntensity = out?.kind === "win" && counting.has(i) ? 0.6 * k * (2 - k) : out?.kind === "red" && out.holding.includes(i) ? 0.9 * k : 0;
      // A gold ring under each stone of yours that counts once it has settled (and through a win; not on a loss).
      if (mine && counting.has(i) && !(s.phase === CURL_TRAVEL && i === s.active) && out?.kind !== "red") {
        const r = this.rings[i]!;
        r.visible = true;
        r.position.set(p[0], 0.007, p[2]);
        // Settled in play it pulses gently; through a win it comes up solid with the house light.
        const a = out?.kind === "win" ? Math.max(0.8, k) : 0.79 + 0.16 * Math.sin(nowMs / 200);
        (r.material as MeshBasicMaterial).opacity = a;
        const e = this.ringEdges[i]!;
        e.visible = true;
        e.position.set(p[0], 0.007, p[2]);
        (e.material as MeshBasicMaterial).opacity = a * 0.85;
      }
      if (out?.kind === "win" && counting.has(i)) {
        const pool = this.pools[i]!;
        pool.visible = true;
        pool.position.set(p[0], 0.005, p[2]);
        (pool.material as MeshBasicMaterial).opacity = k;
      }
      if (out?.kind === "red" && out.holding.includes(i)) {
        const r = this.redRings[i]!;
        r.visible = true;
        r.position.set(p[0], 0.006, p[2]);
        (r.material as MeshBasicMaterial).opacity = k * (0.75 + 0.25 * Math.sin(nowMs / 200));
        const pool = this.pools[i]!;
        pool.visible = true;
        pool.position.set(p[0], 0.005, p[2]);
        (pool.material as MeshBasicMaterial).color.setHex(0xff6a8a);
        (pool.material as MeshBasicMaterial).opacity = 0.7 * k;
      }
    }
    this.houseGlow.visible = out?.kind === "win";
    (this.houseGlow.material as MeshBasicMaterial).opacity = 0.35 * k;
    // The stone waiting in the hack and the aim line.
    // curlRev 7: it waits behind the hog line and goes out in his hands.
    const held = s.rev >= 7 ? curlHeldAt(s, aim ?? { broomX: 0, broomY: 0 }) : null;
    this.waiting.group.visible = (s.phase === CURL_AIM || s.phase === CURL_SLIDE) && !s.over;
    const w0 = held ? curl3dPoint(held.x, held.y) : curl3dPoint(startX, HOG_NEAR);
    this.waiting.group.position.set(w0[0], 0, w0[2]);
    this.rail.visible = this.railRing.visible = this.waiting.group.visible && shot === "aim";
    this.railRing.position.set(-startX / 100, 0.014, CURL_RAIL_Z);
    const path = s.phase === CURL_AIM && aim?.path ? aim.path : null;
    for (let i = 0; i < this.aimDots.length; i++) {
      const d = this.aimDots[i]!;
      d.visible = false;
      if (!path || path.length < 2) continue;
      const j = Math.floor(((i + 1) / (this.aimDots.length + 1)) * (path.length - 1));
      if (j <= 0) continue;
      const p = curl3dPoint(path[j]!.x, path[j]!.y, 0.004);
      d.visible = true;
      d.position.set(p[0], p[1], p[2]);
    }
    // The red team's path while it shows.
    // curlRev 6 also shows the scheduled red's intended path while you play the pair before it.
    const due = s.phase === CURL_AIM && !s.over ? curlRedIntent(s) : null;
    const showing = (s.phase === CURL_OPP_SHOW && !s.over) || due !== null;
    this.redPath.visible = showing;
    this.redEnd.visible = false;
    if (showing) {
      const key = due ? `${s.redNext ?? 0}:due` : `${s.redNext ?? 0}:${s.thrown}`;
      const rp = due ?? curlRedPath(s);
      if (rp && key !== this.redPathKey) {
        this.redPathKey = key;
        this.redPath.geometry.dispose();
        this.redPath.geometry = ribbon(rp.map((q) => { const v = curl3dPoint(q.x, q.y); return new Vector3(v[0], 0, v[2]); }), 0.06, 0.35);
      }
      if (rp && (due || (s.redShow ?? 0) >= 30)) {
        const e = curl3dPoint(rp[rp.length - 1]!.x, rp[rp.length - 1]!.y);
        this.redEnd.visible = true;
        this.redEnd.position.set(e[0], 0.006, e[2]);
      }
    }
    // Captain Joulz: crouched behind the waiting stone, then sliding with the thrown one, letting go and gliding.
    const cap = this.captain;
    let capT: number | null = null;
    let capAt: [number, number] | null = null;
    if (held && this.waiting.group.visible) {
      // curlRev 7: he pushes off as the finger does, holds the handle to the hog line and lets go there.
      capT = s.phase === CURL_AIM ? 0.3 * Math.min(1, (s.swing ?? 0) / CURL7_SWING_TICKS) : 0.3 + (RELEASE_S - 0.3) * ((s.slide ?? 0) / CURL7_SLIDE_TICKS);
      capAt = [w0[0], w0[2] - CAPTAIN_REACH * 1.05];
      this.throwSpeed = 8;
      this.throwKey = "";
    } else if (s.phase === CURL_AIM && !s.over) {
      if (this.aimClock0 === 0) this.aimClock0 = nowMs;
      capT = -50 + ((nowMs - this.aimClock0) / 1000) % 40;
      capAt = [w0[0], w0[2] - CAPTAIN_REACH * 1.05];
      this.throwKey = "";
    } else if (s.phase === CURL_TRAVEL && s.active >= 0 && s.team[s.active] === TEAM_MINE && s.travelTicks < 180) {
      this.aimClock0 = 0;
      const key = `${s.thrown}`;
      if (key !== this.throwKey) {
        this.throwKey = key;
        this.throwSpeed = (Math.hypot(s.vx[s.active]!, s.vy[s.active]!) / CU / 100) * 60;
      }
      const t = s.travelTicks / 60 + (held ? RELEASE_S : 0);
      capT = t;
      capAt = curlCaptainPlace(curl3dStoneAt(s, s.active), t, this.throwSpeed);
    }
    cap.group.visible = capT !== null && shot === "throw";
    // curlRev 7 (the signed delivery view): he lies out to the stone's left, reaching across to the handle, so it shows.
    const yaw = held ? 0.42 : 0;
    const lean = [Math.sin(yaw) * CAPTAIN_REACH * 1.05, (1 - Math.cos(yaw)) * CAPTAIN_REACH * 1.05] as const;
    cap.group.rotation.y = -yaw;
    let capFade = 1;
    if (capT !== null && capAt) {
      cap.update(capT, curlCaptainSpeed(this.throwSpeed));
      capAt = [capAt[0] + lean[0], capAt[1] + lean[1]];
      if (shot === "throw" && capT > RELEASE_S && s.active >= 0) {
        // Once he lets go the stone (and the camera with it) runs away from him: he falls back only as far as keeps
        // his whole outline inside the world box (never sliding off its edge), and fades out before the 1.4 s frame.
        const st = curl3dStoneAt(s, s.active);
        const after = curlCaptainAfterRelease(cam, yaw ? cap.outline().map((p) => p.clone().applyAxisAngle(UP, -yaw)) : cap.outline(), capAt[0], capAt[1], st[2] - CAPTAIN_REACH * 1.05 + lean[1], capT, size.width, size.height);
        capAt = [capAt[0], after.z];
        capFade = after.fade;
      }
      cap.group.position.set(capAt[0], 0, capAt[1]);
      if (shot === "throw" && capAt[1] - cam.pose.eye[2] < 0.9) cap.group.visible = false;
      if (capFade <= 0.01) cap.group.visible = false;
    }
    cap.fade(cap.group.visible ? Math.max(0, capFade) : 1);
    // The shot stone's place for the SHOT! word (world px).
    CURL_PRESENT.shotAt = null;
    if (out?.kind === "win") {
      let best = -1;
      let bd = Infinity;
      for (const i of counting) {
        const d = Math.hypot(s.x[i]!, s.y[i]!);
        if (d < bd) {
          bd = d;
          best = i;
        }
      }
      if (best >= 0) {
        const q = project(cam, curl3dStoneAt(s, best));
        CURL_PRESENT.shotAt = { x: (q.x * CURLING_W) / size.width, y: (q.y * CURLING_H_V5) / size.height };
      }
    }
    this.host.setCamera(cam);
    this.host.render(size.width, size.height, ratio);
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<CurlingState>, size: CanvasSize): void {
    CURL_PRESENT.overlay?.(ctx, state as CurlingState, size);
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.host.scene.environment = null;
    this.host.dispose();
  }
}

export const threeView: ThreeViewModule<CurlingState> = {
  supports: (state) => state.rev >= 5,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (state.rev < 5) return null;
    // curlRev 7 plays in the signed arena (December 2026); older rounds keep the rink they were played in.
    if (state.rev >= 7) return (await import("./curling3dHall")).createCurlArena(canvas, onLost);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new CurlingView(host, state);
  },
};
