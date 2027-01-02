// Roofbound, drawn flat: one picture-wide shader for the six surfaces, and painted pieces laid over it. No 3D models, no camera that turns.
// The trick of the straight view: every surface runs to one point in the middle, so a lane is a wedge that never moves.
import { DEADLY, RULES, glowAt, ring } from "./sim.js";
export const W = 390, H = 844, HEAD = 52, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n, k = 0) => { let x = (Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0; x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0; return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };

/* ---- the two ways up. Corners go round clockwise from the middle of the screen, at the depth he runs at; lane i lies between corner i and i + 1. */
export const WAYS = {
  // B: a point at the foot. Three surfaces on the left, three on the right: floor, wall, roof.
  sides: { cx: 195, cy: 452, corners: [[0, 286], [-186, 186], [-186, -178], [0, -276], [186, -178], [186, 186]], shade: [1, 0.8, 0.62, 0.62, 0.8, 1], floors: [0, 5], taps: [[62, 706], [34, 470], [62, 236], [328, 236], [356, 470], [328, 706]], zones: "sides" },
  // A: a flat floor and a flat roof, two sloping walls each side.
  floor: { cx: 195, cy: 452, corners: [[96, 268], [-96, 268], [-187, 0], [-96, -262], [96, -262], [187, 0]], shade: [1, 0.82, 0.68, 0.58, 0.68, 0.82], floors: [0, 5], taps: [[195, 770], [46, 620], [46, 280], [195, 160], [344, 280], [344, 620]], zones: "spokes" },
};
const D = 6.5, POW = 0.8, HALF = 2.3; // depth scale in metres; how gently the distance shrinks (1 is a true lens: this holds the far gates larger); half a lane's width in metres
export const sOf = (z) => Math.pow(D / (D + Math.max(-6.2, z)), POW), zOf = (s) => D / Math.pow(s, 1 / POW) - D;
export function shape(way) {
  const c = way.corners, lanes = [];
  for (let i = 0; i < 6; i++) { const a = c[i], b = c[(i + 1) % 6], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ex = b[0] - a[0], ey = b[1] - a[1], len = Math.hypot(ex, ey); let n = [ey / len, -ex / len]; let h = mid[0] * n[0] + mid[1] * n[1]; if (h < 0) { n = [-n[0], -n[1]]; h = -h; } lanes.push({ a, b, mid, e: [ex / len, ey / len], len, n, h, up: Math.atan2(-n[0], n[1]) }); } // up: how far he is turned when he stands on it (0 is upright)
  for (const l of lanes) l.up = Math.atan2(-l.n[0], l.n[1]);
  return lanes;
}

const FRAG = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; uniform vec2 uR, uC; uniform float uK, uZ, uT, uHeat, uShake; uniform vec3 uL[6]; uniform vec3 uE[6]; uniform float uShade[6], uOff[6]; uniform sampler2D uLane, tRock, tCry, tRough, tLava, tWall;
const float D = ${D.toFixed(1)}, P = ${POW.toFixed(2)}; const int SPAN = 256;
float sOf(float z) { return pow(D / (D + max(z, -6.2)), P); } float zOf(float s) { return D / pow(s, 1.0 / P) - D; }
vec4 lane(int l, float z) { return texelFetch(uLane, ivec2(clamp(int((z + 6.0) * 2.0), 0, SPAN - 1), l), 0); } // height, kind, heat, brightness
vec3 melt(vec2 u, float t) { float a = texture(tLava, u * vec2(.8, .5) + vec2(.0, t * .05)).r, b = texture(tLava, u * vec2(.5, .33) + vec2(t * .03, -t * .02) + .4).r, n = texture(tLava, u * .21 + t * .01).g; float v = clamp(a * .55 + b * .6 + (n - .5) * .9, 0., 1.); return mix(mix(vec3(.62,.05,.0), vec3(1.,.30,.02), smoothstep(.05,.42,v)), mix(vec3(1.,.62,.10), vec3(1.,.95,.62), smoothstep(.72,1.,v)), smoothstep(.36,.74,v)); }
void main() {
  vec2 p = (vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) / uK) - uC; float hz = smoothstep(150., 20., length(p));
  p += hz * vec2(sin(p.y * .22 + uT * 7.), cos(p.x * .19 + uT * 6.)) * .9; // heat haze, only where it is far
  int L = 0; float rho = -9.; for (int i = 0; i < 6; i++) { float r = dot(p, uL[i].xy) / uL[i].z; if (r > rho) { rho = r; L = i; } }
  rho = max(rho, .0005); float s0 = 3.5, k = .960, s = s0, zp = zOf(s0), z = zp; vec4 q = lane(L, z), qp = q; bool front = false, sea = false, hit = false; float yp = p.y / s0 - texelFetch(uLane, ivec2(0, 6), 0).r;
  for (int i = 0; i < 126; i++) {
    float lv = texelFetch(uLane, ivec2(clamp(int((z + 6.) * 2.), 0, SPAN - 1), 6), 0).r, y = p.y / s - lv;
    if (y > 0.) { sea = true; hit = true; if (i > 0) z = mix(zp, z, clamp(yp / (yp - y), 0., 1.)); break; }
    q = lane(L, z); if (s * q.r <= rho) { hit = true; if (i > 0 && qp.r - q.r > .02) { front = true; for (int j = 0; j < 7; j++) { float m = (zp + z) * .5; if (lane(L, m).r < qp.r - .01) z = m; else zp = m; } } else z = zOf(rho / q.r); break; }
    zp = z; qp = q; yp = y; s *= k; z = zOf(s);
  }
  if (!hit) z = 130.; s = sOf(z); q = lane(L, front ? z + .3 : z); float far = 1. - exp(-max(z, 0.) / 46.);
  vec2 e = uE[L].xy; float half_ = uE[L].z, u = (dot(p, e) / rho - uOff[L]) / half_; // -1 to 1 across the lane
  vec2 w = vec2(u * ${HALF.toFixed(1)}, z + uZ); float sh = uShade[L]; vec3 c, glow = vec3(0.);
  int kind = int(q.g + .5);
  if (sea) { vec2 v = vec2(p.x / s / 60., z + uZ) * vec2(1., .55); c = melt(v, uT) * 1.12; glow = c * .25; }
  else if (front) { float f = (rho - s * q.r) / max(.001, s * (1. - q.r)); vec4 t = texture(tWall, vec2(w.x * .30, f * .42 + .07)); c = t.rgb * 1.5 * sh + vec3(1.,.36,.05) * (t.a * .5 + smoothstep(.35, 0., f) * .55) ; }
  else {
    float edge = smoothstep(.90, 1., abs(u));
    float sg = u > 0. ? .37 : 0., ty = w.y * .42 + sg, jag = .72 + .13 * (abs(fract(ty) - .5) * 2.) * (.4 + .6 * fract(sin(floor(ty) * 12.9 + sg) * 43.7)); float inlay = 1. - smoothstep(jag - .015, jag + .015, abs(u));
    if (kind == 1 && inlay > .5) { vec4 t = texture(tCry, w * vec2(.22, .11)); float b = q.a; vec3 deep = t.rgb * vec3(.42,.62,.95), hot = mix(t.rgb * vec3(.55,1.05,1.12), vec3(.60,1.,1.), .22); c = mix(deep * .8, hot * 1.05, b); c += vec3(.55,.9,1.) * t.a * (.18 + .5 * b); c += vec3(.75,.97,1.) * smoothstep(jag - .10, jag - .02, abs(u)) * (.35 + .75 * b); glow = vec3(.1,.45,.7) * b * .35; edge = 0.; }
    else if (kind == 2) { vec4 t = texture(tRough, w * vec2(.24, .20)); c = t.rgb * sh * 1.02; }
    else if (kind == 4) { c = melt(w * vec2(.5, .45), uT) * 1.1; }
    else if (kind == 6) { vec4 t = texture(tWall, w * vec2(.28, .16)); c = t.rgb * 1.35 * sh + vec3(1.,.34,.05) * t.a * .55; c += vec3(1.,.30,.04) * smoothstep(.93, 1., abs(u)) * .8; edge = 0.; }
    else { vec4 t = texture(tRock, w * vec2(.215, .15)); c = t.rgb * sh * 1.35; c += vec3(1.,.36,.05) * t.a * (.62 + .2 * sin(uT * 2. + w.y)); if (kind == 1) { c = c * .8 + vec3(.10,.42,.66) * smoothstep(jag + .16, jag, abs(u)) * (.35 + .6 * q.b * 0. + .5 * q.a); } if (kind == 3) c = mix(c, vec3(.10,.02,.02), .55); }
    c += vec3(1.,.42,.08) * edge * (.95 + .3 * sin(w.y * .7 + uT * 3.)); // the hot seam between two surfaces
    c = mix(c, c * vec3(.55,.30,.30) + vec3(.92,.09,.02), q.b * (.62 + .38 * smoothstep(.2,1.,abs(u)))); // a danger's glow runs out along its lane
  }
  // the ribs of the hall: carved arches, one every 26 m
  float r0 = ceil((uZ - 5.) / 26.) * 26. - uZ; for (int i = 0; i < 6; i++) { float zr = r0 + float(i) * 26.; if (zr > z) break; float a = sOf(zr); if (rho > a * .945 && rho < a * 1.02) { float f = (a - rho) / (a * .055); vec4 t = texture(tWall, vec2(w.x * .3 + float(i), f * .2 + .03)); vec3 rc = t.rgb * 1.7 * sh + vec3(1.,.4,.08) * (smoothstep(.35, .0, 1. - f) * .7 + t.a * .3); float fr = 1. - exp(-max(zr, 0.) / 46.); if (!(kind == 6 && lane(L, zr).r < .9)) { c = rc; far = fr; glow = vec3(0.); } break; } }
  vec3 hot = mix(vec3(1.,.36,.06), vec3(1.,.80,.36), smoothstep(110., 4., length(p))); c = mix(c, hot, far * .80 * (kind == 1 && !sea ? .72 : 1.)); c += glow;
  float vg = smoothstep(1.0, 2.5, rho); c *= 1. - .62 * vg; c += vec3(1.,.55,.2) * exp(-length(p) / 34.) * .75;
  c = mix(c, c * vec3(.86,1.02,1.18), uHeat * .25);
  o = vec4(pow(clamp(c, 0., 1.), vec3(.94)), 1.);
}`;

export async function stage(way, base = "/", ss = 2) {
  const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("no " + s)); i.src = base + s; });
  const L = shape(way), names = ["rock", "crystal", "rough", "lava", "wall"], tex = await Promise.all(names.map((n) => img(`tex/${n}.png`))), pose = {};
  await Promise.all([...Array.from({ length: 24 }, (_, i) => `run${i}`), "push", "tuck0", "tuck1", "tuck2", "tuck3", "land0", "land1", "tumble0", "tumble1", "tumble2", "tumble3", "skid", "ready"].map(async (n) => (pose[n] = await img(`sprites/${n}.png`))));
  const motif = await img("motif.svg"); await document.fonts.load("800 20px Archivo"); await document.fonts.load("600 14px Archivo");
  const gc = document.createElement("canvas"); gc.width = W * ss; gc.height = (H - HEAD) * ss; const gl = gc.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float"); const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const U = (n) => gl.getUniformLocation(pr, n);
  names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tex[i]); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.uniform1i(U(["tRock", "tCry", "tRough", "tLava", "tWall"][i]), i + 1); });
  const lt = gl.createTexture(), data = new Float32Array(256 * 7 * 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.uniform1i(U("uLane"), 0);
  gl.uniform3fv(U("uL"), L.flatMap((l) => [...l.n, l.h])); gl.uniform3fv(U("uE"), L.flatMap((l) => [...l.e, l.len / 2])); gl.uniform1fv(U("uShade"), way.shade); gl.uniform1fv(U("uOff"), L.map((l) => l.mid[0] * l.e[0] + l.mid[1] * l.e[1])); gl.uniform2f(U("uR"), gc.width, gc.height); gl.uniform1f(U("uK"), ss); gl.viewport(0, 0, gc.width, gc.height);
  const cv = document.createElement("canvas"); cv.width = W * ss; cv.height = H * ss; const g = cv.getContext("2d", { willReadFrequently: false }); g.scale(ss, ss);
  const bl = document.createElement("canvas"); bl.width = W / 2; bl.height = (H - HEAD) / 2; const bg = bl.getContext("2d");
  const KIND = { rock: 0, crystal: 1, rough: 2, spikes: 3, lava: 4, boulder: 0, wall: 6 }, IN = 0.88;

  /* ---- painted pieces ---- */
  const paint = (w, h, fn) => { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(c.getContext("2d"), w, h); return c; };
  const teeth = [0, 1, 2, 3].map((v) => paint(520, 220, (x, w, h) => { // a row of obsidian, black with red-hot edges
    const n = 6, list = []; for (let i = 0; i < n; i++) list.push([((i + 0.5 + (hash(v * 9 + i, 1) - 0.5) * 0.35) / n) * (w - 40) + 20, 0.66 + hash(v * 9 + i, 2) * 0.34, 46 + hash(v * 9 + i, 3) * 16, (hash(v * 9 + i, 4) - 0.5) * 26 - (((i + 0.5) / n) - 0.5) * 190]);
    list.sort((a, b) => b[1] - a[1]); const gr = x.createLinearGradient(0, h, 0, h - 60); gr.addColorStop(0, "rgba(255,90,10,.85)"); gr.addColorStop(1, "rgba(255,60,0,0)");
    for (const [cx, t, b, lean] of list) { const top = h - t * (h - 14), tip = cx + lean, f = tip + (hash(cx | 0) - 0.4) * 12;
      x.save(); x.shadowColor = "#ff4a0a"; x.shadowBlur = 16; x.fillStyle = "#1a0b10"; x.beginPath(); x.moveTo(cx - b, h); x.lineTo(tip, top); x.lineTo(cx + b, h); x.fill(); x.restore();
      x.fillStyle = "#3d2230"; x.beginPath(); x.moveTo(cx - b, h); x.lineTo(tip, top); x.lineTo(f - b * 0.15, h); x.fill(); x.fillStyle = "#120609"; x.beginPath(); x.moveTo(f - b * 0.15, h); x.lineTo(tip, top); x.lineTo(cx + b, h); x.fill();
      const eg = x.createLinearGradient(0, h, 0, top); eg.addColorStop(0, "#ff3a06"); eg.addColorStop(0.6, "#ff7a1a"); eg.addColorStop(1, "#ffe9a8"); x.strokeStyle = eg; x.lineWidth = 5; x.lineJoin = "round"; x.beginPath(); x.moveTo(cx - b, h); x.lineTo(tip, top); x.lineTo(cx + b, h); x.stroke(); x.lineWidth = 2.4; x.globalAlpha = 0.75; x.beginPath(); x.moveTo(f - b * 0.15, h); x.lineTo(tip, top); x.stroke(); x.globalAlpha = 1; }
    x.globalCompositeOperation = "source-atop"; x.fillStyle = gr; x.fillRect(0, 0, w, h); }));
  const rock = [0, 1, 2].map((v) => paint(300, 260, (x, w, h) => { // a boulder: a lump of the roof, hot where it broke
    const N = 9, out = [], mid = []; for (let i = 0; i < N; i++) { const a = (i / N) * TAU + (hash(v * 20 + i, 8) - 0.5) * 0.4; out.push([w / 2 + Math.cos(a) * (100 + hash(v * 20 + i) * 40), h / 2 + 8 + Math.sin(a) * (80 + hash(v * 20 + i, 5) * 34)]); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.5 + hash(v * 20 + i, 9) * 0.8; mid.push([w / 2 - 10 + Math.cos(a) * (40 + hash(v * 20 + i, 10) * 26), h / 2 - 8 + Math.sin(a) * (32 + hash(v * 20 + i, 11) * 20)]); }
    x.save(); x.shadowColor = "#ff5a10"; x.shadowBlur = 20; x.fillStyle = "#2b1a1e"; x.beginPath(); out.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill(); x.restore();
    const near = (p) => mid.reduce((q, m) => (Math.hypot(m[0] - p[0], m[1] - p[1]) < Math.hypot(q[0] - p[0], q[1] - p[1]) ? m : q)), face = (P) => { const cx = P.reduce((q, p) => q + p[0], 0) / P.length - w / 2, cy = P.reduce((q, p) => q + p[1], 0) / P.length - h / 2, l = clamp(0.52 - cy / 190 - cx / 330 + (hash((cx * 3) | 0, (cy * 3) | 0) - 0.5) * 0.16); x.fillStyle = x.strokeStyle = `rgb(${38 + 108 * l},${24 + 74 * l},${28 + 66 * l})`; x.lineWidth = 1.5; x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill(); x.stroke(); };
    out.forEach((p, i) => { const q = out[(i + 1) % N], a = near(p), b = near(q); face([p, q, a]); if (a !== b) face([q, b, a]); }); face(mid);
    x.strokeStyle = "#ff7a1e"; x.lineCap = x.lineJoin = "round"; x.shadowColor = "#ff4a00"; x.shadowBlur = 14; [[out[1], mid[0], mid[1]], [mid[1], out[4]], [mid[2], out[6]], [mid[3], mid[0]]].forEach((P, j) => { x.lineWidth = 6 - j; x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }); x.shadowBlur = 0; x.strokeStyle = "#ffd08a"; x.lineWidth = 1.8; x.beginPath(); x.moveTo(...out[1]); x.lineTo(...mid[0]); x.lineTo(...mid[1]); x.stroke(); }));
  const glowSprite = (r, gg, b) => paint(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, `rgba(${r},${gg},${b},${(1 - i / 10) ** 2})`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const G = { fire: glowSprite(255, 120, 24), white: glowSprite(255, 246, 220), ice: glowSprite(90, 220, 255), smoke: glowSprite(190, 120, 90), red: glowSprite(255, 40, 16), dark: glowSprite(12, 3, 4) };
  const glow = (k, x, y, r, a, op = "lighter") => { if (a <= 0.004 || r < 0.5) return; g.save(); g.globalCompositeOperation = op; g.globalAlpha = Math.min(1, a); g.drawImage(G[k], x - r, y - r, r * 2, r * 2); g.restore(); };

  /** Where a point stands: lane, metres ahead, across (-1 to 1) and up off the surface (px at his depth). */
  const at = (l, z, u = 0, up = 0) => { const k = L[l], s = sOf(z); return [(k.mid[0] + k.e[0] * u * k.len / 2 - k.n[0] * up) * s, (k.mid[1] + k.e[1] * u * k.len / 2 - k.n[1] * up) * s, s]; };
  const tele = { header: null };

  function lanes(c, z0, t) { // the cave ahead, half a metre a cell
    data.fill(0); const cells = 256; for (let l = 0; l < 6; l++) for (let i = 0; i < cells; i++) data[(l * cells + i) * 4] = 1;
    for (const s of c.spans) { if (s.z1 < z0 - 7 || s.z0 > z0 + 122) continue; const a = Math.max(0, Math.floor((s.z0 - z0 + 6) * 2)), b = Math.min(cells, Math.ceil((s.z1 - z0 + 6) * 2)), dead = DEADLY.has(s.kind);
      for (let i = a; i < b; i++) { const o = (s.lane * cells + i) * 4; if (data[o + 1] === 6 || data[o + 1] === 3 || (data[o + 1] === 4 && !dead)) continue; if (s.kind === "wall") { data[o] = IN; data[o + 1] = 6; } else if (s.kind !== "boulder") data[o + 1] = s.kind === "lava" ? 0 : s.kind === "wave" ? 4 : KIND[s.kind]; if (s.kind === "crystal") data[o + 3] = clamp((i / 2 - 6 + z0 - s.z0) / RULES.vein.grow); }
      if (dead) { const dist = s.z0 - z0; if (s.kind === "boulder" && dist > s.from) continue; const near = smooth(52, 30, dist) * (0.72 + 0.28 * Math.sin(t * 11)); for (let i = Math.max(0, a - 30); i < a; i++) { const o = (s.lane * cells + i) * 4; data[o + 2] = Math.max(data[o + 2], near * Math.pow(1 - (a - i) / 31, 0.8) * 0.9); } } }
    // The flood: its level across the hall, in the picture's own height (9999 is dry). It stays well under the eye, which is in the middle of the hall: any higher and we would be looking from under it.
    const foot = Math.max(...way.corners.map((p) => p[1]));
    for (let i = 0; i < cells; i++) { const z = i / 2 - 6 + z0; let y = 9999; for (const p of c.parts) if (p.flood && z > p.flood.a && z < p.flood.b) y = lerp(foot + 4, 122, smooth(p.flood.a, p.flood.a + 13, z) * (1 - smooth(p.flood.b - 11, p.flood.b, z))) + Math.sin(z * 0.6 + t * 2) * 2.4 + Math.sin(z * 0.23 - t * 3) * 3; data[(6 * cells + i) * 4] = y; }
    gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 7, 0, gl.RGBA, gl.FLOAT, data);
  }

  function him(f, t, run, k = 1) { // the Captain where he is now: place, turn and picture
    const C = [0, 0]; let x, y, turn, name, lift = 0, scale = 1; const cyc = Math.floor((((run.beat ?? 0) % 1) + 1) % 1 * 24);
    if (f.hold > 0) { const age = f.holdAge, len = f.holdLen, q = clamp(age / len), l = L[f.lane]; const hop = Math.abs(Math.sin(q * Math.PI * 2.2)) * (1 - q) * 46; x = l.mid[0] - l.n[0] * hop; y = l.mid[1] - l.n[1] * hop; turn = l.up + (q < 0.62 ? (q / 0.62) * TAU * 1.0 : 0); name = q < 0.62 ? ["tumble0", "tumble1", "tumble2", "tumble3"][Math.floor(age * 12) % 4] : q < 0.84 ? "skid" : "land1"; if (q < 0.62) lift = 40; return { x, y, turn, name, lift, tumbling: q < 0.62 }; }
    if (f.leap) { const { from, to, t0, t1, d } = f.leap, e = clamp((f.t - t0) / (t1 - t0)), a = L[from], b = L[to], q = e < 0.5 ? 2 * e * e * 0.55 + e * 0.45 : 1 - (2 * (1 - e) * (1 - e) * 0.55 + (1 - e) * 0.45); let cx, cy;
      if (d === 3) { const dx = b.mid[0] - a.mid[0], dy = b.mid[1] - a.mid[1], n = Math.hypot(dx, dy); let px = -dy / n, py = dx / n; if (py < -0.05 || (Math.abs(py) <= 0.05 && px < 0)) { px = -px; py = -py; } const o = Math.abs(dy) > Math.abs(dx) ? 250 : 215; cx = px * o; cy = py * o; } // right across: he swings below or beside the middle, never over it
      else { const pull = d === 1 ? 0.42 : 0.30; cx = (a.mid[0] + b.mid[0]) * pull; cy = (a.mid[1] + b.mid[1]) * pull; }
      x = (1 - q) * (1 - q) * a.mid[0] + 2 * q * (1 - q) * cx + q * q * b.mid[0]; y = (1 - q) * (1 - q) * a.mid[1] + 2 * q * (1 - q) * cy + q * q * b.mid[1]; let da = b.up - a.up; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; turn = a.up + da * smooth(0.05, 0.95, q);
      name = e < 0.16 ? "push" : e > 0.86 ? "land0" : d === 1 ? "tuck0" : ["tuck0", "tuck1", "tuck2", "tuck3"][Math.min(3, Math.floor(((e - 0.16) / 0.7) * 4))]; lift = 26 * Math.sin(Math.PI * e); return { x, y, turn, name, lift, air: true }; }
    const l = L[f.lane], since = f.t - run.landAt; x = l.mid[0]; y = l.mid[1]; turn = l.up; name = f.t < 0.02 ? "ready" : since < 0.07 ? "land0" : since < 0.14 ? "land1" : `run${cyc}`; return { x, y, turn, name, lift: 0 };
  }
  const SIZE = 196, FOOT = 0.796;
  function captain(p, a = 1, s = 1, op) { g.save(); g.globalAlpha = a; if (op) g.globalCompositeOperation = op; g.translate(way.cx + p.x * s, way.cy + p.y * s); g.rotate(p.turn); const k = SIZE * s; if (p.lift > 20 || p.tumbling) g.drawImage(pose[p.name], -k / 2, -k * 0.5 - 40 * s, k, k); else g.drawImage(pose[p.name], -k / 2, -k * FOOT, k, k); g.restore(); }

  /** One frame. `f` is the run at this tick; `m` remembers what was last drawn (trails, landings, sparks). */
  function draw(c, f, m, o = {}) {
    const t = f.t, fast = smooth(15, 34, f.v), jolt = f.hold > 0 ? Math.max(0, 1 - f.holdAge / 0.35) : 0, ox = Math.sin(t * 91) * 7 * jolt, oy = Math.cos(t * 77) * 7 * jolt;
    way.cx = 195 + ox; way.cy = 452 + oy;
    lanes(c, f.z, t); gl.uniform2f(U("uC"), way.cx, way.cy - HEAD); gl.uniform1f(U("uZ"), f.z); gl.uniform1f(U("uT"), t); gl.uniform1f(U("uHeat"), fast); gl.drawArrays(gl.TRIANGLES, 0, 3);
    g.setTransform(ss, 0, 0, ss, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.drawImage(gc, 0, HEAD, W, H - HEAD);
    // what stands on the surfaces, farthest first
    const list = []; for (const s of c.spans) { if (s.z1 < f.z - 4.4 || s.z0 > f.z + 118) continue; if (s.kind === "spikes" || s.kind === "wall") { const n = Math.max(2, Math.round((s.z1 - s.z0) / (s.kind === "wall" ? 2.4 : 1.35))); for (let i = 0; i < n; i++) list.push([s.z0 + 0.4 + (i * (s.z1 - s.z0 - 0.6)) / (n - 1), "teeth", s, i]); } else if (s.kind === "boulder" && s.z0 - f.z < s.from) list.push([(s.z0 + s.z1) / 2 - 0.6, "rock", s, 0]); }
    list.push([f.z, "him"]); list.sort((a, b) => b[0] - a[0]);
    const holes = []; for (const s of c.spans) if (s.kind === "wall" && s.z1 > f.z - 5 && s.z0 < f.z + 110) holes.push(s);
    const me = him(f, t, m);
    for (const [z, what, s, i] of list) {
      const dz = z - f.z;
      if (what === "him") {
        // his shadow, his light, his trail
        for (const q of m.trail) { const age = t - q.t; if (age > 0.34 || age < 0) continue; const s2 = 1 + age * 1.5; glow(q.ice ? "ice" : "fire", way.cx + q.x * s2, way.cy + q.y * s2, 15 * (1 - age / 0.34) + 4, 0.55 * (1 - age / 0.34)); }
        if (!me.air) { const l = L[f.lane]; g.save(); g.translate(way.cx + l.mid[0], way.cy + l.mid[1]); g.rotate(l.up); g.scale(1, 0.34); glow("dark", 0, 0, 44, 0.85, "source-over"); g.restore(); }
        if (fast > 0.35 && !me.tumbling) for (let q = 3; q >= 1; q--) captain(me, (fast - 0.35) * 0.20 * (1 - q / 4.5), 1 + q * 0.055 * fast, "lighter");
        glow("dark", way.cx + me.x - Math.sin(me.turn) * -46, way.cy + me.y - Math.cos(me.turn) * 46, 74, 0.42, "source-over");
        captain(me, f.hold <= 0 && f.safe > 0 && Math.floor(t * 14) % 2 ? 0.55 : 1);
        if (!me.air && f.hold <= 0 && f.v > 12) for (let q = 0; q < 7; q++) { const l = L[f.lane], ph = (t * (4 + hash(q) * 3) + hash(q, 1)) % 1, u = (hash(q, 2) - 0.5) * 0.34, p = at(f.lane, -1.8 * ph, u, 3 + 26 * ph * hash(q, 3)); glow(m.ice ? "ice" : "fire", way.cx + p[0], way.cy + p[1], 3.4 + 2 * fast, (1 - ph) * (0.4 + fast * 0.6)); }
        for (const b of m.bursts) { const age = t - b.t; if (age < 0 || age > 0.5) continue; const l = L[b.lane]; for (let q = 0; q < b.n; q++) { const v = 40 + hash(b.k + q) * 150, a2 = (hash(b.k + q, 1) - 0.5) * 2.4, dx = -l.n[0] * Math.cos(a2) + l.e[0] * Math.sin(a2), dy = -l.n[1] * Math.cos(a2) + l.e[1] * Math.sin(a2), r = v * age * (1 - age * 0.6), out = 1 + age * 1.1; glow(b.c, way.cx + (l.mid[0] + dx * r) * out, way.cy + (l.mid[1] + dy * r) * out, (b.big ? 7 : 4.5) * (1 - age), (1 - age / 0.5) * 0.95); } if (b.big) glow("white", way.cx + l.mid[0], way.cy + l.mid[1], 120 * (0.4 + age), (1 - age / 0.22) * 0.8); }
        continue;
      }
      const l = L[s.lane], sc = sOf(dz) * (s.kind === "wall" ? IN : 1); if (sc < 0.045 || dz < -4.4) continue; // a slab nearer than this hides what is under its lip
      let lip = 9; for (const h of holes) if (h !== s && h.lane === s.lane && h.z0 < z) lip = Math.min(lip, sOf(Math.min(h.z1, z) - f.z) * IN);
      if (lip < sc * 0.55) continue;
      const near = dz < 0 ? clamp(1 + dz / 4.2) : 1, gone = what === "teeth" && f.hits && m.broke.has(s) ? 1 : 0; if (near <= 0) continue;
      g.save(); if (lip < 9) { g.beginPath(); way.corners.forEach((p, j) => (j ? g.lineTo : g.moveTo).call(g, way.cx + p[0] * lip, way.cy + p[1] * lip)); g.clip(); }
      g.translate(way.cx + l.mid[0] * sc, way.cy + l.mid[1] * sc); g.rotate(l.up); const w = l.len * sc * (what === "teeth" ? 0.97 : 0.74);
      if (what === "teeth") { const hgt = (gone ? 26 : 84) * sc * (0.86 + 0.14 * hash(i, s.lane)); g.globalAlpha = near * smooth(0.045, 0.09, sc); if (i % 2) g.scale(-1, 1); g.drawImage(teeth[(i + s.lane) % 4], -w / 2, -hgt, w, hgt + 2 * sc); }
      else { const dist = s.z0 - f.z, fall = clamp((s.from - dist) / 13), q = fall * fall, home = q >= 1, up = (1 - q) * (l.h * 1.55), sz = Math.min(w, 128 * sc), roofy = l.n[1] < -0.3; glow("dark", 0, 0, sz * 0.7, 0.5 * q, "source-over"); g.globalAlpha = near; g.save(); g.translate(0, -(roofy ? -(1 - q) * 60 : up) * sc - sz * 0.32); g.rotate((1 - q) * 3 * (s.lane % 2 ? 1 : -1)); g.drawImage(rock[s.lane % 3], -sz / 2, -sz * 0.43, sz, sz * 0.86); g.restore(); const dust = home ? 1 - clamp((s.from - 13 - dist) / 9) : 0.5; for (let j = 0; j < 4; j++) glow("smoke", (hash(j, s.lane) - 0.5) * sz * 1.5, -hash(j, 9) * sz * 0.4, sz * (home ? 0.75 : 0.4), dust * 0.5, "source-over"); }
      g.restore();
    }
    // embers and the rush of the air
    for (let i = 0; i < 46; i++) { const ph = (hash(i) + t * (0.16 + hash(i, 1) * 0.2 + f.v * 0.013)) % 1, a = hash(i, 2) * TAU + Math.sin(t + i) * 0.1, s = sOf(lerp(60, -4.5, ph)), r = (40 + hash(i, 3) * 190) * s; glow(i % 5 ? "fire" : "white", way.cx + Math.cos(a) * r, way.cy + Math.sin(a) * r * 1.3 - ph * 6, (1 + hash(i, 4) * 2.2) * Math.min(2.2, 0.6 + s), 0.75 * smooth(0, 0.2, ph)); }
    if (fast > 0.02) { g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (let i = 0; i < 40; i++) { const ph = (hash(i, 11) + t * (1.1 + hash(i, 12))) % 1, a = hash(i, 13) * TAU, r0 = lerp(120, 470, ph * ph), len = (14 + 90 * ph) * fast; g.strokeStyle = m.ice ? "rgba(190,240,255,1)" : "rgba(255,214,150,1)"; g.globalAlpha = 0.34 * fast * smooth(0, 0.3, ph) * (1 - smooth(0.85, 1, ph)); g.lineWidth = 0.7 + 1.8 * ph; g.beginPath(); g.moveTo(way.cx + Math.cos(a) * r0, way.cy + Math.sin(a) * r0 * 1.2); g.lineTo(way.cx + Math.cos(a) * (r0 + len), way.cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); }
    // a little bloom
    bg.globalCompositeOperation = "source-over"; bg.filter = "brightness(.62) contrast(1.9) blur(5px)"; bg.drawImage(cv, 0, HEAD * ss, W * ss, (H - HEAD) * ss, 0, 0, bl.width, bl.height); g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.34; g.drawImage(bl, 0, HEAD, W, H - HEAD); g.restore();
    if (jolt > 0) { g.save(); g.globalAlpha = jolt * 0.55; const q = g.createRadialGradient(195, 452, 120, 195, 452, 480); q.addColorStop(0, "rgba(255,20,0,0)"); q.addColorStop(1, "rgba(255,20,0,1)"); g.fillStyle = q; g.fillRect(0, HEAD, W, H - HEAD); g.restore(); }
    if (o.zones) zones(o.zones);
    if (o.touch !== false) for (const q of m.taps) { const age = t - q.t; if (age < -0.02 || age > 0.42) continue; const [x, y] = way.taps[q.lane], a = age < 0.09 ? 1 : 1 - (age - 0.09) / 0.33; g.save(); g.globalAlpha = 0.5 * a; g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 21, 0, TAU); g.fill(); g.globalAlpha = 0.85 * a; g.lineWidth = 2; g.strokeStyle = "#fff"; g.beginPath(); g.arc(x, y, 21 + Math.max(0, age) * 60, 0, TAU); g.stroke(); g.restore(); }
    header(f, c, o); return cv;
  }
  function zones(a) { g.save(); g.globalAlpha = a; g.strokeStyle = "#fff"; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); way.corners.forEach((p) => { g.moveTo(195, 452); g.lineTo(195 + p[0] * 3, 452 + p[1] * 3); }); g.stroke(); g.restore(); }
  function header(f, c) { // the app's own header: the timer ring round the motif, the name, the race strip with the flag
    g.fillStyle = "#06080f"; g.fillRect(0, 0, W, HEAD); const left = clamp(1 - f.t / 90), col = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38"][Math.min(3, Math.floor((1 - left) * 4))]; g.lineWidth = 3.4; g.strokeStyle = "#1E2640"; g.beginPath(); g.arc(31, 26, 20.5, 0, TAU); g.stroke(); g.strokeStyle = col; g.lineCap = "round"; g.beginPath(); g.arc(31, 26, 20.5, -Math.PI / 2, -Math.PI / 2 + TAU * left); g.stroke(); g.drawImage(motif, 17, 12, 28, 28);
    g.fillStyle = "#eef2ff"; g.font = "800 20px Archivo"; g.textBaseline = "alphabetic"; g.fillText("Roofbound", 65, 22); g.lineWidth = 2.4; g.strokeStyle = "#1e2a5c"; g.beginPath(); g.moveTo(66, 38); g.lineTo(293, 38); g.stroke(); const x = lerp(68, 291, clamp(f.z / c.length)); g.strokeStyle = "#e2c07a"; g.beginPath(); g.moveTo(66, 38); g.lineTo(x, 38); g.stroke(); g.fillStyle = "#3b62c9"; g.lineWidth = 2; g.beginPath(); g.arc(x, 38, 7.5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = "#eef2ff"; g.fillRect(304, 30, 1.6, 17); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#06080f" : "#eef2ff"; g.fillRect(306 + (i % 3) * 3.2, 30 + Math.floor(i / 3) * 3.2, 3.2, 3.2); } g.fillStyle = "#1e2640"; g.fillRect(341, 13, 1, 26); g.fillStyle = "#8f9bbf"; for (const y of [18, 26, 34]) { g.beginPath(); g.arc(364, y, 1.7, 0, TAU); g.fill(); } }
  return { draw, L, canvas: cv, ctx: g, way, him, at };
}

/** Turns a recorded run into what the picture needs to remember. Call once a tick, in order. */
export function memory() { return { trail: [], bursts: [], taps: [], broke: new Set(), landAt: -9, beat: 0, ice: false, last: null, k: 1 }; }
export function follow(m, f, c, L) {
  const p = m.last, dt = 1 / 60; m.beat += dt * (1.15 + f.v * 0.055);
  const k = f.leap || f.hold > 0 ? "" : c.spans.find((s) => s.lane === f.lane && f.z >= s.z0 && f.z < s.z1)?.kind ?? "rock"; if (k) m.ice = k === "crystal";
  if (f.tap !== null && f.tap !== undefined) m.taps.push({ t: f.t, lane: f.tap });
  if (p?.leap && !f.leap) { m.landAt = f.t; m.bursts.push({ t: f.t, lane: f.lane, n: 9, c: k === "crystal" ? "ice" : "fire", k: (m.k += 40) }); }
  if (f.hold > 0 && !(p?.hold > 0)) { m.holdAt = f.t; m.holdLen = f.hold; m.bursts.push({ t: f.t, lane: f.lane, n: 26, c: "fire", big: true, k: (m.k += 40) }); for (const s of c.spans) if (s.lane === f.lane && f.z >= s.z0 - 1 && f.z < s.z1) m.broke.add(s); }
  f.holdAge = f.t - (m.holdAt ?? 0); f.holdLen = m.holdLen ?? 1; m.last = f;
  return m;
}
export function trail(m, f, p) { if (f.leap) m.trail.push({ t: f.t, x: p.x - Math.sin(p.turn) * -40, y: p.y - Math.cos(p.turn) * 40, ice: true }); if (m.trail.length > 60) m.trail.shift(); }
