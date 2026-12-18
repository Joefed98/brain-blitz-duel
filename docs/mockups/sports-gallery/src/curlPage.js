// Curl Champ pages: curl.html (throw, house, sweep, win, loss, play) and curl-sweep-<style>.html (the four sweeping
// styles on the same throw).
import { renderSwap } from "./renderSwap.js";
import { THREE, Q, makeRenderer, run, gameFrame, chip, show, runBanked, clamp, lerp, ease, toScreen, hud as hudLayer } from "./kit.js";
import { buildCaptain, CAPTAIN_REACH, buildRink, buildStone, countRing, lightPool, throwAt, pathLine, HOUSE_STONES, HOUSE_STONES_WIN, TEE, STONE_R, THROW } from "./curlScene.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function curlPage({ state = "play", sweepStyle = null } = {}) {
  // orbit: the throw moment held at 2.4 s with the camera circling the stone (the live version's camera can move)
  const orbit = state === "orbit";
  if (orbit) state = "throw";
  const renderer = makeRenderer({ exposure: 0.86 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 300);
  buildRink(scene, renderer);
  const frame = gameFrame({ name: "Curl Champ", icon: "stone", timer: 74, total: 120, score: 96 });
  const hud = hudLayer();

  // stones in the house
  const house = (state === "win" ? HOUSE_STONES_WIN : HOUSE_STONES).map((h) => {
    const s = buildStone(h.c);
    s.position.set(h.x, 0, TEE + h.z);
    s.rotation.y = h.x * 3;
    scene.add(s);
    return { ...h, s };
  });
  const mine = buildStone("gold");
  scene.add(mine);
  // Captain Joulz slides out with the stone, lets go at RELEASE and glides to a stop behind it
  const captain = buildCaptain();
  scene.add(captain);
  const RELEASE = 0.9;
  const sweeping = state === "sweep" || !!sweepStyle;
  // the swept throw reaches the button; a throw with no sweeping stops short (the ghost path shows where)
  const K = state === "loss" ? 0.15 : 1;

  // the house's final positions for counting
  const finalMine = throwAt(THROW.dur, K);
  const dist = (x, z) => Math.hypot(x, z - TEE);
  const redBest = Math.min(...house.filter((h) => h.c === "red").map((h) => dist(h.x, TEE + h.z)));
  const golds = [...house.filter((h) => h.c === "gold").map((h) => ({ x: h.x, z: TEE + h.z, s: h.s })), { x: finalMine.x, z: finalMine.z, s: mine }];
  const counting = golds.filter((g) => dist(g.x, g.z) < redBest);
  const rings = golds.map((g) => {
    const r = countRing();
    r.position.x = g.x;
    r.position.z = g.z;
    r.visible = false;
    scene.add(r);
    return { g, r, counts: counting.includes(g) };
  });

  // win / loss lighting
  const pools = [];
  if (state === "win") for (const g of counting) pools.push(Object.assign(lightPool(0xffc24a, 0.75), { target: g }));
  const redRings = [];
  if (state === "loss")
    for (const h of house.filter((h) => h.c === "red")) {
      const r = countRing();
      r.material.color.setHex(0xff3048);
      r.position.set(h.x, 0.006, TEE + h.z);
      r.scale.setScalar(1.1);
      scene.add(r);
      redRings.push(r);
      pools.push(Object.assign(lightPool(0xff2040, 0.55), { target: { x: h.x, z: TEE + h.z } }));
    }
  for (const p of pools) {
    p.position.set(p.target.x, 0.004, p.target.z);
    scene.add(p);
  }
  const houseGlow = lightPool(state === "loss" ? 0xff3048 : 0xffd27a, 2.3);
  houseGlow.position.set(0, 0.003, TEE);
  houseGlow.material.opacity = 0;
  scene.add(houseGlow);

  // paths: the ghost (no sweeping) and the swept line
  const ghost = pathLine(0, { color: 0xffffff, opacity: 0.55, dashed: true, width: 0.03 });
  const swept = pathLine(1, { color: 0xffd27a, opacity: 0.75, width: 0.03 });
  ghost.visible = swept.visible = sweeping;
  scene.add(ghost, swept);
  const dryEnd = throwAt(THROW.dur, 0);
  const xMark = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.16, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }));
  xMark.rotation.x = -Math.PI / 2;
  xMark.position.set(dryEnd.x, 0.012, dryEnd.z);
  xMark.visible = sweeping;
  scene.add(xMark);

  // brooms: two pads that sweep in front of the stone when the player sweeps
  const brooms = [0, 1].map(() => {
    const b = new THREE.Group();
    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.05, 0.1, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x142454, roughness: 0.7 }));
    pad.position.y = 0.03;
    pad.castShadow = true;
    b.add(pad);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.012, 0.1), new THREE.MeshBasicMaterial({ color: 0xe2c07a }));
    trim.position.y = 0.058;
    b.add(trim);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.4), new THREE.MeshStandardMaterial({ color: 0x1b1f28, metalness: 0.5, roughness: 0.3 }));
    handle.position.set(0, 0.62, -0.32);
    handle.rotation.x = -0.5;
    b.add(handle);
    b.visible = false;
    scene.add(b);
    return b;
  });

  // HUD
  const stoneChip = chip("STONE 5/8", "", "left:12px;top:12px");
  const scoreChip = chip("", "gold", "left:50%;top:12px;transform:translateX(-50%)");
  show(scoreChip, false);
  const juice = document.createElement("div");
  juice.className = "juice";
  hud.appendChild(juice);
  show(juice, false);
  const banked = runBanked(state === "loss" ? 71 : 164, state === "loss" ? "2 ends · 1 counting" : "3 counting · end won");
  const carry = chip("", "", "right:12px;top:12px");
  show(carry, false);
  const overlay = document.createElement("div");
  hud.appendChild(overlay);
  const sweepUi = sweeping ? sweepOverlay(overlay, sweepStyle || "taps") : null;
  // the controls in the hack (today's, laid out for the new camera): the power bar up the right edge with its gold HOUSE
  // zone and mark, In / Out / Throw along the bottom, today's small house at the top right; the aim line on the ice
  const controls = state === "aim" ? throwControls(hud) : null;
  const aimLine = state === "aim" ? aimDots() : null;
  if (aimLine) scene.add(aimLine);
  if (state === "aim") houseInset(hud, HOUSE_STONES);

  // timeline: a throw (0–4.2 s on the throw camera), a hard cut to the overhead house, settle by 6.2 s
  const CUT = 4.2;
  const fixed = { throw: 2.4, sweep: 2.4, house: 7.0, win: 9, loss: 9 };
  const view = (t) => {
    if (state === "aim") return "throw";
    if (state === "throw" || state === "sweep" || sweepStyle) return t < CUT + (sweepStyle ? 99 : 0) ? "throw" : "house";
    if (state === "house" || state === "win" || state === "loss") return "house";
    return t < CUT ? "throw" : "house";
  };

  run((tReal) => {
    const t = orbit ? 2.4 : tReal;
    const aiming = state === "aim";
    renderer.fit(camera);
    // in win/loss the throw has already settled at t=0 of their own timeline; they play the house moment
    const tt = state === "win" || state === "loss" ? THROW.dur + 0.01 : aiming ? 0 : t;
    const sweepK = sweeping ? clamp((tt - 0.6) / 4.4, 0, 1) : K;
    // a swept throw is the same throw until the sweeping starts to pay; blend towards the swept line as it goes
    const p = sweeping ? throwAtBlend(tt, sweepK) : throwAt(tt, K);
    mine.position.set(p.x, 0, p.z);
    mine.rotation.y = -p.spin;
    {
      const r = throwAt(Math.min(Math.max(tt, 0), RELEASE), 1);
      const after = Math.max(0, tt - RELEASE);
      const glide = r.v * 0.55 * (1 - Math.exp(-after / 0.55));
      captain.position.set(r.x, 0, r.z - CAPTAIN_REACH * 1.05 + glide);
      captain.visible = state !== "win" && state !== "loss" && (tt < 3.0 || aiming);
      // his speed down the sheet drives the cape's air: the stone's while he holds it, then his glide dying away
      const r9 = throwAt(RELEASE, 1);
      const speed = (u) => (u <= 0 ? 0 : u < RELEASE ? throwAt(u, 1).v * Math.min(1, u / 0.3) : r9.v * Math.exp(-(u - RELEASE) / 0.55));
      if (captain.visible) captain.update(aiming ? t - 8 : tt, speed);
    }
    const v = view(t);
    if (aiming) {
      // in the hack, ready: behind Captain Joulz and a little to his right, high enough to see the line to the house
      camera.fov = camera.aspect < 0.6 ? 52 : 44;
      camera.position.set(p.x - 0.3, 2.2, p.z - 4.2);
      camera.lookAt(p.x + 0.1, 0.0, p.z + 4.6);
    } else if (v === "throw") {
      camera.fov = camera.aspect < 0.6 ? 54 : 46;
      // in the slide: behind and to the right of Captain Joulz, his hand on the handle and the stone clear of him;
      // after the release the camera eases in behind the stone and looks down the sheet
      // round 3: a three-quarter view from his throwing side, low enough that the lunge reads (the sliding knee, the
      // trailing leg long behind, the cape streaming), then easing in behind the stone after the release
      const k = ease(t, 0.9, 2.3);
      camera.position.set(p.x + lerp(2.5, 0.2, k), lerp(1.45, 1.0, k), p.z - lerp(3.3, 2.6, k));
      camera.lookAt(p.x - lerp(0.25, 0.1, k), lerp(0.25, 0.1, k), p.z + lerp(-0.35, 5.0, k));
    } else {
      camera.fov = 44;
      const zoom = camera.aspect < 0.5 ? 1.08 : 1;
      camera.position.set(0, 5.3 * zoom, TEE - 4.3 * zoom);
      camera.lookAt(0, 0, TEE + 0.35);
    }
    if (orbit) {
      const a = Math.PI + tReal * 0.6;
      camera.fov = 50;
      camera.position.set(p.x + Math.sin(a) * 2.3, 0.55 + 0.35 * Math.sin(tReal * 0.7), p.z + Math.cos(a) * 2.3);
      camera.lookAt(p.x, 0.12, p.z);
    }
    if (Q.get("cam")) {
      const c = Q.get("cam").split(",").map(Number);
      camera.position.set(c[0], c[1], c[2]);
      camera.lookAt(c[3], c[4], c[5]);
    }
    camera.updateProjectionMatrix();
    if (captain.visible && !aiming && tt > RELEASE && captain.position.z - camera.position.z < 0.9) captain.visible = false;

    // brooms ahead of the stone while sweeping
    const sw = sweeping && tt > 0.6 && tt < THROW.dur - 0.5;
    brooms.forEach((b, i) => {
      b.visible = sw;
      if (!sw) return;
      const phase = sweepStyle === "thumbs" ? (i ? Math.PI : 0) : i * 1.3;
      const rate = sweepStyle === "rhythm" ? 7 : sweepStyle === "swipe" ? 9 : 11;
      b.position.set(p.x + Math.sin(tt * rate + phase) * 0.16, 0, p.z + 0.38 + i * 0.22);
      b.rotation.y = Math.sin(tt * rate + phase) * 0.35;
    });

    // counting rings appear as stones settle
    const settled = tt > THROW.dur - 0.05;
    for (const r of rings) {
      r.r.visible = r.counts && (r.g.s !== mine ? tt > THROW.dur * 0.82 : settled) && state !== "loss";
      r.r.position.x = r.g.s === mine ? mine.position.x : r.g.x;
      r.r.position.z = r.g.s === mine ? mine.position.z : r.g.z;
      r.r.material.opacity = 0.65 + 0.3 * Math.sin(t * 5);
    }
    stoneChip.textContent = "STONE 5/8";
    if (state === "win") {
      const k = ease(t, 0.3, 1.6);
      for (const p0 of pools) p0.material.opacity = k;
      houseGlow.material.opacity = 0.35 * k;
      for (const g of counting) g.s.handleMat.emissiveIntensity = 0.6 * k;
      scoreChip.innerHTML = "<small>END</small>3 COUNTING";
      show(scoreChip, t > 0.4, ease(t, 0.4, 0.7));
      juice.textContent = "SHOT!";
      const sp = toScreen(mine.position.clone().setY(0.4), camera);
      juice.style.left = sp.x + "px";
      juice.style.top = sp.y - 48 + "px";
      show(juice, t > 0.5 && t < 2.6, ease(t, 0.5, 0.8) * (1 - ease(t, 2.2, 2.6)));
      show(banked, t > 2.8, ease(t, 2.8, 3.2));
      frame.setScore(Math.round(lerp(96, 164, ease(t, 0.8, 2.4))));
    } else if (state === "loss") {
      const k = ease(t, 0.3, 1.6);
      for (const p0 of pools) p0.material.opacity = k;
      houseGlow.material.opacity = 0;
      for (const r of redRings) r.material.opacity = k * (0.75 + 0.25 * Math.sin(t * 5));
      for (const h of house.filter((h) => h.c === "red")) h.s.handleMat.emissiveIntensity = 0.9 * k;
      for (const g of golds) {
        g.s.handleMat.color.setHex(0xe2b450).lerp(new THREE.Color(0x3a3324), k * 0.8);
        g.s.bodyMat.color.setScalar(1 - 0.55 * k);
      }
      scoreChip.innerHTML = "<small>END</small>RED HOLDS SHOT";
      scoreChip.className = "chip bad";
      show(scoreChip, t > 0.4, ease(t, 0.4, 0.7));
      show(banked, t > 2.8, ease(t, 2.8, 3.2));
      frame.setTime(0);
    } else if (state === "house" || state === "play") {
      show(scoreChip, settled && counting.length > 0, ease(tt, THROW.dur, THROW.dur + 0.3));
      scoreChip.innerHTML = `<small>COUNTING</small>${counting.length}`;
    }
    if (sweeping) {
      const gain = sweepK * 1.6;
      carry.innerHTML = `<small>CARRY</small>+${gain.toFixed(1)} m`;
      carry.className = "chip good";
      show(carry, tt > 0.8);
      ghost.visible = swept.visible = xMark.visible = true;
      if (sweepUi) {
        const sp = toScreen(mine.position.clone().setY(0.1), camera);
        const ahead = toScreen(mine.position.clone().add(new THREE.Vector3(0, 0, 0.9)), camera);
        sweepUi(t, tt, sp, ahead, sw);
      }
    }
    if (controls) controls(t);
    if (aimLine) aimLine.material.opacity = 0.55 + 0.15 * Math.sin(t * 3);
    if (state !== "win" && state !== "loss") frame.setTime(aiming ? 74 : 74 - t);
    renderer.render(scene, camera);
  });
  renderSwap("curl", scene, camera, renderer);
}

