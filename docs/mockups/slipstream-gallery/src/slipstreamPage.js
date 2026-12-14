// Slipstream pages: slipstream.html?s=play|swoop|cover|miss|sprintA|sprintB|fade|win|loss|reveal.
//   play     the chase camera behind your bike in the pack, riding in #3's slipstream (the draft lit cyan)
//   swoop    SWOOP OFF THE BANKING: in the bend a swipe UP climbs the banking; ride high; as you leave the bend a
//            swipe DOWN dives for a burst. The gold chevrons on the banking light while the dive is perfect
//   cover    COVER THE ATTACK: #4 kicks in the outside lane; a gold window closes behind his wheel; a tap on SWING OUT
//            inside it puts you on his wheel, in his slipstream
//   miss     the same attack, the window closes untouched: GONE, he rides clear
//   sprintA  sprint (a), today's: hold SPRINT, energy drains, speed rises
//   sprintB  sprint (b), the red line: holding heats the legs (the gauge); release in the gold for a clean burst
//   fade     sprint (b) held into the red: the legs go, you fade and a rival comes back past
//   win      first over the line: arms up, the hanging board 1ST, the roof lights gold, confetti, RUN BANKED
//   loss     fourth over the line: the winner's arms up ahead, you sit up head down, the board 4TH, RUN BANKED
//   reveal   the answer reveal: a picture of the race (the oval from above, your line cyan where you drafted, gold where
//            you swooped or sprinted, a dot for each pass) over the parts
import { THREE, Q, makeRenderer, run, gameFrame, chip, show, runBanked, clamp, lerp, ease, toScreen, hud as hudLayer, rng, particles } from "./kit.js";
import { buildVelodrome, buildRider, placeRider, draftFx, trackPoint, frameAt, lineAt, laneE, LAP, LS, BEND, TRACK_E, IN_E } from "./slipstreamScene.js";

const IN = laneE(0) + 0.1; // the inside lane's line (sprinter's)
const OUT = laneE(256);
const Y = new THREE.Vector3(0, 1, 0);
const RIVALS = [
  { jersey: "#E8374A", label: "1" },
  { jersey: "#2F6BFF", label: "2" },
  { jersey: "#4CC24A", label: "3" },
  { jersey: "#B06CFF", label: "4" },
  { jersey: "#F5F5F7", label: "5", helmet: "#C9CED8" },
];

