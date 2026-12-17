// Shared kit for the sports gallery mockups: renderer, virtual clock, game frame header, HUD helpers and
// procedural textures. Bundled (with three.js) into each page by build.mjs; nothing loads from the network.
import * as THREE from "three";

export { THREE };
export const Q = new URLSearchParams(location.search);
export const state = Q.get("s") || "";

// ---------------------------------------------------------------- virtual clock
// Pages animate on a virtual time t (seconds). ?t=2.5 freezes the page at that time (screenshots); the shot
// script also calls window.__mock.setT(t) to step through a frame strip.
const frozenAt = Q.has("t") ? Number(Q.get("t")) : null;
export function run(update, { loop = 0 } = {}) {
  let t0 = performance.now();
  let lastT = 0;
  let frozen = frozenAt !== null;
  const step = (t) => {
    lastT = t;
    update(loop ? t % loop : t);
  };
  window.__mock = {
    setT(t) {
      frozen = true;
      step(t);
      return true;
    },
    get t() {
      return lastT;
    },
    ready: false,
  };
  // a frozen page draws again as each texture arrives
  window.__redraw = () => frozen && step(lastT);
  if (frozen) {
    step(frozenAt);
    window.__mock.ready = true;
    return;
  }
  const tick = () => {
    if (!frozen) step((performance.now() - t0) / 1000);
    window.__mock.ready = true;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => {
  k = clamp(k, 0, 1);
  return k * k * (3 - 2 * k);
};
export const ease = (t, a, b) => smooth((t - a) / (b - a));

// ---------------------------------------------------------------- renderer
export function makeRenderer({ shadows = true, exposure = 1.0 } = {}) {
  const canvas = document.getElementById("scene");
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = exposure;
  r.shadowMap.enabled = shadows;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const size = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    r.setSize(w, h, false);
    return { w, h };
  };
  r.fit = (camera) => {
    const { w, h } = size();
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  return r;
}

// ---------------------------------------------------------------- textures
export function canvasTex(w, h, draw, { repeat = null, srgb = true, aniso = 8 } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// Deterministic random so every screenshot is the same.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function noiseTex(w, h, base, spread, { repeat = [1, 1], seed = 3, dots = 0.6, streaks = 0 } = {}) {
  const R = rng(seed);
  return canvasTex(
    w,
    h,
    (g) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const n = Math.floor(w * h * dots * 0.05);
      for (let i = 0; i < n; i++) {
        const a = (R() - 0.5) * spread;
        g.fillStyle = a > 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${-a})`;
        g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2);
      }
      for (let i = 0; i < streaks; i++) {
        g.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.08})`;
        g.lineWidth = 1 + R() * 3;
        g.beginPath();
        const y = R() * h;
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + (R() - 0.5) * 20, w * 0.6, y + (R() - 0.5) * 20, w, y + (R() - 0.5) * 10);
        g.stroke();
      }
    },
    { repeat },
  );
}

export function loadTex(url, { srgb = true, repeat = null } = {}) {
  const t = new THREE.TextureLoader().load(url, () => {
    window.__texLoaded = (window.__texLoaded || 0) + 1;
    if (window.__redraw) setTimeout(window.__redraw, 0);
  });
  window.__texWanted = (window.__texWanted || 0) + 1;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.anisotropy = 8;
  return t;
}

// A soft round sprite for smoke, sparks and glows.
let softDot = null;
export function softDotTex() {
  if (softDot) return softDot;
  softDot = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
  return softDot;
}

// Sky dome: vertical gradient with a sun glow.
export function skyDome({ top, mid, horizon, sunDir = null, sunColor = "#ffd59a", sunSize = 0.035, radius = 900 }) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(top) },
      mid: { value: new THREE.Color(mid) },
      hor: { value: new THREE.Color(horizon) },
      sunDir: { value: sunDir ? sunDir.clone().normalize() : new THREE.Vector3(0, -1, 0) },
      sunCol: { value: new THREE.Color(sunColor) },
      sunSize: { value: sunSize },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunSize;
      varying vec3 vDir;
      void main(){
        float y = clamp(vDir.y, -0.2, 1.0);
        vec3 c = y < 0.12 ? mix(hor, mid, smoothstep(-0.02, 0.12, y)) : mix(mid, top, smoothstep(0.12, 0.7, y));
        float d = max(dot(normalize(vDir), sunDir), 0.0);
        c += sunCol * (pow(d, 900.0) * 1.2 + pow(d, 60.0) * 0.35 + pow(d, 8.0) * 0.12);
        float disc = smoothstep(1.0 - sunSize * 0.00012, 1.0 - sunSize * 0.00008, d);
        c = mix(c, vec3(1.0, 0.95, 0.82) * 1.6, disc);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 24), mat);
  m.renderOrder = -1;
  return m;
}

