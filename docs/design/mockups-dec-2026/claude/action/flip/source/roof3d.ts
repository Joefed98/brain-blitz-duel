/**
 * Roofbound, the mockup's frame (Dec 2026): drawn by the repo's own three.js engine (createHost, projection.ts's
 * camera, the .glb loader) from the Blender models of cave.py and the Captain of captain-joulz/source. A picture, not
 * game code: nothing in src/ reads it.
 */
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight, DoubleSide, Fog, FrontSide, Group, HemisphereLight, IcosahedronGeometry, Matrix4,
  LinearFilter, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, MeshLambertMaterial, PlaneGeometry, PMREMGenerator, PointLight, RepeatWrapping, Sprite, SpriteMaterial,
  SRGBColorSpace, Vector3, type Material, type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createHost } from "@/lib/three/host";
import { loadProps, type PropSet } from "@/lib/three/loader";
import { cameraMatrices, type Vec3 } from "@/lib/three/projection";

const H = 2.8, LEN = 11;
export type Surf = "stone" | "crystal" | "rough" | "crumble" | "lava";
/** Floor, right wall, ceiling, left wall. */
export type Faces = [Surf, Surf, Surf, Surf];
export interface Shot {
  w: number; h: number; ratio: number;
  captain: string;
  /** Each stretch from the runner on: its four surfaces, and which sides its far gate blocks. */
  runs: { faces: Faces; blocked: number[] }[];
  /** The first gate's distance ahead of him. */
  first: number;
  camUp: number; camBack: number; pitch: number; centre: number; fov: number; roll: number; scale: number;
  streak: number;
}

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = false) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
const glowTex = () => canvasTex(256, 256, (x) => {
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.55)"); g.addColorStop(0.6, "rgba(255,255,255,.14)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
});

