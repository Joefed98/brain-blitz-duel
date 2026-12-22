/* Orbit, look B: the same moment through the repo's own 3D engine (src/lib/three/host.ts, projection.ts), chasing the rocket. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { createHost } from "@/lib/three/host";
import { cameraMatrices } from "@/lib/three/projection";
import { W, H, TAU, SS, frame, world, header, rng, lerp, noise2, done } from "./kit.js";
import { planet, sunMaterial, WORLDS } from "./planets.js";
window.__DUELZ_3D_FULL__ = true;
const cv = document.createElement("canvas"); cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%"; world().append(cv);
const host = createHost(cv, () => {}), { renderer, scene, camera } = host;
const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 12; i++) { const v = Math.round(255 * Math.pow(1 - i / 12, 2.4)); r.addColorStop(i / 12, `rgb(${v},${v},${v})`); } g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
function light3(pos, size, col, k = 1, depth = true) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color(col).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: depth, toneMapped: false })); m.position.set(...pos); m.scale.set(size, size, 1); m.renderOrder = 5; scene.add(m); return m; }
/** A line of light through the points: a hot core in a soft glow. `fade` dims its far (first) end. */
function path3(pts, w, { core = "#fff1cf", glow = "#ff9a35", k = 1, fade = 0, closed = false, tension = 0.5 } = {}) {
  const cu = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, "centripetal", tension), n = 400;
  for (const [r, c, a, pw] of [[w * 5, glow, 0.30, 2.2], [w * 2.2, glow, 0.75, 1.5], [w, core, 2.0, 0.6]]) scene.add(Object.assign(new THREE.Mesh(new THREE.TubeGeometry(cu, n, r, 12, closed), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) }, uA: { value: a * k }, uF: { value: fade }, uP: { value: pw } }, vertexShader: `varying vec3 vN,vV; varying float vT; void main(){ vT=uv.x; vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }`, fragmentShader: `varying vec3 vN,vV; varying float vT; uniform vec3 uC; uniform float uA,uF,uP; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),uP); gl_FragColor=vec4(uC*uA*f*mix(1.,smoothstep(0.,1.,vT),uF),1.);
 #include <colorspace_fragment>
}` })), { renderOrder: 4 }));
}
export async function scene3(o) {
  const cam = cameraMatrices(o.cam, W, H); host.setCamera(cam); renderer.setPixelRatio(SS); renderer.setSize(W, H, false); renderer.toneMappingExposure = 1;
  const SUN = o.sun, LIT = o.lit ?? SUN;
  // Sky: a dome with cloud and stars, warmed towards the sun.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uS: { value: new THREE.Vector3(...SUN).sub(camera.position).normalize() } }, vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); }`, fragmentShader: `varying vec3 vD; uniform vec3 uS;
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*n3(p); p=p*2.03+1.7; a*=.52; } return s; }
void main(){ vec3 d=normalize(vD); float w=fb(d*3.+2.); float n=fb(d*4.+w*2.2), m=fb(d*9.+w*2.5+5.); float s=max(dot(d,uS),0.); float k=pow(s,14.); float c=smoothstep(.42,.80,n), f=smoothstep(.45,.75,m)*c;
 vec3 col=vec3(.0022,.0030,.0110)+vec3(.012,.009,.040)*c+vec3(.020,.012,.050)*f+k*(vec3(.022,.005,.004)+vec3(.075,.016,.010)*c)+pow(s,90.)*vec3(.07,.018,.005);
 vec3 g=d*170.; vec3 id=floor(g); float r=h3(id); vec3 o=fract(g)-.5; float st=step(.985,r)*smoothstep(.16,.0,length(o))*(.3+3.*pow(h3(id+3.),6.)); col+=st*mix(vec3(.7,.8,1.),vec3(1.,.85,.7),h3(id+9.));
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); sky.renderOrder = -10; scene.add(sky);
  const face = (m) => m.quaternion.copy(camera.quaternion);
  const sm = sunMaterial({ half: 5, gain: 0.26, flare: 1.15 }); const sn = new THREE.Mesh(new THREE.PlaneGeometry(o.sunR * 10, o.sunR * 10), sm); sm.uniforms.uDet.value = o.sunDet ?? 1; sm.uniforms.uGain.value = o.sunGain ?? 0.30; sm.uniforms.uFall.value = o.fall ?? 1.9; sm.uniforms.uBody.value = 0.74; if (o.sunFlare) sm.uniforms.uFlare.value = o.sunFlare; sn.position.set(...SUN); face(sn); sn.renderOrder = -5; scene.add(sn);
  const key = new THREE.DirectionalLight("#ffe0b4", o.key ?? 4.4); key.position.set(...LIT); scene.add(key); scene.add(new THREE.HemisphereLight("#6f8fe0", "#2a2f55", 2.2 * (o.soft ?? 1))); const fill = new THREE.DirectionalLight("#c9d8ff", 2.6 * (o.soft ?? 1)); fill.position.copy(camera.position).add(new THREE.Vector3(-40, 60, 0)); scene.add(fill);
  for (const p of o.worlds) scene.add(await planet(p.w, { r: p.r, pos: p.pos, sun: p.sun ?? LIT, axis: p.axis, turn: p.turn, amb: "#0d1532", lit: p.lit ?? [1.08, 0.98, 0.86], seg: 128, air: p.air ?? 1 }));
  // Capture rings: a lit band lying in the plane of flight, its well fading in towards the world.
  const band = `varying vec2 vQ; void main(){ vQ=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
  for (const p of o.worlds) if (p.R) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(p.R * 2.3, p.R * 2.3), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: band, uniforms: { uR: { value: p.R }, uP: { value: p.r }, uC: { value: new THREE.Color(p.col) }, uA: { value: p.a ?? 1 }, uT: { value: new THREE.Vector3(...(p.trail ?? [0, 0, 0])) } }, fragmentShader: `varying vec2 vQ; uniform float uR,uP,uA; uniform vec3 uC,uT;
