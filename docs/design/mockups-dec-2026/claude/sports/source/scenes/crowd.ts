/** Supporters: four low-triangle Blender figures photographed once into an atlas, then drawn as instanced cards. */
import { T, glb, dressMat, rng, tex, mesh, glow, glowTex, type Ctx, type V3 } from "./kit";

export interface Way {
  shirt: string;
  pants?: string;
  skin?: string;
  hair?: string;
}
export interface Atlas {
  map: T.Texture;
  poses: number;
  ways: number;
}
const CW = 1.5,
  CH = 2.3;
const SK = ["#8a5a3c", "#e2b190", "#c98f68", "#5b3a28", "#f0c5a4", "#b57b55"],
  HR = ["#1a1310", "#4a2f1c", "#22201f", "#8a6236", "#2b1c14"];

export async function atlas(
  c: Ctx,
  ways: Way[],
  o: { key?: string; power?: number; amb?: number; yaw?: number; from?: V3 } = {},
): Promise<Atlas> {
  const px = 176,
    py = 270,
    P = 4;
  const rt = new T.WebGLRenderTarget(px * P, py * ways.length, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    samples: 4,
  });
  rt.texture.anisotropy = 8;
  const s = new T.Scene();
  s.add(new T.HemisphereLight("#cfe0ff", "#1a2236", o.amb ?? 1.1));
  const k = new T.DirectionalLight(o.key ?? "#ffffff", o.power ?? 3);
  k.position.set(...(o.from ?? [2, 5, 4]));
  s.add(k);
  const r = c.host.renderer,
    keep = r.getRenderTarget(),
    auto = r.autoClear,
    col = new T.Color();
  r.getClearColor(col);
  const al = r.getClearAlpha();
  const cam = new T.OrthographicCamera(-CW / 2, CW / 2, CH, 0, 0.1, 20);
  cam.position.set(0, 0, 8);
  r.setRenderTarget(rt);
  r.setClearColor(0x000000, 0);
  r.autoClear = false;
  r.clear();
  const R = rng(5);
  for (let w = 0; w < ways.length; w++)
    for (let p = 0; p < P; p++) {
      const f = await glb(`fan${p}`),
        W = ways[w]!;
      const set = (n: string, hex: string) =>
        dressMat(f, n, (m) => {
          m.color.set(hex);
          m.vertexColors = false;
          m.map = null;
          m.roughness = 0.9;
          m.envMapIntensity = 0;
        });
      set("shirt", W.shirt);
      set("pants", W.pants ?? "#1b2233");
      set("skin", W.skin ?? SK[Math.floor(R() * SK.length)]!);
      set("hair", W.hair ?? HR[Math.floor(R() * HR.length)]!);
      f.rotation.y = (R() - 0.5) * 0.5 + (o.yaw ?? 0);
      s.add(f);
      rt.viewport.set(p * px, w * py, px, py);
      rt.scissor.set(p * px, w * py, px, py);
      rt.scissorTest = true;
      r.setRenderTarget(rt);
      r.render(s, cam);
      s.remove(f);
    }
  r.setRenderTarget(keep);
  r.setClearColor(col, al);
  r.autoClear = auto;
  return { map: rt.texture, poses: P, ways: ways.length };
}

