/**
 * All-Rounder's stadium (docs/arcade-standard/allrounder.md "The picture"; display only): the December drawings' bowl, built from code.
 * Two decks of people, light ribbons, a glass roof with a crown of lamps, the blue oval and its turf, and the big screen.
 * Ground is the drawings' own: x right, y up the home straight, z up (three.js: x, z, -y).
 */
import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Points, PointsMaterial, Quaternion, RepeatWrapping, ShaderChunk, type Material, type Scene, ShaderMaterial, type Texture, Vector3,
} from "three";
import { LANE, LINE_Y } from "@/lib/arcade/allrounder.picture";
import { canvasTex, clamp, fbm, glow, lit, merge, mesh, noise2, rng } from "./nightKit";

const CX = -33;
const HS = 40;
const R0 = 46;
export const FONT = "Archivo, system-ui, sans-serif";
export const C = {
  track: "#1242c6", grass: "#0b4f38", mown: "#0f5f43", white: "#f2f6ff", navy: "#0b1230", deep: "#0a1130", steel: "#8f9bb3", dark: "#0c1122", gold: "#FFC04A", cyan: "#22E4FF", sand: "#d9a24a", red: "#ff4040", // design-lint-ignore: 3D game art
} as const;
/** A place on the ground or over it, in three's own axes. */
export const at = (x: number, y: number, z = 0): [number, number, number] => [x, z, -y];

/** The bowl's line `out` metres from its front rail, `n` points round: place, and the way out. */
interface Ring {
  x: number;
  y: number;
  ox: number;
  oy: number;
  s: number;
}
const BENDS = 30;
function ring(out: number): Ring[] {
  const r = R0 + out;
  const list: Ring[] = [];
  let s = 0;
  const add = (x: number, y: number, ox: number, oy: number) => {
    const p = list[list.length - 1];
    if (p) s += Math.hypot(x - p.x, y - p.y);
    list.push({ x, y, ox, oy, s });
  };
  for (let i = 0; i <= 8; i++) add(CX + r, -HS + (2 * HS * i) / 8, 1, 0);
  for (let i = 1; i <= BENDS; i++) add(CX + r * Math.cos((Math.PI * i) / BENDS), HS + r * Math.sin((Math.PI * i) / BENDS), Math.cos((Math.PI * i) / BENDS), Math.sin((Math.PI * i) / BENDS));
  for (let i = 1; i <= 8; i++) add(CX - r, HS - (2 * HS * i) / 8, -1, 0);
  for (let i = 1; i <= BENDS; i++) add(CX - r * Math.cos((Math.PI * i) / BENDS), -HS - r * Math.sin((Math.PI * i) / BENDS), -Math.cos((Math.PI * i) / BENDS), -Math.sin((Math.PI * i) / BENDS));
  return list;
}
/** A cross-section [(out, up, brightness, v)] taken all the way round; `rep` metres to a picture. Lit from inside. */
function loft(prof: readonly (readonly [number, number, number?, number?])[], rep: number): BufferGeometry {
  const P: number[] = [], U: number[] = [], K: number[] = [], I: number[] = [];
  const base = ring(0);
  const rows = prof.map(([d]) => ring(d));
  const whole = base[base.length - 1]!.s;
  const turns = Math.max(1, Math.round(whole / rep));
  prof.forEach(([, z, k = 1, v], j) => {
    rows[j]!.forEach((p, i) => {
      P.push(p.x, z, -p.y);
      U.push((-base[i]!.s / whole) * turns, v ?? j / (prof.length - 1));
      K.push(k, k, k);
    });
  });
  const n = base.length;
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    I.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new Float32BufferAttribute(U, 2));
  g.setAttribute("color", new Float32BufferAttribute(K, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** A flat shape on the ground from corner points, a little over it. */
export function flat(pts: readonly (readonly [number, number])[], z: number, uv?: readonly (readonly [number, number])[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pts.flatMap(([x, y]) => at(x, y, z)), 3));
  g.setAttribute("normal", new Float32BufferAttribute(pts.flatMap(() => [0, 1, 0]), 3));
  g.setAttribute("uv", new Float32BufferAttribute((uv ?? pts.map(([x, y]) => [x / 4, y / 4] as const)).flatMap((q) => [...q]), 2));
  const I: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) I.push(0, i, i + 1);
  g.setIndex(I);
  return g;
}
/** A strip of paint from a to b, `w` wide. */
export function stripe(a: readonly [number, number], b: readonly [number, number], w: number, z = 0.02): BufferGeometry {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (-(b[1] - a[1]) / d) * (w / 2), ny = ((b[0] - a[0]) / d) * (w / 2);
  return flat([[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]], z, [[0, 0], [1, 0], [1, 1], [0, 1]]);
}
/** A circle's line on the ground (`a0`..`a1` radians), `w` wide. */
export function curve(c: readonly [number, number], r: number, w: number, a0 = 0, a1 = Math.PI * 2, n = 72, z = 0.02): BufferGeometry {
  const P: number[] = [], U: number[] = [], N: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
    const a = a0 + ((a1 - a0) * i) / n, q = r + (s * w) / 2;
    P.push(...at(c[0] + q * Math.cos(a), c[1] + q * Math.sin(a), z));
    U.push(i / n, (s + 1) / 2);
    N.push(0, 1, 0);
  }
  for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
