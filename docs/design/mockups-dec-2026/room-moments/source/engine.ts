/**
 * The mockups' small engine. A scene is a pure function of time: at t it says where the light is (Light, drawn by one
 * shader behind the page), where each piece stands (put) and what the front canvas shows (arcs, sparks, rings, flash).
 * Nothing runs on its own clock, so a film is exact and the same time always draws the same picture.
 */
export type RGB = [number, number, number];
export interface Beam {
  x: number;
  y: number;
  tx: number;
  ty: number;
  w0: number;
  w1: number;
  c: string;
  i: number;
}
export interface Glow {
  x: number;
  y: number;
  rx: number;
  ry: number;
  c: string;
  i: number;
}
export interface Light {
  /** The slate's own brightness: 1 is the results screens' gradient exactly, 0 is black. */
  dim: number;
  floorY: number;
  floor: number;
  wall: number;
  haze: number;
  beams: Beam[];
  glows: Glow[];
  line: { x: number; hw: number; c: string; c2?: string; i: number };
  /** Round 2's shared stage (the curved, panelled hall): 0 or missing is the slate, 1 the hall. */
  stage?: number;
  /** The colour washing the hall's back wall, and how strong it is. */
  tone?: string;
  toneI?: number;
}
export const dark = (floorY: number): Light => ({
  dim: 0.12,
  floorY,
  floor: 0,
  wall: 0,
  haze: 0.6,
  beams: [],
  glows: [],
  line: { x: 195, hw: 0, c: "#22E4FF", i: 0 },
});

export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const out = (k: number) => 1 - (1 - k) ** 3;
export const out5 = (k: number) => 1 - (1 - k) ** 5;
export const inn = (k: number) => k ** 3;
export const io = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export const back = (k: number, s = 1.6) => 1 + (s + 1) * (k - 1) ** 3 + s * (k - 1) ** 2;
/** A lamp switching on: one catch, then steady (never more than one flicker: DESIGN.md's surge rule). */
export const strike = (t: number, at: number) => {
  const d = t - at;
  return d < 0 ? 0 : d < 50 ? 0.8 : d < 100 ? 0.35 : 1 + 0.15 * (1 - seg(d, 100, 260));
};
/** A hit that decays: 1 at `at`, gone after `ms`. */
export const hit = (t: number, at: number, ms: number) =>
  t < at ? 0 : (1 - seg(t, at, at + ms)) ** 2;
