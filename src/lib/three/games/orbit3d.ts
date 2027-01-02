import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
/**
 * Orbit's 3D view (the Action redesign build, 18 Dec 2026; the signed Action gallery #712, round 3's `01-orbit.html`;
 * display only, never read by the sim). Drawn on orbitRev 19 only (no SET CHECKPOINT); every older stamp keeps the 2D
 * renderer, and the 2D renderer draws orbitRev 19 too wherever 3D can't (gate.ts).
 *
 * A chase camera low behind and above the rocket (orbit3dLayout.ts), the course's plane the scene's ground: lit turning
 * planets wearing today's Blender maps (`/orbit/planets/*.webp`), the sun ahead, orbit paths as ribbons on the plane
 * (the held orbit gold, the next one cyan and dashed), belts, moons, asteroid fields, stardust and black holes on their
 * sim points, and round 3's rocket (brushed metal, copper fins, a gold nose cap, a lit window, an engine bell and a
 * flame). The overlay draws the gallery's HUD: PLANETS, SLING and DUST pills top left and the slim FUEL bar at the
 * bottom (seconds in flight, "Full" in orbit), a catch's gold ring and CATCH, grace's BACK IN countdown, and the win
 * and loss finishes (orbit3dHud.renderer.ts, the gallery's own drawing).
 *
 * Every body is drawn on its collision circle in the plane (orbit3dLayout.ts; three-orbit-check holds the rule).
 */
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Quaternion,
  ShapeGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  BackSide,
  type Texture,
} from "three";
import { arcadeReducedEffects } from "@/lib/fx/lowEnd";
import type { CanvasSize } from "@/lib/arcade/engine";
import { FP, ORBIT_BELT_SPAN, ORBIT_REV_CHASE, ORBIT_TOTAL, orbitBeltOffset, orbitBeltStart, type Planet } from "@/lib/arcade/orbit";
import { orbitPlanetLook as orbitPlanetLook3d, orbitRendererPathOffset } from "@/lib/arcade/orbit.renderer";
import { orbitPlanetMapFor, orbitPlanetTurn } from "@/lib/arcade/orbitPlanets.renderer";
import { ORBIT_PLANET_MAPS } from "@/lib/arcade/orbitPlanetMaps.data";
import { orbitHoleLive, ORBIT_DUST_R, ORBIT_HOLE_R, ORBIT_MOON_ASSIST, ORBIT_MOON_R, type OrbitRev3State } from "@/lib/arcade/orbitRev3";
import { isRaceState, orbitShown } from "@/lib/arcade/orbitRace";
import { racePower, racePowerRgb, raceTrail } from "@/lib/arcade/orbitRace.renderer";
import { drawOrbit3dOverlay, orbit3dFinishing } from "@/lib/arcade/orbit3dHud.renderer";
import { createHost } from "../host";
import { liteMaterials } from "../lighting";
import { project, type CameraMatrices } from "../projection";
import { rigMemory, type RigMemory } from "../rig";
import type { ThreeView, ThreeViewModule } from "../view";
import {
  orbit3dCamera,
  orbit3dFocus,
  orbit3dForward,
  orbit3dHeading,
  orbit3dPlanetBodies,
  orbit3dRocketTip,
  orbit3dWant,
  ORBIT3D_ROCKET,
  ORBIT3D_ROCKET_SCALE,
  ORBIT3D_FAR,
} from "./orbit3dLayout";

/* Colours: 3D game art, never page chrome. */
const SPACE = "#07081A"; // design-lint-ignore: 3D game art
const GOLD = "#F6D77E"; // design-lint-ignore: 3D game art
const CYAN = "#22E4FF"; // design-lint-ignore: 3D game art
const LANE = "#BECDFF"; // design-lint-ignore: 3D game art
const METAL = "#C9CED8"; // design-lint-ignore: 3D game art
const COPPER = "#C26A3A"; // design-lint-ignore: 3D game art
const NOSE = "#E9B949"; // design-lint-ignore: 3D game art
const GLASS = "#5FB8FF"; // design-lint-ignore: 3D game art
const ROCK_A = "#8A7C6C"; // design-lint-ignore: 3D game art
const MOON = "#B9B4C2"; // design-lint-ignore: 3D game art
const DUST = "#FFE9A8"; // design-lint-ignore: 3D game art
const SUN = "#FFC75A"; // design-lint-ignore: 3D game art
const KEY = "#FFE2B0"; // design-lint-ignore: 3D game art
const FILL_SKY = "#3A4A8A"; // design-lint-ignore: 3D game art
const FILL_GROUND = "#120A18"; // design-lint-ignore: 3D game art
const LAVA = "#FF7A3A"; // design-lint-ignore: 3D game art (the mockup's lava tint)

/**
 * The map a planet wears in 3D: the 2D renderer's choice, except that every red or orange rocky world is a lava world
 * (Joe's review of #762: the mockup's warm space with its cracked lava planet). Display only.
 */
