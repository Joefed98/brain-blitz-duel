// Crazy Golf pages: golf.html?s=start|aim|chip|map|plan|play|card|win|loss.
//   start (round 3) hole start: the whole-hole plan on its own for 2 s, then it shrinks into the map button
//   map   (round 3) the plan opened mid-hole from the map button, over the low view (tap again or outside to close)
//   plan  today's overhead plan of the whole hole to pick the route, then the camera drops to the low strike view
//   aim   the low camera behind the ball, the aim preview to the first bounce and the power meter (Putt)
//   chip  the same with Chip chosen: the arc in the air to where it lands
//   play  aim, strike, the camera swinging up overhead as the ball rolls
//   card  the score card between holes
//   win   the ball drops, the flag waves
//   loss  the stroke limit: the ball stops short and greys out
import { THREE, Q, makeRenderer, run, gameFrame, chip, show, runBanked, clamp, lerp, ease, smooth, toScreen, hud as hudLayer } from "./kit.js";
import { chipArc, buildCourse, buildBall, buildPutter, aimMarks, rollAt, pathAt, PATH_LEN, TEE, BOUNCE, CUP, BALL_R, HALF } from "./golfScene.js";

// round 3: where the ball lies when the plan is opened mid-hole (after stroke 1, short of the windmill)
const MID_S = TEE.distanceTo(BOUNCE) + 1.5;