const SURF: Record<Exclude<Surf, "lava">, () => Material> = {
  stone: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
  crystal: () => new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5, emissive: new Color("#0A58F0"), emissiveIntensity: 0.34, flatShading: true }),
  rough: () => new MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  crumble: () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
};
/** The 2D master's own drawing, live: its three tones a material, a crisp shadow, a hard glint, a rim light (cel.py). */
const cel = (sh: string, ba: string, li: string, o: { rim?: number; glint?: number; hi?: number; two?: boolean; sky?: boolean } = {}) => {
  const m = new MeshLambertMaterial({ color: "#ffffff", side: o.two ? DoubleSide : FrontSide, toneMapped: false, fog: false });
  m.onBeforeCompile = (g) => {
    Object.assign(g.uniforms, { cS: { value: new Color(sh) }, cB: { value: new Color(ba) }, cL: { value: new Color(li) } });
    g.fragmentShader = "uniform vec3 cS, cB, cL;\n" + g.fragmentShader.replace("#include <opaque_fragment>", `
      vec3 L = normalize(vec3(-0.60, 0.66, 0.46)), V = normalize(vViewPosition);
      float d = dot(normal, L), s = 1.0;
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        DirectionalLightShadow q = directionalLightShadows[0];
        s = receiveShadow ? smoothstep(0.35, 0.65, getShadow(directionalShadowMap[0], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[0])) : 1.0;
      #endif
      float lit = smoothstep(0.10, 0.15, d) * s;
      vec3 c = mix(cS, cB, lit) * (0.86 + 0.18 * clamp(d, -0.4, 1.0) + 0.03 * normal.y);
      c = mix(c, cL, smoothstep(${(o.hi ?? 0.84).toFixed(2)}, ${((o.hi ?? 0.84) + 0.025).toFixed(3)}, d) * s * 0.9);
      ${o.sky ? "c = mix(c, vec3(0.10, 0.26, 0.72), smoothstep(-0.25, -0.75, normal.y) * 0.6);" : ""}
      float gl = dot(normal, normalize(L + V));
      c = mix(c, vec3(1.0), smoothstep(0.984, 0.990, gl) * s * ${(o.glint ?? 0).toFixed(2)});
      float rf = 1.0 - clamp(dot(V, normal), 0.0, 1.0);
      c = mix(c, vec3(0.55, 0.88, 1.0), smoothstep(0.66, 0.72, rf) * smoothstep(0.05, 0.35, normal.y * 0.7 + normal.x * 0.7) * ${(o.rim ?? 0.6).toFixed(2)});
      outgoingLight = c;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o);
  return m;
};
const CAP: Record<string, () => Material> = {
  navy: () => cel("#0D1840", "#1C3478", "#3259B4"),
  steel: () => cel("#1D3678", "#3560B8", "#6FA0EE", { glint: 0.6 }),
  shell: () => cel("#0D1840", "#1C3478", "#3A66C6", { glint: 0.95, hi: 0.86, sky: true }),
  gold: () => cel("#D07F12", "#FFBE2E", "#FFE58C", { glint: 0.8, rim: 0.4 }),
  cape: () => cel("#CF7510", "#FFB521", "#FFD560", { rim: 0, two: true, hi: 0.95 }),
  capein: () => cel("#93430A", "#C9690F", "#EC9422", { rim: 0, two: true, hi: 0.97 }),
  emblem: () => cel("#0F1B47", "#1C3580", "#2E54B4", { rim: 0, two: true, hi: 0.97 }),
  visor: () => new MeshBasicMaterial({ color: "#2BE4FF", toneMapped: false }),
  dark: () => cel("#0A1230", "#152350", "#2A3F7C"),
};
const PARTS: [string, string][] = [["suit", "navy"], ["captrim", "gold"], ["cap", "steel"], ["knee", "steel"], ["helmet", "shell"], ["earlight", "visor"], ["visor", "visor"], ["sole", "dark"], ["capebolt", "emblem"], ["capein", "capein"], ["cape", "cape"], ["collar", "cape"]];
const partMat = (n: string) => (n.startsWith("cape") || !n.startsWith("cap") ? PARTS.find(([p]) => n.startsWith(p) && !(p === "cap" && n.startsWith("cape")))?.[1] : n.startsWith("captrim") ? "gold" : "steel") ?? "gold";

function sideMatrix(side: number, z: number): Matrix4 {
  // side 0 floor, 1 right wall, 2 ceiling, 3 left wall
  return new Matrix4().makeRotationZ((side * Math.PI) / 2).multiply(new Matrix4().makeTranslation(0, -H, z));
}

export async function shoot(canvas: HTMLCanvasElement, s: Shot, base: string): Promise<void> {
  (window as unknown as { __DUELZ_3D_FULL__: boolean }).__DUELZ_3D_FULL__ = true;
  const host = createHost(canvas, () => {})!;
  const { scene, renderer } = host;
  const cave: PropSet = await loadProps(`${base}/cave.glb`);
  const cap: PropSet = await loadProps(`${base}/captain-${s.captain}.glb`);
  const glow = glowTex();
  const SKY = new Color("#D4F1FF");
  scene.background = SKY;
  scene.fog = new Fog(SKY, 26, 105);
  renderer.toneMappingExposure = 0.94;

  // Light: the engine's room environment for the glints, a sun-warm key from high behind his left shoulder, sky and ground.
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  scene.add(new HemisphereLight("#DCEBFF", "#8A80B4", 0.80));
  const key = new DirectionalLight("#FFF1D6", 2.45);
  key.position.set(-7, 13, 12);
  key.target.position.set(0, -1, -8);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 0.1, far: 90 });
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const up = new DirectionalLight("#FFF6E8", 1.75); // the light that comes back off the floor, so the ceiling reads
  up.position.set(3, -10, 6);
  scene.add(up);
  const mouth = new DirectionalLight("#E9FAFF", 0.9); // daylight from the cave mouth: an edge on everything
  mouth.position.set(0.5, 1.5, -20);
  scene.add(mouth);

  const mats = Object.fromEntries(Object.entries(SURF).map(([k, f]) => [k, f()])) as Record<Exclude<Surf, "lava">, Material>;
  const bedCol: Record<string, string> = { stone: "#2A2D55", crystal: "#072A8C", rough: "#6E5344", crumble: "#4B2208" };
  const put = (name: string, mat: Material, m: Matrix4, o: { cast?: boolean; get?: boolean } = {}): Mesh => {
    const p = cave.get(name);
    if (!p) throw new Error(`no ${name}`);
    const mesh = new Mesh(p.geometry, mat);
    mesh.applyMatrix4(m);
    mesh.castShadow = !!o.cast;
    mesh.receiveShadow = o.get !== false;
    scene.add(mesh);
    return mesh;
  };

  // Lava: a molten sheet, painted (dark orange body, bright veins), lit by itself.
  const lavaTex = canvasTex(1024, 2048, (x) => {
    x.fillStyle = "#FF4A0E"; x.fillRect(0, 0, 1024, 2048);
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 260; i++) {
      const a = r() * 1024, b = r() * 2048, q = 50 + r() * 170;
      const g = x.createRadialGradient(a, b, 0, a, b, q);
      const c = r() < 0.5 ? "255,168,40" : r() < 0.6 ? "255,222,120" : "210,30,10";
      g.addColorStop(0, `rgba(${c},.55)`); g.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = g; x.fillRect(a - q, b - q, 2 * q, 2 * q);
    }
  });
  const lavaMat = new MeshBasicMaterial({ map: lavaTex });
  const crustMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: "#FF3A08", emissiveIntensity: 0.12 });
  const gateMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: DoubleSide });
  const spikeMat = new MeshStandardMaterial({ color: "#E8D8D0", vertexColors: true, roughness: 0.5, envMapIntensity: 0.25, emissive: "#FF1E00", emissiveIntensity: 0.26, side: DoubleSide });
  const sillMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  const beamMat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide });
  const clusterMat = new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, emissive: "#0E58FF", emissiveIntensity: 0.28, flatShading: true });

  const stretch = (faces: Faces, z0: number, seed: number) => {
    faces.forEach((f, side) => {
      const m = sideMatrix(side, z0);
      const flip = (side + seed) % 2 ? new Matrix4().makeScale(1, 1, 1) : new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -LEN);
      const mm = m.clone().multiply(flip);
      if (f === "lava") {
        const pl = new Mesh(new PlaneGeometry(2 * H, LEN), lavaMat);
        pl.geometry.rotateX(-Math.PI / 2);
        pl.applyMatrix4(m.clone().multiply(new Matrix4().makeTranslation(0, -0.10, -LEN / 2)));
        scene.add(pl);
        put("crust", crustMat, mm.clone().multiply(new Matrix4().makeTranslation(0, -0.03, 0)));
        const l = new PointLight("#FF5A1E", 60, 12, 1.6);
        l.position.set(0, -H + 1.2, z0 - LEN / 2).applyMatrix4(new Matrix4().makeRotationZ((side * Math.PI) / 2));
        scene.add(l);
        const sp = new Sprite(new SpriteMaterial({ map: glow, color: "#FF5A1E", blending: AdditiveBlending, transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
        sp.scale.set(8.5, 3.2, 1);
        sp.position.set(0, -H + 0.35, z0 - 1.5).applyMatrix4(new Matrix4().makeRotationZ((side * Math.PI) / 2));
        scene.add(sp);
        return;
      }
      put(f, mats[f], mm);
      put("bed", new MeshStandardMaterial({ color: bedCol[f], roughness: 1 }), m);
    });
    for (let c = 0; c < 4; c++) put("beam", beamMat, new Matrix4().makeRotationZ((c * Math.PI) / 2).multiply(new Matrix4().makeTranslation(-H, -H, z0)));
  };

  let z = -s.first;
  const last = s.runs.length - 1;
  s.runs.forEach((r, i) => {
    stretch(r.faces, z + LEN, i);
    if (i === 0) stretch(r.faces, z + 2 * LEN, 1);
    const inMouth = i === last;
    put("gate", gateMat, new Matrix4().makeTranslation(0, 0, z), { cast: true });
    for (const b of r.blocked) {
      const m = sideMatrix(b, z);
      put("sill", sillMat, m, { cast: true });
      put("spikes", spikeMat, m, { cast: true });
      const sp = new Sprite(new SpriteMaterial({ map: glow, color: "#FF4418", blending: AdditiveBlending, transparent: true, opacity: 0.20, depthWrite: false }));
      sp.position.set(0, -H + 0.5, 0.75).applyMatrix4(new Matrix4().makeRotationZ((b * Math.PI) / 2));
      sp.position.z += z;
      sp.scale.set(b % 2 ? 2.6 : 6, b % 2 ? 6 : 2.6, 1);
      scene.add(sp);
    }
    z -= inMouth ? 0 : LEN;
  });
  stretch(["stone", "stone", "stone", "stone"], z, 0);
  // the cave mouth: open sky, its light blooming into the tunnel
  const sky = new Mesh(new PlaneGeometry(40, 40), new MeshBasicMaterial({ fog: false, toneMapped: false, map: canvasTex(64, 512, (x) => {
    const g = x.createLinearGradient(0, 200, 0, 312);
    g.addColorStop(0, "#4DB8FF"); g.addColorStop(0.55, "#A6E4FF"); g.addColorStop(1, "#F2FCFF");
    x.fillStyle = g; x.fillRect(0, 0, 64, 512);
  }) }));
  sky.position.z = z - LEN - 2;
  scene.add(sky);
  for (const [k, o] of [[7, 0.35], [18, 0.22]] as const) {
    const sp = new Sprite(new SpriteMaterial({ map: glow, color: "#EAFBFF", blending: AdditiveBlending, transparent: true, opacity: o, depthWrite: false, fog: false }));
    sp.position.set(0, 0, z - LEN + 4);
    sp.scale.setScalar(k);
    scene.add(sp);
  }

  // The runner, the very model of the 2D sheet, with its ink line.
  const run = new Group();
  const capMats = Object.fromEntries(Object.entries(CAP).map(([k, f]) => [k, f()]));
  const inkMat = new MeshBasicMaterial({ color: "#0A1030", side: BackSide, fog: false });
  inkMat.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normal * 0.0085;").replace("#include <project_vertex>", "#include <project_vertex>\ngl_Position.z += 0.0009 * gl_Position.w;"); };
  for (const [n, p] of cap) {
    const me = new Mesh(p.geometry, capMats[partMat(n)]!);
    me.castShadow = true;
    me.receiveShadow = true;
    run.add(me);
    if (!/^cape|earlight/.test(n)) {
      p.geometry.computeVertexNormals();
      run.add(new Mesh(p.geometry, inkMat));
    }
  }
  run.rotation.y = Math.PI / 2;
  run.scale.setScalar(s.scale);
  run.position.set(0, -H + 0.02, 0);
  scene.add(run as Object3D);

  // The clean streak: the light he leaves along the way he came (down off the left wall, then the floor).
  if (s.streak > 0) {
    const N = 140, eyeV = new Vector3(0, -H + s.camUp, s.camBack);
    const path = (q: number, off: number) => {
      // off his boots, along the floor, then up in one sweep to the left wall he came from
      const zz = 0.10 + q * 4.2, e0 = Math.max(0, Math.min(1, (zz - 0.35) / 2.9)), e = e0 * e0 * (3 - 2 * e0);
      return new Vector3(off * (1 - e) - e * (H - 0.15), -H + 0.09 + Math.pow(e, 1.35) * (H + 0.1) + off * e * 0.6, zz);
    };
    const ribbon = (wd: number, col: string, op: number, soft: number, off: number) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const q = i / N, c = path(q, off), t = path(q + 0.004, off).sub(path(q - 0.004, off)).normalize();
        const sd = t.cross(eyeV.clone().sub(c).normalize()).normalize().multiplyScalar(wd * Math.min(1, 0.12 + q * 3.2));
        pos.push(c.x - sd.x, c.y - sd.y, c.z - sd.z, c.x + sd.x, c.y + sd.y, c.z + sd.z);
        uv.push(0, q, 1, q);
        if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
      g.setIndex(idx);
      const px = new Uint8Array(128 * 256 * 4);
      for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) {
        const u = Math.abs(i / 127 - 0.5) * 2, v = j / 255;
        px.set([255, 255, 255, Math.round(255 * Math.max(0, Math.pow(1 - u, soft) - 0.02) * Math.min(1, v * 14) * (1 - 0.35 * v))], (j * 128 + i) * 4);
      }
      const t = new DataTexture(px, 128, 256);
      t.minFilter = t.magFilter = LinearFilter;
      t.needsUpdate = true;
      const m = new Mesh(g, new MeshBasicMaterial({ map: t, color: col, transparent: true, opacity: op * s.streak, depthWrite: false, depthTest: true, side: DoubleSide, fog: false, toneMapped: false }));
      m.renderOrder = 3;
      scene.add(m);
    };
    // its soft halo: many faint lights along the way, so it never folds over itself in the turn
    for (let i = 0; i <= 90; i++) {
      const q = i / 90, sp = new Sprite(new SpriteMaterial({ map: glow, color: "#0AA6FF", transparent: true, opacity: 0.085 * s.streak * Math.min(1, 0.25 + q * 4), depthWrite: false, fog: false, toneMapped: false }));
      sp.position.copy(path(q, 0)); sp.scale.setScalar(0.55 + 1.15 * Math.min(1, q * 3)); sp.renderOrder = 2;
      scene.add(sp);
    }
    for (const off of [-0.17, 0.17]) {
      ribbon(0.20, "#19D8FF", 0.95, 1.3, off);
      ribbon(0.07, "#F2FEFF", 1.0, 0.8, off);
    }
  }

  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // Crumbling rock sheds a few chips.
  for (let i = 0; i < 6; i++) {
    const m = new Mesh(new IcosahedronGeometry(0.075 + rnd() * 0.07, 0), new MeshStandardMaterial({ color: "#F29A1C", roughness: 0.8, flatShading: true }));
    m.scale.set(1, 0.6 + rnd() * 0.4, 0.8);
    m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
    m.position.set(H - 0.40 - rnd() * 0.35, -2.2 + rnd() * 2.6, -1.0 - rnd() * 5);
    m.castShadow = true;
    if (s.runs[0]!.faces[1] === "crumble") scene.add(m);
  }
  const p = (s.pitch * Math.PI) / 180, ro = (s.roll * Math.PI) / 180;
  const eye: Vec3 = [0, -H + s.camUp, s.camBack];
  host.setCamera(cameraMatrices({ eye, target: [0, eye[1] - Math.sin(p), eye[2] - Math.cos(p)], up: [Math.sin(ro), Math.cos(ro), 0], fovY: s.fov, near: 0.1, far: 200, centreDown: s.centre }, s.w, s.h));
  host.render(s.w, s.h, s.ratio);
}

(window as unknown as { shoot: typeof shoot }).shoot = shoot;
