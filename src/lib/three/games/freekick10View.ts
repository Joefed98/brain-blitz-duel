import { leave3dIfSlow } from "@/lib/arcade/slowFrames";
/**
 * Top Bins freekickRev 10's 3D view: the signed night stadium (looks build, December 2026; display only, never read by
 * the sim). Ported from the signed mockup's own scene (claude/sports-mockups-a: topbins/scenes/freekick.ts): mown grass,
 * the goal and its hexagon net, a bowl of supporters under a roof whose lip carries the ten kick lamps, floodlight masts,
 * and modelled players. The camera is the sim's own (fk8Camera); every place comes from fk3dLayout, freekick10Pose.ts
 * and the sim's constants, so what is drawn is what counts. Nothing is written over it: the lamps are the count, the
 * pennants over the net are the wind, and the keeper's place is his read.
 */
import { reducedMotion } from "@/lib/arcade/art.renderer";
import {
  AdditiveBlending, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DoubleSide, Euler, Float32BufferAttribute, Fog, Group, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, RingGeometry, SphereGeometry, Vector3, BoxGeometry, DirectionalLight,
  type Material, type ShaderMaterial, type Sprite, type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { FK10_HERO_SIZE, fk10Trace } from "@/lib/arcade/freekickV10.pose";
import { fk10BallPlace, fk8End } from "@/lib/arcade/freekickV8.end";
import {
  FK8_AIM, FK8_FLIGHT, FK8_GOAL_H, FK8_GOAL_HALF_W, FK8_KICKS, FK8_OUT_GOAL, FK8_OUT_NONE, FK8_OUT_SAVED, FK8_OVER, FK8_SETTLE, FK8_WALL_H, FREEKICK_REV_11, fk8KickOf, fk8Settings, fk8StrikePoint, type Fk8State,
} from "@/lib/arcade/freekickV8";
import { FK10_LAMPS, drawFreekickV8, fk10LampY, fk8Layer } from "@/lib/arcade/freekickV8.renderer";
import { fk11Pushed, fk11Unzoom, fk11Zoom, type Fk11Zoom } from "@/lib/arcade/freekickV11.view";
import { FK8_W, fk8Camera, fk8OnPlaneZ, fk8Px, fk8PxPerMetre, fk8RingShare, fk8View } from "@/lib/arcade/freekickV8.view";
import type { ThreeHost } from "../host";
import { liteMaterials } from "../lighting";
import type { PropSet } from "../loader";
import type { ThreeView } from "../view";
import { mixPose, type V3 } from "./athleteRig";
import { FK10_MAN_H, FK10_ARMS, FK10_HEADS, FK10_LYING_BALL, fk10KeepLying, fk10HeroPlaced, fk10KeeperPose, fk10WallPose, runPose } from "./freekick10Pose";
import { fk3dLayout } from "./freekick3dLayout";
import { Footballer, KEEP, NAVY, RED } from "./footballers";
import type { GameLook } from "@/lib/arcade/skins/look";
import { hasBallSkin3d, SkinnedBall } from "./skins3d";
import { WornBall } from "./skins3dWorn";
import {
  Wake, aimSun, beam, canvasTex, clamp, contact, crowd, crowdAtlas, dome, envFrom, fbm, floodbank, freeTextures, glow, lerp, lit, mat, mesh, nightSky, noise2, paint, rng, rod, smooth, sun,
  type Atlas, type Crowd, type Fan,
} from "./nightKit";

const GW = FK8_GOAL_HALF_W / 500; // the mouth's width, m
const GH = FK8_GOAL_H / 1000;
const HW = GW / 2 + 0.06;
const POST_R = 0.06;
const FOG = "#16244a"; // design-lint-ignore: 3D game art (night haze)
const UP = new Vector3(0, 1, 0);
/** A finish's beats are timed in the signed clips' seconds. */
const FINISH_S = 3.3;
const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/* ---------------------------------------------------------------- the pitch */

const STRIPE = 5.5, FAR = -14, DEEP = 66;
function pitch(root: Group, blades: number): { turf: Group; grass: Mesh } {
  const n = noise2(3), W = 512, H = 768, X = 44;
  const t = paint(W, H, (px, py) => {
    const x = (px / W - 0.5) * X, z = (py / H) * DEEP + FAR;
    const st = Math.floor((z + 100) / STRIPE) % 2, e = Math.abs((((z + 100) / STRIPE) % 1) - 0.5) * 2;
    const band = lerp(st ? 1 : 0, 0.5, smooth(0.94, 1, e));
    const f = fbm(n, x * 2.2, z * 2.2, 3) - 0.44, g = n(px * 0.9, py * 0.9) - 0.5, w = fbm(n, x * 0.35 + 40, z * 0.35, 2) - 0.38;
    const k = 1 + f * 0.34 + g * 0.22 + w * 0.3;
    return [lerp(34, 58, band) * k + w * 14, lerp(88, 122, band) * k, lerp(30, 40, band) * k];
  });
  t.anisotropy = 8;
  const g = mesh(new PlaneGeometry(X, DEEP), new MeshStandardMaterial({ map: t, roughness: 0.92, envMapIntensity: 0.35 }), [0, 0, DEEP / 2 + FAR], false, true);
  g.rotation.x = -Math.PI / 2;
  const far = mesh(new PlaneGeometry(200, 120), mat("#1c5a2a", 0.95), [0, -0.02, 20]); // design-lint-ignore: 3D game art (grass)
  far.rotation.x = -Math.PI / 2;
  root.add(g, far);
  const lt = canvasTex(8, 16, (q) => {
    const r = q.createLinearGradient(0, 0, 0, 16);
    r.addColorStop(0, "rgba(255,255,255,0)");
    r.addColorStop(0.18, "rgba(255,255,255,1)");
    r.addColorStop(0.82, "rgba(255,255,255,1)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    q.fillStyle = r;
    q.fillRect(0, 0, 8, 16);
  });
  const chalk = { color: "#e9f0ee", transparent: true, opacity: 0.93, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }; // design-lint-ignore: 3D game art (chalk)
  const lm = new MeshStandardMaterial({ ...chalk, map: lt });
  const line = (x0: number, z0: number, x1: number, z1: number, w = 0.12): void => {
    const q = mesh(new PlaneGeometry(Math.hypot(x1 - x0, z1 - z0), w), lm, [(x0 + x1) / 2, 0.004, (z0 + z1) / 2], false, true);
    q.rotation.set(-Math.PI / 2, 0, -Math.atan2(z1 - z0, x1 - x0));
    root.add(q);
  };
  line(-21, 0, 21, 0);
  for (const [hw, d] of [[9.16, 5.5], [20.16, 16.5]] as const) {
    line(-hw, d, hw, d);
    line(-hw, 0, -hw, d);
    line(hw, 0, hw, d);
  }
  const am = new MeshStandardMaterial(chalk);
  const arc = mesh(new RingGeometry(9.09, 9.21, 64, 1, -Math.PI + 0.645, Math.PI - 1.29), am, [0, 0.004, 11], false, true);
  const spot = mesh(new CircleGeometry(0.11, 20), am, [0, 0.004, 11], false, true);
  arc.rotation.x = spot.rotation.x = -Math.PI / 2;
  root.add(arc, spot);
  // Real blades round the ball, thinning out (moved to each kick's spot).
  const turf = new Group();
  root.add(turf);
  if (blades) {
    const R = rng(9), bg = new BufferGeometry();
    bg.setAttribute("position", new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.15, 1, 0.35], 3));
    bg.setAttribute("normal", new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    const im = new InstancedMesh(bg, new MeshStandardMaterial({ color: "#ffffff", roughness: 0.85, envMapIntensity: 0.4 }), blades); // design-lint-ignore: 3D game art (grass)
    const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), C = new Color();
    for (let i = 0; i < blades; i++) {
      const r = Math.sqrt(R()) * 4.4, a = R() * 6.283;
      E.set(0, (R() - 0.5) * 2.7, 0); // one face each, turned to the camera's side
      const h = (0.013 + R() * 0.015) * (1 - 0.6 * smooth(2.6, 4.4, r));
      im.setMatrixAt(i, M.compose(new Vector3(Math.cos(a) * r * 0.8, 0, 0.8 + Math.sin(a) * r), Q.setFromEuler(E), new Vector3(0.007, h, 0.02)));
      im.setColorAt(i, C.setRGB(0.04 + R() * 0.045, 0.12 + R() * 0.1, 0.016 + R() * 0.016));
    }
    im.frustumCulled = false;
    im.receiveShadow = true;
    turf.add(im);
  }
  return { turf, grass: g };
}

