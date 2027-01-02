/**
 * Apex's 3D view (the Sports redesign, Dec 2026, Joe's signed gallery #715; display only, never read by the sim).
 *
 * The signed look: the gallery's open-wheel car on a chase camera at sunset, on a circuit built from the sim's own track
 * (racing3dLayout.ts: every segment's curvature and display elevation), with the road, the kerbs, the gravel and the
 * tyre walls exactly where the sim's lanes are (the bounds rule; three-racing-check), the 150 / 100 / 50 boards and the
 * red-ringed advisory sign (the sim's racingCornerAdvice) on the outside behind the wall, a coloured braking strip
 * across the road level with the 50 board, catch-fence posts, lit grandstands, trees, hills and a sunset sky. At the
 * grip limit the rear steps out and the tyres smoke; on Easy only, the faint racing line. The finishes play after the
 * sim has ended (its end state is unchanged): the win's slide under the chequered flag with the drone orbiting to the
 * front, and the loss's roll off to the run-off with the rain light blinking. The HUD (chips, juice words, RUN BANKED,
 * the steering schemes' marks) is drawn on the view's own HUD canvas (racing3dHud.renderer.ts) laid over the whole
 * play area the world fills.
 *
 * The stage's canvas pointer mapping (the joystick) is unchanged: the stick is a screen drag, measured in world px.
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NormalBlending,
  Object3D,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  Quaternion,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector3,
  type Material,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CanvasSize } from "@/lib/arcade/engine";
import {
  RACING_CIRCUITS,
  RACING_LAP,
  RACING_LAP_SEGS,
  RACING_LAPS,
  RACING_REV_5,
  RACING_REV_6,
  RACING_V6_TRIAL,
  racingAltAhead,
  racingAltMouth,
  racingAltOf,
  racingAltZone,
  RACING_RUN_TICKS,
  RACING_SECTOR_LEN,
  RACING_SECTORS,
  RACING_SECTORS_PER_LAP,
  RACING_SEG,
  RACING_TOTAL,
  RACING_V2_LIGHTS,
  RACING_WORLD_W,
  racingCircuitOf,
  racingGoTick,
  racingIsOver,
  racingKmh,
  racingLap,
  racingLightsOn,
  racingRaceTicks,
  racingTrackOf,
  type RacingState,
} from "@/lib/arcade/racing";
import { nearestRacingGhosts, racingGhostsNow } from "@/lib/arcade/racing.renderer";
import { drawRacing3dHud, type HudBox, type Racing3dHud } from "@/lib/arcade/racing3dHud.renderer";
import { setRacingSteerLive } from "@/lib/arcade/racingSteer";
import type { GameLook } from "@/lib/arcade/skins/look";
import { createHost, type ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import { loadProps } from "../loader";
import { project } from "../projection";
import { ease as rigEase, rigMemory, type RigMemory } from "../rig";
import { cutSince } from "@/lib/arcade/demoFeed";
import type { ThreeView, ThreeViewModule } from "../view";
import {
  CHUNK,
  FAR_PIECE,
  farPiecesHidden,
  mergeRibbons,
  racingChunksShown,
  skirtRibbon,
  LAT_M,
  LOSS,
  S_M,
  NODE_LAST,
  NODES_BEFORE,
  WALL_H_M,
  WIN,
  carAttitude,
  carFit,
  chasePose,
  cornerSideAt,
  distanceM,
  easeIn,
  gapText,
  gradeAt,
  headingAt,
  lapClock,
  lossPose,
  lossTrap,
  lossStopTime,
  pointAt,
  racingCamera,
  racingCornerFurniture,
  racingLanes,
  racingLineAt,
  onOwnGround,
  SEG_M,
  otherPartWithin,
  outfieldReach,
  racingPath,
  rainLight,
  ribbon,
  speedMs,
  wallRibbon,
  winPose,
  type CornerFurniture,
  type FinishPose,
  type RacingLanes,
  type RacingPath,
  type Ribbon,
  WHEEL_STEER_MAX,
} from "./racing3dLayout";
import { Racing6View } from "./racing6View";
import { RACING_CAR_URL } from "./racingCar3d.data";
import { isMoltenGold, isNeonPaint, isRacingStripes, moltenCar, neonCar, stripedCar } from "./skins3d";
import type { Owned } from "./sportsLiveKit";

/** The stamps with the 3D look: racingRev 5 and racingRev 6 (every level). */
export function racing3dSupports(state: Readonly<Pick<RacingState, "rev">>): boolean {
  return state.rev === RACING_REV_5 || state.rev === RACING_REV_6;
}

// 3D game art: the colours below are the gallery's scene, never page chrome (a canvas-drawing file, outside design-lint).
const SUN_DIR = new Vector3(-0.55, 0.075, -1).normalize();
const CROWD_URL = "/sports/curling/arena.webp";

/* ================================ Textures (drawn in code, once a visit) ================================ */

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, repeat = false): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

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

