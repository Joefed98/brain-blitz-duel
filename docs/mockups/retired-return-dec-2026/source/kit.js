// Shared kit for the retired-games-return gallery (docs only, never imported by the app).
// A game module draws its world with three.js; the kit lays out the shared chrome round it:
// the Hybrid A header (#739), the controls bar, the answer reveal (#745 option B) and the puzzle frame.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const FAMILY = {
  sports: "#4CC24A",
  action: "#FF4D4D",
  pattern: "#B26BFF",
  logic: "#2ED3B7",
};

export const FRAMES = [
  "start",
  "play1",
  "play2",
  "win",
  "loss",
  "reveal",
  "easy",
  "normal",
  "hard",
  "expert",
];

/** Seeded PRNG (mulberry32): pictures are the same on every run. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTex(w, h, draw, opts = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  return t;
}

/** Long-grain wood: base colour, darker grain lines, a little figure. */
export function woodTex(base, dark, seed = 1, w = 512, h = 512, vertical = false) {
  const r = rng(seed);
  return canvasTex(w, h, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const y = r() * h;
      g.strokeStyle = dark;
      g.globalAlpha = 0.05 + r() * 0.18;
      g.lineWidth = 0.6 + r() * 2.4;
      g.beginPath();
      for (let x = 0; x <= w; x += 16) {
        const yy = y + Math.sin(x * 0.01 + i) * (3 + r() * 2) + Math.sin(x * 0.043 + i * 3) * 1.2;
        if (vertical) x === 0 ? g.moveTo(yy, x) : g.lineTo(yy, x);
        else x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  });
}

/** Soft radial glow texture (for additive sprites: bulbs, sparks, engine flare). */
export function glowTex(inner = "rgba(255,255,255,1)", outer = "rgba(255,255,255,0)") {
  return canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, "0.55)"));
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });
}

export function glowSprite(color, size, opacity = 1) {
  const m = new THREE.SpriteMaterial({
    map: glowTex(),
    color: new THREE.Color(color),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity,
  });
  const s = new THREE.Sprite(m);
  s.scale.set(size, size, 1);
  return s;
}

/** A text label baked onto a plane (game art: values on items, signs). */
export function labelMesh(text, opts = {}) {
  const {
    w = 256,
    h = 96,
    bg = "rgba(6,8,15,0.85)",
    fg = "#EEF2FF",
    font = "800 52px Archivo",
    radius = 20,
    border = null,
    size = 1,
  } = opts;
  const tex = canvasTex(w, h, (g) => {
    if (bg) {
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect(4, 4, w - 8, h - 8, radius);
      g.fill();
      if (border) {
        g.lineWidth = 6;
        g.strokeStyle = border;
        g.stroke();
      }
    }
    g.fillStyle = fg;
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 3);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size * (w / h), size),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  return m;
}

export function std(color, rough = 0.5, metal = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
}
export function phys(color, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color, ...extra });
}

export const brass = () =>
  new THREE.MeshStandardMaterial({ color: "#d9a94e", roughness: 0.28, metalness: 1 });
export const gold = () =>
  new THREE.MeshStandardMaterial({
    color: "#f0c96a",
    roughness: 0.22,
    metalness: 1,
    emissive: "#3a2a08",
  });

/** The 46 px timer ring (Hybrid A): the whole round, coloured by quarter; red digits in the last 10 s. */
export function timerRing(frac, seconds) {
  const C = 2 * Math.PI * 20;
  const colour =
    seconds !== undefined && seconds <= 10
      ? "var(--jz-timer-5)"
      : frac > 0.75
        ? "var(--jz-timer-1)"
        : frac > 0.5
          ? "var(--jz-timer-2)"
          : frac > 0.25
            ? "var(--jz-timer-3)"
            : "var(--jz-timer-4)";
  return `<svg viewBox="0 0 46 46" width="46" height="46"><circle cx="23" cy="23" r="20" fill="none" stroke="#1E2640" stroke-width="3.5"/><circle cx="23" cy="23" r="20" fill="none" stroke="${colour}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${(C * frac).toFixed(2)} ${C}" transform="rotate(-90 23 23)"/></svg>`;
}