/* ---------------------------------------------------------------- the goal */

function netTex(): Texture {
  const t = canvasTex(128, 128, (g) => {
    g.strokeStyle = "#fff"; // design-lint-ignore: 3D game art (net)
    g.lineWidth = 9;
    g.lineCap = "round";
    g.scale(0.5, 0.5);
    for (let i = -1; i < 5; i++)
      for (let j = -1; j < 5; j++) {
        const x = i * 64 + ((j & 1) * 64) / 2, y = j * 64;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 32, y + 22);
        g.lineTo(x + 64, y);
        g.moveTo(x + 32, y + 22);
        g.lineTo(x + 32, y + 64);
        g.stroke();
      }
  });
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
interface Sheet {
  g: BufferGeometry;
  base: Float32Array;
}
const BACK = -2.2, ROOF = BACK + 0.9;
class Goal {
  readonly corners: { g: Group; fill: MeshBasicMaterial; rim: MeshBasicMaterial }[] = [];
  private readonly sheets: Sheet[] = [];
  private bulge = 0;
  constructor(root: Group, shadows: boolean) {
    const post = new MeshPhysicalMaterial({ color: "#f4f7fc", roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2 }); // design-lint-ignore: 3D game art (posts)
    root.add(
      rod([-HW, 0, 0], [-HW, GH + POST_R, 0], POST_R, post, 20, shadows),
      rod([HW, 0, 0], [HW, GH + POST_R, 0], POST_R, post, 20, shadows),
      rod([-HW - POST_R, GH + POST_R, 0], [HW + POST_R, GH + POST_R, 0], POST_R, post, 20, shadows),
    );
    const st = mat("#aeb8ca", 0.4, 0.7); // design-lint-ignore: 3D game art (stanchions)
    for (const s of [-1, 1])
      root.add(rod([s * HW, GH, 0], [s * HW * 1.02, GH, ROOF], 0.025, st), rod([s * HW * 1.05, 0, -3.2], [s * HW * 1.05, GH + 0.7, -3.2], 0.05, st), rod([s * HW * 1.05, GH + 0.65, -3.2], [s * HW * 1.02, GH, ROOF], 0.012, st));
    const nm = new MeshStandardMaterial({ map: netTex(), transparent: true, side: DoubleSide, depthWrite: false, roughness: 0.8, color: "#ffffff", opacity: 0.8, envMapIntensity: 1.2 }); // design-lint-ignore: 3D game art (net)
    const sheet = (nx: number, ny: number, f: (u: number, v: number) => V3, w: number, h: number): void => {
      const p: number[] = [], uv: number[] = [], ix: number[] = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          p.push(...f(i / nx, j / ny));
          uv.push(((i / nx) * w) / 0.6, ((j / ny) * h) / 0.6);
          if (i < nx && j < ny) {
            const a = j * (nx + 1) + i;
            ix.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
          }
        }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(p, 3));
      g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      const m = new Mesh(g, nm);
      m.renderOrder = 4;
      m.frustumCulled = false;
      root.add(m);
      this.sheets.push({ g, base: Float32Array.from(p) });
    };
    const sag = (u: number, v: number) => 0.1 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    sheet(64, 24, (u, v) => [lerp(-HW, HW, u), GH * v, lerp(BACK, ROOF, Math.pow(v, 1.4)) - sag(u, v) * 2], GW, 2.7);
    sheet(48, 8, (u, v) => [lerp(-HW, HW, u), GH + 0.05 - sag(u, v) * 1.6, lerp(ROOF, 0, v)], GW, 1.3);
    for (const s of [-1, 1]) sheet(12, 16, (u, v) => [s * HW + s * 0.03 * Math.sin(u * 3.1), GH * v, lerp(0, lerp(BACK, ROOF, Math.pow(v, 1.4)), u)], 2, GH);
    // The two top corners: the sim's own round target, painted gold (unit radius, its rim's outer edge on the sim's).
    for (let i = 0; i < 2; i++) {
      const g = new Group();
      const fill = new MeshBasicMaterial({ color: "#ffcd60", transparent: true, opacity: 0.34, depthWrite: false, side: DoubleSide, fog: false }); // design-lint-ignore: 3D game art (corner target)
      const rim = new MeshBasicMaterial({ color: "#ffd670", transparent: true, opacity: 0.9, depthWrite: false, side: DoubleSide, fog: false }); // design-lint-ignore: 3D game art (corner target)
      const a = new Mesh(new CircleGeometry(0.93, 48), fill), b = new Mesh(new RingGeometry(0.93, 1, 56), rim);
      a.renderOrder = b.renderOrder = 5;
      g.add(a, b);
      root.add(g);
      this.corners.push({ g, fill, rim });
    }
  }
  /** Pushes the net out round where a goal went in (`d` metres deep; 0 hangs it straight). */
  push(x: number, y: number, d: number, age: number): void {
    if (d === 0 && this.bulge === 0) return;
    this.bulge = d;
    const z0 = -1.35;
    for (const s of this.sheets) {
      const p = s.g.getAttribute("position") as Float32BufferAttribute, b = s.base;
      for (let i = 0; i < p.count; i++) {
        const X = b[i * 3]!, Y = b[i * 3 + 1]!, Z = b[i * 3 + 2]!;
        const r = Math.hypot(X - x, Y - y, (Z - z0) * 0.8);
        // The pocket takes the ball first. Tension travels out along the mesh
        // and dies at the frame, leaving the same pocket on the held finish.
        const delay = age - 5 * r;
        const wave = delay > 0 && delay < 24 ? Math.sin(delay * Math.PI / 6) * (1 - delay / 24) ** 2 : 0;
        const free = clamp(-Z * 3) * clamp(Y * 4);
        const k = Math.exp(-(r * r) / 0.56) * d + free * wave * 0.18 / (1 + r * r);
        p.setXYZ(i, X + k * 0.12 * Math.sign(x), Y + k * 0.1, Z - k);
      }
      p.needsUpdate = true;
    }
  }
}