export function golfPage({ state = "play" } = {}) {
  const renderer = makeRenderer({ exposure: 1.0 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.03, 200);
  const course = buildCourse(scene, renderer, { hole: state === "win" ? 5 : 3 });
  const frame = gameFrame({ name: "Crazy Golf", icon: "golf", timer: 81, total: 120, score: state === "loss" ? 88 : 112 });
  const hud = hudLayer();

  const { ball, halo } = buildBall();
  scene.add(ball, halo);
  const putter = buildPutter();
  scene.add(putter);
  const aimDir = BOUNCE.clone().sub(TEE).normalize();
  const aim = aimMarks(TEE, BOUNCE);
  scene.add(aim);
  // the chip: over the dome to land short of the windmill door
  const CHIP_TO = new THREE.Vector3(-0.05, 0, 6.9);
  const arc = chipArc(TEE, CHIP_TO, 0.85);
  scene.add(arc);
  const mode = state === "chip" ? "chip" : "putt";
  putter.position.set(TEE.x - aimDir.x * 0.17, 0, TEE.z - aimDir.z * 0.17);
  putter.rotation.y = Math.atan2(aimDir.x, aimDir.z);

  // HUD: hole and stroke chips, the power meter, juice
  const holeChip = chip("<small>HOLE 3 OF 5</small>PAR 4", "", "left:12px;top:12px");
  const strokeChip = chip("", "", "right:12px;top:12px");
  const juice = document.createElement("div");
  juice.className = "juice";
  hud.appendChild(juice);
  show(juice, false);
  const meter = powerMeter(hud);
  const tip = chip(mode === "chip" ? "DRAG BACK · LET GO TO CHIP" : "DRAG BACK · LET GO TO PUTT", "", "left:50%;bottom:78px;transform:translateX(-50%);font-size:12px");
  const sw = puttChip(hud, mode);
  const statusChip = chip("", "", "left:50%;top:52px;transform:translateX(-50%)");
  show(statusChip, false);
  const banked = runBanked(state === "loss" ? 88 : 131, state === "loss" ? "5 holes · +6" : "5 holes · −3");
  const card = state === "card" ? scoreCard(hud) : null;
  const map = mapButton(hud);
  // the plan camera: high behind the tee, framed to fit the whole hole in whatever box it is drawn into
  const planCam = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
  const HOLE_BOX = [];
  for (const x of [-(HALF + 0.35), HALF + 0.35]) for (const z of [-0.7, 19.9]) for (const y of [0, 0.4]) HOLE_BOX.push(new THREE.Vector3(x, y, z));
  HOLE_BOX.push(new THREE.Vector3(0, 3.2, 9.2)); // the windmill's top sail
  const fitPlan = (aspect) => {
    planCam.aspect = aspect;
    planCam.position.set(0, 17, -3.6);
    planCam.lookAt(0, 0, 10.0);
    let lo = 8, hi = 100;
    for (let i = 0; i < 16; i++) {
      planCam.fov = (lo + hi) / 2;
      planCam.updateProjectionMatrix();
      planCam.updateMatrixWorld();
      const fits = HOLE_BOX.every((c) => {
        const v = c.clone().project(planCam);
        return Math.abs(v.x) <= 0.96 && Math.abs(v.y) <= 0.95;
      });
      if (fits) hi = planCam.fov;
      else lo = planCam.fov;
    }
    planCam.fov = hi;
    planCam.updateProjectionMatrix();
  };
  // stroke 1's line on the plan (only drawn on the plan, mid-hole)
  const trail = new THREE.Group();
  {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
    for (let s0 = 0.3; s0 < MID_S - 0.2; s0 += 0.32) {
      const q = pathAt(s0);
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), mat);
      d.rotation.x = -Math.PI / 2;
      d.position.set(q.x, 0.01, q.z);
      trail.add(d);
    }
    trail.visible = false;
    scene.add(trail);
  }

  const STRIKE = 0.9; // the putt leaves the face
  const lossLen = PATH_LEN - 1.55;
  const roll = (t) => (state === "loss" ? rollAt(t, { len: lossLen, vEnd: 0 }) : rollAt(t));
  const total = roll(0).tEnd;

  run((t) => {
    renderer.fit(camera);
    course.mill.hub.rotation.z = -t * 0.9;
    course.flag.wave(t * (state === "win" ? 1.8 : 1));

    // where the ball is on this page's timeline
    let rt; // time since the strike
    if (state === "aim" || state === "chip" || state === "plan" || state === "start" || state === "map") rt = -1;
    else if (state === "play") rt = t - STRIKE;
    else if (state === "card") rt = 99;
    else if (state === "win") rt = total - 1.1 + t; // the last metre, then the drop
    else rt = total - 1.4 + t; // loss: the last of the putt
    const r = roll(Math.max(0, rt));
    const p = state === "map" ? pathAt(MID_S) : rt < 0 ? TEE.clone() : r.p;
    let y = BALL_R;
    // the drop: once at the cup the ball sinks out of sight
    const dropT = rt - total;
    if (state === "win" && dropT > 0) {
      const k = clamp(dropT / 0.35, 0, 1);
      p.lerp(CUP, k);
      y = BALL_R - k * k * 0.26;
    }
    ball.position.set(p.x, y, p.z);
    ball.rotation.x = r.s / BALL_R;
    halo.position.set(p.x, 0.007, p.z);
    halo.visible = y > 0;
    ball.visible = state !== "card";
    halo.visible = halo.visible && state !== "card";
    // from the plan's height the ball needs a bigger ring to be found at a glance
    halo.scale.setScalar(state === "plan" ? lerp(4, 1, ease(t, 1.4, 2.4)) : 1);

    // the aim preview and putter show only while aiming
    const aiming = rt < 0.05;
    aim.visible = aiming && mode === "putt" && state !== "map";
    arc.visible = aiming && mode === "chip";
    arc.ring.scale.setScalar(1 + 0.12 * Math.sin(t * 6));
    putter.visible = rt < 0.35 && state !== "map";
    putter.scale.setScalar(0.8);
    const pull = state === "start" ? 0.3 * ease(t, 2.8, 3.4) : state === "aim" || state === "chip" ? 0.55 + 0.1 * Math.sin(t * 2.2) : state === "plan" ? 0.5 * ease(t, 2.6, 3.4) : clamp(t / 0.75, 0, 1) * 0.68;
    const back = rt < 0 ? pull * 0.38 : Math.max(-0.05, 0.38 * 0.68 - (rt + 0.0) * 6);
    putter.position.set(TEE.x - aimDir.x * (0.17 + back), 0, TEE.z - aimDir.z * (0.17 + back));
    aim.ring.scale.setScalar(1 + 0.12 * Math.sin(t * 6));

    // cameras
    const low = (q = TEE, dir = null) => {
      camera.fov = camera.aspect < 0.5 ? 58 : 52;
      // behind the ball, turned halfway between the aim and the fairway so the windmill is in view
      const f = dir || aimDir.clone().lerp(new THREE.Vector3(0, 0, 1), 0.55).normalize();
      camera.position.set(q.x - f.x * 1.9, 0.95, q.z - f.z * 1.9);
      camera.lookAt(q.x + f.x * 4.2, 0.0, q.z + f.z * 4.2);
    };
    const over = (q) => {
      camera.fov = 48;
      // high behind the ball (about 50°), so the windmill and castle are seen from the front as the ball reaches them
      const h = camera.aspect < 0.5 ? 5.9 : 5.4;
      camera.position.set(q.x * 0.4, h, q.z - 3.0);
      camera.lookAt(q.x * 0.4, 0, q.z + 1.0);
    };
    if (state === "aim" || state === "chip" || state === "start") low();
    else if (state === "map") {
      // mid-hole: the low view behind the ball, lined up on the windmill door
      const q = pathAt(MID_S);
      low(q, new THREE.Vector3(0.05, 0, 9.0).sub(q).setY(0).normalize());
    }
    else if (state === "plan") {
      // today's whole-hole plan from overhead, held, then down to the low camera for the strike
      const tall = camera.aspect < 0.5;
      const f = aimDir.clone().lerp(new THREE.Vector3(0, 0, 1), 0.55).normalize();
      const lowPos = new THREE.Vector3(TEE.x - f.x * 1.9, 0.95, TEE.z - f.z * 1.9);
      const lowAt = new THREE.Vector3(TEE.x + f.x * 4.2, 0, TEE.z + f.z * 4.2);
      const topPos = new THREE.Vector3(0, 27.5, 8.75);
      const topAt = new THREE.Vector3(0, 0, 8.8);
      const k = smooth((t - 1.4) / 1.5);
      // the camera drops along an arc: it comes down behind the tee before it levels out
      const pos = topPos.clone().lerp(lowPos, k);
      pos.y = lerp(topPos.y, lowPos.y, Math.pow(k, 0.7));
      pos.z = lerp(topPos.z, lowPos.z, Math.pow(k, 0.55));
      camera.up.set(0, 0, 1).lerp(new THREE.Vector3(0, 1, 0), k).normalize();
      camera.position.copy(pos);
      camera.lookAt(topAt.clone().lerp(lowAt, Math.pow(k, 0.8)));
      camera.up.set(0, 1, 0);
      camera.fov = lerp(48, tall ? 58 : 52, k);
    }
    else if (state === "play") {
      // swing from the low camera up to the overhead over 1.3 s after the strike, then follow
      low();
      const a = camera.position.clone();
      const qa = new THREE.Quaternion().copy(camera.quaternion);
      over(p);
      const k = smooth((rt - 0.05) / 1.3);
      camera.position.lerpVectors(a, camera.position, k);
      const qb = camera.quaternion.clone();
      camera.quaternion.slerpQuaternions(qa, qb, k);
      camera.fov = lerp(camera.aspect < 0.5 ? 58 : 52, 48, k);
    } else if (state === "card") {
      camera.fov = 50;
      camera.position.set(0, 19, 9.6);
      camera.lookAt(0, 0, 10.2);
    } else if (state === "win") {
      // low by the cup, easing round as the ball drops
      camera.fov = 50;
      const a = -0.5 + ease(t, 0.2, 3.6) * 0.55;
      camera.position.set(CUP.x + Math.sin(a) * 2.7, 1.05 - ease(t, 0, 2) * 0.12, CUP.z - Math.cos(a) * 2.7);
      camera.lookAt(CUP.x - 0.1, 0.5, CUP.z);
    } else {
      over(new THREE.Vector3(0.3, 0, 15.6));
    }
    if (Q.get("cam")) {
      const c = Q.get("cam").split(",").map(Number);
      camera.position.set(c[0], c[1], c[2]);
      camera.lookAt(c[3], c[4], c[5]);
    }
    camera.updateProjectionMatrix();

    // HUD
    const stroke = state === "loss" ? 7 : state === "map" ? 2 : state === "card" || state === "win" ? 2 : 1;
    strokeChip.innerHTML = `<small>STROKE</small>${stroke} of 7`;
    strokeChip.className = state === "loss" ? "chip bad" : "chip";
    const powerK = state === "aim" || state === "chip" || state === "plan" || state === "start" ? pull : state === "play" ? (rt < 0 ? pull : 0.68) : 0;
    // hole start: the plan alone, then the play HUD fades in once it has shrunk into the button
    const hudK = state === "start" ? ease(t, 2.6, 3.0) : 1;
    meter.set(powerK, (state === "aim" || state === "chip" || (state === "start" && hudK > 0) || (state === "plan" && t > 2.4) || (state === "play" && rt < 0.6)) && hudK > 0);
    if (state === "start") meter.el.style.opacity = String(hudK);
    show(tip, state === "aim" || state === "chip" || (state === "start" && hudK > 0) || (state === "play" && rt < 0), hudK);
    show(sw, state === "plan" || state === "aim" || state === "chip" || state === "map" || (state === "start" && hudK > 0) || (state === "play" && rt < 0.3), hudK);
    show(holeChip, state !== "card");
    show(strokeChip, state !== "card", state === "start" ? Math.max(0.0001, hudK) : 1);
    show(juice, false);
    if (state === "play") {
      // small juice words on the props as the ball passes them
      const at = (s0, s1) => r.s > s0 && r.s < s1;
      const bounceS = TEE.distanceTo(BOUNCE);
      if (rt > 0 && at(bounceS - 0.2, bounceS + 1.2)) word("BANK!", BOUNCE.clone().setY(0.5));
      else if (rt > 0 && at(bounceS + 4.1, bounceS + 5.8)) word("THROUGH!", new THREE.Vector3(0, 0.9, 9.3));
    }
    if (state === "win") {
      if (dropT > 0) word("IN!", CUP.clone().setY(0.7), ease(dropT, 0, 0.2) * (1 - ease(t, 3.0, 3.4)));
      statusChip.innerHTML = "<small>HOLE 5</small>BIRDIE · 2";
      statusChip.className = "chip gold";
      show(statusChip, dropT > 0.2, ease(dropT, 0.2, 0.5));
      show(holeChip, false);
      show(strokeChip, false);
      show(banked, t > 3.4, ease(t, 3.4, 3.8));
      frame.setScore(Math.round(lerp(112, 131, ease(t, 1.6, 3.0))));
    }
    if (state === "loss") {
      // stopped short on the last stroke: the ball greys out
      const stopped = rt > total;
      const k = stopped ? ease(rt - total, 0.1, 0.8) : 0;
      ball.mat.color.setRGB(1, 1, 1).lerp(new THREE.Color(0x5d626c), k);
      ball.mat.roughness = lerp(0.35, 0.9, k);
      ball.mat.clearcoat = 0.6 * (1 - k);
      halo.material.opacity = 0.35 * (1 - k);
      statusChip.innerHTML = "STROKE LIMIT";
      statusChip.className = "chip bad";
      show(statusChip, stopped, k);
      show(banked, rt > total + 1.6, ease(rt, total + 1.6, total + 2.0));
      frame.setTime(Math.max(0, 81 - t));
    }
    if (card) card.step(t);
    if (state !== "loss" && state !== "win") frame.setTime(81 - t);
    renderer.render(scene, camera);

    // round 3: the plan, drawn into the map button, the full screen at hole start, or the open panel
    const W = renderer.domElement.clientWidth;
    const H = renderer.domElement.clientHeight;
    const btn = { x: W - 12 - 44, y: 66, w: 44, h: 44 };
    const panel = { x: 8, y: 118, w: W - 16, h: H - 118 - 84 };
    const usesMap = state === "start" || state === "aim" || state === "chip" || state === "map" || state === "play";
    let rect = null;
    if (state === "start") {
      const k = smooth((t - 2.0) / 0.7);
      const full = { x: 0, y: 0, w: W, h: H };
      rect = { x: lerp(full.x, btn.x, k), y: lerp(full.y, btn.y, k), w: lerp(full.w, btn.w, k), h: lerp(full.h, btn.h, k) };
    } else if (state === "map") rect = panel;
    else if (usesMap) rect = btn;
    map.set(usesMap ? (state === "map" ? "open" : "closed") : "off", rect, state === "start" ? ease(t, 2.4, 2.8) : 1, state === "start" && t < 2.0);
    if (rect) {
      const inset = rect === panel || (state === "start" && t < 2.0) ? 0 : 3;
      const r2 = { x: rect.x + inset, y: rect.y + inset, w: rect.w - inset * 2, h: rect.h - inset * 2 };
      fitPlan(r2.w / r2.h);
      // on the plan the ball wears a bigger, pulsing ring so it is found at a glance
      const hs = halo.scale.x;
      halo.scale.setScalar(state === "map" ? 3.4 + 0.5 * Math.sin(t * 5) : 4.2);
      halo.visible = true;
      const pv = putter.visible;
      putter.visible = false;
      const av = aim.visible;
      aim.visible = false;
      const cv = arc.visible;
      arc.visible = false;
      trail.visible = state === "map";
      renderer.setScissorTest(true);
      renderer.setViewport(r2.x, H - r2.y - r2.h, r2.w, r2.h);
      renderer.setScissor(r2.x, H - r2.y - r2.h, r2.w, r2.h);
      renderer.render(scene, planCam);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, W, H);
      halo.scale.setScalar(hs);
      putter.visible = pv;
      aim.visible = av;
      arc.visible = cv;
      trail.visible = false;
    }
  });

  function word(text, at, k = 1) {
    const s = toScreen(at, camera);
    juice.textContent = text;
    juice.style.left = s.x + "px";
    juice.style.top = s.y + "px";
    show(juice, !s.behind && k > 0, k);
  }
}