export function motifSvg(paths) {
  return `<svg class="motif" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${paths}</svg>`;
}

/** Touch coach: a finger dot at the start, a dashed path, an arrowhead (or a hold ring). */
export function gesture(points, opts = {}) {
  const { colour = "#EEF2FF", hold = false, w = 4 } = opts;
  const d = points.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
  const smooth = opts.curve ? opts.curve : d;
  const [sx, sy] = points[0];
  const [ex, ey] = points[points.length - 1];
  const [px, py] = points[points.length - 2] || points[0];
  const ang = Math.atan2(ey - py, ex - px);
  const ah = (a) => `${ex + Math.cos(a) * 14} ${ey + Math.sin(a) * 14}`;
  const head = hold
    ? ""
    : `<path d="M${ah(ang + Math.PI - 0.5)} L${ex} ${ey} L${ah(ang + Math.PI + 0.5)}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg class="gesture" style="left:0;top:0" width="1" height="1">
    <path d="${smooth}" fill="none" stroke="rgba(6,8,15,0.6)" stroke-width="${w + 4}" stroke-linecap="round" stroke-dasharray="2 10"/>
    <path d="${smooth}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="2 10"/>
    ${head}
    <circle cx="${sx}" cy="${sy}" r="22" fill="rgba(238,242,255,0.16)" stroke="${colour}" stroke-width="2.5"/>
    <circle cx="${sx}" cy="${sy}" r="9" fill="${colour}"/>
    ${hold ? `<circle cx="${sx}" cy="${sy}" r="32" fill="none" stroke="${colour}" stroke-width="2" stroke-dasharray="6 6" opacity="0.8"/>` : ""}
  </svg>`;
}

export function pill(html, cls = "") {
  return `<span class="pill ${cls}">${html}</span>`;
}

/* --------------------------------------------------------------------------------------------- */

