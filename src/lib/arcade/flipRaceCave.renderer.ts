/**
 * Roofbound, the lava sprint (flipRev 19): the cave itself, painted flat. One picture-wide shader on a small canvas of its own paints the
 * six surfaces, the lava and the haze, and the stage's 2D canvas takes the result as a picture; nothing here is a model and no camera
 * turns. A device with no WebGL 2 gets the same cave in plain bands (`paintPlain`), to the same places. Display only.
 */
import { batterySaverOn } from "@/lib/battery";
import { arcadeCanvasRatio, arcadeReducedLevel } from "@/lib/fx/lowEnd";
import { actionImage, type ActionArtName } from "./actionArt";
import type { CanvasSize } from "./engine";
import { FR_BAR, FR_BOULDER, FR_CRACKED, FR_CRYSTAL, FR_LAVA, FR_M, FR_SHUT, FR_SPIKES, FR_WAVE, frAhead, type FrCourse } from "./flipRaceCourse";
import { FR_RUN, frGlow, type FrState } from "./flipRace";
import { FR_DEPTH, FR_DUST, FR_POWER, FR_RAISED, FR_WARN, frScale, frWay, type FrWay } from "./flipRaceView";

/** What the painter needs to know of a moment. `z` and `v` in metres; `t` in seconds. */
export interface FrMoment {
  s: FrState;
  c: FrCourse;
  z: number;
  v: number;
  t: number;
  fast: number;
  burn: number;
  /** The way out: metres ahead of him, or null far from it; how far the daylight has come in (0 to 1); how dark it has gone (0 to 1). */
  mouth: number | null;
  day: number;
  dark: number;
  still: boolean;
}

/* ------------------------------------------------ the strip of cave ahead, an eighth of a metre a cell */
const CELLS = 1024,
  PER = 8,
  BEHIND = 6,
  ROWS = 7;