// the aim line (curlRev 3's): the first third of the path at the mark's weight, a row of soft dots on the ice
function aimDots() {
  const n = 26;
  const geo = new THREE.CircleGeometry(0.045, 14);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xfbedc4, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }), n);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  const M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const u = (i + 1.5) / (n + 1);
    const p = throwAt(u * THROW.dur * 0.2, 1);
    const sc = 1 - u * 0.45;
    M.compose(new THREE.Vector3(p.x, 0.012, p.z + 0.3), q, new THREE.Vector3(sc, sc, sc));
    m.setMatrixAt(i, M);
  }
  m.renderOrder = 5;
  return m;
}

// today's controls, kept: a tall power bar on the right (the gold HOUSE zone, the mark, filled live by the swipe) and
// the In / Out / Throw row along the bottom; In is picked, Throw is the gold action
function throwControls(hud) {
  const bar = document.createElement("div");
  bar.style.cssText = "position:absolute;right:12px;top:78px;bottom:92px;width:46px;border-radius:14px;background:rgba(4,6,12,.72);border:1px solid rgba(255,255,255,.18);box-shadow:0 6px 18px rgba(0,0,0,.4)";
  bar.innerHTML = `
    <div style="position:absolute;left:0;right:0;top:8px;text-align:center;font:800 10px Archivo;letter-spacing:.08em;color:#bdbdcc">POWER</div>
    <div class="pb-track" style="position:absolute;left:12px;right:12px;top:28px;bottom:12px;border-radius:9px;background:#141826;overflow:hidden">
      <div class="pb-fill" style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(0deg,#4cc24a,#f2c75c 70%,#ff7a3c)"></div>
      <div style="position:absolute;left:0;right:0;bottom:52%;height:18%;border:2px solid #f2c75c;border-radius:5px;background:rgba(242,199,92,.16)"></div>
      <div class="pb-mark" style="position:absolute;left:-4px;right:-4px;height:3px;background:#fff;box-shadow:0 0 6px #fff"></div>
    </div>`;
  hud.appendChild(bar);
  const tag = chip("HOUSE", "gold", "right:66px;font-size:11px;padding:4px 8px");
  const row = document.createElement("div");
  row.style.cssText = "position:absolute;left:12px;right:12px;bottom:16px;display:flex;gap:8px";
  const btn = (html, extra) => `<div style="flex:1;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:8px;font:800 17px Archivo;${extra}">${html}</div>`;
  row.innerHTML =
    btn("&#8635; In", "background:rgba(9,13,26,.9);color:#fff;border:2px solid #f2c75c") +
    btn("&#8634; Out", "background:rgba(9,13,26,.8);color:#d8d8e2;border:1px solid rgba(255,255,255,.18)") +
    btn("Throw", "background:linear-gradient(165deg,#fbedc4,#d2ac5e);color:#14100a;box-shadow:0 4px 14px rgba(210,172,94,.45)");
  hud.appendChild(row);
  const fill = bar.querySelector(".pb-fill");
  const mark = bar.querySelector(".pb-mark");
  const track = bar.querySelector(".pb-track");
  const thr = row.lastElementChild;
  return (t) => {
    // the swipe fills the bar up into the gold zone; the mark rides with it; then Throw is pressed
    const k = 0.61 * ease(t, 0.3, 1.5);
    fill.style.height = k * 100 + "%";
    mark.style.bottom = `calc(${k * 100}% - 1px)`;
    const r = track.getBoundingClientRect();
    tag.style.top = r.top + r.height * (1 - 0.61) - 12 + "px";
    thr.style.transform = t > 1.8 && t < 2.0 ? "scale(.95)" : "none";
  };
}