// the power meter: a tall segmented bar on the right, green to gold to red, with the share as a number
function powerMeter(hud) {
  const el = document.createElement("div");
  el.style.cssText = "position:absolute;right:14px;top:50%;transform:translateY(-40%);width:44px;display:flex;flex-direction:column;align-items:center;gap:6px";
  el.innerHTML = `
    <div style="font:800 11px Archivo;letter-spacing:.1em;color:#fff;text-shadow:0 1px 2px #000">POWER</div>
    <div style="position:relative;width:26px;height:210px;border-radius:13px;background:rgba(4,6,12,.72);border:1px solid rgba(255,255,255,.22);overflow:hidden;padding:3px;box-sizing:border-box">
      <div class="pm-fill" style="position:absolute;left:3px;right:3px;bottom:3px;border-radius:10px;background:linear-gradient(0deg,#4cc24a 0%,#b9e04a 40%,#f2c75c 62%,#ff8a3a 82%,#d8314c 100%);background-size:100% 204px;background-position:bottom"></div>
      ${Array.from({ length: 9 }, (_, i) => `<div style="position:absolute;left:0;right:0;height:2px;background:rgba(4,6,12,.75);bottom:${3 + ((i + 1) * 204) / 10}px"></div>`).join("")}
      <div style="position:absolute;left:-2px;right:-2px;height:3px;background:#fff;bottom:${3 + 0.66 * 204}px;box-shadow:0 0 6px #fff"></div>
    </div>
    <div class="pm-v" style="font:900 15px Archivo;color:#fff;text-shadow:0 1px 2px #000;font-variant-numeric:tabular-nums">0%</div>`;
  hud.appendChild(el);
  const fill = el.querySelector(".pm-fill");
  const v = el.querySelector(".pm-v");
  return {
    el,
    set(k, on) {
      fill.style.height = Math.round(clamp(k, 0, 1) * 204) + "px";
      v.textContent = Math.round(k * 100) + "%";
      show(el, on);
    },
  };
}