/* ---------------------------------------------------------------- the stadium */

const F0 = 6.2; // the roof lip, back from the front wall
const LIP_Z = -7.4 - F0;
const plan = (u: number, d: number): V3 => {
  const L = 17, R = 11, a = clamp((Math.abs(u) - L) / R, 0, 1.45), sg = Math.sign(u) || 1, ex = Math.max(0, Math.abs(u) - L - R * 1.45);
  if (Math.abs(u) <= L) return [u, 0, -7.4 - d];
  return [sg * (L + Math.sin(a) * (R + d) + Math.cos(a) * ex), a * sg, -7.4 + R - Math.cos(a) * (R + d) + Math.sin(a) * ex];
};
function ribbon(root: Group, d0: number, y0: number, d1: number, y1: number, m: Material, repeat = 1): Mesh {
  const N = 72, um = 60, p: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let i = 0; i <= N; i++) {
    const u = lerp(-um, um, i / N), a = plan(u, d0), b = plan(u, d1);
    p.push(a[0], y0, a[2], b[0], y1, b[2]);
    uv.push((i / N) * repeat, 0, (i / N) * repeat, 1);
    if (i < N) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  m.side = DoubleSide;
  const x = mesh(g, m);
  root.add(x);
  return x;
}
interface Lamp {
  g: Group;
  lens: MeshBasicMaterial;
  ring: MeshBasicMaterial;
  bloom: Sprite;
}
interface Flag {
  m: Mesh;
  g: PlaneGeometry;
  phase: number;
}
class Stadium {
  /** Everything over the crowd: it is raised or lowered so the kick lamps sit at the top of the screen on every kick. */
  readonly roof = new Group();
  readonly lamps: Lamp[] = [];
  readonly people: Crowd;
  readonly flags: Flag[] = [];
  readonly beams: Mesh<CylinderGeometry, ShaderMaterial>[] = [];
  readonly flares: Sprite[] = [];
  /** The masts' own glows and shafts, for the finish: each with its opacity as built. */
  readonly bright: { bank: number; set: (k: number, rows?: number) => void }[] = [];
  readonly edge: MeshBasicMaterial;
  constructor(root: Group, atlas: Atlas, lite: boolean) {
    root.add(this.roof);
    const conc = mat("#1a2440", 0.9, 0, 0.4), dark = mat("#0c1226", 0.8, 0, 0.4), steel = mat("#33415f", 0.45, 0.8), stair = mat("#6b7ca6", 0.8); // design-lint-ignore: 3D game art (stands)
    const fans: Fan[] = [], R = rng(4), rows = 10, d0 = 1.2, y0 = 1.15, rise = 0.44, tread = 0.72;
    const steps = new InstancedMesh(new BoxGeometry(0.72, rise * 0.5, tread * 0.5), stair, rows * 8);
    const M = new Matrix4();
    let si = 0;
    for (let r = 0; r < rows; r++) {
      const d = d0 + r * tread, y = y0 + r * rise;
      ribbon(root, d, y, d + tread, y, conc);
      ribbon(root, d + tread, y, d + tread, y + rise, dark);
      for (let u = -30; u < 30; u += 0.56) {
        if (Math.abs(((u + 200.25) % 8.5) - 4.25) < 0.4 || R() > 0.97) continue; // the stairways
        const q = plan(u + (R() - 0.5) * 0.12, d + tread * 0.45);
        fans.push({ at: [q[0], y, q[2]], lit: 0.5 + 0.3 * Math.exp(-r / 12) + R() * 0.12 });
      }
      for (let u = -30; u < 34; u += 8.5) {
        const q = plan(u, d + tread * 0.5);
        steps.setMatrixAt(si++, M.makeRotationY(-q[1]).setPosition(q[0], y + rise * 0.25, q[2]));
      }
    }
    steps.count = si;
    steps.frustumCulled = false;
    root.add(steps);
    this.people = crowd(atlas, fans, { eye: [0, 3, 34], seed: 8, fog: { color: FOG, near: 42, far: 107, max: 0.55 }, mix: [0.16, 0.42, 0.18, 0.24] });
    root.add(this.people);
    const led = canvasTex(1024, 64, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, "#0c1a48"); // design-lint-ignore: 3D game art (LED board)
      q.addColorStop(1, "#142a6e"); // design-lint-ignore: 3D game art (LED board)
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(0,0,0,.28)";
      for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.4);
    });
    led.wrapS = RepeatWrapping;
    ribbon(root, 0, 0.1, 0, 1.05, new MeshBasicMaterial({ map: led, color: new Color(1.25, 1.25, 1.25), fog: false }), 6);
    ribbon(root, 0.02, 1.05, 0.3, 1.1, steel);
    ribbon(root, 1.2, 0, 1.2, 1.35, dark);

    // The roof: a deep canopy whose lip carries the lamps, open sky over it (y 0 is the lip's lower edge).
    const T = this.roof;
    this.edge = lit("#35cfff", 1.25); // design-lint-ignore: 3D game art (roof lights)
    ribbon(T, F0, 0, F0, 1.22, mat("#0f1a3a", 0.42, 0.35)); // design-lint-ignore: 3D game art (roof)
    ribbon(T, F0, 0, 11.5, -0.5, mat("#18244a", 0.8)); // design-lint-ignore: 3D game art (roof)
    ribbon(T, F0, 1.22, 14, 1, mat("#121d40", 0.5, 0.4)); // design-lint-ignore: 3D game art (roof)
    ribbon(T, 8.7, -2.15, 8.9, 0, mat("#0a1024", 0.9)); // design-lint-ignore: 3D game art (roof)
    ribbon(T, 9, -6, 9, 0, mat("#0a1024", 0.9)); // design-lint-ignore: 3D game art (roof)
    ribbon(T, F0 - 0.02, 0, F0 - 0.02, 0.07, this.edge);
    ribbon(T, F0 - 0.02, 1.15, F0 - 0.02, 1.22, this.edge);
    ribbon(T, F0 + 0.9, -0.12, F0 + 1.15, -0.14, lit("#fff3da", 1.6)); // design-lint-ignore: 3D game art (roof lights)
    for (let u = -28.2; u <= 28.3; u += 4.7) {
      const a = plan(u, F0 + 0.2), b = plan(u, 11.6);
      T.add(rod([a[0], 1.2, a[2]], [b[0], 2.3, b[2]], 0.07, steel, 6), rod([b[0], 0, b[2]], [b[0], 2.4, b[2]], 0.09, steel, 6));
    }
    for (let i = 0; i < FK8_KICKS; i++) {
      const g = new Group();
      const cup = mesh(new CylinderGeometry(0.35, 0.35, 0.1, 28), mat("#070c1b", 0.4, 0.6)); // design-lint-ignore: 3D game art (lamps)
      cup.rotation.x = Math.PI / 2;
      const lens = lit("#16203f"), ring = lit("#5a6c9c"); // design-lint-ignore: 3D game art (lamps)
      const a = new Mesh(new CircleGeometry(0.31, 28), lens), b = new Mesh(new RingGeometry(0.27, 0.335, 28), ring);
      a.position.z = 0.07;
      b.position.z = 0.075;
      const bloom = glow("#ffffff", 1.7, 0.5, [0, 0, 0.25]); // design-lint-ignore: 3D game art (lamps)
      g.add(cup, a, b, bloom);
      g.position.set(0, 0.61, LIP_Z + 0.05);
      T.add(g);
      this.lamps.push({ g, lens, ring, bloom });
    }
    // Two masts over the roof, and a low pair on its lip further round the bowl.
    const banks: Group[] = [];
    for (const sd of [-1, 1]) {
      const x = sd * 5.1, y = 2.9, z = -24;
      for (const dx of [-0.5, 0.5]) T.add(rod([x + dx, -12, z - 0.6], [x + dx * 0.8, y, z - 0.5], 0.11, steel, 6));
      banks.push(floodbank([x, y, z], [x * 0.2, -8, 10], 6, 4, { pitch: 0.62, bloom: 1.05, shaft: !lite, len: 46, op: 0.2 }));
      const q = plan(sd * 21, F0 + 0.4);
      banks.push(floodbank([q[0], 1.9, q[2]], [0, -6, 10], 7, 1, { pitch: 0.5, bloom: 0.8 }));
    }
    banks.forEach((b, bank) => {
      T.add(b);
      b.traverse((o) => {
        const m = (o as Mesh).material as (Material & { uniforms?: ShaderMaterial["uniforms"]; color?: Color }) | undefined;
        if (!m) return;
        if ((o as Sprite).isSprite) {
          const op = m.opacity;
          this.bright.push({ bank, set: (k) => (m.opacity = Math.min(1, op * k)) });
        } else if (m.uniforms?.["a"]) {
          const a = m.uniforms["a"], op = a.value as number;
          this.bright.push({ bank, set: (k) => (a.value = op * k) });
        } else if ((o as InstancedMesh).isInstancedMesh) {
          const c = m.color!.clone(), im = o as InstancedMesh, all = im.count;
          // Out of time a mast goes out row by row from the top; its lamps run from the bottom row up.
          this.bright.push({ bank, set: (k, rows = 1) => (m.color!.copy(c).multiplyScalar(Math.max(0.05, Math.min(1.3, k))), (im.count = all === 24 ? 6 * Math.ceil(4 * rows - 0.01) : all), (im.visible = im.count > 0)) });
        }
      });
    });
    // A mast's own beam each, down across the ground, and the flare at its head: the finish's light.
    for (const sd of [-1, 1]) {
      const b = beam([sd * 5.1, 2.6, -23], [-sd * 6, -15, -19], 0.55, 3, "#dbe7ff", 0); // design-lint-ignore: 3D game art (stage lights)
      const f = glow("#e6eeff", 9, 0, [sd * 5, 2.6, -22.6], false); // design-lint-ignore: 3D game art (stage lights)
      b.visible = f.visible = false;
      b.renderOrder = f.renderOrder = 6;
      b.material.depthTest = false;
      // Thinning out only near its end, as signed: it is still seen on the grass.
      b.material.fragmentShader = b.material.fragmentShader.replace("pow(1.-u.y,1.5)", "(1.-u.y)*(.55+.45*u.y)*1.3");
      T.add(b, f);
      this.beams.push(b);
      this.flares.push(f);
    }
    // Flags held up in the crowd.
    const cloth = (a: string, b: string): MeshStandardMaterial =>
      new MeshStandardMaterial({
        side: DoubleSide, roughness: 0.8,
        map: canvasTex(64, 40, (g) => {
          g.fillStyle = a;
          g.fillRect(0, 0, 64, 40);
          g.fillStyle = b;
          g.fillRect(0, 13, 64, 14);
          const q = g.createLinearGradient(0, 0, 64, 0);
          [0, 0.2, 0.45, 0.7, 1].forEach((x, i) => q.addColorStop(x, i % 2 ? "rgba(0,0,0,.3)" : "rgba(255,255,255,.12)"));
          g.fillStyle = q;
          g.fillRect(0, 0, 64, 40);
        }),
      });
    const FL = [cloth("#1b3f9c", "#e9edf6"), cloth("#e9edf6", "#1b3f9c"), cloth("#152a66", "#e3b04b")]; // design-lint-ignore: 3D game art (flags)
    for (let i = 0; i < 20; i++) {
      const r = 0.5 + ((i * 7) % 10) * 0.42, q = plan(-19 + i * 2 + R() * 1.4, 1.2 + r * tread), y = y0 + r * rise + 1.7;
      const g = new PlaneGeometry(1.35, 0.85, 12, 2);
      const f = mesh(g, FL[[0, 2, 1, 2, 0][i % 5]!]!, [q[0] + 0.78, y + 0.4, q[2]]);
      f.rotation.set(0, (R() - 0.5) * 0.8, (R() - 0.5) * 0.4);
      f.renderOrder = 3;
      root.add(f, rod([q[0], y - 1.2, q[2]], [q[0], y + 0.95, q[2]], 0.02, steel, 5));
      this.flags.push({ m: f, g, phase: i });
    }
  }
  wave(sec: number, amp: number): void {
    for (const f of this.flags) {
      const P = f.g.getAttribute("position");
      for (let j = 0; j < P.count; j++) P.setZ(j, Math.sin(P.getX(j) * 4 + f.phase - sec * (3 + 3 * amp)) * (0.12 + 0.08 * amp) * (P.getX(j) + 0.85));
      P.needsUpdate = true;
    }
  }
}