function orbit3dMapFor(look: ReturnType<typeof orbitPlanetLook3d>): keyof typeof ORBIT_PLANET_MAPS {
  const name = orbitPlanetMapFor(look);
  if (look.type === 0 && (name === "desert" || name === "lava") && /^#FF(4D4D|8A3D)$/i.test(look.colour)) return "lava";
  return name;
}

/** How many planets behind and ahead of the current one keep their orbit ribbons (the 2D view's reach and more). */
const RIBBONS_BACK = 0;
const RIBBONS_AHEAD = 5;
/**
 * How many planets ahead of the current one are drawn (Joe's review of #762: the far planets made a small tangle in the
 * middle of the screen; the mockup shows the next few spread towards the sun). Planets further on are not drawn until
 * they come within reach; none of them can be touched before then, so nothing that collides is hidden.
 */
const PLANETS_AHEAD = 5;
/** How far from the eye the sun is drawn at most, world px (inside the far plane, behind every planet in reach). */
const SUN_NEAR = 6000;
/** Belt rocks drawn per belt (the 2D renderer's 64 positions). */
const BELT_ROCKS = 63;

/** A radial glow through several stops (the mockup's sun and horizon warmth). */
function glowSprite(stops: readonly [number, string][], size = 256): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, col] of stops) grad.addColorStop(at, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** The mockup's corona: eighteen soft flares round a white-gold core (light only; the body is the sun's sphere). */
function coronaSprite(size = 256): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;
  const m = size / 2, r = size * 0.22;
  g.translate(m, m);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const len = r * (1.5 + 0.45 * Math.sin(i * 2.3));
    g.save();
    g.rotate(a);
    const fg = g.createLinearGradient(r * 0.8, 0, len + r * 0.4, 0);
    fg.addColorStop(0, "rgba(255,214,128,0.85)");
    fg.addColorStop(1, "rgba(255,160,70,0)");
    g.fillStyle = fg;
    g.beginPath();
    g.moveTo(r * 0.8, -r * 0.16);
    g.lineTo(len + r * 0.4, 0);
    g.lineTo(r * 0.8, r * 0.16);
    g.closePath();
    g.fill();
    g.restore();
  }
  const core = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.08);
  core.addColorStop(0, "rgba(255,252,236,1)");
  core.addColorStop(0.55, "rgba(255,226,140,1)");
  core.addColorStop(0.92, "rgba(255,170,70,1)");
  core.addColorStop(1, "rgba(255,170,70,0)");
  g.fillStyle = core;
  g.beginPath();
  g.arc(0, 0, r * 1.08, 0, Math.PI * 2);
  g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function radialSprite(inner: string, outer: string, size = 128): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** The sky: a deep navy-violet gradient with seeded stars (the gallery's space), on a big inside-out sphere. */
function skyTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const W = 2048, H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createLinearGradient(0, 0, 0, H);
  // Joe's review of #762: warmer, as the mockup (its #0A0818 → #0B0F26 → #04050C, with the sun's warmth on the horizon).
  grad.addColorStop(0, "#0A0818"); // design-lint-ignore: 3D game art
  grad.addColorStop(0.3, "#141330"); // design-lint-ignore: 3D game art
  grad.addColorStop(0.44, "#2A1E32"); // design-lint-ignore: 3D game art
  grad.addColorStop(0.5, "#35241F"); // design-lint-ignore: 3D game art
  grad.addColorStop(0.57, "#1E1726"); // design-lint-ignore: 3D game art
  grad.addColorStop(0.7, "#0B0F26"); // design-lint-ignore: 3D game art
  grad.addColorStop(1, "#04050C"); // design-lint-ignore: 3D game art
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);
  // The mockup's nebulae: soft violet and blue clouds above the horizon (wrapping round the sphere).
  let n = 0x51a3c7e9;
  const nr = () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return ((n >>> 0) % 100000) / 100000;
  };
  for (let i = 0; i < 9; i++) {
    const x = nr() * W, y = H * (0.18 + nr() * 0.3), rad = W * (0.08 + nr() * 0.1);
    for (const dx of [-W, 0, W]) {
      const ng = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
      const col = i % 2 ? "98,60,180" : "30,90,170";
      ng.addColorStop(0, `rgba(${col},0.18)`);
      ng.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = ng;
      g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
    }
  }
  let s = 0x2468ace1;
  const rnd = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * W, y = rnd() * H, r = rnd() < 0.08 ? 1.6 : 0.8;
    g.fillStyle = `rgba(235,240,255,${(0.25 + rnd() * 0.7).toFixed(2)})`;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** A flat ribbon on the plane along a path (world px, closed unless `closed` is false), `width` wide; `dash` keeps every other run of `dash` points. */
function ribbon(points: readonly [number, number][], width: number, dash = 0, closed = true): BufferGeometry {
  const pos: number[] = [];
  const n = points.length;
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    if (dash && Math.floor(k / dash) % 2 === 1) continue;
    const a = points[k]!, b = points[(k + 1) % n]!;
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * (width / 2), ny = (dx / l) * (width / 2);
    const h = 0.4;
    pos.push(a[0] + nx, h, a[1] + ny, b[0] + nx, h, b[1] + ny, b[0] - nx, h, b[1] - ny);
    pos.push(a[0] + nx, h, a[1] + ny, b[0] - nx, h, b[1] - ny, a[0] - nx, h, a[1] - ny);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}

