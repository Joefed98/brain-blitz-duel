/**
 * The room and match moments' engine (the signed set, docs/design/mockups-dec-2026/room-moments/, 24 Dec 2026). A scene
 * is a pure function of its time: at t it says where the light is (Light, drawn by one shader behind the page), where each
 * piece stands (put) and what the front canvas shows (arcs, sparks, rings, one flash). Nothing here runs on its own clock:
 * the player (MomentStage.tsx) asks for the room's time, so every phone draws the same picture at the same moment.
 */
import type { ReactNode } from "react";
import { isSoftwareGl } from "@/lib/three/software";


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
  /** The hall (round 2, 25 Dec 2026: a curved wall of tall panels and a polished floor): 1 the hall, 0 or missing the slate. */
  stage?: number;
  /** The colour pooled on the hall's back wall (cyan where it isn't said), and how strong it is. */
  tone?: string;
  toneI?: number;
}
/** The light's own colours (canvas art, matched to the signed clips; a player's or category's colour is passed in). */
export const HUE = {
  cyan: "#22E4FF",
  flash: "#DFF6FF",
  lamp: "#DCEBFF",
  lampWarm: "#E6F1FF",
  lampWhite: "#F2F8FF",
  lampOld: "#9FC4FF",
  ice: "#BFE9FF",
  haze: "#7FB8FF",
  spark: "#7FF0FF",
  white: "#F4FCFF",
  red: "#FF4D4D",
} as const;
/** The categories' colours as the light needs them (tokens.css `--category-*`). */
export const CATEGORY_LIGHT: Record<string, string> = {
  word: "#4D8CFF",
  number: "#3DDC84",
  speed: "#FF8A3D",
  attention: "#FF6BD6",
  pattern: "#B26BFF",
  logic: "#2ED3B7",
  arcade: "#FF4D4D",
};
/** The tiers' colours as the light needs them (their emblems' own; none is the winner's gold). */
export const TIER_LIGHT: Record<string, string> = {
  spark: "#E08A5A",
  charge: "#9CB0D6",
  volt: "#E2C07A",
  surge: "#5FE6F5",
  storm: "#C9D3E6",
  lightning: "#F2E6C4",
  top500: "#F2E6C4",
};
export const dark = (floorY: number): Light => ({
  dim: 0.12,
  floorY,
  floor: 0,
  wall: 0,
  haze: 0.6,
  beams: [],
  glows: [],
  line: { x: 195, hw: 0, c: HUE.cyan, i: 0 },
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
/**
 * Three small programs. HALL: the wall, which never moves, drawn sharp once and kept (its own light in rgb, how much of
 * the pool's colour each place takes in a). SOFT: the beams and glows, drawn at half size. STAGE: the two put together
 * at the screen's own sharpness, with the floor, the floor line and the live screen above a line.
 */
const HEAD = `precision highp float;
varying vec2 v; uniform vec2 R; uniform float floorY;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float slats(float x){ float px=mod(x,R.x/13.)/(R.x/13.); return smoothstep(0.,.06,px)*smoothstep(1.,.94,px); }
`;
/** Kept in 8 bits: nothing on the wall is brighter than .72, so it is stored as a share of that. */
const HALL = `${HEAD}
void main(){
  vec2 p=vec2(v.x*R.x,v.y*floorY);
  float u=(p.x/R.x-.5)*2., y=v.y, a=asin(clamp(u*.93,-1.,1.))/1.5708, q=a*4.5+.5, f=fract(q);
  float pw=R.x*.5/.93*1.5708/4.5*sqrt(max(.02,1.-.8649*u*u)), dl=f*pw, dr=(1.-f)*pw;
  vec3 c=mix(vec3(.071,.106,.216),vec3(.133,.208,.392),smoothstep(0.,.72,y));
  c=mix(c,vec3(.094,.145,.286),smoothstep(.8,1.,y)*.8);
  c*=mix(.86,1.12,f)*(1.-.34*u*u);
  float seam=1.-.62*(1.-smoothstep(.5,1.7,dr)), edge=(.35+.65*smoothstep(.02,.5,y))*(1.-.5*u*u)*.4*(1.-smoothstep(.4,1.3,abs(dl-.7)));
  float pool=exp(-(u*u*1.5+pow((y-.6)/.42,2.)*1.1))*(.2+.06*f)*seam+.35*edge;
  gl_FragColor=vec4(c*seam+vec3(.30,.42,.66)*edge,pool)/.72+(h(gl_FragCoord.xy)-.5)*.004;
}`;
const SOFT = `${HEAD}
uniform vec4 V; uniform float T, floorK, wall, haze; uniform vec4 B[10]; uniform vec4 BW[10]; uniform vec4 G[22]; uniform vec4 GC[22];
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 glows(vec2 p, float soft){ vec3 s=vec3(0); for(int k=0;k<22;k++){ if(GC[k].a<=0.) continue; vec2 d=(p-G[k].xy)/(G[k].zw*soft); s+=GC[k].rgb*GC[k].a*exp(-dot(d,d)*2.2); } return s; }
void main(){
  vec2 q0=v*R; vec2 p=vec2(q0.x-V.x,q0.y); float below=step(floorY,p.y);
  vec3 lit=glows(p,1.)*mix(1.,.62+.5*slats(q0.x),wall*(1.-below));
  if(below>.5){ vec2 m=vec2(p.x, 2.*floorY-p.y); lit+=glows(m,1.35)*.42*floorK*exp(-(p.y-floorY)/150.); }
  float hz=.55+.75*n2(vec2(p.x*.011+T*.05,p.y*.008-T*.09))*n2(vec2(p.x*.03-T*.04,p.y*.02+T*.03)+7.);
  for(int k=0;k<10;k++){ if(BW[k].a<=0.) continue; vec2 o=B[k].xy, q=B[k].zw-o; float len=length(q); vec2 d=q/len; float a=dot(p-o,d), c=abs(dot(p-o,vec2(-d.y,d.x)));
    float u=a/len; float ww=mix(BW[k].x,BW[k].y,clamp(u,0.,1.3)); float edge=exp(-pow(c/ww,2.)*2.6); float core=exp(-pow(c/(ww*.42),2.)*2.);
    float along=step(0.,a)*mix(1.,.34,clamp(u,0.,1.))*(1.-smoothstep(.94,1.16,u)); float tint=BW[k].z; vec3 col=vec3(floor(tint/65536.),mod(floor(tint/256.),256.),mod(tint,256.))/255.;
    lit+=col*BW[k].a*along*(edge*.46+core*.3)*mix(1.,hz,haze); }
  gl_FragColor=vec4(clamp(lit,0.,1.)+(h(gl_FragCoord.xy)-.5)*.004,1.);
}`;
const STAGE = `${HEAD}
uniform vec4 V; uniform float dim, floorK, wall, stage; uniform vec4 L; uniform vec3 LC; uniform vec3 LD; uniform vec4 ST; uniform sampler2D hallT; uniform sampler2D softT;
vec3 hall(vec2 q){ float u=(q.x/R.x-.5)*2.; vec4 s=texture2D(hallT,vec2(q.x/R.x,1.-clamp(q.y/floorY,0.,1.)))*.72;
  return s.rgb+ST.rgb*ST.a*s.a+mix(vec3(.3,.5,.75),ST.rgb,.6)*.2*exp(-(floorY-q.y)/26.)*(1.-.5*u*u); }
void main(){
  vec2 q0=v*R; vec2 p=vec2(q0.x-V.x,q0.y); float y=p.y/R.y;
  vec3 base=mix(vec3(.0902,.1137,.1686),vec3(.0706,.0941,.1451),clamp(y/.88,0.,1.));
  vec2 e=vec2((q0.x/R.x-.5)/1., y/.6); base+=vec3(.886,.753,.478)*.07*max(0.,1.-length(e)/.78)*(1.-base);
  float below=step(floorY,p.y);
  if(stage>0.){ vec3 s=hall(vec2(q0.x,min(p.y,floorY)));
    if(below>.5){ float d=p.y-floorY, z=d/(R.y-floorY); vec3 m=hall(vec2(q0.x,floorY-d*1.25)); vec3 fl=mix(vec3(.075,.118,.243),vec3(.039,.063,.137),smoothstep(0.,.9,z));
      s=fl+m*(.62*exp(-d/70.)+.1*(1.-z)); }
    base=mix(base,s,stage); }
  base=mix(base, base*(.72+.36*slats(q0.x))*(1.-.35*pow(clamp(p.y/floorY,0.,1.),3.)), wall*(1.-below));
  base=mix(base, base*(.62+.5*exp(-(p.y-floorY)/90.)), below*floorK);
  vec3 lit=texture2D(softT,vec2(v.x,1.-v.y)).rgb;
  if(L.w>0.){ float dx=abs(p.x-L.x); float ends=1.-smoothstep(L.y-14.,L.y+2.,dx); float dy=abs(p.y-L.z); vec3 lc=mix(LC,LD,smoothstep(L.x-6.,L.x+6.,p.x));
    lit+=lc*L.w*ends*(exp(-dy*dy/1.3)*1.2+exp(-dy/7.)*.34+exp(-dy/38.)*.13); }
  vec3 b=base*dim; vec3 o=1.-(1.-b)*(1.-clamp(lit,0.,1.));
  o+=(h(gl_FragCoord.xy)-.5)*.007;
  float a=q0.y<V.y?V.z:1.; gl_FragColor=vec4(o*(q0.y<V.y?V.w:1.),a);
}`;
/** The soft light's own size, CSS px to its pixels: it has no edge a phone could show, and at half size costs a quarter. */
const SOFT_SCALE = 0.5;
/** A live screen left showing above a line: `alpha` of black over it, and `light` of the hall's own light (Room starting). */
export interface Cover {
  y: number;
  alpha: number;
  light: number;
}
export interface Rig {
  canvas: HTMLCanvasElement;
  /** False once the graphics context is gone: the caller falls back to the still backdrop. */
  draw(l: Light, t: number, box: { W: number; H: number; ox: number; scale: number }, cover?: Cover): boolean;
}
/** A picture the chip keeps between its programs. */
interface Kept {
  frame: WebGLFramebuffer;
  texture: WebGLTexture;
  w: number;
  h: number;
}
function makeRig(): Rig | null {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!g) return null;
  // Compiling and drawing the full-screen light shaders on the CPU can
  // outlast the entire handoff. Keep the same timed foreground and mask.
  if (isSoftwareGl(g)) {
    g.getExtension("WEBGL_lose_context")?.loseContext();
    return null;
  }
  const program = (frag: string, names: string[]) => {
    const pr = g.createProgram()!;
    for (const [type, src] of [[g.VERTEX_SHADER, "attribute vec2 a; varying vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0,1); }"], [g.FRAGMENT_SHADER, frag]] as const) {
      const s = g.createShader(type)!;
      g.shaderSource(s, src);
      g.compileShader(s);
      g.attachShader(pr, s);
    }
    g.bindAttribLocation(pr, 0, "a");
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
    return { pr, at: Object.fromEntries(names.map((n) => [n, g.getUniformLocation(pr, n)])) as Record<string, WebGLUniformLocation | null> };
  };
  const hall = program(HALL, ["R", "floorY"]);
  const soft = program(SOFT, ["R", "V", "T", "floorY", "floorK", "wall", "haze", "B[0]", "BW[0]", "G[0]", "GC[0]"]);
  const stage = program(STAGE, ["R", "V", "dim", "floorY", "floorK", "wall", "stage", "L", "LC", "LD", "ST", "hallT", "softT"]);
  if (!hall || !soft || !stage) return null;
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0);
  g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const keep = (unit: number): Kept => {
    const frame = g.createFramebuffer()!, texture = g.createTexture()!;
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, texture);
    for (const [k, to] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]] as const) g.texParameteri(g.TEXTURE_2D, k, to);
    g.bindFramebuffer(g.FRAMEBUFFER, frame);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, texture, 0);
    return { frame, texture, w: 0, h: 0 };
  };
  const hallKept = keep(0), softKept = keep(1);
  /** Draws the next program into one of the two, at this size. */
  const into = (unit: number, k: Kept, w: number, h: number) => {
    if (k.w !== w || k.h !== h) {
      g.activeTexture(g.TEXTURE0 + unit);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      k.w = w;
      k.h = h;
    }
    g.bindFramebuffer(g.FRAMEBUFFER, k.frame);
    g.viewport(0, 0, w, h);
  };
  const px = (n: number) => Math.max(1, Math.round(n));
  const pack = (c: string) => parseInt(c.slice(1), 16);
  const B = new Float32Array(40), BW = new Float32Array(40), G = new Float32Array(88), GC = new Float32Array(88);
  let hallKey = "";
  return {
    canvas,
    draw(l, t, { W, H, ox, scale }, cover) {
      if (g.isContextLost()) return false;
      const full = W + ox * 2, w = px(full * scale), h = px(H * scale);
      const key = `${full}|${l.floorY}|${scale}`;
      if ((l.stage ?? 0) > 0 && key !== hallKey) {
        hallKey = key;
        g.useProgram(hall.pr);
        into(0, hallKept, w, px(l.floorY * scale));
        g.uniform2f(hall.at["R"]!, full, H);
        g.uniform1f(hall.at["floorY"]!, l.floorY);
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
      g.useProgram(soft.pr);
      into(1, softKept, px(full * SOFT_SCALE), px(H * SOFT_SCALE));
      g.uniform2f(soft.at["R"]!, full, H);
      g.uniform4f(soft.at["V"]!, ox, 0, 0, 0);
      g.uniform1f(soft.at["T"]!, t / 1000);
      g.uniform1f(soft.at["floorY"]!, l.floorY);
      g.uniform1f(soft.at["floorK"]!, l.floor);
      g.uniform1f(soft.at["wall"]!, l.wall);
      g.uniform1f(soft.at["haze"]!, l.haze);
      for (const a of [B, BW, G, GC]) a.fill(0);
      l.beams.slice(0, 10).forEach((b, i) => {
        B.set([b.x, b.y, b.tx, b.ty], i * 4);
        BW.set([b.w0, b.w1, pack(b.c), Math.max(0, b.i)], i * 4);
      });
      l.glows.slice(0, 22).forEach((b, i) => {
        G.set([b.x, b.y, b.rx, b.ry], i * 4);
        GC.set([...rgb(b.c), Math.max(0, b.i)], i * 4);
      });
      g.uniform4fv(soft.at["B[0]"]!, B);
      g.uniform4fv(soft.at["BW[0]"]!, BW);
      g.uniform4fv(soft.at["G[0]"]!, G);
      g.uniform4fv(soft.at["GC[0]"]!, GC);
      g.drawArrays(g.TRIANGLES, 0, 3);

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      g.useProgram(stage.pr);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      g.viewport(0, 0, w, h);
      g.uniform1i(stage.at["hallT"]!, 0);
      g.uniform1i(stage.at["softT"]!, 1);
      g.uniform2f(stage.at["R"]!, full, H);
      g.uniform4f(stage.at["V"]!, ox, cover?.y ?? -1, cover?.alpha ?? 1, cover?.light ?? 1);
      g.uniform1f(stage.at["dim"]!, l.dim);
      g.uniform1f(stage.at["floorY"]!, l.floorY);
      g.uniform1f(stage.at["floorK"]!, l.floor);
      g.uniform1f(stage.at["wall"]!, l.wall);
      g.uniform1f(stage.at["stage"]!, l.stage ?? 0);
      g.uniform4f(stage.at["ST"]!, ...rgb(l.tone ?? HUE.cyan), l.toneI ?? 1);
      // On a screen wider than a phone the floor line still runs to its edges.
      g.uniform4f(stage.at["L"]!, l.line.x, (l.line.hw * full) / W, l.floorY, l.line.i);
      g.uniform3fv(stage.at["LC"]!, rgb(l.line.c));
      g.uniform3fv(stage.at["LD"]!, rgb(l.line.c2 ?? l.line.c));
      g.drawArrays(g.TRIANGLES, 0, 3);
      return true;
    },
  };
}
/**
 * The page's one light rig: made the first time a moment needs it and kept (phones limit how many graphics contexts a
 * page may open), handed to whichever moment is on screen. Nothing draws to it between moments.
 */