const data = new Float32Array(CELLS * ROWS * 4);
const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const sink = { walls: false, sea: 0 };
/** Each cell: how far in the surface stands, what it is (0 rock, 1 crystal, 2 rough, 3 a bed of danger, 4 a wave, 6 shut), its light (danger 0 to 1, the take-off strip 2 or 3, a rock he can break below 0), how bright its crystal is. */
function strip(m: FrMoment, w: FrWay): typeof sink {
  const { s, c, z, t } = m;
  data.fill(0);
  for (let l = 0; l < 6; l++) for (let i = 0; i < CELLS; i++) data[(l * CELLS + i) * 4] = 1;
  sink.walls = false;
  sink.sea = 0;
  const ready = s.charge >= FR_RUN.charge || s.armed > 0,
    pulse = m.still ? 1 : 0.72 + 0.28 * Math.sin(t * 11),
    cell = (at: number): number => Math.round((at - z + BEHIND) * PER);
  for (const q of c.spans) {
    const z0 = q.z0 / FR_M,
      z1 = q.z1 / FR_M;
    if (z0 > z + 122) break;
    if (z1 < z - 7 || (q.kind !== FR_LAVA && s.broken.includes(q.id))) continue;
    const a = Math.max(0, cell(z0)),
      b = Math.min(CELLS, cell(z1)),
      row = q.lane * CELLS,
      danger = q.kind >= FR_SPIKES;
    if (q.kind === FR_SHUT) sink.walls = true;
    if (q.kind !== FR_CRACKED && q.kind !== FR_BAR && !(q.kind === FR_BOULDER && z0 - z > FR_DUST - 13))
      for (let i = a; i < b; i++) {
        const o = (row + i) * 4,
          had = data[o + 1]!;
        if (had >= 3 && !danger) continue;
        if (had === 6 || (had === 1 && q.kind < FR_CRYSTAL)) continue;
        if (q.kind === FR_SHUT) {
          data[o] = FR_RAISED;
          data[o + 1] = 6;
        } else data[o + 1] = q.kind === FR_CRYSTAL ? 1 : q.kind < FR_CRYSTAL ? 2 : q.kind === FR_WAVE ? 4 : q.kind === FR_LAVA ? 0 : 3;
        if (q.kind === FR_CRYSTAL) data[o + 3] = Math.max(data[o + 3]!, frGlow(q, Math.floor((i / PER - BEHIND + z) * FR_M)) / 1000);
      }
    if (!danger || q.kind === FR_BAR || (q.kind === FR_BOULDER && z0 - z > FR_DUST)) continue;
    const near = smooth(FR_WARN, FR_WARN - 24, z0 - z) * pulse,
      run = 15 * PER;
    for (let i = Math.max(0, a - run); i < a; i++) {
      const o = (row + i) * 4,
        g = near * Math.pow(1 - (a - i) / (run + 1), 0.8) * 0.9;
      if (q.kind === FR_CRACKED && ready) data[o + 2] = -g;
      else data[o + 2] = Math.max(data[o + 2]!, g);
    }
  }
  // The take-off strip: the last stride on the surface he is on. Leave from it and he is kicked on; its brightest end pays the most.
  if (s.hold === 0 && !s.done) {
    const lane = s.to >= 0 ? s.to : s.lane,
      n = frAhead(s.seed, s.level, lane, s.z, 60 * FR_M, s.broken);
    if (n && !(n.kind === FR_CRACKED && ready) && !(n.kind === FR_BOULDER && n.z0 / FR_M - z > FR_DUST)) {
      const e = cell(n.z0 / FR_M),
        far = (FR_RUN.late / 60) * m.v * PER,
        best = (FR_RUN.lateBest / 60) * m.v * PER;
      for (let i = Math.max(0, Math.floor(e - far)); i < Math.min(CELLS, e); i++) data[(lane * CELLS + i) * 4 + 2] = e - i <= best ? 3 : 2;
    }
  }
  // The flood: how high it stands across the hall, in the drawing's own px (9999 is dry). It stays well under the middle.
  const foot = Math.max(...w.corners.map((p) => p[1])),
    low = 122 * w.fy;
  for (const p of c.parts)
    if (p.kind === "flood" && p.z1 / FR_M > z - BEHIND && p.z0 / FR_M < z + 122) sink.sea = low * 0.9;
  // Only flood sections can contribute to a water sample.
  const floods = sink.sea ? c.parts.filter((p) => p.kind === "flood") : [];
  for (let i = 0; i < CELLS; i++) {
    let y = 9999;
    if (sink.sea) {
      const at = i / PER - BEHIND + z;
      for (const p of floods) {
        const a = p.z0 / FR_M + 12,
          b = p.z1 / FR_M;
        if (at > a && at < b) y = foot + 4 + (low - foot - 4) * smooth(a, a + 13, at) * (1 - smooth(b - 11, b, at)) + (m.still ? 0 : Math.sin(at * 0.6 + t * 2) * 2.4 + Math.sin(at * 0.23 - t * 3) * 3);
      }
    }
    data[(6 * CELLS + i) * 4] = y;
  }
  return sink;
}