/* ---------------------------------------------------------------- the ball */

/** The match ball: six panels with S-curved seams, a three-bladed print to a panel (our own design). */
function ballMaterial(): MeshPhysicalMaterial {
  const W = 512, H = 256, INK = [[18, 62, 214], [240, 62, 44], [250, 178, 22]] as const;
  const at = (x: number, y: number) => {
    const u = (x / W) * Math.PI * 2, v = (y / H) * Math.PI;
    const q = [-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)];
    const p = q.map((a, i) => a + 0.2 * Math.sin(3.4 * q[(i + 1) % 3]! + 0.5 * i));
    const m = p.map(Math.abs), k = m[0]! > m[1]! ? (m[0]! > m[2]! ? 0 : 2) : m[1]! > m[2]! ? 1 : 2;
    return { p, k, e: Math.min(m[k]! - m[(k + 1) % 3]!, m[k]! - m[(k + 2) % 3]!), sg: Math.sign(p[k]!) };
  };
  const map = paint(W, H, (x, y) => {
    const { p, k, e, sg } = at(x, y);
    const a = (p[(k + 1) % 3]! / Math.abs(p[k]!)) * sg, b = p[(k + 2) % 3]! / Math.abs(p[k]!), r = Math.hypot(a, b);
    const th = Math.atan2(b, a) + r * 1.5 + k * 0.7 + (sg > 0 ? 0 : 1.05), t = ((((th / (Math.PI * 2)) * 3) % 1) + 1) % 1;
    const w = 0.62 * smooth(0.02, 0.3, r) * (1 - smooth(0.66, 1.12, r) * 0.72), c = Math.abs(t - 0.5), px = 0.03 / Math.max(r, 0.12);
    const on = smooth(w / 2 + px, w / 2 - px, c), echo = smooth(px, 0, Math.abs(c - w / 2 - 0.055) - 0.011 / Math.max(r, 0.2)) * smooth(0.3, 0.42, r);
    const ink = INK[k]!, dk = 1 - 0.3 * smooth(0.25, 1, r), s = smooth(0.012, 0.045, e);
    return [0, 1, 2].map((i) => lerp([112, 118, 134][i]!, lerp(lerp([247, 249, 252][i]!, [16, 22, 48][i]!, echo), ink[i]! * dk, on), s));
  });
  map.anisotropy = 8;
  return new MeshPhysicalMaterial({ map, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 1.1 });
}