// today's small house at the top right: the rings and the stones as they lie
function houseInset(hud, stones) {
  const el = document.createElement("div");
  el.style.cssText = "position:absolute;left:12px;top:56px;width:96px;height:96px;border-radius:14px;background:rgba(240,244,250,.94);box-shadow:0 6px 16px rgba(0,0,0,.45);overflow:hidden";
  const sc = 96 / (2 * 2.05);
  const c = 48;
  const dots = stones.map((h) => `<circle cx="${c + h.x * sc}" cy="${c + h.z * sc}" r="${0.145 * 1.35 * sc * 1.2}" fill="${h.c === "red" ? "#d8314c" : "#e2b450"}" stroke="#1a1d28" stroke-width="1.2"/>`).join("");
  el.innerHTML = `<svg width="96" height="96" viewBox="0 0 96 96">
    <circle cx="${c}" cy="${c}" r="${1.83 * sc}" fill="#2a63c8"/><circle cx="${c}" cy="${c}" r="${1.22 * sc}" fill="#f4f6fa"/>
    <circle cx="${c}" cy="${c}" r="${0.61 * sc}" fill="#d8314c"/><circle cx="${c}" cy="${c}" r="${0.15 * sc}" fill="#f4f6fa"/>
    <line x1="0" y1="${c}" x2="96" y2="${c}" stroke="rgba(20,30,50,.35)"/><line x1="${c}" y1="0" x2="${c}" y2="96" stroke="rgba(20,30,50,.35)"/>${dots}</svg>`;
  hud.appendChild(el);
}