void main(){ float r=length(vQ), d=(r-uR)/uR, w=fwidth(r)/uR; float ln=1.-smoothstep(.007,.007+w*1.6,abs(d)); float g=exp(-abs(d)*34.)*.34; float well=step(d,0.)*(.05+.30*exp(d*13.)+.16*smoothstep(uR*.75,uP,r));
 vec3 c=(mix(uC,vec3(1.),.30)*ln*1.5+uC*(g+well*.55))*uA; float a=atan(vQ.y,vQ.x); if(uT.z>0.){ float t=mod((uT.x-a)*uT.y+12.566370,6.283185)/uT.z; if(t<1.){ float k=pow(1.-t,1.25); float core=1.-smoothstep(.010+.012*k,.010+.012*k+w*2.,abs(d)); c=mix(c,vec3(1.,.74,.30)*2.6,core*k)+vec3(1.,.36,.08)*exp(-abs(d)*22.)*k*1.5; c+=vec3(1.,.95,.8)*(1.-smoothstep(.004,.006+w,abs(d)))*k*2.4; } }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` })); m.rotation.x = -Math.PI / 2; m.position.set(...p.pos); m.renderOrder = 1; scene.add(m);
  }
  // Rocks with real relief.
  const { fbm } = noise2(5), n3 = (x, y, z) => fbm(x + z * 1.7, y - z * 1.3, 5) - 0.5; const rgeo = [0, 1, 2].map((k) => { const G = new THREE.IcosahedronGeometry(1, 24), P = G.attributes.position, v = new THREE.Vector3(), C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const a = n3(v.x * 1.1 + k * 9, v.y * 1.1, v.z * 1.1), b = n3(v.x * 4 + k * 5, v.y * 4, v.z * 4), d = 1 + a * 1.1 + b * 0.28; P.setXYZ(i, v.x * d, v.y * d * 0.82, v.z * d * 0.9); const s = 0.22 + b * 0.3; C.set([s * 0.66, s * 0.50, s * 0.42], i * 3); } G.setAttribute("color", new THREE.BufferAttribute(C, 3)); G.computeVertexNormals(); return G; });
  const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); const r = rng(6);
  for (const [k, x, y, z, s] of o.rocks ?? []) { const m = new THREE.Mesh(rgeo[k % 3], rm); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.set(r() * 6, r() * 6, r() * 6); scene.add(m); }
  // Rocket.
  const k = o.rocket; const gl = await new GLTFLoader().loadAsync("./assets/orbit/rocket.glb"); const R = gl.scene; const holder = new THREE.Group(); R.traverse((m) => { if (m.material) { m.material.envMapIntensity = 1; if (/white/.test(m.material.name)) m.material.color.multiplyScalar(0.92); if (m.material.metalness > 0.5) { m.material.metalness = 0.55; } } });
  holder.add(R); const f = new THREE.Vector3(...k.dir).normalize(), up = new THREE.Vector3(...(k.up ?? [0, 1, 0])), x = new THREE.Vector3().crossVectors(f, up).normalize(), z = new THREE.Vector3().crossVectors(x, f); holder.matrixAutoUpdate = false; holder.matrix.makeBasis(x, f, z).scale(new THREE.Vector3(k.s, k.s, k.s)).setPosition(...k.pos); holder.matrixWorldNeedsUpdate = true; R.rotation.y = k.roll ?? 0; scene.add(holder);
  if (k.flame) { // Exhaust: crossed sheets of soft light.
    const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: k.power ?? 1 } }, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vU; uniform float uK; void main(){ float t=1.-vU.y, x=abs(vU.x-.5)*2.; float w=mix(.40,.05,pow(t,.75)); float a=exp(-pow(x/w,2.)*1.8)*pow(1.-t,1.3); float c=exp(-pow(x/(w*.42),2.)*2.)*pow(max(1.-t*1.7,0.),1.1); vec3 q=vec3(1.,.36,.06)*a*1.8+vec3(1.,.72,.25)*exp(-pow(x/(w*.7),2.)*2.)*pow(1.-t,2.)*2.+vec3(1.,.96,.85)*c*3.; gl_FragColor=vec4(q*uK*smoothstep(0.,.03,t),1.);
 #include <colorspace_fragment>
}` });
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, k.flame), fm); m.position.y = -1.0 - k.flame / 2; const q = new THREE.Group(); q.add(m); q.rotation.y = (i * Math.PI) / 3; holder.add(q); }
    const pl = new THREE.PointLight("#ff9a40", 8 * k.s * k.s, 8 * k.s); pl.position.set(0, -1.4, 0); holder.add(pl);
  }
  await o.extra?.();
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W * SS, H * SS, { type: THREE.HalfFloatType, samples: 4 })); comp.setPixelRatio(1); comp.setSize(W * SS, H * SS); comp.addPass(new RenderPass(scene, camera)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), o.bloom ?? 0.20, 0.5, 1.0)); comp.addPass(new OutputPass()); comp.render();
}
/* The world is the 2D course laid flat: x right, z towards us; one unit is one css pixel of look A. */
const P = (x, z, y = 0) => [x - 195, y, z - 400];
const FR = {
  async b() {
    await header({ id: "orbit", name: "Orbit", score: 112, left: 0.44 });
    const a = 24 * Math.PI / 180, V = P(150, 566), R = 118, pos = [V[0] + Math.cos(a) * R, 0, V[2] + Math.sin(a) * R], dir = [Math.sin(a), 0, -Math.cos(a)];
    await scene3({
      cam: { eye: [54, 318, 585], target: [32, 0, 62], up: [0, 1, 0], fovY: 46.5, near: 1, far: 9000 }, sun: [230, -190, -1500], sunR: 175, lit: [1500, 1500, 250],
      worlds: [{ w: "violet", pos: V, r: 42, R, col: "#a472ff", axis: [0.36, 0.92, 0.12], turn: 1.2, trail: [-a, 1, 5.1] }, { w: "rose", pos: P(284, 306), r: 50, R: 88, col: "#ff6fb0", axis: [0.3, 0.95, 0.1], turn: 2.6 }, { w: "ice", pos: P(98, 140), r: 41, R: 74, col: "#74cfff", axis: [0.2, 0.95, 0.2], turn: 3.4, a: 0.9 }, { w: "moon", pos: P(340, 456), r: 15, R: 31, col: "#b9c2e6", axis: [0, 1, 0], turn: 0.7, a: 0.8 }, { w: "amber", pos: P(300, -90), r: 46, R: 80, col: "#ffb454", axis: [0.3, 0.9, 0.2], turn: 1, a: 0.8 }, { w: "terran", pos: P(60, -260), r: 44, R: 78, col: "#4fe08a", axis: [0.3, 0.9, 0.2], turn: 1.4, a: 0.7 }],
      rocks: [[0, 70, 352, 15], [1, 116, 320, 11], [2, 30, 318, 12], [1, 42, 388, 9], [2, 152, 356, 8], [0, 100, 386, 7], [1, 2, 362, 9], [2, 84, 300, 6], [0, 178, 330, 5]].map(([k, x, z, s]) => { const q = P(x, z); return [k, q[0], (k - 1) * 6, q[2], s]; }),
      rocket: { pos, dir, s: 28, roll: 0.35, flame: 2.4, power: 0.7 },
    });
  },
  /* Win: the last launch, at the sun. Round it, under an arch of plasma. Then the whole route, alight from end to end. */
  async "b-win-1"() {
    await header({ id: "orbit", name: "Orbit", score: 147, left: 0.21 });
    const L = [-128, 0, 96];
    await scene3({ cam: { eye: [6, 128, 400], target: [4, 12, -60], up: [0, 1, 0], fovY: 50, near: 1, far: 9000 }, sun: [70, 120, -1500], sunR: 470, sunDet: 1.6, sunGain: 0.34, lit: [900, 1100, -200], soft: 0.9,
      worlds: [{ w: "lava", pos: L, r: 46, R: 92, col: "#ff7a3c", axis: [0.3, 0.9, 0.2], turn: 1.1, trail: [0, 1, 5.4] }, { w: "moon", pos: [170, 14, -160], r: 15, axis: [0, 1, 0], turn: 0.6 }],
      rocks: [[0, 128, -10, 60, 13], [1, 150, 6, 20, 8], [2, 100, -18, -40, 7], [0, -150, 10, -120, 9], [1, -118, -6, -170, 6]],
      rocket: { pos: [4, 0, -30], dir: [0.28, 0.04, -1], s: 34, roll: 0.35, flame: 3.4, power: 0.9 },
      extra() { path3([[-36, 0, 100], [-34, 0, 60], [-22, 0, 18], [-8, 0, 0]], 1.5, { fade: 0.4 }); } });
  },
  async "b-win-2"() {
    await header({ id: "orbit", name: "Orbit", score: 187, left: 0.19 });
    await scene3({ cam: { eye: [0, 70, 520], target: [0, 76, 0], up: [0, 1, 0], fovY: 50, near: 1, far: 9000 }, sun: [0, -900, -240], sunR: 880, sunDet: 4.5, sunGain: 0.26, sunFlare: 1.2, fall: 13, lit: [200, -500, 300], key: 5, soft: 0.9, worlds: [], bloom: 0.30,
      rocket: { pos: [18, 30, 150], dir: [0.80, 0.66, 0.16], up: [-0.3, 0.6, 0.7], s: 37, roll: 0.4, flame: 2.6, power: 0.7 },
      extra() {
        const r = rng(12); // The arch: many strands of plasma leaping from one foot to the other.
        for (let i = 0; i < 26; i++) { const t = i / 25, R1 = lerp(120, 176, t) + (r() - 0.5) * 10, hh = lerp(205, 290, t) + (r() - 0.5) * 18, z = -60 + (r() - 0.5) * 60, pts = []; for (let j = 0; j <= 26; j++) { const a = Math.PI * (j / 26), w = Math.sin(j * 0.42 + i) * 3 + Math.sin(j * 0.21 + i * 2.1) * 7; pts.push([-6 - Math.cos(a) * (R1 + w), -52 + Math.sin(a) * (hh + w) * (1 + 0.05 * Math.sin(a * 3 + i)), z + Math.sin(a) * 30 * (r() - 0.5)]); } const hot = r() < 0.35; path3(pts, lerp(0.7, 2.1, r()), { core: hot ? "#fff0c0" : "#ffb052", glow: hot ? "#ff8a2a" : "#ff4a10", k: lerp(0.18, 0.55, r()) }); }
        for (const [x, s] of [[-154, 1], [140, 1]]) { light3([x, -46, -60], 210 * s, "#ff8a2a", 1.1); light3([x, -50, -50], 90 * s, "#fff0c0", 1.4); }
        for (let i = 0; i < 26; i++) { const s = r() < 0.5 ? -1 : 1, x = s * (150 + r() * 60) - 6, h = 30 + r() * 90; path3([[x, -54, -40], [x + s * h * 0.20, -54 + h * 0.6, -40], [x + s * h * 0.55, -54 + h, -40]], 0.9 + r(), { core: "#ffc36a", glow: "#ff4a10", k: 0.45 }); }
        path3([[-210, -40, -190], [-150, -30, -60], [-80, -22, 60], [-40, -14, 130], [-14, 4, 146]], 3.0, { fade: 0.7, core: "#fff0cc", glow: "#ffa030", k: 0.8 }); } });
  },
  async "b-win-3"() {
    await header({ id: "orbit", name: "Orbit", score: 187, left: 0.19 });
    const Y = [["violet", -58, 330, 34, 92, "#a472ff"], ["terran", 74, 170, 40, 78, "#4fe08a"], ["rose", -66, 10, 42, 82, "#ff6fb0"], ["ice", 66, -170, 38, 74, "#74cfff"], ["amber", -56, -350, 42, 78, "#ffb454"], ["lava", 60, -520, 40, 76, "#ff7a3c"]], S = [4, -10, -820], SR = 150, rt = [];
    Y.forEach(([, x, z, , R], i) => { const s = i % 2 ? -1 : 1; for (const a of [1.15, 0.6, 0.1, -0.42]) rt.push([x + s * Math.cos(a) * R, 0, z + Math.sin(a) * R]); }); rt.push([-40, -4, -640], [-150, -8, -760]);
    const sr = 236, sa = 0.55;
    await scene3({ cam: { eye: [20, 420, 760], target: [4, 0, -60], up: [0, 1, 0], fovY: 47, near: 1, far: 9000 }, sun: S, sunR: SR, sunDet: 1.2, sunGain: 0.42, sunFlare: 1.4, fall: 1.5, lit: [700, 1100, 200], soft: 1, bloom: 0.26,
      worlds: Y.map(([w, x, z, r, R, col], i) => ({ w, pos: [x, 0, z], r, R, col, axis: [0.3 - i * 0.05, 0.92, 0.15], turn: 1 + i * 0.8, a: 0.95 })),
      rocket: { pos: [S[0] + Math.cos(sa) * sr, 0, S[2] + Math.sin(sa) * sr], dir: [Math.sin(sa), 0.02, -Math.cos(sa)], s: 34, roll: 0.4, flame: 2.2, power: 0.8 },
      extra() { path3(rt, 2.2, { core: "#fff4d6", glow: "#ffa53a", k: 1.0 }); const c = []; for (let i = 0; i <= 48; i++) { const a = sa + 5.7 - (5.7 * i) / 48; c.push([S[0] + Math.cos(a) * sr, 0, S[2] + Math.sin(a) * sr]); } path3(c, 3, { fade: 0.35, core: "#fff8e6", glow: "#ffb048", k: 1.2 }); } });
  },
  /* Loss: ninety seconds up, still short of the sun. The engine gutters; the next world slides across the sun; the route flown stays lit. */
  async "b-loss-1"() {
    await header({ id: "orbit", name: "Orbit", score: 131, left: 0.012, secs: 1 });
    await scene3({ cam: { eye: [6, 128, 400], target: [4, 12, -60], up: [0, 1, 0], fovY: 50, near: 1, far: 9000 }, sun: [60, 150, -1900], sunR: 260, sunDet: 1.3, sunGain: 0.32, lit: [900, 1100, -200],
      worlds: [{ w: "ice", pos: [-128, 0, 96], r: 44, R: 92, col: "#74cfff", axis: [0.3, 0.9, 0.2], turn: 3.4 }, { w: "amber", pos: [78, 0, -420], r: 58, R: 108, col: "#ffb454", axis: [0.3, 0.9, 0.2], turn: 1 }],
      rocks: [[0, 128, -10, 60, 13], [1, 150, 6, 20, 8], [2, 100, -18, -40, 7], [0, -150, 10, -120, 9]],
      rocket: { pos: [4, 0, -30], dir: [0.5, 0.10, -1], s: 34, roll: 0.35, flame: 1.1, power: 0.45 },
      extra() { path3([[-36, 0, 100], [-34, 0, 70], [-28, 0, 36]], 1.3, { k: 0.8 }); const r = rng(4); for (let i = 0; i < 9; i++) { const t = r(); light3([lerp(-10, -32, t) + (r() - 0.5) * 8, (r() - 0.5) * 8, lerp(0, 42, t)], 5 + r() * 12, r() < 0.5 ? "#ffb050" : "#ff6a20", 1.2 - t * 0.6); } } });
  },
  async "b-loss-2"() {
    await header({ id: "orbit", name: "Orbit", score: 131, left: 0, secs: 0 });
    await scene3({ cam: { eye: [0, 60, 460], target: [0, 24, 0], up: [0, 1, 0], fovY: 50, near: 1, far: 9000 }, sun: [6, 112, -1200], sunR: 300, sunDet: 1.3, sunGain: 0.62, sunFlare: 1.7, fall: 1.7, lit: [260, 420, -900], key: 6, soft: 0.42, bloom: 0.34,
      worlds: [{ w: "amber", pos: [2, 84, -300], r: 143, sun: [160, 330, -900], axis: [0.3, 0.9, 0.2], turn: 1, air: 1.6, lit: [1.5, 1.05, 0.7] }],
      rocks: [[0, 96, -40, 130, 10], [1, 118, -20, 60, 6], [2, -112, -70, 120, 9]],
      rocket: { pos: [-8, -44, 170], dir: [0.86, 0.42, -0.45], up: [0.2, 0.8, 0.6], s: 31, roll: 0.9 },
      extra() { const D = [70, 214, -260]; light3(D, 210, "#ffcf90", 0.9, false); light3(D, 78, "#ffffff", 2.2, false); const g = new THREE.Group(); void g; path3([[-220, -96, 260], [-150, -92, 236], [-84, -82, 206]], 1.1, { k: 0.7 }); for (const [x, y, s] of [[-52, -72, 9], [-64, -78, 7], [-78, -80, 5]]) light3([x, y, 190], s, "#ff7a2a", 0.8); } });
  },
  async "b-loss-3"() {
    await header({ id: "orbit", name: "Orbit", score: 131, left: 0, secs: 0 });
    const Y = [["violet", -58, 330, 34, 92, "#a472ff"], ["terran", 74, 170, 40, 78, "#4fe08a"], ["rose", -66, 10, 42, 82, "#ff6fb0"], ["ice", 66, -170, 38, 74, "#74cfff"], ["amber", -56, -350, 42, 78, "#ffb454"], ["lava", 60, -520, 40, 76, "#ff7a3c"]], S = [4, -10, -820], rt = [];
    Y.slice(0, 4).forEach(([, x, z, , R], i) => { const s = i % 2 ? -1 : 1; for (const a of [1.15, 0.6, 0.1, -0.42]) rt.push([x + s * Math.cos(a) * R, 0, z + Math.sin(a) * R]); }); rt.push([-2, 0, -238]);
    await scene3({ cam: { eye: [20, 420, 760], target: [4, 0, -60], up: [0, 1, 0], fovY: 47, near: 1, far: 9000 }, sun: S, sunR: 120, sunDet: 1.2, sunGain: 0.24, lit: [700, 1100, 200],
      worlds: Y.map(([w, x, z, r, R, col], i) => ({ w, pos: [x, 0, z], r, R, col, axis: [0.3 - i * 0.05, 0.92, 0.15], turn: 1 + i * 0.8, a: i < 4 ? 1 : 0.28, lit: i < 4 ? undefined : [0.5, 0.46, 0.44] })),
      rocket: { pos: [6, 0, -262], dir: [0.75, 0.1, -0.66], s: 30, roll: 0.5 }, extra() { path3(rt, 2.2, { core: "#fff4d6", glow: "#ffa53a", k: 1.0 }); } });
  },
};
await FR[frame]();
await done();