export const disc = (c: readonly [number, number], r: number, z: number, n = 48, a0 = 0, a1 = Math.PI * 2): BufferGeometry =>
  flat(Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos(a0 + ((a1 - a0) * i) / n), c[1] + r * Math.sin(a0 + ((a1 - a0) * i) / n)] as const), z);

/* ------------------------------------ Painted things ------------------------------------ */
type G = CanvasRenderingContext2D;
export function word(g: G, text: string, x: number, y: number, size: number, colour: string, weight = 900, align: CanvasTextAlign = "center"): void {
  g.font = `${weight} ${size}px ${FONT}`;
  if ("fontStretch" in g) (g as unknown as { fontStretch: string }).fontStretch = "expanded";
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = colour;
  g.fillText(text, x, y);
}
const BOLT = [[0.1, 0.5], [-0.28, -0.06], [-0.05, -0.06], [-0.16, -0.5], [0.28, 0.1], [0.05, 0.1], [0.26, 0.5]] as const;
function bolt(g: G, x: number, y: number, s: number, colour: string): void {
  g.fillStyle = colour;
  g.beginPath();
  for (const [a, b] of BOLT) g.lineTo(x + a * s, y - b * s);
  g.fill();
}
/** The light ribbon round the front of each deck. */
function ribbonTex(): Texture {
  return canvasTex(1024, 64, (g, w, h) => {
    g.fillStyle = "#07154a"; // design-lint-ignore: 3D game art
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.cyan;
    g.fillRect(0, 0, w, 4);
    g.fillRect(0, h - 5, w, 5);
    for (let x = 0; x < w; x += 512) {
      word(g, "JOULZ", x + 138, h / 2 + 2, 44, "#f2f7ff"); // design-lint-ignore: 3D game art
      bolt(g, x + 256, h / 2, 46, C.gold);
      g.fillStyle = "#2f7dff"; // design-lint-ignore: 3D game art
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        const a = x + 318 + 32 * i;
        g.moveTo(a + 14, 14);
        g.lineTo(a + 32, 14);
        g.lineTo(a + 18, h - 14);
        g.lineTo(a, h - 14);
        g.fill();
      }
    }
  }, { repeat: [1, 1] });
}
/** Rows of people, near row last; the picture meets itself at both ends. */
const SEATS = 26;
const ROWS = 8;
function crowdTex(): Texture {
  const t = canvasTex(1024, 512, (g, w, h) => {
    const r = rng(4);
    const cloth = ["#2a3c92", "#3350b4", "#f2f5ff", "#ffbe40", "#1a92c4", "#d03a4a", "#2a2f45", "#4d5b8e", "#e4e7f2", "#d8742a"]; // design-lint-ignore: 3D game art (crowd)
    const skin = ["#efbf9c", "#c98c68", "#8a5a3c", "#5f3e2c", "#dca480"]; // design-lint-ignore: 3D game art (crowd)
    g.fillStyle = "#070b1a"; // design-lint-ignore: 3D game art (crowd)
    g.fillRect(0, 0, w, h);
    const dx = w / SEATS, dy = h / ROWS;
    const one = (x: number, y: number) => {
      // A third of them sit in the dark between the lamps.
      g.globalAlpha = r() < 0.36 ? 0.34 : 0.86 + r() * 0.14;
      const s = dy * (0.92 + r() * 0.16), c = cloth[Math.floor(r() * cloth.length)]!, k = skin[Math.floor(r() * skin.length)]!;
      const up = r() < 0.3, lift = r() * 5;
      for (const q of [x - w, x, x + w]) {
        g.fillStyle = k;
        if (up) for (const e of [-1, 1]) g.fillRect(q + e * 13 - 2.5, y - s * 1.28 - lift, 5, s * 0.62);
        g.fillStyle = c;
        g.beginPath();
        g.roundRect(q - 13, y - s * 0.82 - lift, 26, s * 1.1, 9);
        g.fill();
        g.fillStyle = k;
        g.beginPath();
        g.arc(q, y - s * 1.0 - lift, 8.6, 0, 7);
        g.fill();
        g.fillStyle = "rgba(4,7,18,.55)"; // design-lint-ignore: 3D game art (crowd)
        g.fillRect(q - 15, y - s * 0.1 - lift, 30, s * 0.4);
      }
    };
    g.globalAlpha = 1;
    // Twice over, so the row at the top of the picture stands behind the one at its foot.
    for (let j = -1; j <= ROWS; j++) {
      const q = rng(((j + ROWS) % ROWS) * 91 + 7);
      for (let i = 0; i < SEATS; i++) if (q() > 0.06) one((i + 0.5 + (j & 1) * 0.5 + (q() - 0.5) * 0.24) * dx, (j + 1) * dy + 6);
    }
  }, { repeat: [1, 1] });
  t.anisotropy = 8;
  return t;
}
const grainTex = (seed: number, lo: number, hi: number, size = 256): Texture => {
  const n = noise2(seed), r = rng(seed);
  return canvasTex(size, size, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = clamp(lo + (hi - lo) * (0.45 * fbm(n, x / 42, y / 42, 3) + 0.55 * r()), 0, 1) * 255;
      const i = (y * w + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = v;
      im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { repeat: [1, 1] });
};

export interface Stadium {
  root: Group;
  /** The blue of the track and the white of its lines, for each event's own ground. */
  blue: Material;
  paint: Material;
  /** The screen's two lines. */
  board(a: string, b: string, on: boolean): void;
  /** How bright it all is (1 the meeting), how gold, and the seconds since the night began. */
  light(k: number, gold: number): void;
  /** How loud they are, 0 to 1. */
  cheer(k: number, t: number): void;
  dispose(): void;
}

export function stadium(scene: Scene, lite: boolean): Stadium {
  const root = new Group();
  scene.add(root);
  const dims: { m: MeshBasicMaterial; k: number }[] = [];
  const basic = (o: ConstructorParameters<typeof MeshBasicMaterial>[0], k = 1): MeshBasicMaterial => {
    const m = new MeshBasicMaterial({ fog: false, ...o });
    dims.push({ m, k });
    return m;
  };

  /* The people: their own light, falling off up each deck. */
  const row = (i: number) => i / ROWS;
  const people = crowdTex();
  const lo = [...Array(18)].map((_, i) => [0.85 + 0.86 * i, 1.3 + 0.52 * i, 0.52 - 0.27 * (i / 17) ** 1.1, row(i)] as const);
  const hi = [...Array(19)].map((_, i) => [17.9 + 0.84 * i, 13.1 + 0.64 * i, 0.34 - 0.22 * (i / 18), row(i)] as const);
  const crowdMat = basic({ map: people, vertexColors: true }, 1.25);
  const seats = merge2([loft(lo, 16), loft(hi, 16)]);
  root.add(still(new Mesh(seats, crowdMat)));
  // What they sit in: the rail's wall, the gap under the upper deck, the back of the bowl.
  const wall = merge2([
    loft([[0, 0, 0.5], [0, 1.3, 0.5], [0.85, 1.3, 0.4]], 20), loft([[15.45, 10.1, 0.3], [16.2, 11, 0.2], [17, 11, 0.9], [17, 11.7, 0.9], [15.6, 11.6, 0.35], [15.6, 12.9, 0.35], [17.9, 13.1, 0.3]], 20), loft([[33.1, 24.6, 0.2], [33.8, 26, 0.18], [33.8, 36, 0.1]], 20),
  ]);
  root.add(still(new Mesh(wall, basic({ color: "#1b2547", vertexColors: true, side: DoubleSide })))); // design-lint-ignore: 3D game art
  const rb = ribbonTex();
  root.add(still(new Mesh(merge2([loft([[-0.06, 0.12], [-0.06, 1.22]], 17), loft([[15.5, 11.75], [15.5, 12.85]], 17)]), basic({ map: rb }, 1.35))));

  /* The roof and its lamps. */
  const glass = new Mesh(merge2([loft([[6, 33.4, 0.9], [34, 37.6, 0.25]], 30), loft([[5.7, 32.8, 1.7], [5.7, 33.9, 1.7]], 30)]), basic({ color: "#1c2c5c", vertexColors: true, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false })); // design-lint-ignore: 3D game art
  root.add(still(glass));
  const posts: [number, number, number, number][] = [];
  {
    const r = ring(5.4);
    const all = r[r.length - 1]!.s;
    for (let i = 0; i < 30; i++) {
      const s = (all * (i + 0.5)) / 30;
      const j = Math.max(1, r.findIndex((p) => p.s >= s));
      const a = r[j - 1]!, b = r[j]!, f = (s - a.s) / (b.s - a.s);
      posts.push([a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.ox + (b.ox - a.ox) * f, a.oy + (b.oy - a.oy) * f]);
    }
  }
  const lampTex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, "#fff"); // design-lint-ignore: 3D game art (floodlights)
    r.addColorStop(0.72, "#f4f8ff"); // design-lint-ignore: 3D game art (floodlights)
    r.addColorStop(0.86, "#8ea6d8"); // design-lint-ignore: 3D game art (floodlights)
    r.addColorStop(1, "#151c30"); // design-lint-ignore: 3D game art (floodlights)
    g.fillStyle = "#101627"; // design-lint-ignore: 3D game art (floodlights)
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = r;
    g.beginPath();
    g.arc(32, 32, 29, 0, 7);
    g.fill();
  });
  lampTex.wrapS = lampTex.wrapT = RepeatWrapping;
  const face = new PlaneGeometry(5.4, 2.24);
  const uv = face.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 2);
  const lampMat = basic({ map: lampTex }, 1.9);
  const lamps = new InstancedMesh(face, lampMat, 30);
  const M = new Matrix4(), Q = new Quaternion(), one = new Vector3(1, 1, 1);
  const spots: number[] = [], shafts: BufferGeometry[] = [];
  posts.forEach(([x, y, ox, oy], i) => {
    const from = new Vector3(...at(x, y, 35.4)), aim = new Vector3(...at(x - ox * 30, y - oy * 30, 22));
    Q.setFromRotationMatrix(new Matrix4().lookAt(aim, from, new Vector3(0, 1, 0)));
    lamps.setMatrixAt(i, M.compose(from, Q, one));
    spots.push(...from.addScaledVector(aim.clone().sub(from).normalize(), 0.5).toArray());
    if (i % 2 === 0) shafts.push(cone(new Vector3(...at(x, y, 35.4)), new Vector3(...at(CX + (x - CX) * 0.3, y * 0.3, 0)), 1.2, 9));
  });
  lamps.frustumCulled = false;
  root.add(lamps);
  const halo = glow("#ffffff", 1); // design-lint-ignore: 3D game art (floodlights)
  const bloomG = new BufferGeometry();
  bloomG.setAttribute("position", new Float32BufferAttribute(spots, 3));
  const bloomMat = new PointsMaterial({ map: halo.material.map, color: "#a9c6ff", size: 13, sizeAttenuation: true, transparent: true, opacity: 0.42, blending: AdditiveBlending, depthWrite: false, fog: false }); // design-lint-ignore: 3D game art (floodlights)
  const bloom = new Points(bloomG, bloomMat);
  bloom.frustumCulled = false;
  bloom.renderOrder = 5;
  root.add(bloom);
  const shaftMat = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { c: { value: new Color("#9fbcff") }, a: { value: 0.075 } }, // design-lint-ignore: 3D game art (floodlights)
    vertexShader: "varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
    fragmentShader: "uniform vec3 c; uniform float a; varying vec2 u; varying vec3 n,v; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),2.2); gl_FragColor=vec4(c*pow(u.y,2.)*e*a,1.); }",
  });
  const beams = new Mesh(merge(shafts), shaftMat);
  beams.frustumCulled = false;
  beams.renderOrder = 6;
  beams.visible = !lite;
  root.add(beams);

  /* The night over it. */
  const skyTex = canvasTex(4, 256, (g) => {
    const q = g.createLinearGradient(0, 0, 0, 256);
    for (const [s, c] of [[0, "#01020a"], [0.3, "#03071a"], [0.42, "#071236"], [0.5, "#0a1740"], [1, "#03050e"]] as const) q.addColorStop(s, c); // design-lint-ignore: 3D game art (sky)
    g.fillStyle = q;
    g.fillRect(0, 0, 4, 256);
  });
  const sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: { map: { value: skyTex }, k: { value: 1 }, inv: { value: new Matrix4() } },
    vertexShader: "varying vec3 d; void main(){ vec4 f=inverse(projectionMatrix)*vec4(position.xy,1.,1.); d=(inverse(viewMatrix)*vec4(f.xyz/f.w,0.)).xyz; gl_Position=vec4(position.xy,1.,1.); }",
    fragmentShader: "uniform sampler2D map; uniform float k; varying vec3 d; void main(){ float y=normalize(d).y; gl_FragColor=vec4(texture2D(map,vec2(.5,.5+y*.5)).rgb*k,1.); }",
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  root.add(sky);

  /* The ground. */
  const grain = grainTex(3, 0.84, 1.04), turf = grainTex(8, 0.62, 1.12);
  const standard = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial({ roughness: 0.62, metalness: 0, envMapIntensity: 0.35, ...o });
  /** The lamps that go with him light him and not the floor. */
  const ownLight = (m: MeshStandardMaterial): MeshStandardMaterial => {
    m.onBeforeCompile = (g) => void (g.fragmentShader = g.fragmentShader.replace("#include <lights_fragment_begin>", ShaderChunk.lights_fragment_begin.replace("#if ( NUM_POINT_LIGHTS > 0 )", "#if ( NUM_POINT_LIGHTS > 90 )")));
    m.customProgramCacheKey = () => "meeting-ground";
    return m;
  };
  const trackMat = ownLight(standard({ color: C.track, map: grain, roughness: 0.6 }));
  const turfMat = ownLight(standard({ color: C.grass, map: turf, roughness: 0.95, envMapIntensity: 0.25 }));
  const mownMat = ownLight(standard({ color: C.mown, map: turf, roughness: 0.95, envMapIntensity: 0.25 }));
  const under = mesh(flat([[CX - 110, -130], [CX + 110, -130], [CX + 110, 130], [CX - 110, 130]], -0.05), lit("#0a0f1e"), undefined); // design-lint-ignore: 3D game art
  root.add(under);
  const oval = loft([[-13, 0], [-0.1, 0]], 4);
  planar(oval);
  root.add(ground(new Mesh(oval, trackMat)));
  const inner = ring(-13);
  root.add(ground(new Mesh(flat(inner.slice(0, -1).map((p) => [p.x, p.y] as const), 0.004), turfMat)));
  const mown: BufferGeometry[] = [];
  const half = (y: number) => Math.sqrt(Math.max(0, (R0 - 13.2) ** 2 - Math.max(0, Math.abs(y) - HS) ** 2));
  for (let j = -12; j <= 12; j += 2) {
    const Y = Array.from({ length: 7 }, (_, i) => clamp(j * 6 - 3 + i, -72.6, 72.6));
    mown.push(flat([...Y.map((y) => [CX + half(y), y] as const), ...[...Y].reverse().map((y) => [CX - half(y), y] as const)], 0.008));
  }
  root.add(ground(new Mesh(merge(mown), mownMat)));
  const paint = new MeshStandardMaterial({ color: C.white, roughness: 0.55, emissive: C.white, emissiveIntensity: 0.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const lines: BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) lines.push(loft([[-13 + LANE * i - 0.035, 0.014], [-13 + LANE * i + 0.035, 0.014]], 4));
  lines.push(stripe([0, LINE_Y], [8 * LANE, LINE_Y], 0.1), stripe([0, -60], [8 * LANE, -60], 0.1));
  root.add(ground(new Mesh(merge(lines.map(plain)), paint)));
  /* The finish arch. */
  const arch = new Group();
  const archTex = canvasTex(1024, 96, (g, w, h) => {
    g.fillStyle = "#06102f"; // design-lint-ignore: 3D game art
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.cyan;
    g.fillRect(0, h - 8, w, 8);
    word(g, "FINISH", w / 2, h / 2, 62, "#ffffff"); // design-lint-ignore: 3D game art
  });
  const beamAt = LINE_Y + 0.05;
  const top = new Mesh(new PlaneGeometry(11, 0.95), basic({ map: archTex }, 1.3));
  top.position.set(...at(4.88, beamAt, 5.1));
  const behind = top.clone();
  behind.position.z -= 0.02;
  behind.rotation.y = Math.PI;
  arch.add(top, behind);
  const legs = lit(C.cyan, 0.85);
  for (const x of [-0.5, 10.26]) for (const dx of [0, 0.22]) {
    const l = new Mesh(new PlaneGeometry(dx ? 0.2 : 0.16, 4.7), dx ? basic({ color: "#0b1838", side: DoubleSide }) : legs); // design-lint-ignore: 3D game art
    l.position.set(...at(x + (x < 0 ? -dx : dx), beamAt, 2.35));
    arch.add(l);
  }
  root.add(arch);

  /* The big screen. */
  const canvas = canvasTex(512, 288, () => undefined);
  let said = "";
  const board = (a: string, b: string, on: boolean): void => {
    screen.visible = on;
    const key = `${a}|${b}`;
    if (key === said) return;
    said = key;
    const g = (canvas.image as HTMLCanvasElement).getContext("2d");
    if (!g) return;
    const q = g.createLinearGradient(0, 0, 0, 288);
    q.addColorStop(0, "#1b2f86"); // design-lint-ignore: 3D game art (the screen)
    q.addColorStop(0.45, "#0d1a58"); // design-lint-ignore: 3D game art (the screen)
    q.addColorStop(1, "#0a1344"); // design-lint-ignore: 3D game art (the screen)
    g.fillStyle = q;
    g.fillRect(0, 0, 512, 288);
    g.strokeStyle = C.cyan;
    g.lineWidth = 7;
    g.strokeRect(3, 3, 506, 282);
    word(g, a, 256, 92, a.length > 9 ? 46 : 54, "#dfe9ff", 800); // design-lint-ignore: 3D game art (the screen)
    word(g, b, 256, 184, b.length > 9 ? 46 : 74, C.gold, 900);
    canvas.needsUpdate = true;
  };
  const screen = new Group();
  const faceOf = new Mesh(new PlaneGeometry(12.4, 7), basic({ map: canvas }, 1.25));
  screen.add(faceOf);
  for (const x of [-4, 4]) {
    const l = new Mesh(new PlaneGeometry(0.34, 6), basic({ color: "#22305c" })); // design-lint-ignore: 3D game art
    l.position.set(x, -6.4, -0.05);
    screen.add(l);
  }
  screen.position.set(...at(-16, 62, 9));
  screen.rotation.y = 0.06;
  root.add(screen);

  /* A scatter of phones in the seats. */
  const sparkN = lite ? 0 : 140;
  const flash = new Points(new BufferGeometry(), new PointsMaterial({ map: halo.material.map, color: "#ffffff", size: 0.9, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, fog: false })); // design-lint-ignore: 3D game art
  const r = rng(9);
  const spark = new Float32BufferAttribute(new Float32Array(sparkN * 3), 3);
  spark.setUsage(DynamicDrawUsage);
  flash.geometry.setAttribute("position", spark);
  flash.frustumCulled = false;
  flash.visible = sparkN > 0;
  root.add(flash);
  const lines0 = lo.map(([d]) => ring(d));
  const lines1 = hi.map(([d]) => ring(d));
  const place = (i: number): void => {
    const up = r() < 0.45, k = Math.floor(r() * (up ? 18 : 17)), list = (up ? lines1 : lines0)[k]!, j = Math.floor(r() * (list.length - 1)), f = r(), a = list[j]!, b = list[j + 1]!;
    spark.setXYZ(i, a.x + (b.x - a.x) * f, (up ? hi : lo)[k]![1] + 0.9, -(a.y + (b.y - a.y) * f));
  };
  for (let i = 0; i < sparkN; i++) place(i);
  let beat = -1;

  const gold = new Color("#ffb648"), plainC = new Color("#ffffff"), q = new Color(); // design-lint-ignore: 3D game art
  const own = dims.map(({ m }) => m.color.clone());
  return {
    root,
    blue: trackMat,
    paint,
    board,
    light(k, g) {
      q.copy(plainC).lerp(gold, g * 0.55);
      dims.forEach(({ m, k: kk }, i) => m.color.copy(own[i]!).multiply(q).multiplyScalar(kk * k));
      (shaftMat.uniforms["a"]!.value as number) = 0.075 * k;
      (shaftMat.uniforms["c"]!.value as Color).set("#9fbcff").lerp(gold, g); // design-lint-ignore: 3D game art
      bloomMat.opacity = 0.42 * Math.min(1, k);
      bloomMat.color.set("#a9c6ff").lerp(gold, g * 0.7); // design-lint-ignore: 3D game art
      (sky.material.uniforms["k"]!.value as number) = 0.35 + 0.65 * Math.min(1, k);
    },
    cheer(k, t) {
      const b = Math.floor(t * 9);
      if (b === beat || !sparkN) return;
      beat = b;
      for (let i = 0; i < 4 + k * 26; i++) place(Math.floor(r() * sparkN));
      spark.needsUpdate = true;
      flash.material.opacity = 0.35 + 0.5 * k;
    },
    dispose() {
      halo.material.dispose();
    },
  };
}

