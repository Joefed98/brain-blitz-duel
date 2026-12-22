/* Iron Wall, look B: drawn by the repo's own 3D engine (src/lib/three/host.ts and projection.ts) from the Blender models. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createHost } from "@/lib/three/host";
import { cameraMatrices } from "@/lib/three/projection";
import { W, H, TAU, SS, world, canvas, mount, rng, lerp, noise2 } from "./kit.js";
import { CAM, PT, at, reload, cross, charge } from "./bastion.js";
window.__DUELZ_3D_FULL__ = true;
const A = "./assets/bastion/", V3 = (p) => new THREE.Vector3(p[0], p[2], -p[1]), SUN = V3([0.86, 0.10, 0.52]).normalize();
const SKY = `uniform vec3 uS; varying vec3 vD;
float h2(vec2 p){ p=fract(p*vec2(.3183099,.3678794)+.1); p*=17.; return fract(p.x*p.y*(p.x+p.y)*7.13); }
float n2(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p,int o){ float a=.5,s=0.; mat2 m=mat2(.8,.6,-.6,.8); for(int i=0;i<8;i++){ if(i>=o)break; s+=a*n2(p); p=m*p*2.03+3.1; a*=.5; } return s; }
float dens(vec2 p){ vec2 w=vec2(fb(p*.7+4.,4),fb(p*.7+9.,4)); return smoothstep(.47,.72,fb(p+w*1.1,8)); }
vec3 sky(vec3 d){ float y=max(d.y,0.); float s=max(dot(d,uS),0.); float az=max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(uS.x,0.,uS.z))),0.);
 vec3 c=mix(vec3(.36,.47,.62),vec3(.045,.13,.34),smoothstep(0.,.34,y)); c=mix(c,vec3(1.25,.80,.42),exp(-y*11.)*(.12+.8*pow(az,1.8))); c+=vec3(1.,.62,.30)*pow(s,5.)*.45;
 if(d.y>.0){ vec2 p=d.xz/(d.y+.13)*1.05+vec2(1.7,3.4); float k=dens(p), l=dens(p+uS.xz*.16); float lit=clamp(.62+(k-l)*1.5,0.,1.); vec3 cc=mix(vec3(.215,.235,.31),vec3(1.22,.98,.74),lit*lit); c=mix(c,cc,k*.94*smoothstep(.0,.05,d.y)); } return c; }`;
const dome = (mat, r) => new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), mat);
const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uS: { value: SUN } }, vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: SKY + `void main(){ vec3 d=normalize(vD); vec3 c=d.y<0.?mix(vec3(.42,.36,.27),vec3(.15,.12,.08),clamp(-d.y*3.,0.,1.)):sky(d); gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
const tl = new THREE.TextureLoader(), tex = async (n, { srgb = true, flip = true, aniso = 8, rep = false } = {}) => { const t = await tl.loadAsync(A + n); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = flip; t.anisotropy = aniso; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const bin = async (n) => new Float32Array(await (await fetch(A + n + ".bin")).arrayBuffer());
const N = noise2(8);
export async function scene3() {
  const cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; world().append(cv);
  const host = createHost(cv, () => {}), { renderer, scene, camera } = host; host.setCamera(cameraMatrices(CAM, W, H)); renderer.setPixelRatio(SS); renderer.setSize(W, H, false); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
  // Light: a low sun from the right, the whole sky for fill, and the sky again in every bit of metal and water.
  const es = new THREE.Scene(); es.add(dome(skyMat(), 50)); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, 0.02).texture; scene.environmentIntensity = 0.80;
  const sun = new THREE.DirectionalLight("#ffca8a", 8.2); sun.position.copy(SUN).multiplyScalar(90).add(V3([0, 27, 0])); sun.target.position.copy(V3([0, 27, 0])); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 10, far: 190 }); sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 2.2; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.035; scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight("#8fb2f0", "#5b4a30", 0.45));
  const sky = dome(skyMat(), 1000); sky.position.set(0, 8.5, 0); sky.renderOrder = -10; scene.add(sky); scene.fog = new THREE.Fog("#9fb0c4", 70, 900);
  // Ground.
  const g = await bin("ground"), nx = 420, ny = 620, G = new THREE.BufferGeometry(), P = new Float32Array(nx * ny * 3), U = new Float32Array(nx * ny * 2); for (let i = 0; i < nx * ny; i++) { P.set(g.subarray(i * 5, i * 5 + 3), i * 3); U.set(g.subarray(i * 5 + 3, i * 5 + 5), i * 2); }
  const ix = new Uint32Array((nx - 1) * (ny - 1) * 6); for (let j = 0, k = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ix.set([a, a + 1, a + nx + 1, a, a + nx + 1, a + nx], k); k += 6; } G.setAttribute("position", new THREE.BufferAttribute(P, 3)); G.setAttribute("uv", new THREE.BufferAttribute(U, 2)); G.setIndex(new THREE.BufferAttribute(ix, 1)); G.computeVertexNormals();
  const gm = new THREE.MeshStandardMaterial({ map: await tex("ground-c.webp"), normalMap: await tex("ground-n.webp", { srgb: false }), roughness: 0.93, envMapIntensity: 0.8 }); gm.normalScale.set(1.2, 1.2); const gr = new THREE.Mesh(G, gm); gr.receiveShadow = true; gr.castShadow = true; scene.add(gr);
  // Water: small ripples over the sky's reflection.
  const Q = 384, hh = new Float32Array(Q * Q), nc = document.createElement("canvas"); nc.width = nc.height = Q; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) hh[y * Q + x] = N.fbm(x * 0.028, y * 0.028, 4) + 0.35 * N.fbm(x * 0.10 + 40, y * 0.10, 2); { const c = nc.getContext("2d"), d = c.createImageData(Q, Q), at_ = (x, y) => hh[Math.min(Q - 1, Math.max(0, y)) * Q + Math.min(Q - 1, Math.max(0, x))]; for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const k = (y * Q + x) * 4; d.data[k] = 128 - (at_(x + 1, y) - at_(x - 1, y)) * 1500; d.data[k + 1] = 128 - (at_(x, y + 1) - at_(x, y - 1)) * 1500; d.data[k + 2] = 235; d.data[k + 3] = 255; } c.putImageData(d, 0, 0); }
  const nt = new THREE.CanvasTexture(nc); nt.wrapS = nt.wrapT = THREE.MirroredRepeatWrapping; nt.repeat.set(9, 4); nt.anisotropy = 8; const wm = new THREE.MeshStandardMaterial({ color: "#123036", roughness: 0.09, metalness: 0.0, normalMap: nt, envMapIntensity: 1.25 }); wm.normalScale.set(0.055, 0.055); const wt = new THREE.Mesh(new THREE.PlaneGeometry(180, 57), wm); wt.rotation.x = -Math.PI / 2; wt.position.set(0, -0.42, -33.5); wt.receiveShadow = true; scene.add(wt);
  // What grows: every blade and needle card lit by where it faces the sky, never by which side we see.
  const leafy = async (n, t, { cut = 0.42, tint = 1, cast = true, wrap = 0.3, ground = false } = {}) => {
    const b = await bin(n), c = b.length / 9, q = new THREE.BufferGeometry(), p = new Float32Array(c * 3), m = new Float32Array(c * 3), u = new Float32Array(c * 2), k = new Float32Array(c * 3); for (let i = 0; i < c; i++) { p.set(b.subarray(i * 9, i * 9 + 3), i * 3); m.set(b.subarray(i * 9 + 3, i * 9 + 6), i * 3); u.set(b.subarray(i * 9 + 6, i * 9 + 8), i * 2); const X = b[i * 9], Y = b[i * 9 + 1], pt = N.fbm(X * 0.16, Y * 0.16, 3), tip = ground ? (i % 4 < 2 ? 0.42 : 1.22) : 1, s = tint * tip * (0.62 + 0.55 * b[i * 9 + 8]) * (0.62 + 0.76 * pt); k.set([s * (0.62 + 0.42 * pt), s, s * 0.70], i * 3); }
    const id = new Uint32Array((c / 4) * 6); for (let i = 0; i < c / 4; i++) id.set([0, 1, 2, 0, 2, 3].map((j) => i * 4 + j), i * 6); q.setAttribute("position", new THREE.BufferAttribute(p, 3)); q.setAttribute("normal", new THREE.BufferAttribute(m, 3)); q.setAttribute("uv", new THREE.BufferAttribute(u, 2)); q.setAttribute("color", new THREE.BufferAttribute(k, 3)); q.setIndex(new THREE.BufferAttribute(id, 1));
    const map = await tex(t), mt = new THREE.MeshStandardMaterial({ map, vertexColors: true, alphaTest: cut, side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.9 }); mt.alphaToCoverage = true; mt.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;").replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0,.86,.5) * ${wrap.toFixed(2)} * .32;`); };
    const o = new THREE.Mesh(q, mt); o.castShadow = cast; o.receiveShadow = true; o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5, side: THREE.DoubleSide }); scene.add(o); return o;
  };
  await leafy("grass", "grass.webp", { tint: 0.74, cast: false, wrap: 0.25, ground: true }); await leafy("reed", "reed.webp", { tint: 1.0, wrap: 0.25, ground: true }); await leafy("bush", "leaf.webp", { tint: 1.0 }); await leafy("pine", "needle.webp", { tint: 1.05, cut: 0.32, wrap: 0.3 }); await leafy("oak", "leaf.webp", { tint: 1.0 });
  const tr = await bin("trunks"), bark = new THREE.MeshStandardMaterial({ color: "#4a3626", roughness: 1 }); for (let i = 0; i < tr.length; i += 6) { const k = tr[i + 5] ? 0.7 + 0.4 * tr[i + 4] : 0.62 + 0.53 * tr[i + 4], h = (tr[i + 5] ? 3.6 : 5.2) * k, m = new THREE.Mesh(new THREE.CylinderGeometry((tr[i + 5] ? 0.12 : 0.04) * k, (tr[i + 5] ? 0.22 : 0.16) * k, h, 8), bark); m.position.set(tr[i], tr[i + 2] + h * 0.48, -tr[i + 1]); m.castShadow = true; scene.add(m); }
  // The models, each with its own baked colour, wear, roughness and metal.
  const gl = new GLTFLoader(), LAMP = new THREE.MeshStandardMaterial({ color: "#fff2d2", emissive: "#ffe2a4", emissiveIntensity: 5 }), LENS = new THREE.MeshStandardMaterial({ color: "#0d2230", roughness: 0.05, metalness: 0.2, emissive: "#3aa0dc", emissiveIntensity: 0.25, envMapIntensity: 2 });
  await Promise.all(["heavy", "medium", "scout1", "scout2", "wreck", "gun", "wall", "bridge", "castle", "rocks", "mountains"].map(async (n) => {
    let s; try { s = (await gl.loadAsync(A + n + ".glb")).scene; } catch { console.log("no model", n); return; }
    const map = await tex(n + "-c.webp", { flip: false }), mr = await tex(n + "-m.webp", { srgb: false, flip: false }), m = new THREE.MeshStandardMaterial({ map, roughnessMap: mr, metalnessMap: mr, roughness: 1, metalness: n === "gun" ? 0.85 : 0.7, envMapIntensity: n === "gun" ? 1.9 : 1.25 }); if (n === "mountains") { m.envMapIntensity = 0.45; m.metalness = 0; m.metalnessMap = null; }
    s.traverse((o) => { if (!o.isMesh) return; o.material = /lamp/.test(o.material.name) ? LAMP : /lens/.test(o.material.name) ? LENS : m; o.castShadow = n !== "mountains" && n !== "castle"; o.receiveShadow = n !== "mountains"; }); scene.add(s);
  }));
  // Smoke, fire and dust: rendered puffs stood up in the scene, so trees and tanks pass in front of them.
  const puff = async () => { const o = {}; for (const k of ["smoke0", "smoke1", "burn0", "fire0", "dust0"]) { const t = await tl.loadAsync("./assets/fx/" + k + ".webp"); t.colorSpace = THREE.SRGBColorSpace; o[k] = t; } return o; }; const T = await puff();
  const sp = (k, p, s, { a = 1, rot = 0, col = "#ffffff", add = false } = {}) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T[k], color: col, opacity: a, rotation: rot, transparent: true, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.position.copy(V3(p)); m.scale.set(s, s, 1); m.renderOrder = 6; scene.add(m); return m; }, r = rng(4), w = PT.wreck;
  for (let i = 0; i < 24; i++) { const t = i / 23; sp(i % 2 ? "smoke0" : "smoke1", [w[0] + 1.0 + t * t * 9 + (r() - 0.5) * (0.6 + t * 1.6), w[1] + 1, w[2] + 0.6 + t * 25], 3.0 + t * 5.2, { a: 0.72 * Math.pow(1 - t, 0.8), rot: r() * TAU, col: new THREE.Color().setRGB(0.30 + t * 0.30, 0.27 + t * 0.28, 0.27 + t * 0.29) }); }
  sp("fire0", [w[0] + 0.4, w[1] - 1, w[2] + 0.7], 3.4, { rot: 0.4, add: true }); sp("fire0", [w[0] + 1.2, w[1] - 1, w[2] + 1.3], 2.4, { rot: 2, add: true });
  const dst = (q, n, sz, dx, dy, a) => { for (let i = 0; i < n; i++) { const t = i / n; sp("dust0", [q[0] + dx * t + (r() - 0.5) * sz * 0.4, q[1] + dy * t, q[2] + 0.15 + r() * sz * 0.25], sz * (0.6 + t * 0.9), { a: a * (1 - t * 0.6), rot: r() * TAU, col: new THREE.Color().setRGB(2.2, 2.35, 2.5) }); } }, k = PT.track; dst([k[0] - 0.3, k[1] - 0.6, 0.1], 10, 1.3, -1.9, 0.1, 0.6); dst([16.6, 54.5, 2.4], 8, 1.6, 2.6, 0.6, 0.55);
  const hot = new THREE.PointLight("#ff7a2c", 9, 7, 1.8); hot.position.copy(V3([PT.muzzle[0], PT.muzzle[1] - 0.5, PT.muzzle[2]])); scene.add(hot); const fl = new THREE.PointLight("#ff7a2c", 30, 10, 1.7); fl.position.copy(V3([w[0], w[1] - 2, w[2] + 1])); scene.add(fl);
  renderer.compile(scene, camera);
  const rt = new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 }), co = new EffectComposer(renderer, rt); co.setPixelRatio(1); co.setSize(W * SS, H * SS); co.addPass(new RenderPass(scene, camera)); co.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.55, 1.0)); co.addPass(new OutputPass());
  // The grade: a gentle S-curve, richer colour, corners a touch darker.
  co.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "uniform sampler2D tDiffuse; varying vec2 v; void main(){ vec3 c=texture2D(tDiffuse,v).rgb; c=mix(c,c*c*(3.-2.*c),.26); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.12); c*=mix(vec3(.96,1.,1.07),vec3(1.05,1.,.93),smoothstep(.1,.75,l)); vec2 d=v-.5; c*=1.-dot(d,d)*.28; gl_FragColor=vec4(c,1.); }" })); co.render();
  const c = mount(canvas()); overlay(c);
}
export function overlay(c) { charge(c, at(...PT.muzzle), 1); const t = at(...PT.turret); cross(c, t.x, t.y - 4); reload(c, 0.47); }