/* ------------------------------------------------ the shader */
const FRAG = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
uniform vec2 uR, uC; uniform float uK, uZ, uT, uHeat, uSea, uBurn, uMouth, uDay, uDark; uniform int uWalls;
uniform vec3 uL[6]; uniform vec3 uE[6]; uniform float uShade[6], uOff[6]; uniform sampler2D uLane, tRock, tCry, tRough, tLava, tWall;
const float D = ${FR_DEPTH.toFixed(1)}, P = ${FR_POWER.toFixed(2)}, IN = ${FR_RAISED.toFixed(2)};
float sOf(float z) { return pow(D / (D + max(z, -6.2)), P); } float zOf(float s) { return D / pow(max(s, .004), 1. / P) - D; }
vec4 cell(int l, float z) { return texelFetch(uLane, ivec2(clamp(int((z + ${BEHIND}.) * ${PER}. + .5), 0, ${CELLS - 1}), l), 0); }
vec3 melt(vec2 u, float t) { float a = texture(tLava, u * vec2(.8, .5) + vec2(0., t * .05)).r, b = texture(tLava, u * vec2(.5, .33) + vec2(t * .03, -t * .02) + .4).r, n = texture(tLava, u * .21 + t * .01).g; float v = clamp(a * .55 + b * .6 + (n - .5) * .9, 0., 1.); return mix(mix(vec3(.62,.05,.0), vec3(1.,.30,.02), smoothstep(.05,.42,v)), mix(vec3(1.,.62,.10), vec3(1.,.95,.62), smoothstep(.72,1.,v)), smoothstep(.36,.74,v)); }
void main() {
  vec2 p = (vec2(gl_FragCoord.x, uR.y - gl_FragCoord.y) / uK) - uC; float hz = smoothstep(150., 20., length(p));
  p += hz * vec2(sin(p.y * .22 + uT * 7.), cos(p.x * .19 + uT * 6.)) * .9; // heat haze, only where it is far
  int L = 0; float rho = -9.; for (int i = 0; i < 6; i++) { float r = dot(p, uL[i].xy) / uL[i].z; if (r > rho) { rho = r; L = i; } }
  rho = max(rho, .004); float z = zOf(rho); bool front = false, sea = false; float in_ = 1.;
  if (uWalls > 0) { // a shut surface stands in: its top, or the face where it begins
    float a = zOf(rho / IN); if (cell(L, a).r < .95) { z = a; in_ = IN; } else { float from = a, step_ = (min(z, 118.) - a) / 10.; for (int i = 1; i <= 10; i++) { float b = a + step_ * float(i); if (cell(L, b).r < .95) { for (int j = 0; j < 6; j++) { float m = (from + b) * .5; if (cell(L, m).r < .95) b = m; else from = m; } z = b; front = true; break; } from = b; } }
  }
  if (uSea > 0. && p.y > 0.) { // the flood lies level across the hall
    float a = zOf(p.y / uSea), from = a, step_ = (min(z, 118.) - a) / 9.; if (step_ > 0.) for (int i = 0; i <= 9; i++) { float b = a + step_ * float(i); if (p.y / sOf(b) > cell(6, b).r) { for (int j = 0; j < 6; j++) { float m = (from + b) * .5; if (p.y / sOf(m) > cell(6, m).r) b = m; else from = m; } z = b; sea = true; front = false; break; } from = b; }
  }
  float s = sOf(z); vec4 q = cell(L, front ? z + .15 : z); float far = 1. - exp(-max(z, 0.) / 46.);
  float half_ = uE[L].z, u = (dot(p, uE[L].xy) / rho - uOff[L]) / half_; // -1 to 1 across the surface
  vec2 w = vec2(u * 2.3, z + uZ); float sh = uShade[L]; vec3 c, glow = vec3(0.); int kind = int(q.g + .5);
  if (sea) { vec2 v = vec2(p.x / s / 60., z + uZ) * vec2(1., .55); c = melt(v, uT) * 1.12; glow = c * .25; }
  else if (front) { float f = (rho - s * IN) / max(.001, s * (1. - IN)); vec4 t = texture(tWall, vec2(w.x * .30, f * .42 + .07)); c = t.rgb * 1.5 * sh + vec3(1.,.36,.05) * (t.a * .5 + smoothstep(.35, 0., f) * .55); }
  else {
    float edge = smoothstep(.90, 1., abs(u));
    float sg = u > 0. ? .37 : 0., ty = w.y * .42 + sg, jag = .72 + .13 * (abs(fract(ty) - .5) * 2.) * (.4 + .6 * fract(sin(floor(ty) * 12.9 + sg) * 43.7)); float inlay = 1. - smoothstep(jag - .015, jag + .015, abs(u));
    if (kind == 1 && inlay > .5) { vec4 t = texture(tCry, w * vec2(.22, .11)); float b = q.a; vec3 deep = t.rgb * vec3(.42,.62,.95), hot = mix(t.rgb * vec3(.55,1.05,1.12), vec3(.60,1.,1.), .22); c = mix(deep * .8, hot * 1.05, b); c += vec3(.55,.9,1.) * t.a * (.18 + .5 * b); c += vec3(.75,.97,1.) * smoothstep(jag - .10, jag - .02, abs(u)) * (.35 + .75 * b); glow = vec3(.1,.45,.7) * b * .35; edge = 0.; }
    else if (kind == 2) { vec4 t = texture(tRough, w * vec2(.24, .20)); c = t.rgb * sh * 1.02; }
    else if (kind == 4) { c = melt(w * vec2(.5, .45), uT) * 1.1; }
    else if (kind == 6) { vec4 t = texture(tWall, w * vec2(.28, .16)); c = t.rgb * 1.35 * sh + vec3(1.,.34,.05) * t.a * .55; c += vec3(1.,.30,.04) * smoothstep(.93, 1., abs(u)) * .8; edge = 0.; }
    else { vec4 t = texture(tRock, w * vec2(.215, .15)); c = t.rgb * sh * 1.35; c += vec3(1.,.36,.05) * t.a * (.62 + .2 * sin(uT * 2. + w.y)); if (kind == 1) c = c * .8 + vec3(.10,.42,.66) * smoothstep(jag + .16, jag, abs(u)) * (.35 + .5 * q.a); if (kind == 3) c = mix(c, vec3(.10,.02,.02), .55); }
    c += vec3(1.,.42,.08) * edge * (.95 + .3 * sin(w.y * .7 + uT * 3.)); // the hot seam between two surfaces
    if (q.b > 1.5) { float st = .5 + .5 * sin(w.y * 5.5 + uT * 16.); c = mix(c, mix(vec3(1.,.70,.12), vec3(1.,.97,.75), q.b - 2.), (.42 + .3 * st) * (.55 + .45 * smoothstep(.1, .95, abs(u)))); glow += vec3(.35,.22,.05); } // leave from here
    else if (q.b < 0.) c = mix(c, c * vec3(.45,.7,.9) + vec3(.03,.42,.85), -q.b * (.55 + .45 * smoothstep(.2, 1., abs(u)))); // a rock he can break
    else c = mix(c, c * vec3(.55,.30,.30) + vec3(.92,.09,.02), q.b * (.62 + .38 * smoothstep(.2, 1., abs(u)))); // a danger's glow runs out along its surface
  }
  float r0 = ceil((uZ - 5.) / 26.) * 26. - uZ; for (int i = 0; i < 6; i++) { float zr = r0 + float(i) * 26.; if (zr > z) break; float a = sOf(zr); if (rho > a * .945 && rho < a * 1.02) { float f = (a - rho) / (a * .055); vec4 t = texture(tWall, vec2(w.x * .3 + float(i), f * .2 + .03)); vec3 rc = t.rgb * 1.7 * sh + vec3(1.,.4,.08) * (smoothstep(.35, .0, 1. - f) * .7 + t.a * .3); if (!(kind == 6 && cell(L, zr).r < .9)) { c = rc; far = 1. - exp(-max(zr, 0.) / 46.); glow = vec3(0.); } break; } } // the ribs of the hall, one every 26 m
  vec3 hot = mix(vec3(1.,.36,.06), vec3(1.,.80,.36), smoothstep(110., 4., length(p))); c = mix(c, hot, far * .80 * (kind == 1 && !sea ? .72 : 1.)); c += glow;
  c *= 1. - .62 * smoothstep(1., 2.5, rho); c += vec3(1.,.55,.2) * exp(-length(p) / 34.) * .75;
  if (uDay > 0.) { vec3 sky = mix(vec3(1.,.97,.86), vec3(.74,.90,1.), smoothstep(-40., 60., -p.y / max(.05, sOf(uMouth)) * .4)); float out_ = z > uMouth ? 1. : 0.; c = mix(c, sky, out_); c = mix(c, c * .75 + vec3(.95,.86,.62) * .8, (1. - out_) * uDay * (.25 + .75 * exp(-max(0., uMouth - z) / 14.))); }
  c = mix(c, c * vec3(.86,1.02,1.18), uHeat * .25); c = mix(c, c * vec3(.62,.92,1.25) + vec3(.0,.05,.14) * smoothstep(.5, 2.2, rho), uBurn * .42);
  c *= 1. - uDark * .82; c += vec3(.45,.07,.0) * uDark * .35 * smoothstep(0., 300., p.y);
  o = vec4(pow(clamp(c, 0., 1.), vec3(.94)), 1.);
}`;
const PICTURES: readonly ActionArtName[] = ["roofbound/rock", "roofbound/crystal", "roofbound/rough", "roofbound/lava", "roofbound/wall"];
const SHADE = [1, 0.8, 0.62, 0.62, 0.8, 1] as const;

interface Painter {
  canvas: HTMLCanvasElement;
  paint: (m: FrMoment, size: CanvasSize) => HTMLCanvasElement | null;
}
/** Undefined until asked for; null where the device has no WebGL 2 or lost it. One for the whole page: a browser keeps only a few. */
let painter: Painter | null | undefined;
/** Checks only: paint the plain cave as if there were no WebGL 2. */
export const frPlainOnly = { on: false };

function build(): Painter | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas"),
    gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const info = gl.getExtension("WEBGL_debug_renderer_info"),
    software = /swiftshader|llvmpipe|software/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "")),
    aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const shader = (type: number, source: string): WebGLShader | null => {
    const q = gl.createShader(type);
    if (!q) return null;
    gl.shaderSource(q, source);
    gl.compileShader(q);
    return gl.getShaderParameter(q, gl.COMPILE_STATUS) ? q : null;
  };
  const vs = shader(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }"),
    fs = shader(gl.FRAGMENT_SHADER, FRAG),
    program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  canvas.addEventListener("webglcontextlost", () => {
    painter = null;
  });
  const names = new Map<string, WebGLUniformLocation | null>(),
    U = (n: string): WebGLUniformLocation | null => {
      if (!names.has(n)) names.set(n, gl.getUniformLocation(program, n));
      return names.get(n)!;
    };
  ["uLane", "tRock", "tCry", "tRough", "tLava", "tWall"].forEach((n, i) => gl.uniform1i(U(n), i));
  gl.uniform1fv(U("uShade"), SHADE);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, CELLS, ROWS, 0, gl.RGBA, gl.FLOAT, null);
  const ready = PICTURES.map(() => false);
  /** Each picture is colours above and its glow below, in one file with no see-through part, so no browser can lose a colour. */
  const load = (i: number): boolean => {
    if (ready[i]) return true;
    const img = actionImage(PICTURES[i]!);
    if (!img) return false;
    const n = img.naturalWidth,
      c = document.createElement("canvas");
    c.width = n;
    c.height = n * 2;
    const x = c.getContext("2d", { willReadFrequently: true });
    if (!x) return false;
    x.drawImage(img, 0, 0, n, n * 2);
    const d = x.getImageData(0, 0, n, n * 2).data,
      px = new Uint8Array(n * n * 4);
    for (let k = 0; k < px.length; k += 4) {
      px[k] = d[k]!;
      px[k + 1] = d[k + 1]!;
      px[k + 2] = d[k + 2]!;
      px[k + 3] = d[k + px.length]!;
    }
    gl.activeTexture(gl.TEXTURE1 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return (ready[i] = true);
  };
  return {
    canvas,
    paint(m, size) {
      if (gl.isContextLost()) return null;
      // All five or none: the plain cave until then, for the first moment of a first visit.
      let all = true;
      for (let i = 0; i < PICTURES.length; i++) all = load(i) && all;
      if (!all) return null;
      const way = frWay(size),
        // With no graphics chip the cave is painted no bigger on a monitor than on a phone.
        fine = software ? Math.min(0.6, Math.sqrt(110_000 / (size.width * size.height))) : Math.min(batterySaverOn() ? 1 : 1.6, arcadeCanvasRatio()),
        w = Math.round(size.width * fine),
        h = Math.round(size.height * fine);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      const now = strip(m, way),
        L = way.lanes;
      gl.activeTexture(gl.TEXTURE0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, CELLS, ROWS, gl.RGBA, gl.FLOAT, data);
      gl.uniform2f(U("uR"), w, h);
      gl.uniform1f(U("uK"), fine * way.k);
      gl.uniform2f(U("uC"), way.cx / way.k, way.cy / way.k);
      gl.uniform3fv(U("uL"), L.flatMap((l) => [l.n[0], l.n[1], l.h]));
      gl.uniform3fv(U("uE"), L.flatMap((l) => [l.e[0], l.e[1], l.len / 2]));
      gl.uniform1fv(U("uOff"), L.map((l) => l.mid[0] * l.e[0] + l.mid[1] * l.e[1]));
      gl.uniform1f(U("uZ"), m.z);
      gl.uniform1f(U("uT"), m.t % 600);
      gl.uniform1f(U("uHeat"), m.fast);
      gl.uniform1f(U("uBurn"), m.burn);
      gl.uniform1f(U("uSea"), now.sea);
      gl.uniform1i(U("uWalls"), now.walls ? 1 : 0);
      gl.uniform1f(U("uMouth"), m.mouth ?? 999);
      gl.uniform1f(U("uDay"), m.mouth === null ? 0 : Math.max(0.001, m.day));
      gl.uniform1f(U("uDark"), m.dark);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
  };
}

/** The cave, over the whole of `size`. */
export function paintFrCave(ctx: CanvasRenderingContext2D, m: FrMoment, size: CanvasSize): void {
  // At the lowest tier avoid the full-screen fragment pass and its WebGL readback.
  if (arcadeReducedLevel() === 2) return paintPlain(ctx, m, size);
  if (painter === undefined) {
    // A canvas may refuse WebGL by throwing, not only by saying no: the plain cave either way.
    try {
      painter = build();
    } catch {
      painter = null;
    }
  }
  const got = frPlainOnly.on ? null : (painter?.paint(m, size) ?? null);
  if (got) ctx.drawImage(got, 0, 0, size.width, size.height);
  else paintPlain(ctx, m, size);
}

/* ------------------------------------------------ the plain cave */
const COLOURS = { rock: ["#3E2420", "#4A2B25"], crystal: ["#1E6FB4", "#37A7E4"], rough: ["#5B3A2A", "#4C3023"], bed: ["#2A0B08", "#35100B"], wave: ["#FF7A14", "#FF9A2A"], shut: ["#5A3A33", "#4B2F2A"] } as const;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
function paintPlain(ctx: CanvasRenderingContext2D, m: FrMoment, size: CanvasSize): void {
  const w = frWay(size),
    now = strip(m, w);
  ctx.save();
  ctx.fillStyle = "#FFB45A";
  ctx.fillRect(0, 0, size.width, size.height);
  const quad = (l: number, z0: number, z1: number, in0: number, in1: number, colour: string): void => {
    const a = w.corners[l]!,
      b = w.corners[(l + 1) % 6]!,
      s0 = frScale(z0) * w.k * in0,
      s1 = frScale(z1) * w.k * in1;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(w.cx + a[0] * s0, w.cy + a[1] * s0);
    ctx.lineTo(w.cx + b[0] * s0, w.cy + b[1] * s0);
    ctx.lineTo(w.cx + b[0] * s1, w.cy + b[1] * s1);
    ctx.lineTo(w.cx + a[0] * s1, w.cy + a[1] * s1);
    ctx.fill();
  };
  const at = (l: number, z: number, k: number): number => data[(l * CELLS + Math.min(CELLS - 1, Math.max(0, Math.round((z + BEHIND) * PER)))) * 4 + k]!;
  // Bands from far to near, each twice as deep as it is near: about thirty.
  const cuts: number[] = [];
  for (let z = Math.ceil((m.z - 5.9) / 2) * 2 - m.z; z < 112; z += z < 14 ? 2 : z < 40 ? 4 : 8) cuts.push(z);
  for (let j = cuts.length - 1; j >= 0; j--) {
    const z0 = j ? cuts[j]! : -5.9,
      z1 = cuts[j + 1] ?? 112,
      mid = (z0 + z1) / 2,
      far = 1 - Math.exp(-Math.max(0, mid) / 46),
      odd = Math.floor((mid + m.z) / 2) & 1;
    for (let l = 0; l < 6; l++) {
      const kind = at(l, mid, 1),
        lit = at(l, mid, 2),
        up = at(l, mid, 0);
      const pair = kind === 1 ? COLOURS.crystal : kind === 2 ? COLOURS.rough : kind === 3 ? COLOURS.bed : kind === 4 ? COLOURS.wave : kind === 6 ? COLOURS.shut : COLOURS.rock;
      quad(l, z0, z1, up, up, pair[odd]!);
      if (up < 1 && at(l, z0 - 0.5, 0) === 1) quad(l, z0, z0, 1, up, "#7A4B3C");
      const over = lit > 1.5 ? `rgba(255,214,90,${(0.35 + 0.3 * (lit - 2)).toFixed(2)})` : lit < 0 ? `rgba(40,150,255,${(-lit * 0.6).toFixed(2)})` : lit > 0.02 ? `rgba(240,40,10,${(lit * 0.7).toFixed(2)})` : "";
      if (over) quad(l, z0, z1, up, up, over);
      quad(l, z0, z1, up, up, `rgba(255,140,50,${(far * 0.62).toFixed(2)})`);
    }
    if (now.sea) {
      const y0 = at(6, z0, 0),
        y1 = at(6, z1, 0);
      if (y0 < 9000 && y1 < 9000) {
        const a = w.cy + y0 * frScale(z0) * w.k,
          b = w.cy + y1 * frScale(z1) * w.k;
        ctx.fillStyle = odd ? "#FF6A10" : "#FF8420";
        ctx.fillRect(0, b, size.width, Math.max(1, a - b));
      }
    }
  }
  // The hot seams, out from the middle.
  ctx.strokeStyle = "rgba(255,130,40,0.85)";
  ctx.lineWidth = 2.5 * w.k;
  ctx.beginPath();
  for (const [x, y] of w.corners) {
    ctx.moveTo(w.cx + x * w.k * 0.09, w.cy + y * w.k * 0.09);
    ctx.lineTo(w.cx + x * w.k * 4, w.cy + y * w.k * 4);
  }
  ctx.stroke();
  if (m.mouth !== null) {
    const s = frScale(m.mouth) * w.k;
    ctx.fillStyle = "#FFF6DC";
    ctx.beginPath();
    w.corners.forEach(([x, y], i) => (i ? ctx.lineTo(w.cx + x * s, w.cy + y * s) : ctx.moveTo(w.cx + x * s, w.cy + y * s)));
    ctx.fill();
  }
  if (m.burn > 0.02 || m.dark > 0.02) {
    ctx.fillStyle = m.dark > 0.02 ? `rgba(20,4,2,${mix(0, 0.8, m.dark).toFixed(2)})` : `rgba(40,120,220,${(m.burn * 0.16).toFixed(2)})`;
    ctx.fillRect(0, 0, size.width, size.height);
  }
  ctx.restore();
}