// the score card between holes
function scoreCard(hud) {
  const pars = [3, 4, 4, 3, 5];
  const you = [3, 3, 3, null, null];
  const el = document.createElement("div");
  el.style.cssText = "position:absolute;inset:0;background:rgba(6,8,18,.55);display:grid;place-items:center";
  const cell = (v, extra = "") => `<td style="padding:8px 0;text-align:center;${extra}">${v}</td>`;
  const diff = (y, p) => (y == null ? "" : y < p ? "background:#f2c75c;color:#1a1408;border-radius:50%" : y > p ? "outline:2px solid #d8314c;border-radius:4px" : "");
  el.innerHTML = `
    <div class="sc" style="width:min(340px,86vw);border-radius:18px;background:linear-gradient(180deg,#fbf6ea,#efe5cf);color:#1a1408;box-shadow:0 18px 40px rgba(0,0,0,.5);overflow:hidden;font-family:Archivo">
      <div style="background:#1f6f3a;color:#fff;padding:14px 16px 12px;display:flex;justify-content:space-between;align-items:baseline">
        <div style="font:900 18px Archivo;letter-spacing:.04em">HOLE 3 · BIRDIE</div>
        <div style="font:800 13px Archivo;opacity:.85">Crazy Golf</div>
      </div>
      <table style="width:100%;border-collapse:collapse;font:800 15px Archivo;font-variant-numeric:tabular-nums">
        <tr style="font-size:12px;color:#6b5e45">${cell("HOLE", "text-align:left;padding-left:16px;width:64px")}${pars.map((_, i) => cell(i + 1)).join("")}${cell("TOT")}</tr>
        <tr style="border-top:1px solid #d9ccb0">${cell("PAR", "text-align:left;padding-left:16px;font-size:12px;color:#6b5e45")}${pars.map((p) => cell(p)).join("")}${cell(19)}</tr>
        <tr style="border-top:1px solid #d9ccb0">${cell("YOU", "text-align:left;padding-left:16px;font-size:12px;color:#6b5e45")}${you
          .map((y, i) => `<td style="text-align:center;padding:6px 0"><span class="sc-y" data-i="${i}" style="display:inline-grid;place-items:center;width:28px;height:28px;${diff(y, pars[i])}">${y ?? "·"}</span></td>`)
          .join("")}${cell("9")}</tr>
      </table>
      <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px 16px;border-top:1px solid #d9ccb0">
        <div style="font:800 13px Archivo;color:#6b5e45">TO PAR <b style="color:#1f6f3a;font-size:20px;margin-left:4px">−2</b></div>
        <div style="font:800 15px Archivo;padding:11px 18px;border-radius:12px;background:linear-gradient(165deg,#fbedc4,#d2ac5e);color:#1a1408">HOLE 4 ›</div>
      </div>
    </div>`;
  hud.appendChild(el);
  const sc = el.querySelector(".sc");
  const last = el.querySelector('.sc-y[data-i="2"]');
  return {
    step(t) {
      sc.style.transform = `translateY(${(1 - smooth(t / 0.5)) * 30}px)`;
      sc.style.opacity = String(smooth(t / 0.4));
      last.style.transform = `scale(${1 + 0.35 * Math.max(0, 1 - Math.abs(t - 0.9) / 0.3)})`;
    },
  };
}