/* ---------------------------------------------------------------- the view */

export class Freekick10View implements ThreeView<Fk8State> {
  private readonly root = new Group();
  private readonly freeEnv: () => void;
  private readonly atlas: Atlas;
  private readonly stadium: Stadium;
  private readonly goal: Goal;
  private readonly turf: Group;
  private readonly grass: Mesh;
  private readonly key: DirectionalLight;
  private readonly fill: DirectionalLight;
  private readonly rim: DirectionalLight;
  private readonly wall: Footballer[] = [];
  private readonly hero: Footballer;
  private readonly keeper: Footballer;
  private readonly defender: Footballer;
  private readonly patches: Mesh<PlaneGeometry, MeshBasicMaterial>[] = [];
  private readonly ball: Mesh;
  /** The player's own ball over the match ball (skins3d.ts and skins3dWorn.ts). */
  private readonly skin: SkinnedBall;
  private readonly worn: WornBall;
  private readonly ballPatch: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly wake = new Wake();
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>;
  private readonly spot: Mesh<CylinderGeometry, ShaderMaterial>;
  private readonly pool: Mesh<PlaneGeometry, MeshBasicMaterial>;
  /** Gold on the net's cords where the winning ball went in, and the camera flashes in the stand. */
  private readonly cords = new Group();
  private readonly pops: Sprite[] = [];
  private readonly aim = new Vector3();
  private readonly warm = new Color("#c9b48c"); // design-lint-ignore: 3D game art (lamps turned down)
  private readonly rain: LineSegments;
  private readonly flag = new Group();
  private readonly flagCloth: Mesh;
  private kickKey = "";
  /** The roof's lower edge on the 390-wide screen. */
  private lip = { y: 0, tilt: 0 };

  constructor(private readonly host: ThreeHost, props: PropSet, faces: readonly Texture[]) {
    const { scene, renderer, software } = host;
    const shadows = !software, W = this.root;
    scene.add(W);
    scene.fog = new Fog(FOG, 52, 162);
    /* The mockup's lights: two banks of floodlight from either side and a cool rim from behind the goal. */
    this.freeEnv = envFrom(renderer, scene, "#24386e", "#31508f", "#163a1c", [ // design-lint-ignore: 3D game art (lights)
      { dir: [-0.8, 0.9, 0.5], size: 7, color: "#f2f6ff", power: 13 }, // design-lint-ignore: 3D game art (lights)
      { dir: [0.9, 0.9, 0.4], size: 7, color: "#f2f6ff", power: 13 }, // design-lint-ignore: 3D game art (lights)
      { dir: [0, 0.75, -1], size: 9, color: "#dbe7ff", power: 9 }, // design-lint-ignore: 3D game art (lights)
    ], 0.62);
    this.key = sun(scene, "#f3f7ff", 2.5, [-13, 24, 15], [0, 0, 12], shadows ? 17 : 0, 2048, 3); // design-lint-ignore: 3D game art (lights)
    this.fill = sun(scene, "#e8f0ff", 1.5, [15, 22, 9], [0, 0, 12]); // design-lint-ignore: 3D game art (lights)
    this.rim = sun(scene, "#a9c8ff", 1.9, [3, 16, -22], [0, 0, 0]); // design-lint-ignore: 3D game art (lights)
    scene.add(dome(nightSky()));
    ({ turf: this.turf, grass: this.grass } = pitch(W, software ? 0 : 14000));
    this.goal = new Goal(W, shadows);
    this.atlas = crowdAtlas(renderer, props, [{ shirt: "#1b3f9c" }, { shirt: "#22418f" }, { shirt: "#e9edf6" }, { shirt: "#152a66" }, { shirt: "#d8a63c" }, { shirt: "#2f6bd8" }, { shirt: "#c23342" }, { shirt: "#39415a" }], { power: 2.6, amb: 1.3, from: [1, 5, 5] }); // design-lint-ignore: 3D game art (crowd)
    this.stadium = new Stadium(W, this.atlas, software);

    const man = (look: number, num: string): Footballer => new Footballer(props, faces, look, { ...RED, num }, false, shadows);
    for (let i = 0; i < 5; i++) this.wall.push(man(i % 4, String([4, 5, 8, 9, 6][i])));
    this.defender = man(1, "3");
    this.keeper = new Footballer(props, faces, 5, KEEP, true, shadows);
    this.hero = new Footballer(props, faces, 4, { ...NAVY, num: "10" }, false, shadows);
    for (const f of [...this.wall, this.defender, this.keeper, this.hero]) W.add(f.g);
    for (let i = 0; i < 8; i++) {
      const c = contact(0.6);
      this.patches.push(c);
      W.add(c);
    }
    this.ball = mesh(new SphereGeometry(1, 40, 28), ballMaterial(), undefined, shadows, shadows);
    this.ballPatch = contact(0.8);
    W.add(this.ball, this.ballPatch, this.wake.mesh);
    this.skin = new SkinnedBall(this.ball, 1, host.software);
    this.worn = new WornBall(this.ball, 1, host.software);
    this.ring = new Mesh(new RingGeometry(0.94, 1, 56), new MeshBasicMaterial({ color: "#ffc83d", transparent: true, opacity: 0.95, depthWrite: false, side: DoubleSide, fog: false })); // design-lint-ignore: 3D game art (the pass's ring)
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.renderOrder = 2;
    W.add(this.ring);
    this.spot = beam([0, 16, 0], [0, 0, 0], 0.3, 1.1, "#8fe0ff", 0); // design-lint-ignore: 3D game art (the last spotlight)
    this.pool = new Mesh(new PlaneGeometry(17, 13), new MeshBasicMaterial({ map: this.stadium.lamps[0]!.bloom.material.map, color: "#58b45c", blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false })); // design-lint-ignore: 3D game art (the last spotlight)
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.renderOrder = 2;
    W.add(this.spot, this.pool);
    const thread = canvasTex(64, 4, (q) => {
      const r = q.createLinearGradient(0, 0, 64, 0);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      q.fillStyle = r;
      q.fillRect(0, 0, 64, 4);
    });
    this.cords.add(glow("#ffcf7a", 2.6, 0)); // design-lint-ignore: 3D game art (the net's gold)
    for (let i = 0; i < 6; i++) {
      const c = new Mesh(new PlaneGeometry(1, 0.036).translate(0.5, 0, 0), new MeshBasicMaterial({ map: thread, color: "#ffd68a", blending: AdditiveBlending, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, fog: false })); // design-lint-ignore: 3D game art (the net's gold)
      c.position.set(0.1, 0.22 - i * 0.13, 0.05);
      c.scale.x = 2.1 - 0.16 * Math.abs(i - 2);
      c.rotation.z = 0.05 - i * 0.075;
      c.renderOrder = 5;
      this.cords.add(c);
    }
    this.cords.visible = false;
    W.add(this.cords);
    for (let i = 0; i < 9; i++) {
      const q = glow("#ffffff", 1.9, 0, [((i * 37) % 17) - 8, 2.6 + ((i * 13) % 7) * 0.45, -9.2 - ((i * 13) % 7) * 0.7]); // design-lint-ignore: 3D game art (camera flashes)
      q.renderOrder = 6;
      this.pops.push(q);
      W.add(q);
    }

    const rr = rng(23), rp: number[] = [];
    for (let i = 0; i < 700; i++) {
      const x = (rr() - 0.5) * 18, y = rr() * 10, z = 30 - rr() * 30;
      rp.push(x, y, z, x - 0.05, y - 0.55, z + 0.02);
    }
    const rg = new BufferGeometry();
    rg.setAttribute("position", new Float32BufferAttribute(rp, 3));
    this.rain = new LineSegments(rg, new LineBasicMaterial({ color: "#b8ccff", transparent: true, opacity: 0.35 })); // design-lint-ignore: 3D game art (rain)
    this.rain.frustumCulled = false;
    W.add(this.rain);
    this.flagCloth = new Mesh(new PlaneGeometry(1.1, 0.6, 10, 2), new MeshStandardMaterial({ color: "#e3b04b", side: DoubleSide, roughness: 0.7 })); // design-lint-ignore: 3D game art (wind pennants)
    const twin = new Mesh(this.flagCloth.geometry, this.flagCloth.material);
    this.flagCloth.position.x = -HW * 0.72;
    twin.position.x = HW * 0.72;
    for (const m of [this.flagCloth, twin]) this.flag.add(m, rod([m.position.x, 0, 0], [m.position.x, 1.5, 0], 0.03, mat("#f2f4f8", 0.4), 8)); // design-lint-ignore: 3D game art (wind pennants)
    // Two gold pennants over the back of the net fly the wind; there are none on a still night.
    this.flag.position.set(0, GH + 0.55, -3.2);
    W.add(this.flag);
    if (software) liteMaterials(scene);
  }