function noiseTex(w: number, h: number, base: string, spread: number, seed: number, dots: number): CanvasTexture {
  const R = rng(seed);
  return canvasTex(
    w,
    h,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const n = Math.floor(w * h * dots * 0.05);
      for (let i = 0; i < n; i++) {
        const a = (R() - 0.5) * spread;
        g.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`;
        g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
      }
    },
    true,
  );
}

interface Kit {
  road: Material;
  apron: Material;
  kerb: Material;
  gravel: Material;
  grass: Material;
  skirt: Material;
  wall: Material;
  strip: Material;
  stripGlow: Material;
  line: Material;
  chequer: Material;
  post: Material;
  postDark: Material;
  trunk: Material;
  crown: Material;
  board: Map<number, Material>;
  sign: Map<number, Material>;
  crowd: Texture;
  textures: Texture[];
}

function makeKit(): Kit {
  const textures: Texture[] = [];
  const keep = <T extends Texture>(t: T) => (textures.push(t), t);
  const roadTex = keep(
    canvasTex(
      512,
      512,
      (g, w, h) => {
        g.fillStyle = "#3b3d44";
        g.fillRect(0, 0, w, h);
        const r2 = rng(5);
        for (let i = 0; i < 26000; i++) {
          const a = r2() * 0.18;
          g.fillStyle = r2() > 0.5 ? `rgba(255,255,255,${a * 0.5})` : `rgba(0,0,0,${a})`;
          g.fillRect(r2() * w, r2() * h, 1.5, 1.5);
        }
        g.fillStyle = "rgba(0,0,0,0.12)";
        g.fillRect(w * 0.38, 0, w * 0.24, h);
        g.fillStyle = "#f2f2ee";
        g.fillRect(w * 0.0, 0, w * 0.02, h);
        g.fillRect(w * 0.98, 0, w * 0.02, h);
      },
      true,
    ),
  );
  const apronTex = keep(noiseTex(128, 128, "#4a4c52", 0.25, 21, 1));
  const kerbTex = keep(
    canvasTex(
      64,
      128,
      (g, w, h) => {
        g.fillStyle = "#d8262f";
        g.fillRect(0, 0, w, h / 2);
        g.fillStyle = "#f4f4f0";
        g.fillRect(0, h / 2, w, h / 2);
      },
      true,
    ),
  );
  const gravelTex = keep(noiseTex(256, 256, "#8f8064", 0.3, 8, 2));
  const grassTex = keep(noiseTex(256, 256, "#4f7a33", 0.22, 11, 1.2));
  const barTex = keep(
    canvasTex(
      256,
      64,
      (g, w, h) => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? "#f1f1ee" : "#cf2a34";
          g.fillRect((i * w) / 8, 0, w / 8 + 1, h);
        }
        g.fillStyle = "rgba(0,0,0,0.25)";
        g.fillRect(0, h * 0.45, w, 4);
      },
      true,
    ),
  );
  const stripTex = keep(
    canvasTex(256, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, h, 0, 0);
      gr.addColorStop(0, "rgba(255,200,60,0.0)");
      gr.addColorStop(0.2, "rgba(255,185,50,0.92)");
      gr.addColorStop(0.65, "rgba(255,130,40,0.95)");
      gr.addColorStop(1, "rgba(240,50,60,0.95)");
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,0.55)";
      g.lineWidth = 10;
      for (let k = 0; k < 4; k++) {
        const y = h - (50 + k * 55);
        g.beginPath();
        g.moveTo(w * 0.2, y - 26);
        g.lineTo(w * 0.5, y);
        g.lineTo(w * 0.8, y - 26);
        g.stroke();
      }
    }),
  );
  const stripGlowTex = keep(
    canvasTex(128, 128, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          // Soft at the road's edges (u) and the strip's ends (v).
          const u = Math.sin((Math.PI * (x + 0.5)) / w);
          const v = Math.sin((Math.PI * (y + 0.5)) / h);
          const a = Math.pow(u, 0.6) * Math.pow(v, 0.9);
          const o = (y * w + x) * 4;
          img.data[o] = 255;
          img.data[o + 1] = 150;
          img.data[o + 2] = 50;
          img.data[o + 3] = Math.round(255 * a);
        }
      g.putImageData(img, 0, 0);
    }),
  );
  const chqTex = keep(
    canvasTex(
      256,
      64,
      (g, w, h) => {
        const n = 16;
        const m = 4;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < m; j++) {
            g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4";
            g.fillRect((i * w) / n, (j * h) / m, w / n + 1, h / m + 1);
          }
      },
      false,
    ),
  );
  const crowd = keep(new TextureLoader().load(CROWD_URL));
  crowd.colorSpace = SRGBColorSpace;
  crowd.wrapS = RepeatWrapping;
  return {
    road: new MeshStandardMaterial({ map: roadTex, roughness: 0.82, metalness: 0 }),
    apron: new MeshStandardMaterial({ map: apronTex, roughness: 0.9 }),
    kerb: new MeshStandardMaterial({ map: kerbTex, roughness: 0.6 }),
    gravel: new MeshStandardMaterial({ map: gravelTex, roughness: 1 }),
    grass: new MeshStandardMaterial({ map: grassTex, roughness: 1 }),
    skirt: new MeshStandardMaterial({ map: grassTex, roughness: 1, side: DoubleSide }),
    wall: new MeshStandardMaterial({ map: barTex, roughness: 0.7, side: DoubleSide }),
    strip: new MeshBasicMaterial({ map: stripTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.95 }),
    // The strip's glow: a soft amber light laid over it and a little past each end, added to what is under it.
    stripGlow: new MeshBasicMaterial({ map: stripGlowTex, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending, opacity: 0.75 }),
    line: new MeshBasicMaterial({ color: 0x9ff3ff, transparent: true, opacity: 0.38, depthWrite: false, toneMapped: false }),
    chequer: new MeshStandardMaterial({ map: chqTex, roughness: 0.7 }),
    post: new MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.6, roughness: 0.4 }),
    postDark: new MeshStandardMaterial({ color: 0x2a2f3a }),
    trunk: new MeshStandardMaterial({ color: 0x4a3524, roughness: 1 }),
    crown: new MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.95 }),
    board: new Map(),
    sign: new Map(),
    crowd,
    textures,
  };
}

function boardMat(kit: Kit, n: number): Material {
  let m = kit.board.get(n);
  if (!m) {
    const tex = canvasTex(128, 96, (g, w, h) => {
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#11131a";
      g.font = "900 62px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(n), w / 2, h / 2 + 4);
      g.strokeStyle = "#11131a";
      g.lineWidth = 6;
      g.strokeRect(3, 3, w - 6, h - 6);
    });
    kit.textures.push(tex);
    m = new MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 });
    kit.board.set(n, m);
  }
  return m;
}

function signMat(kit: Kit, kmh: number): Material {
  let m = kit.sign.get(kmh);
  if (!m) {
    const tex = canvasTex(128, 128, (g, w) => {
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(w / 2, w / 2, 60, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 16;
      g.strokeStyle = "#d61f35";
      g.beginPath();
      g.arc(w / 2, w / 2, 52, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#111";
      g.font = "900 44px Archivo, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(kmh), w / 2, w / 2 + 3);
    });
    kit.textures.push(tex);
    m = new MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25, transparent: true, alphaTest: 0.5 });
    kit.sign.set(kmh, m);
  }
  return m;
}

/* ================================ Sky ================================ */

function skyDome(top: string, mid: string, horizon: string, sunColor: string, radius: number): Mesh {
  const mat = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new Color(top) },
      mid: { value: new Color(mid) },
      hor: { value: new Color(horizon) },
      sunDir: { value: SUN_DIR.clone() },
      sunCol: { value: new Color(sunColor) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol;
      varying vec3 vDir;
      void main(){
        float y = clamp(vDir.y, -0.2, 1.0);
        vec3 c = y < 0.12 ? mix(hor, mid, smoothstep(-0.02, 0.12, y)) : mix(mid, top, smoothstep(0.12, 0.7, y));
        float d = max(dot(normalize(vDir), sunDir), 0.0);
        c += sunCol * (pow(d, 900.0) * 1.2 + pow(d, 60.0) * 0.35 + pow(d, 8.0) * 0.12);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new Mesh(new SphereGeometry(radius, 32, 16), mat);
  m.renderOrder = -1;
  m.frustumCulled = false;
  return m;
}

/* ================================ The car (the gallery's) ================================ */

let glow: CanvasTexture | null = null;
function glowTex(): CanvasTexture {
  if (glow) return glow;
  glow = canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.18, "rgba(255,255,255,.75)");
    r.addColorStop(0.5, "rgba(255,255,255,.18)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  return glow;
}

let puff: CanvasTexture | null = null;
/** A soft round puff (the gallery's soft dot): no hot centre, so overlapping puffs read as one cloud. */
function puffTex(): CanvasTexture {
  if (puff) return puff;
  puff = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,0.9)");
    r.addColorStop(0.45, "rgba(255,255,255,0.55)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });
  return puff;
}

interface Car {
  root: Group;
  body: Group;
  wheels: Group[];
  lamp: Mesh;
  bloom: Sprite;
  rain: PointLight;
  paint: Material;
  trim: Material;
}

function buildCar(paint = 0xc8102e, accent = 0xe2c07a, ghost = false): Car {
  const root = new Group();
  const body = new Group();
  root.add(body);
  const op = ghost ? { transparent: true, opacity: 0.38, depthWrite: false } : {};
  const paintM = ghost ? new MeshStandardMaterial({ color: paint, roughness: 0.4, ...op }) : new MeshPhysicalMaterial({ color: paint, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 });
  const gold = ghost ? new MeshStandardMaterial({ color: accent, ...op }) : new MeshPhysicalMaterial({ color: accent, metalness: 0.9, roughness: 0.25, clearcoat: 0.6 });
  const carbon = new MeshStandardMaterial({ color: 0x15171c, metalness: 0.4, roughness: 0.45, ...op });
  const tyre = new MeshStandardMaterial({ color: 0x141414, roughness: 0.9, ...op });
  const rimM = new MeshStandardMaterial({ color: 0x23262e, metalness: 0.8, roughness: 0.3, ...op });
  const add = (geo: BufferGeometry, mat: Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    m.castShadow = !ghost;
    m.receiveShadow = !ghost;
    body.add(m);
    return m;
  };
  add(new RoundedBoxGeometry(0.95, 0.5, 3.0, 4, 0.2), paintM, 0, 0.42, -0.1);
  add(new CylinderGeometry(0.16, 0.42, 1.9, 16), paintM, 0, 0.36, 2.15, Math.PI / 2, 0, 0, 1, 1, 0.55);
  add(new RoundedBoxGeometry(0.55, 0.42, 1.9, 4, 0.18), paintM, 0.72, 0.36, -0.35);
  add(new RoundedBoxGeometry(0.55, 0.42, 1.9, 4, 0.18), paintM, -0.72, 0.36, -0.35);
  add(new RoundedBoxGeometry(0.5, 0.55, 1.5, 4, 0.2), paintM, 0, 0.8, -0.8, 0.08);
  add(new RoundedBoxGeometry(0.98, 0.05, 2.6, 2, 0.02), gold, 0, 0.68, 0.1);
  add(new RoundedBoxGeometry(0.6, 0.06, 1.1, 2, 0.03), carbon, 0, 0.7, 0.45);
  add(new SphereGeometry(0.22, 24, 16), ghost ? carbon : new MeshPhysicalMaterial({ color: 0x142454, metalness: 0.3, roughness: 0.25, clearcoat: 1 }), 0, 0.9, 0.35);
  add(new TorusGeometry(0.2, 0.04, 8, 24, Math.PI * 0.9), gold, 0, 0.92, 0.42, 0, 0, Math.PI * 0.05);
  add(new TorusGeometry(0.34, 0.035, 8, 24, Math.PI), carbon, 0, 0.98, 0.42, -Math.PI / 2, 0, 0);
  add(new CylinderGeometry(0.03, 0.03, 0.4), carbon, 0, 0.83, 0.82, 0.3);
  add(new RoundedBoxGeometry(2.0, 0.06, 0.55, 2, 0.02), carbon, 0, 0.16, 3.0);
  add(new RoundedBoxGeometry(1.9, 0.05, 0.35, 2, 0.02), paintM, 0, 0.26, 2.85, -0.25);
  for (const s of [-1, 1]) add(new BoxGeometry(0.04, 0.3, 0.6), paintM, s * 1.0, 0.26, 2.95);
  add(new RoundedBoxGeometry(1.55, 0.07, 0.5, 2, 0.02), carbon, 0, 1.05, -1.95, 0.12);
  add(new RoundedBoxGeometry(1.5, 0.05, 0.3, 2, 0.02), gold, 0, 1.2, -1.85, 0.25);
  for (const s of [-1, 1]) add(new BoxGeometry(0.05, 0.65, 0.75), paintM, s * 0.78, 0.92, -1.95);
  add(new BoxGeometry(0.08, 0.5, 0.2), carbon, 0, 0.78, -1.9);
  // The crash structure carries the rain light, facing back under the rear wing.
  add(new RoundedBoxGeometry(0.34, 0.24, 0.5, 2, 0.05), carbon, 0, 0.46, -1.82);
  const lamp = add(new BoxGeometry(0.3, 0.14, 0.04), new MeshBasicMaterial({ color: 0x551015, toneMapped: false, ...op }), 0, 0.47, -2.08);
  lamp.castShadow = false;
  const bloom = new Sprite(new SpriteMaterial({ map: glowTex(), color: 0xff2a3c, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  bloom.scale.set(1.3, 1.0, 1);
  bloom.position.set(0, 0.47, -2.16);
  bloom.visible = false;
  body.add(bloom);
  const rain = new PointLight(0xff2a3c, 0, 5, 2);
  rain.position.set(0, 0.5, -2.4);
  body.add(rain);
  const wheels: Group[] = [];
  for (const [x, z, r, w] of [
    [0.98, 1.55, 0.34, 0.36],
    [-0.98, 1.55, 0.34, 0.36],
    [0.98, -1.35, 0.38, 0.46],
    [-0.98, -1.35, 0.38, 0.46],
  ] as const) {
    const wg = new Group();
    const t = new Mesh(new CylinderGeometry(r, r, w, 28), tyre);
    t.rotation.z = Math.PI / 2;
    t.castShadow = !ghost;
    wg.add(t);
    const rim = new Mesh(new CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 20), rimM);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    const band = new Mesh(new TorusGeometry(r * 0.8, 0.018, 6, 28), gold);
    band.rotation.y = Math.PI / 2;
    band.position.x = Math.sign(x) * (w / 2 - 0.02);
    wg.add(band);
    wg.position.set(x, r, z);
    body.add(wg);
    wheels.push(wg);
  }
  for (const z of [1.55, -1.35]) for (const s of [-1, 1]) add(new BoxGeometry(0.75, 0.04, 0.06), carbon, s * 0.55, 0.38, z);
  return { root, body, wheels, lamp, bloom, rain, paint: paintM, trim: gold };
}

/** Places a car at (s, x) with its drawn yaw: the width fitted (carFit) so its extremes are the sim's ±CAR_HALF. */
function placeCar(car: Car, path: RacingPath, s: number, x: number, yaw: number, steer: number, fit: boolean): void {
  const f = fit ? carFit(yaw) : { k: 1, shift: 0 };
  const h = headingAt(path, s);
  const p = pointAt(path, s, x + f.shift / LAT_M);
  car.root.position.set(p[0], p[1], p[2]);
  car.root.rotation.set(-Math.atan(gradeAt(path, s)), Math.PI - (h + yaw), 0, "YXZ");
  car.body.scale.set(f.k, 1, 1);
  car.wheels[0]!.rotation.y = car.wheels[1]!.rotation.y = -steer;
}

/* ================================ Smoke ================================ */

/** Puffs in flight (the gallery's dense plume: about 110 a second from each rear wheel at full slide, 1.6 s each). */
const SMOKE_N = 420;
const SMOKE_LIFE = 1.6;

class Smoke {
  readonly points: Points;
  private readonly pos = new Float32Array(SMOKE_N * 3);
  private readonly size = new Float32Array(SMOKE_N);
  private readonly alpha = new Float32Array(SMOKE_N);
  private readonly born = new Float32Array(SMOKE_N).fill(-1e9);
  private readonly vel = new Float32Array(SMOKE_N * 3);
  private next = 0;
  private readonly tint: Color;
  constructor(colour: number, scale: () => number) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(this.pos, 3));
    geo.setAttribute("size", new BufferAttribute(this.size, 1));
    geo.setAttribute("alpha", new BufferAttribute(this.alpha, 1));
    this.tint = new Color(colour);
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: { map: { value: puffTex() }, colour: { value: this.tint }, scale: { value: 800 } },
      vertexShader: `attribute float size; attribute float alpha; varying float vA; uniform float scale;
        void main(){ vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.0);
        gl_PointSize = min(size * scale * 0.5 / -mv.z, scale * 0.18); gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 colour; varying float vA;
        void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(colour, t.a*0.72*vA); }`,
    });
    this.points = new Points(geo, mat);
    this.points.frustumCulled = false;
    this.scaleOf = scale;
  }
  private readonly scaleOf: () => number;
  /** Emits `n` puffs at a point (scene metres), presentation time `t` (s). */
  emit(at: [number, number, number], n: number, t: number, spread: number, seed: number): void {
    for (let i = 0; i < n; i++) {
      const j = this.next;
      this.next = (this.next + 1) % SMOKE_N;
      const r = (Math.sin((seed + i) * 12.9898) * 43758.5453) % 1;
      const q = (Math.sin((seed + i) * 78.233) * 12345.678) % 1;
      this.pos.set([at[0] + r * spread, at[1], at[2] + q * spread], j * 3);
      this.vel.set([r * 1.2, 1.4 + Math.abs(q), q * 1.2], j * 3);
      this.born[j] = t;
    }
  }
  update(t: number, dt: number): void {
    for (let j = 0; j < SMOKE_N; j++) {
      const age = t - this.born[j]!;
      if (age < 0 || age > SMOKE_LIFE) {
        this.alpha[j] = 0;
        continue;
      }
      for (let a = 0; a < 3; a++) this.pos[j * 3 + a] = this.pos[j * 3 + a]! + this.vel[j * 3 + a]! * dt;
      this.size[j] = 1.1 + age * 3.4;
      this.alpha[j] = Math.max(0, 1 - age / SMOKE_LIFE);
    }
    const g = this.points.geometry;
    g.attributes["position"]!.needsUpdate = true;
    g.attributes["size"]!.needsUpdate = true;
    g.attributes["alpha"]!.needsUpdate = true;
    (this.points.material as ShaderMaterial).uniforms["scale"]!.value = this.scaleOf();
  }
}

/* ================================ Grandstand (the gallery's kit) ================================ */

function grandstand(kit: Kit, w: number, h: number, d: number): Group {
  const g = new Group();
  const shell = new MeshStandardMaterial({ color: 0x2a3550, roughness: 0.8 });
  const slopeLen = Math.hypot(h, d);
  const tex = kit.crowd.clone();
  tex.repeat.set(Math.max(1, w / 40), 1);
  tex.needsUpdate = true;
  kit.textures.push(tex);
  const face = new Mesh(new PlaneGeometry(w, slopeLen), new MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xfff0d8, emissiveMap: tex, emissiveIntensity: 0.6, side: DoubleSide }));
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
  // The roof: its top pale, its underside and edges the dark olive the gallery's stands show from below (a pale
  // underside lit by the low sun read as a beige wedge in the sky, Joe's review of #763).
  const under = new MeshStandardMaterial({ color: 0x3a4530, roughness: 0.95 });
  const top = new MeshStandardMaterial({ color: 0xdfe6f2, roughness: 0.5, metalness: 0.3 });
  const roof = new Mesh(new BoxGeometry(w + 2, 0.6, d + 4), [under, under, top, under, under, under]);
  roof.position.set(0, h + 4.5, d / 2 - 1);
  roof.rotation.x = -0.08;
  g.add(roof);
  // The roof's floodlights (the gallery's lit stands): a bright bar every 6 m under the roof's front edge, each with a
  // warm bloom, and the crowd lit by them; bars and blooms are flat, seen only from the road's side.
  const lm = new MeshBasicMaterial({ color: 0xfff4dd, toneMapped: false });
  // The blooms are flat, facing the road (a sprite would turn to an end-on camera and stack into a pale band).
  const bloomM = new MeshBasicMaterial({ map: glowTex(), color: 0xffe2a8, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 });
  const bloomGeo = new PlaneGeometry(6.5, 4.2);
  const barGeo = new PlaneGeometry(2.4, 0.35);
  for (let i = 0; i < Math.floor((w - 2) / 6); i++) {
    const x = -w / 2 + 4 + i * 6;
    // A flat bar facing the road: a row of lit boxes seen end-on stacked into a pale slab in the sky (Joe's review of #763).
    const l = new Mesh(barGeo, lm);
    l.position.set(x, h + 4.1, -0.85);
    l.rotation.y = Math.PI;
    l.userData["bloom"] = true;
    g.add(l);
    const b = new Mesh(bloomGeo, bloomM);
    b.position.set(x, h + 3.9, -0.9);
    b.rotation.y = Math.PI;
    b.userData["bloom"] = true;
    g.add(b);
  }
  g.traverse((o) => {
    const m = o as Mesh;
    if (m.isMesh && !m.userData["bloom"]) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return g;
}

/* ================================ The road, in chunks ================================ */

function meshOf(r: Ribbon, mat: Material, order = 0): Mesh {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(r.pos, 3));
  g.setAttribute("uv", new Float32BufferAttribute(r.uv, 2));
  g.setIndex(new BufferAttribute(r.index, 1));
  g.computeVertexNormals();
  const m = new Mesh(g, mat);
  m.position.set(r.origin[0], r.origin[1], r.origin[2]);
  m.receiveShadow = true;
  m.renderOrder = order;
  return m;
}

/** Spans of consecutive nodes where a predicate holds, inside [i0, i1]. */
function spans(i0: number, i1: number, on: (i: number) => boolean): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null;
  for (let i = i0; i <= i1; i++) {
    const v = on(i);
    if (v && start === null) start = i;
    if ((!v || i === i1) && start !== null) {
      const end = v ? i : i - 1;
      if (end > start) out.push([start, end]);
      start = null;
    }
  }
  return out;
}

/** racingRev 6's plain signpost to the lane ahead (null: none near). */
function laneSign(state: Readonly<RacingState>): string | null {
  const a = racingAltAhead(state);
  if (!a) return null;
  const name = a.plan.name.toUpperCase();
  return a.plan.side > 0 ? `${name} \u25B6` : `\u25C0 ${name}`;
}
/** racingRev 6's lane on this circuit, and its mouth's length (segments). */
interface AltLane {
  plan: NonNullable<ReturnType<typeof racingAltOf>>;
  mouth: number;
}
/**
 * racingRev 6's lane, drawn plainly: tarmac from the kerb to the tyre wall on its side, and between its mouth and its exit
 * a barrier of tyres whose two faces stand at the sim's own edges (the road's kerb line, and RACING_V6_TRIAL.divider in).
 */
function buildAltLane(g: Group, i0: number, i1: number, path: RacingPath, lanes: RacingLanes, kit: Kit, alt: AltLane): void {
  const { plan, mouth } = alt;
  const zone = (i: number) => racingAltZone(plan, mouth, ((i % RACING_LAP_SEGS) + RACING_LAP_SEGS) % RACING_LAP_SEGS);
  const inner = lanes.kerb + RACING_V6_TRIAL.divider;
  // The edges are nodes: a stretch runs to the node after its last segment.
  const stretch = (on: (i: number) => boolean) => spans(i0, i1, (i) => on(i) || on(i - 1));
  for (const [a, b] of stretch((i) => zone(i) > 0)) {
    g.add(meshOf(ribbon(path, a, b, () => plan.side * lanes.kerb, () => plan.side * lanes.wall, 0.02, 14), kit.apron, 1));
  }
  for (const [a, b] of stretch((i) => zone(i) === 2)) {
    for (const face of [wallRibbon(path, a, b, plan.side, lanes.kerb), wallRibbon(path, a, b, plan.side > 0 ? -1 : 1, -inner)]) {
      const m = meshOf(face, kit.wall);
      m.castShadow = true;
      g.add(m);
    }
    // Its end, square to the road.
    if (zone(a - 1) !== 2 && zone(a) === 2) {
      const p = pointAt(path, a * RACING_SEG, (plan.side * (lanes.kerb + inner)) / 2);
      const end = new Mesh(new BoxGeometry(RACING_V6_TRIAL.divider * LAT_M, WALL_H_M, 0.05), kit.wall);
      end.position.set(p[0], p[1] + WALL_H_M / 2, p[2]);
      end.rotation.y = -headingAt(path, a * RACING_SEG);
      g.add(end);
    }
  }
}

/** How far the ground's curtain hangs (m): below the low ground (y −12) from the highest hill. */
const SKIRT_M = 24;

/**
 * The far layer (a closed lap only): the lap's road, ground and walls in FAR_PIECE-node pieces, three meshes a piece
 * (the road with its kerb band, the grass with its curtain, both walls), drawn where no near chunk stands, so the rest
 * of the circuit shows across the infield into the fog.
 */
function buildFarPiece(p: number, path: RacingPath, lanes: RacingLanes, kit: Kit, alt: AltLane | null): Group {
  const g = new Group();
  const i0 = p * FAR_PIECE;
  const i1 = Math.min(RACING_LAP_SEGS, (p + 1) * FAR_PIECE);
  if (alt) buildAltLane(g, i0, i1, path, lanes, kit, alt);
  const { road, kerb, wall } = lanes;
  const wallBack = wall + 0.45 / LAT_M;
  const roads: Ribbon[] = [ribbon(path, i0, i1, () => kerb, () => -kerb, 0.012, 14)];
  const grounds: Ribbon[] = [];
  const walls: Ribbon[] = [];
  for (const side of [1, -1] as const) {
    const reach = new Map<number, number>();
    for (let i = i0; i <= i1; i++) reach.set(i, outfieldReach(path, i, side, wallBack));
    grounds.push(ribbon(path, i0, i1, () => side * kerb, () => side * wall, 0.01, 6));
    grounds.push(ribbon(path, i0, i1, () => side * wallBack, (i) => side * reach.get(i)!, 0.0, 12));
    walls.push(wallRibbon(path, i0, i1, side, wall));
    const skirt = meshOf(skirtRibbon(path, i0, i1, (i) => side * reach.get(i)!, SKIRT_M), kit.skirt);
    g.add(skirt);
  }
  void road;
  g.add(meshOf(mergeRibbons(roads), kit.road), meshOf(mergeRibbons(grounds), kit.grass), meshOf(mergeRibbons(walls), kit.wall));
  return g;
}

function buildChunk(c: number, path: RacingPath, lanes: RacingLanes, furniture: CornerFurniture[], kit: Kit, opts: { easy: boolean; aids: number; alt: AltLane | null }): Group {
  const g = new Group();
  const i0 = Math.max(-NODES_BEFORE, c * CHUNK);
  const i1 = Math.min(NODE_LAST, (c + 1) * CHUNK);
  if (i1 <= i0) return g;
  const track = path.track;
  const road = lanes.road;
  const kerb = lanes.kerb;
  const wall = lanes.wall;
  const wallBack = wall + 0.45 / LAT_M;
  if (opts.alt) buildAltLane(g, i0, i1, path, lanes, kit, opts.alt);
  g.add(meshOf(ribbon(path, i0, i1, () => road, () => -road, 0.012, 14), kit.road));
  // The band from the road's edge to the kerb's outer edge (where a wheel goes off): kerbs round the corners, an apron elsewhere.
  const corner = (i: number) => cornerSideAt(track, i);
  for (const side of [1, -1] as const) {
    for (const [a, b] of spans(i0, i1, (i) => corner(i).inCorner)) g.add(meshOf(ribbon(path, a, b, () => side * road, () => side * kerb, 0.03, 4), kit.kerb));
    for (const [a, b] of spans(i0, i1, (i) => !corner(i).inCorner)) g.add(meshOf(ribbon(path, a, b, () => side * road, () => side * kerb, 0.02, 6), kit.apron));
    // Kerb to the wall: gravel on a corner's outside, grass elsewhere.
    const outside = (i: number) => {
      const k = corner(i);
      return k.inCorner && k.dir !== 0 && -k.dir === side;
    };
    for (const [a, b] of spans(i0, i1, outside)) g.add(meshOf(ribbon(path, a, b, () => side * kerb, () => side * wall, 0.015, 6), kit.gravel));
    for (const [a, b] of spans(i0, i1, (i) => !outside(i))) g.add(meshOf(ribbon(path, a, b, () => side * kerb, () => side * wall, 0.01, 6), kit.grass));
    // Beyond the wall: the infield and the outfield grass, out to its cap or to where another part of the circuit's ground
    // starts (half way to it): never laid over another road; a curtain hangs from its edge.
    const reach = new Map<number, number>();
    for (let i = i0; i <= i1; i++) reach.set(i, outfieldReach(path, i, side, wallBack));
    g.add(meshOf(ribbon(path, i0, i1, () => side * wallBack, (i) => side * reach.get(i)!, 0.0, 12), kit.grass));
    g.add(meshOf(skirtRibbon(path, i0, i1, (i) => side * reach.get(i)!, SKIRT_M), kit.skirt));
    const w = meshOf(wallRibbon(path, i0, i1, side, wall), kit.wall);
    w.castShadow = true;
    g.add(w);
  }
  // The chequered line at each lap's start and the finish.
  for (let lap = 0; lap <= RACING_LAPS; lap++) {
    const at = lap * RACING_LAP_SEGS;
    if (at >= i0 && at < i1) g.add(meshOf(ribbon(path, at, at + 1, () => road, () => -road, 0.022, 1.85), kit.chequer, 1));
  }
  // Easy's faint racing line.
  if (opts.easy) {
    const line = meshOf(ribbon(path, i0, i1, (i) => racingLineAt(track, i, road) + 0.5 / LAT_M, (i) => racingLineAt(track, i, road) - 0.5 / LAT_M, 0.03, 4), kit.line, 3);
    g.add(line);
  }
  // Corner furniture: the braking strip across the road, the boards and the sign behind the wall on the outside.
  const sMin = i0 * RACING_SEG;
  const sMax = i1 * RACING_SEG;
  const place = (s: number, side: number, lat: number, mat: Material, w: number, h: number, y: number) => {
    const p = pointAt(path, s, side * lat);
    const hd = headingAt(path, s);
    const grp = new Group();
    const board = new Mesh(new PlaneGeometry(w, h), mat);
    board.position.y = y;
    grp.add(board);
    const leg = new Mesh(new BoxGeometry(0.12, y, 0.12), kit.postDark);
    leg.position.y = y / 2;
    grp.add(leg);
    grp.position.set(p[0], p[1], p[2]);
    // Facing the oncoming car.
    grp.rotation.y = -hd;
    grp.traverse((o) => ((o as Mesh).isMesh ? ((o as Mesh).castShadow = true) : null));
    g.add(grp);
  };
  for (const f of furniture) {
    for (const lap of f.laps) {
      if (opts.aids >= 1 && lap.strip[1] >= sMin && lap.strip[0] < sMax) {
        const a = Math.round(lap.strip[0] / RACING_SEG);
        const b = Math.round(lap.strip[1] / RACING_SEG);
        // Built by the chunk it starts in (it may run on into the next).
        if (a >= i0 && a < i1) {
          g.add(meshOf(ribbon(path, a, b, () => road - 0.3 / LAT_M, () => -(road - 0.3 / LAT_M), 0.025, (b - a) * SEG_M, a * SEG_M), kit.strip, 2));
          g.add(meshOf(ribbon(path, a - 3, b + 3, () => road - 0.1 / LAT_M, () => -(road - 0.1 / LAT_M), 0.05, (b - a + 6) * SEG_M, (a - 3) * SEG_M), kit.stripGlow, 3));
        }
      }
      if (opts.aids >= 1)
        lap.boards.forEach((s, k) => {
          if (s >= sMin && s < sMax) place(s, f.outside, wallBack + 1.0 / LAT_M, boardMat(kit, [150, 100, 50][k]!), 1.4, 1.05, 1.6);
        });
      if (lap.sign >= sMin && lap.sign < sMax) place(lap.sign, f.outside, wallBack + 1.4 / LAT_M, signMat(kit, f.kmh), 1.8, 1.8, 2.6);
    }
  }
  // Catch-fence posts behind the wall round the corners' outsides, every 4 segments.
  const mtx = new Matrix4();
  const posts = new InstancedMesh(new CylinderGeometry(0.06, 0.06, 4, 6), kit.post, Math.ceil(CHUNK / 4) * 2 + 2);
  let pc = 0;
  for (let i = Math.ceil(i0 / 4) * 4; i < i1; i += 4) {
    const k = corner(i);
    if (!k.inCorner) continue;
    const side = -k.dir || 1;
    const p = pointAt(path, i * RACING_SEG, side * (wallBack + 0.7 / LAT_M), 2);
    mtx.makeTranslation(p[0], p[1], p[2]);
    posts.setMatrixAt(pc++, mtx);
  }
  posts.count = pc;
  if (pc) g.add(posts);
  else posts.geometry.dispose();
  // Trees beyond the run-off, from the chunk's own seed, kept clear of any road within reach.
  const R = rng(0x7ee5 + c * 7919);
  const nT = Math.round((64 * CHUNK) / 48);
  const trunkGeo = new CylinderGeometry(0.25, 0.35, 3, 6);
  const crownGeo = new ConeGeometry(2.4, 7, 8);
  const trunks = new InstancedMesh(trunkGeo, kit.trunk, nT);
  const crowns = new InstancedMesh(crownGeo, kit.crown, nT);
  crowns.castShadow = true;
  const col = new Color();
  let n = 0;
  // Clear of every road within reach (this part's own nodes by distance; any other part, lap 2's included, by the grid).
  const near = (i: number, x: number, z: number) => {
    const r = wall * LAT_M + 14;
    for (let j = Math.max(-NODES_BEFORE, Math.floor(i) - 6); j <= Math.min(NODE_LAST, Math.ceil(i) + 6); j++) {
      const q = pointAt(path, j * RACING_SEG, 0);
      if ((q[0] - x) ** 2 + (q[2] - z) ** 2 < r * r) return true;
    }
    return otherPartWithin(path, Math.round(i), x, z, r);
  };
  const q = new Quaternion();
  for (let tries = 0; tries < nT * 3 && n < nT; tries++) {
    const i = i0 + R() * (i1 - i0);
    const side = R() < 0.5 ? -1 : 1;
    const lat = side * (wall * LAT_M + 14 + R() * R() * 90);
    const p = pointAt(path, i * RACING_SEG, lat / LAT_M);
    if (near(i, p[0], p[2]) || !onOwnGround(path, i, side > 0 ? 1 : -1, Math.abs(lat), wallBack)) continue;
    const s = 0.7 + R() * 0.9;
    mtx.compose(new Vector3(p[0], p[1] + 1.5 * s, p[2]), q, new Vector3(s, s, s));
    trunks.setMatrixAt(n, mtx);
    mtx.compose(new Vector3(p[0], p[1] + 6.5 * s, p[2]), q, new Vector3(s, s * (0.8 + R() * 0.5), s));
    crowns.setMatrixAt(n, mtx);
    crowns.setColorAt(n, col.setHSL(0.27 + R() * 0.08, 0.45, 0.2 + R() * 0.1));
    n++;
  }
  trunks.count = crowns.count = n;
  g.add(trunks, crowns);
  // Grandstands along each lap's start straight (both sides) and on the outside of each hairpin.
  for (let lap = 0; lap <= RACING_LAPS; lap++) {
    const base = lap * RACING_LAP_SEGS;
    const stands: [number, number, number][] = [
      [base - 30, -1, 60],
      [base + 26, -1, 46],
      // Past the line on the right, where the win's drone looks from the road's left: the crowd behind the slide.
      [base + 55, 1, 80],
    ];
    if (lap < RACING_LAPS)
      for (const corner of track.corners) if (corner.kind === 3) stands.push([base + corner.start + (corner.len >> 1), -corner.dir, 46]);
    for (const [at, side, w] of stands) {
      if (at < i0 || at >= i1) continue;
      // Only on this part's own ground, its back corners included (never over another road).
      const backM = wallBack * LAT_M + 6 + 13;
      const halfNodes = Math.ceil(w / 2 / SEG_M);
      const sd = side > 0 ? 1 : -1;
      if (![at - halfNodes, at, at + halfNodes].every((k) => onOwnGround(path, k, sd, backM, wallBack))) continue;
      const p = pointAt(path, at * RACING_SEG, side * (wallBack + 6 / LAT_M));
      const hd = headingAt(path, at * RACING_SEG);
      const gs = grandstand(kit, w, 12, 11);
      gs.position.set(p[0], p[1], p[2]);
      // The crowd's face looks down the stand's −z: turned to face the road (the right of the road is (cos h, 0, sin h)).
      gs.rotation.y = side > 0 ? Math.PI / 2 - hd : -Math.PI / 2 - hd;
      g.add(gs);
    }
  }
  return g;
}

function disposeGroup(g: Object3D, kit: Kit): void {
  const keep = new Set<Material>([kit.road, kit.apron, kit.kerb, kit.gravel, kit.grass, kit.skirt, kit.wall, kit.strip, kit.stripGlow, kit.line, kit.chequer, kit.post, kit.postDark, kit.trunk, kit.crown, ...kit.board.values(), ...kit.sign.values()]);
  g.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    m.geometry?.dispose();
    // A stand's floodlight blooms: their material only (the glow texture is shared).
    if (m.userData["bloom"]) {
      (m.material as Material).dispose();
      return;
    }
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) if (!keep.has(mat)) {
      (mat as MeshStandardMaterial).map?.dispose();
      mat.dispose();
    }
  });
}

/* ================================ The gantry: start lights over the line, the chequered beam and flag ================================ */

interface Gantry {
  group: Group;
  lamps: Mesh[][];
  on: Material;
  off: Material;
  flag: Mesh;
  flagBase: Float32Array;
}

function buildGantry(kit: Kit, road: number): Gantry {
  const group = new Group();
  const half = road * LAT_M;
  const mat = new MeshStandardMaterial({ color: 0x1c2233, metalness: 0.5, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const leg = new Mesh(new BoxGeometry(0.6, 8, 0.6), mat);
    leg.position.set(s * (half + 2.5), 4, 0);
    leg.castShadow = true;
    group.add(leg);
  }
  const beam = new Mesh(new BoxGeometry(2 * half + 6, 1.4, 0.8), mat);
  beam.position.set(0, 8, 0);
  beam.castShadow = true;
  group.add(beam);
  const chq = canvasTex(256, 32, (g, w, h) => {
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4";
        g.fillRect((i * w) / 16, (j * h) / 2, w / 16 + 1, h / 2 + 1);
      }
  });
  kit.textures.push(chq);
  const face = new Mesh(new PlaneGeometry(2 * half + 5, 1.0), new MeshBasicMaterial({ map: chq }));
  face.position.set(0, 8, 0.42);
  group.add(face);
  // Five light pods under the beam (racingLightsOn), two lamps each, facing the grid.
  const on = new MeshBasicMaterial({ color: 0xff2a1e, toneMapped: false });
  const off = new MeshStandardMaterial({ color: 0x2a1416, roughness: 0.5 });
  const podM = new MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.6 });
  const lamps: Mesh[][] = [];
  for (let i = 0; i < RACING_V2_LIGHTS; i++) {
    const x = -2 * half * 0.33 + (i * (4 * half * 0.33)) / (RACING_V2_LIGHTS - 1);
    const pod = new Mesh(new BoxGeometry(0.9, 1.9, 0.5), podM);
    pod.position.set(x, 6.3, 0.3);
    group.add(pod);
    const pair: Mesh[] = [];
    for (let r = 0; r < 2; r++) {
      const l = new Mesh(new CylinderGeometry(0.28, 0.28, 0.1, 18), off);
      l.rotation.x = Math.PI / 2;
      l.position.set(x, 6.75 - r * 0.85, 0.58);
      group.add(l);
      pair.push(l);
    }
    lamps.push(pair);
  }
  // The marshal's chequered flag on a pole on the gantry's left.
  const ftex = canvasTex(256, 192, (g, w, h) => {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++) {
        g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4";
        g.fillRect((i * w) / 8, (j * h) / 6, w / 8 + 1, h / 6 + 1);
      }
  });
  kit.textures.push(ftex);
  const fgeo = new PlaneGeometry(3.2, 2.2, 18, 6);
  fgeo.translate(1.6, 0, 0);
  const flag = new Mesh(fgeo, new MeshStandardMaterial({ map: ftex, side: DoubleSide, roughness: 0.8 }));
  flag.position.set(-2, 10.6, 0);
  flag.rotation.y = Math.PI / 2;
  group.add(flag);
  const pole = new Mesh(new CylinderGeometry(0.06, 0.06, 4.2), kit.post);
  pole.position.set(-2, 10.4, 0);
  group.add(pole);
  return { group, lamps, on, off, flag, flagBase: (fgeo.attributes["position"]!.array as Float32Array).slice() };
}

function waveFlag(g: Gantry, t: number): void {
  const geo = g.flag.geometry;
  const p = geo.attributes["position"]!.array as Float32Array;
  const b = g.flagBase;
  for (let i = 0; i < p.length; i += 3) {
    const x = b[i]!;
    const k = x / 3.2;
    p[i + 2] = Math.sin(x * 2.2 - t * 7) * 0.35 * k + Math.sin(b[i + 1]! * 1.5 + t * 4) * 0.08 * k;
    p[i + 1] = b[i + 1]! - k * k * 0.15;
  }
  geo.attributes["position"]!.needsUpdate = true;
  geo.computeVertexNormals();
}

/* ================================ The view ================================ */

interface SectorMemo {
  /** The tick each sector line was crossed (index k: the line ending sector k; −1 unknown). */
  cross: number[];
  lastSector: number;
  /** Presentation time (ms) the chip for sector `chip` was raised. */
  chipAt: number;
  chip: number;
}

const SECTOR_CHIP_MS = 2500;

export class RacingView implements ThreeView<RacingState> {
  private readonly scene: Scene;
  private readonly kit: Kit;
  private readonly path: RacingPath;
  private readonly lanes: RacingLanes;
  private readonly furniture: CornerFurniture[];
  private readonly chunks = new Map<number, Group>();
  private readonly far: Group[] = [];
  private smokeDue = 0;
  private trap: Mesh | null = null;
  private car: Car;
  /** The skin on the car (skins3d.ts), and what it made. */
  private worn: string | null = null;
  private readonly wornParts: Owned = [];
  private readonly ghosts: Car[] = [];
  private readonly smoke: Smoke;
  private readonly dust: Smoke;
  private readonly sky: Mesh;
  private readonly hills: Group;
  private readonly sun: DirectionalLight;
  private readonly gantry: Gantry;
  private readonly hud2d: HTMLCanvasElement | null;
  private mem: RigMemory = rigMemory();
  private readonly sectors: SectorMemo = { cross: [], lastSector: 0, chipAt: -1e9, chip: -1 };
  private readonly opts: { easy: boolean; aids: number; alt: AltLane | null };
  private endAt: number | null = null;
  private lastNow: number | null = null;
  private hud: Racing3dHud | null = null;
  private box: HudBox = { width: 390, height: 727, ox: 0, oy: 0, k: 1 };
  private readonly disposers: (() => void)[] = [];

  constructor(
    private readonly host: ThreeHost,
    private readonly canvas: HTMLCanvasElement | null,
    state: Readonly<RacingState>,
  ) {
    const scene = host.scene;
    this.scene = scene;
    this.kit = makeKit();
    this.path = racingPath(racingTrackOf(state));
    this.lanes = racingLanes(state.lv);
    this.furniture = racingCornerFurniture(state);
    const aids = state.lv ? state.lv.aids : 1;
    const plan = racingAltOf(state);
    this.opts = { easy: aids >= 2, aids, alt: plan ? { plan, mouth: racingAltMouth(state) } : null };
    // The sunset: sky dome, fog, a soft environment from the sky, the low sun and a hemisphere fill.
    this.sky = skyDome("#1f2d6b", "#c9739a", "#ffb36b", "#ffb36a", 900);
    scene.add(this.sky);
    scene.fog = new Fog(0xd98f86, 260, 900);
    if (host.renderer) {
      const pmrem = new PMREMGenerator(host.renderer);
      const envScene = new Scene();
      envScene.add(skyDome("#3a3f7a", "#e07a50", "#ffc27a", "#ffb36a", 50));
      const env = pmrem.fromScene(envScene, 0.02).texture;
      scene.environment = env;
      this.disposers.push(() => {
        env.dispose();
        pmrem.dispose();
      });
    }
    const hemi = new HemisphereLight(0xb8c4ff, 0x3a4a2c, 0.75);
    scene.add(hemi);
    this.sun = new DirectionalLight(0xffc996, 2.3);
    if (!host.software) {
      this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048);
      const c = this.sun.shadow.camera;
      c.left = -40;
      c.right = 40;
      c.top = 40;
      c.bottom = -40;
      c.far = 400;
      this.sun.shadow.bias = -0.0004;
      this.sun.shadow.normalBias = 0.04;
    }
    scene.add(this.sun, this.sun.target);
    // Distant hills, a ring round the car.
    this.hills = new Group();
    const hillM = new MeshStandardMaterial({ color: 0x5b4a6e, roughness: 1 });
    const R = rng(7);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const h = new Mesh(new ConeGeometry(90 + R() * 80, 40 + R() * 70, 7), hillM);
      h.position.set(Math.cos(a) * 640, -8, Math.sin(a) * 640);
      this.hills.add(h);
    }
    // A treeline on the horizon (the gallery's forest edge), a ring round the eye like the hills.
    const ringN = 220;
    const ringTrees = new InstancedMesh(new ConeGeometry(4, 16, 7), new MeshStandardMaterial({ color: 0x23402a, roughness: 1 }), ringN);
    const m4 = new Matrix4();
    const qq = new Quaternion();
    for (let i = 0; i < ringN; i++) {
      const a = (i / ringN) * Math.PI * 2 + R() * 0.02;
      const r = 300 + R() * 120;
      const k = 0.7 + R() * 0.9;
      m4.compose(new Vector3(Math.cos(a) * r, 8 * k - 4, Math.sin(a) * r), qq, new Vector3(k, k, k));
      ringTrees.setMatrixAt(i, m4);
    }
    this.hills.add(ringTrees);
    scene.add(this.hills);
    // A ground far below the road's lowest point, out to the fog.
    const ground = new Mesh(new PlaneGeometry(4000, 4000), this.kit.grass);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -12;
    ground.name = "ground";
    scene.add(ground);
    this.gantry = buildGantry(this.kit, this.lanes.road);
    scene.add(this.gantry.group);
    this.car = buildCar();
    scene.add(this.car.root);
    for (let i = 0; i < 3; i++) {
      const gcar = buildCar(0x9ab4ff, 0xe2c07a, true);
      gcar.root.visible = false;
      scene.add(gcar.root);
      this.ghosts.push(gcar);
    }
    // Point sizes are in the drawing buffer's pixels: the canvas's own height (its CSS height × the pixel ratio).
    const scale = () => (this.canvas ? this.canvas.height || this.canvas.clientHeight || 800 : 800);
    this.smoke = new Smoke(0xf1ede8, scale);
    this.dust = new Smoke(0xb59c74, scale);
    scene.add(this.smoke.points, this.dust.points);
    if (host.software) liteMaterials(scene);
    // The HUD canvas, laid over the 3D canvas (the same box), under the stage's own 2D canvas.
    this.hud2d = canvas && typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (this.hud2d && canvas?.parentElement) {
      this.hud2d.setAttribute("data-three-hud", "racing");
      this.hud2d.setAttribute("aria-hidden", "true");
      this.hud2d.style.cssText = canvas.style.cssText;
      this.hud2d.className = canvas.className;
      this.hud2d.style.pointerEvents = "none";
      canvas.parentElement.insertBefore(this.hud2d, canvas.nextSibling);
    }
  }

  /** The world box's place in the 3D canvas (the stage writes it as data-box = "ox,oy" when the canvas fills the play area). */
  private canvasBox(size: CanvasSize): HudBox {
    const c = this.canvas;
    const width = c?.clientWidth || size.width;
    const height = c?.clientHeight || size.height;
    let ox = 0;
    let oy = 0;
    const raw = c?.dataset["box"];
    if (raw) {
      const [a, b] = raw.split(",").map(Number);
      ox = Number.isFinite(a) ? a! : 0;
      oy = Number.isFinite(b) ? b! : 0;
    }
    return { width, height, ox, oy, k: size.width / RACING_WORLD_W };
  }

  private ensureChunks(s: number): void {
    const cNow = Math.floor(s / RACING_SEG / CHUNK);
    const want = new Set<number>(racingChunksShown(s));
    for (const [c, g] of this.chunks)
      if (!want.has(c)) {
        this.scene.remove(g);
        disposeGroup(g, this.kit);
        this.chunks.delete(c);
      }
    // The far layer: built once, each piece hidden while a near chunk stands over it.
    if (this.path.closed) {
      if (!this.far.length)
        for (let p = 0; p * FAR_PIECE < RACING_LAP_SEGS; p++) {
          const g = buildFarPiece(p, this.path, this.lanes, this.kit, this.opts.alt);
          if (this.host.software) liteMaterials(g);
          this.scene.add(g);
          this.far.push(g);
        }
      const hidden = farPiecesHidden(s);
      this.far.forEach((g, p) => (g.visible = !hidden.has(p)));
    }
    // At most two new chunks a frame (a long jump builds over a few frames, nearest first).
    let built = 0;
    for (const c of [...want].sort((a, b) => Math.abs(a - cNow) - Math.abs(b - cNow))) {
      if (this.chunks.has(c)) continue;
      if (built >= 2 && Math.abs(c - cNow) > 1) break;
      const g = buildChunk(c, this.path, this.lanes, this.furniture, this.kit, this.opts);
      if (this.host.software) liteMaterials(g);
      this.scene.add(g);
      this.chunks.set(c, g);
      built++;
    }
  }

  /** Observes the sector lines as the run crosses them (display only). */
  private observeSectors(state: Readonly<RacingState>, now: number): void {
    const m = this.sectors;
    if (state.sector < m.lastSector) {
      m.cross = [];
      m.chip = -1;
    }
    while (m.lastSector < state.sector) {
      const k = m.lastSector;
      // The tick the line was crossed, from the distance run past it this tick.
      const line = (k + 1) * RACING_SECTOR_LEN;
      const past = Math.max(0, state.s - line);
      m.cross[k] = state.tick - Math.min(1, past / Math.max(1, state.v));
      m.lastSector++;
      m.chip = k;
      m.chipAt = now;
    }
    m.lastSector = state.sector;
  }

  private sectorChip(state: Readonly<RacingState>, now: number): Racing3dHud["sector"] {
    const m = this.sectors;
    const k = m.chip;
    if (k < 0 || k >= RACING_SECTORS - 1 || now - m.chipAt > SECTOR_CHIP_MS) return null;
    const alpha = Math.min(1, (SECTOR_CHIP_MS - (now - m.chipAt)) / 250);
    const go = racingGoTick(state.rev);
    const time = (j: number) => {
      const a = j === 0 ? go : m.cross[j - 1];
      const b = m.cross[j];
      return a === undefined || b === undefined ? null : b - a;
    };
    const label = `SECTOR ${(k % RACING_SECTORS_PER_LAP) + 1}`;
    const mine = time(k);
    // Lap 2: the gap to the same sector on lap 1 (the run's own best so far; the client holds no other best), for the
    // flying sectors only (lap 1's first sector is a standing start); otherwise the sector's own time.
    const prev = k > RACING_SECTORS_PER_LAP ? time(k - RACING_SECTORS_PER_LAP) : null;
    if (mine !== null && prev !== null) {
      const gap = Math.round(mine - prev);
      return { label, value: gapText(gap), tone: gap <= 0 ? "good" : "bad", alpha };
    }
    if (mine !== null) return { label, value: (mine / 60).toFixed(2), tone: "plain", alpha };
    return null;
  }

  draw(state: Readonly<RacingState>, size: CanvasSize, ratio: number, nowMs: number): void {
    const box = this.canvasBox(size);
    this.box = box;
    setRacingSteerLive({ view3d: true });
    const dt = this.lastNow === null ? 16 : Math.max(0, Math.min(100, nowMs - this.lastNow));
    this.lastNow = nowMs;
    const tNow = nowMs / 1000;
    // The staged intro demo's cut: the camera and the sector times start afresh from the moment it cuts to.
    if (cutSince(this.mem)) {
      this.mem = rigMemory();
      Object.assign(this.sectors, { cross: [], lastSector: state.sector, chip: -1 });
    }
    this.observeSectors(state, nowMs);
    const over = racingIsOver(state);
    if (over && this.endAt === null) this.endAt = nowMs;
    if (!over) this.endAt = null;
    const tEnd = this.endAt === null ? 0 : (nowMs - this.endAt) / 1000;
    const win = over && state.finishTick > 0;

    // Where the car is drawn, its attitude and the camera.
    let s = state.s;
    let x = state.x;
    let yaw = 0;
    let steer = 0;
    let speed = speedMs(state.v);
    let slide = 0;
    let fin: FinishPose | null = null;
    let fit = true;
    if (over) {
      fin = win ? winPose(this.path, state, tEnd, box.width, box.height, this.lanes) : lossPose(this.path, state, this.lanes, tEnd, box.width, box.height);
      s = fin.s;
      x = fin.x;
      yaw = fin.yaw;
      steer = fin.steer;
      speed = fin.speed;
      slide = fin.smoke;
      // After the end nothing collides: the slide past the line keeps the car's own width.
      fit = false;
    } else {
      const a = carAttitude(state);
      yaw = a.yaw;
      slide = a.slide;
      // The front wheels turn at most WHEEL_STEER_MAX in the race, so the tyres stay inside the car's collision width.
      steer = ((state.rev >= 2 ? state.wheel : state.steer) / 100) * WHEEL_STEER_MAX;
    }
    this.ensureChunks(s);
    // The loss's gravel trap where the car rolls off and stops (fading in as it leaves the road).
    if (over && !win) {
      if (!this.trap) {
        const t = lossTrap(this.path, state, this.lanes);
        const mat = (this.kit.gravel as MeshStandardMaterial).clone();
        mat.transparent = true;
        mat.polygonOffset = true;
        mat.polygonOffsetFactor = -1;
        this.trap = meshOf(ribbon(this.path, t.i0, t.i1, t.inner, () => t.side * this.lanes.wall, 0.018, 6), mat, 1);
        if (this.host.software) liteMaterials(this.trap);
        this.scene.add(this.trap);
      }
      (this.trap.material as Material).opacity = easeIn(tEnd, 0, 0.5);
    } else if (this.trap) {
      this.scene.remove(this.trap);
      disposeGroup(this.trap, this.kit);
      this.trap = null;
    }
    placeCar(this.car, this.path, s, x, yaw, steer, fit);
    // Brake light; the loss's rain light.
    const lampM = this.car.lamp.material as MeshBasicMaterial;
    if (over && !win) {
      const on = rainLight(tEnd);
      lampM.color.setHex(0x5a0a14).lerp(new Color(0xff3346), on);
      this.car.bloom.visible = on > 0;
      (this.car.bloom.material as SpriteMaterial).opacity = on;
      this.car.bloom.scale.set(1.3 * (0.6 + 0.4 * on), 1.0 * (0.6 + 0.4 * on), 1);
      this.car.rain.intensity = 6 * on;
    } else {
      lampM.color.setHex(!over && state.pedal < 0 ? 0xff2030 : 0x551015);
      this.car.bloom.visible = false;
      this.car.rain.intensity = 0;
    }
    // Camera: the chase (eased heading), or the finish's own.
    let pose;
    if (fin) pose = fin.camera;
    else {
      const hRoad = (headingAt(this.path, s) + headingAt(this.path, s + 6 * RACING_SEG)) / 2;
      const prev = this.mem.v["h"];
      let h = hRoad;
      if (prev !== undefined) while (h - prev > Math.PI) h -= Math.PI * 2;
      if (prev !== undefined) while (h - prev < -Math.PI) h += Math.PI * 2;
      const hh = rigEase(this.mem, "h", h, dt, 120);
      pose = chasePose(this.path, s, x, box.width, box.height, hh);
    }
    const cam = racingCamera(pose, box.width, box.height);
    this.host.setCamera(cam);
    // Sky and hills follow the eye; the sun's shadow box follows the car.
    this.sky.position.set(pose.eye[0], pose.eye[1], pose.eye[2]);
    this.hills.position.set(pose.eye[0], 0, pose.eye[2]);
    const cp = this.car.root.position;
    this.sun.position.set(cp.x + SUN_DIR.x * 160, cp.y + 60, cp.z + SUN_DIR.z * 160);
    this.sun.target.position.copy(cp);
    this.sun.target.updateMatrixWorld();
    // The gantry over the nearest line (each lap's start and the finish).
    const lineIdx = Math.max(0, Math.min(RACING_LAPS, Math.round(s / RACING_LAP)));
    // The start's lights hang 20 m up the road from the grid (the 2D renderer's gantry ahead of the car); the finish's
    // beam is over its line.
    const ls = lineIdx * RACING_LAP + (lineIdx === 0 ? Math.round(20 / S_M) : 0);
    const gp = pointAt(this.path, ls, 0);
    this.gantry.group.position.set(gp[0], gp[1], gp[2]);
    this.gantry.group.rotation.y = -headingAt(this.path, ls);
    const lit = racingLightsOn(state.rev, state.tick);
    this.gantry.lamps.forEach((pair, i) => pair.forEach((l) => (l.material = i < lit ? this.gantry.on : this.gantry.off)));
    if (win || lineIdx === RACING_LAPS) waveFlag(this.gantry, tNow);
    // Tyre smoke at the limit; dust off the tarmac.
    const rear = (side: number) => {
      const h = headingAt(this.path, s);
      const p = pointAt(this.path, s, x + side * 0.9 / LAT_M);
      return [p[0] - Math.sin(h + yaw) * 1.35, p[1] + 0.3, p[2] + Math.cos(h + yaw) * 1.35] as [number, number, number];
    };
    if (slide > 0.04 && speed > 3) {
      // By time, not by frame: about 110 puffs a second from each rear wheel at full slide.
      this.smokeDue += Math.min(0.1, dt / 1000) * 110 * Math.min(1, slide * 1.4);
      const n = Math.max(1, Math.floor(this.smokeDue));
      this.smokeDue = Math.max(0, this.smokeDue - n);
      this.smoke.emit(rear(1), n, tNow, 0.7, state.tick * 7 + Math.round(tNow * 60));
      this.smoke.emit(rear(-1), n, tNow, 0.7, state.tick * 13 + Math.round(tNow * 60));
    }
    if (!over && state.off && speed > 3) this.dust.emit(rear(Math.sign(state.x) || 1), 2, tNow, 1, state.tick * 3);
    this.smoke.update(tNow, dt / 1000);
    this.dust.update(tNow, dt / 1000);
    // Ghosts (other players in a room).
    const near = nearestRacingGhosts(racingGhostsNow(), state.s, state.x);
    const tags: Racing3dHud["tags"] = [];
    this.ghosts.forEach((g, i) => {
      const gh = near[i];
      g.root.visible = !!gh && !over;
      if (!gh || over) return;
      placeCar(g, this.path, gh.s, gh.x, 0, 0, true);
      const sp = project(cam, [g.root.position.x, g.root.position.y + 2.2, g.root.position.z]);
      if (gh.name && sp.depth < 1 && sp.depth > -1) tags.push({ name: gh.name, x: sp.x, y: sp.y, colour: gh.colour });
    });
    this.hud = this.buildHud(state, cam, nowMs, tEnd, fin, tags);
    // The review shots' fast-forward (dev builds only; scripts/shots/racing-3d-shots.ts): frames on the way to a moment
    // are observed but not drawn. Production builds drop the test.
    if (import.meta.env?.DEV && typeof window !== "undefined" && (window as unknown as { __DUELZ_3D_SKIP__?: boolean }).__DUELZ_3D_SKIP__) return;
    this.host.render(box.width, box.height, ratio);
    this.paintHud(state, ratio);
    // The review shots' frame grab (dev builds only): the frame just drawn, read in the task that drew it, so the shots
    // (with its HUD) can tell a screenshot that shows an older WebGL frame (software GL in a headless browser) and take it again.
    if (import.meta.env?.DEV && typeof window !== "undefined") {
      const w = window as unknown as { __DUELZ_3D_GRAB__?: boolean | string };
      const gl = this.host.renderer?.domElement;
      if (w.__DUELZ_3D_GRAB__ === true && gl) {
        const c = document.createElement("canvas");
        c.width = gl.width;
        c.height = gl.height;
        const g = c.getContext("2d");
        g?.drawImage(gl, 0, 0);
        if (this.hud2d) g?.drawImage(this.hud2d, 0, 0, gl.width, gl.height);
        w.__DUELZ_3D_GRAB__ = c.toDataURL();
      }
    }
  }

  private buildHud(state: Readonly<RacingState>, cam: ReturnType<typeof racingCamera>, now: number, tEnd: number, fin: FinishPose | null, tags: Racing3dHud["tags"]): Racing3dHud {
    const go = racingGoTick(state.rev);
    const done = state.finishTick > 0;
    const over = racingIsOver(state);
    const clockTicks = done ? state.finishTick - go : Math.min(racingRaceTicks(state), RACING_RUN_TICKS);
    const hud: Racing3dHud = {
      lap: `LAP ${racingLap(state)}/${RACING_LAPS}`,
      clock: lapClock(clockTicks),
      name: state.tick < go + 120 ? RACING_CIRCUITS[racingCircuitOf(state.seed)]!.name.toUpperCase() : laneSign(state),
      sector: over ? null : this.sectorChip(state, now),
      speed: Math.round(((fin ? fin.speed : speedMs(state.v)) * 3.6) as number),
      off: !over && state.off === 1,
      juice: null,
      finish: null,
      banked: null,
      tags,
      racing: !over,
    };
    if (!fin) hud.speed = racingKmh(state.v);
    const carAt = this.car.root.position;
    if (over && done) {
      // The win: CHEQUERED! over the car, FINISH and the lap gap, then RUN BANKED (the score is the header's).
      const sp = project(cam, [carAt.x, carAt.y + 2.6, carAt.z]);
      const ja = easeIn(tEnd, 0, 0.15) * (1 - easeIn(tEnd, WIN.juiceTo - 0.5, WIN.juiceTo));
      hud.juice = { text: "CHEQUERED!", x: sp.x, y: sp.y - 52, alpha: ja, tone: "win" };
      hud.finish = { label: "FINISH", value: lapClock(state.finishTick - go), alpha: easeIn(tEnd, 0, 0.3) };
      const lap1 = this.sectors.cross[RACING_SECTORS_PER_LAP - 1];
      if (lap1 !== undefined) {
        const gap = Math.round(state.finishTick - lap1 - (lap1 - go));
        hud.sector = { label: "LAP", value: gapText(gap), tone: gap <= 0 ? "good" : "bad", alpha: easeIn(tEnd, WIN.gapAt, WIN.gapAt + 0.3) };
      }
      hud.banked = { line: `${lapClock(state.finishTick - go)} · ${state.clean} of ${RACING_SECTORS} clean`, alpha: easeIn(tEnd, WIN.bankedAt, WIN.bankedAt + 0.4) };
      if (tEnd > WIN.bankedAt) hud.speed = null;
    } else if (over) {
      // The loss (time out): TIME over the car, then RUN BANKED with the laps and the distance.
      const sp = project(cam, [carAt.x, carAt.y + 2.4, carAt.z]);
      const ja = easeIn(tEnd, LOSS.juiceFrom, LOSS.juiceFrom + 0.3) * (1 - easeIn(tEnd, LOSS.juiceTo - 0.5, LOSS.juiceTo));
      hud.juice = { text: "TIME", x: sp.x, y: sp.y - 40, alpha: ja, tone: "loss" };
      const tS = lossStopTime(speedMs(state.v));
      const laps = Math.floor(Math.min(state.s, RACING_TOTAL) / RACING_LAP);
      hud.banked = { line: `${laps} lap${laps === 1 ? "" : "s"} · ${distanceM(state.s).toLocaleString("en-GB")} m`, alpha: easeIn(tEnd, tS + LOSS.bankedAfter, tS + LOSS.bankedAfter + 0.4) };
      if (tEnd > tS + LOSS.bankedAfter) hud.speed = null;
    }
    return hud;
  }

  private paintHud(state: Readonly<RacingState>, ratio: number): void {
    const c = this.hud2d;
    if (!c || !this.hud) return;
    const { width, height } = this.box;
    const pw = Math.round(width * ratio);
    const ph = Math.round(height * ratio);
    if (c.width !== pw || c.height !== ph) {
      c.width = pw;
      c.height = ph;
    }
    if (this.canvas && c.style.cssText !== this.canvas.style.cssText) {
      c.style.cssText = this.canvas.style.cssText;
      c.style.pointerEvents = "none";
    }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pw, ph);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawRacing3dHud(ctx, this.box, state as RacingState, this.hud);
  }

  /** The stage's own 2D canvas stays clear: the HUD is on the view's HUD canvas, over the whole play area. */
  overlay(): void {
    /* drawn in draw() */
  }

  /** Checks: the HUD as built for the last frame. */
  lastHud(): Racing3dHud | null {
    return this.hud;
  }

  /** The player's own car paint (skins3d.ts): the same car, so the same bounds; rivals' ghosts keep theirs. */
  setLook(look: GameLook): void {
    const skin = isRacingStripes(look.skin) || isMoltenGold(look.skin) || isNeonPaint(look.skin) ? look.skin : null;
    if (skin === this.worn) return;
    this.worn = skin;
    this.scene.remove(this.car.root);
    disposeGroup(this.car.root, this.kit);
    for (const o of this.wornParts.splice(0)) o.dispose();
    this.car = buildCar();
    if (skin) {
      const paint = this.car.paint as MeshPhysicalMaterial;
      const trim = this.car.trim as MeshPhysicalMaterial;
      if (isRacingStripes(skin)) stripedCar(this.car.body, this.car.wheels, paint, trim, this.wornParts, this.host.software);
      else (isMoltenGold(skin) ? moltenCar : neonCar)(this.car.body, paint, trim, this.wornParts, this.host.software);
    }
    if (this.host.software) liteMaterials(this.car.root);
    this.scene.add(this.car.root);
  }

  dispose(): void {
    for (const o of this.wornParts) o.dispose();
    for (const [, g] of this.chunks) disposeGroup(g, this.kit);
    this.chunks.clear();
    for (const g of this.far) disposeGroup(g, this.kit);
    this.far.length = 0;
    if (this.trap) disposeGroup(this.trap, this.kit);
    this.trap = null;
    for (const t of this.kit.textures) t.dispose();
    for (const d of this.disposers) d();
    this.hud2d?.remove();
    setRacingSteerLive({ view3d: false });
    this.host.dispose();
  }
}


/** Builds the view on a host (the check's entry: a host with no renderer draws nothing). */
export function racingViewOn(host: ThreeHost, canvas: HTMLCanvasElement | null, state: Readonly<RacingState>): RacingView {
  return new RacingView(host, canvas, state);
}

export const threeView: ThreeViewModule<RacingState> = {
  supports: (state) => racing3dSupports(state),
  preload: () => loadProps(RACING_CAR_URL).then(() => undefined),
  async create(canvas, state, onLost) {
    if (!racing3dSupports(state)) return null;
    // racingRev 6's signed look; racingRev 5 keeps the view it was played in.
    const props = state.rev >= RACING_REV_6 ? await loadProps(RACING_CAR_URL) : null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    try {
      return props ? new Racing6View(host, canvas, state, props) : new RacingView(host, canvas, state);
    } catch (e) {
      host.dispose();
      throw e;
    }
  },
};

export { WALL_H_M };
