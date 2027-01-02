/**
 * Swerve's race in 3D (swerveRev 6 and 7; display only): the look of the drawings Joe passed (docs/design/mockups-dec-2026/races/
 * swerve/), built from three.js's own shapes and two painted pictures. It reads the sim's state and never writes to it.
 *
 * Every rock is the sim's own balls, drawn as balls of exactly that size (their crags are light, not shape), the ship is built
 * round the sim's hull points, and the camera is the one svrSee gives, which the stick is read on. A rock that comes between
 * the camera and the ship thins out, so the ship is always in sight.
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  NoColorSpace,
  PlaneGeometry,
  Points,
  Quaternion,
  RepeatWrapping,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TextureLoader,
  TorusGeometry,
  Vector3,
  Vector4,
  type Texture,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { SVR_CUTS, SVR_RIDGE, SVR_SLOT } from "@/lib/arcade/swerveRaceCourse";
import {
  drawSvrOverlay,
  SVR_SHIP,
  svrCamera,
  svrMark,
  svrNewView,
  svrScene,
  svrSee,
  type SvrView,
} from "@/lib/arcade/swerveRace.renderer";
import { svrLiveView } from "@/lib/arcade/swerveRace.live";
import { isSvrState, SVR_RUN_TICKS, svrBody, type SvrState } from "@/lib/arcade/swerveRace";
import { createHost } from "../host";
import { RivalGhost3d } from "../rivalGhost3d";
import { ghostly, Rivals3D, RivalTrail } from "./rivals3d";
import type { ThreeView, ThreeViewModule } from "../view";

const FOG = "#2A1466"; // design-lint-ignore: 3D game art
const files = new Map<string, Promise<Texture>>();
const picture = (name: string, colour = true): Promise<Texture> => {
  let p = files.get(name);
  if (!p) {
    p = new TextureLoader().loadAsync(`/action/swerve/${name}.webp`).then((t) => {
      t.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
      t.anisotropy = 4;
      return t;
    });
    p.catch(() => files.delete(name));
    files.set(name, p);
  }
  return p;
};
const load = (): Promise<Texture[]> =>
  Promise.all([
    picture("race-rock", false),
    picture("race-sky"),
    picture("planet"),
    picture("fire0"),
    picture("burn0"),
  ]);

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** A seeded 0–1 stream, for paint and dust only. */
const stream = (seed: number): (() => number) => {
  let x = seed;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
};
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));

const softDot = (): CanvasTexture =>
  paint(64, 64, (g) => {
    const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, "rgba(255,255,255,1)");
    f.addColorStop(0.3, "rgba(255,255,255,0.55)");
    f.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = f;
    g.fillRect(0, 0, 64, 64);
  });

/* ------------------------------------------- the rock ------------------------------------------- */

