// Downhill pages: downhill.html?s=play|gold|push|tuck|win|loss|reveal.
//   play    the chase camera close behind Captain Joulz carving the gates; lean is today's sideways drag (finger drawn)
//   gold    passing a gold flag (+3), the flag's glow and a small juice word
//   push    POLE PUSH: the rhythm ring closes on the skier's beat while the skis run flat; a quick swipe DOWN as it
//           meets the gold ring plants the poles (PERFECT, full push); early or late gives a half push; once the
//           carve starts the ring is gone and a swipe does nothing (CARVING)
//   tuck    TUCK: a finger held down and still folds him into a tuck: more speed, the turn arcs widen (the preview
//           on the snow); sliding the finger to lean ends the tuck
//   win     under the arch: the hockey stop, gold confetti, the timing board under par, the bulbs gold, RUN BANKED
//   loss    the 60 s buzzer before the finish: the floodlights go out bank by bank, he snowploughs to a stop, the
//           board shows TIME in red, RUN BANKED
//   reveal  the answer reveal: a picture of the run (the course from above the start with his line in gold, each
//           gate passed or missed, the flags taken) over the parts
import { THREE, Q, makeRenderer, run, gameFrame, chip, show, runBanked, clamp, lerp, ease, smooth, toScreen, hud as hudLayer, rng } from "./kit.js";
import {
  buildMountain,
  buildCaptain,
  poseMix,
  sprayFx,
  streaksFx,
  confettiFx,
  P,
  SLOPE,
  GATE_LIST,
  GOLD_LIST,
  GATE_W,
  FINISH_S,
  PISTE_HALF,
  lineX,
  lineHeading,
  lineCarve,
  SUN_DIR,
  skiTracks,
} from "./downhillScene.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

// round 5's win: he stops WIN_STOP m past the arch, WIN_SIDE m to the side, and the camera stands WIN_CAM_D m below him
const WIN_STOP = +(Q.get("stop") || 13);
const WIN_SIDE = +(Q.get("side") || 2.0);
const WIN_CAM_D = 6;