// Grandstand: a stepped block whose seating face carries the real crowd art (public/sports/curling/arena.webp).
export function grandstand(crowd, { w = 60, h = 14, d = 12, roof = true, lightColor = 0xfff4dd } = {}) {
  const g = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: 0.8 });
  // the seating slope
  const slopeLen = Math.hypot(h, d);
  // a texture of its own per stand (a clone made before the image loads would never upload)
  const tex = typeof crowd === "string" ? loadTex(crowd) : typeof crowd === "function" ? crowd(w, Math.hypot(h, d)) : crowd;
  tex.wrapS = THREE.RepeatWrapping;
  // a drawn crowd covers the whole stand once; the old photo tile repeats every 40 m
  tex.repeat.set(typeof crowd === "string" ? Math.max(1, w / 40) : 1, 1);
  tex.offset.set(0, 0);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, slopeLen),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide }),
  );
  face.rotation.set(Math.atan2(d, h), Math.PI, 0); // facing -z, rising towards the back
  face.position.set(0, h / 2, d / 2);
  g.add(face);
  const back = new THREE.Mesh(new THREE.BoxGeometry(w, h + 3, 0.8), shell);
  back.position.set(0, (h + 3) / 2, d + 0.4);
  g.add(back);
  const sideGeo = new THREE.BoxGeometry(0.8, h + 3, d + 0.8);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(sideGeo, shell);
    side.position.set((s * w) / 2, (h + 3) / 2, d / 2);
    g.add(side);
  }
  if (roof) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(w + 2, 0.6, d + 4),
      new THREE.MeshStandardMaterial({ color: 0xdfe6f2, roughness: 0.5, metalness: 0.3 }),
    );
    r.position.set(0, h + 4.5, d / 2 - 1);
    r.rotation.x = -0.08;
    g.add(r);
    // roof lights
    const lm = new THREE.MeshBasicMaterial({ color: lightColor });
    for (let i = 0; i < Math.floor(w / 8); i++) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 0.6), lm);
      l.position.set(-w / 2 + 4 + i * 8, h + 4.1, -0.5);
      g.add(l);
    }
  }
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return g;
}

// Waving cloth (flags): a plane whose vertices ripple with t.
export function flag(tex, w = 3, h = 2, segs = 18) {
  const geo = new THREE.PlaneGeometry(w, h, segs, 6);
  geo.translate(w / 2, 0, 0);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }));
  m.castShadow = true;
  m.wave = (t, amp = 0.35) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i];
      const k = x / w;
      p[i + 2] = Math.sin(x * 2.2 - t * 7) * amp * k + Math.sin(base[i + 1] * 1.5 + t * 4) * 0.08 * k;
      p[i + 1] = base[i + 1] - k * k * 0.15;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  };
  return m;
}

export function chequerTex(n = 8, m = 6) {
  return canvasTex(256, 192, (g, w, h) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        g.fillStyle = (i + j) % 2 ? "#111" : "#f4f4f4";
        g.fillRect((i * w) / n, (j * h) / m, w / n + 1, h / m + 1);
      }
  });
}