/** Round 3's rocket, built from orbit3dLayout's numbers along +x (nose), centred on its sim point. */
function buildRocket(): { group: Group; flame: Mesh } {
  const R = ORBIT3D_ROCKET;
  const group = new Group();
  const hull = new MeshStandardMaterial({ color: new Color(METAL), metalness: 0.85, roughness: 0.32 });
  const body = new LatheGeometry(
    [
      new Vector2(R.body * 0.8, R.tail + 0.6),
      new Vector2(R.body * 0.95, -6),
      new Vector2(R.body, -2),
      new Vector2(R.body, 2),
      new Vector2(R.body * 0.8, 5),
      new Vector2(R.body * 0.45, 7.6),
      new Vector2(0.01, R.nose - 0.4),
    ],
    20,
  );
  body.rotateZ(-Math.PI / 2);
  group.add(new Mesh(body, hull));
  const cap = new Mesh(new ConeGeometry(R.body * 0.45, R.nose - 7.4, 20), new MeshStandardMaterial({ color: new Color(NOSE), metalness: 0.9, roughness: 0.2 }));
  cap.rotation.z = -Math.PI / 2;
  cap.position.x = 7.4 + (R.nose - 7.4) / 2;
  group.add(cap);
  const bell = new Mesh(new CylinderGeometry(R.body * 0.55, R.body * 0.8, 1.6, 16, 1, true), new MeshStandardMaterial({ color: new Color("#3A3A44"), metalness: 0.8, roughness: 0.4, side: DoubleSide })); // design-lint-ignore: 3D game art
  bell.rotation.z = Math.PI / 2;
  bell.position.x = R.tail + 0.2;
  group.add(bell);
  const fin = new Shape();
  fin.moveTo(R.finFrom, 0);
  fin.lineTo(R.finTo, 0);
  fin.lineTo(R.finFrom + 0.4, R.fin - R.body);
  fin.lineTo(R.finFrom, R.fin - R.body);
  const finGeo = new ShapeGeometry(fin);
  const finMat = new MeshStandardMaterial({ color: new Color(COPPER), metalness: 0.75, roughness: 0.35, side: DoubleSide });
  for (let k = 0; k < 4; k++) {
    const m = new Mesh(finGeo, finMat);
    const holder = new Object3D();
    m.position.y = R.body;
    holder.add(m);
    holder.rotation.x = (k * Math.PI) / 2;
    group.add(holder);
  }
  const win = new Mesh(new CircleGeometry(1.3, 16), new MeshStandardMaterial({ color: new Color(GLASS), emissive: new Color(GLASS), emissiveIntensity: 0.6, metalness: 0.2, roughness: 0.1 }));
  win.position.set(2.2, R.body + 0.05, 0);
  win.rotation.x = -Math.PI / 2;
  group.add(win);
  const flame = new Mesh(new ConeGeometry(2.6, 12, 14, 1, true), new MeshBasicMaterial({ color: new Color("#FFB04A"), transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false })); // design-lint-ignore: 3D game art
  flame.rotation.z = Math.PI / 2;
  flame.position.x = R.tail - 6;
  group.add(flame);
  group.scale.setScalar(ORBIT3D_ROCKET_SCALE);
  return { group, flame };
}

interface PlanetBody {
  index: number;
  meshes: Mesh[];
}

