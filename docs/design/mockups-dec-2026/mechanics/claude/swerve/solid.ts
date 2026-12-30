/** Solid stone and a ship that can roll, for Swerve's scenes: drawn through the game's own camera (sv4Point) into a layer the renderer then lays down in depth order. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as T from "three";
import { rand } from "../_rig/kit";

export const W = 390, H = 792, VP = 262, BACK = 57, FOCAL = 550;
/** The eye: its x and y (u) and its height over them. World units here are the screen's own: z = −0.3 × the sim's distance ahead. */
export interface Eye { x: number; y: number; up: number }
let gl: T.WebGLRenderer | null = null;
const camera = new T.PerspectiveCamera();
camera.matrixAutoUpdate = true;
export function layer(eye: Eye, objects: T.Object3D[]): HTMLCanvasElement {
  if (!gl) { gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(devicePixelRatio); gl.setSize(W, H, false); gl.setClearColor(0, 0); }
  const n = 1.5, f = 3000;
  camera.projectionMatrix.set((2 * FOCAL) / W, 0, 0, 0, 0, (2 * FOCAL) / H, -(1 - (2 * VP) / H), 0, 0, 0, -(f + n) / (f - n), (-2 * f * n) / (f - n), 0, 0, -1, 0);
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  camera.position.set(eye.x, eye.y + eye.up, BACK);
  camera.updateMatrixWorld(true);
  const scene = new T.Scene();
  scene.add(...objects);
  gl.render(scene, camera);
  return gl.domElement;
}

const NOISE = /* glsl */ `
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 #define Q(A,B,C) h3(i+vec3(A,B,C)).x
 return mix(mix(mix(Q(0,0,0),Q(1,0,0),f.x),mix(Q(0,1,0),Q(1,1,0),f.x),f.y),mix(mix(Q(0,0,1),Q(1,0,1),f.x),mix(Q(0,1,1),Q(1,1,1),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float edge(vec3 p){vec3 g=floor(p),f=fract(p);float a=9.,b=9.;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec3 o=vec3(i,j,k);vec3 r=o+h3(g+o)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
`;
const VERT = /* glsl */ `varying vec3 vP;varying vec3 vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LIGHT = /* glsl */ `
uniform vec4 uHot[6];uniform float uRim;uniform float uFog;uniform float uAlpha;uniform vec3 uTint;
vec3 shade(vec3 base,vec3 n,vec3 v,float ao){
 float key=max(0.,dot(n,normalize(vec3(-.55,.75,.62))));
 float rim=pow(max(0.,dot(n,normalize(vec3(.9,.1,-.25)))),1.4);
 float up=.5+.5*n.y;
 vec3 c=base*(vec3(.17,.14,.24)*(.4+.6*up)+vec3(1.04,1.02,1.08)*pow(key,1.5)*.95+vec3(.34,.2,.8)*rim*uRim);
 return c*ao;}