  /** freekickRev 11: the push the roof was last hung for. */
  private hung: Fk11Zoom | null = null;

  private newKick(s: Fk8State): void {
    const p = fk8StrikePoint(s), x = p.x / 1000, z = p.z / 1000;
    const key = `${x}:${z}:${Math.round(fk8View.h)}`;
    if (key === this.kickKey) return;
    this.kickKey = key;
    this.turf.position.set(x, 0, z);
    // The mowing is laid to the kick: the ball in a dark band that ends a stride and a half ahead of it, as signed.
    const edge = z - 2.6, off = (((edge + 100) / STRIPE) % 2) * STRIPE;
    this.grass.position.z = DEEP / 2 + FAR + (off > STRIPE ? off - 2 * STRIPE : off);
    const mid: V3 = [x / 2, 0, z / 2];
    aimSun(this.key, mid);
    aimSun(this.fill, mid);
    this.hang(s, fk8Camera(s), null);
  }

  /** Hangs the roof and its lamps for this camera; under freekickRev 11's push, where they stay put on the screen. */
  private hang(s: Fk8State, cam: ReturnType<typeof fk8Camera>, push: Fk11Zoom | null): void {
    this.hung = push;
    const spot = (x: number, y: number): { x: number; y: number } => (push ? fk11Unzoom(push, x, y) : { x, y });
    const size = push ? 1 / push.k : 1;
    // The lamps: a row under the header, 34.5 px apart, on the roof's lip wherever the camera stands.
    const z0 = LIP_Z * 1000;
    const row = fk10LampY(fk8View.h), mid0 = spot(FK8_W / 2, row), y = fk8OnPlaneZ(cam, mid0.x, mid0.y, z0), ppm = fk8PxPerMetre(cam, 0, 8000, z0);
    const k = Math.min(1.35, FK10_LAMPS.pitch / (0.88 * ppm)) * size;
    const cx = y ? y.x / 1000 : 0;
    this.stadium.roof.position.y = y ? y.y / 1000 - 0.61 : 6.4;
    this.stadium.lamps.forEach((l, i) => {
      const p = spot(FK8_W / 2 + (i - 4.5) * FK10_LAMPS.pitch, row), at = fk8OnPlaneZ(cam, p.x, p.y, z0);
      l.g.position.x = at ? at.x / 1000 : cx + (i - 4.5) * 0.88 * k;
      l.g.scale.set(k, k, 1);
    });
    this.stadium.people.material.uniforms["eye"]!.value.set(...cam.pose.eye);
    // Nobody's arms or flag cross the lamps: the crowd is cut along the roof's edge as this camera sees it.
    const lip = (this.stadium.roof.position.y - 0.02) * 1000;
    const seen = push ? fk11Pushed(cam, push) : cam;
    const a = fk8Px(seen, -4000, lip, z0), b = fk8Px(seen, 4000, lip, z0), tilt = (b.y - a.y) / (b.x - a.x);
    this.lip = { y: a.y - tilt * a.x, tilt };
    for (const f of this.stadium.flags) {
      const at = f.m.position, q = fk8Px(seen, at.x * 1000, (at.y + 0.55) * 1000, at.z * 1000);
      f.m.visible = q.y > this.lip.y + tilt * q.x;
    }
  }