export const rgb = (h: string): RGB =>
  [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB;
export const rand = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ------------------------------------------------------------------ the light rig */
const FRAG = `precision highp float;
uniform vec2 R; uniform float T, dim, floorY, floorK, wall, haze; uniform vec4 B[10]; uniform vec4 BW[10]; uniform vec4 G[22]; uniform vec4 GC[22]; uniform vec4 L; uniform vec3 LC; uniform vec3 LD; uniform vec4 ST; uniform float stage;
varying vec2 v;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 glows(vec2 p, float soft){ vec3 s=vec3(0); for(int k=0;k<22;k++){ if(GC[k].a<=0.) continue; vec2 d=(p-G[k].xy)/(G[k].zw*soft); s+=GC[k].rgb*GC[k].a*exp(-dot(d,d)*2.2); } return s; }
// Round 2's hall: a curved wall of tall panels with clean lit edges, an even wash of light on it, a polished floor.
vec3 hall(vec2 p){
  float u=(p.x/R.x-.5)*2., y=clamp(p.y/floorY,0.,1.), a=asin(clamp(u*.93,-1.,1.))/1.5708, q=a*4.5+.5, f=fract(q);
  float pw=R.x*.5/.93*1.5708/4.5*sqrt(max(.02,1.-.8649*u*u)), dl=f*pw, dr=(1.-f)*pw;
  vec3 c=mix(vec3(.071,.106,.216),vec3(.133,.208,.392),smoothstep(0.,.72,y));
  c=mix(c,vec3(.094,.145,.286),smoothstep(.8,1.,y)*.8);
  c*=mix(.86,1.12,f)*(1.-.34*u*u);
  float wash=exp(-(u*u*1.5+pow((p.y/floorY-.6)/.42,2.)*1.1));
  c+=ST.rgb*ST.a*wash*(.2+.06*f);
  float e=.35+.65*smoothstep(.02,.5,y);
  c*=1.-.62*(1.-smoothstep(.5,1.7,dr));
  c+=(vec3(.30,.42,.66)+ST.rgb*.35*ST.a)*e*(1.-.5*u*u)*.4*(1.-smoothstep(.4,1.3,abs(dl-.7)));
  c+=mix(vec3(.3,.5,.75),ST.rgb,.6)*.2*exp(-(floorY-p.y)/26.)*(1.-.5*u*u);
  return c; }
void main(){
  vec2 p=v*R; float y=p.y/R.y;
  vec3 base=mix(vec3(.0902,.1137,.1686),vec3(.0706,.0941,.1451),clamp(y/.88,0.,1.));
  vec2 e=vec2((p.x/R.x-.5)/1., y/.6); base+=vec3(.886,.753,.478)*.07*max(0.,1.-length(e)/.78)*(1.-base);
  float below=step(floorY,p.y);
  if(stage>0.){ vec3 s=hall(vec2(p.x,min(p.y,floorY)));
    if(below>.5){ float d=p.y-floorY, z=d/(R.y-floorY); vec3 m=hall(vec2(p.x,floorY-d*1.25)); vec3 fl=mix(vec3(.075,.118,.243),vec3(.039,.063,.137),smoothstep(0.,.9,z));
      s=fl+m*(.62*exp(-d/70.)+.1*(1.-z));; }
    base=mix(base,s,stage); }
  float slat=0., px=mod(p.x,R.x/13.)/(R.x/13.); slat=smoothstep(0.,.06,px)*smoothstep(1.,.94,px);
  float w=wall*(1.-below);
  base=mix(base, base*(.72+.36*slat)*(1.-.35*pow(clamp(p.y/floorY,0.,1.),3.)), w);
  base=mix(base, base*(.62+.5*exp(-(p.y-floorY)/90.)), below*floorK);
  vec3 lit=glows(p,1.)*mix(1.,.62+.5*slat,w);
  if(below>.5){ vec2 m=vec2(p.x, 2.*floorY-p.y); lit+=glows(m,1.35)*.42*floorK*exp(-(p.y-floorY)/150.); }
  float hz=.55+.75*n2(vec2(p.x*.011+T*.05,p.y*.008-T*.09))*n2(vec2(p.x*.03-T*.04,p.y*.02+T*.03)+7.);
  for(int k=0;k<10;k++){ if(BW[k].a<=0.) continue; vec2 o=B[k].xy, q=B[k].zw-o; float len=length(q); vec2 d=q/len; float a=dot(p-o,d), c=abs(dot(p-o,vec2(-d.y,d.x)));
    float u=a/len; float ww=mix(BW[k].x,BW[k].y,clamp(u,0.,1.3)); float edge=exp(-pow(c/ww,2.)*2.6); float core=exp(-pow(c/(ww*.42),2.)*2.);
    float along=step(0.,a)*mix(1.,.34,clamp(u,0.,1.))*(1.-smoothstep(.94,1.16,u)); float tint=BW[k].z; vec3 col=vec3(floor(tint/65536.),mod(floor(tint/256.),256.),mod(tint,256.))/255.;
    lit+=col*BW[k].a*along*(edge*.46+core*.3)*mix(1.,hz,haze); }
  if(L.w>0.){ float dx=abs(p.x-L.x); float ends=1.-smoothstep(L.y-14.,L.y+2.,dx); float dy=abs(p.y-L.z); vec3 lc=mix(LC,LD,smoothstep(L.x-6.,L.x+6.,p.x));
    lit+=lc*L.w*ends*(exp(-dy*dy/1.3)*1.2+exp(-dy/7.)*.34+exp(-dy/38.)*.13); }
  vec3 b=base*dim; vec3 o=1.-(1.-b)*(1.-clamp(lit,0.,1.));
  o+=(h(gl_FragCoord.xy)-.5)*.007;
  gl_FragColor=vec4(o,1.);
}`;
export function lightRig(canvas: HTMLCanvasElement, W: number, H: number, scale: number) {
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const g = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    preserveDrawingBuffer: true,
  })!;
  const sh = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)!);
    return s;
  };
  const pr = g.createProgram()!;
  g.attachShader(
    pr,
    sh(
      g.VERTEX_SHADER,
      "attribute vec2 a; varying vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0,1); }",
    ),
  );
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, FRAG));
  g.linkProgram(pr);
  g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.bindAttribLocation(pr, 0, "a");
  g.vertexAttribPointer(g.getAttribLocation(pr, "a"), 2, g.FLOAT, false, 0, 0);
  g.viewport(0, 0, canvas.width, canvas.height);
  const U = (n: string) => g.getUniformLocation(pr, n);
  const pack = (c: string) => parseInt(c.slice(1), 16);
  return (l: Light, t: number) => {
    g.uniform2f(U("R"), W, H);
    g.uniform1f(U("T"), t / 1000);
    for (const [k, x] of [
      ["dim", l.dim],
      ["floorY", l.floorY],
      ["floorK", l.floor],
      ["wall", l.wall],
      ["haze", l.haze],
      ["stage", l.stage ?? 0],
    ] as const)
      g.uniform1f(U(k), x);
    const B = new Float32Array(40),
      BW = new Float32Array(40),
      G = new Float32Array(88),
      GC = new Float32Array(88);
    l.beams.slice(0, 10).forEach((b, i) => {
      B.set([b.x, b.y, b.tx, b.ty], i * 4);
      BW.set([b.w0, b.w1, pack(b.c), Math.max(0, b.i)], i * 4);
    });
    l.glows.slice(0, 22).forEach((b, i) => {
      G.set([b.x, b.y, b.rx, b.ry], i * 4);
      GC.set([...rgb(b.c), Math.max(0, b.i)], i * 4);
    });
    g.uniform4fv(U("B[0]"), B);
    g.uniform4fv(U("BW[0]"), BW);
    g.uniform4fv(U("G[0]"), G);
    g.uniform4fv(U("GC[0]"), GC);
    g.uniform4f(U("L"), l.line.x, l.line.hw, l.floorY, l.line.i);
    g.uniform4f(U("ST"), ...rgb(l.tone ?? "#22E4FF"), l.toneI ?? 1);
    g.uniform3fv(U("LC"), rgb(l.line.c));
    g.uniform3fv(U("LD"), rgb(l.line.c2 ?? l.line.c));
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
}