let rig: Rig | null | undefined;
export function takeRig(): Rig | null {
  if (rig === undefined || rig?.canvas.getContext("webgl")?.isContextLost()) {
    try {
      rig = makeRig();
    } catch {
      rig = null;
    }
  }
  return rig ?? null;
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
  /** true: Battery saver, nothing here. "still": Reduce Motion, whose held pictures keep their rings and sparks but never a flash. */
  off: boolean | "still",
  /** The column's left edge on a screen wider than a phone. */
  ox = 0,
  /** A phone marked slow: half the sparks. */
  few = false,
): Fx & { clear(): void } {
  canvas.width = (W + ox * 2) * dpr;
  canvas.height = H * dpr;
  const c = canvas.getContext("2d");
  // No canvas on this browser: the moment's words, cards and light still show, only its sparks and rings don't.
  if (!c) return new Proxy({} as Fx & { clear(): void }, { get: () => () => undefined });
  /** Something is on the canvas: an empty one is never cleared again. */
  let drawn = true;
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
      if (!drawn) return;
      drawn = false;
      c.setTransform(dpr, 0, 0, dpr, ox * dpr, 0);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.clearRect(-ox, 0, W + ox * 2, H);
      c.globalCompositeOperation = "lighter";
    },
    arc(x1, y1, x2, y2, o) {
      if (off === true) return;
      const { t, seed = 1, c: col = "#22E4FF", w = 1.6, i = 1, k = 1, rough = 0.16 } = o;
      if (i <= 0 || k <= 0) return;
      drawn = true;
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
      if (off === true) return;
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
      drawn = true;
      const k = since / 1000;
      for (let i = 0; i < (few ? n / 2 : n); i++) {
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
      if (off === true || o.i <= 0.002) return;
      drawn = true;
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
    flash(i, col = HUE.flash) {
      if (off || i <= 0.002) return;
      drawn = true;
      c.globalAlpha = clamp(i);
      c.fillStyle = col;
      c.fillRect(-ox, 0, W + ox * 2, H);
    },
    glowLine(pts, o) {
      if (off === true || (o.i ?? 1) <= 0 || pts.length < 2) return;
      drawn = true;
      const p = new Path2D();
      pts.forEach(([x, y], q) => (q ? p.lineTo(x, y) : p.moveTo(x, y)));
      stroke(p, o.c ?? "#22E4FF", o.w ?? 2, o.i ?? 1);
    },
    dot(x, y, r, i, col = "#22E4FF") {
      if (off === true || i <= 0.002) return;
      drawn = true;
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
  /** The moment's own column (the screen's width on a phone, at most STAGE_MAX_W) and height, CSS px. */
  W: number;
  H: number;
  /** The phone's top inset (notch, status bar): nothing readable stands above it. */
  top: number;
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
  /** How lit a piece is: 1 as it is, 0 black, over 1 brighter. Drawn with a black and a white layer, never a filter. */
  br?: number;
  /** Its reflection's own light, where that isn't `br`. */
  under?: number;
  clip?: string;
  text?: string;
  track?: number;
  /** A picture drawn on the piece's own canvas, again only when `key` changes. */
  paint?: { key: string; draw: (c: HTMLCanvasElement) => void };
}
export interface Tick {
  t: number;
  put: (key: string, p: Put) => void;
  fx: Fx;
  /** Room starting only: the live screen underneath, still showing above a line. */
  cover: (c: Cover) => void;
  /** Game to result only: a round hole in the dark, through which the live screen shows (null: none). */
  hole: (c: { x: number; y: number; r: number } | null) => void;
  /** How much of the whole moment shows: it fades away over the live screen behind it. */
  fade: (o: number) => void;
  /** How long the moment has waited at its hold (Room starting, for a slow deal), ms. */
  held: number;
}
export interface Scene<D> {
  id: string;
  /** The full length, ms, and the short form's. */
  ms: number;
  /** The states Reduce Motion fades between and Battery saver's lights rest at: [from, the time whose picture shows]. */
  holds: readonly (readonly [number, number])[];
  /** The later form: [time in the short form, time in the full one], straight lines between. */
  short?: readonly (readonly [number, number])[];
  /** The short form's held states: [from in the short form, the full form's time whose picture shows]. */
  shortHolds?: readonly (readonly [number, number])[];
  /** Battery saver shows the held states too, as Reduce Motion does: nothing in this moment moves. */
  stillOnSaver?: true;
  /** Black stands behind the light: over a live screen, a phone that can't draw the light still goes dark. */
  dark?: boolean;
  /** Held pictures that are the live screen itself (nothing of the moment's own): faded away to, not over. */
  clear?: readonly number[];
  render: (e: Env, d: D) => ReactNode;
  tick: (e: Env, d: D, k: Tick) => Light;
}
/** The full form's time for a time in the short one. */
export function warp(short: Scene<never>["short"], t: number): number {
  if (!short) return t;
  for (let i = 1; i < short.length; i++) {
    const a = short[i - 1]!, b = short[i]!;
    if (t <= b[0]) return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0] || 1));
  }
  return short[short.length - 1]![1];
}
/** One held light turning into the next (Battery saver). */
export const lerpLight = (a: Light, b: Light, k: number): Light => ({
  dim: mix(a.dim, b.dim, k),
  floorY: b.floorY,
  floor: mix(a.floor, b.floor, k),
  wall: mix(a.wall, b.wall, k),
  haze: 0,
  stage: mix(a.stage ?? 0, b.stage ?? 0, k),
  tone: k < 0.5 ? (a.tone ?? HUE.cyan) : (b.tone ?? HUE.cyan),
  toneI: mix(a.toneI ?? 1, b.toneI ?? 1, k),
  line: { ...b.line, hw: mix(a.line.hw, b.line.hw, k), i: mix(a.line.i, b.line.i, k) },
  beams: [...a.beams.map((x) => ({ ...x, i: x.i * (1 - k) })), ...b.beams.map((x) => ({ ...x, i: x.i * k }))],
  glows: [...a.glows.map((x) => ({ ...x, i: x.i * (1 - k) })), ...b.glows.map((x) => ({ ...x, i: x.i * k }))],
});