class OrbitView implements ThreeView<OrbitRev3State> {
  private readonly rig: RigMemory = rigMemory();
  private readonly owned: { dispose(): void }[] = [];
  private readonly textures = new Map<string, Texture>();
  private readonly loader = new TextureLoader();
  private readonly planets = new Map<number, PlanetBody>();
  private readonly ribbons = new Group();
  private ribbonKey = "";
  private readonly rocket: Group;
  private readonly flame: Mesh;
  private readonly sky: Mesh;
  private readonly sunGlow: Sprite | null;
  /** The mockup's corona round the sun (light only). */
  private readonly corona: Sprite | null;
  /** The sun's warmth on the horizon straight ahead (the mockup's wide amber haze, light only). */
  private readonly horizon: Sprite | null;
  /** Lava worlds' hot halos (light only, behind each body), by planet index. */
  private readonly lavaGlow = new Map<number, Sprite>();
  /** The sun's body (the course's last, colliding body), moved in along its own sight line while it is past SUN_NEAR. */
  private sunMesh: Mesh | null = null;
  private readonly belts: InstancedMesh;
  private readonly rocks: InstancedMesh;
  private readonly moons: InstancedMesh;
  private readonly halos = new Group();
  private readonly dust: InstancedMesh;
  private readonly holes = new Group();
  private readonly trail: Line;
  private readonly trailGold = new Color(GOLD);
  private readonly trailPosition = new Float32BufferAttribute(new Float32Array(40 * 3), 3);
  private readonly trailColour = new Float32BufferAttribute(new Float32Array(40 * 3), 3);
  /** orbitRev 20: the trail along the orbit that shows the charge. */
  private readonly charge = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide }));
  private readonly trailPts: { tick: number; x: number; y: number }[] = [];
  private cam: CameraMatrices | null = null;
  private lastMs = -1;
  private readonly sphere = new SphereGeometry(1, 48, 32);
  private readonly key: DirectionalLight;
  private readonly rim: DirectionalLight;
  private readonly sunLight: PointLight;

  constructor(private readonly host: NonNullable<ReturnType<typeof createHost>>, state: Readonly<OrbitRev3State>) {
    const scene = host.scene;
    scene.background = new Color(SPACE);
    this.owned.push(this.sphere);
    const skyTex = skyTexture();
    this.sky = new Mesh(new SphereGeometry(ORBIT3D_FAR * 0.9, 32, 16), new MeshBasicMaterial({ color: skyTex ? 0xffffff : new Color(SPACE), map: skyTex, side: BackSide, depthWrite: false, fog: false }));
    if (skyTex) this.owned.push(skyTex);
    scene.add(this.sky);
    // Light (the mockup's spheres: lit from over the camera's left shoulder, a warm rim from the sun ahead): a key that
    // follows the camera, the sun's rim, a cool fill from above, and the sun's own point light for the last planets.
    this.key = new DirectionalLight(new Color(KEY), 2.4);
    scene.add(this.key, this.key.target);
    this.rim = new DirectionalLight(new Color(SUN), 1.3);
    scene.add(this.rim, this.rim.target);
    scene.add(new HemisphereLight(new Color(FILL_SKY), new Color(FILL_GROUND), 0.55));
    this.sunLight = new PointLight(new Color(SUN), 0, 0, 0);
    scene.add(this.sunLight);
    const glow = glowSprite([[0, "rgba(255,226,150,0.75)"], [0.35, "rgba(255,170,70,0.22)"], [1, "rgba(255,140,60,0)"]]);
    this.sunGlow = glow ? new Sprite(new SpriteMaterial({ map: glow, blending: AdditiveBlending, depthWrite: false, transparent: true })) : null;
    if (this.sunGlow) {
      this.owned.push(glow!);
      scene.add(this.sunGlow);
    }
    const cor = coronaSprite();
    this.corona = cor ? new Sprite(new SpriteMaterial({ map: cor, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })) : null;
    if (this.corona) {
      this.owned.push(cor!);
      scene.add(this.corona);
    }
    const warm = glowSprite([[0, "rgba(255,214,128,0.34)"], [0.18, "rgba(255,170,80,0.14)"], [1, "rgba(255,140,60,0)"]]);
    this.horizon = warm ? new Sprite(new SpriteMaterial({ map: warm, blending: AdditiveBlending, depthWrite: false, transparent: true, fog: false })) : null;
    if (this.horizon) {
      this.owned.push(warm!);
      scene.add(this.horizon);
    }
    scene.add(this.ribbons, this.halos, this.holes);
    const built = buildRocket();
    this.rocket = built.group;
    this.flame = built.flame;
    scene.add(this.rocket);
    // Belt rocks, field rocks, moons, stardust: instanced on their sim points.
    const rockGeo = new IcosahedronGeometry(1, 0);
    const rockMat = new MeshStandardMaterial({ color: new Color(ROCK_A), roughness: 0.9, flatShading: true });
    this.owned.push(rockGeo);
    this.belts = new InstancedMesh(rockGeo, rockMat, BELT_ROCKS * 12);
    this.rocks = new InstancedMesh(new DodecahedronGeometry(1, 0), rockMat, 64);
    this.moons = new InstancedMesh(this.sphere, new MeshStandardMaterial({ color: new Color(MOON), roughness: 0.85 }), 8);
    this.dust = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshBasicMaterial({ color: new Color(DUST) }), 5 * 64);
    // three-orbit-check reads these tags to hold each drawn piece on its sim body.
    this.rocks.userData["bound"] = "rock";
    this.moons.userData["bound"] = "moon";
    this.dust.userData["bound"] = "dust";
    for (const m of [this.belts, this.rocks, this.moons, this.dust]) {
      m.count = 0;
      m.frustumCulled = false;
      scene.add(m);
    }
    this.trail = new Line(new BufferGeometry(), new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    this.trail.geometry.setAttribute("position", this.trailPosition);
    this.trail.geometry.setAttribute("color", this.trailColour);
    this.trail.frustumCulled = false;
    scene.add(this.trail);
    this.charge.frustumCulled = false;
    this.charge.visible = false;
    this.charge.position.y = 0.3;
    scene.add(this.charge);
    this.buildStatic(state);
    // Later ribbon updates use basic materials. Convert the lit meshes once,
    // after the planets and the rocket have been added to the scene.
    if (this.host.software) liteMaterials(this.host.scene);
  }

  private texture(name: keyof typeof ORBIT_PLANET_MAPS): Texture | null {
    // No document (three-orbit-check's host with no renderer): plain colour.
    if (typeof document === "undefined") return null;
    let t = this.textures.get(name);
    if (!t) {
      t = this.loader.load(ORBIT_PLANET_MAPS[name].url);
      t.colorSpace = SRGBColorSpace;
      this.textures.set(name, t);
      this.owned.push(t);
    }
    return t;
  }

  /**
   * A lava world's glow: the lava map's bright fissures only (its crust black), so the crust reads dark and the cracks
   * hot, as the mockup's lava planet. Drawn once the map has loaded (a fixed 512 × 256 canvas).
   */
  private cracks: CanvasTexture | null = null;
  private crackTexture(name: keyof typeof ORBIT_PLANET_MAPS): Texture | null {
    if (typeof document === "undefined") return null;
    if (this.cracks) return this.cracks;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    this.cracks = tex;
    this.owned.push(tex);
    this.loader.load(ORBIT_PLANET_MAPS[name].url, (src) => {
      const g = canvas.getContext("2d", { willReadFrequently: true });
      const img = src.image as CanvasImageSource | undefined;
      if (!g || !img) return;
      g.drawImage(img, 0, 0, 512, 256);
      const d = g.getImageData(0, 0, 512, 256);
      const px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        const lum = (0.3 * px[i]! + 0.55 * px[i + 1]! + 0.15 * px[i + 2]!) / 255;
        const k = Math.pow(Math.max(0, (lum - 0.36) / 0.64), 1.1);
        px[i] = 255 * Math.min(1, k * 2.2);
        px[i + 1] = 255 * Math.min(1, k * 1.35);
        px[i + 2] = 255 * Math.min(1, k * 0.55);
      }
      g.putImageData(d, 0, 0);
      tex.needsUpdate = true;
      src.dispose();
    });
    return tex;
  }

  /** Planets, the sun, moons' halos and black holes: built once (the course never changes during a run). */
  private buildStatic(state: Readonly<OrbitRev3State>): void {
    const lavaHalo = glowSprite([[0, "rgba(255,120,50,0)"], [0.3, "rgba(255,120,50,0)"], [0.36, "rgba(255,120,50,0.42)"], [1, "rgba(255,90,40,0)"]]);
    if (lavaHalo) this.owned.push(lavaHalo);
    state.planets.forEach((p, i) => {
      const meshes: Mesh[] = [];
      if (i === ORBIT_TOTAL) {
        const sun = new Mesh(this.sphere, new MeshBasicMaterial({ color: new Color(SUN), fog: false }));
        sun.scale.setScalar(p.r / FP);
        sun.position.set(p.x / FP, 0, p.y / FP);
        this.sunMesh = sun;
        meshes.push(sun);
      } else {
        orbit3dPlanetBodies(p).forEach((b, lobe) => {
          const look = orbitPlanetLook3d(p, i, lobe);
          const name = orbit3dMapFor(look);
          const lava = name === "lava";
          const tone = ORBIT_PLANET_MAPS[name].kind === "tone";
          const map = this.texture(name);
          const tint = tone ? new Color(look.colour).lerp(new Color("#FFFFFF"), 0.35) : new Color("#FFFFFF"); // design-lint-ignore: 3D game art
          // A little of the map glows (the mockup's planets read in full colour on their night side too); a lava world's
          // fissures glow hot (the mockup's cracked lava planet).
          const mat = lava
            ? new MeshStandardMaterial({ map, color: new Color("#6A5048"), emissive: new Color(LAVA), emissiveMap: this.crackTexture(name) ?? map, emissiveIntensity: 2.2, roughness: 0.9, metalness: 0.0 }) // design-lint-ignore: 3D game art (the dark crust)
            : new MeshStandardMaterial({ map, color: tint, emissive: tint, emissiveMap: map, emissiveIntensity: 0.29, roughness: 0.73, metalness: 0.0 });
          if (lava && lobe === 0 && lavaHalo) {
            const halo = new Sprite(new SpriteMaterial({ map: lavaHalo, blending: AdditiveBlending, depthWrite: false, transparent: true }));
            halo.position.set(b.x, 0, b.y);
            halo.scale.setScalar(b.r * 2.9);
            halo.renderOrder = -1;
            this.lavaGlow.set(i, halo);
            this.host.scene.add(halo);
          }
          const m = new Mesh(this.sphere, mat);
          m.scale.setScalar(b.r);
          m.position.set(b.x, 0, b.y);
          m.rotation.z = look.tilt;
          m.userData["look"] = look;
          meshes.push(m);
        });
      }
      for (const m of meshes) this.host.scene.add(m);
      this.planets.set(i, { index: i, meshes });
    });
    const haloTex = radialSprite("rgba(92,225,230,0.22)", "rgba(92,225,230,0)");
    if (haloTex) this.owned.push(haloTex);
    (state.moons ?? []).forEach(() => {
      const halo = new Mesh(new CircleGeometry(1, 40), new MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: AdditiveBlending }));
      halo.rotation.x = -Math.PI / 2;
      halo.scale.setScalar(ORBIT_MOON_ASSIST / FP);
      this.halos.add(halo);
    });
    const swirl = radialSprite("rgba(0,0,0,0)", "rgba(190,140,255,0.85)");
    if (swirl) this.owned.push(swirl);
    for (const h of state.holes ?? []) {
      const g = new Group();
      const core = new Mesh(new CircleGeometry(ORBIT_HOLE_R / FP, 40), new MeshBasicMaterial({ color: new Color("#000000") })); // design-lint-ignore: 3D game art
      core.rotation.x = -Math.PI / 2;
      core.position.y = 0.3;
      core.userData["hole"] = this.holes.children.length;
      const disk = new Mesh(new CircleGeometry(ORBIT_HOLE_R / FP - 0.8, 40), new MeshBasicMaterial({ map: swirl, transparent: true, depthWrite: false, blending: AdditiveBlending }));
      disk.rotation.x = -Math.PI / 2;
      disk.position.y = 0.5;
      g.add(core, disk);
      g.position.set(h.x / FP, 0, h.y / FP);
      this.holes.add(g);
    }
  }

  /** The orbit ribbons near the current planet (rebuilt when the current planet or the flight changes). */
  private placeRibbons(state: Readonly<OrbitRev3State>): void {
    const key = `${state.cur}:${state.flying ? 1 : 0}:${orbitShown(state, state.cur).ring}`;
    if (key === this.ribbonKey) return;
    this.ribbonKey = key;
    for (const o of [...this.ribbons.children]) {
      const m = o as Mesh | Line;
      m.geometry.dispose();
      (m.material as MeshBasicMaterial | LineDashedMaterial).dispose();
      this.ribbons.remove(o);
    }
    const from = Math.max(0, state.cur - RIBBONS_BACK);
    const to = Math.min(ORBIT_TOTAL - 1, state.cur + RIBBONS_AHEAD);
    for (let i = from; i <= to; i++) {
      // orbitRev 20: the planet being circled shows the orbit the catch gave.
      const p = orbitShown(state, i);
      const held = i === state.cur && state.flying === 0;
      const target = i === state.cur + 1;
      const pts: [number, number][] = [];
      for (let k = 0; k < 96; k++) {
        const o = orbitRendererPathOffset(p, Math.trunc((k * 65536) / 96) & 65535);
        pts.push([(p.x + o.u) / FP, (p.y + o.v) / FP]);
      }
      const look = orbitPlanetLook3d(p, i, 0);
      const colour = held ? GOLD : target ? CYAN : look.colour;
      const geo = ribbon(pts, held || target ? 2.6 : 1.5, held ? 0 : 2);
      const mat = new MeshBasicMaterial({ color: new Color(colour), transparent: true, opacity: held || target ? 0.95 : 0.4, depthWrite: false, side: DoubleSide });
      this.ribbons.add(new Mesh(geo, mat));
      // The mockup's faint dotted lane from each planet ahead to the next, so the course reads in depth.
      if (i >= state.cur && i < ORBIT_TOTAL - 1 && i < to) {
        const q = state.planets[i + 1]!;
        const lane = new BufferGeometry();
        lane.setAttribute("position", new Float32BufferAttribute([p.x / FP, 0.3, p.y / FP, q.x / FP, 0.3, q.y / FP], 3));
        const line = new Line(lane, new LineDashedMaterial({ color: new Color(LANE), dashSize: 4, gapSize: 14, transparent: true, opacity: 0.3, depthWrite: false }));
        line.computeLineDistances();
        this.ribbons.add(line);
      }
    }
  }

  private placeFeatures(state: Readonly<OrbitRev3State>): void {
    const m = new Matrix4();
    const q = new Quaternion();
    const v = new Vector3();
    const s = new Vector3();
    const t = state.tick / 60;
    // Belts: rocks along each live belt near the current planet, on the sim's own arc (inside its 2 px half width).
    let n = 0;
    for (let i = Math.max(0, state.cur - 1); i <= Math.min(ORBIT_TOTAL - 1, state.cur + RIBBONS_AHEAD) && n < this.belts.instanceMatrix.count; i++) {
      const p = state.planets[i]! as Planet;
      const start = orbitBeltStart(p, state.tick);
      if (start < 0) continue;
      for (let k = 1; k <= BELT_ROCKS && n < BELT_ROCKS * 12; k++) {
        const phase = (start + Math.trunc((ORBIT_BELT_SPAN * k) / 64)) & 65535;
        const o = orbitBeltOffset(p, phase);
        const hash = Math.imul((p.hazard ^ p.x ^ p.y) + k * 977, 0x85ebca6b) >>> 0;
        const r = 1.1 + (hash % 8) / 10;
        q.setFromAxisAngle(v.set(0.3, 1, 0.2).normalize(), (hash % 360) * 0.0175 + t * (hash & 1 ? 0.33 : -0.33));
        m.compose(v.set((p.x + o.u) / FP, 0, (p.y + o.v) / FP), q, s.setScalar(r));
        this.belts.setMatrixAt(n++, m);
      }
    }
    this.belts.count = n;
    this.belts.instanceMatrix.needsUpdate = true;
    // Asteroid fields.
    n = 0;
    for (const f of state.fields ?? []) {
      f.rocks.forEach((r, k) => {
        if (n >= 64) return;
        const hash = Math.imul((r.x ^ (r.y * 31)) + k * 977, 0x85ebca6b) >>> 0;
        q.setFromAxisAngle(v.set(0.2, 1, 0.4).normalize(), t * 0.4 * (hash & 1 ? 1 : -1) + (hash % 360) * 0.0175);
        m.compose(v.set(r.x / FP, 0, r.y / FP), q, s.setScalar(r.r / FP));
        this.rocks.setMatrixAt(n++, m);
      });
    }
    this.rocks.count = n;
    this.rocks.instanceMatrix.needsUpdate = true;
    // Moons and their reach halos (gold once slung).
    n = 0;
    (state.moons ?? []).forEach((mo, i) => {
      q.identity();
      m.compose(v.set(mo.x / FP, 0, mo.y / FP), q, s.setScalar(ORBIT_MOON_R / FP));
      this.moons.setMatrixAt(n++, m);
      const halo = this.halos.children[i] as Mesh | undefined;
      if (halo) {
        halo.position.set(mo.x / FP, 0.2, mo.y / FP);
        const used = ((state.slung ?? 0) >> i) & 1;
        (halo.material as MeshBasicMaterial).color.set(used ? GOLD : "#FFFFFF"); // design-lint-ignore: 3D game art
      }
    });
    this.moons.count = n;
    this.moons.instanceMatrix.needsUpdate = true;
    // Stardust: five specks inside each mote's 4 px pickup, twinkling.
    n = 0;
    const R = ORBIT_DUST_R / FP;
    (state.dust ?? []).forEach((d, i) => {
      if (((state.dustGot ?? 0) >> i) & 1) return;
      for (let k = 0; k < 5 && n < 5 * 64; k++) {
        const a = k * 1.26 + i * 0.7;
        const dd = k === 0 ? 0 : R * 0.62;
        const sz = (k === 0 ? 1.4 : 0.9) * (0.75 + 0.25 * Math.sin(t * 5 + i + k * 1.7));
        q.identity();
        m.compose(v.set(d.x / FP + Math.cos(a) * dd, 0, d.y / FP + Math.sin(a) * dd), q, s.setScalar(Math.min(sz, R - dd)));
        this.dust.setMatrixAt(n++, m);
      }
    });
    this.dust.count = n;
    this.dust.instanceMatrix.needsUpdate = true;
    // Black holes: a live one ahead is bright; a spent one fades.
    (state.holes ?? []).forEach((h, i) => {
      const g = this.holes.children[i] as Group | undefined;
      if (!g) return;
      const live = state.swept ? orbitHoleLive(state as OrbitRev3State, h) : h.from === state.cur;
      const disk = g.children[1] as Mesh;
      (disk.material as MeshBasicMaterial).opacity = live ? 1 : 0.35;
      disk.rotation.z = t * 1.4;
    });
  }

  private placeRocket(state: Readonly<OrbitRev3State>): void {
    const here = orbitShown(state, state.cur);
    const race = isRaceState(state) ? state : null;
    const [hx, hy] = orbit3dHeading(state, () => {
      const a = orbitRendererPathOffset(here, state.angle);
      const b = orbitRendererPathOffset(here, (state.angle + here.dir * 256) & 65535);
      return { u: b.u - a.u, v: b.v - a.v };
    });
    const x = state.x / FP, y = state.y / FP;
    this.rocket.position.set(x, 0, y);
    // Lay along the heading (model +x → world (ux, uy)), then tip the nose up to face the camera.
    this.rocket.rotation.set(0, 0, 0);
    this.rocket.rotateY(-Math.atan2(hy, hx));
    this.rocket.rotateZ(orbit3dRocketTip());
    const flying = state.flying > 0 && state.ended === 0;
    this.flame.visible = flying || (race !== null && state.ended === 0);
    // orbitRev 20: the exhaust is the charge, in orbit too.
    const length = race ? 0.35 + 1.25 * racePower(race) : 1;
    if (this.flame.visible) this.flame.scale.set(1, length * (0.91 + 0.09 * Math.sin(state.tick * 1.9)), 1);
    this.flame.position.x = ORBIT3D_ROCKET.tail - 6 * length;
    // The trail: the rocket's last 40 ticks.
    const last = this.trailPts[this.trailPts.length - 1];
    if (!last || last.tick !== state.tick) {
      if (last && state.tick < last.tick) this.trailPts.length = 0;
      this.trailPts.push({ tick: state.tick, x, y });
      while (this.trailPts.length > 40) this.trailPts.shift();
    }
    // A hot core that fades to a fine thread. Keep one buffer for the whole run.
    let count = 0;
    const gold = this.trailGold;
    const span = arcadeReducedEffects() ? 16 : 40;
    for (let i = Math.max(0, this.trailPts.length - span); i < this.trailPts.length; i++) {
      const p = this.trailPts[i]!;
      const age = state.tick - p.tick;
      if (age >= span || (p.x - x) ** 2 + (p.y - y) ** 2 >= 400 ** 2) continue;
      const a = 0.92 * (1 - age / span) ** 2;
      this.trailPosition.setXYZ(count, p.x, 0.5, p.y);
      this.trailColour.setXYZ(count++, gold.r * a, gold.g * a, gold.b * a);
    }
    this.trailPosition.needsUpdate = this.trailColour.needsUpdate = true;
    this.trail.geometry.setDrawRange(0, count);
    // The race's trail along the orbit: its length and colour are the charge.
    const orbitTrail = race ? raceTrail(race) : [];
    this.charge.visible = orbitTrail.length > 1;
    if (race && orbitTrail.length > 1) {
      this.charge.geometry.dispose();
      this.charge.geometry = ribbon(orbitTrail.map((p) => [p.x, p.y] as [number, number]), 5, 0, false);
      const [r, g3, b] = racePowerRgb(racePower(race));
      (this.charge.material as MeshBasicMaterial).color.setRGB(r / 255, g3 / 255, b / 255, SRGBColorSpace);
    }
  }

  draw(state: Readonly<OrbitRev3State>, size: CanvasSize, ratio: number, nowMs: number): void {
    leave3dIfSlow(this.host);
    const dt = this.lastMs < 0 ? 0 : nowMs - this.lastMs;
    this.lastMs = nowMs;
    const W = size.width, H = size.height;
    const f = orbit3dFocus(this.rig, orbit3dWant(state), dt);
    this.cam = orbit3dCamera(f, W, H);
    const eye = this.cam.pose.eye;
    this.sky.position.set(eye[0], 0, eye[2]);
    // The sun: the course's last body; its light and glow.
    const sun = state.planets[ORBIT_TOTAL]!;
    const sx = sun.x / FP, sy = sun.y / FP, sr = sun.r / FP;
    {
      const [ux, uy] = orbit3dForward(f.yaw);
      // Over the camera's left shoulder: behind the eye, to its left (−right), and well above.
      this.key.position.set(f.x - ux * 300 + uy * 220, 380, f.y - uy * 300 - ux * 220);
      this.key.target.position.set(f.x, 0, f.y);
      this.rim.position.set(sx, 120, sy);
      this.rim.target.position.set(f.x, 0, f.y);
    }
    this.sunLight.position.set(sx, 40, sy);
    this.sunLight.intensity = 0;
    {
      // The sun forty planets on lies past the far plane: drawn along its own sight line at SUN_NEAR, scaled by the same
      // share, it covers exactly the screen it would at its true place (the mockup's sun on the horizon). Within
      // SUN_NEAR it stands at its true place and size (its collision circle).
      const dx = sx - eye[0], dy = -eye[1], dz = sy - eye[2];
      const d = Math.hypot(dx, dy, dz) || 1;
      const k = Math.min(1, SUN_NEAR / d);
      const px = eye[0] + dx * k, py = eye[1] + dy * k, pz = eye[2] + dz * k;
      if (this.sunMesh) {
        this.sunMesh.position.set(px, py, pz);
        this.sunMesh.scale.setScalar(sr * k);
      }
      if (this.sunGlow) {
        this.sunGlow.position.set(px, py, pz);
        // Far off, the glow keeps the mockup's warm haze on the horizon (about 8° across); it shrinks to the sun's own
        // glow as the sun comes within reach. Light only: the body above is the sun's collision circle.
        const far = Math.min(1, Math.max(0, (d - SUN_NEAR) / 3000));
        this.sunGlow.scale.setScalar(sr * 10 * k + SUN_NEAR * 0.3 * far);
      }
      if (this.corona) {
        // The corona turns slowly (the mockup's flares), its core exactly over the sun's body.
        // Just in front of the body (so its white-gold core draws over the flat sphere); its opaque core ends on the
        // sun's collision circle (0.2186 of the sprite: the core's 0.92 stop of 1.08 × 0.22).
        const lift = (sr * k * 1.02) / d;
        this.corona.position.set(px - dx * lift, py - dy * lift, pz - dz * lift);
        // Nearer the eye by the lift, so shrunk by the same share: it covers exactly the body's screen circle.
        const at = Math.max(1, d * k);
        this.corona.scale.setScalar(((sr * k) / 0.2186) * Math.max(0.05, (at - sr * k * 1.02) / at));
        (this.corona.material as SpriteMaterial).rotation = (state.tick / 60) * 0.12;
      }
    }
    if (this.horizon) {
      // The sun's warmth on the horizon ahead, wide and low (the mockup's amber haze behind the course).
      const [ux, uy] = orbit3dForward(f.yaw);
      this.horizon.position.set(eye[0] + ux * SUN_NEAR * 0.98, eye[1] * 0.5, eye[2] + uy * SUN_NEAR * 0.98);
      this.horizon.scale.set(SUN_NEAR * 1.5, SUN_NEAR * 0.9, 1);
    }
    // Rotation is absolute on the current tick. A planet entering the view
    // picks up exactly where it should without updating hidden meshes.
    const t = state.tick / 60;
    for (const body of this.planets.values()) {
      const shown = body.index === ORBIT_TOTAL || (body.index >= state.cur - 1 && body.index <= state.cur + PLANETS_AHEAD);
      const halo = this.lavaGlow.get(body.index);
      if (halo) halo.visible = shown;
      for (const m of body.meshes) {
        m.visible = shown;
        if (!shown) continue;
        const look = m.userData["look"] as Parameters<typeof orbitPlanetTurn>[0] | undefined;
        if (look) m.rotation.y = orbitPlanetTurn(look, t) * Math.PI * 2;
      }
    }
    this.placeRibbons(state);
    this.placeFeatures(state);
    this.placeRocket(state);
    this.host.setCamera(this.cam);
    this.host.render(W, H, ratio);
  }

  /** A world point (px, in the plane) → screen px through this frame's camera. */
  at = (x: number, y: number, h = 0): { x: number; y: number; scale: number } => {
    if (!this.cam) return { x, y, scale: 1 };
    const a = project(this.cam, [x, h, y]);
    const b = project(this.cam, [x, h + 10, y]);
    return { x: a.x, y: a.y, scale: Math.abs(b.y - a.y) / 10 };
  };

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<OrbitRev3State>, size: CanvasSize): void {
    drawOrbit3dOverlay(ctx, state as OrbitRev3State, size, this.at);
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.host.dispose();
  }
}

/** Whether a state is drawn in 3D: orbitRev 19's (the `noCp` marker) with the expansion's features. */
export function orbit3dSupports(state: Readonly<OrbitRev3State>): boolean {
  return state.noCp === 1 && !!state.xp && state.planets.length > ORBIT_TOTAL;
}

/** The view on a given host (three-orbit-check draws recorded runs on a host with no renderer). */
export function orbitViewOn(host: NonNullable<ReturnType<typeof createHost>>, state: Readonly<OrbitRev3State>): ThreeView<OrbitRev3State> {
  return new OrbitView(host, state);
}

export const threeView: ThreeViewModule<OrbitRev3State> = {
  supports: orbit3dSupports,
  preload: () => Promise.resolve(),
  async create(canvas, state, onLost) {
    if (!orbit3dSupports(state)) return null;
    const host = createHost(canvas, onLost);
    if (!host) return null;
    // The race to the sun (orbitRev 20 on) has its own signed look, in a chunk only its rounds load.
    if (isRaceState(state)) return (await import("./orbitSun3d")).createOrbitSunView(host) as never;
    return new OrbitView(host, state);
  },
};

export { orbit3dFinishing, ORBIT_REV_CHASE };