/* ------------------------------------------------------------------ the front canvas */
export interface Fx {
  c: CanvasRenderingContext2D;
  /** A bolt from a to b that re-forks every 60 ms. `k` 0 to 1 is how far along it has run. */
  arc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    o: { t: number; seed?: number; c?: string; w?: number; i?: number; k?: number; rough?: number },
  ): void;
  sparks(
    x: number,
    y: number,
    since: number,
    o?: {
      n?: number;
      seed?: number;
      c?: string;
      speed?: number;
      life?: number;
      up?: number;
      spread?: number;
    },
  ): void;
  ring(
    x: number,
    y: number,
    r: number,
    o: { c?: string; w?: number; i: number; squash?: number },
  ): void;
  flash(i: number, c?: string): void;
  glowLine(pts: [number, number][], o: { c?: string; w?: number; i?: number }): void;
  dot(x: number, y: number, r: number, i: number, c?: string): void;
}
export function frontCanvas(
  canvas: HTMLCanvasElement,
  W: number,
  H: number,
  dpr: number,
  off: boolean,
): Fx & { clear(): void } {
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const c = canvas.getContext("2d")!;
  const stroke = (path: Path2D, col: string, w: number, i: number) => {
    c.lineJoin = c.lineCap = "round";
    for (const [k, a] of [
      [7, 0.1],
      [3.4, 0.22],
      [1.6, 0.6],
    ] as const) {
      c.globalAlpha = clamp(a * i);
      c.strokeStyle = col;
      c.lineWidth = w * k;
      c.stroke(path);
    }
    c.globalAlpha = clamp(i);
    c.strokeStyle = "#F4FCFF";
    c.lineWidth = w * 0.8;
    c.stroke(path);
  };
  const fx: Fx & { clear(): void } = {
    c,
    clear() {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, W, H);
      c.globalCompositeOperation = "lighter";
    },
    arc(x1, y1, x2, y2, o) {
      if (off) return;
      const { t, seed = 1, c: col = "#22E4FF", w = 1.6, i = 1, k = 1, rough = 0.16 } = o;
      if (i <= 0 || k <= 0) return;
      const s = seed * 97 + Math.floor(t / 60),
        len = Math.hypot(x2 - x1, y2 - y1),
        nx = -(y2 - y1) / len,
        ny = (x2 - x1) / len;
      const N = Math.max(6, Math.round(len / 16));
      const at = (u: number, sd: number) => {
        let d = 0,
          a = rough * len;
        for (let oct = 1; oct <= 3; oct++) {
          const q = u * oct * 3.1 + sd,
            f = Math.floor(q);
          d += (mix(rand(f + sd * oct), rand(f + 1 + sd * oct), q - f) - 0.5) * a;
          a *= 0.55;
        }
        return d * Math.sin(Math.PI * u) ** 0.6;
      };
      const P: [number, number][] = [];
      for (let q = 0; q <= N * k; q++) {
        const u = q / N,
          d = at(u, s) + (rand(s + q) - 0.5) * 5;
        P.push([x1 + (x2 - x1) * u + nx * d, y1 + (y2 - y1) * u + ny * d]);
      }
      if (P.length < 2) return;
      const path = new Path2D();
      P.forEach(([x, y], q) => (q ? path.lineTo(x, y) : path.moveTo(x, y)));
      stroke(path, col, w, i);
      for (let b = 0; b < 3; b++) {
        const q = Math.floor(rand(s + b * 7) * (P.length - 2)) + 1,
          [bx, by] = P[q]!;
        const f = new Path2D();
        f.moveTo(bx, by);
        let X = bx,
          Y = by;
        const ang = Math.atan2(y2 - y1, x2 - x1) + (rand(s + b) - 0.5) * 2;
        for (let z = 0; z < 4; z++) {
          X += Math.cos(ang + (rand(s + b * 3 + z) - 0.5)) * len * 0.045;
          Y += Math.sin(ang + (rand(s + b * 5 + z) - 0.5)) * len * 0.045;
          f.lineTo(X, Y);
        }
        stroke(f, col, w * 0.5, i * 0.6);
      }
    },
    sparks(x, y, since, o = {}) {
      if (off) return;
      const {
        n = 26,
        seed = 1,
        c: col = "#22E4FF",
        speed = 260,
        life = 620,
        up = 0.4,
        spread = 1,
      } = o;
      if (since < 0 || since > life) return;
      const k = since / 1000;
      for (let i = 0; i < n; i++) {
        const a = rand(seed + i) * Math.PI * 2,
          v = speed * (0.3 + 0.7 * rand(seed + i * 3)),
          L = life * (0.45 + 0.55 * rand(seed + i * 5));
        if (since > L) continue;
        const vx = Math.cos(a) * v * spread,
          vy = (Math.sin(a) - up) * v,
          X = x + vx * k * (1 - k * 0.5),
          Y = y + vy * k + 420 * k * k,
          f = 1 - since / L;
        c.globalAlpha = f;
        c.strokeStyle = rand(seed + i * 9) > 0.6 ? "#F4FCFF" : col;
        c.lineWidth = 1.7 * f + 0.4;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X - vx * 0.022, Y - (vy + 840 * k) * 0.022);
        c.stroke();
      }
    },
    ring(x, y, r, o) {
      if (off || o.i <= 0) return;
      for (const [w, a] of [
        [9, 0.12],
        [3.5, 0.35],
        [1, 1],
      ] as const) {
        c.globalAlpha = clamp(a * o.i);
        c.strokeStyle = o.c ?? "#22E4FF";
        c.lineWidth = (o.w ?? 2) * w;
        c.beginPath();
        c.ellipse(x, y, r, r * (o.squash ?? 1), 0, 0, 7);
        c.stroke();
      }
    },
    flash(i, col = "#DFF6FF") {
      if (off || i <= 0) return;
      c.globalAlpha = clamp(i);
      c.fillStyle = col;
      c.fillRect(0, 0, W, H);
    },
    glowLine(pts, o) {
      if (off || (o.i ?? 1) <= 0 || pts.length < 2) return;
      const p = new Path2D();
      pts.forEach(([x, y], q) => (q ? p.lineTo(x, y) : p.moveTo(x, y)));
      stroke(p, o.c ?? "#22E4FF", o.w ?? 2, o.i ?? 1);
    },
    dot(x, y, r, i, col = "#22E4FF") {
      if (off || i <= 0) return;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "#FFFFFF");
      g.addColorStop(0.18, col);
      g.addColorStop(1, "transparent");
      c.globalAlpha = clamp(i);
      c.fillStyle = g;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    },
  };
  return fx;
}