export interface Fan {
  at: V3;
  s?: number;
  lit?: number;
  pose?: number;
  way?: number;
}
/** Cards for a list of supporters, each turned to the camera about its own upright. Sorted far to near. */
export function crowd(
  c: Ctx,
  a: Atlas,
  fans: Fan[],
  o: {
    eye: V3;
    seed?: number;
    tint?: string;
    fog?: { color: string; near: number; far: number; max: number };
    mix?: number[];
  },
): T.Mesh {
  const R = rng(o.seed ?? 1),
    E = new T.Vector3(...o.eye);
  const d = (f: Fan) => (f.at[0] - E.x) ** 2 + (f.at[2] - E.z) ** 2 + (f.at[1] - E.y) ** 2;
  fans.sort((p, q) => d(q) - d(p));
  const g = new T.InstancedBufferGeometry();
  const q = new T.PlaneGeometry(CW, CH);
  q.translate(0, CH / 2, 0);
  g.index = q.index;
  g.setAttribute("position", q.getAttribute("position"));
  g.setAttribute("uv", q.getAttribute("uv"));
  const n = fans.length,
    A = new Float32Array(n * 4),
    B = new Float32Array(n * 4);
  const mix = o.mix ?? [0.34, 0.28, 0.18, 0.2];
  fans.forEach((f, i) => {
    let u = R(),
      p = 0;
    while (p < 3 && u > mix[p]!) u -= mix[p++]!;
    A.set([f.at[0], f.at[1], f.at[2], (f.s ?? 1) * (0.94 + R() * 0.12)], i * 4);
    B.set(
      [
        f.pose ?? p,
        f.way ?? Math.floor(R() * a.ways),
        (f.lit ?? 1) * (0.8 + R() * 0.3),
        R() < 0.5 ? -1 : 1,
      ],
      i * 4,
    );
  });
  g.setAttribute("A", new T.InstancedBufferAttribute(A, 4));
  g.setAttribute("B", new T.InstancedBufferAttribute(B, 4));
  g.instanceCount = n;
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      map: { value: a.map },
      eye: { value: E },
      N: { value: new T.Vector2(a.poses, a.ways) },
      tint: { value: new T.Color(o.tint ?? "#fff") },
      fc: { value: new T.Color(o.fog?.color ?? "#000") },
      fr: { value: new T.Vector3(o.fog?.near ?? 0, o.fog?.far ?? 1, o.fog?.max ?? 0) },
    },
    vertexShader: `attribute vec4 A,B; uniform vec3 eye; uniform vec2 N; varying vec2 u; varying float l; varying float dd;
      void main(){ vec2 d=normalize(eye.xz-A.xz); vec3 rt=vec3(d.y,0.,-d.x); vec3 p=A.xyz+rt*position.x*B.w*A.w+vec3(0.,position.y*A.w,0.);
      u=(uv+B.xy)/N; l=B.z; vec4 v=viewMatrix*vec4(p,1.); dd=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 tint,fc,fr; varying vec2 u; varying float l; varying float dd;
      void main(){ vec4 t=texture2D(map,u); if(t.a<.02) discard; vec3 k=t.rgb*tint*l; float f=smoothstep(fr.x,fr.y,dd)*fr.z; k=mix(k,fc*t.a,f); gl_FragColor=vec4(k,t.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const x = new T.Mesh(g, m);
  x.frustumCulled = false;
  x.renderOrder = 2;
  c.scene.add(x);
  return x;
}

/** A bank of floodlights: a dark frame, bright lamps, their bloom and a soft shaft of lit air. */
export function floodbank(
  scene: T.Object3D,
  at: V3,
  look: V3,
  cols: number,
  rows: number,
  o: {
    pitch?: number;
    color?: string;
    bloom?: number;
    shaft?: number;
    len?: number;
    op?: number;
  } = {},
): T.Group {
  const g = new T.Group(),
    p = o.pitch ?? 0.9,
    col = o.color ?? "#eaf2ff";
  g.position.set(...at);
  g.lookAt(...look);
  const frame = new T.MeshStandardMaterial({ color: "#11182a", roughness: 0.5, metalness: 0.7 });
  g.add(
    mesh(new T.BoxGeometry(cols * p + 0.3, rows * p + 0.3, 0.25), frame, [0, 0, -0.2], {
      cast: false,
    }),
  );
  const lampT = tex(128, 128, (x) => {
    const r = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    r.addColorStop(0, "#fff");
    r.addColorStop(0.55, "#f4f8ff");
    r.addColorStop(0.82, "#a9bfe6");
    r.addColorStop(1, "#1b2540");
    x.fillStyle = "#0c1120";
    x.fillRect(0, 0, 128, 128);
    x.fillStyle = r;
    x.beginPath();
    x.arc(64, 64, 60, 0, 7);
    x.fill();
  });
  const lm = new T.InstancedMesh(
    new T.PlaneGeometry(p * 0.92, p * 0.92),
    new T.MeshBasicMaterial({
      map: lampT,
      color: new T.Color(col).multiplyScalar(2.2),
      fog: false,
    }),
    cols * rows,
  );
  const M = new T.Matrix4();
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++)
      lm.setMatrixAt(
        i + j * cols,
        M.makeTranslation((i - (cols - 1) / 2) * p, (j - (rows - 1) / 2) * p, 0),
      );
  g.add(lm);
  const sp = (s: number, op: number, c2 = col) => {
    const x = new T.Sprite(
      new T.SpriteMaterial({
        map: glowTex(),
        color: c2,
        blending: T.AdditiveBlending,
        transparent: true,
        opacity: op,
        depthWrite: false,
        depthTest: false,
        fog: false,
      }),
    );
    x.scale.set(s * Math.max(1, cols / rows / 1.6), s, 1);
    x.position.z = 0.4;
    g.add(x);
  };
  const b = o.bloom ?? 1;
  sp(rows * p * 3.2, 0.5 * b);
  sp(rows * p * 8, 0.26 * b, "#9fc0ff");
  if (o.shaft) {
    const L = o.len ?? 40,
      w0 = cols * p * 0.5,
      k = 2.6;
    const geo = new T.CylinderGeometry(w0, w0 * k, L, 40, 1, true);
    geo.translate(0, -L / 2, 0);
    geo.rotateX(-Math.PI / 2);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { c: { value: new T.Color("#a8c4ff") }, a: { value: o.op ?? 0.1 } },
      vertexShader:
        "varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
      fragmentShader:
        "uniform vec3 c; uniform float a; varying vec2 u; varying vec3 n,v; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),1.6); gl_FragColor=vec4(c*pow(u.y,1.7)*e*a,1.); }",
    });
    const x = new T.Mesh(geo, m);
    x.renderOrder = 6;
    g.add(x);
  }
  scene.add(g);
  return g;
}

/** A ring of seating round `at`: `rows` steps from radius `r0`, its people, and nothing outside what the camera sees. */
export function ring(
  c: Ctx,
  o: {
    at: V3;
    r0: number;
    y0: number;
    rows: number;
    rise: number;
    tread: number;
    fill?: number;
    a0?: number;
    a1?: number;
    aisle?: number;
    lit?: (row: number, a: number) => number;
    step?: T.Material;
    riser?: T.Material;
    seed?: number;
    space?: number;
  },
): Fan[] {
  const R = rng(o.seed ?? 3),
    fans: Fan[] = [],
    a0 = o.a0 ?? 0,
    a1 = o.a1 ?? Math.PI * 2,
    N = Math.ceil(((a1 - a0) / 6.283) * 160);
  const cam = c.host.camera,
    fr = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    ),
    S = new T.Sphere(new T.Vector3(), 1.6);
  const step =
      o.step ??
      new T.MeshStandardMaterial({
        color: "#1a2440",
        roughness: 0.9,
        side: T.DoubleSide,
        envMapIntensity: 0.4,
      }),
    riser =
      o.riser ??
      new T.MeshStandardMaterial({
        color: "#0c1226",
        roughness: 0.9,
        side: T.DoubleSide,
        envMapIntensity: 0.4,
      });
  const stripA: number[] = [],
    stripB: number[] = [];
  const quad = (out: number[], ra: number, ya: number, rb: number, yb: number) => {
    for (let i = 0; i < N; i++) {
      const p = a0 + ((a1 - a0) * i) / N,
        q = a0 + ((a1 - a0) * (i + 1)) / N;
      const v = (a: number, r: number, y: number) => [
        o.at[0] + Math.sin(a) * r,
        o.at[1] + y,
        o.at[2] - Math.cos(a) * r,
      ];
      out.push(
        ...v(p, ra, ya),
        ...v(q, ra, ya),
        ...v(p, rb, yb),
        ...v(q, ra, ya),
        ...v(q, rb, yb),
        ...v(p, rb, yb),
      );
    }
  };
  for (let r = 0; r < o.rows; r++) {
    const ra = o.r0 + r * o.tread,
      y = o.y0 + r * o.rise;
    quad(stripA, ra, y, ra + o.tread, y);
    quad(stripB, ra + o.tread, y, ra + o.tread, y + o.rise);
    const n = Math.floor(((a1 - a0) * ra) / (o.space ?? 0.56));
    for (let i = 0; i < n; i++) {
      const a = a0 + ((a1 - a0) * (i + 0.5 + (R() - 0.5) * 0.3)) / n;
      if (
        Math.abs((((a * o.r0) / (o.aisle ?? 9) + 100.5) % 1) - 0.5) < 0.05 ||
        R() > (o.fill ?? 0.96)
      )
        continue;
      const p: V3 = [
        o.at[0] + Math.sin(a) * (ra + o.tread * 0.45),
        o.at[1] + y,
        o.at[2] - Math.cos(a) * (ra + o.tread * 0.45),
      ];
      S.center.set(p[0], p[1] + 1, p[2]);
      if (fr.intersectsSphere(S))
        fans.push({ at: p, lit: (o.lit?.(r, a) ?? 1) * (0.86 + R() * 0.2) });
    }
  }
  for (const [s, m] of [
    [stripA, step],
    [stripB, riser],
  ] as const) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(s, 3));
    g.computeVertexNormals();
    const x = mesh(g, m, undefined, { cast: false });
    c.scene.add(x);
  }
  return fans;
}
/** A curved wall round `at` from radius/height to radius/height. */
export function hoop(
  s: T.Object3D,
  at: V3,
  r0: number,
  y0: number,
  r1: number,
  y1: number,
  m: T.Material,
  o: { a0?: number; a1?: number; uv?: number; n?: number } = {},
): T.Mesh {
  const a0 = o.a0 ?? 0,
    a1 = o.a1 ?? Math.PI * 2,
    N = o.n ?? 160,
    p: number[] = [],
    uv: number[] = [],
    ix: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = a0 + ((a1 - a0) * i) / N;
    for (const [r, y, v] of [
      [r0, y0, 0],
      [r1, y1, 1],
    ] as const) {
      p.push(at[0] + Math.sin(a) * r, at[1] + y, at[2] - Math.cos(a) * r);
      uv.push((i / N) * (o.uv ?? 1), v);
    }
    if (i < N) {
      const q = i * 2;
      ix.push(q, q + 2, q + 1, q + 2, q + 3, q + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  m.side = T.DoubleSide;
  const x = mesh(g, m, undefined, { cast: false });
  s.add(x);
  return x;
}
/** A stage light's shaft through the night air. */
export function beam(
  s: T.Object3D,
  a: V3,
  b: V3,
  r0: number,
  r1: number,
  col: string,
  op: number,
): void {
  const A = new T.Vector3(...a),
    d = new T.Vector3(...b).sub(A),
    L = d.length(),
    g = new T.CylinderGeometry(r1, r0, L, 28, 1, true);
  g.translate(0, L / 2, 0);
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { c: { value: new T.Color(col) }, a: { value: op } },
    vertexShader:
      "varying vec2 u; varying vec3 n,v; void main(){ u=uv; n=normalize(normalMatrix*normal); vec4 p=modelViewMatrix*vec4(position,1.); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }",
    fragmentShader:
      "uniform vec3 c; uniform float a; varying vec2 u; varying vec3 n,v; void main(){ float e=pow(abs(dot(normalize(n),normalize(v))),1.5); gl_FragColor=vec4(c*pow(1.-u.y,1.5)*e*a,1.); }",
  });
  const x = new T.Mesh(g, m);
  x.position.copy(A);
  x.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
  x.renderOrder = 1;
  s.add(x, glow(col, 1.6, 0.8, a));
}
/** The wake of a ball or a hand: a soft ribbon that thins behind it. */
export function trail(c: Ctx, pts: V3[], w: number, col = "#eef3ff", op = 0.42): void {
  const crv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
    N = 48,
    p: number[] = [],
    cl: number[] = [],
    ix: number[] = [],
    e = c.host.camera.position,
    C = new T.Color(col);
  for (let i = 0; i <= N; i++) {
    const t = i / N,
      a = crv.getPoint(t),
      d = crv.getTangent(t),
      s = d
        .clone()
        .cross(a.clone().sub(e))
        .normalize()
        .multiplyScalar(w * (1 - t * 0.75));
    p.push(a.x + s.x, a.y + s.y, a.z + s.z, a.x, a.y, a.z, a.x - s.x, a.y - s.y, a.z - s.z);
    const k = Math.pow(1 - t, 1.5) * op;
    cl.push(0, 0, 0, k * C.r, k * C.g, k * C.b, 0, 0, 0);
    if (i)
      for (const j of [0, 1]) {
        const q = (i - 1) * 3 + j;
        ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3);
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(cl, 3));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      fog: false,
    }),
  );
  m.renderOrder = 7;
  c.scene.add(m);
}
/** A flag on a pole, caught mid-wave. */
export function flag(
  s: T.Object3D,
  at: V3,
  w: number,
  h: number,
  t: T.Texture,
  yaw = 0,
  phase = 0,
  pole = 1.4,
): void {
  const g = new T.PlaneGeometry(w, h, 16, 4),
    P = g.getAttribute("position");
  for (let j = 0; j < P.count; j++) {
    const x = P.getX(j) + w / 2;
    P.setZ(j, Math.sin((x / w) * 5.4 + phase) * 0.11 * w * (x / w));
    P.setX(j, x);
    P.setY(j, P.getY(j) - (x / w) * 0.05 * h);
  }
  g.computeVertexNormals();
  const f = mesh(
    g,
    new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: 0.8 }),
    at,
    { cast: false },
  );
  f.rotation.y = yaw;
  s.add(f);
  const p = mesh(
    new T.CylinderGeometry(0.02, 0.02, pole + h, 6),
    new T.MeshStandardMaterial({ color: "#8d99b5", metalness: 0.7, roughness: 0.4 }),
    [at[0], at[1] + h / 2 - (pole + h) / 2, at[2]],
    { cast: false },
  );
  s.add(p);
}