export async function run(game, params) {
  const W = params.w;
  const H = params.h;
  const frame = params.frame;
  const t = params.t ?? 0;
  const fam = FAMILY[game.family];
  document.documentElement.style.setProperty("--fam", fam);
  const app = document.getElementById("app");
  app.style.width = `${W}px`;
  app.style.height = `${H}px`;
  await document.fonts.load("800 20px Archivo");
  await document.fonts.load("600 13px Archivo");
  await document.fonts.load("italic 900 40px Archivo");

  const isReveal = frame === "reveal";
  const tall = H >= 800;
  const puzzle = game.kind === "puzzle";
  const ctlH = isReveal ? 0 : game.controlsHeight(frame, H, W);
  const hdrH = isReveal ? (tall ? 56 : 52) : 52;
  const stripH = isReveal ? (tall ? 76 : 62) : 0;
  const actsH = isReveal ? (tall ? 62 : 52) : 0;
  const worldTop = hdrH + stripH + (isReveal ? 3 : 0);
  const worldH = H - worldTop - (isReveal ? 0 : ctlH);

  if (puzzle) {
    app.style.background = `linear-gradient(180deg, #06080F 0%, #0a0d18 30%, ${game.foot} 100%)`;
  } else {
    app.style.background = "#06080F";
  }

  const canvas = document.createElement("canvas");
  canvas.className = "world";
  canvas.style.top = `${worldTop}px`;
  app.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: puzzle,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(params.dpr || 1);
  renderer.setSize(W, worldH);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = game.exposure ?? 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (puzzle) renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = game.envIntensity ?? 0.6;
  const camera = new THREE.PerspectiveCamera(45, W / worldH, 0.05, 4000);

  const ctx = {
    THREE,
    scene,
    camera,
    renderer,
    W,
    H: worldH,
    screenH: H,
    tall,
    frame,
    t,
    rng,
    level: { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" }[frame] || "Normal",
    project(v) {
      const p = v.clone().project(camera);
      return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * worldH };
    },
  };

  const world = await game.setup(ctx);
  ctx.world = world;
  window.__ctx = ctx;
  window.__game = game;
  window.__draw = async (tt) => {
    ctx.t = tt;
    for (const l of app.querySelectorAll(".layer")) l.remove();
    await paint(tt);
  };
  await paint(t);
  window.__layout = { hdrH, stripH, ctlH, worldTop, worldH, actsH, W, H, frame, game: game.id };
  window.__ready = true;

  async function paint(t) {
    const out = (await game.pose(ctx, world, frame, t)) || {};
    camera.aspect = W / worldH;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    // ---- chrome ----
    const layer = (top, height, html, z = 5) => {
      const d = document.createElement("div");
      d.className = "layer";
      d.style.top = `${top}px`;
      d.style.height = `${height}px`;
      d.style.zIndex = z;
      d.innerHTML = html;
      app.appendChild(d);
      return d;
    };

    const motif = motifSvg(game.motif);
    if (!isReveal) {
      const hd = out.header || {};
      const secs = hd.seconds;
      const ringInner =
        secs !== undefined && secs <= 10 ? `<div class="digits">${secs}</div>` : motif;
      const scoreHtml =
        hd.figure !== undefined
          ? `<div class="score" style="color:var(--jz-text)">${hd.figure}</div>`
          : `<div class="score">${hd.score ?? 0}</div>`;
      const sub = hd.sub ? `<div class="sub">${hd.sub}</div>` : "";
      layer(
        0,
        52,
        `<div class="hdr" data-region="header"><div class="ring">${timerRing(hd.frac ?? 0.9, secs)}${ringInner}</div><div class="titles"><div class="name">${game.name}</div>${sub}</div>${scoreHtml}<div class="div"></div><div class="menu" data-control><i></i></div></div>`,
        10,
      );
      // world-area overlays (positioned in world coordinates)
      const wl = layer(worldTop, worldH, out.world || "", 5);
      wl.dataset.region = "world";
      if (out.edge) layer(worldTop, worldH, `<div class="edge ${out.edge}"></div>`, 4);
      if (puzzle) {
        layer(52, 34, `<div class="goal" style="top:0">${game.goal}</div>`, 8);
        if (out.figure) layer(86, 72, `<div class="figure" style="top:0">${out.figure}</div>`, 8);
      }
      const c = layer(
        H - ctlH,
        ctlH,
        `<div class="ctl" style="height:${ctlH}px" data-region="controls">${out.controls || ""}</div>`,
        6,
      );
      c.style.pointerEvents = "none";
    } else {
      const rv = out.reveal || {};
      const right = rv.right || `<span class="star">★</span> Star earned`;
      layer(
        0,
        hdrH,
        `<div class="hdr ${tall ? "tall" : ""}" data-region="header"><div class="ring">${timerRing(1)}${motif}</div><div class="titles"><div class="name">${game.name}</div><div class="sub">${rv.sub || "Practice, Normal"}</div></div><div class="meta">${right}</div><div class="div"></div><div class="menu" data-control><i></i></div></div>`,
        10,
      );
      const score = rv.score;
      const full = score >= 200;
      const scoreCol = score >= 100 ? "var(--jz-cyan)" : "#FF7A6B";
      layer(hdrH, stripH, stripHtml(score, rv, stripH), 9);
      layer(
        hdrH + stripH,
        3,
        `<div class="prog" style="width:${(Math.min(score, 200) / 200) * 100}%;background:${full ? "var(--jz-gold)" : scoreCol}"></div><div class="prog" style="left:${(Math.min(score, 200) / 200) * 100}%;width:${100 - (Math.min(score, 200) / 200) * 100}%;background:#1E2640"></div>`,
        9,
      );
      layer(worldTop, worldH, out.world || "", 5);
      layer(
        H - actsH - 8,
        actsH + 8,
        `<div class="acts" style="height:${actsH + 8}px"><div class="btn" data-control>Back</div><div class="btn" data-control><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20 L14 10 M10 4 L20 14 M14 4 L20 4 L20 10"/></svg>Challenge</div><div class="btn gold" data-control>Play again ↻</div></div>`,
        9,
      );
    }
  }
}