// a finger drawn on the HUD (as in the Downhill gallery): a pad, a press ring and the swipe's trail
function fingerLayer(hud) {
  const el = document.createElement("div");
  el.innerHTML = `<svg width="200" height="200" viewBox="-100 -100 200 200" style="overflow:visible">
    <path class="trail" d="" fill="none" stroke="rgb(255 255 255 / 0.85)" stroke-width="5" stroke-linecap="round"/>
    <path class="head" d="" fill="rgb(255 255 255 / 0.9)"/>
    <circle class="ring" r="30" fill="none" stroke="#f2c75c" stroke-width="3"/>
    <circle class="pad" r="20" fill="rgb(255 255 255 / 0.3)" stroke="rgb(255 255 255 / 0.95)" stroke-width="2.5"/>
  </svg><div class="flabel"></div>`;
  el.style.cssText = "position:absolute;width:0;height:0;z-index:3";
  el.querySelector("svg").style.cssText = "position:absolute;left:-100px;top:-100px";
  const lab = el.querySelector(".flabel");
  lab.style.cssText =
    "position:absolute;left:0;top:44px;transform:translateX(-50%);font-weight:800;font-size:12px;letter-spacing:.08em;color:#fff;white-space:nowrap;text-shadow:0 1px 3px rgb(0 0 0/.8)";
  hud.appendChild(el);
  return {
    set({ x = 0, y = 0, on = true, press = 1, ring = 0, trail = null, label = "" }) {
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

// distance along the track from a speed curve v(t), integrated once on a fine table
function distance(v, tMax = 8) {
  const dt = 1 / 240;
  const tab = [0];
  let s = 0;
  for (let t = 0; t < tMax; t += dt) {
    s += v(t) * dt;
    tab.push(s);
  }
  return (t) => {
    const i = clamp(t / dt, 0, tab.length - 1);
    const a = Math.floor(i);
    const b = Math.min(tab.length - 1, a + 1);
    return lerp(tab[a], tab[b], i - a);
  };
}

// ------------------------------------------------------------------ each state's race: you and the five rivals
// Every rider: s(t) round the lap, e(t) up the banking, mode(t) for the pose. Speeds in m/s (15.5 m/s ≈ 56 km/h).
function racePlan(state) {
  const C = 15.5;
  const flat = (s0, v = C) => (t) => s0 + v * t;
  const P = { you: null, rivals: [] };
  const rv = (s, e, mode = () => "race") => ({ s, e: typeof e === "number" ? () => e : e, mode });
  if (state === "play") {
    const s0 = 2 * LS + BEND + 8 - LAP + LAP; // the back straight's end into bend 2
    const y0 = LS * 0.15;
    P.you = { s: flat(y0), e: () => IN, mode: () => "race", v: () => C };
    P.rivals = [rv(flat(y0 + 7.6), IN), rv(flat(y0 + 5), IN), rv(flat(y0 + 2.4), IN), rv(flat(y0 - 1.6), OUT), rv(flat(y0 - 14), IN)];
    void s0;
  } else if (state === "swoop") {
    const y0 = LS + 6;
    const vY = (t) => C - 0.9 * ease(t, 0.3, 1.0) * (1 - ease(t, 3.9, 4.2)) + 5.2 * ease(t, 3.9, 4.15) * (1 - ease(t, 4.6, 6.0)) * 1;
    P.you = { s: distance(vY), e: (t) => (t < 3.8 ? lerp(IN, 6.1, ease(t, 0.25, 1.0)) : lerp(6.1, IN, ease(t, 3.9, 4.5))), mode: (t) => (t > 3.9 && t < 4.8 ? "sprint" : "race"), v: vY };
    const yS = P.you.s;
    P.you.s = (t) => y0 + yS(t);
    P.rivals = [rv(flat(y0 + 12.5), IN), rv(flat(y0 + 8.4), IN), rv(flat(y0 + 4.6), IN), rv(flat(y0 + 1.5, C), OUT), rv(flat(y0 - 26), IN)];
  } else if (state === "cover" || state === "miss") {
    const y0 = LS + BEND + 4;
    const v4 = (t) => C + 4.4 * ease(t, 0.7, 1.4);
    const s4d = distance(v4);
    const s4 = (t) => y0 + 3.2 + s4d(t);
    const base = flat(y0);
    const cover = state === "cover";
    const k = (t) => (cover ? ease(t, 1.15, 2.3) : 0);
    P.you = {
      s: (t) => lerp(base(t), s4(t) - 2.3, k(t)),
      e: (t) => (cover ? lerp(IN, OUT, ease(t, 1.15, 1.55)) : IN),
      mode: (t) => (cover && t > 1.15 && t < 2.3 ? "sprint" : "race"),
      v: (t) => (cover ? lerp(C, v4(t), ease(t, 1.15, 1.8)) : C),
    };
    P.rivals = [rv(flat(y0 + 9.5), IN), rv(flat(y0 + 6.6), IN), rv(flat(y0 + 2.5), IN), rv(s4, OUT, (t) => (t > 0.7 && t < 2.6 ? "sprint" : "race")), rv(flat(y0 - 26), IN)];
  } else if (state === "sprintA" || state === "sprintB" || state === "fade") {
    const y0 = 2 * LS + BEND + 34; // in bend 2, 41 m before the line
    let vY;
    if (state === "sprintA") vY = (t) => 16 + 4.2 * ease(t, 0.4, 1.5);
    else if (state === "sprintB") vY = (t) => 16 + 2.4 * ease(t, 0.4, 1.5) + 4.6 * ease(t, 1.55, 1.75) * (1 - 0.4 * ease(t, 2.1, 3.2));
    else vY = (t) => 16 + 2.6 * ease(t, 0.4, 1.6) - 5.2 * ease(t, 1.95, 2.7);
    const yS = distance(vY);
    P.you = { s: (t) => y0 + yS(t), e: () => IN, mode: (t) => (state === "fade" && t > 2.2 ? "up" : t > 0.4 ? "sprint" : "race"), v: vY, modeK: (t) => (state === "fade" && t > 2.2 ? 0.35 : 1) };
    const s1 = distance((t) => 16 + 1.8 * ease(t, 0.2, 1.0));
    const s2 = distance((t) => 16 + 1.2 * ease(t, 0.2, 1.0));
    P.rivals = [
      rv((t) => y0 + 3.2 + s1(t), (t) => lerp(IN, OUT, ease(t, 0.3, 0.9)), () => "sprint"),
      rv((t) => y0 + 6.4 + s2(t), IN, () => "sprint"),
      // behind the camera, so no rider sits between it and you; in the fade one comes by high on the outside
      state === "fade" ? rv(flat(y0 - 23, 18.6), OUT + 1.2, () => "sprint") : rv(flat(y0 - 30, 16.2), IN, () => "sprint"),
      rv(flat(y0 - 34, 15.8), OUT),
      rv(flat(y0 + 9, 16.6), IN, () => "sprint"),
    ];
  } else if (state === "win") {
    const y0 = LAP - 4;
    const vY = (t) => lerp(18, 9, ease(t, 0.3, 3.0));
    const yS = distance(vY);
    P.you = { s: (t) => y0 + yS(t), e: () => IN, mode: (t) => (t > 0.75 ? "win" : "sprint"), v: vY, modeK: (t) => ease(t, 0.75, 1.3) };
    const behind = (d, e, lag) => rv((t) => y0 - d + distance((tt) => lerp(17.6, 9, ease(tt, 0.4 + lag, 3.2)))(t), e, (t) => (t > 1.0 + lag ? "up" : "sprint"));
    P.rivals = [behind(2.6, OUT, 0), behind(5.2, IN, 0.1), behind(7.5, OUT, 0.2), behind(10, IN, 0.3), behind(12.5, IN, 0.4)];
  } else if (state === "loss") {
    const y0 = LAP - 6;
    const vY = (t) => lerp(17, 9, ease(t, 0.3, 3.0));
    const yS = distance(vY);
    P.you = { s: (t) => y0 + yS(t), e: () => IN, mode: (t) => (t > 0.9 ? "up" : "sprint"), v: vY, modeK: (t) => ease(t, 0.9, 1.5) };
    const ahead = (d, e, m) => rv((t) => y0 + d + distance((tt) => lerp(17.4, 9, ease(tt, 0.2, 3.0)))(t), e, m);
    P.rivals = [
      ahead(11, IN, (t) => (t > 0.2 ? "win" : "sprint")),
      ahead(7.5, OUT, (t) => (t > 0.5 ? "up" : "sprint")),
      ahead(3.6, IN, (t) => (t > 0.7 ? "up" : "sprint")),
      rv((t) => y0 - 14 + 16.2 * t - 2.5 * Math.max(0, t - 1) ** 2 * 0.5, OUT, (t) => (t > 1.2 ? "up" : "sprint")),
      rv((t) => y0 - 17 + 16 * t - 2.4 * Math.max(0, t - 1) ** 2 * 0.5, IN, (t) => (t > 1.3 ? "up" : "sprint")),
    ];
  } else {
    P.you = { s: () => 0, e: () => IN, mode: () => "race", v: () => 0 };
    P.rivals = RIVALS.map((_, i) => rv(() => -6 - i * 2.5, IN));
  }
  return P;
}

export function slipstreamPage({ state = "play" } = {}) {
  const reveal = state === "reveal";
  if (reveal) document.body.classList.add("reveal");
  const renderer = makeRenderer({ exposure: 1.1 });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 600);
  const hall = buildVelodrome(scene);
  const you = buildRider({ jersey: "#F2C75C", helmet: "#141A2E", me: true });
  scene.add(you);
  const rivals = RIVALS.map((r) => {
    const m = buildRider({ jersey: r.jersey, helmet: r.helmet || "#141A2E", label: r.label });
    scene.add(m);
    return m;
  });
  const drafts = RIVALS.map(() => draftFx(scene));
  const plan = racePlan(state);

  // the finish line: a white band with the black line across the whole track
  const band = (w, col, up) => {
    const pos = [], idx = [];
    const es = [-0.9, 0, 1, 2, 3, 4, 5, 6, TRACK_E];
    for (const sx of [-w, w]) for (const e of es) {
      const p = trackPoint(sx, e, up);
      pos.push(p.x, p.y, p.z);
    }
    const n = es.length;
    for (let j = 0; j < n - 1; j++) idx.push(j, n + j, j + 1, j + 1, n + j, n + j + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    // unlit paint: the strip's normals face down, so a lit material drew the white band black
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    scene.add(m);
  };
  band(0.36, 0xd9d6cf, 0.012);
  band(0.04, 0x0c0c10, 0.02);

  // the swoop's dive zone: gold chevrons painted high on the banking at the bend's exit
  let diveZone = null;
  if (state === "swoop") {
    const sDive = plan.you.s(3.9);
    const z0 = sDive - 5.5, z1 = sDive + 3.5;
    const tex = (() => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      const g = c.getContext("2d");
      g.clearRect(0, 0, 256, 128);
      g.strokeStyle = "rgba(255,214,110,1)";
      g.lineWidth = 12;
      g.lineCap = "round";
      g.lineJoin = "round";
      for (let i = 0; i < 4; i++) {
        const x = 24 + i * 62;
        g.beginPath();
        g.moveTo(x, 18);
        g.lineTo(x + 26, 64);
        g.lineTo(x, 110);
        g.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const pos = [], uv = [], idx = [];
    let rows = 0;
    for (let s = z0; s <= z1 + 1e-6; s += 0.5) {
      const a = trackPoint(s, 6.7, 0.02), b = trackPoint(s, 3.9, 0.02);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
      const u = (s - z0) / (z1 - z0);
      uv.push(0, u, 1, u);
      rows++;
    }
    for (let r = 0; r < rows - 1; r++) idx.push(r * 2, r * 2 + 2, r * 2 + 1, r * 2 + 1, r * 2 + 2, r * 2 + 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2.5);
    diveZone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd36a, side: THREE.DoubleSide }));
    diveZone.renderOrder = 3;
    scene.add(diveZone);
  }

  // the cover window: a gold ring on the track behind the attacker's wheel, closing as the window runs out
  const winRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.86, 48, 1, 0, Math.PI * 2), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  winRing.renderOrder = 4;
  winRing.visible = false;
  scene.add(winRing);

  // confetti over the line on the win
  const conf = state === "win" ? particles(220, { color: 0xffffff, size: 0.42, opacity: 1 }) : null;
  if (conf) scene.add(conf);
  const confR = rng(5);
  const confSeed = Array.from({ length: 220 }, () => [confR() * 2 - 1, confR() * 2 - 1, confR(), confR()]);

  const score = { play: 38, swoop: 52, cover: 61, miss: 47, sprintA: 118, sprintB: 126, fade: 104, win: 192, loss: 121, reveal: 192 }[state] ?? 38;
  const frame = reveal ? null : gameFrame({ name: "Slipstream", icon: "flag", timer: 40, total: 75, score });
  const hud = hudLayer();
  const strip = reveal ? null : document.createElement("div");
  if (strip) {
    strip.className = "ss-strip";
    strip.innerHTML = `<span><b id="pl">4TH</b><small>/6</small></span><span><small>LAP</small><b id="lap">2/3</b></span><span class="sp"></span><span><b id="v">56</b><small>KM/H</small></span>`;
    hud.appendChild(strip);
  }
  const energy = reveal ? null : document.createElement("div");
  if (energy) {
    energy.className = "ss-energy";
    energy.innerHTML = "<i></i>";
    hud.appendChild(energy);
  }
  const setHud = (place, lap, kmh, en) => {
    if (!strip) return;
    strip.querySelector("#pl").textContent = place;
    strip.querySelector("#lap").textContent = lap;
    strip.querySelector("#v").textContent = String(Math.round(kmh));
    const i = energy.querySelector("i");
    i.style.width = `${clamp(en, 0, 1) * 100}%`;
    i.classList.toggle("low", en < 0.2);
  };
  const btnL = reveal ? null : chip("SWING OUT", "ss-btn l");
  const btnR = reveal ? null : chip("SPRINT", "ss-btn r");
  for (const b of [btnL, btnR]) if (b) b.classList.remove("chip");
  const heat = state === "sprintB" || state === "fade" ? document.createElement("div") : null;
  let heatLab = null;
  if (heat) {
    heat.className = "ss-heat";
    heat.innerHTML = "<b></b>";
    hud.appendChild(heat);
    heatLab = document.createElement("div");
    heatLab.className = "ss-heat-l";
    heatLab.textContent = "LEGS";
    hud.appendChild(heatLab);
  }
  const coverEl = state === "cover" || state === "miss" ? document.createElement("div") : null;
  if (coverEl) {
    coverEl.className = "ss-cover";
    coverEl.innerHTML = `<svg width="68" height="68" viewBox="-34 -34 68 68"><circle r="28" fill="none" stroke="rgb(255 214 110 / 0.25)" stroke-width="5"/><circle class="arc" r="28" fill="none" stroke="#ffd36a" stroke-width="5" stroke-linecap="round" transform="rotate(-90)"/></svg><span></span>`;
    hud.appendChild(coverEl);
  }
  const juice = document.createElement("div");
  juice.className = "juice";
  hud.appendChild(juice);
  const sayAt = (text, p, k, cls = "") => {
    p = { x: clamp(p.x, innerWidth * 0.34, innerWidth * 0.66), y: p.y }; // never past the screen's edge
    juice.textContent = text;
    juice.className = "juice " + cls;
    juice.style.left = p.x + "px";
    juice.style.top = p.y + "px";
    show(juice, k > 0.01, k);
  };
  const finger = reveal ? null : fingerLayer(hud);
  const hint = reveal ? null : chip("", "hint", "left:50%;top:62px;transform:translateX(-50%);font-size:12px");
  const banked = reveal ? null : runBanked(score, state === "loss" ? "4th of 6 · 2 rivals beaten" : "1st of 6 · 5 rivals beaten");

  // the reveal: the oval from above, your line coloured by what you did, a dot at each pass
  let revealDom = null;
  if (reveal) {
    // one lap of the race's line: drafting on the straights (cyan), swoops off the banking in the bends and the sprint (gold)
    const lineE = (s) => {
      const b1 = (s - LS) / BEND, b2 = (s - (2 * LS + BEND)) / BEND;
      const up = (k) => (k > 0.15 && k < 0.95 ? Math.sin(((k - 0.15) / 0.8) * Math.PI) ** 0.6 * 4.2 : 0);
      return IN + up(b1) + up(b2);
    };
    const seg = (s0, s1, col, r = 0.55) => {
      const pts = [];
      for (let s = s0; s <= s1; s += 0.5) pts.push(trackPoint(s, lineE(s), 0.15));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), r, 6, false), new THREE.MeshBasicMaterial({ color: col, fog: false }));
      scene.add(tube);
    };
    seg(0, LS + 6, 0x3fd7f2);
    seg(LS + 6, LS + BEND + 4, 0xf2c75c);
    seg(LS + BEND + 4, 2 * LS + BEND + 6, 0x3fd7f2);
    seg(2 * LS + BEND + 6, LAP, 0xf2c75c);
    for (const s of [LS + BEND - 6, LS + BEND + 2, 2 * LS + BEND - 8, LAP - 22, LAP - 9]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }));
      m.position.copy(trackPoint(s, lineE(s), 0.9));
      scene.add(m);
    }
    revealDom = document.createElement("div");
    revealDom.className = "rv";
    revealDom.innerHTML = `
      <div class="rv-top"><span class="rv-name">Slipstream</span><span class="rv-sub">Practice · Normal</span></div>
      <div class="rv-score">192</div>
      <div class="rv-pic"></div>
      <div class="rv-cap"><span><i class="dot cy"></i>Drafting</span><span><i class="dot au"></i>Swoops and sprint</span><span>1st of 6 · 5 passes</span></div>
      <div class="rv-parts">
        <div><span>Rivals beaten</span><b>100<em>/100</em></b></div>
        <div><span>Slipstream</span><b>36<em>/40</em></b></div>
        <div><span>Slingshots</span><b>30<em>/30</em></b></div>
        <div><span>Speed</span><b>26<em>/30</em></b></div>
      </div>
      <div class="rv-acts"><span class="rv-btn">Back</span><span class="rv-btn au">Play again</span></div>`;
    document.body.appendChild(revealDom);
  }

  // the scoreboard and the roof's lights by state
  if (state === "play" || state === "swoop") hall.setBoard([["LAP 2 / 3", 70], ["1  2  3  YOU", 34, "#b5c6dd"]]);
  else if (state === "cover" || state === "miss") hall.setBoard([["LAP 2 / 3", 70], ["#4 ATTACKS", 40, "#ffd36a"]]);
  else if (state.startsWith("sprint") || state === "fade") hall.setBoard([["BELL LAP", 70, "#ffd36a"], ["200 M", 40, "#b5c6dd"]]);
  else if (state === "win") hall.setBoard([["1ST", 120, "#ffd36a"], ["YOU", 48]], "#ffd36a");
  else if (state === "loss") hall.setBoard([["4TH", 120, "#8fb0ff"], ["1 RED · 2 BLUE · 3 GREEN", 30, "#b5c6dd"]], "#2f6bff");

  const riderAt = (m, s, e, mode, t, phase, k = 1) => {
    const crank = t * (mode === "sprint" ? 13 : mode === "up" || mode === "win" ? 4 : 11) + phase;
    m.userData.pose(crank, mode, k);
    placeRider(m, s, e, mode === "sprint" ? Math.sin(crank) * 0.13 : 0);
  };

  run((t) => {
    if (reveal) {
      const box = revealDom.querySelector(".rv-pic").getBoundingClientRect();
      const cv = document.getElementById("scene");
      Object.assign(cv.style, { left: box.left + "px", top: box.top + "px", width: box.width + "px", height: box.height + "px" });
    }
    renderer.fit(camera);
    const W = innerWidth;
    const H = innerHeight;

    const sY = plan.you.s(t);
    const eY = plan.you.e(t);
    const modeY = plan.you.mode(t);
    riderAt(you, sY, eY, modeY, t, 0, plan.you.modeK ? plan.you.modeK(t) : 1);
    you.visible = !reveal;
    const rs = plan.rivals.map((r, i) => {
      const s = r.s(t), e = r.e(t), mode = r.mode(t);
      const k = mode === "win" ? (state === "loss" ? ease(t, 0.2, 0.7) : 1) : mode === "up" ? 0.6 : 1;
      riderAt(rivals[i], s, e, mode, t, i * 1.7 + 0.6, k);
      rivals[i].visible = !reveal;
      return { s, e };
    });

    // drafts: each rival's slipstream; lit where you ride in it
    rs.forEach((r, i) => {
      const gap = sY - r.s;
      const inIt = gap < -0.8 && gap > -6.2 && Math.abs(eY - r.e) < 0.55;
      const near = Math.abs(gap) < 26;
      const k = reveal || state === "win" || state === "loss" ? 0 : near ? 1 : 0;
      drafts[i].set(r.s, r.e, inIt, t, k);
    });

    // ---------------------------------------------------- the camera: behind your bike, a third of the banking's roll
    // further back on taller phones and in the sprints (the bike rocks): you stay 8-10 % of the screen wide
    const sprinting = state.startsWith("sprint") || state === "fade";
    const bankK = clamp((frameAt(sY, eY).bank - 0.227) / 0.506, 0, 1) * clamp(eY / 4, 0.4, 1); // banked and high: he reads wider
    let back = +(Q.get("back") || (state === "fade" ? 17.5 : sprinting ? 20 : 12.5) * (1 + 0.2 * bankK) * Math.sqrt(0.61 / Math.max(0.3, camera.aspect)));
    let up = +(Q.get("up") || 3.0);
    let lookAhead = 22;
    const eCam = lerp(IN, eY, 0.95);
    let cp = trackPoint(sY - back, eCam).add(new THREE.Vector3(0, up, 0));
    // aimed past you from the camera (a little towards the track ahead), so in a bend you stay in the middle of the picture
    const youP = trackPoint(sY, eY, 0.9);
    const ray = youP.clone().sub(cp);
    ray.y = 0;
    ray.normalize();
    let look = youP.clone().addScaledVector(ray, lookAhead).lerp(trackPoint(sY + lookAhead, lerp(IN, eY, 0.6), 0.4), 0.25);
    look.y = lerp(youP.y, look.y, 0.5) - 0.6;
    if (state === "win") {
      // ahead of you on the outside, looking back at the line and the pack behind; closing in as the arms go up
      const k = ease(t, 0.6, 2.4);
      cp = trackPoint(sY + lerp(15, 17, k), eY + lerp(3.4, 2.4, k)).add(new THREE.Vector3(0, lerp(3.2, 2.6, k), 0));
      look = trackPoint(sY - lerp(3, 0, k), eY + 0.3, 1.0);
    }
    if (state === "loss") {
      const k = ease(t, 0.8, 2.6);
      cp = cp.lerp(trackPoint(sY - 9, eY + 0.6).add(new THREE.Vector3(0, 3.6, 0)), k);
      look = look.lerp(trackPoint(sY + 14, IN + 1, 0.8), k);
    }
    let fov = 58;
    if (state === "swoop") fov += 6 * ease(t, 3.95, 4.2) * (1 - ease(t, 4.8, 5.8));
    if (state === "sprintB") fov += 6 * ease(t, 1.55, 1.8) * (1 - ease(t, 2.4, 3.2));
    if (state.startsWith("sprint") || state === "fade") fov += 3 * ease(t, 0.4, 1.2);
    camera.fov = camera.aspect < 0.5 ? fov + 4 : fov;
    const roll = frameAt(sY - back, eCam).normal;
    camera.up.copy(Y.clone().lerp(roll, 1 / 3).normalize());
    if (reveal) {
      camera.fov = 44;
      camera.up.set(0, 0, -1);
      cp = new THREE.Vector3(0, 150, 0);
      look = new THREE.Vector3(0, 0, 0);
      camera.up.set(1, 0, 0);
    }
    camera.position.copy(cp);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    hall.follow(trackPoint(sY, eY));
    scene.fog.near = reveal ? 400 : 60;
    scene.fog.far = reveal ? 900 : 170;

    // lights: gold over the winner, dimmed blue on the loss
    if (state === "win") {
      const k = ease(t, 0.9, 1.6);
      hall.roofLamps.forEach((l, i) => l.material.color.setRGB(1, lerp(0.96, 0.78, k * (0.6 + 0.4 * Math.sin(t * 6 + i))), lerp(0.9, 0.35, k)));
    }
    if (state === "loss") {
      const k = ease(t, 0.9, 2.4);
      hall.roofLamps.forEach((l) => l.material.color.setRGB(lerp(1, 0.45, k), lerp(0.96, 0.55, k), lerp(0.9, 1, k)));
      renderer.toneMappingExposure = 1.1 * (1 - 0.25 * k);
    }
    if (conf) {
      const base = trackPoint(LAP + 2, 3.2, 0);
      confSeed.forEach(([a, b, c, d], i) => {
        const tt = Math.max(0, t - 0.9 - c * 0.6);
        const y = 9 - tt * (1.6 + d) + Math.sin(tt * 4 + i) * 0.2;
        const on = t > 0.9 && y > 0 ? 1 : 0;
        conf.set(i, base.x + a * 6 + Math.sin(tt * 2 + i) * 0.6, base.y + y, base.z + b * 9, 1, on);
      });
      confSeed.forEach((_, i) => conf.tint(i, i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xf2c75c : 0xffe08a));
      conf.commit();
    }

    // ---------------------------------------------------- HUD by state
    const kmh = plan.you.v(t) * 3.6;
    show(juice, false);
    finger && finger.set({ on: false });
    show(hint, false);
    if (banked) show(banked, false);
    if (btnL) btnL.className = "ss-btn l";
    if (btnR) btnR.className = "ss-btn r";
    if (coverEl) show(coverEl, false);
    winRing.visible = false;
    const head = toScreen(trackPoint(sY, eY, 1.9), camera);
    let place = "4TH", lap = "2/3", en = 0.64;

    if (state === "play") {
      sayAt("IN #3'S SLIPSTREAM", { x: W / 2, y: head.y - 96 }, ease(t, 0.3, 0.6), "cy");
      hint.textContent = "RIDE IN A WHEEL TO SAVE ENERGY";
      show(hint, t < 2.2, 1);
      en = 0.6 + t * 0.01;
    }

    if (state === "swoop") {
      lap = "2/3";
      en = 0.58;
      place = t > 4.9 ? "2ND" : t > 4.45 ? "3RD" : "4TH";
      const fx = W * 0.72, fy = H * 0.5;
      if (t < 1.2) {
        const k = clamp((t - 0.25) / 0.22, 0, 1);
        finger.set({ x: fx, y: fy - 80 * k, press: t > 0.12 && t < 0.75 ? 1 : 0.3, trail: k > 0 && t < 0.8 ? [0, -80 * k - 0.1] : null, label: t > 0.1 && t < 0.9 ? "SWIPE UP · CLIMB" : "" });
      } else if (t < 4.6) {
        const k = clamp((t - 3.9) / 0.16, 0, 1);
        finger.set({ x: fx, y: fy - 80 + 120 * k, press: t > 3.7 ? 1 : 0.3, trail: k > 0 ? [0, 120 * k + 0.1] : null, label: t > 3.6 && t < 4.4 ? "SWIPE DOWN · DIVE" : "" });
      }
      // the chevrons glow as the dive window opens, brightest at the perfect moment
      const win = Math.max(0, 1 - Math.abs(t - 3.9) / 0.6);
      diveZone.material.opacity = 0.25 + 0.7 * win;
      if (t > 1.0 && t < 3.6) sayAt("HIGH ON THE BANKING", { x: W / 2, y: head.y - 54 }, ease(t, 1.0, 1.3) * (1 - ease(t, 2.6, 3.0)), "dim");
      if (t > 4.0 && t < 5.4) sayAt("PERFECT SWOOP", { x: head.x, y: head.y - 58 }, ease(t, 4.0, 4.15) * (1 - ease(t, 5.0, 5.4)), "au");
      if (t > 4.5 && t < 5.6) {
        const p = toScreen(trackPoint(sY, eY, 2.8), camera);
        sayAt(t > 4.9 ? "+ SLINGSHOT" : "PERFECT SWOOP", { x: p.x, y: p.y - 40 }, 1 - ease(t, 5.3, 5.6), "au");
      }
      hint.textContent = t < 3.0 ? "IN THE BEND: SWIPE UP TO CLIMB" : "LEAVING THE BEND: SWIPE DOWN";
      show(hint, t < 4.6, 1);
    }

    if (state === "cover" || state === "miss") {
      en = 0.55;
      const s4 = rs[3];
      const open = t > 0.75 && t < 1.65;
      const took = state === "cover" && t >= 1.15;
      if (t > 0.75 && t < 1.6) sayAt("#4 KICKS", { x: W / 2, y: toScreen(trackPoint(s4.s, s4.e, 2.0), camera).y - 50 }, ease(t, 0.75, 0.9) * (1 - ease(t, 1.4, 1.6)), "au");
      if (open && !(took && t > 1.3)) {
        const left = state === "cover" ? clamp(1 - (Math.min(t, 1.15) - 0.75) / 0.9, 0, 1) : clamp(1 - (t - 0.75) / 0.9, 0, 1);
        const wp = trackPoint(s4.s - 1.3, s4.e, 0.03);
        const f = frameAt(s4.s - 1.3, s4.e);
        winRing.visible = true;
        winRing.position.copy(wp);
        winRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.normal);
        winRing.scale.setScalar(lerp(1.0, 1.4, left));
        winRing.material.opacity = 0.95;
        const p = toScreen(trackPoint(s4.s - 1.3, s4.e, 0.2), camera);
        coverEl.style.left = p.x + "px";
        coverEl.style.top = p.y + "px";
        coverEl.querySelector(".arc").setAttribute("stroke-dasharray", `${(left * 176).toFixed(1)} 400`);
        coverEl.querySelector("span").textContent = "SWING OUT";
        show(coverEl, true);
        btnL.className = "ss-btn l au";
      }
      if (state === "cover") {
        // the tap on SWING OUT inside the window
        const bx = 14 + (W / 2 - 22) / 2, by = H - 52 - 16 - 23 + 52;
        if (t > 0.9 && t < 1.6) finger.set({ x: bx, y: by - 52, press: t > 1.08 && t < 1.25 ? 1 : 0.3, label: t > 0.95 && t < 1.4 ? "TAP" : "" });
        if (t > 1.15 && t < 1.4) btnL.className = "ss-btn l on";
        if (t > 1.7 && t < 3.6) sayAt("ON HIS WHEEL", { x: head.x, y: head.y - 58 }, ease(t, 1.7, 1.9) * (1 - ease(t, 3.2, 3.6)), "cy");
        place = t > 1.6 ? "3RD" : "4TH";
      } else {
        if (t > 1.65 && t < 3.4) sayAt("GONE", { x: W / 2, y: H * 0.32 }, ease(t, 1.65, 1.8) * (1 - ease(t, 3.0, 3.4)), "bad");
        place = "4TH";
      }
      hint.textContent = "SWING OUT BEFORE THE RING CLOSES";
      show(hint, t > 0.75 && t < 1.7, 1);
    }

    if (state === "sprintA" || state === "sprintB" || state === "fade") {
      lap = "3/3";
      const hold = state === "sprintA" ? t > 0.4 : state === "sprintB" ? t > 0.4 && t < 1.55 : t > 0.4 && t < 2.6;
      const bx = W - 14 - (W / 2 - 22) / 2, by = H - 16 - 23 - 52;
      if (t > 0.25) finger.set({ x: bx, y: by, press: hold ? 1 : 0.3, ring: hold ? clamp((t - 0.4) / 0.4, 0, 1) : 0, label: t > 0.3 && t < 1.1 ? "HOLD" : state === "sprintB" && t > 1.5 && t < 2.0 ? "RELEASE" : "" });
      btnR.className = "ss-btn r " + (hold ? (state === "fade" && t > 1.95 ? "bad" : "on") : state === "sprintB" && t > 1.55 && t < 2.3 ? "au" : "");
      const drain = state === "sprintA" ? ease(t, 0.4, 2.6) : state === "sprintB" ? ease(t, 0.4, 1.55) * 0.55 : ease(t, 0.4, 2.6) * 0.8;
      en = 0.46 - 0.4 * drain;
      const passed = rs.filter((r) => r.s < sY - 0.6).length;
      const ahead = 5 - passed;
      place = ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH"][clamp(ahead, 0, 5)];
      if (heat) {
        // the legs: heat climbs while held, cools once let go; gold 66-86 %, red above
        const hv = state === "sprintB" ? (t < 1.55 ? ease(t, 0.4, 1.6) * 0.8 : 0.78 * (1 - ease(t, 1.55, 2.6))) : Math.min(1, ease(t, 0.4, 2.3) * 1.04);
        heat.querySelector("b").style.top = `${(1 - hv) * 100}%`;
        show(heatLab, true);
        if (state === "sprintB" && t > 1.6 && t < 2.9) sayAt("CLEAN BURST", { x: head.x, y: head.y - 60 }, ease(t, 1.6, 1.75) * (1 - ease(t, 2.5, 2.9)), "au");
        if (state === "fade" && t > 1.95 && t < 3.4) sayAt("LEGS GONE · FADE", { x: W / 2, y: head.y - 60 }, ease(t, 1.95, 2.1) * (1 - ease(t, 3.0, 3.4)), "bad");
        hint.textContent = state === "sprintB" && t < 1.6 ? "LET GO IN THE GOLD" : state === "fade" ? "HELD INTO THE RED" : "LET GO IN THE GOLD";
        show(hint, t > 0.5 && t < 2.6, 1);
      } else {
        if (t > 0.6 && t < 2.4) sayAt("SPRINT", { x: head.x, y: head.y - 58 }, ease(t, 0.6, 0.75) * (1 - ease(t, 2.0, 2.4)), "au");
        hint.textContent = "HOLD TO SPRINT · ENERGY DRAINS";
        show(hint, t > 0.4 && t < 2.6, 1);
      }
    }

    if (state === "win") {
      lap = "3/3";
      place = "1ST";
      en = 0.08;
      if (t > 1.2 && t < 3.4) sayAt("FIRST OVER THE LINE", { x: W / 2, y: H * 0.2 }, ease(t, 1.2, 1.4) * (1 - ease(t, 3.0, 3.4)), "au");
      show(banked, t > 3.4, ease(t, 3.4, 3.8));
    }
    if (state === "loss") {
      lap = "3/3";
      place = "4TH";
      en = 0.04;
      if (t > 0.9 && t < 3.0) sayAt("4TH", { x: W / 2, y: H * 0.22 }, ease(t, 0.9, 1.1) * (1 - ease(t, 2.6, 3.0)), "dim");
      show(banked, t > 3.0, ease(t, 3.0, 3.4));
    }
    setHud(place, lap, kmh, en);
    frame && frame.setScore(score);
    frame && frame.setTime(state === "win" || state === "loss" ? 0 : state.startsWith("sprint") || state === "fade" ? 12 - t : 40 - t);

    renderer.render(scene, camera);
  });

  // measuring aid for the art standard: your bike and rider's width on screen as a share of the screen's
  window.__youAt = () => { const p = toScreen(you.position.clone(), camera); return [Math.round(p.x), Math.round(p.y), camera.position.toArray().map((v) => +v.toFixed(1)), you.position.toArray().map((v) => +v.toFixed(1))]; };
  window.__riderShare = () => {
    let minX = 1e9, maxX = -1e9;
    const v = new THREE.Vector3();
    you.updateMatrixWorld(true);
    you.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return;
      const pos = o.geometry.attributes.position;
      if (!pos) return;
      for (let i = 0; i < pos.count; i += 3) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        const p = toScreen(v.clone(), camera);
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
      }
    });
    return (maxX - minX) / innerWidth;
  };
}