/** The shape the sim hits: a ball with its flat faces chipped off (svrReach), in the scene's mirrored frame. */
const SHAPE = `
uniform vec4 cuts[${SVR_CUTS.length * SVR_CUTS[0]!.length}];
vec3 own(vec3 d, float turn) { d.x = -d.x; return turn < 0.5 ? d : turn < 1.5 ? vec3(d.z, d.y, -d.x) : turn < 2.5 ? vec3(-d.x, d.y, -d.z) : vec3(-d.z, d.y, d.x); }
vec3 back(vec3 d, float turn) { d = turn < 0.5 ? d : turn < 1.5 ? vec3(-d.z, d.y, d.x) : turn < 2.5 ? vec3(-d.x, d.y, -d.z) : vec3(d.z, d.y, -d.x); d.x = -d.x; return d; }
`;
const FACES = SVR_CUTS[0]!.length;
const ROCK_V = `
attribute vec3 kind; attribute vec2 how;
varying vec2 vHow; varying vec3 vAt; varying vec3 vDir; varying vec3 vEye; varying float vIron; varying float vDeep; flat varying vec2 vCut;
${SHAPE}
void main() {
  vec3 dir = normalize(position), o = own(dir, kind.z);
  float out1 = 1.0; int from = int(kind.y + 0.5) * ${FACES};
  for (int i = 0; i < ${FACES}; i++) { vec4 f = cuts[from + i]; float c = dot(o, f.xyz); if (c > 0.0) out1 = min(out1, f.w / c); }
  vec4 w = instanceMatrix * vec4(dir * out1, 1.0);
  vec4 e = modelViewMatrix * w;
  vAt = w.xyz; vDir = dir; vEye = normalize(cameraPosition - w.xyz); vIron = kind.x; vDeep = -e.z; vCut = kind.yz; vHow = how;
  gl_Position = projectionMatrix * e;
}`;
const ROCK_F = `
uniform sampler2D skin; uniform vec3 key; uniform vec3 fog; uniform float near;
varying vec2 vHow; varying vec3 vAt; varying vec3 vDir; varying vec3 vEye; varying float vIron; varying float vDeep; flat varying vec2 vCut;
${SHAPE}
void main() {
  // Between the camera and the ship a rock thins to nothing, in a fine even grain.
  float show = smoothstep(near * 0.36, near * 0.74, vDeep);
  // Standing in front of what has to be seen (swerveRace.sight.ts), all of it goes but a grain and its rim.
  float facing = abs(dot(normalize(vDir), normalize(vEye)));
  if (vHow.x < 0.999) show *= max(vHow.x, 0.62 * (1.0 - smoothstep(0.1, 0.34, facing)));
  if (show < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > show) discard;
  // The face this point is on: its own flat light, softened just at the edges.
  vec3 d = normalize(vDir), o = own(d, vCut.y), sum = vec3(0.0); float least = 1.0, edge = 9.0; int from = int(vCut.x + 0.5) * ${FACES};
  float g[${FACES}];
  for (int i = 0; i < ${FACES}; i++) { vec4 f = cuts[from + i]; float c = dot(o, f.xyz); g[i] = c > 0.0 ? f.w / c : 9.0; least = min(least, g[i]); }
  float soft = 0.022 + vDeep * 0.0002; sum = o * max(0.0, 1.0 - (1.0 - least) / soft);
  for (int i = 0; i < ${FACES}; i++) { float k = max(0.0, 1.0 - (g[i] - least) / soft); sum += cuts[from + i].xyz * k; if (g[i] > least + 0.0001) edge = min(edge, g[i] - least); }
  vec3 flatN = normalize(back(sum, vCut.y)), n = flatN, k = pow(abs(n), vec3(5.0)); k /= k.x + k.y + k.z;
  vec3 a = vAt / 26.0 + vIron * 0.37;
  vec3 t = texture2D(skin, a.zy).rgb * k.x + texture2D(skin, a.xz).rgb * k.y + texture2D(skin, a.xy).rgb * k.z;
  float fine = (texture2D(skin, a.zy * 4.1).b * k.x + texture2D(skin, a.xz * 4.1).b * k.y + texture2D(skin, a.xy * 4.1).b * k.z);
  // Its crags, from the skin's own height, leaning on each face's two flat directions.
  float e = 0.012, h = t.b;
  vec3 slope = vec3(
    (texture2D(skin, a.xz + vec2(e, 0.0)).b - h) * k.y + (texture2D(skin, a.xy + vec2(e, 0.0)).b - h) * k.z,
    (texture2D(skin, a.zy + vec2(0.0, e)).b - h) * k.x + (texture2D(skin, a.xy + vec2(0.0, e)).b - h) * k.z,
    (texture2D(skin, a.zy + vec2(e, 0.0)).b - h) * k.x + (texture2D(skin, a.xz + vec2(0.0, e)).b - h) * k.y);
  float rough = 1.0 - smoothstep(50.0, 240.0, vDeep);
  n = normalize(n - (slope - n * dot(slope, n)) * 3.2 * rough);
  float sun = max(0.0, dot(n, key)), sky = 0.5 + 0.5 * n.y;
  vec3 tone = mix(vec3(0.125, 0.125, 0.215), vec3(0.40, 0.25, 0.17), vIron) * (0.35 + 0.95 * t.r) * (0.72 + 0.5 * mix(0.55, fine, rough));
  // Worn pale along its edges.
  tone *= 1.0 + 0.9 * (1.0 - smoothstep(0.0, 0.035, edge)) * step(least, 0.999);
  vec3 c = tone * (mix(vec3(0.10, 0.05, 0.30), vec3(0.42, 0.36, 0.78), sky) + vec3(2.7, 2.35, 1.85) * sun);
  // Teal rock is alight inside.
  float v = t.g * (1.0 - vIron);
  c += vec3(0.02, 0.85, 0.66) * v * 1.2 + vec3(0.5, 1.0, 0.9) * smoothstep(0.75, 1.0, v) * 0.6;
  float rim = pow(1.0 - max(0.0, dot(flatN, vEye)), 4.0);
  c += vec3(0.30, 0.20, 0.95) * rim * 0.5;
  c = mix(c, fog, smoothstep(130.0, 640.0, vDeep) * 0.94);
  // The rock the ship is going to hit, or has just hit.
  c = mix(c, vec3(1.0, 0.10, 0.06) * (0.35 + 0.9 * sun) + vec3(1.0, 0.16, 0.1) * (1.0 - smoothstep(0.1, 0.5, facing)), vHow.y * 0.62);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** How finely a ball is cut by how big it is on the screen (its radius ÷ its distance), and how many of each there is room for. */
const CUTS = [
  { from: 0.16, detail: 22, room: 90 },
  { from: 0.045, detail: 9, room: 260 },
  { from: 0, detail: 4, room: 900 },
] as const;

/* ------------------------------------------- the ship ------------------------------------------- */

/** The hull's paint: today's orange, its panels, vents and stripe. Across −3.4 to 3.4 m, down from the nose to the tail over 5.2 m. */
function hullPaint(): CanvasTexture {
  return paint(1024, 1024, (g) => {
    const R = stream(9),
      X = (m: number): number => 512 + m * 150,
      Y = (z: number): number => (SVR_SHIP.nose + 0.06 - z) * 187,
      f = g.createLinearGradient(0, 0, 0, 1024);
    f.addColorStop(0, "#FFB63A");
    f.addColorStop(0.6, "#F39A1C");
    f.addColorStop(1, "#CF6F10"); // design-lint-ignore: 3D game art
    g.fillStyle = f;
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${R() > 0.5 ? "255,220,140" : "120,50,0"},${0.03 + R() * 0.07})`;
      g.fillRect(R() * 1024, R() * 1024, 4 + R() * 60, 2 + R() * 8);
    }
    g.strokeStyle = "#26140A";
    g.lineCap = "round"; // design-lint-ignore: 3D game art
    const line = (w: number, ...p: number[]): void => {
      for (const e of [-1, 1]) {
        g.lineWidth = w;
        g.beginPath();
        for (let i = 0; i < p.length; i += 2)
          g[i ? "lineTo" : "moveTo"](X(e * p[i]!), Y(p[i + 1]!));
        g.stroke();
      }
    };
    line(9, 0.32, 2.4, 0.5, 0.2, 0.42, -1.9);
    line(7, 1.15, 1.5, 1.15, -1.9);
    line(7, 1.95, 0.7, 1.95, -2);
    line(6, 2.6, 0, 2.6, -2.1);
    line(5, 0.5, 0.2, 1.15, 0.1, 1.95, -0.5, 2.6, -0.9, 3.2, -1.2);
    line(5, 0.5, -1, 1.15, -1.05, 1.95, -1.3, 2.6, -1.5);
    line(16, 0, 2.7, 1.6, 1.15, 3.1, -0.55);
    for (const e of [-1, 1]) {
      g.fillStyle = "#1C1008";
      for (let i = 0; i < 5; i++) g.fillRect(X(e * 1.55) - 34, Y(-0.35 - i * 0.12), 68, 11); // design-lint-ignore: 3D game art
      g.fillStyle = "#C23C14";
      g.fillRect(X(e * 2.28) - 22, Y(-0.75) - 20, 44, 40);
      g.fillStyle = "#1C1008";
      g.fillRect(X(e * 2.28) - 22, Y(-0.75) - 5, 44, 8);
      g.fillStyle = "#FFE08A";
      g.fillRect(X(e * 3) - 10, Y(-1.6), 20, 40); // design-lint-ignore: 3D game art
    }
    g.fillStyle = "#1A2440";
    g.beginPath();
    g.moveTo(X(-0.24), Y(0.3));
    g.lineTo(X(0.24), Y(0.3));
    g.lineTo(X(0.3), Y(-1.8));
    g.lineTo(X(-0.3), Y(-1.8));
    g.fill(); // design-lint-ignore: 3D game art
    g.fillStyle = "#E9EEF8";
    for (let i = 0; i < 6; i++) g.fillRect(X(-0.17), Y(0.05 - i * 0.29), X(0.17) - X(-0.17), 24); // design-lint-ignore: 3D game art
  });
}