vec3 heat(vec3 w){vec3 s=vec3(0.);for(int i=0;i<6;i++){if(uHot[i].w<=0.)continue;float d=distance(w,uHot[i].xyz)/uHot[i].w;s+=vec3(.25,.95,1.)*exp(-d*2.2)*1.1+vec3(1.)*exp(-d*d*9.);}return s;}
`;
const FRAG = /* glsl */ `${NOISE}${LIGHT}
varying vec3 vP;varying vec3 vW;
uniform float uR;uniform float uIron;uniform float uSeed;uniform vec3 uVein;uniform float uVeinHot;uniform float uHole;uniform vec2 uHoleAt;uniform float uThrough;uniform float uZ;uniform float uSide;uniform float uSeam;uniform float uDetail;uniform float uOpen;
void main(){
 float hd=distance(vW.xy,uHoleAt)+(fbm(vec3(vW.xy*.35,uSeed))-.5)*2.2;
 if(uHole>0.&&hd<uHole&&(vW.z>uZ||uThrough>.5))discard;
 if(uSide!=0.&&vP.x*uSide<0.)discard;
 vec3 p=vP/uR;vec3 q=p*uDetail+uSeed;
 vec3 e=vec3(.012,0.,0.);
 float f0=fbm(q*2.6);
 vec3 gr=(vec3(fbm((q+e.xyy*3.)*2.6),fbm((q+e.yxy*3.)*2.6),fbm((q+e.yyx*3.)*2.6))-f0)/.036;
 float g0=n3(q*13.);vec3 gg=(vec3(n3(q*13.+vec3(.3,0,0)),n3(q*13.+vec3(0,.3,0)),n3(q*13.+vec3(0,0,.3)))-g0)/.3;
 vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));
 mat3 m=mat3(viewMatrix);
 vec3 lo=vec3(n3(q*1.6+e.xyy*6.),n3(q*1.6+e.yxy*6.),n3(q*1.6+e.yyx*6.))-n3(q*1.6);vec3 bump=uIron>.5?gr*.13+lo*7.5+gg*.07:gr*.26+gg*.22;
 n=normalize(n-(bump-n*dot(bump,n)));
 vec3 v=normalize(cameraPosition-vW);
 float ao=.45+.9*smoothstep(.25,.62,f0);
 vec3 c;
 float ed=edge(q*1.35+(f0-.5)*.55);
 if(uIron>.5){
  vec3 base=mix(vec3(.4,.39,.45),vec3(.62,.6,.63),smoothstep(.3,.7,f0));
  base=mix(base,vec3(.56,.36,.27),smoothstep(.52,.72,fbm(q*1.7+9.))*.75);
  c=shade(base,n,v,ao)+pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.5,.8,.4)))),14.)*vec3(.3,.29,.34);
 }else{
  vec3 base=mix(vec3(.27,.23,.33),vec3(.62,.55,.63),smoothstep(.32,.68,f0));
  c=shade(base,n,v,ao*mix(.35,1.,smoothstep(0.,.1,ed)));
  float mask=smoothstep(.47,.62,fbm(q*1.1+3.3+uSeed));
  float w=.006+.04*pow(n3(q*3.),1.6);
  float vein=(1.-smoothstep(w*.45,w,ed))*mask,halo=exp(-ed*13.)*mask;
  c+=vec3(.05,.72,.6)*halo*.55;c=mix(c,vec3(.45,1.,.9),vein);
  float d=distance(p,uVein);
  if(uVeinHot>0.){float arms=exp(-ed*(9.+d*30.))*exp(-d*2.4);float core=exp(-d*d*70.);
   c+=uVeinHot*(vec3(.1,.95,.8)*(arms*1.5+exp(-d*7.)*.7)+vec3(.9,1.,1.)*core*1.2);}
  if(uSeam>0.){float s=abs(p.x+(n3(vec3(p.y*5.,p.z*5.,uSeed))-.5)*.09*step(uSide*uSide,.5));
   c=mix(c,vec3(.72,1.,.95),(1.-smoothstep(.012,.024,s))*uSeam);c+=vec3(.06,.85,.72)*exp(-s*17.)*uSeam*.9;}
 }
 if(uHole>0.&&(vW.z>uZ||uThrough>.5)){float r=max(0.,hd-uHole);c+=(vec3(.2,.95,1.)*exp(-r*.32)*1.1+vec3(1.)*exp(-r*1.3))*uOpen;c*=mix(1.,.55,exp(-abs(r-5.)*.5));}
 c+=heat(vW)*(.35+f0);
 c=mix(c,vec3(.23,.12,.45),uFog)*uTint;
 gl_FragColor=vec4(c*uAlpha,uAlpha);
}`;
const TUBE = /* glsl */ `${NOISE}${LIGHT}
varying vec3 vP;varying vec3 vW;uniform float uSeed;uniform float uEnd;uniform float uStart;uniform float uMelt;uniform float uOpen;
void main(){
 if(vW.z<uEnd)discard;
 float a=atan(vP.y,vP.x);vec3 q=vec3(cos(a)*1.5,sin(a)*1.5,vP.z*.085)+uSeed;
 float f0=fbm(q*2.2);vec3 e=vec3(.05,0.,0.);
 vec3 gr=(vec3(fbm((q+e.xyy)*2.2),fbm((q+e.yxy)*2.2),fbm((q+e.yyx)*2.2))-f0)/.05;
 vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));vec3 v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;
 n=normalize(n-(gr-n*dot(gr,n))*.62);
 float far=max(0.,vW.z-uEnd);
 vec3 toEnd=normalize(vec3(-vW.x*.2,-vW.y*.2,-1.));
 vec3 base=mix(vec3(.2,.16,.27),vec3(.6,.53,.62),smoothstep(.3,.7,f0));
 float ed=edge(q*1.5+(f0-.5)*.5);
 float depth=(uStart-vW.z);
 float outside=exp(-max(0.,depth)*.045);
 vec3 c=base*(vec3(.13,.1,.2)+vec3(.4,.78,.92)*pow(max(0.,dot(n,toEnd)),.8)*(.35+2.2*exp(-far*.02))+vec3(.8,.75,.8)*outside*max(0.,dot(n,normalize(vec3(-.5,.8,.5)))));
 c*=.4+.9*smoothstep(.02,.16,ed);
 float w=.012+.06*pow(n3(q*3.),1.7);float vein=(1.-smoothstep(w*.35,w,ed))*smoothstep(.36,.52,fbm(q*1.2+4.));float pulse=.72+.28*sin(vP.z*.14+uSeed*3.);
 c+=vec3(.05,.7,.6)*exp(-ed*9.)*.6*pulse*smoothstep(.36,.52,fbm(q*1.2+4.));c=mix(c,vec3(.5,1.,.92),vein*pulse);
 // The cut is still molten close behind the beam, and cools down the tunnel.
 float hot=exp(-far*.05)*uMelt;float drip=smoothstep(.35,.75,fbm(vec3(q.xy*2.,vP.z*.03)));
 c+=vec3(.12,.75,.95)*hot*(.5+drip)+vec3(.9,1.,1.)*pow(hot,2.2)*(.35+.9*drip);
 c+=vec3(.55,.35,.95)*uOpen*exp(-far*.03)*.8;
 gl_FragColor=vec4(c,1.);
}`;
const CAP = /* glsl */ `${NOISE}varying vec3 vP;varying vec3 vW;uniform float uSeed;uniform float uR2;uniform float uT;
void main(){float r=length(vP.xy)/uR2;float f=fbm(vec3(vP.xy*.32,uT*1.6+uSeed));float ed=edge(vec3(vP.xy*.2,uSeed+uT*.4));
 vec3 c=mix(vec3(.02,.35,.5),vec3(.3,.95,1.),smoothstep(.2,.7,f));c=mix(c,vec3(1.),exp(-r*r*5.)+.6*(1.-smoothstep(0.,.09,ed)));c*=mix(1.15,.55,smoothstep(.55,1.,r));gl_FragColor=vec4(c,1.);}`;
const INNER = /* glsl */ `${NOISE}vec3 cellOf(vec3 p){vec3 g=floor(p),f=fract(p),c=vec3(0.);float a=9.;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec3 o=vec3(i,j,k);vec3 r=o+h3(g+o)-f;float d=dot(r,r);if(d<a){a=d;c=h3(g+o+17.)+vec3(0.,0.,r.y+r.z*.6);}}return c;}varying vec3 vP;varying vec3 vW;uniform float uR;uniform float uSeed;uniform float uGlow;uniform float uAlpha;
void main(){vec3 p=vP/uR;float r=length(p.yz);vec3 q=vec3(0.,p.yz*4.6)+uSeed;float ed=edge(q);vec3 cell=cellOf(q);float f=fbm(q*1.7);
 vec3 stone=mix(vec3(.16,.13,.22),vec3(.5,.45,.54),f)*(.5+.7*step(.5,cell.y));
 vec3 crys=mix(vec3(.05,.62,.66),vec3(.55,1.,.93),f*1.1)*(.35+.55*cell.x+.45*cell.z)+vec3(.75,1.,.97)*(1.-smoothstep(0.,.05,ed))*.35;
 float k=smoothstep(.9,.62,r+(f-.5)*.5);vec3 c=mix(stone,crys,k);c+=vec3(.75,1.,.96)*exp(-r*r*16.)*uGlow*.8+vec3(.1,.9,.8)*exp(-abs(r-.72)*14.)*.35;gl_FragColor=vec4(c*uAlpha,uAlpha);}`;

/** A boulder's outline: a ball planed flat in places and roughened, never outside its radius. */
function radiusOf(seed: number, cuts = 26) {
  const r = rand(seed), planes = Array.from({ length: cuts }, () => { const z = r() * 2 - 1, a = r() * 6.283, s = Math.sqrt(1 - z * z); return { n: new T.Vector3(Math.cos(a) * s, Math.sin(a) * s, z), c: 0.9 + r() * 0.08 }; });
  const ph = Array.from({ length: 6 }, () => r() * 6.28);
  return (d: T.Vector3) => { let k = 1; for (const p of planes) { const q = d.dot(p.n); if (q > 0.2) k = Math.min(k, p.c / q); } return k * (0.985 + 0.007 * Math.sin(d.x * 9 + ph[0]!) * Math.sin(d.y * 11 + ph[1]!) + 0.008 * Math.sin(d.z * 17 + ph[2]!) * Math.sin(d.x * 21 + ph[3]!)); };
}
export interface Hot { x: number; y: number; z: number; r: number }
const hots = (h: Hot[] = []) => Array.from({ length: 6 }, (_, i) => (h[i] ? new T.Vector4(h[i]!.x, h[i]!.y, h[i]!.z, h[i]!.r) : new T.Vector4(0, 0, 0, 0)));
export interface RockSet { fog?: number; alpha?: number; hot?: Hot[]; vein?: number; hole?: { r: number; x: number; y: number; through: boolean; hot: number; z?: number }; seam?: number; tint?: number }
export interface Rock { mesh: T.Mesh; set(o: RockSet): T.Mesh }
export function rock(R: number, seed: number, o: { iron?: boolean; detail?: number; side?: number; vein?: [number, number, number]; long?: number; seg?: number } = {}): Rock {
  const g = new T.IcosahedronGeometry(1, o.seg ?? 40), p = g.attributes.position!, of = radiusOf(seed), d = new T.Vector3();
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const k = of(d) * R; p.setXYZ(i, d.x * k, d.y * k, d.z * k * (o.long ?? 1)); }
  const u: any = { uFog: { value: 0 }, uAlpha: { value: 1 }, uTint: { value: new T.Vector3(1, 1, 1) }, uRim: { value: 0.6 }, uHot: { value: hots() }, uR: { value: R }, uIron: { value: o.iron ? 1 : 0 }, uSeed: { value: seed * 1.37 }, uVein: { value: new T.Vector3(...(o.vein ?? [9, 9, 9])) }, uVeinHot: { value: 0 }, uHole: { value: 0 }, uHoleAt: { value: new T.Vector2() }, uThrough: { value: 0 }, uZ: { value: 0 }, uSide: { value: o.side ?? 0 }, uSeam: { value: 0 }, uDetail: { value: o.detail ?? 2 }, uOpen: { value: 0 } };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, side: T.FrontSide }));
  return { mesh, set(q) { u.uFog.value = q.fog ?? 0; u.uAlpha.value = q.alpha ?? 1; u.uHot.value = hots(q.hot); u.uVeinHot.value = q.vein ?? 0; u.uSeam.value = q.seam ?? 0; u.uTint.value.setScalar(q.tint ?? 1); u.uHole.value = q.hole?.r ?? 0; if (q.hole) { u.uHoleAt.value.set(q.hole.x, q.hole.y); u.uThrough.value = q.hole.through ? 1 : 0; u.uOpen.value = q.hole.hot; } u.uZ.value = q.hole?.z ?? mesh.position.z; return mesh; } };
}
/** One half of a rock split down x = 0, with its lit inside. */
export function half(R: number, seed: number, side: 1 | -1, detail = 2) {
  const outer = rock(R, seed, { side, detail }), of = radiusOf(seed), pts: number[] = [], idx: number[] = [];
  pts.push(0, 0, 0);
  for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, d = new T.Vector3(0, Math.sin(a), Math.cos(a)), k = of(d) * R; pts.push(0, d.y * k, d.z * k); if (i) idx.push(0, i, i + 1); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pts, 3)); g.setIndex(idx);
  const u = { uR: { value: R }, uSeed: { value: seed * 1.37 }, uGlow: { value: 1 }, uAlpha: { value: 1 } };
  const cap = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: INNER, uniforms: u, side: T.DoubleSide, transparent: true }));
  const group = new T.Group(); group.add(outer.mesh, cap);
  return { group, set(q: RockSet & { glow?: number }) { outer.set(q); u.uGlow.value = q.glow ?? 1; u.uAlpha.value = q.alpha ?? 1; return group; } };
}
/** The bored tunnel: from z = start back to `end`, still white-hot behind the beam. */
export function tunnel(r: number, length: number, seed: number) {
  const g = new T.CylinderGeometry(r, r, length, 72, 90, true); g.rotateX(Math.PI / 2);
  const p = g.attributes.position!, q = rand(seed), ph = Array.from({ length: 8 }, () => q() * 6.28);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), k = (1 + 0.55 * Math.max(0, 1 - (length / 2 - z) / 16) ** 2) * (1 + 0.05 * Math.sin(a * 3 + z * 0.11 + ph[0]!) + 0.05 * Math.sin(a * 5 - z * 0.23 + ph[1]!) + 0.035 * Math.sin(a * 9 + z * 0.6 + ph[2]!)); p.setXYZ(i, x * k, y * k, z - length / 2); }
  const u: any = { uSeed: { value: seed * 2.1 }, uEnd: { value: 0 }, uStart: { value: 0 }, uMelt: { value: 1 }, uOpen: { value: 0 }, uHot: { value: hots() }, uFog: { value: 0 }, uAlpha: { value: 1 }, uTint: { value: new T.Vector3(1, 1, 1) }, uRim: { value: 0.6 } };
  const mesh = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: TUBE, uniforms: u, side: T.DoubleSide }));
  const cu = { uSeed: { value: seed }, uR2: { value: r * 1.12 }, uT: { value: 0 } };
  const cap = new T.Mesh(new T.CircleGeometry(r * 1.12, 40), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: CAP, uniforms: cu }));
  return { set(x: number, y: number, start: number, end: number, o: { melt: number; cap: boolean; open: number; t: number }) { mesh.position.set(x, y, start); cap.position.set(x, y, end + 0.5); cap.visible = o.cap; u.uStart.value = start; u.uEnd.value = end; u.uMelt.value = o.melt; u.uOpen.value = o.open; cu.uT.value = o.t; return [mesh, cap]; } };
}

/** The gold ship as a solid: the signed picture laid back on the hull it was taken of, with thickness, so that it can roll. */
export function ship(img: HTMLImageElement) {
  const c = document.createElement("canvas"); c.width = img.naturalWidth || img.width; c.height = img.naturalHeight || img.height;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, step = 4, nx = Math.floor(c.width / step), ny = Math.floor(c.height / step);
  const solid = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && d[(j * step * c.width + i * step) * 4 + 3]! > 90;
  const dist = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (solid(i, j)) { let m = 9; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) if (!solid(i + a, j + b)) m = Math.min(m, Math.hypot(a, b)); dist[j * nx + i] = m; }
  // From a px of the picture (207 px wide about the hull's centre) back to the flat hull, down the ray it was seen along.
  const UP = 35.65, k = 207 / c.width;
  const back = (px: number, py: number) => { const dx = ((px - c.width / 2) * k) / FOCAL, sy = 262 + (UP * FOCAL) / BACK + (py - c.height / 2) * k, dy = -(sy - VP) / FOCAL; const s = -UP / dy; return [dx * s, BACK - s] as const; };
  const build = (sign: 1 | -1) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], at = new Map<number, number>();
    const vert = (i: number, j: number) => { const key = j * nx + i, had = at.get(key); if (had !== undefined) return had; const [X, Z] = back(i * step, j * step), e = dist[key] ?? 0, body = Math.exp(-((X / 2.6) ** 2)) * 1.25; pos.push(X, sign * Math.min(1, e / 4) * (0.42 + body), Z); uv.push((i * step) / c.width, 1 - (j * step) / c.height); const id = pos.length / 3 - 1; at.set(key, id); return id; };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) if (solid(i, j) && solid(i + 1, j) && solid(i, j + 1) && solid(i + 1, j + 1)) { const a = vert(i, j), b = vert(i + 1, j), e = vert(i, j + 1), f = vert(i + 1, j + 1); idx.push(a, e, b, b, e, f); }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.NoColorSpace; tex.anisotropy = 8;
  const mat = (under: number) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: tex }, uUnder: { value: under }, uLit: { value: new T.Vector4(0, 0, 0, 0) } }, vertexShader: `varying vec2 vU;varying vec3 vN;varying vec3 vW;void main(){vU=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `varying vec2 vU;varying vec3 vN;varying vec3 vW;uniform sampler2D map;uniform float uUnder;uniform vec4 uLit;void main(){vec4 c=texture2D(map,vU);vec3 n=normalize(vN)*(uUnder>.5?-1.:1.);float k=.42+.72*max(0.,dot(n,normalize(vec3(-.35,.85,.4))));vec3 q=mix(c.rgb,c.rgb*vec3(.72,.6,.62),uUnder)*k+vec3(.25,.12,.5)*pow(max(0.,dot(n,vec3(.95,-.1,.2))),2.)*.35;q+=uLit.rgb*uLit.a*(.3+.7*max(0.,dot(n,normalize(vec3(0.,.3,-1.)))));gl_FragColor=vec4(q,1.);}` });
  const group = new T.Group(); group.add(new T.Mesh(build(1), mat(0)), new T.Mesh(build(-1), mat(1)));
  for (const s of [-1, 1]) {
    const pod = new T.Mesh(new T.CylinderGeometry(1.05, 0.95, 3.4, 20), new T.MeshBasicMaterial({ color: "#1d2540" })); pod.rotation.x = Math.PI / 2; pod.position.set(s * 2, -0.75, 2.6);
    const ring = new T.Mesh(new T.TorusGeometry(1.0, 0.2, 10, 24), new T.MeshBasicMaterial({ color: "#5a6f96" })); ring.position.set(s * 2, -0.75, 4.3);
    const glow = new T.Mesh(new T.CircleGeometry(0.9, 24), new T.MeshBasicMaterial({ color: "#f2feff" })); glow.position.set(s * 2, -0.75, 4.36);
    group.add(pod, ring, glow);
  }
  return group;
}