// Speed blur while tucking: a radial blur that leaves the middle (him) sharp and smears the sides (the trees and the
// netting rushing past)
const SpeedBlur = {
  uniforms: { tDiffuse: { value: null }, uAmt: { value: 0 }, uC: { value: new THREE.Vector2(0.5, 0.42) } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt; uniform vec2 uC; varying vec2 vUv;
    void main(){
      vec2 d = vUv - uC;
      float m = smoothstep(0.16, 0.55, length(d * vec2(1.6, 1.0))) * uAmt;
      vec4 c = vec4(0.0);
      for (int i = 0; i < 14; i++) { float k = float(i) / 13.0; c += texture2D(tDiffuse, vUv - d * k * 0.12 * m); }
      gl_FragColor = c / 14.0;
    }`,
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Flags this run takes: his line bends to them (the others he leaves)
const TAKEN = new Set([0, 1, 2, 4, 5, 7, 9, 8]);
const bendTo = (s) => {
  let dx = 0;
  GOLD_LIST.forEach((f, i) => {
    if (!TAKEN.has(i)) return;
    const k = Math.exp(-(((s - f.s) / 4.2) ** 2));
    dx += k * (f.x - lineX(f.s));
  });
  return dx;
};
const runX = (s) => lineX(s) + bendTo(s);
const runHeading = (s) => Math.atan2(runX(s + 0.5) - runX(s - 0.5), 1);
const runCarve = (s) => clamp((runHeading(s + 2.5) - runHeading(s - 2.5)) * 2.4, -1, 1);

// a finger drawn on the HUD: a soft pad, a press ring and the swipe's trail
function fingerLayer(hud) {
  const el = document.createElement("div");
  el.className = "finger";
  el.innerHTML = `<svg width="200" height="200" viewBox="-100 -100 200 200" style="overflow:visible">
    <path class="trail" d="" fill="none" stroke="rgb(255 255 255 / 0.85)" stroke-width="5" stroke-linecap="round"/>
    <path class="head" d="" fill="rgb(255 255 255 / 0.9)"/>
    <circle class="ring" r="30" fill="none" stroke="#f2c75c" stroke-width="3"/>
    <circle class="pad" r="20" fill="rgb(255 255 255 / 0.3)" stroke="rgb(255 255 255 / 0.95)" stroke-width="2.5"/>
  </svg><div class="flabel"></div>`;
  el.style.cssText = "position:absolute;width:0;height:0;";
  const svg = el.querySelector("svg");
  svg.style.cssText = "position:absolute;left:-100px;top:-100px";
  const lab = el.querySelector(".flabel");
  lab.style.cssText =
    "position:absolute;left:0;top:44px;transform:translateX(-50%);font-weight:800;font-size:12px;letter-spacing:.08em;color:#fff;white-space:nowrap;text-shadow:0 1px 3px rgb(0 0 0/.8)";
  hud.appendChild(el);
  return {
    el,
    set({ x, y, on = true, press = 1, ring = 0, trail = null, label = "" }) {
      show(el, on);
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.querySelector(".pad").setAttribute("opacity", String(0.4 + 0.6 * press));
      el.querySelector(".pad").setAttribute("r", String(16 + 6 * press));
      const r = el.querySelector(".ring");
      r.setAttribute("opacity", ring > 0 ? "1" : "0");
      r.setAttribute("stroke-dasharray", `${(ring * 188).toFixed(1)} 400`);
      r.setAttribute("transform", "rotate(-90)");
      const tr = el.querySelector(".trail");
      const hd = el.querySelector(".head");
      if (trail) {
        const [dx, dy] = trail;
        tr.setAttribute("d", `M ${-dx} ${-dy} L 0 0`);
        const a = Math.atan2(dy, dx);
        const ax = Math.cos(a), ay = Math.sin(a);
        const px = -ay, py = ax;
        hd.setAttribute("d", `M ${ax * 34} ${ay * 34} L ${ax * 20 + px * 9} ${ay * 20 + py * 9} L ${ax * 20 - px * 9} ${ay * 20 - py * 9} Z`);
      } else {
        tr.setAttribute("d", "");
        hd.setAttribute("d", "");
      }
      lab.textContent = label;
      show(lab, !!label);
    },
  };
}

export function downhillPage({ state = "play" } = {}) {
  const reveal = state === "reveal";
  if (reveal) document.body.classList.add("reveal");
  const renderer = makeRenderer({ exposure: 1.05 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 1400);
  const world = buildMountain(scene);
  const tracks = skiTracks(scene);
  // post: bloom for the sun, the sparkle, the arch and the lamps; the speed blur; then tone mapping and colour
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.45, 1.05);
  composer.addPass(bloom);
  const blur = new ShaderPass(SpeedBlur);
  composer.addPass(blur);
  composer.addPass(new OutputPass());
  const cap = buildCaptain();
  scene.add(cap);
  const spray = sprayFx(scene);
  const streaks = streaksFx(scene);
  const puffs = sprayFx(scene, { count: 90, seed: 13 });
  const confetti = state === "win" ? confettiFx(scene) : null;

  const score = { play: 46, gold: 58, push: 71, tuck: 88, win: 194, loss: 109, reveal: 194 }[state] ?? 46;
  const frame = reveal ? null : gameFrame({ name: "Downhill", icon: "flag", timer: state === "loss" ? 0 : 41, total: 60, score });
  const hud = hudLayer();

  // the slim HUD strip: gates and gold left, speed right (tilt stays the small option it is today)
  const strip = reveal ? null : document.createElement("div");
  if (strip) {
    strip.className = "dh-strip";
    strip.innerHTML = `<span><small>GATES</small><b id="g">7/24</b></span><span><small>GOLD</small><b id="f" class="au">3/10</b></span><span class="sp"></span><span><b id="v">54</b><small>KM/H</small></span><span class="tilt">TILT</span>`;
    hud.appendChild(strip);
  }
  const setStrip = (g, f, v) => {
    if (!strip) return;
    strip.querySelector("#g").textContent = `${g}/24`;
    strip.querySelector("#f").textContent = `${f}/10`;
    strip.querySelector("#v").textContent = String(Math.round(v));
  };
  // today's lean bar, kept: the drag's lean as a gold dot on a slim bar above the bottom
  const leanBar = reveal ? null : document.createElement("div");
  if (leanBar) {
    leanBar.className = "dh-lean";
    leanBar.innerHTML = `<i></i><b></b>`;
    hud.appendChild(leanBar);
  }
  const setLean = (k, on = true) => {
    if (!leanBar) return;
    show(leanBar, on);
    leanBar.querySelector("b").style.left = `${50 + k * 46}%`;
  };
  const juice = document.createElement("div");
  juice.className = "juice";
  hud.appendChild(juice);
  show(juice, false);
  const sayAt = (text, s, k, cls = "") => {
    juice.textContent = text;
    juice.className = "juice " + cls;
    juice.style.left = s.x + "px";
    juice.style.top = s.y + "px";
    show(juice, k > 0.01, k);
  };
  const finger = reveal ? null : fingerLayer(hud);
  const hint = reveal ? null : chip("", "hint", "left:50%;top:118px;transform:translateX(-50%);font-size:12px");
  const banked = reveal ? null : runBanked(score, state === "loss" ? "18 of 24 gates" : "24 of 24 gates · under par");

  // the rhythm ring on the snow round his boots (pole push)
  const ringGrp = new THREE.Group();
  const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
  const target = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.12, 48), ringMat(0xf2c75c, 0.95));
  const approach = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.04, 48), ringMat(0xffffff, 0.9));
  const flash = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), ringMat(0xffd77a, 0.5));
  target.rotation.x = approach.rotation.x = flash.rotation.x = -Math.PI / 2;
  ringGrp.add(target, approach, flash);
  ringGrp.visible = false;
  scene.add(ringGrp);
  // the tuck's turn preview: two arcs on the snow ahead (tucked: wide, gold; standing: tight, faint)
  const arcLine = (col, op, w) => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), ringMat(col, op));
    m.userData.w = w;
    scene.add(m);
    return m;
  };
  const arcTuck = arcLine(0xf2c75c, 0.9, 0.16);
  const arcStand = arcLine(0xffffff, 0.45, 0.1);
  arcTuck.visible = arcStand.visible = false;
  const setArc = (m, s0, x0, h0, radius, side) => {
    const pts = [];
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * 0.9; // radians of the turn drawn
      const along = Math.sin(a) * radius;
      const across = (1 - Math.cos(a)) * radius * side;
      const ca = Math.cos(h0), sa = Math.sin(h0);
      pts.push([x0 + across * ca + along * sa, s0 + along * ca - across * sa]);
    }
    const pos = [];
    const w = m.userData.w;
    for (let i = 0; i < pts.length; i++) {
      const [x, s] = pts[i];
      const [x2, s2] = pts[Math.min(pts.length - 1, i + 1)];
      const [x1, s1] = pts[Math.max(0, i - 1)];
      const dx = x2 - x1, ds = s2 - s1;
      const l = Math.hypot(dx, ds) || 1;
      const nx = ds / l, ns = -dx / l;
      const a = P(x + nx * w, s + ns * w, 0.04);
      const b = P(x - nx * w, s - ns * w, 0.04);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    const idx = [];
    for (let i = 0; i < pts.length - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    m.geometry.dispose();
    m.geometry = new THREE.BufferGeometry();
    m.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    m.geometry.setIndex(idx);
  };

  // the reveal: his line in gold on the snow, each gate ticked or crossed
  let revealDom = null;
  if (reveal) {
    const pts = [];
    for (let s = 0; s <= FINISH_S; s += 0.6) pts.push(P(runX(s), s, 0.08));
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 600, 0.32, 6, false), new THREE.MeshBasicMaterial({ color: 0xf2c75c, fog: false }));
    scene.add(tube);
    const glow = new THREE.Mesh(new THREE.TubeGeometry(curve, 600, 0.9, 6, false), new THREE.MeshBasicMaterial({ color: 0xffc94a, transparent: true, opacity: 0.18, depthWrite: false, fog: false }));
    scene.add(glow);
    for (const g of GATE_LIST) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(1.0, 20), new THREE.MeshBasicMaterial({ color: 0x57e08a, fog: false }));
      m.rotation.x = -Math.PI / 2 + Math.atan(SLOPE);
      m.position.copy(P(g.x + (g.x > 0 ? 3.4 : -3.4), g.s, 0.1));
      scene.add(m);
    }
    revealDom = document.createElement("div");
    revealDom.className = "rv";
    revealDom.innerHTML = `
      <div class="rv-top"><span class="rv-name">Downhill</span><span class="rv-sub">Practice · Normal</span></div>
      <div class="rv-score">194</div>
      <div class="rv-pic"></div>
      <div class="rv-cap"><span><i class="dot g"></i>24 of 24 gates</span><span><i class="dot au"></i>8 of 10 gold flags</span><span>0:25.6 · par 0:27.0</span></div>
      <div class="rv-parts">
        <div><span>Gates</span><b>130<em>/130</em></b></div>
        <div><span>Gold flags</span><b>24<em>/30</em></b></div>
        <div><span>Speed</span><b>40<em>/40</em></b></div>
      </div>
      <div class="rv-acts"><span class="rv-btn">Back</span><span class="rv-btn au">Play again</span></div>`;
    document.body.appendChild(revealDom);
  }

  // per-state timeline: where he is, his pose, the camera
  const V0 = 15; // m/s, 54 km/h
  const sStart = {
    play: GATE_LIST[6].s - 9,
    gold: GOLD_LIST[2].s - 26,
    push: GATE_LIST[9].s + 2,
    tuck: GATE_LIST[12].s + 1,
    win: FINISH_S - 22,
    loss: FINISH_S - 70,
  }[state] ?? 30;
  const straightPush = state === "push" || state === "tuck";

  let camPos = null;
  run((t) => {
    renderer.fit(camera);

    let fov = 58;
    // ------------------------------------------------ where he is
    const where = (t) => {
      let s, x, h, carve, v = V0;
      const poseOpts = {};
      if (state === "push") {
        // flat glide down the middle, pushes add speed; at 2.2 s he sets up the next turn
        const pushes = [[0.5, 1], [1.95, 0.5]];
        v = V0 - 1.0;
        s = sStart + v * t;
        for (const [tp, k] of pushes) if (t > tp) {
          const d = Math.min(t - tp, 0.6);
          s += k * 2.2 * d * d;
          v += k * 2.2 * 2 * d;
        }
        const turn = ease(t, 2.2, 3.2);
        x = lerp(0.2, -1.8, turn * turn);
        h = -0.5 * ease(t, 2.2, 3.0);
        carve = -0.9 * ease(t, 2.3, 2.7);
      } else if (state === "tuck") {
        const tk = ease(t, 0.15, 0.6) * (1 - ease(t, 2.35, 2.7));
        v = V0 + 3.2 * clamp(t - 0.3, 0, 2.1) * (t < 2.4 ? 1 : 1) - (t > 2.5 ? 0.8 * (t - 2.5) : 0);
        s = sStart + V0 * t + 1.6 * clamp(t - 0.3, 0, 2.1) ** 2;
        x = 0.3 + lerp(0, 1.2, ease(t, 2.45, 3.2));
        h = 0.25 * ease(t, 2.45, 3.0);
        carve = 0.55 * ease(t, 2.45, 2.8);
        poseOpts.tuck = tk;
      } else if (state === "win") {
        // round 5: the last of the course, under the arch at 1.2 s, then a hockey stop WIN_STOP m past it, drifting a
        // little to his left so his raised poles stay clear of the banner
        const tf = 1.2;
        const tau = WIN_STOP / 18;
        if (t < tf) s = FINISH_S - 18 * (tf - t);
        else s = FINISH_S + WIN_STOP * (1 - Math.exp(-(t - tf) / tau));
        x = runX(Math.min(s, FINISH_S - 0.1)) * (1 - ease(s, FINISH_S - 14, FINISH_S)) + WIN_SIDE * ease(s, FINISH_S, FINISH_S + WIN_STOP);
        h = 0;
        carve = 0;
        v = t < tf ? 18 : 18 * Math.exp(-(t - tf) / tau);
      } else if (state === "loss") {
        // the buzzer at 0.4 s: he stands up and snowploughs to a stop
        const tb = 0.4;
        if (t < tb) s = sStart + V0 * t;
        else s = sStart + V0 * tb + V0 * 0.9 * (1 - Math.exp(-(t - tb) / 0.9));
        x = runX(Math.min(s, sStart + 8)) ;
        h = runHeading(Math.min(s, sStart + 6)) * (1 - ease(t, tb, 1.6));
        carve = runCarve(sStart) * (1 - ease(t, tb, 1.0));
        v = t < tb ? V0 : V0 * Math.exp(-(t - tb) / 0.9);
      } else {
        s = sStart + V0 * t;
        x = runX(s);
        h = runHeading(s);
        carve = runCarve(s);
      }
      return { s, x, h, carve, v, poseOpts };
    };
    let { s, x, h, carve, v, poseOpts } = where(t);
    let speedK, pose, lean;
    if (reveal) {
      s = FINISH_S + 3;
      x = 0;
      h = 0;
      carve = 0;
      v = 0;
    }
    speedK = clamp(v / 20, 0, 1);

    // ------------------------------------------------ pose
    const tuck = poseOpts.tuck || 0;
    let w = { stand: 1 - tuck, tuck };
    let plough = 0;
    let yaw = -h;
    let skiYaw = 0;
    lean = carve;
    if (state === "push") {
      for (const [tp] of [[0.5], [1.95]]) {
        const d = t - tp;
        if (d > -0.12 && d < 0.75) {
          const plant = d < 0.08 ? ease(d, -0.12, 0.05) : 1 - ease(d, 0.08, 0.28);
          const drive = d < 0.08 ? 0 : d < 0.3 ? ease(d, 0.08, 0.28) : 1 - ease(d, 0.3, 0.75);
          const k = tp > 1.5 ? 0.7 : 1;
          w = { stand: Math.max(0.05, 1 - (plant + drive) * k), plant: plant * k, drive: drive * k };
        }
      }
    }
    if (state === "win" && t > 1.2) {
      // the hockey stop (skis across the hill, leaning into it), then he turns three-quarters to us
      const k = ease(t, 1.25, 1.6);
      yaw = lerp(0, Math.PI / 2, k) - (Math.PI / 4) * ease(t, 2.0, 2.5);
      lean = -0.75 * k * (1 - ease(t, 1.9, 2.4));
      w = { stand: 1 };
    }
    if (state === "win" && t > 2.0) {
      // arms up in a V with the poles raised once stopped
      const k = ease(t, 2.0, 2.4);
      w = { stand: 1 - k, victory: Math.max(0.001, k) };
    }
    if (state === "loss" && t > 0.4) {
      plough = 0.32 * ease(t, 0.45, 0.9);
      w = { stand: 1, tuck: 0.25 * ease(t, 0.5, 0.9) };
    }
    if (reveal) cap.visible = false;
    const J = poseMix(w);
    cap.pose(J, { lean, speed: speedK, t, plough, skiYaw });
    cap.rotation.order = "YXZ";
    cap.rotation.y = yaw;
    cap.rotation.x = -Math.atan(SLOPE) * 0.6;
    cap.position.copy(P(x, s, 0));

    // ------------------------------------------------ his fresh tracks: the last few seconds of his path
    if (!reveal) {
      const pts = [];
      for (let k = 60; k >= 0; k--) {
        const tt = t - k * 0.05;
        const w = where(tt);
        pts.push([w.x, w.s - 0.75]);
      }
      tracks.update(pts);
    } else tracks.update([]);
    // a puff of snow at each pole plant
    puffs.update(t, (tb) => {
      if (state !== "push") return null;
      const tp = [0.5, 1.96].find((p) => tb >= p && tb < p + 0.16);
      if (tp === undefined) return null;
      const w = where(tp);
      const side = Math.floor(tb * 97) % 2 ? 1 : -1;
      const at = P(w.x + side * 0.45, w.s + 0.45, 0.05);
      return { x: at.x, y: at.y, z: at.z, side: side * 0.3, k: tp > 1.5 ? 0.6 : 1 };
    });
    // ------------------------------------------------ spray off the ski tails
    const sprayAmt = state === "win" ? (t > 1.2 ? 1.0 - ease(t, 2.0, 2.7) : 0) : state === "loss" ? (t > 0.45 ? 0.55 * (1 - ease(t, 1.6, 2.6)) : 0) : Math.abs(carve) * 0.8;
    spray.update(t, (tb) => {
      if (tb < 0) return null;
      const big = state === "win" ? 2.2 : 1;
      const at = P(x, s + 0.6, 0.05);
      return { x: at.x, y: at.y, z: at.z, side: state === "win" ? 0.4 : carve > 0 ? -1 : 1, k: sprayAmt * big };
    });
    streaks.update(camera, t, state === "tuck" ? ease(t, 0.4, 1.0) * (1 - ease(t, 2.4, 2.8)) : state === "push" ? 0.35 * Math.max(0, 1 - Math.abs(t - 0.85) / 0.5) : 0);

    // ------------------------------------------------ the camera: just behind and above him, a little lag on the turn
    if (state === "tuck") fov = lerp(58, 68, ease(t, 0.4, 1.4) * (1 - ease(t, 2.4, 3.0)));
    if (state === "push") fov = 58 + 4 * Math.max(0, 1 - Math.abs(t - 0.85) / 0.6);
    camera.fov = camera.aspect < 0.5 ? fov + 6 : fov;
    // closer on the push and the tuck: he is smaller standing straight or folded up, so the camera comes in to keep him 8-10 % wide
    const backDefault = state === "push" ? 10.5 : state === "tuck" ? lerp(10.5, 8.6, ease(t, 0.4, 1.4) * (1 - ease(t, 2.4, 3.0))) : 12.5;
    const back = +(Q.get('back') || backDefault);
    // on the win the camera drops under the finish banner (its bulbs at 4.1 m) before it follows him through the arch
    const up = state === "win" ? lerp(5.4, 3.0, ease(t, 0.5, 1.1)) : +(Q.get('up') || 5.4);
    const hc = state === "win" || state === "loss" ? 0 : h * 0.55;
    let cp = P(x - Math.sin(hc) * back * 0.9, s - back, up);
    let look = P(x + Math.sin(hc) * 7, s + 17, 0);
    if (state === "win") {
      // round 5: one camera on the slope below the finish, looking back up the hill: the arch whole and centred, the
      // crowd behind the netting either side, the lamps and the slope filling the screen to the bottom. He comes
      // under the arch towards us and stops just past it, big in the picture.
      cp = P(+(Q.get("cx") || 0), FINISH_S + WIN_STOP + +(Q.get("cd") || WIN_CAM_D), +(Q.get("ch") || 8));
      look = P(0, FINISH_S, +(Q.get("lh") || (camera.aspect < 0.55 ? -2 : 0)));
      // the lens set so the arch (22 m across with its feet) just fits the screen's width on every phone
      camera.fov = +(Q.get("fov") || (2 * Math.atan(0.6 / camera.aspect) * 180) / Math.PI);
    }
    if (state === "loss") {
      const k = ease(t, 1.0, 2.8);
      cp = cp.lerp(P(x - 0.6, s - +(Q.get("lb") || (camera.aspect < 0.55 ? 4.6 : 5.6)), +(Q.get("lu") || 2.8)), k);
      // round 5: aimed a little higher (more on taller phones) so he sits low in the picture, no bare band under him,
      // with the arch whole and the lit range above it
      look = look.lerp(P(x, s + 14, +(Q.get("llh") || (camera.aspect < 0.55 ? 3.8 : 2.4))), k);
    }
    if (reveal) {
      camera.fov = 46;
      cp = P(0, -62, 70);
      look = P(0, FINISH_S * 0.5, 0);
    }
    camera.position.copy(cp);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    world.ridges.position.set(camera.position.x, camera.position.y, camera.position.z);
    world.sun.target.position.copy(P(x, s + 6, 0));
    world.sun.position.copy(world.sun.target.position).addScaledVector(SUN_DIR, 60);
    world.warm.position.copy(P(x + 2, s + 3, 6));
    scene.fog.far = reveal ? 2000 : 260;
    scene.fog.near = reveal ? 1000 : 60;
    blur.uniforms.uAmt.value = state === "tuck" ? ease(t, 0.5, 1.2) * (1 - ease(t, 2.35, 2.75)) : state === "push" ? 0.3 * Math.max(0, 1 - Math.abs(t - 0.85) / 0.45) : 0;

    // gates glow as he passes (pass line gold for a moment)
    for (const g of world.gates) {
      const gs = g.userData.g.s;
      const passed = !reveal && s > gs && s - gs < 6;
      g.userData.dashMat.color.set(passed ? 0xf2c75c : 0x9fb0d6);
    }
    // gold flags wave; taken ones vanish just after he passes (left as a ghost on the reveal)
    world.golds.forEach((f, i) => {
      const u = f.userData;
      u.flg.rotation.y = Math.sin(t * 6 + i) * 0.35;
      const taken = TAKEN.has(i) && s > u.f.s + 0.6 && !reveal;
      f.visible = !taken;
      u.halo.material.opacity = 0.45 + 0.2 * Math.sin(t * 5 + i);
    });

    // ------------------------------------------------ HUD by state
    const kmh = v * 3.6;
    let gatesDone = GATE_LIST.filter((g) => g.s < s).length;
    let goldDone = [...TAKEN].filter((i) => GOLD_LIST[i].s < s).length;
    if (state === "loss") gatesDone = Math.min(gatesDone, 18);
    setStrip(gatesDone, goldDone, kmh);
    frame && frame.setScore(score);
    frame && frame.setTime(state === "loss" ? Math.max(0, 0.4 - t) : state === "win" ? 34.4 : 41 - t);
    show(juice, false);
    if (finger) finger.set({ x: 0, y: 0, on: false });
    show(hint, false);
    setLean(0, false);
    ringGrp.visible = false;
    arcTuck.visible = arcStand.visible = false;
    if (banked) show(banked, false);

    const W = innerWidth;
    const H = innerHeight;
    const capHead = toScreen(P(x, s, 1.8), camera);
    const capFoot = toScreen(P(x, s, 0), camera);

    if (state === "play" || state === "gold") {
      // lean: today's sideways drag, drawn as the finger and the bar
      setLean(carve);
      const fx = W / 2 + carve * W * 0.22;
      finger.set({ x: fx, y: H - 120, press: 1, trail: Math.abs(carve) > 0.15 ? [carve * 46, 0] : null, label: "" });
      hint.textContent = "DRAG SIDEWAYS TO LEAN";
      show(hint, t < 1.2 && state === "play", 1);
      if (state === "gold") {
        const f = GOLD_LIST[2];
        const d = s - f.s;
        if (d > 0 && d < 9) sayAt("GOLD +3", toScreen(P(f.x, f.s, 2.2), camera), 1 - ease(d, 5, 9), "au");
      } else {
        const g = GATE_LIST.find((g) => s - g.s > 0 && s - g.s < 7);
        if (g) sayAt("CLEAN", toScreen(P(g.x, g.s, 2.4), camera), 1 - ease(s - g.s, 3, 7));
      }
    }

    if (state === "push") {
      // the beat: one ring every 0.73 s while the skis run flat
      const flat = t < 2.25;
      const beats = [0.5, 1.23, 1.96];
      const next = beats.find((b) => b > t - 0.12) ?? 9;
      const ph = clamp(1 - (next - t) / 0.73, 0, 1.2);
      ringGrp.visible = flat;
      ringGrp.position.copy(P(x, s - 0.1, 0.05));
      ringGrp.rotation.x = Math.atan(SLOPE);
      approach.scale.setScalar(lerp(2.6, 1, clamp(ph, 0, 1)));
      approach.material.opacity = 0.9 * (ph < 1 ? 1 : clamp(1 - (ph - 1) * 6, 0, 1));
      const hit = beats.find((b) => t >= b && t < b + 0.3);
      flash.material.opacity = hit === 0.5 ? 0.6 * (1 - (t - hit) / 0.3) : 0;
      // the swipes: a perfect one on the first beat, a late one on the third; on the turn the swipe does nothing
      const swipe = (tp) => clamp((t - (tp - 0.12)) / 0.16, 0, 1);
      const fy = H - 230;
      const fxp = W * 0.66;
      if (t < 1.4) {
        const k = swipe(0.5);
        finger.set({ x: fxp, y: fy + 70 * k, press: t > 0.36 && t < 0.8 ? 1 : 0.3, trail: k > 0 && k < 1.6 && t < 0.9 ? [0, 70 * k + 0.1] : null, label: t > 0.36 && t < 0.9 ? "SWIPE DOWN" : "" });
      } else if (t < 2.3) {
        const k = swipe(2.11);
        finger.set({ x: fxp, y: fy + 70 * k, press: t > 1.95 ? 1 : 0.3, trail: k > 0 && t < 2.35 ? [0, 70 * k + 0.1] : null, label: t > 1.95 ? "SWIPE DOWN" : "" });
      } else {
        const k = clamp((t - 2.55) / 0.16, 0, 1);
        finger.set({ x: fxp, y: fy + 70 * k, press: t > 2.45 ? 1 : 0.3, trail: k > 0 ? [0, 70 * k + 0.1] : null, label: "" });
      }
      if (t > 0.5 && t < 1.3) sayAt("PERFECT PUSH", { x: capHead.x, y: capHead.y - 64 }, 1 - ease(t, 1.0, 1.3), "au");
      if (t > 2.11 && t < 2.6) sayAt("LATE · HALF PUSH", { x: capHead.x, y: capHead.y - 64 }, 1 - ease(t, 2.45, 2.6));
      if (t > 2.7) sayAt("CARVING · NO PUSH", { x: capHead.x, y: capHead.y - 64 }, ease(t, 2.7, 2.8) * 0.9, "dim");
      hint.textContent = flat ? "SWIPE DOWN AS THE RINGS MEET" : "MID-CARVE: NO PUSH";
      show(hint, true, 1);
    }

    if (state === "tuck") {
      const hold = t > 0.1 && t < 2.4;
      const slide = clamp((t - 2.4) / 0.35, 0, 1);
      finger.set({ x: W / 2 + slide * 70, y: H - 150, press: hold || slide > 0 ? 1 : 0.3, ring: hold ? clamp((t - 0.1) / 0.45, 0, 1) : 0, trail: slide > 0 ? [70 * slide + 0.1, 0] : null, label: hold ? "HOLD STILL" : "" });
      hint.textContent = t < 2.4 ? "HOLD STILL TO TUCK" : "SLIDE TO LEAN · TUCK ENDS";
      show(hint, true, 1);
      setLean(slide * 0.55, t > 2.3);
      // the turn preview while tucked: wide gold arc (tucked) beside the tight faint one (standing)
      const pk = ease(t, 0.8, 1.2) * (1 - ease(t, 2.35, 2.5));
      if (pk > 0) {
        arcTuck.visible = arcStand.visible = true;
        arcTuck.material.opacity = 0.9 * pk;
        arcStand.material.opacity = 0.45 * pk;
        setArc(arcTuck, s + 2.2, x, 0, 26, 1);
        setArc(arcStand, s + 2.2, x, 0, 11, 1);
      }
      if (t > 0.7 && t < 2.3) sayAt("TUCK", { x: capHead.x, y: capHead.y - 60 }, ease(t, 0.7, 0.9) * (1 - ease(t, 1.6, 2.0)), "au");
    }

    if (state === "win") {
      const bulbsOn = ease(t, 1.2, 1.5);
      world.finish.userData.bulbMat.color.setRGB(lerp(1, 1, bulbsOn), lerp(0.96, 0.78, bulbsOn), lerp(0.84, 0.3, bulbsOn));
      if (t > 1.2) world.finish.userData.setBoard("CAPTAIN JOULZ · PAR 0:27.0", "0:25.6");
      else world.finish.userData.setBoard("CAPTAIN JOULZ", `0:${(24.4 + t).toFixed(1)}`, "#eef2ff");
      confetti.update(Math.max(0, t - 1.25), P(0, FINISH_S, 4.6));
      // the arch's strip flares gold as he crosses
      world.finish.userData.glowMat.opacity = 0.35 + 0.5 * bulbsOn;
      world.finish.userData.archLight.intensity = 40 + 60 * bulbsOn;
      // on a dark plate in the open snow under him, clear of the trees and the netting
      if (t > 2.3 && t < 3.6) sayAt("UNDER PAR", { x: W / 2, y: Math.min(H - 120, capFoot.y + 54) }, ease(t, 2.3, 2.5) * (1 - ease(t, 3.2, 3.6)), "au plate");
      show(banked, t > 3.4, ease(t, 3.4, 3.8));
    }

    if (state === "loss") {
      // floodlights go out bank by bank from the far end towards him
      const lamps = world.lamps.slice().sort((a, b) => b.s - a.s);
      lamps.forEach((l, i) => {
        const at = 0.5 + Math.floor(i / 2) * 0.16;
        const k = 1 - ease(t, at, at + 0.12);
        const near = l.s < s - 10;
        const kk = near ? Math.max(k, 0.22) : k;
        l.glow.material.opacity = 0.9 * kk;
        l.pool.material.opacity = 0.32 * kk;
        l.head.material = l.head.material.clone();
        l.head.material.color.setScalar(lerp(0.18, 1, kk));
      });
      world.warm.intensity = 12 * (1 - 0.8 * ease(t, 0.6, 2.4));
      // the sun drops behind the ridge as the lights go out
      world.sun.intensity = 2.6 * (1 - 0.7 * ease(t, 0.6, 2.6));
      world.sky.material.uniforms.uDim.value = 1 - 0.45 * ease(t, 0.6, 2.6);
      world.range.material.color.setScalar(1 - 0.45 * ease(t, 0.6, 2.6));
      renderer.toneMappingExposure = 1.05 * (1 - 0.3 * ease(t, 0.6, 2.6));
      world.finish.userData.setBoard("CAPTAIN JOULZ", "TIME", "#ff3b5c");
      // above the arch, never over its FINISH banner
      const archTop = toScreen(P(0, FINISH_S, 10.4), camera).y;
      if (t > 0.4 && t < 2.8) sayAt("TIME", { x: W / 2, y: clamp(archTop - 78, 96, H * 0.3) }, ease(t, 0.4, 0.55) * (1 - ease(t, 2.4, 2.8)), "bad");
      show(banked, t > 3.0, ease(t, 3.0, 3.4));
    }

    const sz = renderer.getSize(new THREE.Vector2());
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(sz.x, sz.y);
    composer.render();
    if (reveal) {
      // the picture of the run sits in its card: the canvas is laid over the card's box
      const box = revealDom.querySelector(".rv-pic").getBoundingClientRect();
      const cv = document.getElementById("scene");
      Object.assign(cv.style, { left: box.left + "px", top: box.top + "px", width: box.width + "px", height: box.height + "px" });
    }
  });

  // measuring aid for the art standard: his width on screen as a share of the screen's
  window.__capShare = () => {
    let minX = 1e9, maxX = -1e9;
    const v = new THREE.Vector3();
    cap.updateMatrixWorld(true);
    cap.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      const pos = o.geometry.attributes.position;
      if (!pos) return;
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const p = toScreen(v.clone(), camera);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
      }
    });
    return (maxX - minX) / innerWidth;
  };
}