// Particles: a pool of soft sprites (smoke, sparks).
export function particles(count, { color = 0xffffff, size = 1, additive = false, opacity = 0.6 } = {}) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sz = new Float32Array(count);
  const al = new Float32Array(count);
  geo.setAttribute("alpha", new THREE.BufferAttribute(al, 1));
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  geo.setAttribute("size", new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { map: { value: softDotTex() }, opacity: { value: opacity }, scale: { value: window.innerHeight } },
    vertexShader: `attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA;
      uniform float scale;
      void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.0);
      gl_PointSize = min(size * scale * 0.5 / -mv.z, scale * 0.18); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D map; uniform float opacity; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC, t.a*opacity*vA); }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  const c = new THREE.Color(color);
  pts.set = (i, x, y, z, s, k = 1) => {
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    sz[i] = s * size;
    al[i] = k;
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  };
  pts.commit = () => {
    geo.attributes.position.needsUpdate = true;
    geo.attributes.size.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.attributes.alpha.needsUpdate = true;
  };
  pts.tint = (i, hex) => {
    const cc = new THREE.Color(hex);
    col[i * 3] = cc.r;
    col[i * 3 + 1] = cc.g;
    col[i * 3 + 2] = cc.b;
  };
  return pts;
}

// A crowd drawn for one stand from a seed: every seat its own person (shirt, skin, hair, hat or beanie, scarf), with
// blocks of fans in team colours, raised arms, flags, phones and the odd empty seat. Nothing repeats.
export function crowdTex(seed, widthM, slopeM, { team = ["#d8314c", "#f2c75c", "#2f6fe0"], cold = true } = {}) {
  const R = rng(seed);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const seatM = 0.55;
  const rowM = 0.78;
  const cols = Math.round(widthM / seatM);
  const rows = Math.round(slopeM / rowM);
  const W = Math.min(4096, cols * 30);
  const sw = W / cols;
  const rh = Math.round(sw * 1.6);
  const H = Math.min(2048, rows * rh);
  const skins = ["#f3cfb3", "#eab894", "#d49a74", "#b57a55", "#8a5638", "#5e3a26"];
  const hairs = ["#1c1410", "#3a2516", "#6b4a2b", "#b88a4a", "#d9c08a", "#8a8a8a", "#a33a1e"];
  const shirts = ["#e8e8ec", "#26324f", "#4a5468", "#7a2230", "#1f6b4a", "#c8a050", "#3a3a3a", "#6a7fb0", "#b0b8c8", "#8a5a9a", "#d87a2a", "#2a8aa0"];
  return canvasTex(W, H, (g) => {
    g.fillStyle = "#141a2a";
    g.fillRect(0, 0, W, H);
    // team blocks: runs of seats in one team's colour
    const blockOf = [];
    for (let r = 0; r < rows; r++) {
      blockOf.push([]);
      let c = 0;
      while (c < cols) {
        const len = 4 + Math.floor(R() * 14);
        const col = R() < 0.45 ? pick(team) : null;
        for (let i = 0; i < len && c < cols; i++, c++) blockOf[r].push(col);
      }
    }
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      // the row's step and seat backs
      g.fillStyle = r % 2 ? "#1b2338" : "#1e2740";
      g.fillRect(0, y0 + rh * 0.78, W, rh * 0.22);
      for (let c = 0; c < cols; c++) {
        const x = c * sw + (R() - 0.5) * sw * 0.18;
        const cx = x + sw / 2;
        g.fillStyle = "#24477a";
        g.fillRect(x + sw * 0.1, y0 + rh * 0.52, sw * 0.8, rh * 0.3);
        if (R() < 0.06) continue; // an empty seat
        const tall = 0.9 + R() * 0.2;
        const standing = R() < 0.12;
        const top = y0 + rh * (standing ? 0.12 : 0.3) * (2 - tall);
        const shirt = blockOf[r][c] && R() < 0.85 ? blockOf[r][c] : pick(shirts);
        // body
        g.fillStyle = shirt;
        const bw = sw * (0.62 + R() * 0.16);
        g.beginPath();
        g.roundRect(cx - bw / 2, top + rh * 0.22, bw, rh * 0.62, sw * 0.18);
        g.fill();
        // scarf
        if (cold && R() < 0.3) {
          g.fillStyle = blockOf[r][c] || pick(team);
          g.fillRect(cx - bw * 0.42, top + rh * 0.22, bw * 0.84, rh * 0.06);
        }
        // arms up
        if (R() < 0.1) {
          g.fillStyle = shirt;
          g.fillRect(cx - bw / 2 - sw * 0.04, top - rh * 0.12, sw * 0.12, rh * 0.38);
          g.fillRect(cx + bw / 2 - sw * 0.08, top - rh * 0.12, sw * 0.12, rh * 0.38);
        }
        // head
        const hr = sw * (0.17 + R() * 0.04);
        g.fillStyle = pick(skins);
        g.beginPath();
        g.arc(cx + (R() - 0.5) * sw * 0.08, top + rh * 0.12, hr, 0, Math.PI * 2);
        g.fill();
        const hat = R();
        g.fillStyle = hat < (cold ? 0.28 : 0.1) ? (blockOf[r][c] || pick(shirts)) : pick(hairs);
        g.beginPath();
        g.arc(cx, top + rh * 0.12 - hr * 0.25, hr * (hat < 0.28 ? 1.05 : 0.98), Math.PI, 0);
        g.fill();
        // a phone held up, a flag
        if (R() < 0.04) {
          g.fillStyle = "#e8f4ff";
          g.fillRect(cx + bw * 0.3, top - rh * 0.04, sw * 0.16, rh * 0.14);
        } else if (R() < 0.025) {
          const fx = cx + sw * 0.2;
          g.fillStyle = "#cfcfcf";
          g.fillRect(fx, top - rh * 0.55, 2, rh * 0.7);
          const fc = pick([["#ffffff", "#d8314c"], ["#2f6fe0", "#ffffff"], ["#f2c75c", "#1c1410"], ["#1f6b4a", "#ffffff"]]);
          g.fillStyle = fc[0];
          g.fillRect(fx + 2, top - rh * 0.55, sw * 0.9, rh * 0.32);
          g.fillStyle = fc[1];
          g.fillRect(fx + 2, top - rh * 0.55 + rh * 0.11, sw * 0.9, rh * 0.1);
        }
      }
    }
    // the stand's light: brighter at the front rows
    const lg = g.createLinearGradient(0, 0, 0, H);
    lg.addColorStop(0, "rgba(0,0,0,.35)");
    lg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);
  });
}

// ---------------------------------------------------------------- the game frame (DOM)
// Mirrors today's arcade play header (captured from main, Dec 2026): the game's flag and name left, the score in gold
// and the menu right, the round's clock as a green bar under them. The arena starts directly under it.
export function gameFrame({ name, icon = "flag", timer = 87, total = 120, score = 0 }) {
  const h = document.createElement("header");
  h.className = "gf";
  const icons = {
    flag: '<path d="M5 3v18M5 4h11l-2 4 2 4H5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    stone: '<ellipse cx="12" cy="16" rx="8" ry="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 12V8h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    golf: '<path d="M8 21V3l9 4-9 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="19" r="2.2" fill="currentColor"/>',
    cue: '<path d="M12 3l5 9H7z M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  };
  h.innerHTML = `
    <div class="gf-l"><span class="gf-bar"></span><svg viewBox="0 0 24 24" width="18" height="18">${icons[icon] || icons.flag}</svg><span class="gf-name">${name}</span></div>
    <div class="gf-r"><b id="gf-score">${score}</b><span class="gf-menu" aria-label="Menu">&#8942;</span></div>
    <div class="gf-clock"><i id="gf-clock" style="width:${clamp(timer / total, 0, 1) * 100}%"></i></div>`;
  document.body.prepend(h);
  return {
    setTime(sec) {
      const el = h.querySelector("#gf-clock");
      el.style.width = clamp(sec / total, 0, 1) * 100 + "%";
      el.classList.toggle("low", sec <= 10);
    },
    setScore(v) {
      h.querySelector("#gf-score").textContent = String(v);
    },
  };
}

// A HUD layer over the arena (chips, meters, juice words). Everything in it is ≥ 11 px.
export function hud() {
  let el = document.getElementById("hud");
  if (!el) {
    el = document.createElement("div");
    el.id = "hud";
    document.body.appendChild(el);
  }
  return el;
}
export function chip(html, cls = "", style = "") {
  const c = document.createElement("div");
  c.className = "chip " + cls;
  c.style.cssText = style;
  c.innerHTML = html;
  hud().appendChild(c);
  return c;
}
export function show(el, on, k = 1) {
  if (!el) return;
  el.style.opacity = on ? String(k) : "0";
  el.style.visibility = on && k > 0.01 ? "visible" : "hidden";
}

// The run's end card: after every in-world WIN or LOSS finish, a small RUN BANKED pill rises (never over play).
// The score is the header's own figure, so the chip doesn't repeat it (no figure shown twice): RUN BANKED and a short line.
export function runBanked(score, line = "") {
  const c = chip(`<span class="rb-k">RUN BANKED</span>${line ? `<span class="rb-l">${line}</span>` : ""}`, "rb");
  show(c, false);
  return c;
}

// Project a world point to HUD pixels.
export function toScreen(v, camera) {
  camera.updateMatrixWorld();
  const p = v.clone().project(camera);
  const cv = document.getElementById("scene");
  const r = cv.getBoundingClientRect();
  return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height, behind: p.z > 1 };
}
