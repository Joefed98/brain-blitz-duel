/* Orbit's worlds in three.js: one surface shader (terrain light, clouds, sea glint, night side), a scattering shell and lit rings.
   Used by the 3D look directly and by the 2D look to paint its sprites. */
import * as THREE from "three";
import { rng, noise2, clamp, lerp } from "./kit.js";
const T = new THREE.TextureLoader(), M = "./assets/orbit/maps/";
const tex = async (f, srgb) => { const t = await T.loadAsync(M + f + ".webp"); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = true; return t; };
export const WORLDS = {
  violet: { air: "#a77bff", h: 0.10, bump: 0.5, ring: { a: 1.42, b: 2.18, col: ["#d9c2ff", "#9b78d8", "#f3e6ff"], seed: 4 } },
  amber: { air: "#ffc27a", h: 0.10, bump: 0.5 },
  rose: { air: "#ff8fc0", h: 0.085, bump: 1.0 },
  ice: { air: "#8fdcff", h: 0.10, bump: 0.9, gloss: 0.5 },
  terran: { air: "#5fb4ff", h: 0.12, bump: 1.0, sea: 1, clouds: 1 },
  lava: { air: "#ff7a3a", h: 0.09, bump: 1.0, em: 1 },
  moon: { air: "#8890b8", h: 0.02, bump: 1.0 },
};
const black = () => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; };
const V = `varying vec3 vN; varying vec3 vP; varying vec2 vU; varying vec3 vO; void main(){ vU=uv; vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
const S = `uniform sampler2D mC,mN,mE,mK; uniform vec3 uSun,uC,uAir,uAmb,uLit,uRN; uniform float uBump,uSea,uGloss,uCl,uK,uFar,uDirect; uniform vec2 uRing; uniform sampler2D mR; uniform vec3 uAxis; uniform float uOrtho; uniform vec3 uView;
varying vec3 vN; varying vec3 vP; varying vec2 vU;
void main(){
  vec3 N0=normalize(vN), L=normalize(uSun-uC), V=uOrtho>.5?uView:normalize(cameraPosition-vP);
  vec3 E=normalize(cross(uAxis,N0)), Nn=normalize(cross(N0,E)); vec3 n=texture2D(mN,vU).xyz*2.-1.; n.xy*=uBump*uK; vec3 N=normalize(E*n.x+Nn*n.y+N0*n.z);
  vec3 col=texture2D(mC,vU).rgb; float nl0=dot(N0,L), nl=dot(N,L);
  float day=smoothstep(-.12,.28,nl0); float lit=max(nl,0.)*smoothstep(-.10,.12,nl0);
  float sh=1.; if(uRing.y>0.){ float dn=dot(L,uRN); float t=-dot(vP-uC,uRN)/dn; if(t>0.){ float r=length(vP+L*t-uC)/uRing.x; float u=(r-uRing.y)/1.; if(u>0.&&u<1.) sh=1.-.78*texture2D(mR,vec2(u,.5)).a; } }
  float k=0.; if(uCl>.5){ k=texture2D(mK,vU+vec2(.02,0.)).r; float ks=texture2D(mK,vU+vec2(.02,0.)+vec2(dot(E,L),dot(Nn,L))*.012).r; lit*=1.-.55*ks*(1.-k); }
  float sea=uSea*smoothstep(.02,.16,col.b-max(col.r,col.g*.82));
  vec3 H=normalize(L+V); float sp=pow(max(dot(N,H),0.),mix(38.,90.,sea))*(sea*1.3+uGloss*.35)*day;
  vec3 warm=mix(vec3(1.,.62,.38),vec3(1.),smoothstep(0.,.45,nl0));
  vec3 c=col*uLit*warm*lit*sh*1.55+col*uAmb+sp*uLit*(1.-k);
  if(uCl>.5) c=mix(c,vec3(1.)*(uLit*warm*(max(nl0,0.)*1.45+.03)+uAmb),k*.92);
  c+=texture2D(mE,vU).rgb*2.1*(1.-.35*day);
  float nv=max(dot(N0,V),0.); float rim=pow(1.-nv,2.6); c=mix(c,uAir*(.15+1.25*smoothstep(-.25,.7,nl0))*uLit,rim*.85*smoothstep(-.35,.35,nl0));
  float night=pow(1.-nv,4.)*(1.-smoothstep(-.35,.35,nl0)); c+=uAir*night*.10;
  gl_FragColor=vec4(c*uDirect,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const A = `uniform vec3 uSun,uC,uAir,uView; uniform float uR,uH,uOrtho,uGain; varying vec3 vP;
void main(){ vec3 V=uOrtho>.5?-uView:normalize(vP-cameraPosition), o=uOrtho>.5?vP+uView*uR*8.:cameraPosition; vec3 q=uC-o; float t=dot(q,V); vec3 cp=o+V*t; vec3 r=cp-uC; float d=length(r)/uR; vec3 L=normalize(uSun-uC);
  float nl=dot(normalize(r),L); float e=exp(-max(d-1.,0.)/uH*3.2)*step(.985,d); float edge=1.-smoothstep(.75,1.,(d-1.)/(uH*2.2)); float a=e*edge*(smoothstep(-.55,.75,nl)*1.15+.05)*uGain;
  gl_FragColor=vec4(mix(uAir,vec3(1.),.25*smoothstep(.2,1.,nl)*e)*a,a);
  #include <colorspace_fragment>
}`;
const R = `uniform sampler2D mR; uniform vec3 uSun,uC,uLit; uniform float uR,uIn; varying vec3 vP; varying vec3 vO;
void main(){ float r=length(vP-uC)/uR; float u=(r-uIn); vec4 t=texture2D(mR,vec2(u,.5)); vec3 L=normalize(uSun-uC); vec3 p=vP-uC; float b=dot(p,L); float d=length(p-L*b)/uR; float sh=b<0.?smoothstep(.93,1.05,d):1.; vec3 c=t.rgb*uLit*(.10+1.15*sh);
  gl_FragColor=vec4(c,t.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function ringTex(w) {
  const { fbm } = noise2(w.seed), c = document.createElement("canvas"); c.width = 1024; c.height = 4; const g = c.getContext("2d"), id = g.createImageData(1024, 4), C = w.col.map((h) => new THREE.Color(h).convertLinearToSRGB()), span = w.b - w.a;
  for (let i = 0; i < 1024; i++) { const u = i / 1023 / span, on = u <= 1 ? Math.min(1, u * 30, (1 - u) * 22) : 0, n = fbm(u * 26 + 3, 4.2, 5), m = fbm(u * 7 + 9, 1.7, 3); let a = on * clamp(0.62 + (n - 0.5) * 2.4 + (m - 0.5) * 1.8, 0.05, 0.97); if (u > 0.60 && u < 0.655) a *= 0.06; if (u > 0.86 && u < 0.875) a *= 0.15; const q = clamp(0.5 + (n - 0.5) * 2.4 + (m - 0.5)), A0 = C[q < 0.5 ? 1 : 0], B0 = C[q < 0.5 ? 0 : 2], t = q < 0.5 ? q * 2 : q * 2 - 1; for (let j = 0; j < 4; j++) { const o = (j * 1024 + i) * 4; id.data[o] = 255 * lerp(A0.r, B0.r, t); id.data[o + 1] = 255 * lerp(A0.g, B0.g, t); id.data[o + 2] = 255 * lerp(A0.b, B0.b, t); id.data[o + 3] = 255 * a; } }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** A world of radius `r` at `pos`, lit from `sun`. `axis` leans it, `turn` spins it. */
export async function planet(name, { r = 1, pos = [0, 0, 0], sun = [10, 10, 10], axis = [0.25, 1, 0.1], turn = 0, amb = "#0c1430", lit = [1, 0.97, 0.9], gain = 1, direct = 1, ortho = null, seg = 96, air = 1 } = {}) {
  const w = WORLDS[name], C = new THREE.Vector3(...pos), SUN = new THREE.Vector3(...sun), ax = new THREE.Vector3(...axis).normalize(), g = new THREE.Group(); g.position.copy(C);
  const [c, n, e, k] = await Promise.all([tex(name + "-c", true), tex(name + "-n"), w.em ? tex(name + "-e", true) : black(), w.clouds ? tex(name + "-k") : black()]);
  const mr = w.ring ? ringTex(w.ring) : black(), uL = new THREE.Vector3(...lit), Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
  const cam = { uOrtho: { value: ortho ? 1 : 0 }, uView: { value: new THREE.Vector3(...(ortho ?? [0, 0, 1])).normalize() } };
  const m = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: S, uniforms: { mC: { value: c }, mN: { value: n }, mE: { value: e }, mK: { value: k }, mR: { value: mr }, uSun: { value: SUN }, uC: { value: C }, uAir: { value: new THREE.Color(w.air) }, uAmb: { value: new THREE.Color(amb) }, uLit: { value: uL }, uBump: { value: 1 }, uK: { value: w.bump * 2.2 }, uSea: { value: w.sea ?? 0 }, uGloss: { value: w.gloss ?? 0 }, uCl: { value: w.clouds ?? 0 }, uFar: { value: 0 }, uDirect: { value: direct }, uRing: { value: new THREE.Vector2(r, w.ring ? w.ring.a : 0) }, uRN: { value: ax }, uAxis: { value: ax }, ...cam } });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, seg * 2, seg), m); s.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn)); g.add(s);
  const a = new THREE.Mesh(new THREE.SphereGeometry(r * (1 + w.h * 2.4), 96, 64), new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: A, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { uSun: { value: SUN }, uC: { value: C }, uAir: { value: new THREE.Color(w.air) }, uR: { value: r }, uH: { value: w.h }, uGain: { value: gain * air }, ...cam } })); g.add(a);
  if (w.ring) { const q = new THREE.Mesh(new THREE.RingGeometry(r * w.ring.a, r * w.ring.b, 256, 1), new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: R, transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { mR: { value: mr }, uSun: { value: SUN }, uC: { value: C }, uLit: { value: uL }, uR: { value: r }, uIn: { value: w.ring.a } } })); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), ax); q.renderOrder = 2; g.add(q); }
  g.userData = { surface: s, air: a, turn: (t) => s.quaternion.copy(Q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), t)) }; return g;
}
let rr = null;
/** The 2D look's sprite: a world seen flat on, `px` css pixels across its box, `half` radii shown each side. */
export async function planetSprite(name, { px = 200, half = 1.35, ss = 2, sun, axis, turn, amb, lit, air }) {
  const n = Math.round(px * ss); rr ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); rr.setPixelRatio(1); rr.setSize(n, n, false); rr.setClearColor(0, 0); rr.toneMapping = THREE.NeutralToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 50); cam.position.z = 10; sc.add(await planet(name, { sun, axis, turn, amb, lit, air, ortho: [0, 0, 1], seg: 160 })); rr.render(sc, cam);
  const c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").drawImage(rr.domElement, 0, 0); return c;
}
const SUNF = `uniform float uSeed,uGain,uFlare,uDisc,uEnd,uDet,uFall,uBody; varying vec2 vU; uniform float uHalf;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*n3(p); p=p*2.03+1.7; a*=.55; } return s; }
void main(){ vec2 p=(vU-.5)*2.*uHalf; float d=length(p), an=atan(p.y,p.x); vec3 c=vec3(0.); float al=0.;
  float aa=fwidth(d)*1.2; float disc=(1.-smoothstep(1.-aa,1.+aa,d))*uDisc;
  if(disc>0.){ float z=sqrt(max(1.-d*d,0.)); vec3 s=vec3(p,z)+uSeed; s*=uDet; vec3 q=s+.35*vec3(fb(s*3.),fb(s*3.+4.),fb(s*3.+8.)); float g=fb(q*9.), b=fb(q*2.6), cell=abs(fb(s*17.)-.5); float v=.30+g*.62+b*.45-smoothstep(.62,.74,b)*.25; float limb=pow(z,.42); vec3 k=mix(vec3(.80,.13,.0),vec3(1.,.42,.04),smoothstep(.42,.82,v)); k=mix(k,vec3(1.,.80,.30),smoothstep(.78,1.12,v)); k=mix(k,vec3(1.,.95,.70),smoothstep(.0,.10,.10-cell)*.22); k*=k*1.12; k*=.55+.85*limb; k+=vec3(1.,.45,.08)*pow(1.-z,3.)*.8; c=k*uBody*disc; al=disc; }
  float o=max(d-1.,0.); vec2 u=p/max(d,.001); float st=fb(vec3(u*3.2,o*.7+uSeed)), st2=fb(vec3(u*11.,o*.35+uSeed*2.)); float of=o*uFall; float cor=exp(-of*(2.2-1.5*st*uFlare))*(.55+.9*st)+exp(-of*9.)*.9+.30*exp(-of*1.1)*st2*uFlare; float pr=smoothstep(.60,.86,fb(vec3(u*4.6,o*3.2-uSeed)))*exp(-o*7.)*1.6;
  float fade=1.-smoothstep(uEnd*.45,uEnd,d); vec3 hz=mix(vec3(1.,.36,.07),vec3(1.,.80,.42),exp(-of*3.4)); c+=(1.-disc)*(hz*cor*.85+vec3(1.,.42,.12)*pr)*fade*uGain; al=max(al,(1.-disc)*clamp(cor*fade*uGain*.55,0.,1.));
  gl_FragColor=vec4(c,al);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function sunMaterial({ seed = 3, gain = 1, flare = 1, disc = 1, half = 3 } = {}) {
  return new THREE.ShaderMaterial({ vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: SUNF, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uSeed: { value: seed }, uGain: { value: gain }, uFlare: { value: flare }, uDisc: { value: disc }, uHalf: { value: half }, uEnd: { value: half }, uDet: { value: 1 }, uFall: { value: 1 }, uBody: { value: 1.12 } } });
}
export function sunSprite({ px = 600, half = 3, ss = 2, ...o }) {
  const n = Math.round(px * ss); rr ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); rr.setPixelRatio(1); rr.setSize(n, n, false); rr.setClearColor(0, 0); rr.toneMapping = THREE.NoToneMapping;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 50); cam.position.z = 10; sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sunMaterial({ half, ...o }))); rr.render(sc, cam);
  const c = document.createElement("canvas"); c.width = c.height = n; c.getContext("2d").drawImage(rr.domElement, 0, 0); return c;
}