// today's Putt / Chip switch, kept: a dark pill at the bottom, the chosen side lit
function puttChip(hud, mode) {
  const el = document.createElement("div");
  el.style.cssText = "position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:4px;padding:4px;border-radius:16px;background:rgba(9,13,26,.86);border:1px solid rgba(255,255,255,.14)";
  const btn = (label, on) =>
    `<div style="min-width:66px;height:44px;display:grid;place-items:center;border-radius:12px;font:800 15px Archivo;${
      on ? "background:#2a3d78;color:#fff;border:2px solid #8fb0ff" : "color:#bdbdcc;border:2px solid transparent"
    }">${label}</div>`;
  el.innerHTML = btn("Putt", mode === "putt") + btn("Chip", mode === "chip");
  hud.appendChild(el);
  return el;
}

// round 3: the map button (44 px, top right, under the stroke chip). Closed, it is a live mini-map of the hole
// framed in gold; open, it shows a cross and the plan fills the width over a dimmed low view (tap outside closes).
function mapButton(hud) {
  const frame = document.createElement("div");
  frame.style.cssText = "position:absolute;box-sizing:border-box;pointer-events:none";
  const btn = document.createElement("div");
  btn.style.cssText = "position:absolute;right:12px;top:66px;width:44px;height:44px;box-sizing:border-box;border-radius:8px;display:grid;place-items:center";
  const label = document.createElement("div");
  label.textContent = "MAP";
  label.style.cssText = "position:absolute;right:12px;top:113px;width:44px;text-align:center;font:800 10px Archivo;letter-spacing:.08em;color:#fff;text-shadow:0 1px 2px #000";
  const tipOut = document.createElement("div");
  tipOut.className = "chip";
  tipOut.textContent = "TAP OUTSIDE TO CLOSE";
  tipOut.style.cssText = "left:50%;bottom:62px;transform:translateX(-50%);font-size:11px;padding:4px 9px";
  hud.append(frame, btn, label, tipOut);
  return {
    set(mode, rect, k, alone) {
      show(btn, mode !== "off" && !alone, k);
      show(label, mode === "closed" && !alone, k);
      show(tipOut, mode === "open");
      if (mode === "open") {
        btn.style.background = "rgba(9,13,26,.92)";
        btn.style.border = "2px solid #f2c75c";
        btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
      } else {
        btn.style.background = "transparent";
        btn.style.border = "3px solid #f2c75c";
        btn.style.boxShadow = "0 2px 8px rgba(0,0,0,.55)";
        btn.innerHTML = "";
      }
      // the open panel: a thin gold edge and everything outside it dimmed
      const open = mode === "open";
      show(frame, open || alone, 1);
      if (open) {
        Object.assign(frame.style, { left: rect.x + "px", top: rect.y + "px", width: rect.w + "px", height: rect.h + "px", border: "2px solid rgba(242,199,92,.9)", borderRadius: "4px", boxShadow: "0 0 0 9999px rgba(4,6,12,.55), 0 8px 30px rgba(0,0,0,.6)" });
      } else if (alone) {
        Object.assign(frame.style, { left: "0px", top: "0px", width: rect.w + "px", height: rect.h + "px", border: "none", boxShadow: "none" });
      }
    },
  };
}
