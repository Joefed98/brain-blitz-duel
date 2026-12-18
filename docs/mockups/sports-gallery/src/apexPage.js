// The Apex page logic shared by apex.html (states: race, easy, win, loss) and apex-controls.html (schemes).
import { THREE, Q, makeRenderer, run, gameFrame, chip, show, runBanked, clamp, lerp, smooth, ease, toScreen } from "./kit.js";
import { buildApex, buildCar, placeCar, smokeSystem, idxAtTime, trackPoint, trackTangent, speedAt, curvAt, lineAt, CORNERS, N, LAP_T, HALF } from "./apexScene.js";

export function apexPage({ state = "race", controls = "joystick" } = {}) {
  const easy = state === "easy";
  const renderer = makeRenderer({ exposure: 1.05 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.3, 2000);
  const world = buildApex(scene, renderer, { racingLine: easy });
  const car = buildCar();
  scene.add(car);
  const smoke = smokeSystem(scene);
  const frame = gameFrame({ name: "Apex", icon: "flag", timer: 61, total: 99, score: 0 });

  // HUD
  const lap = chip("LAP 2/2", "", "left:12px;top:12px");
  const clk = chip("1:02.4", "", "right:12px;top:12px");
  const gap = chip("", "", "left:50%;top:12px;transform:translateX(-50%)");
  const speed = chip('<b class="spd">0</b><small>KM/H</small>', "", "left:12px;bottom:22px;padding:8px 12px;border-radius:12px;font-size:24px");
  const finishChip = chip("", "gold", "left:50%;top:56px;transform:translateX(-50%)");
  show(finishChip, false);
  const juice = document.createElement("div");
  juice.className = "juice";
  document.getElementById("hud").appendChild(juice);
  const banked = runBanked(state === "win" ? 186 : 118, state === "win" ? "1:31.8 · new best" : "1 lap · 1,412 m");

  // controls on screen
  const ctlLayer = document.createElement("div");
  document.getElementById("hud").appendChild(ctlLayer);
  if (state === "race" || state === "slide" || state === "easy" || Q.get("c")) drawControls(ctlLayer, controls);

  // pick the showcase corner: the one with the next braking strip closest after it
  let best = CORNERS[0];
  let bestGap = 1e9;
  for (let i = 0; i < CORNERS.length; i++) {
    const c = CORNERS[i];
    const nx = CORNERS[(i + 1) % CORNERS.length];
    const g = (nx.brake - c.apex + N) % N;
    if (g < bestGap && g > 120) {
      bestGap = g;
      best = c;
    }
  }

  // time along the lap for a track index
  const timeAtIdx = (idx) => {
    let lo = 0;
    let hi = LAP_T;
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (idxAtTime(m) < idx) lo = m;
      else hi = m;
    }
    return lo;
  };
  const SHOW = Number(Q.get("at") || 0);
  const PER = Math.round(50 / (LAP_T > 0 ? trackPoint(1).distanceTo(trackPoint(0)) : 1));
  // race: 2 s in, the car is braking towards the 100 board with the strip just ahead; slide: mid-corner
  const raceT0 = (state === "slide" ? timeAtIdx((best.apex + 6) % N) : timeAtIdx((best.brake - Math.round(PER * 0.62) + N) % N)) - 2.0 + SHOW;

  window.__dbg = { best, CORNERS, raceT0, idxAtTime, PER, N };
  const carState = (tt) => {
    const f = idxAtTime(tt);
    const v = speedAt(f);
    const k = curvAt(f);
    const ay = v * v * k;
    const slip = clamp((Math.abs(ay) - 27) / 5, 0, 1);
    return { f, v, k, slip, lat: lineAt(f), yaw: Math.sign(k) * slip * 0.2, steer: clamp(k * 60, -0.4, 0.4) };
  };
  const rearSample = (tt) => {
    const s = carState(tt);
    const p = trackPoint(s.f, s.lat);
    const t = trackTangent(s.f);
    const side = new THREE.Vector3(-t.z, 0, t.x);
    return { pos: p.sub(t.clone().multiplyScalar(1.35)), side, slip: s.slip };
  };

  const chase = (pos, heading, back = 10, up = 5.6, ahead = 11) => {
    camera.position.copy(pos).sub(heading.clone().multiplyScalar(back)).setY(pos.y + up);
    camera.lookAt(pos.clone().add(heading.clone().multiplyScalar(ahead)).setY(0.2));
  };

  run((t) => {
    renderer.fit(camera);
    camera.fov = camera.aspect < 0.6 ? 62 : 52;
    camera.updateProjectionMatrix();
    let spd = 0;
    if (state === "race" || state === "slide" || state === "easy" || state === "controls") {
      const tt = raceT0 + t;
      const s = carState(tt);
      placeCar(car, s.f, s.lat, s.yaw, s.steer + Math.sign(s.k) * s.slip * -0.25);
      const head = trackTangent(s.f + 6).add(trackTangent(s.f)).normalize();
      chase(car.position, head);
      smoke.update(tt, state === "race" ? (x) => { const r = rearSample(x); r.slip = Math.max(0, r.slip - 0.5); return r; } : rearSample);
      spd = Math.round(s.v * 3.6);
      // the sector chip: gap to best, shown for 2.5 s after the sector line (the corner's exit)
      gap.innerHTML = '<small>SECTOR 2</small>−0.34';
      gap.className = "chip good";
      show(gap, true);
      lap.textContent = "LAP 2/2";
      clk.textContent = fmt(62.4 + t);
      frame.setTime(61 - t);
      car.brake.material.color.set(s.v < speedAt(s.f - 8) ? 0xff2030 : 0x551015);
    } else if (state === "win") {
      // the last metres: under the flag at 1.6 s, a slide past the line, the drone orbiting round to the front
      const F = world.FINISH_I;
      const v0 = 50;
      const DEC = 26;
      const tLine = 1.6;
      const dist = t < tLine ? v0 * (t - tLine) : v0 * (t - tLine) - 0.5 * DEC * (t - tLine) ** 2;
      const tStop = tLine + v0 / DEC;
      const d = t < tStop ? dist : v0 * (tStop - tLine) - 0.5 * DEC * (tStop - tLine) ** 2;
      const f = F + d / (LAP_T > 0 ? 1 : 1) / ((trackPoint(F + 1).distanceTo(trackPoint(F))) || 1);
      const slide = ease(t, tLine, tLine + 1.4) * 0.55;
      placeCar(car, f, lerp(0, 2.2, ease(t, tLine, 3.5)), slide, 0.35 * ease(t, tLine, tLine + 0.5));
      const head = trackTangent(f);
      // drone: an orbit from behind to the front over 1.0–3.4 s, then holds
      const k = ease(t, 0.9, 3.6);
      const ang = Math.PI + k * (Math.PI * 0.92);
      const r = lerp(8.5, 10.5, k);
      const base = Math.atan2(head.x, head.z);
      camera.position.set(car.position.x + Math.sin(base + ang) * r, lerp(2.7, 4.2, Math.sin(k * Math.PI)) + k * 0.4, car.position.z + Math.cos(base + ang) * r);
      camera.lookAt(car.position.clone().setY(0.8));
      world.cflag.wave(t);
      smoke.update(t, (tt) => {
        if (tt < tLine + 0.1) return null;
        const p = car.position.clone();
        const side = new THREE.Vector3(-head.z, 0, head.x);
        return { pos: p.sub(head.clone().multiplyScalar(1.3)), side, slip: 0.45 * clamp((tStop - tt) / 1.6, 0, 1) * ease(tt, tLine, tLine + 0.3) };
      });
      spd = Math.max(0, Math.round((t < tLine ? v0 : Math.max(0, v0 - DEC * (t - tLine))) * 3.6));
      lap.textContent = "LAP 2/2";
      clk.textContent = fmt(Math.min(91.8, 90.2 + t));
      frame.setTime(Math.max(7, 8.8 - t));
      finishChip.innerHTML = "<small>FINISH</small>1:31.8 · P1";
      show(finishChip, t > tLine, ease(t, tLine, tLine + 0.3));
      show(gap, t > tLine + 0.2, ease(t, tLine + 0.2, tLine + 0.5));
      gap.className = "chip good";
      gap.style.top = "12px";
      gap.innerHTML = "<small>LAP</small>−1.07";
      juice.textContent = "CHEQUERED!";
      const sp = toScreen(car.position.clone().setY(2.6), camera);
      juice.style.left = sp.x + "px";
      juice.style.top = sp.y - 52 + "px";
      show(juice, t > tLine && t < tLine + 1.6, 1 - ease(t, tLine + 1.1, tLine + 1.6));
      show(banked, t > 3.9, ease(t, 3.9, 4.3));
      frame.setScore(Math.round(186 * ease(t, 2.0, 3.6)));
      show(speed, t < 3.9);
    } else if (state === "loss") {
      // time runs out on the back straight: the car rolls off the line to the left and stops on the run-off
      const F = (CORNERS[2] ? CORNERS[2].apex : 600) + 90;
      const v0 = 40;
      const dec = 9;
      const tS = v0 / dec;
      const d = t < tS ? v0 * t - 0.5 * dec * t * t : v0 * tS - 0.5 * dec * tS * tS;
      const step = trackPoint(F + 1).distanceTo(trackPoint(F));
      const f = F + d / step;
      const lat = lerp(0, HALF + 2.2, ease(t, 0.4, tS));
      placeCar(car, f, lat, -0.25 * ease(t, 0.4, tS * 0.7) + 0.15 * ease(t, tS * 0.7, tS), -0.3 * (ease(t, 0.3, 1.2) - ease(t, 2.6, 4)));
      const head = trackTangent(F);
      // the camera stops following and settles close behind and beside the car on the run-off, its rain light in view
      const hold = ease(t, 0.3, 2.6);
      const nrm = new THREE.Vector3(-head.z, 0, head.x);
      const follow = trackPoint(f, lerp(0, HALF * 0.4, hold)).sub(head.clone().multiplyScalar(9.6)).setY(5.6);
      const carDir = new THREE.Vector3(Math.sin(car.rotation.y), 0, Math.cos(car.rotation.y));
      const close = car.position.clone().sub(carDir.multiplyScalar(7.2)).sub(nrm.clone().multiplyScalar(1.2)).setY(2.6);
      camera.position.lerpVectors(follow, close, hold);
      camera.lookAt(car.position.clone().setY(0.6));
      smoke.update(t, () => null);
      // the rain light flashes as a stopped car's does: bright, then a low glow (never dark, so it reads in any frame)
      const on = t > 0.8 ? (Math.floor(t * 2.6) % 2 === 0 ? 1 : 0.32) : 0;
      car.brake.material.color.set(on ? new THREE.Color(0x5a0a14).lerp(new THREE.Color(0xff3346), on) : new THREE.Color(0x330810));
      car.rain.bloom.visible = on > 0;
      car.rain.bloom.material.opacity = on;
      car.rain.bloom.scale.set(1.3 * (0.6 + 0.4 * on), 1.0 * (0.6 + 0.4 * on), 1);
      car.rain.light.intensity = 6 * on;
      spd = Math.round(Math.max(0, v0 - dec * t) * 3.6);
      frame.setTime(Math.max(0, 0.6 - t));
      clk.textContent = "1:38.9";
      lap.textContent = "LAP 2/2";
      show(gap, false);
      juice.textContent = "TIME";
      juice.style.color = "#ffd0d6";
      juice.style.textShadow = "0 2px 0 rgba(0,0,0,.45), 0 0 14px rgba(255,59,92,.7)";
      const sp = toScreen(car.position.clone().setY(2.4), camera);
      juice.style.left = sp.x + "px";
      juice.style.top = sp.y - 40 + "px";
      show(juice, t > 0.5 && t < 3.6, ease(t, 0.5, 0.8) * (1 - ease(t, 3.1, 3.6)));
      show(banked, t > tS + 0.3, ease(t, tS + 0.3, tS + 0.7));
      frame.setScore(Math.round(118 * ease(t, tS - 1.2, tS + 0.2)));
      show(speed, t < tS + 0.3);
    }
    if (Q.get("top")) {
      camera.position.copy(car.position).add(new THREE.Vector3(0, Number(Q.get("top")), 0.01));
      camera.lookAt(car.position);
    }
    speed.querySelector(".spd").textContent = String(spd);
    world.sunFollow(car.position);
    renderer.render(scene, camera);
  });
}