/* ------------------------------------------------------------------ a scene */
export interface Env {
  W: number;
  H: number;
  n: number;
  r: number;
  still: (name: string, n?: number) => string;
  rect: (name: string) => { k: string; l: string; x: number; y: number; w: number; h: number }[];
  cap: (name: string) => string;
}
export interface Put {
  x?: number;
  y?: number;
  z?: number;
  s?: number;
  sx?: number;
  sy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  sk?: number;
  o?: number;
  br?: number;
  blur?: number;
  clip?: string;
  text?: string;
  w?: number;
  h?: number;
  track?: number;
}
export interface Tick {
  t: number;
  put: (key: string, p: Put) => void;
  fx: Fx;
}
export interface Scene {
  id: string;
  name: string;
  /** The full length, ms. */
  ms: number;
  /** Which player counts it is filmed with; the first is the one on the page. */
  n?: number[];
  /** Strip frames, ms. */
  keys: number[];
  /** The states Reduce Motion fades between and Battery saver's lights rest at: [from, the time whose picture shows]. */
  holds: [number, number][];
  /** The later-rounds form: [time in the short form, time in the full one], straight lines between. */
  short?: [number, number][];
  /** What the short form is called on the page. */
  shortName?: string;
  render: (e: Env) => import("react").ReactNode;
  tick: (e: Env, k: Tick) => Light;
}
