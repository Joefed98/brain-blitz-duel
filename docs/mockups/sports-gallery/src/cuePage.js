// Cue Ball pages: cue.html?s=aim|shot|foul|win|loss, and &view=flat for the same art from straight above.
//   aim   the slight tilt, the cue behind the ball and the aim line to the first ball only (a ghost ball there)
//   shot  the 11 into the top-left corner
//   foul  a scratch: −5 (today −10)
//   win   the last stripe drops in slow motion
//   loss  time out: the balls left go dim
import { renderSwap } from "./renderSwap.js";
import { THREE, Q, makeRenderer, run, gameFrame, chip, show, runBanked, clamp, lerp, ease, smooth, toScreen, hud as hudLayer } from "./kit.js";
import { buildHall, buildBall, buildCue, baseTurn, contactShadowTex, LAYOUT, TARGET, POCKETS, R, RD, HW, HL, colourOf } from "./cueScene.js";

export function cuePage({ state = "aim", flat = false } = {}) {
  // orbit: the aim moment with the camera circling the table (the live version's camera can move)
  const orbit = state === "orbit";
  if (orbit) state = "aim";
  const renderer = makeRenderer({ exposure: 1.05 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 50);
  buildHall(scene, renderer);
  const frame = gameFrame({ name: "Cue Ball", icon: "cue", timer: state === "loss" ? 0 : 52, total: 90, score: state === "loss" ? 96 : 121 });
  const hud = hudLayer();

  const balls = LAYOUT.map((b) => {
    const m = buildBall(b.n);
    m.position.set(b.x, RD, b.z);
    scene.add(m);
    // a soft contact shadow on the cloth under each ball
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(RD * 3.2, RD * 3.2), new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, opacity: 0.7, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    scene.add(sh);
    m.shadow = sh;
    return Object.assign(m, { home: new THREE.Vector3(b.x, RD, b.z) });
  });
  const cueBall = balls[0];
  const obj = balls.find((b) => b.n === 11);
  const last = balls.find((b) => b.n === 14);
  // the win and loss boards: in the win only the 14 is left; in the loss the 11 and 14 stay up
  // the win's last shot: the cue ball is left below and left of the 14, a cut of about 18° into the top-right corner
  const P1 = POCKETS[1].clone().setY(RD);
  if (state === "win") {
    // round 3: the 14 starts well out from the corner (0.8 m), so its path to the pocket is long enough to read
    const a = (32 * Math.PI) / 180;
    const into = new THREE.Vector3(Math.sign(P1.x) * Math.sin(a), 0, Math.sign(P1.z) * Math.cos(a));
    last.home.copy(P1).addScaledVector(into, -0.8).setY(RD);
  }
  const d14 = P1.clone().sub(last.home).setY(0).normalize();
  const ghost14 = last.home.clone().addScaledVector(d14, -2 * R);
  const cutA = (18 * Math.PI) / 180;
  const dCue = new THREE.Vector3(d14.x * Math.cos(cutA) + d14.z * Math.sin(cutA), 0, -d14.x * Math.sin(cutA) + d14.z * Math.cos(cutA));
  const cueStart14 = ghost14.clone().addScaledVector(dCue, -0.55);
  // after the hit the cue ball runs off along the tangent line, away from the 14's path
  const tang = new THREE.Vector3(-d14.z, 0, d14.x);
  if (tang.dot(dCue) < 0) tang.negate();
  const winPaths = state === "win" ? [trail(cueStart14, ghost14, 0xffffff, 0.5), trail(last.home, P1, 0xf2c75c, 0.95)] : [];
  for (const w of winPaths) scene.add(w);
  if (state === "win") {
    obj.visible = false;
    cueBall.home.copy(cueStart14);
    // the 8 waits off to the left, clear of the cue ball's line
    const eight = balls.find((b) => b.n === 8);
    if (eight) eight.home.set(-0.32, RD, 0.25);
    // a warm fill over the corner so the drop reads in the replay
    const fill = new THREE.PointLight(0xfff0d6, 3.0, 2.6, 1.4);
    fill.position.set(POCKETS[1].x - 0.35, 0.8, POCKETS[1].z + 0.55);
    scene.add(fill);
  }

  // the shot: aim so the object ball runs to the pocket; the ghost ball is where the cue ball meets it
  const toPocket = TARGET.clone().setY(RD).sub(obj.home).normalize();
  const ghost = obj.home.clone().addScaledVector(toPocket, -2 * R);
  const aimDir = ghost.clone().sub(cueBall.home).normalize();
  // a soft halo under the cue ball so it reads at a glance
  const halo = new THREE.Mesh(new THREE.RingGeometry(RD * 1.2, RD * 2.0, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2;
  scene.add(halo);
  const cue = buildCue();
  scene.add(cue);
  const ghostRing = new THREE.Mesh(new THREE.RingGeometry(RD * 0.9, RD, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  ghostRing.rotation.x = -Math.PI / 2;
  ghostRing.position.set(ghost.x, 0.002, ghost.z);
  const aimLine = line(cueBall.home, ghost);
  scene.add(ghostRing, aimLine);

  // HUD: your set, the shot count, power and spin
  const setChip = chip(
    `<small>STRIPES</small>${[9, 10, 11, 12, 13, 14, 15].map((n) => `<i class="mb" data-n="${n}" style="--c:${colourOf(n)}"></i>`).join("")}`,
    "",
    "left:12px;top:12px;display:flex;align-items:center;gap:3px",
  );
  const style = document.createElement("style");
  style.textContent = `.mb{display:inline-block;width:13px;height:13px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 18%,transparent 20%),linear-gradient(180deg,#f7f3e8 0 26%,var(--c) 26% 74%,#f7f3e8 74%);box-shadow:inset 0 -2px 3px rgba(0,0,0,.35)}.mb.down{opacity:.22;filter:grayscale(1)}`;
  document.head.appendChild(style);
  const down = new Set([9, 10, 12, 13, 15]);
  if (state === "win") down.add(11);
  const markDown = () => setChip.querySelectorAll(".mb").forEach((m) => m.classList.toggle("down", down.has(Number(m.dataset.n))));
  markDown();
  const shotChip = chip("<small>SHOT</small>9", "", "right:12px;top:12px");
  const juice = document.createElement("div");
  juice.className = "juice";
  hud.appendChild(juice);
  show(juice, false);
  const status = chip("", "", "left:50%;top:52px;transform:translateX(-50%)");
  show(status, false);
  const controls = cueControls(hud);
  const banked = runBanked(state === "loss" ? 96 : 182, state === "loss" ? "time up" : "rack cleared · no fouls");

  run((t) => {
    renderer.fit(camera);
    // the camera: a slight tilt from the player's end (about 17°), or flat from straight above
    const tall = camera.aspect < 0.5;
    if (flat) {
      camera.fov = 40;
      camera.position.set(0, tall ? 4.55 : 4.0, 0.02);
      camera.lookAt(0, 0, 0.02);
    } else {
      camera.fov = 40;
      // a 30° tilt from the player's end, so the table reads as 3D (17° read as flat)
      // round 3: a touch closer and the table centred under the chips, so the far rail meets the HUD and the near rail the controls
      const h = tall ? 3.5 : 3.15;
      camera.position.set(0, h, 0.3 + h * Math.tan((30 * Math.PI) / 180));
      camera.lookAt(0, 0, 0.3);
    }
    if (state === "win") {
      // the replay: the play view while the shot is lined up and struck, then a camera low behind the cue ball's line that
      // holds the cue ball, the 14's whole path and the pocket together, pushing in a little as the 14 drops
      const k = ease(t, 1.2, 2.3);
      const p0 = camera.position.clone();
      const look0 = new THREE.Vector3(0, 0, 0.3);
      // first the whole shot, framed so it runs up the screen: the cue ball low, the 14's path up the middle, the pocket
      // high (placed by a small search over the frustum); then, as the 14 reaches the jaws, a push in low behind its
      // line for the drop, its gold path still leading back to where it was struck
      const L0 = cueStart14.clone().lerp(P1, 0.5).setY(0);
      // behind the shot's line (the 14's way to the pocket), high enough to hold the cue ball, the path and the pocket
      const p1 = L0.clone().addScaledVector(d14, -1.55).setY(1.75);
      const push = ease(t, 2.9, 4.2);
      // the push stays back far enough that the cue ball and the gold path stay in the frame as the 14 drops
      const p2 = p1.clone().lerp(P1.clone().addScaledVector(d14, -1.45).setY(1.2), push);
      const L = L0.clone().lerp(ghost14.clone().lerp(P1, 0.55).setY(0), push * 0.7);
      camera.position.lerpVectors(p0, p2, k);
      camera.lookAt(look0.lerp(L, k));
      camera.fov = lerp(40, 44, k);
    }
    if (orbit) {
      const a = 0.35 + t * 0.55;
      const k = 0.5 + 0.5 * Math.cos(t * 0.8);
      camera.fov = 42;
      camera.position.set(Math.sin(a) * lerp(1.9, 2.6, k), lerp(1.2, 2.2, k), Math.cos(a) * lerp(1.9, 2.6, k));
      camera.lookAt(0, 0, 0);
    }
    if (Q.get("cam")) {
      const c = Q.get("cam").split(",").map(Number);
      camera.position.set(c[0], c[1], c[2]);
      camera.lookAt(c[3], c[4], c[5]);
    }
    camera.updateProjectionMatrix();

    for (const b of balls) b.position.copy(b.home);
    const aiming = state === "aim" || (state === "shot" && t < 0.9) || (state === "foul" && t < 0.9) || (state === "win" && t < 0.85);
    aimLine.visible = ghostRing.visible = aiming && state !== "foul" && state !== "win";
    cue.visible = aiming || (state === "shot" && t < 1.1) || (state === "foul" && t < 1.1) || (state === "win" && t < 1.05);
    const strikeAt = state === "win" ? 0.6 : 0.75;
    const pull = state === "aim" ? 0.06 + 0.03 * Math.sin(t * 2.4) : t < strikeAt ? 0.09 * smooth(t / (strikeAt * 0.8)) : Math.max(0, 0.09 - (t - strikeAt) * 1.4);
    let dir = aimDir;
    if (state === "win") dir = dCue;
    // the foul: aimed thin, the cue ball runs on into the side pocket
    const foulDir = POCKETS[2].clone().setY(RD).sub(cueBall.home).normalize();
    if (state === "foul") dir = foulDir;
    cue.position.copy(cueBall.home).addScaledVector(dir, -(RD + 0.012 + pull)).setY(RD + 0.01);
    cue.lookAt(cueBall.home.clone().addScaledVector(dir, -2).setY(R + 0.18));
    controls.set(state === "aim" ? 0.62 : clamp(t / strikeAt, 0, 1) * 0.62, aiming && !orbit);

    show(juice, false);
    if (state === "shot") {
      // the cue ball to the ghost ball (0.9–1.25 s), then the 11 to the pocket (1.25–2.4 s) and the cue ball off at 90°
      const hit = 1.25;
      const c = clamp((t - 0.9) / (hit - 0.9), 0, 1);
      cueBall.position.copy(cueBall.home).lerp(ghost, c);
      const side = new THREE.Vector3(-toPocket.z, 0, toPocket.x);
      if (t > hit) cueBall.position.copy(ghost).addScaledVector(side, 0.32 * (1 - Math.pow(1 - clamp((t - hit) / 1.2, 0, 1), 2)));
      const o = clamp((t - hit) / 1.0, 0, 1);
      const oe = 1 - Math.pow(1 - o, 1.6);
      const run = obj.home.distanceTo(TARGET.clone().setY(RD));
      obj.position.copy(obj.home).addScaledVector(toPocket, run * oe);
      obj.rotation.x -= 0;
      roll(obj, toPocket, run * oe);
      roll(cueBall, aimDir, cueBall.home.distanceTo(ghost) * c);
      if (o >= 1) {
        const d = clamp((t - hit - 1.0) / 0.25, 0, 1);
        obj.position.y = RD - d * 0.09;
        obj.visible = d < 1;
        if (d > 0) word("POT!", TARGET.clone().setY(0.12), ease(t, hit + 1.0, hit + 1.2) * (1 - ease(t, hit + 2.2, hit + 2.6)));
        if (d >= 1) down.add(11);
      } else down.delete(11);
      markDown();
      shotChip.innerHTML = `<small>SHOT</small>${t > hit ? 10 : 9}`;
    }
    if (state === "foul") {
      const c = clamp((t - 0.9) / 1.0, 0, 1);
      const run = cueBall.home.distanceTo(POCKETS[2].clone().setY(RD));
      const e = 1 - Math.pow(1 - c, 1.4);
      cueBall.position.copy(cueBall.home).addScaledVector(foulDir, run * e);
      roll(cueBall, foulDir, run * e);
      if (c >= 1) {
        const d = clamp((t - 1.9) / 0.25, 0, 1);
        cueBall.position.y = RD - d * 0.09;
        cueBall.visible = d < 1;
      }
      status.innerHTML = "<small>FOUL</small>SCRATCH −5";
      status.className = "chip bad";
      show(status, t > 2.0, ease(t, 2.0, 2.3));
      frame.setScore(t > 2.0 ? 116 : 121);
    }
    if (state === "win") {
      // the last shot, read whole: the cue ball runs to the 14 (0.6–0.95 s), then slow motion from the hit: the 14 rolls
      // its path to the corner over 2.6 s and drops over 0.8 s; the cue ball rolls off along the tangent and stops
      const hit = 0.95;
      const c = clamp((t - 0.6) / (hit - 0.6), 0, 1);
      cueBall.position.copy(cueStart14).lerp(ghost14, c);
      roll(cueBall, dCue, cueStart14.distanceTo(ghost14) * c);
      if (t > hit) {
        const off = 0.1 * (1 - Math.pow(1 - clamp((t - hit) / 2.0, 0, 1), 2));
        cueBall.position.copy(ghost14).addScaledVector(tang, off);
        roll(cueBall, tang, off);
      }
      const run = last.home.distanceTo(P1);
      const o = clamp((t - hit) / 2.6, 0, 1);
      const oe = 1 - Math.pow(1 - o, 1.5);
      last.position.copy(last.home).addScaledVector(d14, run * oe);
      roll(last, d14, run * oe);
      const d = clamp((t - hit - 2.6) / 0.8, 0, 1);
      last.position.y = RD - d * d * 0.11;
      last.visible = d < 1;
      // the paths: the cue ball's (faint, once struck) and the 14's, drawn behind it as it rolls
      winPaths[0].visible = t > 0.62;
      winPaths[0].material.opacity = 0.35 * (1 - ease(t, 4.6, 5.2));
      winPaths[1].visible = t > hit;
      setTrail(winPaths[1], oe);
      winPaths[1].material.opacity = 0.9 * (1 - ease(t, 4.6, 5.2));
      if (d >= 1) down.add(14);
      else down.delete(14);
      markDown();
      word("CLEARED!", POCKETS[1].clone().setY(0.12), ease(t, hit + 3.4, hit + 3.7) * (1 - ease(t, 5.6, 6.0)));
      show(status, false);
      show(banked, t > 5.6, ease(t, 5.6, 6.0));
      frame.setScore(Math.round(lerp(152, 182, ease(t, hit + 3.4, hit + 4.6))));
      setSlowMo(t > hit && t < hit + 3.6);
    }
    if (state === "loss") {
      // time out: your two stripes left go dim and grey; the rest of the table dims a little
      const k = ease(t, 0.3, 1.4);
      for (const b of balls) {
        const mine = b.n === 11 || b.n === 14;
        b.mat.color.setScalar(1 - (mine ? 0.72 : 0.35) * k);
        b.mat.clearcoat = 1 - (mine ? 0.9 : 0.3) * k;
      }
      status.innerHTML = "<small>TIME</small>2 LEFT";
      status.className = "chip bad";
      show(status, t > 0.4, ease(t, 0.4, 0.7));
      show(banked, t > 2.4, ease(t, 2.4, 2.8));
      frame.setTime(0);
    }
    for (const b of balls) {
      b.shadow.visible = b.visible;
      const lift = clamp((RD - b.position.y) / 0.05, 0, 1);
      b.shadow.position.set(b.position.x + 0.006, 0.0015, b.position.z + 0.004);
      b.shadow.material.opacity = 0.7 * (1 - lift);
    }
    halo.position.set(cueBall.position.x, 0.002, cueBall.position.z);
    halo.visible = cueBall.visible && cueBall.position.y > RD * 0.9 && state !== "win";
    if (state === "aim") frame.setTime(orbit ? 51 : 52 - t);
    renderer.render(scene, camera);
  });
  renderSwap("cue", scene, camera, renderer);

  function word(text, at, k = 1) {
    const s = toScreen(at, camera);
    juice.textContent = text;
    juice.style.left = clamp(s.x, 70, innerWidth - 70) + "px";
    juice.style.top = clamp(s.y - 26, 110, innerHeight - 120) + "px";
    show(juice, k > 0.01, k);
  }
  function setSlowMo(on) {
    let el = document.getElementById("slowmo");
    if (!el) {
      el = chip("SLOW-MO", "", "right:12px;top:52px;font-size:11px;letter-spacing:.12em");
      el.id = "slowmo";
    }
    show(el, on);
  }
}

// spin a ball as it rolls a distance s along dir
function roll(ball, dir, s) {
  const axis = new THREE.Vector3(dir.z, 0, -dir.x).normalize();
  ball.quaternion.copy(baseTurn(ball.n));
  ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, s / RD));
}

// the aim line: a thin glowing ribbon on the cloth, from the cue ball to the ghost ball only
function line(a, b) {
  const d = b.clone().sub(a);
  const len = d.length() - R;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(0.007, len),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.rotation.z = Math.atan2(d.x, d.z) + Math.PI;
  const mid = a.clone().addScaledVector(d.normalize(), (len + R) / 2 + R / 2);
  m.position.set(mid.x, 0.003, mid.z);
  return m;
}

// a path on the cloth: a row of small dots from a to b (setTrail shows the first share of them)
function trail(a, b, colour, opacity) {
  const n = Math.max(4, Math.round(a.distanceTo(b) / 0.035));
  const g = new THREE.InstancedMesh(new THREE.CircleGeometry(0.0055, 12), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity, depthWrite: false }), n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  for (let i = 0; i < n; i++) {
    const p = a.clone().lerp(b, (i + 0.5) / n).setY(0.0025);
    m.compose(p, q, new THREE.Vector3(1, 1, 1));
    g.setMatrixAt(i, m);
  }
  g.userData.n = n;
  g.visible = false;
  return g;
}
function setTrail(g, k) {
  g.count = Math.round(g.userData.n * clamp(k, 0, 1));
}

// power (a slim bar) and spin (a ball with the dot), at the bottom over the floor
function cueControls(hud) {
  const el = document.createElement("div");
  el.style.cssText = "position:absolute;left:12px;right:12px;bottom:14px;display:flex;align-items:center;gap:12px";
  el.innerHTML = `
    <div style="flex:1;background:rgba(4,6,12,.78);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:8px 12px">
      <div style="display:flex;justify-content:space-between;font:800 11px Archivo;letter-spacing:.1em;color:#bdbdcc;margin-bottom:6px"><span>POWER</span><span class="cp-v" style="color:#fff">0%</span></div>
      <div style="position:relative;height:12px;border-radius:6px;background:#1a1d28;overflow:hidden">
        <div class="cp-f" style="position:absolute;left:0;top:0;bottom:0;width:0;border-radius:6px;background:linear-gradient(90deg,#4cc24a,#f2c75c 60%,#d8314c)"></div>
      </div>
    </div>
    <div style="width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff,#e4dfd2 60%,#b9b2a2);box-shadow:0 4px 12px rgba(0,0,0,.5),inset 0 -4px 8px rgba(0,0,0,.2);position:relative">
      <div style="position:absolute;left:50%;top:62%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#d8262c;box-shadow:0 0 0 2px rgba(255,255,255,.8)"></div>
    </div>`;
  hud.appendChild(el);
  const f = el.querySelector(".cp-f");
  const v = el.querySelector(".cp-v");
  return {
    set(k, on) {
      f.style.width = Math.round(k * 100) + "%";
      v.textContent = Math.round(k * 100) + "%";
      show(el, on);
    },
  };
}