/** The ship, nose to +z, up +y, 6.25 m from tip to tip, as SVR_HULL has it. */
function buildShip(dot: Texture): { ship: Group; flames: Group[]; cores: Mesh[]; halos: Sprite[] } {
  const ship = new Group(),
    U = 40,
    C = 16,
    half = SVR_SHIP.half;
  const lead = (u: number): number => SVR_SHIP.nose - 0.12 - 3.55 * Math.pow(Math.abs(u), 0.92),
    tail = (u: number): number =>
      -1.75 - 0.55 * Math.abs(u) + (Math.abs(u) < 0.3 ? 0.25 * (1 - Math.abs(u) / 0.3) : 0);
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (const top of [1, -1]) {
    const o = pos.length / 3;
    for (let i = 0; i <= U; i++)
      for (let j = 0; j <= C; j++) {
        const u = (i / U) * 2 - 1,
          k = j / C,
          z = mix(lead(u), tail(u), k),
          h =
            (0.62 * Math.pow(1 - Math.abs(u), 1.7) + 0.09) *
            Math.pow(Math.sin(Math.PI * clamp(k * 0.86 + 0.07)), 0.62);
        pos.push(u * half, h * (top > 0 ? 1 : 0.55) * top - 0.16 * Math.abs(u) ** 2, z);
        uv.push(0.5 + (u * half * 150) / 1024, 1 - ((SVR_SHIP.nose + 0.06 - z) * 187) / 1024);
      }
    for (let i = 0; i < U; i++)
      for (let j = 0; j < C; j++) {
        const a = o + i * (C + 1) + j,
          b = a + C + 1;
        ix.push(...(top > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1]));
      }
  }
  const wing = new BufferGeometry();
  wing.setAttribute("position", new Float32BufferAttribute(pos, 3));
  wing.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  wing.setIndex(ix);
  wing.computeVertexNormals();
  ship.add(
    new Mesh(
      wing,
      new MeshPhongMaterial({
        map: hullPaint(),
        shininess: 70,
        specular: "#6B5230",
        side: DoubleSide,
      }),
    ),
  ); // design-lint-ignore: 3D game art
  const navy = new MeshPhongMaterial({ color: "#1B2B52", shininess: 140, specular: "#9FC4FF" }),
    white = new MeshPhongMaterial({
      color: "#E9EEF8",
      emissive: "#8FA8D8",
      emissiveIntensity: 0.5,
    }); // design-lint-ignore: 3D game art
  const glass = new Mesh(new SphereGeometry(0.36, 24, 16), navy);
  glass.scale.set(1, 0.85, 2);
  glass.position.set(0, 0.42, 1.05);
  ship.add(glass);
  const nose = new Mesh(new SphereGeometry(0.13, 12, 8), white);
  nose.position.set(0, 0, SVR_SHIP.nose - 0.13);
  ship.add(nose);
  const flame = paint(32, 256, (g) => {
    for (let y = 0; y < 256; y++) {
      const k = y / 256,
        f = g.createLinearGradient(0, 0, 32, 0),
        a = Math.pow(1 - k, 1.4),
        h = 0.5 * (1 - k * 0.72);
      f.addColorStop(clamp(0.5 - h), "rgba(40,110,255,0)");
      f.addColorStop(clamp(0.5 - h * 0.45), `rgba(70,160,255,${a * 0.85})`);
      f.addColorStop(0.5, `rgba(235,250,255,${a})`);
      f.addColorStop(clamp(0.5 + h * 0.45), `rgba(70,160,255,${a * 0.85})`);
      f.addColorStop(clamp(0.5 + h), "rgba(40,110,255,0)");
      g.fillStyle = f;
      g.fillRect(0, y, 32, 1);
    }
  });
  const flames: Group[] = [],
    cores: Mesh[] = [],
    halos: Sprite[] = [];
  for (const e of [-1, 1]) {
    const pod = new Mesh(new CylinderGeometry(0.42, 0.5, 1.8, 24).rotateX(Math.PI / 2), navy);
    pod.position.set(e * 0.72, 0.16, SVR_SHIP.tail + 0.95);
    const ring = new Mesh(
      new TorusGeometry(0.47, 0.07, 10, 28),
      new MeshPhongMaterial({ color: "#5B6D96", shininess: 120 }),
    );
    ring.position.set(e * 0.72, 0.16, SVR_SHIP.tail + 0.07); // design-lint-ignore: 3D game art
    const fin = new Mesh(
      new BoxGeometry(0.07, 0.75, 0.7),
      new MeshPhongMaterial({ color: "#1A2440" }),
    );
    fin.position.set(e * 1.95, 0.3, -1.4); // design-lint-ignore: 3D game art
    const tip = new Mesh(new BoxGeometry(0.16, 0.16, 0.7), white);
    tip.position.set(e * 3.05, -0.16, -1.2);
    const f = new Group();
    for (const r of [0, Math.PI / 2]) {
      const m = new Mesh(
        new PlaneGeometry(1, 1).translate(0, -0.5, 0).rotateX(Math.PI / 2),
        new MeshBasicMaterial({
          map: flame,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
          side: DoubleSide,
        }),
      );
      m.rotation.z = r;
      f.add(m);
    }
    f.position.set(e * 0.72, 0.16, SVR_SHIP.tail + 0.03);
    const core = new Mesh(
      new CircleGeometry(0.4, 24).rotateY(Math.PI),
      new MeshBasicMaterial({ color: "#FFFFFF" }),
    );
    core.position.set(e * 0.72, 0.16, SVR_SHIP.tail + 0.04);
    const halo = new Sprite(
      new SpriteMaterial({
        map: dot,
        color: "#5AA8FF",
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    halo.position.set(e * 0.72, 0.16, -2.5); // design-lint-ignore: 3D game art
    ship.add(pod, ring, fin, tip, f, core, halo);
    flames.push(f);
    cores.push(core);
    halos.push(halo);
  }
  return { ship, flames, cores, halos };
}

/* ------------------------------------------- the view ------------------------------------------- */

const DUST = 300,
  BOX = 110,
  TRAIL = 46;

export const threeView: ThreeViewModule<SvrState> = {
  supports: (state) => isSvrState(state),
  preload: () =>
    load().then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, first, onLost): Promise<ThreeView<SvrState> | null> {
    const [skin, sky, planet, fire, smoke] = (await load()) as [
      Texture,
      Texture,
      Texture,
      Texture,
      Texture,
    ];
    const host = createHost(canvas, onLost, { mustPaint: true });
    if (!host) return null;
    const { scene, renderer } = host,
      dot = softDot(),
      own = svrNewView(),
      fog = new Color(FOG);
    renderer.setClearColor(fog, 1);
    skin.wrapS = skin.wrapT = RepeatWrapping;

    /* The sky goes with the camera: the nebula all the way round, stars, three far worlds. */
    const heaven = new Group();
    {
      const dome = new Mesh(
        new SphereGeometry(1900, 40, 24),
        new MeshBasicMaterial({ map: sky, side: BackSide, depthWrite: false, depthTest: false }),
      );
      dome.renderOrder = -10;
      heaven.add(dome);
      const R = stream(5),
        at: number[] = [],
        tint: number[] = [];
      for (let i = 0; i < 2400; i++) {
        const u = R() * 2 - 1,
          a = R() * Math.PI * 2,
          r = Math.sqrt(1 - u * u),
          b = 0.35 + R() ** 2 * 0.65;
        at.push(r * Math.cos(a) * 1700, u * 1700, r * Math.sin(a) * 1700);
        tint.push(b * 0.92, b * 0.88, b);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(at, 3));
      g.setAttribute("color", new Float32BufferAttribute(tint, 3));
      const stars = new Points(g, pointMaterial(dot, 0, 2.6, 2.6));
      stars.renderOrder = -9;
      stars.frustumCulled = false;
      heaven.add(stars);
      const R2 = stream((first.seed % 9973) + 7);
      for (let i = 0; i < 4; i++) {
        const a = R2() * Math.PI * 2,
          y = -0.45 + R2() * 0.9,
          s = i ? 260 + R2() * 240 : 640,
          o = new Sprite(
            new SpriteMaterial({
              map: planet,
              transparent: true,
              depthWrite: false,
              rotation: (R2() - 0.5) * 0.7,
              opacity: i ? 0.75 : 1,
            }),
          );
        const d = i
            ? new Vector3(Math.cos(a), y, Math.sin(a))
            : new Vector3(R2() > 0.5 ? 0.34 : -0.34, 0.24, 1),
          im = planet.image as { width: number; height: number };
        o.position.copy(d.normalize().multiplyScalar(1500));
        o.scale.set(s, (s * im.height) / im.width, 1);
        o.renderOrder = -8;
        heaven.add(o);
      }
    }
    scene.add(heaven, new HemisphereLight("#CDBCFF", "#2A1760", 1.8)); // design-lint-ignore: 3D game art
    const sun = new DirectionalLight("#FFF2DC", 3.2);
    scene.add(sun, sun.target); // design-lint-ignore: 3D game art

    /* The rocks: one shader, three cuts, only the balls in sight. */
    const rockMat = new ShaderMaterial({
      vertexShader: ROCK_V,
      fragmentShader: ROCK_F,
      uniforms: {
        cuts: {
          value: SVR_CUTS.flat().map(
            (f) => new Vector4(f[0] / 65536, f[1] / 65536, f[2] / 65536, f[3] / 65536),
          ),
        },
        skin: { value: skin },
        key: { value: new Vector3(0, 1, 0) },
        fog: { value: fog },
        near: { value: 20 },
      },
    });
    const cuts = CUTS.map((c) => {
      const g = new IcosahedronGeometry(1, host.software ? Math.min(c.detail, 9) : c.detail),
        m = new InstancedMesh(g, rockMat, c.room),
        iron = new InstancedBufferAttribute(new Float32Array(c.room * 3), 3);
      iron.setUsage(DynamicDrawUsage);
      g.setAttribute("kind", iron);
      const how = new InstancedBufferAttribute(new Float32Array(c.room * 2), 2);
      how.setUsage(DynamicDrawUsage);
      g.setAttribute("how", how);
      m.instanceMatrix.setUsage(DynamicDrawUsage);
      m.frustumCulled = false;
      m.count = 0;
      scene.add(m);
      return { m, iron, how, ...c };
    });

    /* What marks the ways: lights in pairs, gold at every slot and ridge, the ring at the end. Built for the course. */
    let course: Group | null = null,
      courseOf = "";
    const gold = new MeshBasicMaterial({ color: "#FFC83D" }),
      edge = new BoxGeometry(1, 1, 1); // design-lint-ignore: 3D game art
    let ring: Mesh | null = null;
    const lay = (c: NonNullable<SvrView["shown"]>["course"]): void => {
      if (course) {
        scene.remove(course);
        course.traverse((o) => {
          if (o !== course && (o as Points).isPoints) {
            (o as Points).geometry.dispose();
            ((o as Points).material as ShaderMaterial).dispose();
          }
          if ((o as InstancedMesh).isInstancedMesh) (o as InstancedMesh).dispose();
        });
      }
      course = new Group();
      const at: number[] = [],
        tint: number[] = [],
        strokes: [Vector3, Vector3][] = [],
        HUES = [
          [0.42, 0.95, 1],
          [1, 0.82, 0.36],
          [1, 0.52, 0.86],
        ] as const;
      for (const part of c.parts)
        part.ways.forEach((w, wi) => {
          w.len.forEach((len, j) => {
            const o = w.posts[j]!,
              n = Math.max(1, Math.round(len / 256 / 12)),
              d = [w.dx[j]! / 65536, w.dy[j]! / 65536, w.dz[j]! / 65536],
              l = Math.hypot(d[0]!, d[2]!) || 1,
              side = [d[2]! / l, -d[0]! / l];
            for (let k = 0; k < n; k++)
              for (const e of [-1, 1]) {
                const t = (len / 256) * (k / n);
                at.push(
                  ...svrScene([
                    o.x / 256 + d[0]! * t + side[0]! * e * 4.6,
                    o.y / 256 + d[1]! * t - 2.6,
                    o.z / 256 + d[2]! * t + side[1]! * e * 4.6,
                  ]),
                );
                tint.push(...(HUES[wi] ?? HUES[0]));
              }
            const q = w.posts[j + 1]!;
            // swerveRev 7 draws the next one's whole frame over the world instead (drawGate).
            if (c.rev < 7 && (q.kind === SVR_SLOT || q.kind === SVR_RIDGE))
              for (const line of svrMark(w.dx[j]!, w.dy[j]!, w.dz[j]!, q))
                for (let i = 1; i < line.length; i++)
                  strokes.push([
                    new Vector3(...svrScene(line[i - 1]!)),
                    new Vector3(...svrScene(line[i]!)),
                  ]);
          });
        });
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(at, 3));
      g.setAttribute("color", new Float32BufferAttribute(tint, 3));
      const lights = new Points(g, pointMaterial(dot, 300, 5, 24));
      lights.frustumCulled = false;
      course.add(lights);
      if (strokes.length) {
        const marks = new InstancedMesh(edge, gold, strokes.length),
          m = new Matrix4(),
          turn = new Quaternion(),
          z = new Vector3(0, 0, 1);
        strokes.forEach(([a, b], i) => {
          const d = b.clone().sub(a),
            l = d.length();
          turn.setFromUnitVectors(z, d.divideScalar(l));
          m.compose(a.clone().add(b).multiplyScalar(0.5), turn, new Vector3(0.14, 0.14, l + 0.1));
          marks.setMatrixAt(i, m);
        });
        marks.frustumCulled = false;
        course.add(marks);
      }
      const last = c.parts.at(-1)!.ways[0]!,
        o = last.posts.at(-1)!,
        j = last.len.length - 1;
      ring = new Mesh(new TorusGeometry(16, 0.55, 12, 72), gold);
      ring.position.set(...svrScene([o.x / 256, o.y / 256, o.z / 256]));
      ring.lookAt(ring.position.clone().add(new Vector3(-last.nx[j]!, last.ny[j]!, last.nz[j]!)));
      const glow = new Mesh(
        new TorusGeometry(16, 1.7, 8, 72),
        new MeshBasicMaterial({
          color: "#FFB020",
          transparent: true,
          opacity: 0.22,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      ); // design-lint-ignore: 3D game art
      ring.add(glow);
      course.add(ring);
      scene.add(course);
    };

    const { ship, flames, cores, halos } = buildShip(dot);
    scene.add(ship);
    /* The opponent in a ranked race: a ship of its own, in their colour. */
    const ghost = new RivalGhost3d(host, () => {
      const { ship: root } = buildShip(dot);
      return { root, model: root };
    });

    /* A live race: the others' ships, and the way each has come. */
    const Q16 = 65536,
      from: [number, number, number] = [0, 0, 0],
      players = new Rivals3D<SvrState>(scene, canvas, () => {
        const root = new Group(),
          it = buildShip(dot),
          trail = new RivalTrail(46, 1.1),
          paint = ghostly(it.ship);
        trail.mesh.matrixAutoUpdate = false;
        root.add(it.ship, trail.mesh);
        for (const o of it.flames) o.scale.set(0.9, 0.9, 2.2);
        for (const o of it.halos) o.scale.setScalar(1.9);
        return {
          root,
          paint: { dye: (colour) => (paint.dye(colour), trail.dye(colour)), fade: paint.fade },
          stand: (run, past) => {
            const b = svrBody(run),
              at = svrScene([run.x / Q16 + (run.hx / Q16) * (b.hop / Q16), run.y / Q16 + (run.hy / Q16) * (b.hop / Q16), run.z / Q16 + (run.hz / Q16) * (b.hop / Q16)]);
            if (Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2]) > 1600) return null;
            const nose = v3(b.n).normalize(),
              roof = v3(b.u).normalize();
            it.ship.position.set(...at);
            it.ship.quaternion.setFromRotationMatrix(basis.makeBasis(new Vector3().crossVectors(roof, nose).normalize(), roof, nose));
            const on = run.engine && !run.holdT && !run.done;
            for (const o of [...it.flames, ...it.halos]) o.visible = on !== false && on !== 0;
            trail.set(past.map((r) => svrScene([r.x / Q16, r.y / Q16, r.z / Q16])), from);
            return [at[0], at[1] + 3.2, at[2]];
          },
        };
        // Under the course's strip.
      }, 4.5, 30);

    /* Dust streams along the course it is really on; two ribbons keep the path its wings have flown. */
    const R = stream(3),
      dust = Array.from({ length: DUST }, () => [R() * BOX, R() * BOX, R() * BOX] as const),
      dustAt = new BufferAttribute(new Float32Array(DUST * 6), 3),
      dustG = new BufferGeometry();
    dustAt.setUsage(DynamicDrawUsage);
    dustG.setAttribute("position", dustAt);
    const dustM = new LineBasicMaterial({
        color: "#CFC4FF",
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      }),
      dustL = new LineSegments(dustG, dustM);
    dustL.frustumCulled = false;
    scene.add(dustL); // design-lint-ignore: 3D game art
    const ribbons = [0, 1].map(() => {
      const g = new BufferGeometry(),
        at = new BufferAttribute(new Float32Array(TRAIL * 6), 3),
        hue = new BufferAttribute(new Float32Array(TRAIL * 6), 3),
        ix: number[] = [];
      at.setUsage(DynamicDrawUsage);
      hue.setUsage(DynamicDrawUsage);
      g.setAttribute("position", at);
      g.setAttribute("color", hue);
      for (let i = 0; i < TRAIL - 1; i++)
        ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
      g.setIndex(ix);
      const m = new Mesh(
        g,
        new MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          side: DoubleSide,
        }),
      );
      m.frustumCulled = false;
      scene.add(m);
      return { g, at, hue };
    });
    const spark = (map: Texture, add = true): Sprite => {
      const o = new Sprite(
        new SpriteMaterial({
          map,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: add ? AdditiveBlending : 1,
        }),
      );
      o.visible = false;
      scene.add(o);
      return o;
    };
    const blast = {
      smoke: [0, 1, 2, 3].map(() => spark(smoke, false)),
      fire: [0, 1, 2, 3, 4].map(() => spark(fire)),
      bits: Array.from({ length: 26 }, () => spark(dot)),
    };
    const kiss = Array.from({ length: 7 }, () => spark(dot));

    const m4 = new Matrix4(),
      basis = new Matrix4(),
      v3 = (p: readonly number[]): Vector3 => new Vector3(...svrScene(p));
    let lost = false;
    const view = (): SvrView => svrLiveView() ?? own;

    const draw = (
      state: Readonly<SvrState>,
      size: CanvasSize,
      ratio: number,
      now: number,
    ): void => {
      const V = view();
      V.size = size;
      const q = svrSee(V, state as SvrState, now),
        { s, course: c } = q,
        key = `${s.svr}:${s.level}:${s.seed}`;
      if (key !== courseOf) {
        courseOf = key;
        lay(c);
      }
      const cam = svrCamera(q, size);
      host.setCamera(cam);
      const eye = v3(q.eye),
        shipAt = v3(q.p),
        f = v3(q.ahead).normalize(),
        up = v3(q.up).normalize(),
        right = v3(q.right).normalize();
      heaven.position.copy(eye);
      sun.position
        .copy(shipAt)
        .addScaledVector(up, 30)
        .addScaledVector(right, -22)
        .addScaledVector(f, -14);
      sun.target.position.copy(shipAt);
      sun.target.updateMatrixWorld();

      /* Rocks in sight. */
      const tanY = Math.tan((q.fov * Math.PI) / 360) * 1.06,
        tanX = (tanY * size.width) / size.height,
        n = cuts.map(() => 0);
      const ex = q.eye[0],
        ey = q.eye[1],
        ez = q.eye[2],
        look = [q.look[0] - ex, q.look[1] - ey, q.look[2] - ez] as const,
        ll = Math.hypot(...look),
        F = look.map((e) => e / ll),
        Rr = q.right,
        U = [
          F[1]! * Rr[2] - F[2]! * Rr[1],
          F[2]! * Rr[0] - F[0]! * Rr[2],
          F[0]! * Rr[1] - F[1]! * Rr[0],
        ];
      const sideX = Math.hypot(1, tanX) * 1.1,
        sideY = Math.hypot(1, tanY);
      for (const k of c.rocks) {
        const x = k.x / 256 - ex,
          y = k.y / 256 - ey,
          z = k.z / 256 - ez,
          r = k.r / 256,
          d = x * F[0]! + y * F[1]! + z * F[2]!;
        if (d < -r || d > 660 + r) continue;
        if (
          Math.abs(x * Rr[0] + y * Rr[1] + z * Rr[2]) > Math.max(0, d) * tanX + r * sideX + 1 ||
          Math.abs(x * U[0]! + y * U[1]! + z * U[2]!) > Math.max(0, d) * tanY + r * sideY + 1
        )
          continue;
        const big = r / Math.max(1, Math.hypot(x, y, z));
        if (big < 0.0022) continue;
        let i = cuts.findIndex((e) => big >= e.from);
        while (i < cuts.length && n[i]! >= cuts[i]!.room) i++;
        if (i >= cuts.length) continue;
        m4.makeScale(r, r, r).setPosition(-k.x / 256, k.y / 256, k.z / 256);
        cuts[i]!.m.setMatrixAt(n[i]!, m4);
        cuts[i]!.iron.setXYZ(n[i]!, k.iron, k.cut, k.turn);
        const how = s.svr >= 7 ? V.read.rocks.get(k.group) : undefined;
        cuts[i]!.how.setXY(n[i]!, how?.show ?? 1, how?.red ?? 0);
        n[i] = n[i]! + 1;
      }
      cuts.forEach((e, i) => {
        e.m.count = n[i]!;
        e.m.visible = n[i]! > 0;
        e.m.instanceMatrix.clearUpdateRanges();
        e.m.instanceMatrix.addUpdateRange(0, n[i]! * 16);
        e.m.instanceMatrix.needsUpdate = true;
        e.iron.clearUpdateRanges();
        e.iron.addUpdateRange(0, n[i]! * 3);
        e.iron.needsUpdate = true;
        e.how.clearUpdateRanges();
        e.how.addUpdateRange(0, n[i]! * 2);
        e.how.needsUpdate = true;
      });
      rockMat.uniforms["near"]!.value = eye.distanceTo(shipAt);
      (rockMat.uniforms["key"]!.value as Vector3)
        .copy(up)
        .multiplyScalar(0.72)
        .addScaledVector(right, -0.5)
        .addScaledVector(f, -0.48)
        .normalize();

      /* The ship. */
      ship.position.copy(shipAt);
      const nose = v3(q.n),
        roof = v3(q.u);
      basis.makeBasis(new Vector3().crossVectors(roof, nose).normalize(), roof, nose);
      ship.quaternion.setFromRotationMatrix(basis);
      if (s.holdT) {
        // off the rock it tumbles, slower and slower, and comes round level
        const w = q.down * q.down * (3 - 2 * q.down),
          a = q.hitAge;
        ship.rotateY(5.2 * (1 - Math.exp(-1.6 * a)) * w);
        ship.rotateX(6.4 * (1 - Math.exp(-1.6 * a)) * w);
        ship.rotateZ(3.6 * a * w);
      }
      ship.visible = !(s.holdT > 0 && q.hitAge < 0.05);
      ghost.see((o, g) => {
        o.position.copy(v3([g.gx / 256, g.gy / 256, (g.gz ?? 0) / 256]));
        const way = v3(g.vel ?? [0, 0, 0]);
        if (way.length() > 256) {
          const on = way.normalize(), side = new Vector3().crossVectors(roof, on).normalize();
          basis.makeBasis(side, new Vector3().crossVectors(on, side), on);
          o.quaternion.setFromRotationMatrix(basis);
        }
        return s.done || s.tick >= SVR_RUN_TICKS ? 0 : clamp((o.position.distanceTo(shipAt) - 2) / 6);
      });
      const beat = 0.94 + 0.06 * Math.sin(now * 0.09),
        long = q.flame * (2.5 + 4 * q.boost + 1.9 * q.burn) * beat,
        fat = 0.9 + 0.35 * q.boost + 0.2 * q.burn;
      flames.forEach((o) => {
        o.visible = q.flame > 0.02;
        o.scale.set(fat, fat, Math.max(0.01, long));
      });
      cores.forEach((o) =>
        (o.material as MeshBasicMaterial).color.setRGB(
          mix(0.05, 1, q.flame),
          mix(0.13, 1, q.flame),
          mix(0.3, 1, q.flame),
        ),
      );
      halos.forEach((o) => {
        o.visible = q.flame > 0.02;
        o.scale.setScalar((1.9 + 1.9 * q.boost + 1.1 * q.burn) * q.flame);
      });

      [from[0], from[1], from[2]] = [eye.x, eye.y, eye.z];
      players.pose(from, [shipAt.x, shipAt.y, shipAt.z]);

      /* Dust and trails. */
      const long2 = clamp(q.v, 6, 130) * (0.022 + 0.02 * q.boost),
        dv = [q.c[0] * long2, q.c[1] * long2, q.c[2] * long2],
        mid = [q.eye[0] + F[0]! * 46, q.eye[1] + F[1]! * 46, q.eye[2] + F[2]! * 46],
        wrap = (e: number, m: number): number =>
          m + ((((e - m) % BOX) + BOX * 1.5) % BOX) - BOX / 2;
      dust.forEach((e, i) => {
        const x = wrap(e[0], mid[0]!),
          y = wrap(e[1], mid[1]!),
          z = wrap(e[2], mid[2]!);
        dustAt.setXYZ(i * 2, -x, y, z);
        dustAt.setXYZ(i * 2 + 1, -(x - dv[0]!), y - dv[1]!, z - dv[2]!);
      });
      dustAt.needsUpdate = true;
      dustM.opacity = 0.3 + 0.35 * q.boost + 0.12 * clamp((q.v - 40) / 60);
      ribbons.forEach((b, side) => {
        const T = V.trail,
          m = T.length;
        for (let i = 0; i < TRAIL; i++) {
          const e = T[clamp(m - TRAIL + i, 0, Math.max(0, m - 1))],
            age = e ? q.at - e.t : 99,
            p = e ? (side ? e.r : e.l) : q.p,
            a = e
              ? clamp(1 - age / 44) *
                (age < 0 ? 0 : 1) *
                (0.35 + 0.65 * e.on) *
                (T.length < 2 ? 0 : 1)
              : 0,
            w = 0.05 + 0.07 * a,
            h = e && age >= 0 ? p : side ? (T.at(-1)?.r ?? q.p) : (T.at(-1)?.l ?? q.p);
          b.at.setXYZ(i * 2, -(h[0] + q.up[0] * w), h[1] + q.up[1] * w, h[2] + q.up[2] * w);
          b.at.setXYZ(i * 2 + 1, -(h[0] - q.up[0] * w), h[1] - q.up[1] * w, h[2] - q.up[2] * w);
          for (const o of [0, 1])
            b.hue.setXYZ(
              i * 2 + o,
              a * mix(0.5, 1, q.boost) * 0.8,
              a * 0.72,
              a * mix(1, 0.6, q.boost),
            );
        }
        b.at.needsUpdate = true;
        b.hue.needsUpdate = true;
      });

      /* A hit: fire, smoke and sparks where it happened. A close pass: light between the rock's skin and the hull. */
      const a = q.hitAge,
        at = [s.kx / 65536, s.ky / 65536, s.kz / 65536],
        hit = v3(at),
        put = (o: Sprite, x: number, y: number, k: number, alpha: number, spin = 0): void => {
          o.visible = alpha > 0.01;
          if (!o.visible) return;
          o.position
            .copy(hit)
            .addScaledVector(right, x)
            .addScaledVector(up, y)
            .addScaledVector(f, -3);
          o.scale.setScalar(k);
          (o.material as SpriteMaterial).opacity = alpha;
          (o.material as SpriteMaterial).rotation = spin;
        };
      blast.fire.forEach((o, i) =>
        put(
          o,
          Math.sin(i * 2.4) * 2.6 * a,
          Math.cos(i * 2.4) * 2.6 * a,
          5 + 12 * a,
          a < 0.7 ? clamp(1 - a / 0.7) : 0,
          i * 1.3 + a,
        ),
      );
      blast.smoke.forEach((o, i) =>
        put(
          o,
          Math.sin(i * 1.9 + a) * 3,
          1.5 + i * 0.8 + a * 2,
          5 + a * 6,
          a < 1.3 ? 0.55 * clamp((1.3 - a) / 1.1) : 0,
          i + a * 0.6,
        ),
      );
      blast.bits.forEach((o, i) => {
        const g = i * 2.4,
          r = 2 + ((i * 0.618) % 1) * 20 * Math.sqrt(a);
        put(o, Math.cos(g) * r, Math.sin(g) * r, 0.6, a < 0.9 ? 1 - a / 0.9 : 0);
      });
      let best = 6,
        skinAt: [number, number, number] | null = null;
      if (!s.holdT && q.v > 25)
        for (const k of c.rocks) {
          const x = q.p[0] - k.x / 256,
            y = q.p[1] - k.y / 256,
            z = q.p[2] - k.z / 256,
            r = k.r / 256;
          if (Math.abs(x) > r + 8 || Math.abs(y) > r + 8 || Math.abs(z) > r + 8) continue;
          const l = Math.hypot(x, y, z),
            g = l - r - 1.6;
          if (g < best) {
            best = g;
            skinAt = [k.x / 256 + (x / l) * r, k.y / 256 + (y / l) * r, k.z / 256 + (z / l) * r];
          }
        }
      kiss.forEach((o, i) => {
        o.visible = !!skinAt && best < 5;
        if (!skinAt || !o.visible) return;
        const t = i / 9,
          w = clamp((5 - best) / 4);
        o.position.copy(
          v3([mix(skinAt[0], q.p[0], t), mix(skinAt[1], q.p[1], t), mix(skinAt[2], q.p[2], t)]),
        );
        o.scale.setScalar(0.5 + w * 0.8);
        (o.material as SpriteMaterial).opacity = w * 0.65;
        (o.material as SpriteMaterial).color.setRGB(0.6, 0.95, 1);
      });

      const pulse = 1 + 0.02 * Math.sin(now * 0.004);
      ring?.scale.set(pulse, pulse, 1);
      host.render(size.width, size.height, ratio);
      players.names(cam, ratio);
    };
    draw(first, { width: canvas.clientWidth || 390, height: canvas.clientHeight || 792 }, 1, 0);
    if (!(await host.compile(3000)) && host.lost) {
      host.dispose();
      return null;
    }
    return {
      draw: (state, size, ratio, now) => {
        if (!lost) draw(state, size, ratio, now);
      },
      overlay: (ctx, _state, size) => drawSvrOverlay(ctx, view(), size, host.renderer?.domElement),
      dispose() {
        lost = true;
        players.dispose();
        for (const o of [sun]) o.dispose();
        host.dispose();
        dot.dispose();
      },
    };
  },
};

/** Round lights with a least and a greatest size on the screen (CSS px), fading out by `far` metres (0: never). */
function pointMaterial(map: Texture, far: number, least: number, most: number): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexColors: true,
    uniforms: { map: { value: map }, far: { value: far } },
    vertexShader: `uniform float far; varying vec3 vC; varying float vA; void main() { vec4 e = modelViewMatrix * vec4(position, 1.0); float d = -e.z; vC = color; vA = far > 0.0 ? (1.0 - smoothstep(far * 0.35, far, d)) * smoothstep(4.0, 16.0, d) : 1.0; gl_PointSize = clamp(700.0 / max(1.0, d), ${least.toFixed(1)}, ${most.toFixed(1)}); gl_Position = projectionMatrix * e; }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vC; varying float vA; void main() { gl_FragColor = vec4(vC * texture2D(map, gl_PointCoord).a * vA, 1.0); }`,
  });
}
