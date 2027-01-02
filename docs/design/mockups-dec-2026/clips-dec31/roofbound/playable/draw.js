// Roofbound, playable prototype, drawn flat: one picture-wide shader for the six surfaces, and painted pieces laid over it. No 3D models, no camera that turns.
// The trick of the straight view: every surface runs to one point in the middle, so a lane is a wedge that never moves.
import { DEADLY, RULES, ahead, glowOf, spanAt } from "./sim.js";
export const W = 390, TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n, k = 0) => { let x = (Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0; x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0; return ((x ^ (x >>> 15)) >>> 0) / 4294967296; };

/* ---- the hall, three a side: a point at the foot, floor, wall and roof each side. Corners go round clockwise from the middle; lane i lies between corner i and i + 1.
   `sized` squeezes it into a shorter phone. */
const BASE = [[0, 286], [-186, 186], [-186, -178], [0, -276], [186, -178], [186, 186]];
export function sized(H) { const fy = clamp(H / 792, 0.62, 1.12); return { H, fy, cx: 195, cy: H * 0.505, corners: BASE.map(([x, y]) => [x, y * fy]), shade: [1, 0.8, 0.62, 0.62, 0.8, 1] }; }
/** The surface under a finger: the wedge it is in, right to the edge of the screen. */
export function laneAt(way, L, x, y) { const px = x - way.cx, py = y - way.cy; let best = 0, rho = -9; L.forEach((l, i) => { const q = (px * l.n[0] + py * l.n[1]) / l.h; if (q > rho) { rho = q; best = i; } }); return best; }
const D = 6.5, POW = 0.8, HALF = 2.3; // depth scale in metres; how gently the distance shrinks (1 is a true lens: this holds the far gates larger); half a lane's width in metres
export const sOf = (z) => Math.pow(D / (D + Math.max(-6.2, z)), POW), zOf = (s) => D / Math.pow(s, 1 / POW) - D;
export function shape(way) {
  const c = way.corners, lanes = [];
  for (let i = 0; i < 6; i++) { const a = c[i], b = c[(i + 1) % 6], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ex = b[0] - a[0], ey = b[1] - a[1], len = Math.hypot(ex, ey); let n = [ey / len, -ex / len]; let h = mid[0] * n[0] + mid[1] * n[1]; if (h < 0) { n = [-n[0], -n[1]]; h = -h; } lanes.push({ a, b, mid, e: [ex / len, ey / len], len, n, h, up: Math.atan2(-n[0], n[1]) }); } // up: how far he is turned when he stands on it (0 is upright)
  for (const l of lanes) l.up = Math.atan2(-l.n[0], l.n[1]);
  return lanes;
}

const FRAG = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; uniform vec2 uR, uC; uniform float uK, uZ, uT, uHeat, uSea, uBurn; uniform vec3 uL[6]; uniform vec3 uE[6]; uniform float uShade[6], uOff[6]; uniform sampler2D uLane, tRock, tCry, tRough, tLava, tWall;
const float D = ${D.toFixed(1)}, P = ${POW.toFixed(2)}; const int SPAN = 256;
float sOf(float z) { return pow(D / (D + max(z, -6.2)), P); } float zOf(float s) { return D / pow(s, 1.0 / P) - D; }
vec4 lane(int l, float z) { return texelFetch(uLane, ivec2(clamp(int((z + 6.0) * 2.0), 0, SPAN - 1), l), 0); } // height, kind, heat, brightness
vec3 melt(vec2 u, float t) { float a = texture(tLava, u * vec2(.8, .5) + vec2(.0, t * .05)).r, b = texture(tLava, u * vec2(.5, .33) + vec2(t * .03, -t * .02) + .4).r, n = texture(tLava, u * .21 + t * .01).g; float v = clamp(a * .55 + b * .6 + (n - .5) * .9, 0., 1.); return mix(mix(vec3(.62,.05,.0), vec3(1.,.30,.02), smoothstep(.05,.42,v)), mix(vec3(1.,.62,.10), vec3(1.,.95,.62), smoothstep(.72,1.,v)), smoothstep(.36,.74,v)); }
void main() {
  vec2 p = (vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) / uK) - uC; float hz = smoothstep(150., 20., length(p));
  p += hz * vec2(sin(p.y * .22 + uT * 7.), cos(p.x * .19 + uT * 6.)) * .9; // heat haze, only where it is far
  int L = 0; float rho = -9.; for (int i = 0; i < 6; i++) { float r = dot(p, uL[i].xy) / uL[i].z; if (r > rho) { rho = r; L = i; } }
  rho = max(rho, .0005); float s0 = min(3.5, max(rho / .86, uSea > 0. ? p.y / uSea : 0.)), k = .960, s = s0, zp = zOf(s0), z = zp; vec4 q = lane(L, z), qp = q; bool front = false, sea = false, hit = false; float yp = p.y / s0 - texelFetch(uLane, ivec2(clamp(int((zp + 6.) * 2.), 0, SPAN - 1), 6), 0).r;
  for (int i = 0; i < 126; i++) {
    float lv = texelFetch(uLane, ivec2(clamp(int((z + 6.) * 2.), 0, SPAN - 1), 6), 0).r, y = p.y / s - lv;
    if (uSea > 0. && y > 0.) { sea = true; hit = true; if (i > 0) z = mix(zp, z, clamp(yp / (yp - y), 0., 1.)); break; }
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
    if (q.b > 1.5) { float st = .5 + .5 * sin(w.y * 5.5 + uT * 16.); c = mix(c, mix(vec3(1.,.70,.12), vec3(1.,.97,.75), q.b - 2.), (.42 + .3 * st) * (.55 + .45 * smoothstep(.1, .95, abs(u)))); glow += vec3(.35,.22,.05); } // the take-off strip: leave from here
    else if (q.b < 0.) { c = mix(c, c * vec3(.45,.7,.9) + vec3(.03,.42,.85), -q.b * (.55 + .45 * smoothstep(.2,1.,abs(u)))); } // a wall he can break
    else c = mix(c, c * vec3(.55,.30,.30) + vec3(.92,.09,.02), q.b * (.62 + .38 * smoothstep(.2,1.,abs(u)))); // a danger's glow runs out along its lane
  }
  // the ribs of the hall: carved arches, one every 26 m
  float r0 = ceil((uZ - 5.) / 26.) * 26. - uZ; for (int i = 0; i < 6; i++) { float zr = r0 + float(i) * 26.; if (zr > z) break; float a = sOf(zr); if (rho > a * .945 && rho < a * 1.02) { float f = (a - rho) / (a * .055); vec4 t = texture(tWall, vec2(w.x * .3 + float(i), f * .2 + .03)); vec3 rc = t.rgb * 1.7 * sh + vec3(1.,.4,.08) * (smoothstep(.35, .0, 1. - f) * .7 + t.a * .3); float fr = 1. - exp(-max(zr, 0.) / 46.); if (!(kind == 6 && lane(L, zr).r < .9)) { c = rc; far = fr; glow = vec3(0.); } break; } }
  vec3 hot = mix(vec3(1.,.36,.06), vec3(1.,.80,.36), smoothstep(110., 4., length(p))); c = mix(c, hot, far * .80 * (kind == 1 && !sea ? .72 : 1.)); c += glow;
  float vg = smoothstep(1.0, 2.5, rho); c *= 1. - .62 * vg; c += vec3(1.,.55,.2) * exp(-length(p) / 34.) * .75;
  c = mix(c, c * vec3(.86,1.02,1.18), uHeat * .25); c = mix(c, c * vec3(.62,.92,1.25) + vec3(.0,.05,.14) * smoothstep(.5, 2.2, rho), uBurn * .7);
  o = vec4(pow(clamp(c, 0., 1.), vec3(.94)), 1.);
}`;

export async function stage(base, H, ss, gs) {
  let got = 0; const img = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("could not load " + s)); i.src = base + s; });
  const way = sized(H), L = shape(way), names = ["rock", "crystal", "rough", "lava", "wall"], [sheet, ...tex] = await Promise.all(["captain.webp", ...names.map((n) => `${n}.jpg`)].map(img)), map = await (await fetch(base + "captain.json")).json(), pose = {}; void got;
  map.names.forEach((n, i) => (pose[n] = [(i % map.cols) * map.size, Math.floor(i / map.cols) * map.size])); const CS = map.size;
  // Each picture is one opaque file, colours above and the glow map below, so no browser can lose colour under a see-through part.
  const unpack = (i) => { const n = i.width, c = document.createElement("canvas"); c.width = n; c.height = n * 2; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, n, n * 2).data, o = new Uint8Array(n * n * 4); for (let k = 0; k < o.length; k += 4) { o[k] = d[k]; o[k + 1] = d[k + 1]; o[k + 2] = d[k + 2]; o[k + 3] = d[k + o.length]; } return [n, o]; };
  const gc = document.createElement("canvas"), gl = gc.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" }); if (!gl) throw new Error("this browser has no WebGL 2"); const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }")); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const U = (n) => gl.getUniformLocation(pr, n);
  names.forEach((n, i) => { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); { const [n, px] = unpack(tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); } gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.uniform1i(U(["tRock", "tCry", "tRough", "tLava", "tWall"][i]), i + 1); });
  const lt = gl.createTexture(), data = new Float32Array(256 * 7 * 4); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.uniform1i(U("uLane"), 0);
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), UN = Object.fromEntries(["uC", "uZ", "uT", "uHeat", "uSea", "uBurn", "uK", "uR"].map((n) => [n, U(n)]));
  gl.uniform3fv(U("uL"), L.flatMap((l) => [...l.n, l.h])); gl.uniform3fv(U("uE"), L.flatMap((l) => [...l.e, l.len / 2])); gl.uniform1fv(U("uShade"), way.shade); gl.uniform1fv(U("uOff"), L.map((l) => l.mid[0] * l.e[0] + l.mid[1] * l.e[1]));
  cv.width = Math.round(W * ss); cv.height = Math.round(H * ss);
  /** How finely the cave is painted: the page lowers it if the phone is slow. */
  function fine(k) { gs = k; gc.width = Math.round(W * k); gc.height = Math.round(H * k); gl.viewport(0, 0, gc.width, gc.height); gl.uniform2f(UN.uR, gc.width, gc.height); gl.uniform1f(UN.uK, k); }
  fine(gs);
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
  const beam = paint(520, 200, (x, w, h) => { // a low bar: an iron beam on two posts, light under it, arrows pointing down
    const y0 = 34, y1 = 104; const under = x.createLinearGradient(0, y1, 0, h); under.addColorStop(0, "rgba(255,240,150,.0)"); under.addColorStop(1, "rgba(255,240,150,.62)"); x.fillStyle = under; x.fillRect(26, y1, w - 52, h - y1);
    for (const px of [4, w - 34]) { const q = x.createLinearGradient(px, 0, px + 30, 0); q.addColorStop(0, "#5a4048"); q.addColorStop(1, "#1d1015"); x.fillStyle = q; x.fillRect(px, y0 - 14, 30, h - y0 + 14); }
    x.save(); x.shadowColor = "#ffd23a"; x.shadowBlur = 20; const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, "#5c454c"); q.addColorStop(0.5, "#2b1a20"); q.addColorStop(1, "#140a0d"); x.fillStyle = q; x.beginPath(); x.roundRect(6, y0, w - 12, y1 - y0, 10); x.fill(); x.restore();
    x.strokeStyle = "#ffd84a"; x.lineWidth = 7; x.beginPath(); x.roundRect(6, y0, w - 12, y1 - y0, 10); x.stroke(); x.fillStyle = "#ffd84a"; for (let i = 0; i < 5; i++) { const cx = 70 + i * 95; x.beginPath(); x.moveTo(cx - 25, y0 + 16); x.lineTo(cx, y0 + 38); x.lineTo(cx + 25, y0 + 16); x.lineTo(cx + 25, y0 + 32); x.lineTo(cx, y0 + 56); x.lineTo(cx - 25, y0 + 32); x.fill(); } });
  const slab = [0, 1].map((hot) => paint(520, 360, (x, w, h) => { // a rock wall right across a surface, cracked with crystal: blue breaks it
    x.fillStyle = "#23141a"; x.fillRect(4, 8, w - 8, h - 8); const rows = 5, rh = (h - 12) / rows; for (let j = 0; j < rows; j++) { const n = 4, off = j % 2 ? -0.5 : 0; for (let i = 0; i <= n; i++) { const x0 = Math.max(6, (i + off + (hash(j * 7 + i, 41) - 0.5) * 0.24) * (w / n)), x1 = Math.min(w - 6, (i + 1 + off + (hash(j * 7 + i + 1, 41) - 0.5) * 0.24) * (w / n)), y = 10 + j * rh; if (x1 - x0 < 12) continue; const l = 58 + hash(j, i + 30) * 34 + (rows - j) * 5, q = x.createLinearGradient(0, y, 0, y + rh); q.addColorStop(0, `rgb(${l * 1.35},${l * 1.02},${l * 0.98})`); q.addColorStop(1, `rgb(${l * 0.72},${l * 0.5},${l * 0.5})`); x.fillStyle = q; x.beginPath(); x.roundRect(x0 + 3, y + 3, x1 - x0 - 6, rh - 6, 14); x.fill(); x.fillStyle = "rgba(255,220,190,.16)"; x.fillRect(x0 + 12, y + 6, x1 - x0 - 24, 5); } }
    x.save(); x.strokeStyle = hot ? "#e8fdff" : "#5fd4ff"; x.shadowColor = "#28b8ff"; x.shadowBlur = hot ? 46 : 22; x.lineWidth = hot ? 17 : 9; x.lineJoin = x.lineCap = "round"; for (const P of [[[260, 178], [206, 120], [214, 66], [160, 18]], [[260, 178], [330, 142], [356, 84], [420, 34]], [[260, 178], [190, 226], [120, 236], [66, 316]], [[260, 178], [312, 244], [390, 258], [448, 334]], [[260, 178], [262, 262], [240, 344]]]) { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); if (hot) x.stroke(); } x.restore(); }));
  const glowSprite = (r, gg, b) => paint(128, 128, (x) => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, `rgba(${r},${gg},${b},${(1 - i / 10) ** 2})`); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const G = { fire: glowSprite(255, 120, 24), white: glowSprite(255, 246, 220), ice: glowSprite(90, 220, 255), smoke: glowSprite(190, 120, 90), red: glowSprite(255, 40, 16), dark: glowSprite(12, 3, 4) };
  const glow = (k, x, y, r, a, op = "lighter") => { if (a <= 0.004 || r < 0.5) return; g.save(); g.globalCompositeOperation = op; g.globalAlpha = Math.min(1, a); g.drawImage(G[k], x - r, y - r, r * 2, r * 2); g.restore(); };

  /** Where a point stands: lane, metres ahead, across (-1 to 1) and up off the surface (px at his depth). */
  const at = (l, z, u = 0, up = 0) => { const k = L[l], s = sOf(z); return [(k.mid[0] + k.e[0] * u * k.len / 2 - k.n[0] * up) * s, (k.mid[1] + k.e[1] * u * k.len / 2 - k.n[1] * up) * s, s]; };
  

  function lanes(c, f, t) { // the cave ahead, half a metre a cell
    const z0 = f.z, cells = 256; data.fill(0); for (let l = 0; l < 6; l++) for (let i = 0; i < cells; i++) data[(l * cells + i) * 4] = 1;
    const ready = f.charge >= 1 || f.armed > 0;
    for (const s of c.spans) { if (s.z1 < z0 - 7 || s.z0 > z0 + 122 || f.broken.has(s)) continue; const a = Math.max(0, Math.floor((s.z0 - z0 + 6) * 2)), b = Math.min(cells, Math.ceil((s.z1 - z0 + 6) * 2)), dead = DEADLY.has(s.kind);
      if (s.kind !== "block" && s.kind !== "bar") for (let i = a; i < b; i++) { const o = (s.lane * cells + i) * 4; if (data[o + 1] === 6 || data[o + 1] === 3 || (data[o + 1] === 4 && !dead) || (s.kind === "rough" && data[o + 1] === 1)) continue; if (s.kind === "wall") { data[o] = IN; data[o + 1] = 6; } else if (s.kind !== "boulder") data[o + 1] = s.kind === "lava" ? 0 : s.kind === "wave" ? 4 : KIND[s.kind]; if (s.kind === "crystal") data[o + 3] = glowOf(s, i / 2 - 6 + z0); }
      if (dead && s.kind !== "bar") { const dist = s.z0 - z0; if (s.kind === "boulder" && dist > s.from) continue; const blue = s.kind === "block" && ready, near = smooth(58, 34, dist) * (0.72 + 0.28 * Math.sin(t * 11)); for (let i = Math.max(0, a - 30); i < a; i++) { const o = (s.lane * cells + i) * 4, q = near * Math.pow(1 - (a - i) / 31, 0.8) * 0.9; if (blue) data[o + 2] = -q; else data[o + 2] = Math.max(data[o + 2], q); } } }
    // The take-off strip: the last stride on the surface he is on, as long as he is fast.
    if (f.hold <= 0) { const lane = f.leap ? f.leap.to : f.lane, n = ahead(c, lane, z0, 60, f.broken); if (n && !f.used.has(n) && !(n.kind === "block" && f.armed > 0) && !(n.kind === "boulder" && n.z0 - z0 > n.from)) { const w = RULES.late.window * f.v, b = RULES.late.best * f.v, e = Math.floor((n.z0 - z0 + 6) * 2); for (let i = Math.max(0, Math.floor(e - w * 2)); i < Math.min(cells, e); i++) data[(lane * cells + i) * 4 + 2] = e - i <= b * 2 ? 3 : 2; } }
    // The flood: its level across the hall, in the picture's own height (9999 is dry). It stays well under the eye.
    const foot = Math.max(...way.corners.map((p) => p[1])), low = 122 * way.fy; let sea = 0;
    for (let i = 0; i < cells; i++) { const z = i / 2 - 6 + z0; let y = 9999; for (const p of c.parts) if (p.flood && z > p.flood.a && z < p.flood.b) { sea = low * 0.9; y = lerp(foot + 4, low, smooth(p.flood.a, p.flood.a + 13, z) * (1 - smooth(p.flood.b - 11, p.flood.b, z))) + Math.sin(z * 0.6 + t * 2) * 2.4 + Math.sin(z * 0.23 - t * 3) * 3; } data[(6 * cells + i) * 4] = y; }
    gl.uniform1f(UN.uSea, sea); gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 256, 7, 0, gl.RGBA, gl.FLOAT, data);
  }

  function him(f, t, run, k = 1) { // the Captain where he is now: place, turn and picture
    const C = [0, 0]; let x, y, turn, name, lift = 0, scale = 1; const cyc = Math.floor((((run.beat ?? 0) % 1) + 1) % 1 * 24);
    if (f.hold > 0) { const len = f.holdLen, age = len - f.hold, q = clamp(age / len), l = L[f.lane]; const hop = Math.abs(Math.sin(q * Math.PI * 2.2)) * (1 - q) * 46; x = l.mid[0] - l.n[0] * hop; y = l.mid[1] - l.n[1] * hop; turn = l.up + (q < 0.62 ? (q / 0.62) * TAU * 1.0 : 0); name = q < 0.62 ? ["tumble0", "tumble1", "tumble2", "tumble3"][Math.floor(age * 12) % 4] : q < 0.84 ? "skid" : "land1"; if (q < 0.62) lift = 40; return { x, y, turn, name, lift, tumbling: q < 0.62 }; }
    if (f.leap) { const { from, to, t0, t1, d } = f.leap, e = clamp((f.t - t0) / (t1 - t0)), a = L[from], b = L[to], q = e < 0.5 ? 2 * e * e * 0.55 + e * 0.45 : 1 - (2 * (1 - e) * (1 - e) * 0.55 + (1 - e) * 0.45); let cx, cy;
      if (d === 3) { const dx = b.mid[0] - a.mid[0], dy = b.mid[1] - a.mid[1], n = Math.hypot(dx, dy); let px = -dy / n, py = dx / n; if (py < -0.05 || (Math.abs(py) <= 0.05 && px < 0)) { px = -px; py = -py; } const o = Math.abs(dy) > Math.abs(dx) ? 250 : 215; cx = px * o; cy = py * o * way.fy; } // right across: he swings below or beside the middle, never over it
      else { const pull = d === 1 ? 0.42 : 0.30; cx = (a.mid[0] + b.mid[0]) * pull; cy = (a.mid[1] + b.mid[1]) * pull; }
      x = (1 - q) * (1 - q) * a.mid[0] + 2 * q * (1 - q) * cx + q * q * b.mid[0]; y = (1 - q) * (1 - q) * a.mid[1] + 2 * q * (1 - q) * cy + q * q * b.mid[1]; let da = b.up - a.up; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; turn = a.up + da * smooth(0.05, 0.95, q);
      name = e < 0.16 ? "push" : e > 0.86 ? "land0" : d === 1 ? "tuck0" : ["tuck0", "tuck1", "tuck2", "tuck3"][Math.min(3, Math.floor(((e - 0.16) / 0.7) * 4))]; lift = 26 * Math.sin(Math.PI * e); return { x, y, turn, name, lift, air: true }; }
    const l = L[f.lane], since = f.t - run.landAt; x = l.mid[0]; y = l.mid[1]; turn = l.up; if (f.slide) { const a = f.t - f.slide.t0; return { x, y, turn, name: a < 0.05 ? "duck" : "slide", lift: 0, low: true }; } name = f.t < 0.02 ? "ready" : since < 0.07 ? "land0" : since < 0.14 ? "land1" : `run${cyc}`; return { x, y, turn, name, lift: 0 };
  }
  const SIZE = 196 * Math.min(1, way.fy * 1.08), FOOT = 0.796;
  const put = (n, x, y, w, h) => g.drawImage(sheet, pose[n][0], pose[n][1], CS, CS, x, y, w, h);
  function captain(p, a = 1, s = 1, op) { g.save(); g.globalAlpha = a; if (op) g.globalCompositeOperation = op; g.translate(way.cx + p.x * s, way.cy + p.y * s); g.rotate(p.turn); const k = SIZE * s; if (p.lift > 20 || p.tumbling) put(p.name, -k / 2, -k * 0.5 - 40 * s, k, k); else if (p.name === "slide") put(p.name, -k * 0.56, -k * 0.86, k * 1.12, k * 1.12); else put(p.name, -k / 2, -k * FOOT, k, k); g.restore(); }

  /** One frame. `f` is the run at this tick; `m` remembers what was last drawn (trails, landings, sparks). */
  function draw(c, f, m, o = {}) {
    const t = f.t, fast = smooth(15, 34, f.v), jolt = f.hold > 0 ? Math.max(0, 1 - (f.holdLen - f.hold) / 0.35) : 0, burn = smooth(0, 0.5, f.burn), ready = f.charge >= 1;
    lanes(c, f, t); gl.uniform2f(UN.uC, way.cx, way.cy); gl.uniform1f(UN.uZ, f.z); gl.uniform1f(UN.uT, t % 600); gl.uniform1f(UN.uHeat, fast); gl.uniform1f(UN.uBurn, burn); gl.drawArrays(gl.TRIANGLES, 0, 3);
    g.setTransform(ss, 0, 0, ss, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
    // what stands on the surfaces, farthest first
    const list = []; for (const s of c.spans) { if (s.z1 < f.z - 4.4 || s.z0 > f.z + 118 || f.broken.has(s)) continue; if (s.kind === "bar" || s.kind === "block") { list.push([s.z0 + 0.3, s.kind, s, 0]); continue; } if (s.kind === "spikes" || s.kind === "wall") { const n = Math.max(2, Math.round((s.z1 - s.z0) / (s.kind === "wall" ? 2.4 : 1.35))); for (let i = 0; i < n; i++) list.push([s.z0 + 0.4 + (i * (s.z1 - s.z0 - 0.6)) / (n - 1), "teeth", s, i]); } else if (s.kind === "boulder" && s.z0 - f.z < s.from) list.push([(s.z0 + s.z1) / 2 - 0.6, "rock", s, 0]); }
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
        const bx = way.cx + me.x - Math.sin(me.turn) * -46, by = way.cy + me.y - Math.cos(me.turn) * 46;
        if (f.hold <= 0 && (ready || f.armed > 0 || burn > 0)) { const p = 0.8 + 0.2 * Math.sin(t * 22); glow("ice", bx, by, 104 * p, ready || f.armed > 0 ? 0.95 : 0.55 * burn); glow("ice", bx, by, 58, 0.8); for (let q = 3; q >= 1; q--) if (burn > 0) captain(me, 0.3 * burn * (1 - q / 4.5), 1 + q * 0.1, "lighter"); }
        captain(me, f.hold <= 0 && f.safe > 0 && Math.floor(t * 14) % 2 ? 0.55 : 1);
        if (f.hold <= 0 && f.charge > 0.02) { // the charge: a ring of crystal light that closes round him
          g.save(); g.translate(bx, by); g.rotate(-Math.PI / 2); g.lineCap = "round"; g.lineWidth = 7; g.strokeStyle = "rgba(6,24,44,.55)"; g.beginPath(); g.arc(0, 0, 72, 0, TAU); g.stroke(); g.lineWidth = ready ? 7 : 5; g.strokeStyle = ready ? (Math.floor(t * 16) % 2 ? "#ffffff" : "#7fe9ff") : "#46c8ff"; g.beginPath(); g.arc(0, 0, 72, 0, TAU * f.charge); g.stroke(); g.restore(); if (!ready) glow("white", bx + Math.cos(TAU * f.charge - Math.PI / 2) * 72, by + Math.sin(TAU * f.charge - Math.PI / 2) * 72, 13, 0.9);
          if (ready) for (let q = 0; q < 6; q++) { const k = Math.floor(t * 12) + q * 31, a = hash(k) * TAU, r1 = 60 + hash(k, 1) * 26; g.save(); g.strokeStyle = "#dffaff"; g.lineWidth = 2; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(bx + Math.cos(a) * r1, by + Math.sin(a) * r1); g.lineTo(bx + Math.cos(a + 0.14) * (r1 + 13), by + Math.sin(a + 0.14) * (r1 + 13)); g.lineTo(bx + Math.cos(a + 0.06) * (r1 + 27), by + Math.sin(a + 0.06) * (r1 + 27)); g.stroke(); g.restore(); } }
        if (f.slide && !me.air) for (let q = 0; q < 16; q++) { const l = L[f.lane], ph = (t * (3 + hash(q) * 4) + hash(q, 1)) % 1, side = q % 2 ? 1 : -1, p = at(f.lane, -4.2 * ph, side * (0.16 + 0.5 * ph * hash(q, 2)), 3 + 46 * Math.sin(ph * 3) * hash(q, 3)); void l; glow(q % 3 ? "white" : "fire", way.cx + p[0], way.cy + p[1], 7 * (1 - ph) + 2, 1 - ph); }
        if (!me.air && !f.slide && f.hold <= 0 && f.v > 12) for (let q = 0; q < 7; q++) { const l = L[f.lane], ph = (t * (4 + hash(q) * 3) + hash(q, 1)) % 1, u = (hash(q, 2) - 0.5) * 0.34, p = at(f.lane, -1.8 * ph, u, 3 + 26 * ph * hash(q, 3)); glow(m.ice || burn > 0 ? "ice" : "fire", way.cx + p[0], way.cy + p[1], 3.4 + 2 * fast, (1 - ph) * (0.4 + fast * 0.6)); }
        for (const b of m.bursts) { const age = t - b.t; if (age < 0 || age > 0.5) continue; const l = L[b.lane]; for (let q = 0; q < b.n; q++) { const v = 40 + hash(b.k + q) * 150, a2 = (hash(b.k + q, 1) - 0.5) * 2.4, dx = -l.n[0] * Math.cos(a2) + l.e[0] * Math.sin(a2), dy = -l.n[1] * Math.cos(a2) + l.e[1] * Math.sin(a2), r = v * age * (1 - age * 0.6), out = 1 + age * 1.1; glow(b.c, way.cx + (l.mid[0] + dx * r) * out, way.cy + (l.mid[1] + dy * r) * out, (b.big ? 7 : 4.5) * (1 - age), (1 - age / 0.5) * 0.95); } if (b.big) glow(b.c === "ice" ? "ice" : "white", way.cx + l.mid[0], way.cy + l.mid[1], 120 * (0.4 + age), (1 - age / 0.22) * 0.8); }
        continue;
      }
      const l = L[s.lane], sc = sOf(dz) * (s.kind === "wall" ? IN : 1); if (sc < 0.045 || dz < -4.4) continue; // a slab nearer than this hides what is under its lip
      if (what === "bar" || what === "block") { const near = clamp(1 + dz / 3.4), w = l.len * sc, ok = f.charge >= 1 || f.armed > 0; if (near <= 0) continue; g.save(); g.globalAlpha = (dz < 0 ? near : 1) * smooth(0.045, 0.08, sc); g.translate(way.cx + l.mid[0] * sc, way.cy + l.mid[1] * sc); g.rotate(l.up); const h = (what === "bar" ? 124 : 190) * sc * Math.min(1, way.fy * 1.08); if (what === "block") { g.beginPath(); const tilt = 0.36; g.moveTo(-w / 2, 2); g.lineTo(w / 2, 2); g.lineTo(w / 2 - h * tilt, -h); g.lineTo(-w / 2 + h * tilt, -h); g.closePath(); g.clip(); } g.drawImage(what === "bar" ? beam : slab[ok ? 1 : 0], -w / 2, -h, w, h + 2 * sc); g.restore(); if (what === "block") { const cx = way.cx + (l.mid[0] - l.n[0] * 80) * sc, cy = way.cy + (l.mid[1] - l.n[1] * 80) * sc; glow(ok ? "ice" : "red", cx, cy, 130 * sc * (ok ? 1 + 0.12 * Math.sin(t * 18) : 1), (ok ? 0.85 : 0.28) * near); } continue; }
      let lip = 9; for (const h of holes) if (h !== s && h.lane === s.lane && h.z0 < z) lip = Math.min(lip, sOf(Math.min(h.z1, z) - f.z) * IN);
      if (lip < sc * 0.55) continue;
      const near = dz < 0 ? clamp(1 + dz / 4.2) : 1, gone = what === "teeth" && m.broke.has(s) ? 1 : 0; if (near <= 0) continue;
      g.save(); if (lip < 9) { g.beginPath(); way.corners.forEach((p, j) => (j ? g.lineTo : g.moveTo).call(g, way.cx + p[0] * lip, way.cy + p[1] * lip)); g.clip(); }
      g.translate(way.cx + l.mid[0] * sc, way.cy + l.mid[1] * sc); g.rotate(l.up); const w = l.len * sc * (what === "teeth" ? 0.97 : 0.74);
      if (what === "teeth") { const hgt = (gone ? 26 : 84) * sc * (0.86 + 0.14 * hash(i, s.lane)); g.globalAlpha = near * smooth(0.045, 0.09, sc); if (i % 2) g.scale(-1, 1); g.drawImage(teeth[(i + s.lane) % 4], -w / 2, -hgt, w, hgt + 2 * sc); }
      else { const dist = s.z0 - f.z, fall = clamp((s.from - dist) / 13), q = fall * fall, home = q >= 1, up = (1 - q) * (l.h * 1.55), sz = Math.min(w, 128 * sc), roofy = l.n[1] < -0.3; glow("dark", 0, 0, sz * 0.7, 0.5 * q, "source-over"); g.globalAlpha = near; g.save(); g.translate(0, -(roofy ? -(1 - q) * 60 : up) * sc - sz * 0.32); g.rotate((1 - q) * 3 * (s.lane % 2 ? 1 : -1)); g.drawImage(rock[s.lane % 3], -sz / 2, -sz * 0.43, sz, sz * 0.86); g.restore(); const dust = home ? 1 - clamp((s.from - 13 - dist) / 9) : 0.5; for (let j = 0; j < 4; j++) glow("smoke", (hash(j, s.lane) - 0.5) * sz * 1.5, -hash(j, 9) * sz * 0.4, sz * (home ? 0.75 : 0.4), dust * 0.5, "source-over"); }
      g.restore();
    }
    // embers and the rush of the air
    for (let i = 0; i < 46; i++) { const ph = (hash(i) + t * (0.16 + hash(i, 1) * 0.2 + f.v * 0.013)) % 1, a = hash(i, 2) * TAU + Math.sin(t + i) * 0.1, s = sOf(lerp(60, -4.5, ph)), r = (40 + hash(i, 3) * 190) * s; glow(i % 5 ? "fire" : "white", way.cx + Math.cos(a) * r, way.cy + Math.sin(a) * r * 1.3 - ph * 6, (1 + hash(i, 4) * 2.2) * Math.min(2.2, 0.6 + s), 0.75 * smooth(0, 0.2, ph)); }
    if (fast > 0.02) { g.save(); g.globalCompositeOperation = "lighter"; g.lineCap = "round"; for (let i = 0; i < 40; i++) { const ph = (hash(i, 11) + t * (1.1 + hash(i, 12))) % 1, a = hash(i, 13) * TAU, r0 = lerp(120, 470, ph * ph), len = (14 + 90 * ph) * fast; g.strokeStyle = m.ice ? "rgba(190,240,255,1)" : "rgba(255,214,150,1)"; g.globalAlpha = 0.34 * fast * smooth(0, 0.3, ph) * (1 - smooth(0.85, 1, ph)); g.lineWidth = 0.7 + 1.8 * ph; g.beginPath(); g.moveTo(way.cx + Math.cos(a) * r0, way.cy + Math.sin(a) * r0 * 1.2); g.lineTo(way.cx + Math.cos(a) * (r0 + len), way.cy + Math.sin(a) * (r0 + len) * 1.2); g.stroke(); } g.restore(); }
    for (const q of m.shards) { const age = t - q.t; if (age < 0 || age > 0.8) continue; const e = 1 - Math.pow(1 - age / 0.8, 2), x = q.x + q.dx * e, y = q.y + q.dy * e + 160 * age * age, k = q.s * (1 + age * 2.4); g.save(); g.globalAlpha = 1 - smooth(0.5, 0.8, age); g.translate(way.cx + x, way.cy + y); g.rotate(q.a + age * q.w); g.drawImage(rock[q.k], -k / 2, -k * 0.43, k, k * 0.86); g.restore(); if (q.k === 0) glow("ice", way.cx + x, way.cy + y, k * 0.6, 0.7 * (1 - age / 0.8)); }
    const wash = (rgb, a) => { if (a <= 0.01) return; const q = g.createRadialGradient(195, way.cy, 110, 195, way.cy, 480); q.addColorStop(0, `rgba(${rgb},0)`); q.addColorStop(1, `rgba(${rgb},1)`); g.save(); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); };
    wash("255,20,0", jolt * 0.55); if (m.flash) wash(m.flash.rgb, m.flash.a * clamp(1 - (t - m.flash.t) / m.flash.len));
    if (o.zones) zones(o.zones);
    for (const q of m.taps) { const age = t - q.t; if (age < 0 || age > 0.3) continue; g.save(); g.globalAlpha = 0.6 * (1 - age / 0.3); g.lineWidth = 2; g.strokeStyle = "#fff"; g.beginPath(); g.arc(q.x, q.y, 22 + age * 90, 0, TAU); g.stroke(); g.restore(); }
  }
  function zones(a) { g.save(); g.globalAlpha = a; g.strokeStyle = "#fff"; g.lineWidth = 2; g.setLineDash([7, 6]); g.beginPath(); way.corners.forEach((p) => { g.moveTo(way.cx, way.cy); g.lineTo(way.cx + p[0] * 3, way.cy + p[1] * 3); }); g.stroke(); g.restore(); }
  return { draw, fine, L, cave: gc, over: cv, way, him, at };
}

/** What the picture remembers of a run. `follow` is called once a tick and turns what just happened into bursts, flashes and shards. */
export function memory() { return { trail: [], bursts: [], shards: [], taps: [], broke: new Set(), landAt: -9, beat: 0, ice: false, read: 0, k: 1, flash: null }; }
export function follow(m, f, c, S) {
  const { L } = S; m.beat += (1.15 + f.v * 0.055) / 60; const k = f.leap || f.hold > 0 ? null : spanAt(c, f.lane, f.z); if (!f.leap && f.hold <= 0) m.ice = k?.kind === "crystal";
  const burst = (lane, n, col, big) => m.bursts.push({ t: f.t, lane, n, c: col, big, k: (m.k += 40) }), fresh = f.log.slice(m.read); m.read = f.log.length;
  for (const e of fresh) {
    if (e.what === "land") { m.landAt = f.t; burst(e.lane, 9, m.ice ? "ice" : "fire"); }
    if (e.what === "late") { burst(e.lane, 14 + e.kick * 8, "white", e.kick > 1.2); m.flash = { t: f.t, rgb: "255,205,70", a: 0.2 + e.kick * 0.14, len: 0.28 }; }
    if (e.what === "full") m.flash = { t: f.t, rgb: "60,190,255", a: 0.5, len: 0.4 };
    if (e.what === "dash") { burst(e.lane, 26, "ice", true); m.flash = { t: f.t, rgb: "90,210,255", a: 0.35, len: 0.3 }; }
    if (e.what === "under") burst(e.lane, 12, "white");
    if (e.what === "hit") { burst(e.lane, 26, "fire", true); const s = spanAt(c, e.lane, e.z) ?? spanAt(c, e.lane, e.z - 1); if (s) m.broke.add(s); }
    if (e.what === "smash") { burst(e.lane, 34, "ice", true); m.flash = { t: f.t, rgb: "150,235,255", a: 0.75, len: 0.5 }; const l = L[e.lane]; for (let q = 0; q < 22; q++) { const u = hash(m.k + q) - 0.5, up = 20 + hash(m.k + q, 1) * 130, x = l.mid[0] + l.e[0] * u * l.len - l.n[0] * up, y = l.mid[1] + l.e[1] * u * l.len - l.n[1] * up, v = 150 + hash(m.k + q, 2) * 330, r = Math.hypot(x, y) || 1; m.shards.push({ t: f.t, x, y, dx: (x / r) * v - l.n[0] * 90, dy: (y / r) * v - l.n[1] * 90, s: 16 + hash(m.k + q, 3) * 46, a: q, w: (hash(m.k + q, 4) - 0.5) * 16, k: q % 3 }); } m.k += 40; }
  }
  if (f.leap) { const p = S.him(f, f.t, m); m.trail.push({ t: f.t, x: p.x - Math.sin(p.turn) * -40, y: p.y - Math.cos(p.turn) * 40, ice: f.leap.dash || f.burn > 0 }); }
  for (const a of ["trail", "bursts", "shards"]) if (m[a].length > 90) m[a].splice(0, 40); if (m.taps.length > 8) m.taps.shift();
  return fresh;
}