// the swept throw: the stone follows the unswept line until sweeping starts, then gains carry and loses curl
function throwAtBlend(t, k) {
  const a = throwAt(t, 0);
  const b = throwAt(t, 1);
  const w = Math.min(1, k * 1.15);
  return { x: lerp(a.x, b.x, w), z: lerp(a.z, b.z, w), v: lerp(a.v, b.v, w), k: a.k, spin: lerp(a.spin, b.spin, w) };
}

// ------------------------------------------------------------------ the sweeping styles' on-screen parts
function sweepOverlay(layer, style) {
  const title = {
    swipe: "SWIPE ACROSS THE STONE",
    taps: "TAP FAST AHEAD OF THE STONE",
    rhythm: "HOLD · TAP ON THE BEAT",
    thumbs: "LEFT, RIGHT, LEFT, RIGHT",
  }[style];
  const how = chip(title, "", "left:50%;bottom:20px;transform:translateX(-50%);font-size:12px");
  how.id = "sweep-how";
  const dots = [];
  if (style === "swipe" || style === "taps") {
    for (let i = 0; i < 8; i++) {
      const d = document.createElement("div");
      d.style.cssText = "position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #fbedc4;box-shadow:0 0 12px rgba(251,237,196,.7);opacity:0";
      layer.appendChild(d);
      dots.push(d);
    }
  }
  let finger = null;
  if (style === "swipe") {
    finger = document.createElement("div");
    finger.style.cssText = "position:absolute;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;background:rgba(251,237,196,.92);box-shadow:0 2px 10px rgba(0,0,0,.45)";
    layer.appendChild(finger);
  }
  let meter = null;
  let cursor = null;
  let hold = null;
  let good = null;
  if (style === "rhythm") {
    meter = document.createElement("div");
    meter.style.cssText = "position:absolute;left:50%;bottom:62px;width:220px;height:16px;margin-left:-110px;border-radius:8px;background:rgba(4,6,12,.72);border:1px solid rgba(255,255,255,.2)";
    meter.innerHTML = '<div style="position:absolute;left:44%;width:12%;top:0;bottom:0;background:linear-gradient(165deg,#fbedc4,#d2ac5e);border-radius:4px"></div>';
    cursor = document.createElement("div");
    cursor.style.cssText = "position:absolute;top:-5px;width:4px;height:26px;margin-left:-2px;border-radius:2px;background:#fff;box-shadow:0 0 8px #fff";
    meter.appendChild(cursor);
    layer.appendChild(meter);
    hold = document.createElement("div");
    hold.style.cssText = "position:absolute;left:50%;bottom:108px;width:64px;height:64px;margin-left:-32px;border-radius:50%;border:3px solid rgba(251,237,196,.9);background:radial-gradient(circle,rgba(251,237,196,.55),rgba(251,237,196,.08))";
    layer.appendChild(hold);
    good = document.createElement("div");
    good.className = "juice";
    good.style.cssText = "left:50%;bottom:180px;top:auto;font-size:16px;transform:translateX(-50%)";
    good.textContent = "GOOD";
    layer.appendChild(good);
  }
  const pads = [];
  if (style === "thumbs") {
    for (const s of ["left", "right"]) {
      const p = document.createElement("div");
      p.style.cssText = `position:absolute;${s}:18px;bottom:64px;width:92px;height:92px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(4,6,12,.35);display:grid;place-items:center;font-weight:900;font-size:13px;color:#fff`;
      p.textContent = s === "left" ? "L" : "R";
      layer.appendChild(p);
      pads.push(p);
    }
  }
  return (t, tt, stone, ahead, active) => {
    how.style.opacity = "1";
    if (style === "taps") {
      // seven taps a second, scattered across the stone's path a stride ahead of it
      dots.forEach((d, i) => {
        const period = 1 / 7;
        const age = ((tt + i * period) % (period * dots.length)) / (period * dots.length);
        const n = Math.floor((tt + i * period) / (period * dots.length));
        const jx = Math.sin((n + i) * 12.3) * 34;
        const jy = Math.cos((n + i) * 7.1) * 18;
        d.style.left = ahead.x + jx + "px";
        d.style.top = ahead.y + jy + "px";
        d.style.transform = `scale(${0.6 + age * 0.9})`;
        d.style.opacity = active ? String(Math.max(0, 1 - age * 1.6)) : "0";
      });
    } else if (style === "swipe") {
      const ph = tt * 4.5;
      const x = stone.x + Math.sin(ph * Math.PI) * 70;
      finger.style.left = x + "px";
      finger.style.top = stone.y - 6 + "px";
      finger.style.opacity = active ? "1" : "0";
      dots.forEach((d, i) => {
        const back = (i + 1) * 0.025;
        d.style.left = stone.x + Math.sin((tt - back) * 4.5 * Math.PI) * 70 + "px";
        d.style.top = stone.y - 6 + "px";
        d.style.width = d.style.height = "14px";
        d.style.margin = "-7px 0 0 -7px";
        d.style.border = "none";
        d.style.background = "rgba(251,237,196,.6)";
        d.style.opacity = active ? String(0.6 - i * 0.07) : "0";
      });
    } else if (style === "rhythm") {
      const beat = (tt * 1.6) % 1;
      const pos = beat < 0.5 ? beat * 2 : 2 - beat * 2;
      cursor.style.left = pos * 100 + "%";
      hold.style.opacity = active ? "1" : "0.35";
      hold.style.transform = `scale(${active && Math.abs(pos - 0.5) < 0.07 ? 1.12 : 1})`;
      good.style.opacity = active && Math.abs(pos - 0.5) < 0.09 ? "1" : "0";
      meter.style.opacity = active ? "1" : "0.5";
    } else if (style === "thumbs") {
      const left = Math.floor(tt * 5) % 2 === 0;
      pads.forEach((p, i) => {
        const on = active && (i === 0 ? left : !left);
        p.style.background = on ? "radial-gradient(circle,rgba(251,237,196,.75),rgba(210,172,94,.35))" : "rgba(4,6,12,.35)";
        p.style.borderColor = on ? "#fbedc4" : "rgba(255,255,255,.35)";
        p.style.color = on ? "#04060c" : "#fff";
      });
    }
  };
}