/* ---------------------------------- Small helpers ---------------------------------- */
function still<T extends Mesh>(m: T): T {
  m.frustumCulled = false;
  return m;
}
export function ground<T extends Mesh>(m: T): T {
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}
/** Only what `merge` keeps. */
export function plain(g: BufferGeometry): BufferGeometry {
  g.deleteAttribute("color");
  return g;
}
/** Uvs by place on the ground, four metres to a picture. */
function planar(g: BufferGeometry): void {
  const p = g.getAttribute("position"), u = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 4, p.getZ(i) / 4);
}
/** `merge` with colours and uvs both. */
function merge2(gs: readonly BufferGeometry[]): BufferGeometry {
  const g = new BufferGeometry();
  const I: number[] = [];
  let n = 0;
  const out = { position: [] as number[], uv: [] as number[], color: [] as number[] };
  for (const x of gs) {
    for (const k of ["position", "uv", "color"] as const) for (const v of x.getAttribute(k).array) out[k].push(v);
    for (const i of x.index!.array) I.push(i + n);
    n += x.getAttribute("position").count;
    x.dispose();
  }
  g.setAttribute("position", new Float32BufferAttribute(out.position, 3));
  g.setAttribute("uv", new Float32BufferAttribute(out.uv, 2));
  g.setAttribute("color", new Float32BufferAttribute(out.color, 3));
  g.setIndex(I);
  return g;
}
/** A shaft of lit air from a lamp to the ground (v 1 at the lamp). */
function cone(a: Vector3, b: Vector3, r0: number, r1: number): BufferGeometry {
  const P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [];
  const d = b.clone().sub(a).normalize(), s = new Vector3().crossVectors(d, new Vector3(0, 1, 0)).normalize(), t = new Vector3().crossVectors(d, s);
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const w = (i / n) * Math.PI * 2, o = s.clone().multiplyScalar(Math.cos(w)).addScaledVector(t, Math.sin(w));
    for (const [p, r, v] of [[a, r0, 1], [b, r1, 0]] as const) {
      P.push(p.x + o.x * r, p.y + o.y * r, p.z + o.z * r);
      N.push(o.x, o.y, o.z);
      U.push(i / n, v);
    }
  }
  for (let i = 0; i < n; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