  draw(s0: Readonly<Fk8State>, size: CanvasSize, ratio: number, nowMs: number): void {
    leave3dIfSlow(this.host);
    if (size.width <= 0 || size.height <= 0) return;
    const s = s0 as Fk8State;
    fk8View.h = size.height / (size.width / FK8_W);
    const cam = fk8Camera(s), k = fk8KickOf(s), L = fk8Settings(s.level, s.freekickRev);
    this.newKick(s);
    const push = s.freekickRev >= FREEKICK_REV_11 && !reducedMotion() ? fk11Zoom(s) : null;
    if (push || this.hung) this.hang(s, cam, push);
    const lay0 = fk3dLayout(s, 1);
    const lay = fk3dLayout(s, fk8PxPerMetre(cam, lay0.ball.x * 1000, lay0.ball.y * 1000, lay0.ball.z * 1000));
    const end = fk8End(nowMs);
    const kk = Math.min(s.k, FK8_KICKS - 1), out = s.outs[kk] ?? -1;
    const settled = s.phase === FK8_SETTLE || s.phase === FK8_OVER;
    // Seconds that stand still under a settled last frame.
    const sec = end?.still ? 0 : nowMs / 1000;
    const since = settled && s.fly ? Math.max(0, s.fly.t - (s.fly.outT || s.fly.t)) : 0;
    const beat = s.phase === FK8_SETTLE ? clamp((s.tick - s.phaseTick) / 14) : 0;
    const scored = settled && out === FK8_OUT_GOAL;
    const win = end?.win ? ease(end.p * 4) : 0;
    const dim = end && !end.win ? ease(end.p * 2.2) : 0;
    const dark = end && !end.win && end.cause === "clock";

    /* The keeper, and the ball he has gathered once a saved run's finish is on. */
    let kp = fk10KeeperPose(s);
    const hold = end && !end.win && end.cause === "save" && out === FK8_OUT_SAVED ? ease((end.p - 0.18) / 0.3) : 0;
    let claim: V3 | null = null;
    if (hold > 0) {
      // Down on the grass with it held in front of him.
      const lean = kp.hips?.[2] ?? 0, way = (Math.abs(lean) > 20 ? lean : kp.pelvis[0]) < 0 ? -1 : 1, x = kp.pelvis[0], z = 0.45;
      kp = mixPose(kp, fk10KeepLying(way, x, z), hold);
      claim = [x + way * FK10_LYING_BALL[0], FK10_LYING_BALL[1], z + FK10_LYING_BALL[2]];
    }
    this.keeper.pose(kp);
    this.keeper.put(0, 0, 0, 0);
    this.patch(0, kp.pelvis[0], kp.pelvis[2], 1.05, 0.95, 0.55 - 0.25 * clamp((kp.pelvis[1] - 0.9) / 0.6));

    /* The ball: the sim's, then what the net, the grass or the wall does with it once it is dealt with (scenery). */
    const { x: bx, y: by, z: bz, back } = fk10BallPlace(s, end, lay.ball, lay.ball.r, claim && { x: claim[0], y: claim[1], z: claim[2], k: hold });
    this.ball.position.set(bx, by, bz);
    this.ball.scale.setScalar(lay.ball.r);
    const flown = s.fly ? Math.min(s.fly.t, (s.fly.outT || 999) + 20) : 0;
    this.ball.rotation.set(0.45 - flown * 0.24 + back * 26, 0.9 + (s.fly ? flown * s.fly.spin * -0.0006 : 0), 0.2);
    const low = 1 - clamp((by - lay.ball.r) / 2.4);
    this.ballPatch.position.set(bx, 0.008, bz);
    this.ballPatch.scale.set(0.36 + 0.2 * (1 - low), 0.3 + 0.14 * (1 - low), 1);
    this.ballPatch.material.opacity = 0.2 + 0.6 * low;
    this.ballPatch.visible = !claim;
    this.skin.follow(0.01, nowMs);

    /* The number 10. */
    const h = fk10HeroPlaced(s);
    let hp = h.pose;
    if (end) hp = mixPose(hp, end.win ? FK10_ARMS : FK10_HEADS, ease(end.p * 5));
    this.hero.pose(hp);
    this.hero.put(h.x, end?.win && !end.still ? 0.1 * Math.abs(Math.sin(sec * 7)) * win : 0, h.z, h.yaw, FK10_HERO_SIZE);
    this.patch(1, h.x, h.z, 0.95, 0.85, 0.7);

    /* The wall, up as the sim lifts it. */
    this.wall.forEach((f, i) => {
      const at = lay.wall[i];
      if (!at) {
        f.g.visible = false;
        this.patches[3 + i]!.visible = false;
        return;
      }
      f.pose(fk10WallPose(i, lay.jump));
      f.put(at.x, at.lift, at.z, at.yaw + ((i - 1.5) * 2 * Math.PI) / 180, FK8_WALL_H / 1000 / FK10_MAN_H);
      this.patch(3 + i, at.x, at.z, 0.95 + 0.2 * lay.jump, 0.75, 0.62 - 0.3 * lay.jump);
    });
    this.defender.g.visible = this.patches[2]!.visible = !!lay.defender;
    if (lay.defender) {
      this.defender.pose(runPose((s.tick / 60) * 11));
      this.defender.put(lay.defender.x, 0, lay.defender.z, lay.defender.yaw);
      this.patch(2, lay.defender.x, lay.defender.z, 0.95, 0.8, 0.55);
    }

    /* The goal: the two targets, and the net where the ball went in. */
    const H0 = lay.hoop;
    this.goal.corners.forEach((c, i) => {
      const sd = i ? 1 : -1, hit = lay.goal?.topBin && Math.sign(lay.goal.x || 1) === sd;
      c.g.visible = lay.both || Math.sign(H0.x) === sd;
      c.g.position.set(sd * Math.abs(H0.x), H0.y, -0.02);
      c.g.scale.setScalar(H0.r);
      const idle = s.phase === FK8_AIM || s.phase === FK8_FLIGHT ? 1 : 0.55;
      c.fill.opacity = hit ? 0.5 : 0.13 * idle * (1 - dim * 0.7);
      c.rim.opacity = (hit ? 1 : 0.75 * idle) * (1 - dim * 0.7);
    });
    const g = lay.goal;
    const swing = g ? (s.freekickRev >= FREEKICK_REV_11 ? 0.95 : 0.65) * Math.min(1, since / 5) * (since < 5 ? 1 : 0.42 + 0.58 * Math.exp(-(since - 5) / 16) * Math.cos((since - 5) / 5)) : 0;
    this.goal.push(g?.x ?? 0, g?.y ?? 0, end?.still || s.phase === FK8_OVER ? (g ? 0.27 : 0) : swing, g && !end && s.phase === FK8_SETTLE ? since : 0);

    /* The wake, from the sim's own flight. */
    const way = s.fly && !end ? fk10Trace(s) : [];
    const tail: V3[] = [];
    for (let i = way.length - 1; i >= 0 && tail.length < 22; i--) tail.push([way[i]!.x / 1000, way[i]!.y / 1000, way[i]!.z / 1000]);
    this.wake.set(tail, cam.pose.eye, s.phase === FK8_SETTLE ? 1 - clamp((s.tick - s.phaseTick) / 26) : 1);

    /* The short pass: the ring closing on the spot where he meets it. */
    const share = s.mode === 1 && !end ? fk8RingShare(s) : null;
    this.ring.visible = share !== null;
    if (share !== null) {
      const p = fk8StrikePoint(s);
      this.ring.position.set(p.x / 1000, 0.012, p.z / 1000);
      this.ring.scale.setScalar(0.45 + 2.2 * share);
    }

    /* The lamps: white a goal, gold a corner, dark a miss, ringed the kick to come. */
    this.stadium.lamps.forEach((l, i) => {
      const o = s.outs[i] ?? -1, gold = ((s.flags[i] ?? 0) & 1) === 1, goal = o === FK8_OUT_GOAL, next = i === s.k && !settled && s.phase !== FK8_OVER;
      const pop = i === kk && s.phase === FK8_SETTLE ? 1 + 0.6 * Math.sin(Math.PI * beat) : 1;
      const kd = 1 - 0.62 * dim;
      l.lens.color.set(goal ? (gold ? "#ffb52e" : "#ffffff") : o > FK8_OUT_NONE ? "#26314f" : "#16203f"); // design-lint-ignore: 3D game art (lamps)
      if (goal) l.lens.color.multiplyScalar((gold ? 1.25 : 1.5) * kd);
      if (goal && dim) l.lens.color.lerp(this.warm, 0.6 * dim);
      l.ring.color.set(next ? "#ffffff" : goal ? (gold ? "#ffb52e" : "#ffffff") : o > FK8_OUT_NONE ? "#1d2746" : "#5a6c9c"); // design-lint-ignore: 3D game art (lamps)
      if (goal || dim) l.ring.color.multiplyScalar(goal ? (gold ? 1.25 : 1.5) * kd : kd);
      l.bloom.visible = goal;
      l.bloom.material.color.set(gold ? "#ffb52e" : "#ffffff"); // design-lint-ignore: 3D game art (lamps)
      l.bloom.material.opacity = 0.34 * pop * kd * (1 + 0.5 * win);
      l.bloom.scale.setScalar(1.48 * pop * (1 + 0.25 * win));
    });

    /* The light on it all, on the signed clips' own beats: a win's flash climbs, crosses the ground and settles; a loss's
       floods fall away; out of time, the masts go out row by row and one light is left on the ball. */
    const t = end ? end.p * FINISH_S : 0;
    const flash = end?.win ? ease(t / 0.75) * (1 - 0.62 * ease((t - 1.05) / 1.1)) : 0;
    const power = 1 + 1.1 * flash - 0.72 * dim;
    for (const b of this.stadium.bright) {
      if (!dark) b.set(power);
      else {
        const left = 1 - clamp((t - 0.45 - 0.75 * (b.bank >> 1)) / 0.7);
        b.set(0.04 + 0.96 * left, left);
      }
    }
    const fall = dark ? 0.8 : 0.58;
    this.key.intensity = 2.5 * (1 + 0.25 * flash - fall * dim);
    this.fill.intensity = 1.5 * (1 + 0.25 * flash - fall * dim);
    this.rim.intensity = 1.9 * (1 - 0.5 * dim);
    this.host.scene.environmentIntensity = 0.62 * (1 + 0.15 * flash - 0.5 * dim);
    this.stadium.edge.color.set("#35cfff").multiplyScalar(1.25 * (1 - 0.55 * dim)); // design-lint-ignore: 3D game art (roof lights)
    this.stadium.beams.forEach((b, i) => {
      const sd = i ? 1 : -1, off = dark ? ease(t / 0.4) * (1 - clamp((t - 0.45 - 0.75 * i) / 0.7)) : 0, a = dark ? 0.3 * off : 0.42 * flash;
      b.visible = this.stadium.flares[i]!.visible = a > 0.01;
      if (!b.visible) return;
      b.material.uniforms["a"]!.value = a;
      b.material.uniforms["c"]!.value.set(dark ? "#4fc4c8" : "#dbe7ff"); // design-lint-ignore: 3D game art (stage lights)
      // Crossed at the flash's height, swinging back out as it settles.
      const to = this.aim.set(-sd * lerp(7, 1.5, ease((t - 0.7) / 1.6)), -15, -19).sub(b.position).normalize();
      b.quaternion.setFromUnitVectors(UP, to);
      this.stadium.flares[i]!.material.opacity = dark ? 0 : 0.45 * flash;
    });
    /* The net's gold where the last one went in, and cameras going off in the stand. */
    const gold = g && end?.win && !end.still ? ease(t / 0.3) * (1 - ease((t - 1.2) / 0.9)) : 0;
    this.cords.visible = gold > 0.01;
    if (gold > 0.01) {
      this.cords.position.set(bx, Math.max(0.5, g!.y), -0.9);
      this.cords.scale.x = bx > 0 ? -1 : 1;
      this.cords.children.forEach((c, i) => (((c as Mesh).material as MeshBasicMaterial).opacity = Math.min(1, gold * (i ? 1 : 0.9))));
    }
    this.pops.forEach((q, i) => {
      const w = (t * 1.7 + i * 0.37) % 1, on = end?.win && !end.still && t < 2.4 ? Math.max(0, 1 - Math.abs(w - 0.12) / 0.12) : 0;
      q.visible = on > 0.02;
      q.material.opacity = on;
    });
    const cone = dark ? ease((t - 0.7) / 0.5) * (1 - ease((t - 1.7) / 0.5)) : 0;
    this.spot.visible = cone > 0.01;
    this.pool.visible = !!dark && dim > 0.01;
    if (this.pool.visible) {
      this.spot.position.set(bx, 16, bz);
      this.pool.position.set(bx, 0.02, bz - 0.6);
      this.pool.material.opacity = 0.62 * dim;
      this.spot.material.uniforms["a"]!.value = 0.9 * cone;
    }
    const cu = this.stadium.people.material.uniforms;
    cu["up"]!.value = Math.max(win, scored && !end ? beat * (1 - clamp((s.tick - s.phaseTick - 50) / 25)) : 0);
    cu["hush"]!.value = dim;
    cu["dim"]!.value = 1 + 0.12 * win - 0.5 * dim;
    cu["t"]!.value = sec;
    const q = (size.width / FK8_W) * ratio;
    cu["cap"]!.value.set(-this.lip.tilt, (fk8View.h - this.lip.y) * q);
    this.stadium.wave(sec, win + (scored ? 0.5 * beat : 0));

    /* Rain on the levels with less curl; the pennants fly the wind, further out the harder it blows. */
    this.rain.visible = L.curlPermille < 1000;
    if (this.rain.visible) this.rain.position.y = -((sec * 9) % 1.1);
    this.flag.visible = k.wind !== 0;
    if (this.flag.visible) {
      const w = clamp(Math.abs(k.wind) / 450), dir = k.wind < 0 ? -1 : 1, P = this.flagCloth.geometry.getAttribute("position"), fly = 0.45 + 0.55 * w;
      for (let i = 0; i < P.count; i++) {
        const u = (i % 11) / 10, v = 0.3 - 0.3 * Math.floor(i / 11);
        P.setXYZ(i, dir * u * 1.1 * fly, 1.2 + v * (1 - 0.45 * u) - u * 0.55 * (1 - fly), Math.sin(u * 7 - sec * (3 + 9 * w)) * 0.09 * u * (0.4 + w));
      }
      P.needsUpdate = true;
    }

    this.host.renderer.toneMappingExposure = 1 + 0.12 * win - 0.18 * dim;
    this.host.setCamera(push ? fk11Pushed(cam, push) : cam);
    this.host.render(size.width, size.height, ratio);
  }

  private patch(i: number, x: number, z: number, w: number, d: number, op: number): void {
    const p = this.patches[i]!;
    p.visible = true;
    p.position.set(x, 0.006, z);
    p.scale.set(w, d, 1);
    p.material.opacity = op;
  }

  overlay(ctx: CanvasRenderingContext2D, s: Readonly<Fk8State>, size: CanvasSize): void {
    fk8Layer.overlay = true;
    try {
      drawFreekickV8(ctx, s as Fk8State, size);
    } finally {
      fk8Layer.overlay = false;
    }
  }

  /** The player's own ball, as the older view wears it (freekick3d.ts): the same place, size and turn. */
  setLook(look: GameLook): void {
    const ours = hasBallSkin3d(look.skin);
    if (ours) this.worn.wear(null);
    this.skin.wear(ours ? look.skin : null);
    if (!ours) this.worn.wear(look.skin);
  }

  dispose(): void {
    this.worn.dispose();
    this.skin.dispose();
    this.freeEnv();
    freeTextures(this.host.scene);
    this.atlas.target.dispose();
    this.key.shadow.map?.dispose();
    for (const f of [...this.wall, this.defender, this.keeper, this.hero]) f.dispose();
    this.host.dispose();
  }
}