const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

// The three schemes, as each looks on screen.
function drawControls(layer, scheme) {
  if (scheme === "joystick") {
    // today's one-thumb stick: a faint ring, the knob, kept below the car
    layer.innerHTML = `<div style="position:absolute;left:50%;bottom:26px;width:120px;height:120px;margin-left:-60px;border-radius:50%;
        border:2px solid rgba(255,255,255,.28);background:radial-gradient(circle,rgba(4,6,12,.18),rgba(4,6,12,.32))"></div>
      <div style="position:absolute;left:50%;bottom:72px;width:30px;height:30px;margin-left:-6px;border-radius:50%;
        background:radial-gradient(circle at 40% 35%,#fbedc4,#d2ac5e);box-shadow:0 2px 6px rgba(0,0,0,.5)"></div>`;
  } else if (scheme === "tilt") {
    // tilt: the phone is the wheel; a slim steering arc shows the lean, the whole lower screen is brake on hold
    layer.innerHTML = `<svg style="position:absolute;left:50%;bottom:34px;margin-left:-110px" width="220" height="64" viewBox="0 0 220 64">
        <path d="M14 58 A100 100 0 0 1 206 58" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="4" stroke-linecap="round"/>
        <path d="M110 8 A100 100 0 0 1 168 24" fill="none" stroke="#e2c07a" stroke-width="5" stroke-linecap="round"/>
        <circle cx="168" cy="24" r="7" fill="#e2c07a"/></svg>
      <div class="chip" style="left:50%;bottom:8px;transform:translateX(-50%);font-size:11px;padding:4px 9px">TILT 14° RIGHT</div>
      <div class="chip" style="right:12px;bottom:72px;font-size:12px">HOLD TO BRAKE</div>`;
  } else if (scheme === "thumbs") {
    // two-thumb hold zones: left half steers left, right half steers right, both together brake
    layer.innerHTML = `<div style="position:absolute;left:0;bottom:0;width:50%;height:150px;
        background:linear-gradient(to top,rgba(255,255,255,.10),rgba(255,255,255,0));border-top:1px solid rgba(255,255,255,.16)"></div>
      <div style="position:absolute;right:0;bottom:0;width:50%;height:150px;
        background:linear-gradient(to top,rgba(226,192,122,.42),rgba(226,192,122,0));border-top:2px solid rgba(226,192,122,.8)"></div>
      <div style="position:absolute;left:25%;bottom:42px;transform:translateX(-50%);font-size:30px;font-weight:900;color:rgba(255,255,255,.55)">&#9664;</div>
      <div style="position:absolute;left:75%;bottom:42px;transform:translateX(-50%);font-size:30px;font-weight:900;color:#fbedc4">&#9654;</div>
      <div class="chip" style="left:50%;bottom:110px;transform:translateX(-50%);font-size:11px;padding:4px 9px">BOTH = BRAKE</div>`;
  }
}