/** The reveal's score strip (#745 option B). Round 2: "/ 200" sits under the number, so the longest tier word
 * ("Supercharged") fits at 375 px beside a full-size Breakdown (15 px, 12 px padding). Shared with strip-proof.html. */
export function tierFor(score) {
  return score >= 200
    ? "Lightning"
    : score >= 190
      ? "Overload"
      : score >= 175
        ? "Supercharged"
        : score >= 150
          ? "Charged"
          : null;
}
export function stripHtml(score, rv, stripH) {
  const full = score >= 200;
  const scoreCol = score >= 100 ? "var(--jz-cyan)" : "#FF7A6B";
  const tier = tierFor(score);
  const big = full
    ? `<div class="plate"><svg width="22" height="28" viewBox="0 0 22 28"><path d="M13 0 L2 16 H10 L8 28 L20 10 H12 Z" fill="#06080F"/></svg>200</div>`
    : `<div class="numstack"><div class="num" style="color:${scoreCol}">${score}</div><div class="of">of 200</div></div>`;
  const label = tier
    ? `<b class="tier">${tier}</b><span>${rv.line}</span>`
    : `<b>${rv.outcome}</b><span>${rv.line}</span>`;
  return `<div class="strip" style="height:${stripH}px">${big}<div class="lab">${label}</div><div class="bd" data-control>Breakdown <span style="color:var(--jz-text-3)">›</span></div></div>`;
}

/** Picture-run checks, measured in the page. */
export function measure() {
  const out = { texts: [], controls: [], overflow: [], ellipsis: [] };
  const all = document.querySelectorAll("#app *");
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;
    const own = [...el.childNodes]
      .filter((n) => n.nodeType === 3 && n.textContent.trim())
      .map((n) => n.textContent.trim());
    if (own.length) {
      const fs = parseFloat(cs.fontSize);
      const text = own.join(" ");
      out.texts.push({ text, fs });
      if (/…|\.\.\./.test(text)) out.ellipsis.push(text);
      if (cs.textOverflow === "ellipsis") out.ellipsis.push(`text-overflow on: ${text}`);
      const r = el.getBoundingClientRect();
      if (el.scrollWidth > el.clientWidth + 1 && cs.overflow !== "visible") out.overflow.push(text);
      // the text's own width, so visible overflow and collisions are caught too
      for (const n of el.childNodes) {
        if (n.nodeType !== 3 || !n.textContent.trim()) continue;
        const rg = document.createRange();
        rg.selectNodeContents(n);
        const tr = rg.getBoundingClientRect();
        if (cs.display !== "inline" && tr.right > r.right + 1)
          out.overflow.push(`spills its box: ${text}`);
        const bd = document.querySelector(".strip .bd");
        if (bd && el.closest(".strip .lab")) {
          const br = bd.getBoundingClientRect();
          if (tr.right > br.left - 2 && tr.bottom > br.top && tr.top < br.bottom)
            out.overflow.push(`runs into Breakdown: ${text}`);
        }
      }
      if (r.right > window.__layout.W + 0.5 || r.left < -0.5)
        out.overflow.push(`off screen: ${text}`);
    }
    if (el.hasAttribute("data-control") || el.classList.contains("btn")) {
      const r = el.getBoundingClientRect();
      out.controls.push({ w: r.width, h: r.height, text: el.textContent.trim().slice(0, 30) });
    }
  }
  const canvas = document.querySelector("canvas.world");
  const r = canvas.getBoundingClientRect();
  out.canvas = { top: r.top, height: r.height, width: r.width };
  return out;
}
