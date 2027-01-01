// ../../../../../../src/lib/arcade/engine.ts
var TICKS_PER_SECOND = 60;
var TICK_MS = 1000 / TICKS_PER_SECOND;
var FP_ONE = 256;
function px(units) {
  return units / FP_ONE;
}
function clampInt(value, low, high) {
  return value < low ? low : value > high ? high : value;
}
function rngStep(state) {
  return state + 1831565813 | 0;
}
function rngValue(state) {
  let t = state | 0;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return (t ^ t >>> 14) >>> 0;
}
function rngBelow(state, bound) {
  const next = rngStep(state);
  const value = bound <= 1 ? 0 : rngValue(next) % bound;
  return { state: next, value };
}

// ../../../../../../src/lib/arcade/actionFoot.renderer.ts
var actionEdges = new WeakMap;
var foot = false;
var inActionFoot = () => foot;

// ../../../../../../src/lib/arcade/actionArt.data.ts
var ACTION_ART = {
  "bastion/breach": "c9c9b0b71e",
  "bastion/ends": "306519c4cf",
  "bastion/field": "160e1ae7a6",
  "bastion/gun": "18700f25fc",
  "bastion/kit": "7878f7acd7",
  "bastion/wide": "32bb4d6de5",
  "bringdown/box": "41dd2af94b",
  "bringdown/city": "afaa12ee89",
  "bringdown/fire0": "a1ff4a69da",
  "bringdown/fire1": "b0d737160f",
  "bringdown/fire2": "62f9e1c767",
  "bringdown/home": "03985b6e1d",
  "bringdown/homehit": "706d28c2f3",
  "bringdown/part0": "eeb566f682",
  "bringdown/part1": "f92bd2edaf",
  "bringdown/part2": "2d3c74abbd",
  "bringdown/part3": "602672c24c",
  "bringdown/roof0": "e348685ba0",
  "bringdown/roof1": "8ca0d09089",
  "bringdown/roof2": "e46dc0a777",
  "bringdown/roof3": "1748f1b354",
  "bringdown/rubble": "efb962078b",
  "bringdown/smoke0": "a442ac59d4",
  "bringdown/smoke1": "786a6ea823",
  "bringdown/wall0": "27d300ba67",
  "bringdown/wall1": "db88b82edb",
  "bringdown/wall2": "32c7f8c5d6",
  "bringdown/wall3": "5706a2b2d0",
  "flip/captain": "3d6ef3edd0",
  "flip/day": "43ca23f623",
  "flip/door": "cf79a967f1",
  "flip/kit": "ec6225d138",
  "flip/pads": "e6ea1b44fc",
  "flip/rock": "49372ded40",
  "flip/rockfar": "be2ce2a49e",
  "fragile/box": "8c9f0276af",
  "fragile/hall": "3565be20cf",
  "fragile/rail": "5d3058b551",
  "fragile/ring44": "886ad03ed0",
  "fragile/ring48": "86a8c5753a",
  "fragile/ring54": "bdcdfe7e49",
  "fragile/ring64": "6e0df841c3",
  "hitme/box": "b52722ed44",
  "hitme/felt": "f1528d018b",
  "hitme/feltred": "9b3f35864f",
  "hitme/kit": "15d304578b",
  "hitme/table": "4c69bda10c",
  "onebolt/box": "8a115fb165",
  "onebolt/fire": "fb39163611",
  "onebolt/hall": "acba9c3747",
  "onebolt/hallred": "f97139d524",
  "onebolt/kit": "0a6dfbe5b4",
  "orbit/glow": "df75830a46",
  "orbit/kit": "4265c624b9",
  "orbit/relief": "7541d01ef9",
  "orbit/sky": "0aafa91dfc",
  "orbit/sun": "b8cfd7f1bf",
  "orbit/wide": "1680b26563",
  "orbit/worlds": "6f90040c28",
  "pastlives/box": "6ccfb66ca1",
  "pastlives/floor": "064d55b810",
  "pastlives/kit": "e7d87006eb",
  "sender/box": "0edfb1c1e4",
  "sender/dusk": "d21639d3c8",
  "sender/fire": "03f197ab91",
  "sender/kit": "c95515d164",
  "sender/sky": "2af9489c6b",
  "skyline/brace": "4b7b984b5a",
  "skyline/city0": "11ec6307a5",
  "skyline/city1": "e032f4c871",
  "skyline/city2": "469b23ad95",
  "skyline/fold": "97a28d9289",
  "skyline/jib": "e52039610a",
  "skyline/lamps0": "93ad5da2fd",
  "skyline/lamps3": "6ba55f4aa2",
  "skyline/lobby140": "6496d0e2c2",
  "skyline/lobby160": "c68baf0bd0",
  "skyline/lobby200": "06184f12a2",
  "skyline/lobby240": "fee9ee48d9",
  "skyline/mast": "b88ec6da9c",
  "skyline/moon": "4fefe702c9",
  "skyline/rooms": "5c1c86d48b",
  "skyline/street": "87e7d0cbff",
  "skyline/streetfront": "9b1f24b723",
  "skyline/trolley": "d65ccf566a",
  "skyline/wide": "19661160aa",
  "skyline/widefront": "85d9b9dc51",
  "stampede/box": "2dc1ca1842",
  "stampede/crew": "5cf41afb8c",
  "stampede/post": "dc263868ef",
  "stampede/road": "74ced2807f",
  "stampede/rock0": "4166a828a3",
  "stampede/rock1": "9935dfcb93",
  "stampede/rock2": "0edcaa01c2",
  "stampede/rock3": "c7646e4586",
  "stampede/saw": "a6f346f16d",
  "stampede/sky-loss": "4d47db3ed4",
  "stampede/sky": "0409bb4637",
  "stampede/wall": "fac4c3f126",
  "swerve/burn0": "fecb904a12",
  "swerve/core": "f8a55a1194",
  "swerve/fire0": "35b0c4b44d",
  "swerve/frag0": "599d7f6caf",
  "swerve/frag1": "4d2e859a40",
  "swerve/frag2": "dfda0c398e",
  "swerve/frag3": "d8c5ccd803",
  "swerve/gem0": "186025ae1e",
  "swerve/gem1": "1aebbfd614",
  "swerve/gem2": "b08a5384da",
  "swerve/gem3": "3d528b75c5",
  "swerve/iron0": "2a2cd1b8c2",
  "swerve/iron1": "676a6601b4",
  "swerve/nebula": "f459897ab3",
  "swerve/orange0": "740e8df91f",
  "swerve/planet": "aa1893badd",
  "swerve/pod": "84320fed42",
  "swerve/ship0": "0706817b42",
  "swerve/ship1": "fc5813994b",
  "swerve/ship2": "041e903ceb",
  "swerve/ship3": "02ce28da4a",
  "swerve/teal0": "9fa700a126",
  "swerve/teal1": "1dbc1e2d01",
  "swerve/teal2": "55e8426306",
  "swerve/wing-l": "75b7f63fb8",
  "swerve/wing-r": "08ec15b5ff",
  "vertigo/gate": "9433035d4e",
  "vertigo/grille": "355276a3eb",
  "vertigo/isles": "3773b2c2cd",
  "vertigo/kit": "142307f79b",
  "vertigo/paving": "2949c1ac0f",
  "vertigo/range": "4d8af434f6",
  "vertigo/sky": "1f4722a8d1",
  "vertigo/valley": "1df30508ab"
};

// ../../../../../../src/lib/arcade/actionArt.ts
var images = new Map;
var version = 0;
function actionImage(name) {
  const known = images.get(name);
  if (known !== undefined)
    return known && known.complete && known.naturalWidth > 0 ? known : null;
  if (typeof Image === "undefined") {
    images.set(name, null);
    return null;
  }
  const img = new Image;
  img.decoding = "async";
  img.onload = () => {
    version++;
  };
  img.onerror = () => {
    images.set(name, null);
  };
  img.src = `art/${name}.webp`;
  images.set(name, img);
  return null;
}
function actionArtVersion() {
  return version;
}
function preloadActionArt(game) {
  for (const name of Object.keys(ACTION_ART))
    if (name.startsWith(`${game}/`))
      actionImage(name);
}
function actionCanvas(width, height) {
  if (typeof document === "undefined")
    return null;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  return ctx ? { canvas, ctx } : null;
}
var glows = new Map;
function actionGlow(ctx, x, y, r, colour, alpha, power = 2) {
  if (alpha <= 0.004 || r <= 0.5)
    return;
  const key = `${colour}:${power}`;
  let sprite = glows.get(key);
  if (sprite === undefined) {
    const made = actionCanvas(128, 128);
    if (made) {
      const n = parseInt(colour.slice(1), 16);
      const g = made.ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0;i <= 12; i++)
        g.addColorStop(i / 12, `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${Math.pow(1 - i / 12, power)})`);
      made.ctx.fillStyle = g;
      made.ctx.fillRect(0, 0, 128, 128);
    }
    sprite = made?.canvas ?? null;
    glows.set(key, sprite);
  }
  if (!sprite)
    return;
  const alphaWas = ctx.globalAlpha;
  const opWas = ctx.globalCompositeOperation;
  ctx.globalAlpha = alphaWas * Math.min(1, alpha);
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = alphaWas;
  ctx.globalCompositeOperation = opWas;
}
function actionHash(n, k) {
  let x = (Math.imul(n + 1, 2654435761) ^ Math.imul(k + 7, 2246822507)) >>> 0;
  x = Math.imul(x ^ x >>> 15, 739982445) >>> 0;
  x = Math.imul(x ^ x >>> 12, 695872825) >>> 0;
  return ((x ^ x >>> 15) >>> 0) / 4294967296;
}
var clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
var mix = (a, b, t) => a + (b - a) * t;
var ramp = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ../../../../../../src/lib/arcade/actionFlat.renderer.ts
var TAU = Math.PI * 2;
var pictures = new Map;
var play = 0;
function kept(g, key, x, y, box, paint, limit = 90) {
  const m = g.getTransform();
  const scale = Math.min(3, Math.max(0.25, Math.hypot(m.a, m.b)));
  const [x0, y0, w, h] = box;
  const foot = inActionFoot();
  if (!foot)
    play = scale;
  const sizes = pictures.get(key) ?? [];
  let made = sizes.find((p) => Math.abs(p.scale - (foot ? play : scale)) <= 0.0005) ?? (foot ? sizes[sizes.length - 1] : undefined);
  if (!made) {
    const c = actionCanvas(Math.ceil(w * scale), Math.ceil(h * scale));
    if (!c) {
      g.save();
      g.translate(x, y);
      paint(g);
      g.restore();
      return;
    }
    c.ctx.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    paint(c.ctx);
    made = { image: c.canvas, scale };
    pictures.delete(key);
    if (pictures.size >= limit)
      pictures.delete(pictures.keys().next().value);
    pictures.set(key, [...sizes.slice(-1), made]);
  }
  let X = x + x0;
  let Y = y + y0;
  if (m.b === 0 && m.c === 0 && m.a === m.d && m.a === made.scale) {
    X = (Math.round(X * scale + m.e) - m.e) / scale;
    Y = (Math.round(Y * scale + m.f) - m.f) / scale;
  }
  g.drawImage(made.image, X, Y, made.image.width / made.scale, made.image.height / made.scale);
}

// ../../../../../../src/lib/arcade/strictBands.data.ts
var STRICT_BANDS = {
  balltrack: { base: "0,10,20,26,28,29,30|0,32,70,100,130,139,140", units: [0, 10, 20, 25, 26, 28, 30], points: [0, 32, 70, 100, 106, 130, 140] },
  wavefront: { base: "0,50,100,150,200,240,255,262,268,269|0,35,60,78,92,105,118,128,139,140", units: [0, 50, 100, 150, 200, 240, 251, 255, 259, 261, 262, 268, 269], points: [0, 21, 37, 48, 56, 64, 70, 83, 100, 120, 123, 139, 140] },
  flip: { base: "0,40,105,130,140,150|0,17,77,110,132,140", units: [0, 40, 105, 130, 140, 146, 147, 150], points: [0, 16, 70, 83, 90, 91, 110, 140] },
  inkbridge: { base: "0,10,20,40,60,80,90,108|0,33,51,79,103,120,129,140", units: [0, 10, 20, 40, 60, 80, 90, 108], points: [0, 33, 51, 79, 102, 116, 125, 140] },
  matchup: { base: "0,620,1008,1456,2240,2800|0,70,100,125,145,150", units: [0, 620, 1008, 1456, 2240, 2800], points: [0, 70, 100, 120, 140, 150] },
  bubble: { base: "0,30,52,60,62,67|0,70,100,125,138,140", units: [0, 28, 30, 50, 52, 59, 60, 62, 67], points: [0, 70, 78, 100, 103, 120, 126, 139, 140] },
  cross: { base: "0,41,50,59,66,77|0,70,100,125,145,150", units: [0, 40, 41, 50, 51, 59, 60, 66, 77], points: [0, 70, 74, 99, 100, 119, 120, 140, 150] },
  rally: { base: "0,85,111,116,122,220|0,70,100,125,142,150", units: [0, 84, 85, 103, 111, 116, 118, 121, 122, 220], points: [0, 70, 74, 100, 106, 118, 120, 140, 142, 150] },
  snake: { base: "0,15,21,26,29,33|0,70,100,125,142,150", units: [0, 14, 15, 21, 26, 29, 33], points: [0, 70, 78, 100, 120, 140, 150] },
  bintoss: { base: "0,45,70,80,90,109|0,70,100,118,138,140", units: [0, 43, 45, 70, 80, 83, 90, 109], points: [0, 70, 76, 100, 117, 120, 139, 140] },
  snip: { base: "0,54,74,90,120|0,70,100,134,140", units: [0, 54, 74, 78, 90, 120], points: [0, 70, 95, 100, 119, 140] },
  hover: { base: "0,24,45,65,100,123,146|0,63,90,112,122,125,140", units: [0, 24, 27, 42, 45, 65, 89, 100, 146], points: [0, 68, 70, 100, 104, 116, 120, 139, 140] },
  skyline: { base: "0,100,165,280,480,600|0,70,100,125,145,150", units: [0, 100, 160, 165, 275, 280, 480, 600], points: [0, 70, 100, 103, 120, 122, 140, 150] },
  breaker: { base: "0,44,57,70,74,80|0,70,100,125,138,140", units: [0, 43, 44, 53, 57, 70, 74, 80], points: [0, 70, 76, 100, 106, 120, 139, 140] },
  tilt: { base: "0,50,86,100,114,140,160|0,35,70,100,125,137,140", units: [0, 50, 86, 88, 99, 100, 114, 121, 140, 160], points: [0, 34, 69, 70, 100, 103, 128, 130, 138, 140] },
  orbit: { base: "0,12,20,30,36,39,40|0,70,100,125,135,138,140", units: [0, 12, 20, 30, 36, 40], points: [0, 70, 100, 117, 139, 140] },
  beat: { base: "0,662,869,951,990,1000|0,75,114,140,149,150", units: [0, 661, 662, 868, 869, 949, 951, 989, 990, 1000], points: [0, 70, 71, 100, 102, 120, 122, 140, 145, 150] },
  slice: { base: "0,436,668,747,769,900|0,79,103,131,147,150", units: [0, 436, 668, 683, 716, 747, 756, 900], points: [0, 80, 103, 106, 126, 140, 149, 150] },
  burst: { base: "0,55,79,84,95|0,70,100,125,140", units: [0, 53, 55, 78, 79, 83, 84, 95], points: [0, 70, 73, 90, 92, 120, 128, 140] },
  swing: { base: "0,87,204,290,400,499,550|0,70,100,125,130,133,140", units: [0, 81, 87, 166, 204, 290, 391, 400, 499, 550], points: [0, 70, 81, 100, 109, 129, 130, 133, 135, 140] },
  bullseye: { base: "0,75,82,92,101,112|0,70,100,125,145,150", units: [0, 73, 75, 82, 90, 92, 100, 101, 112], points: [0, 70, 74, 100, 120, 125, 140, 143, 150] },
  pinball: { base: "0,5250,7400,8650,15000,24000|0,70,100,125,145,150", units: [0, 5210, 5250, 7200, 7400, 8445, 8650, 14360, 15000, 24000], points: [0, 70, 72, 100, 103, 120, 125, 140, 143, 150] }
};

// ../../../../../../src/lib/duel/roundMax.ts
var DEFAULT_ROUND_MAX = 150;

// ../../../../../../src/lib/arcade/scoreBands.ts
function bandCurve(units, points) {
  return { units, points };
}
function bandPoints(curve, achieved) {
  const { units, points } = curve;
  const a = Math.trunc(achieved);
  if (a <= 0)
    return 0;
  const last = units.length - 1;
  if (a >= units[last])
    return points[last];
  let i = 1;
  while (units[i] < a)
    i++;
  const u0 = units[i - 1];
  const u1 = units[i];
  const p0 = points[i - 1];
  const p1 = points[i];
  return p0 + Math.floor((p1 - p0) * (a - u0) / (u1 - u0));
}
var BAND_REV_MARK = 1;
function isInput(input) {
  return input !== null && input !== undefined && input !== false;
}
function bandStep(step, track) {
  return (state, input) => {
    const next = step(state, input);
    const prev = state;
    if (!prev.band || next === state)
      return next;
    const acted = prev.acted || isInput(input) ? 1 : 0;
    let out = next;
    if (out.band !== prev.band || (out.acted ?? 0) !== acted)
      out = { ...out, band: prev.band, acted };
    return track ? track(state, out) : out;
  };
}
function bandScoreOf(original, band) {
  return (state) => state.band ? band(state) : original(state);
}
function bandInit(state) {
  return { ...state, band: BAND_REV_MARK, acted: 0 };
}
function bandTotal(parts, acted, max = DEFAULT_ROUND_MAX) {
  if (!acted)
    return 0;
  return clampInt(parts.points + parts.bonus - parts.penalty, 0, max);
}
var BAND_TARGET_MAP = bandCurve([0, 70, 100, 125, 140, 150], [0, 100, 120, 135, 140, 150]);
var BAND_TARGET_MARK = 2;
var retargeted = new WeakMap;
function bandRetarget(curve) {
  let out = retargeted.get(curve);
  if (!out) {
    const { units, points } = BAND_TARGET_MAP;
    const lift = (p) => {
      if (p >= 150)
        return p;
      let i = 1;
      while (units[i] < p)
        i++;
      return Math.round(points[i - 1] + (points[i] - points[i - 1]) * (p - units[i - 1]) / (units[i] - units[i - 1]));
    };
    out = bandCurve(curve.units, curve.points.map(lift));
    retargeted.set(curve, out);
  }
  return out;
}
function bandCurveOf(state, curve) {
  if (state.band === BAND_STRICT_MARK)
    return bandStrict(curve);
  return state.band === BAND_TARGET_MARK ? bandRetarget(curve) : curve;
}
var BAND_STRICT_MARK = 3;
function bandFingerprint(curve) {
  return `${curve.units.join(",")}|${curve.points.join(",")}`;
}
var strictByBase = new Map;
for (const entry of Object.values(STRICT_BANDS))
  strictByBase.set(entry.base, bandCurve(entry.units, entry.points));
var strictCache = new WeakMap;
function bandStrict(curve) {
  let out = strictCache.get(curve);
  if (!out) {
    out = strictByBase.get(bandFingerprint(curve)) ?? bandRetarget(curve);
    strictCache.set(curve, out);
  }
  return out;
}
function bandStrictGame(game) {
  return { ...game, init: (seed) => ({ ...game.init(seed), band: BAND_STRICT_MARK }) };
}
function bandTargetGame(game) {
  return { ...game, init: (seed) => ({ ...game.init(seed), band: BAND_TARGET_MARK }) };
}

// ../../../../../../src/lib/arcade/arcadeStandard.ts
var STD_MAX = 200;
function stdSpecPart(spec, key) {
  const p = spec.parts.find((q) => q.key === key);
  if (!p)
    throw new Error(`arcadeStandard: ${spec.field} has no part ${key}`);
  return p;
}
function stdLine(max, got, of) {
  if (of <= 0)
    return 0;
  const g = clampInt(Math.trunc(got), 0, of);
  return Math.floor(max * g / of);
}
function stdFinal(sum, acted) {
  if (!acted)
    return 0;
  return clampInt(sum, 1, STD_MAX);
}
function stdPart(spec, key, points, detail) {
  const s = stdSpecPart(spec, key);
  return { key, label: s.label, detail, points: clampInt(points, 0, s.max), max: s.max };
}
function stdSum(parts) {
  let total = 0;
  for (const p of parts)
    total += p.points;
  return total;
}
function stdScore(parts, acted) {
  return stdFinal(stdSum(parts), acted);
}

// ../../../../../../src/lib/arcade/skyline.ts
var SKYLINE_WORLD_W = 390;
var SKYLINE_WORLD_H = 560;
var SKYLINE_RUN_SECONDS = 60;
var SKYLINE_RUN_TICKS = SKYLINE_RUN_SECONDS * TICKS_PER_SECOND;
var SKYLINE_WORLD_RIGHT = 99840;
var SKYLINE_START_W = 51200;
var SKYLINE_BLOCK_H = 9216;
var SKYLINE_SPEED_START = 768;
var SKYLINE_SPEED_STEP = 26;
var SKYLINE_SPEED_MAX = 1536;
var SKYLINE_PERFECT_TOL = 768;
var SKYLINE_PERFECT_GROW = 1536;
var SKYLINE_BLOCK_POINTS = 2.5;
var SKYLINE_PERFECT_POINTS = 3;
function skylineWorldH(state) {
  return state.worldH ?? SKYLINE_WORLD_H;
}
function skylineSpeed(placed) {
  return Math.min(SKYLINE_SPEED_MAX, SKYLINE_SPEED_START + SKYLINE_SPEED_STEP * placed);
}
function init(seed) {
  const base = {
    x: SKYLINE_WORLD_RIGHT - SKYLINE_START_W >> 1,
    w: SKYLINE_START_W
  };
  const drawn = rngBelow(seed | 0, 2);
  const dir = drawn.value === 0 ? 1 : -1;
  return {
    tick: 0,
    rng: drawn.state,
    blocks: [base],
    x: dir === 1 ? 0 : SKYLINE_WORLD_RIGHT - SKYLINE_START_W,
    w: SKYLINE_START_W,
    dir,
    placed: 0,
    perfects: 0,
    missed: false,
    perfectTick: 0,
    endedTick: 0
  };
}
function isOver(state) {
  return state.missed || state.tick >= SKYLINE_RUN_TICKS;
}
function step(state, tapped) {
  if (isOver(state))
    return state;
  const tick = state.tick + 1;
  if (tapped) {
    const below = state.blocks[state.blocks.length - 1];
    const left = Math.max(state.x, below.x);
    const right = Math.min(state.x + state.w, below.x + below.w);
    if (right - left <= 0) {
      return { ...state, tick, missed: true, endedTick: tick };
    }
    const perfect = Math.abs(state.x - below.x) <= SKYLINE_PERFECT_TOL;
    const width = perfect ? Math.min(SKYLINE_START_W, below.w + SKYLINE_PERFECT_GROW) : right - left;
    const x = perfect ? below.x : left;
    const blocks = [...state.blocks, { x, w: width }];
    const placed = state.placed + 1;
    const dir = state.dir >= 0 ? -1 : 1;
    const next = {
      ...state,
      tick,
      blocks,
      placed,
      perfects: state.perfects + (perfect ? 1 : 0),
      perfectTick: perfect ? tick : state.perfectTick,
      x: dir === 1 ? 0 : SKYLINE_WORLD_RIGHT - width,
      w: width,
      dir
    };
    if (state.rev === SKYLINE_REV) {
      const streak = perfect ? (state.streak ?? 0) + 1 : 0;
      next.streak = streak;
      next.bestStreak = Math.max(state.bestStreak ?? 0, streak);
      next.streakPoints = (state.streakPoints ?? 0) + (streak >= SKYLINE_STREAK_FROM ? SKYLINE_STREAK_POINTS : 0);
      next.gustPerfects = (state.gustPerfects ?? 0) + (perfect && skylineGustAt(state, tick) !== 0 ? 1 : 0);
    }
    if (tick >= SKYLINE_RUN_TICKS)
      return { ...next, endedTick: tick };
    return next;
  }
  const speed = skylineSpeedOf(state);
  let x = state.x + state.dir * speed;
  if (state.rev === SKYLINE_REV)
    x += skylineGustAt(state, tick) * SKYLINE_GUST_SPEED;
  let dir = state.dir;
  if (x <= 0) {
    x = 0;
    dir = 1;
  } else if (x + state.w >= SKYLINE_WORLD_RIGHT) {
    x = SKYLINE_WORLD_RIGHT - state.w;
    dir = -1;
  }
  const next = { ...state, tick, x, dir };
  if (tick >= SKYLINE_RUN_TICKS)
    return { ...next, endedTick: tick };
  return next;
}
function score(state) {
  if (state.rev === SKYLINE_REV)
    return skylineRev2Score(state.placed, state.perfects, state.streakPoints ?? 0);
  return clampInt(Math.floor(SKYLINE_BLOCK_POINTS * state.placed + SKYLINE_PERFECT_POINTS * state.perfects), 0, 150);
}
var SKYLINE_BG = "#0B0B0F";
var SKYLINE_FLASH = "#F5B82E";
var SKYLINE_COLOURS = [
  "#2ED3B7",
  "#F5B82E",
  "#7C5CFF",
  "#FF7A59",
  "#4F9CF9",
  "#FFE600",
  "#FF4D8D",
  "#8B5A2B"
];
var SKYLINE_MIN_ZOOM = 0.45;
var zoomMemo = new WeakMap;
var BACKDROP = [
  [0, 34, 120],
  [30, 26, 180],
  [54, 40, 140],
  [92, 22, 210],
  [112, 36, 160],
  [146, 30, 240],
  [174, 44, 130],
  [216, 26, 200],
  [240, 38, 170],
  [276, 30, 230],
  [304, 42, 150],
  [344, 24, 190],
  [366, 30, 140]
];
function drawBackdrop(ctx, zoom, scroll, SKYLINE_WORLD_H = 560) {
  const k = 1 - (1 - zoom) * 0.2;
  ctx.save();
  ctx.translate(SKYLINE_WORLD_W / 2, SKYLINE_WORLD_H + scroll * 0.2 * zoom);
  ctx.scale(k, k);
  ctx.translate(-SKYLINE_WORLD_W / 2, -SKYLINE_WORLD_H);
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  for (const [x, w, h] of BACKDROP)
    ctx.fillRect(x - 40, SKYLINE_WORLD_H - h, w - 2, h);
  ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
  for (const [x, w, h] of BACKDROP)
    ctx.fillRect(x + 15, SKYLINE_WORLD_H - h * 0.6, w - 4, h * 0.6);
  ctx.restore();
}
function draw(ctx, state, size) {
  const H = skylineWorldH(state);
  const scale = Math.min(size.width / SKYLINE_WORLD_W, size.height / H);
  const offsetX = (size.width - SKYLINE_WORLD_W * scale) / 2;
  const offsetY = (size.height - H * scale) / 2;
  const blockH = px(SKYLINE_BLOCK_H);
  ctx.save();
  ctx.fillStyle = SKYLINE_BG;
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  const towerH = state.blocks.length * blockH;
  const middle = H / 2;
  const target = towerH + blockH <= middle ? 1 : Math.max(SKYLINE_MIN_ZOOM, middle / (towerH + blockH));
  const prev = zoomMemo.get(ctx);
  const zoom = prev === undefined || state.tick < 2 ? target : prev + (target - prev) * 0.12;
  zoomMemo.set(ctx, zoom);
  const visibleH = H / zoom;
  const camScroll = Math.max(0, towerH + blockH - visibleH * 0.5);
  drawBackdrop(ctx, zoom, camScroll, H);
  ctx.save();
  ctx.translate(SKYLINE_WORLD_W / 2, H);
  ctx.scale(zoom, zoom);
  ctx.translate(-SKYLINE_WORLD_W / 2, -H + camScroll);
  state.blocks.forEach((block, index) => {
    const bottom = H - index * blockH;
    const top = bottom - blockH;
    ctx.fillStyle = SKYLINE_COLOURS[index % SKYLINE_COLOURS.length];
    ctx.fillRect(px(block.x), top, px(block.w), blockH);
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 1;
    ctx.strokeRect(px(block.x) + 0.5, top + 0.5, px(block.w) - 1, blockH - 1);
  });
  if (!state.missed) {
    const bottom = H - state.blocks.length * blockH;
    ctx.fillStyle = SKYLINE_COLOURS[state.blocks.length % SKYLINE_COLOURS.length];
    ctx.fillRect(px(state.x), bottom - blockH, px(state.w), blockH);
  }
  if (state.perfectTick > 0 && state.tick - state.perfectTick < 12) {
    ctx.fillStyle = SKYLINE_FLASH;
    ctx.fillRect(-SKYLINE_WORLD_W, H - state.blocks.length * blockH - 2, SKYLINE_WORLD_W * 3, 2);
  }
  ctx.restore();
  ctx.font = "600 16px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillStyle = "#F7F7F8";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(`Blocks ${state.placed}`, 12, 12);
  ctx.textAlign = "right";
  if (state.missed) {
    ctx.fillStyle = "rgba(255, 77, 77, 0.22)";
    ctx.fillRect(0, 0, SKYLINE_WORLD_W, H);
  }
  ctx.restore();
}
var skylineGame = {
  key: "skyline",
  runTicks: SKYLINE_RUN_TICKS,
  init,
  step: bandStep(step),
  isOver,
  score: bandScoreOf(score, scoreBand),
  draw
};
var SKYLINE_REV = 2;
var SKYLINE_WIND_FROM = 20;
var SKYLINE_GUST_SPEED = 320;
var SKYLINE_GUST_MIN_TICKS = 90;
var SKYLINE_GUST_MAX_TICKS = 150;
var SKYLINE_CALM_MIN_TICKS = 150;
var SKYLINE_CALM_MAX_TICKS = 300;
var SKYLINE_STREAK_FROM = 3;
var SKYLINE_STREAK_POINTS = 1;
var SKYLINE_V2_BLOCK_POINTS = 2.5;
var SKYLINE_V2_PERFECT_POINTS = 2.5;
function skylineRev2Score(placed, perfects, streakPoints) {
  return clampInt(Math.floor(SKYLINE_V2_BLOCK_POINTS * placed + SKYLINE_V2_PERFECT_POINTS * perfects) + streakPoints, 0, 150);
}
function skylineGusts(seed) {
  let rng = seed ^ 795584451 | 0;
  const draw = (bound) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const out = [];
  let t = 120 + draw(SKYLINE_CALM_MAX_TICKS - SKYLINE_CALM_MIN_TICKS + 1);
  while (t < SKYLINE_RUN_TICKS) {
    const len = SKYLINE_GUST_MIN_TICKS + draw(SKYLINE_GUST_MAX_TICKS - SKYLINE_GUST_MIN_TICKS + 1);
    const dir = draw(2) === 0 ? -1 : 1;
    out.push(t, t + len, dir);
    t += len + SKYLINE_CALM_MIN_TICKS + draw(SKYLINE_CALM_MAX_TICKS - SKYLINE_CALM_MIN_TICKS + 1);
  }
  return out;
}
function skylineGustAt(state, tick) {
  if (state.rev !== SKYLINE_REV || state.placed < skylineWindFrom(state))
    return 0;
  const g = state.gusts ?? [];
  for (let k = 0;k < g.length; k += 3)
    if (tick >= g[k] && tick < g[k + 1])
      return g[k + 2];
  return 0;
}
var gustCache = new Map;
function initRev2(seed) {
  let gusts = gustCache.get(seed | 0);
  if (!gusts) {
    gusts = skylineGusts(seed);
    if (gustCache.size > 16)
      gustCache.clear();
    gustCache.set(seed | 0, gusts);
  }
  return { ...init(seed), rev: SKYLINE_REV, streak: 0, bestStreak: 0, streakPoints: 0, gustPerfects: 0, gusts };
}
var skylineRev2Game = { ...skylineGame, init: initRev2 };
var SKYLINE_BAND_CURVE = bandCurve([0, 100, 165, 280, 480, 600], [0, 70, 100, 125, 145, 150]);
function skylineBandParts(state) {
  if (state.expandRev === SKYLINE_REV_STD)
    return skylineStdBandParts(state);
  if (state.expandRev)
    return skylineExpandParts(state);
  const units = 5 * state.placed + 5 * state.perfects + 2 * (state.streakPoints ?? 0);
  return { units, points: bandPoints(bandCurveOf(state, SKYLINE_BAND_CURVE), units), bonus: 0, penalty: 0, finished: false, text: `${state.placed} blocks · ${state.perfects} perfect · +${state.streakPoints ?? 0} streak` };
}
function scoreBand(state) {
  return bandTotal(skylineBandParts(state), Boolean(state.acted));
}
var skylineBandGame = { ...skylineRev2Game, init: (seed) => bandInit(skylineRev2Game.init(seed)) };
var SKYLINE_TALL_H = 735;
var skylineTallGame = { ...skylineBandGame, init: (seed) => ({ ...skylineBandGame.init(seed), worldH: SKYLINE_TALL_H }) };
var skylineTargetGame = bandTargetGame(skylineTallGame);
var SKYLINE_V5_BAND_CURVE = bandRetarget(SKYLINE_BAND_CURVE);
var skylineStrictGame = bandStrictGame(skylineTargetGame);
var SKYLINE_V6_BAND_CURVE = bandStrict(SKYLINE_BAND_CURVE);
var SKYLINE_REV_EXPAND = 7;
var SKYLINE_SKY_H = SKYLINE_TALL_H;
var SKYLINE_KIND_NORMAL = 0;
var SKYLINE_KIND_GOLD = 1;
var SKYLINE_KIND_NARROW = 2;
var SKYLINE_KIND_WIDE = 3;
var SKYLINE_SPECIAL_FROM = 4;
var SKYLINE_SPECIAL_CHANCE = 300;
var SKYLINE_SPECIAL_SHARES = [4, 3, 3];
var SKYLINE_KIND_COUNT = 96;
var SKYLINE_WIDE_GROW = 12288;
var SKYLINE_NARROW_MIN = 8192;
var SKYLINE_STREAK_TIERS = [
  [10, 4],
  [6, 3],
  [3, 2]
];
var SKYLINE_V7_BLOCK_UNITS = [5, 5, 8, 3];
var SKYLINE_V7_PERFECT_UNITS = 5;
var SKYLINE_GOLD_UNITS = 15;
var SKYLINE_MILESTONE_EVERY = 10;
var SKYLINE_MILESTONE_UNITS = 20;
function skylineStreakMult(streak) {
  for (const [from, mult] of SKYLINE_STREAK_TIERS)
    if (streak >= from)
      return mult;
  return 1;
}
function skylineKinds(seed) {
  let rng = seed ^ 1528686499 | 0;
  const draw = (bound) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const shares = SKYLINE_SPECIAL_SHARES[0] + SKYLINE_SPECIAL_SHARES[1] + SKYLINE_SPECIAL_SHARES[2];
  const out = [];
  for (let i = 0;i < SKYLINE_KIND_COUNT; i++) {
    const roll = draw(1000);
    const pick = draw(shares);
    if (i < SKYLINE_SPECIAL_FROM || out[i - 1] !== SKYLINE_KIND_NORMAL || roll >= SKYLINE_SPECIAL_CHANCE)
      out.push(SKYLINE_KIND_NORMAL);
    else
      out.push(pick < SKYLINE_SPECIAL_SHARES[0] ? SKYLINE_KIND_GOLD : pick < SKYLINE_SPECIAL_SHARES[0] + SKYLINE_SPECIAL_SHARES[1] ? SKYLINE_KIND_NARROW : SKYLINE_KIND_WIDE);
  }
  return out;
}
function skylineKindAt(state, index) {
  return state.kinds?.[index] ?? SKYLINE_KIND_NORMAL;
}
function skylineKindWidth(kind, topW, maxW = SKYLINE_START_W) {
  if (kind === SKYLINE_KIND_NARROW)
    return Math.max(Math.min(topW, SKYLINE_NARROW_MIN), Math.trunc(topW * 3 / 4));
  if (kind === SKYLINE_KIND_WIDE)
    return Math.min(maxW, topW + SKYLINE_WIDE_GROW);
  return topW;
}
var kindCache = new Map;
function kindsFor(seed) {
  let kinds = kindCache.get(seed | 0);
  if (!kinds) {
    kinds = skylineKinds(seed);
    if (kindCache.size > 16)
      kindCache.clear();
    kindCache.set(seed | 0, kinds);
  }
  return kinds;
}
function initExpand(seed) {
  return {
    ...skylineStrictGame.init(seed),
    worldH: SKYLINE_SKY_H,
    expandRev: SKYLINE_REV_EXPAND,
    kinds: kindsFor(seed),
    golds: 0,
    narrows: 0,
    wides: 0,
    specialPerfects: 0,
    milestones: 0,
    milestoneTick: 0,
    perfectUnits: 0,
    bestMult: 1,
    lastKind: SKYLINE_KIND_NORMAL,
    lastPerfect: 0
  };
}
function stepExpand(state, tapped) {
  if (isOver(state))
    return state;
  if (!tapped)
    return step(state, false);
  const tick = state.tick + 1;
  const below = state.blocks[state.blocks.length - 1];
  const left = Math.max(state.x, below.x);
  const right = Math.min(state.x + state.w, below.x + below.w);
  if (right - left <= 0)
    return { ...state, tick, missed: true, endedTick: tick };
  const kind = skylineKindAt(state, state.placed);
  const special = kind === SKYLINE_KIND_NARROW || kind === SKYLINE_KIND_WIDE;
  let perfect;
  let x;
  let width;
  if (special) {
    const centre = below.x + (below.w >> 1);
    perfect = Math.abs(state.x + (state.w >> 1) - centre) <= skylineTolOf(state);
    x = perfect ? centre - (state.w >> 1) : left;
    width = perfect ? state.w : right - left;
  } else {
    perfect = Math.abs(state.x - below.x) <= skylineTolOf(state);
    width = perfect ? Math.min(skylineMaxWOf(state), below.w + SKYLINE_PERFECT_GROW) : right - left;
    x = perfect ? below.x : left;
  }
  const blocks = [...state.blocks, { x, w: width }];
  const placed = state.placed + 1;
  const streak = perfect ? (state.streak ?? 0) + 1 : 0;
  const mult = perfect ? skylineStreakMult(streak) : 1;
  const nextKind = skylineKindAt(state, placed);
  const nextW = skylineKindWidth(nextKind, width, skylineMaxWOf(state));
  const dir = state.dir >= 0 ? -1 : 1;
  const milestone = placed % SKYLINE_MILESTONE_EVERY === 0;
  const next = {
    ...state,
    tick,
    blocks,
    placed,
    perfects: state.perfects + (perfect ? 1 : 0),
    perfectTick: perfect ? tick : state.perfectTick,
    x: dir === 1 ? 0 : SKYLINE_WORLD_RIGHT - nextW,
    w: nextW,
    dir,
    streak,
    bestStreak: Math.max(state.bestStreak ?? 0, streak),
    streakPoints: (state.streakPoints ?? 0) + (streak >= SKYLINE_STREAK_FROM ? SKYLINE_STREAK_POINTS : 0),
    gustPerfects: (state.gustPerfects ?? 0) + (perfect && skylineGustAt(state, tick) !== 0 ? 1 : 0),
    golds: (state.golds ?? 0) + ((perfect || state.perfectGold !== undefined) && kind === SKYLINE_KIND_GOLD ? 1 : 0),
    ...state.perfectGold !== undefined ? { perfectGold: state.perfectGold + (perfect && kind === SKYLINE_KIND_GOLD ? 1 : 0) } : {},
    narrows: (state.narrows ?? 0) + (kind === SKYLINE_KIND_NARROW ? 1 : 0),
    wides: (state.wides ?? 0) + (kind === SKYLINE_KIND_WIDE ? 1 : 0),
    specialPerfects: (state.specialPerfects ?? 0) + (perfect && special ? 1 : 0),
    milestones: (state.milestones ?? 0) + (milestone ? 1 : 0),
    milestoneTick: milestone ? tick : state.milestoneTick ?? 0,
    perfectUnits: (state.perfectUnits ?? 0) + (perfect ? SKYLINE_V7_PERFECT_UNITS * mult : 0),
    bestMult: Math.max(state.bestMult ?? 1, mult),
    lastKind: kind,
    lastPerfect: perfect ? tick : state.lastPerfect ?? 0
  };
  if (tick >= SKYLINE_RUN_TICKS)
    return { ...next, endedTick: tick };
  return next;
}
function skylineV7Units(state) {
  let blocks = 0;
  for (let i = 0;i < state.placed; i++)
    blocks += SKYLINE_V7_BLOCK_UNITS[skylineKindAt(state, i)] ?? 5;
  const perfects = state.perfectUnits ?? 0;
  const gold = SKYLINE_GOLD_UNITS * (state.golds ?? 0);
  const milestones = SKYLINE_MILESTONE_UNITS * (state.milestones ?? 0);
  return { blocks, perfects, gold, milestones, total: blocks + perfects + gold + milestones };
}
var SKYLINE_V7_MAX = 200;
var SKYLINE_V7_BAND_CURVE = bandCurve([0, 129, 203, 326, 613, 900, 1100], [0, 72, 99, 118, 168, 185, 200]);
function skylineExpandParts(state) {
  const u = skylineV7Units(state);
  return {
    units: u.total,
    points: bandPoints(state.expandRev === SKYLINE_REV_LIFT ? SKYLINE_V8_BAND_CURVE : SKYLINE_V7_BAND_CURVE, u.total),
    bonus: 0,
    penalty: 0,
    finished: false,
    text: `${state.placed} blocks · ${state.perfects} perfect · best ×${state.bestMult ?? 1} · ${state.golds ?? 0} gold · ${state.milestones ?? 0} milestones`
  };
}
function scoreExpand(state) {
  return bandTotal(skylineExpandParts(state), Boolean(state.acted), SKYLINE_V7_MAX);
}
var skylineExpandGame = {
  ...skylineGame,
  init: initExpand,
  step: bandStep(stepExpand),
  score: scoreExpand
};
var SKYLINE_REV_LIFT = 8;
var SKYLINE_V8_BAND_CURVE = bandCurve([0, 129, 203, 326, 613, 900, 1100], [0, 78, 107, 127, 177, 192, 200]);
var skylineLiftGame = {
  ...skylineExpandGame,
  init: (seed) => ({ ...initExpand(seed), expandRev: SKYLINE_REV_LIFT })
};
var SKYLINE_REV_STD = 9;
var SKYLINE_V9_FULL_AT = 61;
var SKYLINE_V9_CORE_MAX = 140;
var SKYLINE_V9_PERFECTS_MAX = 30;
var SKYLINE_V9_STREAK_MAX = 10;
var SKYLINE_V9_GOLD_COUNT = 5;
var SKYLINE_V9_GOLD_MAX = 20;
var SKYLINE_V9_BAND_CURVE = bandCurve([0, SKYLINE_V9_FULL_AT], [0, SKYLINE_V9_CORE_MAX]);
var SKYLINE_STD_SPEC = {
  field: "skylineRev",
  rev: SKYLINE_REV_STD,
  parts: [
    { key: "core", label: "Floors", max: SKYLINE_V9_CORE_MAX, how: `every floor counts the same, all of it at ${SKYLINE_V9_FULL_AT} floors` },
    { key: "perfects", label: "Perfect drops", max: SKYLINE_V9_PERFECTS_MAX, how: `the share of your drops that are perfect (out of at least ${SKYLINE_V9_FULL_AT})` },
    { key: "streak", label: "Perfect streak", max: SKYLINE_V9_STREAK_MAX, how: "1 for each perfect drop in your best streak" },
    { key: "gold", label: "Gold blocks", max: SKYLINE_V9_GOLD_MAX, how: `${SKYLINE_V9_GOLD_MAX / SKYLINE_V9_GOLD_COUNT} for each of the ${SKYLINE_V9_GOLD_COUNT} gold blocks landed perfectly` }
  ]
};
function skylineKindsV9(seed) {
  const kinds = skylineKinds(seed).map((k) => k === SKYLINE_KIND_GOLD ? SKYLINE_KIND_NORMAL : k);
  let rng = seed ^ 1017016789 | 0;
  const draw = (bound) => {
    const r = rngBelow(rng, bound);
    rng = r.state;
    return r.value;
  };
  const span = SKYLINE_V9_FULL_AT - SKYLINE_SPECIAL_FROM;
  for (let g = 0;g < SKYLINE_V9_GOLD_COUNT; g++) {
    const lo = SKYLINE_SPECIAL_FROM + Math.floor(span * g / SKYLINE_V9_GOLD_COUNT);
    const hi = SKYLINE_SPECIAL_FROM + Math.floor(span * (g + 1) / SKYLINE_V9_GOLD_COUNT);
    const eligible = [];
    for (let i = lo;i < hi; i++)
      if (kinds[i - 1] === SKYLINE_KIND_NORMAL && kinds[i] === SKYLINE_KIND_NORMAL && kinds[i + 1] === SKYLINE_KIND_NORMAL)
        eligible.push(i);
    let pick;
    if (eligible.length > 0)
      pick = eligible[draw(eligible.length)];
    else {
      pick = lo + 1 + draw(hi - lo - 2);
      kinds[pick - 1] = SKYLINE_KIND_NORMAL;
      kinds[pick + 1] = SKYLINE_KIND_NORMAL;
    }
    kinds[pick] = SKYLINE_KIND_GOLD;
  }
  return kinds;
}
var kindV9Cache = new Map;
function kindsV9For(seed) {
  let kinds = kindV9Cache.get(seed | 0);
  if (!kinds) {
    kinds = skylineKindsV9(seed);
    if (kindV9Cache.size > 16)
      kindV9Cache.clear();
    kindV9Cache.set(seed | 0, kinds);
  }
  return kinds;
}
function skylineStdParts(state) {
  if (state.pairs)
    return skylinePairParts(state);
  if (state.expandRev !== SKYLINE_REV_STD)
    return null;
  const placed = state.placed;
  const perfects = state.perfects;
  const best = state.bestStreak ?? 0;
  const golds = state.golds ?? 0;
  if (state.fullLines)
    return skylineV12Parts(state);
  return [
    stdPart(SKYLINE_STD_SPEC, "core", stdLine(SKYLINE_V9_CORE_MAX, placed, SKYLINE_V9_FULL_AT), `${placed} floor${placed === 1 ? "" : "s"}`),
    state.perfectCount ? stdPart(SKYLINE_STD_SPEC_V10, "perfects", stdLine(SKYLINE_V9_PERFECTS_MAX, Math.min(perfects, SKYLINE_V9_FULL_AT), SKYLINE_V9_FULL_AT), `${perfects} perfect drop${perfects === 1 ? "" : "s"}`) : stdPart(SKYLINE_STD_SPEC, "perfects", stdLine(SKYLINE_V9_PERFECTS_MAX, perfects, Math.max(placed, SKYLINE_V9_FULL_AT)), `${perfects} of ${placed} perfect`),
    stdPart(SKYLINE_STD_SPEC, "streak", Math.min(best, SKYLINE_V9_STREAK_MAX), `best ${best} in a row`),
    stdPart(SKYLINE_STD_SPEC, "gold", stdLine(SKYLINE_V9_GOLD_MAX, golds, SKYLINE_V9_GOLD_COUNT), `${golds} of ${SKYLINE_V9_GOLD_COUNT} gold`)
  ];
}
function skylineStdBandParts(state) {
  const parts = skylineStdParts(state);
  const core = parts[0].points;
  return {
    units: state.placed,
    points: core,
    bonus: stdSum(parts) - core,
    penalty: 0,
    finished: false,
    text: parts.map((p) => `${p.label} ${p.points}`).join(" · ")
  };
}
function scoreStd(state) {
  return stdScore(skylineStdParts(state), Boolean(state.acted));
}
var skylineStdGame = {
  ...skylineExpandGame,
  init: (seed) => ({ ...initExpand(seed), expandRev: SKYLINE_REV_STD, kinds: kindsV9For(seed) }),
  score: scoreStd
};
var SKYLINE_REV_COUNT = 10;
var SKYLINE_STD_SPEC_V10 = {
  ...SKYLINE_STD_SPEC,
  rev: SKYLINE_REV_COUNT,
  parts: SKYLINE_STD_SPEC.parts.map((p) => p.key === "perfects" ? { ...p, how: `every perfect drop counts the same, all of it at ${SKYLINE_V9_FULL_AT} perfect drops` } : p)
};
var skylineCountGame = {
  ...skylineStdGame,
  init: (seed) => ({ ...skylineStdGame.init(seed), perfectCount: 1 })
};
var SKYLINE_REV_LIVES = 11;
var SKYLINE_V11_LIVES = 3;
var SKYLINE_V11_TRIM_RUN = 5;
var SKYLINE_V11_REARM_TICKS = 30;
var SKYLINE_STD_SPEC_V11 = { ...SKYLINE_STD_SPEC_V10, rev: SKYLINE_REV_LIVES };
function stepLives(state, tapped) {
  if (isOver(state))
    return state;
  if (tapped && state.lostTick && state.tick + 1 - state.lostTick <= SKYLINE_V11_REARM_TICKS)
    tapped = false;
  if (!tapped)
    return stepExpand(state, false);
  const below = state.blocks[state.blocks.length - 1];
  const overlap = Math.min(state.x + state.w, below.x + below.w) - Math.max(state.x, below.x);
  const lives = state.lives ?? SKYLINE_V11_LIVES;
  if (overlap <= 0) {
    const tick = state.tick + 1;
    const lost = { lostTick: tick, lostX: state.x, lostW: state.w, livesLost: (state.livesLost ?? 0) + 1, lives: lives - 1, streak: 0, trimRun: 0 };
    if (lives <= 1)
      return { ...state, ...lost, tick, missed: true, endedTick: tick };
    const from = state.dir >= 0 ? 1 : -1;
    const next = { ...state, ...lost, tick, x: from === 1 ? 0 : SKYLINE_WORLD_RIGHT - state.w, dir: from };
    return tick >= SKYLINE_RUN_TICKS ? { ...next, endedTick: tick } : next;
  }
  const next = stepExpand(state, true);
  const perfect = next.perfects > state.perfects;
  let trimRun = perfect ? 0 : (state.trimRun ?? 0) + 1;
  let out = { ...next, trimRun };
  const at = next.placed;
  if (trimRun >= skylineTrimRunOf(state) && skylineKindAt(next, at) === SKYLINE_KIND_NORMAL && skylineKindAt(next, at + 1) === SKYLINE_KIND_NORMAL) {
    const kinds = (next.kinds ?? []).slice();
    while (kinds.length <= at)
      kinds.push(SKYLINE_KIND_NORMAL);
    kinds[at] = SKYLINE_KIND_WIDE;
    const top = next.blocks[next.blocks.length - 1];
    const w = skylineKindWidth(SKYLINE_KIND_WIDE, top.w, skylineMaxWOf(state));
    trimRun = 0;
    out = { ...out, kinds, w, x: next.dir === 1 ? 0 : SKYLINE_WORLD_RIGHT - w, trimRun, rescues: (state.rescues ?? 0) + 1 };
  }
  return out;
}
function initLives(seed) {
  return { ...skylineCountGame.init(seed), lives: SKYLINE_V11_LIVES, livesLost: 0, trimRun: 0, rescues: 0 };
}
var skylineLivesGame = {
  ...skylineCountGame,
  init: initLives,
  step: bandStep(stepLives)
};
var SKYLINE_LEVEL_RULES = {
  easy: { speedStart: 448, speedStep: 12, speedMax: 896, tol: 1280, windFrom: 30, lives: 3 },
  hard: { speedStart: 896, speedStep: 30, speedMax: 1792, tol: 768, windFrom: 15, lives: 3 },
  expert: { speedStart: 960, speedStep: 32, speedMax: 1920, tol: 512, windFrom: 10, lives: 3 }
};
function skylineStateLevel(state) {
  return state.lvl === 1 ? "easy" : state.lvl === 3 ? "hard" : state.lvl === 4 ? "expert" : null;
}
function levelRulesOf(state) {
  const level = skylineStateLevel(state);
  if (!level)
    return null;
  return state.ladder ? SKYLINE_V12_LEVEL_RULES[level] : SKYLINE_LEVEL_RULES[level];
}
function skylineSpeedOf(state) {
  const pair = skylinePairRulesOf(state);
  if (pair)
    return Math.min(pair.speedMax, pair.speedStart + pair.speedStep * state.placed);
  const r = levelRulesOf(state);
  return r ? Math.min(r.speedMax, r.speedStart + r.speedStep * state.placed) : skylineSpeed(state.placed);
}
function skylineTolOf(state) {
  const pair = skylinePairRulesOf(state);
  if (pair)
    return pair.snap;
  return levelRulesOf(state)?.tol ?? SKYLINE_PERFECT_TOL;
}
function skylineWindFrom(state) {
  const pair = skylinePairRulesOf(state);
  if (pair)
    return pair.windFrom ?? Number.MAX_SAFE_INTEGER;
  const r = levelRulesOf(state);
  return r ? r.windFrom ?? Number.MAX_SAFE_INTEGER : SKYLINE_WIND_FROM;
}
var skylineLevelGames = new Map;
var SKYLINE_REV_FLOORS = 12;
var SKYLINE_V12_FLOORS_FULL_AT = 45;
var SKYLINE_V12_PERFECTS_FULL_AT = 24;
var SKYLINE_V12_STREAK_FULL_AT = 5;
var SKYLINE_V12_GOLD_FULL_AT = 2;
var SKYLINE_V12_LINES = {
  floors: SKYLINE_V12_FLOORS_FULL_AT,
  perfects: SKYLINE_V12_PERFECTS_FULL_AT,
  streak: SKYLINE_V12_STREAK_FULL_AT,
  gold: SKYLINE_V12_GOLD_FULL_AT
};
var SKYLINE_V12_LEVEL_RULES = {
  easy: { startW: 66560, speedStart: 320, speedStep: 10, speedMax: 640, tol: 1280, windFrom: null, trimRun: 3, lives: 3, lines: { floors: 40, perfects: 40, streak: 20, gold: 3 } },
  hard: { startW: 28160, speedStart: 768, speedStep: 26, speedMax: 1536, tol: 768, windFrom: 8, trimRun: 5, lives: 3, lines: { floors: 38, perfects: 24, streak: 6, gold: 2 } },
  expert: { startW: 12800, speedStart: 768, speedStep: 26, speedMax: 1536, tol: 768, windFrom: 0, trimRun: 5, lives: 3, lines: { floors: 38, perfects: 24, streak: 5, gold: 2 } }
};
function ladderRulesOf(state) {
  if (!state.ladder)
    return null;
  const level = skylineStateLevel(state);
  return level ? SKYLINE_V12_LEVEL_RULES[level] : null;
}
function skylineMaxWOf(state) {
  return ladderRulesOf(state)?.startW ?? SKYLINE_START_W;
}
function skylineTrimRunOf(state) {
  return ladderRulesOf(state)?.trimRun ?? SKYLINE_V11_TRIM_RUN;
}
function skylineLinesOf(state) {
  return ladderRulesOf(state)?.lines ?? SKYLINE_V12_LINES;
}
var SKYLINE_V12_BAND_CURVE = bandCurve([0, SKYLINE_V12_FLOORS_FULL_AT], [0, SKYLINE_V9_CORE_MAX]);
var SKYLINE_STD_SPEC_V12 = {
  ...SKYLINE_STD_SPEC_V11,
  rev: SKYLINE_REV_FLOORS,
  parts: SKYLINE_STD_SPEC_V11.parts.map((p) => p.key === "core" ? { ...p, how: `every floor counts the same, all of it at ${SKYLINE_V12_FLOORS_FULL_AT} floors` } : p.key === "perfects" ? { ...p, how: `every perfect drop counts the same, all of it at ${SKYLINE_V12_PERFECTS_FULL_AT} perfect drops` } : p.key === "streak" ? { ...p, how: `${SKYLINE_V9_STREAK_MAX / SKYLINE_V12_STREAK_FULL_AT} for each perfect drop in your best streak, all of it at ${SKYLINE_V12_STREAK_FULL_AT} in a row` } : p.key === "gold" ? { ...p, how: `${SKYLINE_V9_GOLD_MAX / SKYLINE_V12_GOLD_FULL_AT} for each gold block landed perfectly, all of it at ${SKYLINE_V12_GOLD_FULL_AT} of the ${SKYLINE_V9_GOLD_COUNT} gold blocks` } : p)
};
function skylineV12Parts(state) {
  const L = skylineLinesOf(state);
  const placed = state.placed;
  const perfects = state.perfects;
  const best = state.bestStreak ?? 0;
  const golds = state.golds ?? 0;
  return [
    stdPart(state.oc ? SKYLINE_STD_SPEC_V13 : SKYLINE_STD_SPEC_V12, "core", stdLine(SKYLINE_V9_CORE_MAX, placed + skylineOcFloors(state), L.floors), `${placed} floor${placed === 1 ? "" : "s"}${skylineOcFloors(state) ? ` (${skylineOcFloors(state)} in Overcharge)` : ""}`),
    stdPart(SKYLINE_STD_SPEC_V12, "perfects", stdLine(SKYLINE_V9_PERFECTS_MAX, perfects, L.perfects), `${perfects} perfect drop${perfects === 1 ? "" : "s"}`),
    stdPart(SKYLINE_STD_SPEC_V12, "streak", stdLine(SKYLINE_V9_STREAK_MAX, best, L.streak), `best ${best} in a row`),
    stdPart(SKYLINE_STD_SPEC_V12, "gold", state.perfectGold === undefined ? stdLine(SKYLINE_V9_GOLD_MAX, golds, L.gold) : stdLine(SKYLINE_V9_GOLD_MAX, golds + state.perfectGold, 2 * L.gold), `${golds} of ${SKYLINE_V9_GOLD_COUNT} gold`)
  ];
}
var skylineFloorsGame = {
  ...skylineLivesGame,
  init: (seed) => ({ ...skylineLivesGame.init(seed), fullLines: 1 })
};
var skylineFloorsLevelGames = new Map;
var SKYLINE_REV_OVERCHARGE = 13;
var SKYLINE_STD_SPEC_V13 = {
  ...SKYLINE_STD_SPEC_V12,
  rev: SKYLINE_REV_OVERCHARGE,
  parts: SKYLINE_STD_SPEC_V12.parts.map((p) => p.key === "core" ? { ...p, how: `every floor counts the same, twice in Overcharge, all of it at ${SKYLINE_V12_FLOORS_FULL_AT} floors` } : p)
};
function skylineOcFloors(state) {
  return state.oc ? state.ocExtra ?? 0 : 0;
}
var skylineOverchargeGames = new Map;
var skylineHelpLevels = [
  ["Easy", SKYLINE_V12_LEVEL_RULES.easy.lines],
  ["Normal", SKYLINE_V12_LINES],
  ["Hard", SKYLINE_V12_LEVEL_RULES.hard.lines],
  ["Expert", SKYLINE_V12_LEVEL_RULES.expert.lines]
];
function skylineTargets(key) {
  const groups = new Map;
  for (const [name, lines] of skylineHelpLevels) {
    const target = lines[key];
    groups.set(target, [...groups.get(target) ?? [], name]);
  }
  return [...groups].map(([n, names]) => {
    const levels = names.join(", ").replace(/, ([^,]+)$/, " and $1");
    if (key !== "gold")
      return `${n} on ${levels}`;
    const points = Array.from({ length: 2 * n }, (_, i) => stdLine(SKYLINE_V9_GOLD_MAX, i + 1, 2 * n));
    if (points.every((p, i) => p === points[0] * (i + 1))) {
      return `${levels} give ${points[0]} points for a trim or ${points[1]} for a perfect`;
    }
    return `${levels} awards ${points[0]} points for the first trim or ${points[1]} for a first perfect (1 unit per trim, 2 per perfect, with totals for 1 to ${2 * n} units of ${points.join(", ")})`;
  }).join(key === "gold" ? " · " : ", ");
}
var SKYLINE_STD_SPEC_V14 = {
  ...SKYLINE_STD_SPEC_V13,
  rev: 14,
  parts: SKYLINE_STD_SPEC_V13.parts.map((p) => {
    switch (p.key) {
      case "core":
        return { ...p, how: `floors count twice in Overcharge, with full points at ${skylineTargets("floors")}` };
      case "perfects":
        return { ...p, how: `full points at ${skylineTargets("perfects")}` };
      case "streak":
        return { ...p, how: `your longest perfect streak earns full points at ${skylineTargets("streak")}` };
      case "gold":
        return { ...p, how: skylineTargets("gold") };
      default:
        return p;
    }
  })
};
var SKYLINE_REV_PAIRS = 15;
var SKY15 = {
  floors: 40,
  points: 5,
  lives: 3,
  rearm: 30,
  narrowQuarters: 3,
  least: 512,
  growShare: 8,
  growLeast: 32
};
var SKYLINE_PAIR_RULES = {
  easy: { cap: 61440, speedStart: 512, speedStep: 14, speedMax: 1024, snap: 1024, windFrom: null, gust: 0, first: 3, firstMore: 1, gap: 4, gapMore: 1 },
  normal: { cap: 51200, speedStart: 704, speedStep: 20, speedMax: 1472, snap: 896, windFrom: 12, gust: 320, first: 3, firstMore: 2, gap: 2, gapMore: 2 },
  hard: { cap: 40960, speedStart: 768, speedStep: 22, speedMax: 1536, snap: 896, windFrom: 8, gust: 320, first: 2, firstMore: 1, gap: 1, gapMore: 1 },
  expert: { cap: 35840, speedStart: 832, speedStep: 24, speedMax: 1664, snap: 896, windFrom: 2, gust: 448, first: 1, firstMore: 1, gap: 0, gapMore: 1 }
};
var SKYLINE_PAIR_LEVELS = ["normal", "easy", "hard", "expert"];
function skylinePairRulesOf(state) {
  return state.pairs ? SKYLINE_PAIR_RULES[SKYLINE_PAIR_LEVELS[state.pairs.lv]] : null;
}
var SKYLINE_STD_SPEC_V15 = {
  field: "skylineRev",
  rev: SKYLINE_REV_PAIRS,
  parts: [{ key: "core", label: "Floors", max: 200, how: `${SKY15.points} for every floor that lands, trimmed or not, all of it at ${SKY15.floors} floors` }]
};
var SKYLINE_V15_BAND_CURVE = bandCurve([0, SKY15.floors], [0, 200]);
function skylinePairParts(state) {
  return [stdPart(SKYLINE_STD_SPEC_V15, "core", stdLine(200, state.placed, SKY15.floors), `${state.placed} of ${SKY15.floors} floors`)];
}
var skylinePairGames = new Map;

// ../../../../../../src/lib/arcade/skyline15Look.renderer.ts
var SK15_W = 390;
var SK15_FLOOR = 36;
var SILVER = "#cfd6ea";
var STEEL_RAIL = "#ffa23f";
function sk15Frame(size) {
  const k = Math.min(size.width / SK15_W, size.height / 560);
  const W = size.width / k;
  const H = size.height / k;
  return { k, left: (SK15_W - W) / 2, W, H, tall: clamp01((H - 640) / 152) };
}
function sk15Cam(f, up) {
  const rest = Math.min(mix(392, 410, f.tall), f.H * 0.68);
  const start = f.H - 122;
  const roof = Math.max(rest, start - SK15_FLOOR * up);
  const q = start > rest ? clamp01((start - roof) / (start - rest)) : 1;
  return { z: 1, ground: roof + (up + 1) * SK15_FLOOR, roof, jib: mix(84, mix(66, 84, f.tall), q), hang: mix(150, 95, q), eye: rest - 160, back: 0 };
}
var sx = (cam, x) => SK15_W / 2 + (x - SK15_W / 2) * cam.z;
var SKY = [[0, 9, 14, 44], [0.34, 27, 26, 84], [0.6, 70, 42, 120], [0.8, 148, 66, 132], [0.93, 222, 104, 118], [1, 246, 142, 112]];
var CITY = [["skyline/city2", 48], ["skyline/city1", 0], ["skyline/city0", 50]];
var sheets = new Map;
function layCity(g, name, img, x, y, w, still) {
  const h = w * img.height / img.width;
  const m = g.getTransform();
  const wide = Math.round(w * m.a);
  if (!still || wide < 1)
    return void g.drawImage(img, x, y, w, h);
  const key = `${name}:${wide}`;
  let c = sheets.get(key);
  if (!c) {
    const made = actionCanvas(wide, h * m.a);
    if (!made)
      return void g.drawImage(img, x, y, w, h);
    made.ctx.imageSmoothingQuality = g.imageSmoothingQuality;
    made.ctx.drawImage(img, 0, 0, made.canvas.width, made.canvas.height);
    if (sheets.size >= 6)
      sheets.delete(sheets.keys().next().value);
    sheets.set(key, c = made.canvas);
  }
  g.drawImage(c, (Math.round(x * m.a + m.e) - m.e) / m.a, (Math.round(y * m.a + m.f) - m.f) / m.a, c.width / m.a, c.height / m.a);
}
function paintBack(g, f, o) {
  const high = clamp01((o.ground / 10 - 60) / 120);
  const lift = mix(-18, 0, f.tall) * (o.back > 0 ? 0 : 1);
  const hor = mix(mix(620, 860, high), o.ground - 118 * o.z, o.back) + lift;
  const sky = g.createLinearGradient(0, 0, 0, hor);
  for (const [t, r, gg, b] of SKY)
    sky.addColorStop(t, `rgb(${r},${gg},${b})`);
  g.fillStyle = sky;
  g.fillRect(f.left, 0, f.W, f.H);
  g.fillStyle = "#e8e8ff";
  for (let i = 0;i < 120; i++) {
    const y = Math.pow(actionHash(i, 2), 1.5) * hor * 0.62;
    g.globalAlpha = clamp01((0.2 + actionHash(i, 3) * 0.6) * (1 - y / (hor * 0.7)));
    const r = 0.35 + Math.pow(actionHash(i, 4), 5) * 0.9;
    g.fillRect(f.left + actionHash(i, 1) * f.W - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 1;
  const m = sk15Moon(o);
  actionGlow(g, m.x, m.y + lift, m.r * 5.2, "#ffd9c4", 0.3, 1.5);
  const moon = actionImage("skyline/moon");
  if (moon)
    g.drawImage(moon, m.x - m.r, m.y + lift - m.r, m.r * 2, m.r * 2);
  else {
    g.fillStyle = "#f0e2c8";
    g.beginPath();
    g.arc(m.x, m.y + lift, m.r, 0, Math.PI * 2);
    g.fill();
  }
  const base = mix(mix(760, 960, high) + lift, o.ground + 4, o.back);
  const size = mix(1, o.z * 2.47, o.back) * Math.max(1, f.W / 430);
  CITY.forEach(([name, down], i) => {
    const img = actionImage(name);
    const y = base + down * size;
    if (img) {
      const w = 430 * size;
      const h = w * img.height / img.width;
      layCity(g, name, img, SK15_W / 2 - w / 2, y - h, w, o.back === 0);
      if (y < f.H) {
        g.fillStyle = ["#9c5580", "#7c4678", "#552f70"][i];
        g.fillRect(f.left, y - 0.5, f.W, f.H - y + 1);
      }
    } else {
      g.fillStyle = ["#4c3172", "#38235f", "#22194c"][i];
      for (let n = -1;n < 7; n++) {
        const w = (70 + actionHash(n + 9, i) * 40) * size;
        const h = (300 + actionHash(n + 9, i + 5) * 260 - i * 60) * size;
        g.fillRect(SK15_W / 2 + (n * 66 - 215) * size, y - h, w, f.H - y + h);
      }
    }
    if (i === 0)
      actionGlow(g, 200, base - 60 * size, 420 * size, "#ff9a86", 0.18, 1.5);
  });
}
function sk15Moon(o) {
  const over = ramp(17, 26, o.up);
  const x = mix(318 + o.up * 0.5, 62 + o.up * 0.75, over);
  const r = mix(30 + Math.min(4, o.up * 0.25), 32 + Math.max(0, o.up - 26) * 0.57, over);
  return { x: mix(x, over < 0.5 ? 344 : 60, o.back), y: mix(196 + 2.55 * o.up, 142, o.back), r: mix(r, over < 0.5 ? 26 : 32, o.back) };
}
var layers = new WeakMap;
function sk15Backdrop(ctx, f, o, light = 0, home = ctx) {
  const px = Math.min(2, Math.max(1, ctx.getTransform().a || 1));
  const w = Math.ceil(f.W * px);
  const h = Math.ceil(f.H * px);
  let layer = layers.get(home);
  const lay = (q) => ctx.drawImage(q.canvas, f.left, 0, q.canvas.width / q.px, q.canvas.height / q.px);
  if (home !== ctx) {
    if (layer)
      lay(layer);
    return;
  }
  if (!layer || layer.canvas.width !== w || layer.canvas.height !== h || layer.px !== px) {
    const made = actionCanvas(w, h);
    if (!made || made.canvas.width !== w) {
      paintBack(ctx, f, o);
      return;
    }
    layers.set(ctx, layer = { ...made, key: "", px });
  }
  const key = `${o.ground.toFixed(1)}:${o.back.toFixed(3)}:${o.up.toFixed(2)}:${actionArtVersion()}`;
  if (layer.key !== key) {
    layer.key = key;
    layer.ctx.setTransform(px, 0, 0, px, -f.left * px, 0);
    paintBack(layer.ctx, f, o);
  }
  lay(layer);
  if (light > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = Math.min(1, light);
    lay(layer);
    if (light > 1) {
      ctx.globalAlpha = light - 1;
      lay(layer);
    }
    ctx.restore();
  }
}
var ROOM_W = 75;
var ROOM_H = 108;
var floors = new Map;
var floorsAt = -1;
function paintFloor(g, index, w, lit) {
  const rooms = actionImage("skyline/rooms");
  const n = Math.max(1, Math.round(w / 25));
  const b = w / n;
  for (let i = 0;i < n; i++) {
    const j = actionHash(index * 31 + 7, i) > 0.14 ? Math.floor(actionHash(index * 31 + 7, i + 50) * 14) : 6;
    if (rooms) {
      const flip = actionHash(index, i + 90) < 0.5;
      g.save();
      g.translate(i * b + (flip ? b : 0), 0);
      if (flip)
        g.scale(-1, 1);
      g.drawImage(rooms, j * ROOM_W, lit ? 0 : ROOM_H, ROOM_W, ROOM_H, 0, 0, b + 0.3, SK15_FLOOR);
      g.restore();
      continue;
    }
    g.fillStyle = SILVER;
    g.fillRect(i * b, 0, b + 0.3, SK15_FLOOR);
    g.fillStyle = lit ? j % 3 ? "#ffd95a" : "#2f58bd" : "#1a1a30";
    g.fillRect(i * b + 1.4, 2.6, Math.max(0.5, b - 2.8), SK15_FLOOR - 7.6);
  }
}
function floorPicture(index, w, lit, scale) {
  if (floorsAt !== actionArtVersion()) {
    floors.clear();
    floorsAt = actionArtVersion();
  }
  const key = `${index}:${w.toFixed(2)}:${lit ? 1 : 0}:${scale}`;
  let made = floors.get(key);
  if (!made) {
    const c = actionCanvas(w * scale, SK15_FLOOR * scale);
    if (!c || c.canvas.width < 2)
      return null;
    c.ctx.setTransform(c.canvas.width / w, 0, 0, c.canvas.height / SK15_FLOOR, 0, 0);
    paintFloor(c.ctx, index, w, lit);
    if (floors.size > 110)
      floors.delete(floors.keys().next().value);
    floors.set(key, made = c.canvas);
  }
  return made;
}
var scaleOf = (ctx, z) => Math.max(1, Math.min(3, Math.ceil((ctx.getTransform().a / z || 1) * 2) / 2));
function sk15Floor(ctx, index, x, y, w, on = 1) {
  if (w <= 0.2)
    return;
  const scale = scaleOf(ctx, 1);
  const lay = (lit, a) => {
    const pic = floorPicture(index, w, lit, scale);
    ctx.save();
    ctx.globalAlpha *= a;
    if (pic)
      ctx.drawImage(pic, x, y, w, SK15_FLOOR);
    else {
      ctx.translate(x, y);
      paintFloor(ctx, index, w, lit);
    }
    ctx.restore();
  };
  if (on < 1)
    lay(false, 1);
  if (on > 0.01)
    lay(true, on);
}
function sk15Deck(ctx, x, y, w, eye, colour, rim) {
  const rise = Math.max(0, (y - eye) * 0.0683);
  if (rise < 0.6 || w < 2)
    return;
  const lean = Math.min(w * 0.034 + 1, 12);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + 0.4);
  ctx.lineTo(x + lean, y - rise);
  ctx.lineTo(x + w - lean, y - rise);
  ctx.lineTo(x + w, y + 0.4);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 0.7, y);
  ctx.lineTo(x + lean, y - rise);
  ctx.moveTo(x + w - 0.7, y);
  ctx.lineTo(x + w - lean, y - rise);
  ctx.stroke();
}
function sk15Steel(ctx, x, y, w) {
  if (w < 0.5)
    return;
  const img = actionImage("skyline/brace");
  const n = Math.max(1, Math.round(w / 26));
  const b = w / n;
  for (let i = 0;i < n; i++) {
    if (img)
      ctx.drawImage(img, x + i * b, y, b, SK15_FLOOR);
    else {
      ctx.strokeStyle = "#f06a12";
      ctx.lineWidth = 2.6;
      ctx.strokeRect(x + i * b + 1.3, y + 1.3, Math.max(0, b - 2.6), SK15_FLOOR - 2.6);
      ctx.beginPath();
      ctx.moveTo(x + i * b + 2, y + 2);
      ctx.lineTo(x + (i + 1) * b - 2, y + SK15_FLOOR - 2);
      ctx.moveTo(x + (i + 1) * b - 2, y + 2);
      ctx.lineTo(x + i * b + 2, y + SK15_FLOOR - 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = STEEL_RAIL;
  ctx.fillRect(x, y, w, 1.6);
}
var JIB_TILE = 115;
function sk15Jib(ctx, f, y, lit) {
  const jib = actionImage("skyline/jib");
  if (jib)
    for (let x = f.left - (f.left % JIB_TILE + JIB_TILE) % JIB_TILE;x < f.left + f.W; x += JIB_TILE)
      ctx.drawImage(jib, x, y - 12, JIB_TILE + 0.3, 24);
  else {
    ctx.strokeStyle = "#e79a18";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const d of [-8.5, 8.5]) {
      ctx.moveTo(f.left, y + d);
      ctx.lineTo(f.left + f.W, y + d);
    }
    for (let x = f.left;x < f.left + f.W; x += 38) {
      ctx.moveTo(x, y + 8.5);
      ctx.lineTo(x + 19, y - 8.5);
      ctx.lineTo(x + 38, y + 8.5);
    }
    ctx.stroke();
  }
  const cx = SK15_LAMPS_X;
  const off = actionImage("skyline/lamps0");
  const on = actionImage("skyline/lamps3");
  if (off)
    ctx.drawImage(off, cx - 35, y - 11.5, 70, 23);
  else {
    ctx.fillStyle = "#20131f";
    ctx.fillRect(cx - 32, y - 10, 64, 20);
  }
  for (let i = 0;i < SKY15.lives; i++) {
    const a = clamp01(lit - i);
    const x = cx + (i - 1) * 20.2;
    if (!off) {
      ctx.fillStyle = "#3a1a20";
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (a <= 0)
      continue;
    const from = i === 0 ? 0 : 24.9 + (i - 1) * 20.2;
    const to = i === 2 ? 70 : 24.9 + i * 20.2;
    ctx.save();
    ctx.globalAlpha *= a;
    if (on)
      ctx.drawImage(on, from / 70 * on.width, 0, (to - from) / 70 * on.width, on.height, cx - 35 + from, y - 11.5, to - from, 23);
    else {
      ctx.fillStyle = "#ff2a20";
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    actionGlow(ctx, x, y, 17, "#ff1c10", 0.55 * a);
    actionGlow(ctx, x, y, 4.5, "#ff8a70", 0.5 * a, 1.5);
  }
}
var SK15_LAMPS_X = 339;
function sk15Sock(ctx, x, y, blow, t) {
  const dir = blow < 0 ? -1 : 1;
  const b = Math.max(0.2, Math.min(0.98, Math.abs(blow)));
  ctx.strokeStyle = "#8f97ad";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 30);
  ctx.stroke();
  const at = (i) => ({ x: x + dir * (1 + i * 8.2 * b), y: y - 27.5 + Math.pow(i / 5, 1.6) * 16 * (1.15 - b) - Math.sin(i * 1.7 - t * 9) * 0.9 * b * (i / 3) });
  for (let i = 0;i < 5; i++) {
    const p = at(i);
    const q = at(i + 1);
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = -(q.y - p.y) / l;
    const ny = (q.x - p.x) / l;
    const r0 = 6 - i * 0.7;
    const r1 = r0 - 0.7;
    ctx.fillStyle = i % 2 ? "#dcd8e4" : "#f4511c";
    ctx.beginPath();
    ctx.moveTo(p.x + nx * r0, p.y + ny * r0);
    ctx.lineTo(q.x + nx * r1, q.y + ny * r1);
    ctx.lineTo(q.x - nx * r1, q.y - ny * r1);
    ctx.lineTo(p.x - nx * r0, p.y - ny * r0);
    ctx.fill();
    ctx.fillStyle = "rgba(40,10,50,.34)";
    ctx.beginPath();
    const s = ny * dir >= 0 ? 1 : -1;
    ctx.moveTo(p.x + nx * r0 * s * dir, p.y + ny * r0 * s * dir);
    ctx.lineTo(q.x + nx * r1 * s * dir, q.y + ny * r1 * s * dir);
    ctx.lineTo(q.x + nx * r1 * 0.2 * s * dir, q.y + ny * r1 * 0.2 * s * dir);
    ctx.lineTo(p.x + nx * r0 * 0.2 * s * dir, p.y + ny * r0 * 0.2 * s * dir);
    ctx.fill();
  }
}
var cone;
function sk15Cone(ctx, x, y, len, a) {
  if (a <= 0.01 || len < 20)
    return;
  if (cone === undefined) {
    const made = actionCanvas(96, 128);
    if (made && made.canvas.width === 96) {
      const img = made.ctx.createImageData(96, 128);
      for (let v = 0;v < 128; v++) {
        const t = (v + 0.5) / 128;
        const half = 0.03 + t * 0.9;
        const down = t < 0.35 ? mix(0.6, 0.24, t / 0.35) : mix(0.24, 0, (t - 0.35) / 0.65);
        for (let u = 0;u < 96; u++) {
          const d = Math.abs((u - 47.5) / 48);
          const i = (v * 96 + u) * 4;
          img.data[i] = 255;
          img.data[i + 1] = 232;
          img.data[i + 2] = 204;
          img.data[i + 3] = 255 * down * (1 - ramp(half - 0.05, half + 0.05, d));
        }
      }
      made.ctx.putImageData(img, 0, 0);
      cone = made.canvas;
    } else
      cone = null;
  }
  if (!cone)
    return;
  const half = len * 0.46;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(cone, x - half, y, half * 2, len);
  if (a > 1) {
    ctx.globalAlpha = Math.min(1, a - 1);
    ctx.drawImage(cone, x - half, y, half * 2, len);
  }
  ctx.restore();
}
function sk15Trolley(ctx, x, jib, light) {
  const img = actionImage("skyline/trolley");
  if (img)
    ctx.drawImage(img, x - 17, jib + 6.5, 34, 17);
  else {
    ctx.fillStyle = "#59627c";
    ctx.fillRect(x - 15, jib + 10, 30, 6);
  }
  actionGlow(ctx, x, jib + 23, 48, "#fff0cf", light, 2);
  actionGlow(ctx, x, jib + 23, 17, "#ffffff", light, 1.5);
  actionGlow(ctx, x, jib + 23, 12, "#ffffff", light, 1.5);
}
function sk15Street(ctx, f, cam, wide, front = false) {
  if (cam.ground - 290 * cam.z > f.H)
    return;
  const near = actionImage(front ? "skyline/streetfront" : "skyline/street");
  const far = actionImage(front ? "skyline/widefront" : "skyline/wide");
  const spread = f.W > SK15_W + 2 ? 1 : wide;
  const street = (img, up) => {
    const h = SK15_W * img.height / img.width;
    const put = (g, x, y, z) => g.drawImage(img, x, y, SK15_W * z, h * z);
    if (cam.z === 1)
      kept(ctx, `sk:street:${front}`, 0, cam.ground - up, [0, 0, SK15_W, h], (g) => put(g, 0, 0, 1));
    else
      put(ctx, sx(cam, 0), cam.ground - up * cam.z, cam.z);
  };
  if (front) {
    if (near && spread < 1)
      street(near, 86);
    if (far && spread > 0) {
      const k = cam.z / 0.66;
      ctx.save();
      ctx.globalAlpha *= spread;
      ctx.drawImage(far, SK15_W / 2 - 350 * k, cam.ground - 52.6 * k, 700 * k, 700 * k * far.height / far.width);
      ctx.restore();
    }
    return;
  }
  if (spread < 1) {
    if (near)
      street(near, 286);
    else {
      ctx.fillStyle = "#1c1a30";
      ctx.fillRect(f.left, cam.ground + 14, f.W, f.H);
      ctx.fillStyle = "#6d6a7c";
      ctx.fillRect(f.left, cam.ground, f.W, 14);
    }
  }
  if (spread > 0 && far) {
    const k = cam.z / 0.66;
    ctx.save();
    ctx.globalAlpha *= spread;
    const w = 700 * k;
    const h = w * far.height / far.width;
    ctx.drawImage(far, SK15_W / 2 - w / 2, cam.ground - 252.6 * k, w, h);
    const foot = cam.ground - 252.6 * k + h;
    if (foot < f.H) {
      ctx.fillStyle = "#17121f";
      ctx.fillRect(f.left, foot - 1, f.W, f.H - foot + 2);
    }
    ctx.restore();
  }
}
function sk15Dust(ctx, x, y, size, a, seed, colour = "#d8a496") {
  if (a <= 0.01)
    return;
  for (let i = 0;i < 5; i++) {
    const r = size * (0.34 + actionHash(seed, i) * 0.3);
    puff(ctx, x + (actionHash(seed, i + 10) - 0.5) * size * 0.9, y + (actionHash(seed, i + 20) - 0.6) * size * 0.5, r, a * (0.5 + actionHash(seed, i + 30) * 0.5), colour);
  }
}
var puffs = new Map;
function puff(ctx, x, y, r, a, colour) {
  let img = puffs.get(colour);
  if (img === undefined) {
    const made = actionCanvas(64, 64);
    if (made) {
      const n = parseInt(colour.slice(1), 16);
      const rgb = `${n >> 16},${n >> 8 & 255},${n & 255}`;
      const g = made.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, `rgba(${rgb},.8)`);
      g.addColorStop(0.5, `rgba(${rgb},.42)`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      made.ctx.fillStyle = g;
      made.ctx.fillRect(0, 0, 64, 64);
    }
    puffs.set(colour, img = made?.canvas ?? null);
  }
  if (!img)
    return;
  const was = ctx.globalAlpha;
  ctx.globalAlpha = was * Math.min(1, a);
  ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = was;
}
function sk15Sparks(ctx, x, y, t, seed, n, speed, colour = "#ffd98a", up = 0.6) {
  const life = 0.55;
  if (t < 0 || t > life)
    return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0;i < n; i++) {
    const a = actionHash(seed, i) * Math.PI * 2;
    const v = speed * (0.4 + actionHash(seed, i + 40) * 0.8);
    const vx = Math.cos(a) * v;
    const vy = Math.sin(a) * v - speed * up;
    if (t > life * (0.5 + actionHash(seed, i + 80) * 0.5))
      continue;
    const at = (q) => [x + vx * q, y + vy * q + 420 * q * q];
    const [ax, ay] = at(t);
    const [bx, by] = at(Math.max(0, t - 0.035));
    ctx.moveTo(bx, by);
    ctx.lineTo(ax, ay);
  }
  ctx.globalAlpha = 1 - (t / life) ** 2;
  ctx.stroke();
  ctx.restore();
}
var memories = new WeakMap;
var SK15_SOCK_X = 266;
function sk15Haze(ctx, f, cam) {
  const a = ramp(f.H + 40, f.H + 300, cam.ground) * (1 - cam.back);
  if (a <= 0.01)
    return;
  const g = ctx.createLinearGradient(0, f.H - 210, 0, f.H);
  g.addColorStop(0, "rgba(26,20,64,0)");
  g.addColorStop(1, `rgba(26,20,64,${0.46 * a})`);
  ctx.fillStyle = g;
  ctx.fillRect(f.left, f.H - 210, f.W, 210);
}

// look.ts
import { hanging, swayOf, windAt } from "./sim.js";
var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
var mix2 = (a, b, t) => a + (b - a) * t;
var ease = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
var TAU2 = Math.PI * 2;
var hash = (n, k = 0) => {
  let x = (Math.imul((n | 0) + 1, 2654435761) ^ Math.imul(k + 7, 2246822507)) >>> 0;
  x = Math.imul(x ^ x >>> 15, 739982445) >>> 0;
  return ((x ^ x >>> 13) >>> 0) / 4294967296;
};
var W = 390;
function body(g, i, x, y, w, k, on = 1) {
  if (w <= 0.5)
    return;
  if (k === 0) {
    sk15Floor(g, i, x, y, w, on);
    g.save();
    g.globalCompositeOperation = "source-atop";
    g.restore();
    const q = g.createLinearGradient(x, y, x, y + SK15_FLOOR);
    q.addColorStop(0, "rgba(150,236,255,.62)");
    q.addColorStop(0.45, "rgba(96,190,236,.34)");
    q.addColorStop(1, "rgba(120,220,255,.56)");
    g.fillStyle = q;
    g.fillRect(x, y + 2.5, w, SK15_FLOOR - 5);
    g.save();
    g.beginPath();
    g.rect(x, y, w, SK15_FLOOR);
    g.clip();
    g.fillStyle = "rgba(235,252,255,.34)";
    for (let a = -10;a < w + 20; a += 50) {
      const b = x + a + hash(i, a | 0) * 14;
      g.beginPath();
      g.moveTo(b + 16, y);
      g.lineTo(b + 27, y);
      g.lineTo(b + 9, y + SK15_FLOOR);
      g.lineTo(b - 2, y + SK15_FLOOR);
      g.fill();
    }
    g.restore();
    g.fillStyle = "#e9fbff";
    g.fillRect(x, y, w, 2);
    g.fillRect(x, y + SK15_FLOOR - 2.4, w, 2.4);
    g.fillRect(x, y, 1.6, SK15_FLOOR);
    g.fillRect(x + w - 1.6, y, 1.6, SK15_FLOOR);
  } else if (k === 1)
    sk15Floor(g, i, x, y, w, on);
  else {
    sk15Floor(g, i, x, y, w, on);
    const n = Math.max(1, Math.round(w / 25)), b = w / n, st = (sx, sy, sw, sh, c = "#8d7f83") => {
      g.fillStyle = c;
      g.fillRect(sx, sy, sw, sh);
    };
    for (let j = 0;j <= n; j++) {
      const c = clamp(x + j * b - 4, x, x + w - 8);
      st(c, y + 6, 8, SK15_FLOOR - 15, "#877a80");
      st(c, y + 6, 1.6, SK15_FLOOR - 15, "#b9aeb0");
      st(c + 6.4, y + 6, 1.6, SK15_FLOOR - 15, "#574c5c");
    }
    st(x, y, w, 8, "#a99da0");
    st(x, y, w, 2, "#d8cfcd");
    st(x, y + 7, w, 1.4, "#4d4254");
    st(x, y + SK15_FLOOR - 11, w, 11, "#93868a");
    st(x, y + SK15_FLOOR - 11, w, 1.8, "#cfc4c3");
    st(x, y + SK15_FLOOR - 2, w, 2, "#51465a");
    g.fillStyle = "rgba(60,48,66,.55)";
    for (let j = 0.5;j < n; j++)
      g.fillRect(x + j * b + (hash(i, j | 0) - 0.5) * 6, y + SK15_FLOOR - 9, 1.2, 7);
  }
}
var steel = (g, x, y, w, eye) => {
  if (w < 1.5)
    return;
  sk15Deck(g, x, y, w, eye, "#2e1248", "#c0561c");
  sk15Steel(g, x, y, w);
};
function setback(g, f, y, eye, a) {
  const [L, R] = f.set, { x, w } = f, q = (x0, x1, s) => {
    if (x1 - x0 < 4)
      return;
    g.fillStyle = "#cfd6ea";
    g.fillRect(x0, y + SK15_FLOOR - 6 * a, x1 - x0, 6 * a);
    for (let p = x0 + 5;p < x1 - 4; p += 9) {
      const r = (4 + hash(p | 0, 3) * 3.5) * a;
      g.fillStyle = hash(p | 0) < 0.5 ? "#2f7a4a" : "#3f9a58";
      g.beginPath();
      g.arc(p, y + SK15_FLOOR - 6 - r * 0.7, r, 0, TAU2);
      g.fill();
      g.fillStyle = "rgba(255,232,150,.5)";
      g.beginPath();
      g.arc(p - r * 0.3, y + SK15_FLOOR - 6 - r, r * 0.35, 0, TAU2);
      g.fill();
    }
  };
  g.save();
  g.beginPath();
  g.rect(-400, y + SK15_FLOOR - SK15_FLOOR * a - 12, 1200, SK15_FLOOR * a + 13);
  g.clip();
  const top = y + SK15_FLOOR * (1 - a);
  sk15Deck(g, x, top, w, eye, "#4b4f82", "#ffffff");
  const gr = g.createLinearGradient(0, top, 0, top + SK15_FLOOR);
  gr.addColorStop(0, "#f3f5ff");
  gr.addColorStop(1, "#a9b2d2");
  g.fillStyle = gr;
  g.fillRect(x, top, w, SK15_FLOOR);
  g.fillStyle = "#6b7398";
  for (let r = 0;r < 4; r++)
    g.fillRect(x + 5, top + 8 + r * 6, w - 10, 2.6);
  g.fillStyle = "#fff";
  g.fillRect(x, top, w, 2.4);
  g.restore();
  q(L, x, -1);
  q(x + w, R, 1);
}
function memory() {
  return { lean: 0, vel: 0, read: 0, up: 0, tro: 195, sock: 0.22, thud: 0, thudV: 0, dip: 0, puffs: [], line: [], taps: [], last: null, free: null, lampAt: -9, seen: new Set, slot: 1, slotAt: -9 };
}
function follow(m, f) {
  const p = m.last, dt = 1 / 60, top = f.stack.length - 1;
  if (!p) {
    m.up = top;
    m.tro = f.hang?.x ?? 195;
  }
  let want = 0, stiff = 60, soft = 9;
  if (f.lean) {
    const age = (f.t - f.lean.t0) / f.lean.hold;
    want = f.lean.side * mix2(0.011, 0.03, age * age) * clamp(0.75 + Math.abs(f.lean.pull) / 160, 0.75, 1.35);
    if (age > 0.72)
      want += Math.sin(f.t * 47) * 0.0014;
    stiff = 34;
    soft = 7;
  } else {
    stiff = 95;
    soft = 4.6;
  }
  m.vel += ((want - m.lean) * stiff - m.vel * soft) * dt;
  m.lean += m.vel * dt;
  m.thudV += (-m.thud * 420 - m.thudV * 22) * dt;
  m.thud += m.thudV * dt;
  m.up += (top - m.up) * (1 - Math.pow(0.9, 1));
  const k = f.hang?.k ?? 1;
  m.dip += ((f.hang ? [0.6, 2, 4.6][k] : 0) - m.dip) * 0.12;
  const x = f.hang ? f.hang.x : f.mid + f.dir * 140;
  m.tro += (x - m.tro) * (f.hang ? 0.45 : f.fly?.t > 0.08 ? 0.2 : 0);
  const blow = f.soon ? clamp(f.soon / 210, -0.98, 0.98) : 0.2 * Math.sign(m.sock || 1);
  m.sock += (blow - m.sock) * 0.1;
  if (f.tap) {
    m.taps.push({ t: f.t });
    if (p?.hang)
      m.free = { t: f.t, x: p.hang.x, v: p.hang.v };
  }
  if (p && f.i !== p.i)
    m.slotAt = f.t;
  if (f.fly?.land && !p?.fly?.land) {
    m.thudV += [22, 46, 86][f.fly.k];
    m.puffs.push({ t: f.t, x: f.fly.x - f.fly.w / 2, up: top + 1, s: -1, k: f.fly.k }, { t: f.t, x: f.fly.x + f.fly.w / 2, up: top + 1, s: 1, k: f.fly.k });
  }
  if (f.fly?.land && Math.abs(f.fly.v) > 40)
    m.puffs.push({ t: f.t, x: f.fly.x - Math.sign(f.fly.v) * f.fly.w / 2, up: top + 1, s: -Math.sign(f.fly.v), k: -1 });
  if (p && f.stack.length > p.stack.length) {
    const own = [...f.stack].reverse().find((q) => !q.set), at = f.stack.indexOf(own);
    if (!f.lean && !(f.level && f.level.t === f.t))
      m.line.push({ t: f.t, x: own.x, w: own.w, up: at, big: false });
  }
  if (f.level && f.level !== p?.level && f.level.t !== p?.level?.t) {
    const own = [...f.stack].reverse().find((q) => !q.set);
    m.line.push({ t: f.t, x: own.x, w: own.w, up: f.stack.indexOf(own), big: true, all: own.roof });
    const low = f.stack[f.level.at];
    if (low)
      m.line.push({ t: f.t + 0.06, x: low.x, w: low.w, up: f.level.at, big: true, all: low.roof });
  }
  if (p && f.lamps < p.lamps)
    m.lampAt = f.t;
  m.last = f;
  if (m.puffs.length > 60)
    m.puffs.splice(0, 20);
}
var bow = (m, n, top) => {
  const span = Math.min(9, top), lo = top - span;
  return m.lean * ease(lo, top, n);
};
function place(m, top) {
  const out = [];
  let dx = 0;
  for (let n = top;n >= Math.max(0, top - 26); n--) {
    const a = bow(m, n, top);
    out[n] = { dx, a };
    dx -= a * SK15_FLOOR;
  }
  return out;
}
async function ready() {
  preloadActionArt("skyline");
  await document.fonts.load("800 20px Archivo");
  for (let i = 0;i < 200; i++) {
    await new Promise((ok) => setTimeout(ok, 25));
    if (actionImage("skyline/rooms") && actionImage("skyline/jib") && actionImage("skyline/lamps3") && actionImage("skyline/trolley") && actionImage("skyline/street") && actionImage("skyline/streetfront") && actionImage("skyline/moon") && actionImage("skyline/city0") && actionImage("skyline/city1") && actionImage("skyline/city2") && actionImage("skyline/brace") && actionImage("skyline/lobby200"))
      break;
  }
}
function stage(H, ss) {
  const cv = document.createElement("canvas");
  cv.width = Math.round(W * ss);
  cv.height = Math.round(H * ss);
  return { cv, g: cv.getContext("2d"), ss, H };
}
function view(s, q = 0) {
  const dt = q / 60, h = s.fly && s.fly.land === null ? null : hanging(s), fly = s.fly && { ...s.fly, t: s.fly.t + dt, x: s.fly.x + s.fly.v * dt };
  return { t: s.t + dt, i: s.i, ups: s.ups, mid: s.mid, dir: s.dir, roof: s.roof, hang: h && { ...h, x: h.x + h.v * dt, t: s.hangT + dt }, fly, stack: s.stack, lean: s.lean, level: s.level, lamps: s.lamps, pieces: s.pieces.slice(-8), tap: false, wind: windAt(s), soon: windAt(s, s.t + 0.3), sway: swayOf(s, s.t + dt) };
}
function draw2(S, f, m, c) {
  const { H, g } = S, t = f.t, F = sk15Frame({ width: W, height: H }), cam = sk15Cam(F, m.up), top = f.stack.length - 1;
  g.setTransform(S.ss * F.k, 0, 0, S.ss * F.k, -F.left * F.k * S.ss, 0);
  g.globalAlpha = 1;
  sk15Backdrop(g, F, { ground: cam.ground, back: 0, z: 1, up: m.up });
  const yOf = (n) => cam.ground - (n + 1) * SK15_FLOOR, eye = cam.eye, roofMid = (f.roof[0] + f.roof[1]) / 2;
  if (f.wind) {
    g.save();
    g.lineCap = "round";
    const d = Math.sign(f.wind), a = Math.min(1.5, Math.abs(f.wind) / 130);
    for (let i = 0;i < 26; i++) {
      const ph = (hash(i) + t * (0.5 + hash(i, 1) * 0.5) * a) % 1, x = d > 0 ? mix2(-90, 470, ph) : mix2(470, -90, ph), y = cam.jib + 40 + hash(i, 2) * (cam.roof - cam.jib + 120) + Math.sin(ph * 9 + i) * 5, l = 26 + hash(i, 3) * 60;
      g.strokeStyle = "#dfe6ff";
      g.globalAlpha = Math.min(0.8, 0.42 * a) * Math.sin(Math.PI * ph);
      g.lineWidth = 1 + hash(i, 4);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x - d * l / 2, y - 3, x - d * l, y);
      g.stroke();
    }
    g.restore();
  }
  sk15Cone(g, m.tro, cam.jib + 22, cam.roof - cam.jib + 22, 1);
  sk15Street(g, F, cam, 0);
  const P = place(m, top), low = Math.max(0, Math.floor((cam.ground - F.H) / SK15_FLOOR) - 1);
  const sw = (n) => f.sway * Math.pow(clamp(n / Math.max(1, top)), 1.5);
  const at = (n, fn) => {
    const q = P[n] ?? { dx: 0, a: 0 };
    g.save();
    g.translate(roofMid + q.dx + sw(n), yOf(n) + SK15_FLOOR / 2 + (top - n < 12 ? m.thud * (1 - (top - n) / 12) : 0));
    g.rotate(q.a);
    g.translate(-roofMid, -yOf(n) - SK15_FLOOR / 2);
    fn();
    g.restore();
  };
  for (let n = low;n <= top; n++) {
    const b = f.stack[n], y = yOf(n);
    at(n, () => {
      if (n === 0) {
        const img = actionImage("skyline/lobby200");
        sk15Deck(g, b.x, y, b.w, eye, "#3c3a63", "#aeb4d6");
        if (img)
          g.drawImage(img, b.x - 10, y - 4, b.w + 20, 42);
        return;
      }
      if (b.set)
        return setback(g, b, y, eye, ease(0, 0.4, t - (b.born ?? -9)));
      const [L, R] = b.roof, open = b.born ? ease(0, 0.2, t - b.born) : 1, wl = (b.x - L) * open, wr = (R - b.x - b.w) * open;
      g.fillStyle = "rgba(20,8,48,.22)";
      g.fillRect(b.x, y + SK15_FLOOR, b.w, 2.4);
      sk15Deck(g, b.x, y, b.w, eye, n === top ? ["#2f6c8c", "#34386a", "#5b5162"][b.k] : "#2b2a56", ["#e9fbff", "#c9cfe8", "#d8cfcd"][b.k]);
      g.save();
      if (b.off) {
        g.beginPath();
        g.rect(b.x, y - 14, b.w, SK15_FLOOR + 14);
        g.clip();
      }
      body(g, b.i, b.x - (b.off ?? 0), y, b.off ? b.w + b.off : b.w, b.k);
      g.restore();
      const done = ease(1.4, 2.6, m.up - n);
      for (const [fx, fw, id] of [[b.x - wl, wl, 300], [b.x + b.w, wr, 600]]) {
        if (done < 1)
          steel(g, fx, y, fw, eye);
        if (done > 0 && fw > 1.5) {
          g.save();
          g.globalAlpha = done;
          sk15Deck(g, fx, y, fw, eye, "#2b2a56", "#c9cfe8");
          sk15Floor(g, id + n, fx, y, fw, done);
          g.restore();
        }
      }
      if (b.torn) {
        const e = b.torn > 0 ? R : L;
        g.fillStyle = "#1a1030";
        for (let j = 0;j < 6; j++) {
          const d = 2 + hash(b.i, j) * 7;
          g.beginPath();
          g.moveTo(e, y + j * 6);
          g.lineTo(e - b.torn * d, y + j * 6 + 3);
          g.lineTo(e, y + j * 6 + 6);
          g.fill();
        }
      }
    });
  }
  if (f.lean) {
    const age = (t - f.lean.t0) / f.lean.hold, n = f.lean.at, b = f.stack[n];
    if (b)
      at(n, () => {
        const x = f.lean.side > 0 ? f.lean.base[1] : f.lean.base[0], y = yOf(n) + SK15_FLOOR, len = f.lean.over.at(-1);
        g.save();
        g.lineCap = "round";
        g.lineJoin = "round";
        const grow = ease(0.1, 1, age);
        for (let j = 0;j < 3; j++) {
          g.strokeStyle = j ? "rgba(20,8,34,.85)" : "rgba(20,8,34,.95)";
          g.lineWidth = 2.6 - j * 0.6;
          g.beginPath();
          let px = x + (j - 1) * 7, py = y;
          g.moveTo(px, py);
          for (let q = 0;q < 5 * grow * (j ? 0.7 : 1.15); q++) {
            px += (hash(b.i, q + j * 9) - 0.5) * 11;
            py -= 7;
            g.lineTo(px, py);
          }
          g.stroke();
        }
        g.restore();
        actionGlow(g, x, y, 16 + 26 * age, "#ff7a2a", 0.35 + 0.6 * age);
        for (let q = 0;q < 3; q++) {
          const per = mix2(0.6, 0.22, age), ph = t + q * per * 0.37, k = Math.floor(ph / per);
          if (hash(k, q) < 0.35 + age * 0.6)
            sk15Sparks(g, x, y, ph % per, k * 7 + q, 3 + (age * 6 | 0), 60 + 80 * age, "#ffb060", 0.1);
        }
      });
  }
  const fly = f.fly;
  if (fly) {
    const T = fly.land === null ? clamp(fly.t / 0.28) : 1, y = yOf(top + 1) - (1 - T * T) * cam.hang, x = fly.x - fly.w / 2, tilt = fly.land === null ? clamp(fly.v / 300, -1, 1) * -0.05 * Math.sin(Math.PI * T) : m.lean;
    g.save();
    if (fly.land !== null)
      g.translate(f.sway, 0);
    if (fly.land !== null) {
      g.fillStyle = "rgba(255,220,150,.9)";
      for (let j = 0;j < 1; j++)
        actionGlow(g, fly.x + Math.sign(fly.v) * fly.w / 2, y + SK15_FLOOR, 20, "#ffc070", clamp(Math.abs(fly.v) / 160) * 0.8);
      if (Math.abs(fly.v) > 45)
        sk15Sparks(g, fly.x - Math.sign(fly.v) * fly.w / 2, y + SK15_FLOOR, t * 4 % 0.3, t * 20 | 0, 6, 100, "#ffd98a", 0.2);
    }
    g.save();
    g.translate(fly.land === null ? fly.x : roofMid, y + SK15_FLOOR / 2 + (fly.land === null ? 0 : m.thud));
    g.rotate(tilt);
    g.translate(-(fly.land === null ? fly.x : roofMid), -y - SK15_FLOOR / 2);
    sk15Deck(g, x, y, fly.w, eye, ["#7fc6e0", "#82849a", "#9a8f92"][fly.k], "#eef4ff");
    body(g, fly.i, x, y, fly.w, fly.k);
    g.restore();
    g.restore();
  }
  g.save();
  g.translate(f.sway, 0);
  for (const p of f.pieces) {
    const a = t - p.at;
    if (a < 0 || a > 1.7)
      continue;
    const y0 = yOf(p.up), y = y0 + SK15_FLOOR / 2 + 40 * a + 640 * a * a, x = p.x + p.w / 2 + p.dir * (p.lost ? 60 : 34) * a, turn = p.dir * (a * 1.5 + a * a * 1.3);
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    sk15Deck(g, -p.w / 2, -SK15_FLOOR / 2, p.w, -SK15_FLOOR / 2 - 130, "#4b5282", "#c9d1ea");
    body(g, p.i, -p.w / 2, -SK15_FLOOR / 2, p.w, p.k, clamp(1 - a * 2));
    g.restore();
    if (!p.lost) {
      const ex = p.dir > 0 ? p.x : p.x + p.w;
      sk15Sparks(g, ex, y0 + SK15_FLOOR / 2, a, p.i, 12, 150, "#ffcf9a", 0.3);
      sk15Dust(g, ex + p.dir * a * 30, y0 + SK15_FLOOR * 0.7 + a * 60, 26 + a * 60, 0.55 * (1 - a / 0.8), p.i);
    }
  }
  g.restore();
  sk15Street(g, F, cam, 0, true);
  g.save();
  g.translate(f.sway, 0);
  for (const q of m.puffs) {
    const a = t - q.t;
    if (a < 0 || a > 0.6)
      continue;
    const y = yOf(q.up) + SK15_FLOOR, big = q.k < 0 ? 0.45 : [0.6, 1, 1.7][q.k];
    sk15Dust(g, q.x + q.s * (3 + a * 30 * big), y - 2, (13 + a * 34) * big, 0.42 * (1 - a / 0.6), q.x * 7 | 0);
  }
  for (const q of m.line) {
    const a = (t - q.t) / (q.big ? 0.8 : 0.45);
    if (a < 0 || a > 1)
      continue;
    const y = yOf(q.up) + SK15_FLOOR, [l, r] = q.big ? q.all : [q.x, q.x + q.w];
    g.save();
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 1 - a;
    g.fillStyle = "#ffe39a";
    const h = q.big ? 4 : 2.4;
    g.fillRect(l, y - h / 2, r - l, h);
    if (q.big) {
      g.globalAlpha = 0.35 * (1 - a);
      g.fillRect(l, y - SK15_FLOOR, r - l, SK15_FLOOR);
    }
    g.restore();
    for (const e of [l, r]) {
      actionGlow(g, e, y, q.big ? 52 : 26, "#ffd070", (q.big ? 0.95 : 0.6) * (1 - a));
      sk15Sparks(g, e, y, t - q.t, e * 3 | 0, q.big ? 14 : 5, q.big ? 170 : 110);
    }
  }
  g.restore();
  const jib = cam.jib + m.dip, h = f.hang, lower = h ? ease(0, 0.24, h.t) : 1;
  const rig = (k, x, foot, w, tilt) => {
    const mid = x, hook = foot - SK15_FLOOR - 37, n = [1, 2, 4][k], bar = Math.min(w * 0.62, 110);
    g.strokeStyle = k === 2 ? "rgba(214,208,232,.95)" : "rgba(196,190,222,.8)";
    g.lineWidth = [1, 1.3, 2.2][k];
    g.beginPath();
    for (let j = 0;j < n; j++) {
      const s = (j - (n - 1) / 2) * (k === 2 ? 5.5 : 7);
      g.moveTo(m.tro + s, jib + 22);
      g.lineTo(mid + s, hook - 11);
    }
    g.stroke();
    g.save();
    g.translate(mid, hook);
    g.rotate(tilt);
    const big = k === 2 ? 1.45 : k === 0 ? 0.8 : 1;
    g.fillStyle = "#ffb545";
    g.beginPath();
    g.roundRect(-7.5 * big, -12 * big, 15 * big, 9 * big, 2);
    g.fill();
    g.fillStyle = "#f0a02c";
    g.fillRect(-bar / 2, -2 * big, bar, 4 * big);
    g.fillStyle = "#ffc765";
    g.fillRect(-bar / 2, -2 * big, bar, 1.5 * big);
    g.strokeStyle = "rgba(222,218,240,.9)";
    g.lineWidth = [0.9, 1.1, 2][k];
    g.beginPath();
    for (const d of [-1, 1]) {
      g.moveTo(d * (bar / 2 - 2), 2);
      g.lineTo(d * Math.max(1, w / 2 - 4), foot - SK15_FLOOR - hook);
      if (k === 2) {
        g.moveTo(d * (bar / 2 - 2), 2);
        g.lineTo(d * w * 0.22, foot - SK15_FLOOR - hook);
      }
    }
    g.stroke();
    g.restore();
  };
  if (h) {
    const foot = mix2(Math.min(jib + 158, cam.roof - cam.hang), cam.roof - cam.hang, lower), tilt = clamp(h.v / 300, -1, 1) * -0.045;
    rig(h.k, h.x, foot, h.w, tilt);
    g.save();
    g.translate(h.x, foot - SK15_FLOOR - 37);
    g.rotate(tilt);
    g.translate(-h.x, -(foot - SK15_FLOOR - 37));
    sk15Deck(g, h.x - h.w / 2, foot - SK15_FLOOR, h.w, eye, ["#7fc6e0", "#82849a", "#9a8f92"][h.k], "#eef4ff");
    body(g, f.i, h.x - h.w / 2, foot - SK15_FLOOR, h.w, h.k);
    g.restore();
  } else if (m.free) {
    const a = t - m.free.t, x = m.free.x + m.free.v * 0.35 * Math.sin(Math.min(a, 1) * 3), y = cam.roof - cam.hang - SK15_FLOOR - 37 - 60 * ease(0, 0.4, a);
    g.strokeStyle = "rgba(196,190,222,.8)";
    g.lineWidth = 1.2;
    g.beginPath();
    for (const s of [-3.5, 3.5]) {
      g.moveTo(m.tro + s, jib + 22);
      g.lineTo(x + s, y - 11);
    }
    g.stroke();
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin(a * 7) * 0.12);
    g.fillStyle = "#ffb545";
    g.fillRect(-7.5, -12, 15, 8);
    g.fillStyle = "#f0a02c";
    g.fillRect(-46, -2, 92, 4);
    g.restore();
  }
  {
    const s = 1 - ease(0, 0.3, t - m.slotAt);
    let x = 14;
    for (let n = 1;n <= 2; n++) {
      const q = c.floors[f.i + n], w = q.w * 0.34, xx = x + (n === 1 ? s * (w + 10) : 0), foot = jib + 9 + 57 * (n === 2 ? 1 - s * 0.7 : 1);
      g.save();
      g.globalAlpha = n === 2 ? 1 - s : 1;
      g.strokeStyle = "rgba(200,194,224,.75)";
      g.lineWidth = [0.7, 1, 2][q.k];
      g.beginPath();
      for (const d of q.k === 2 ? [-0.4, -0.14, 0.14, 0.4] : [-0.4, 0.4]) {
        g.moveTo(xx + w * (0.5 + d), jib + 9);
        g.lineTo(xx + w * (0.5 + d), foot - 12);
      }
      g.stroke();
      g.translate(xx, foot - SK15_FLOOR * 0.34);
      g.scale(0.34, 0.34);
      body(g, f.i + n, 0, 0, q.w, q.k);
      g.restore();
      x += w + 12;
    }
  }
  sk15Trolley(g, m.tro, jib, 1);
  sk15Sock(g, SK15_SOCK_X, cam.jib - 8, m.sock, t);
  const age = (t - m.lampAt) * 60;
  sk15Jib(g, F, cam.jib, f.lamps + (age < 34 ? [1, 0.2, 1, 0.9, 0.1, 0.7, 0.3, 0.05][Math.floor(age / 4.3)] ?? 0 : 0));
  sk15Haze(g, F, cam);
  for (const q of m.taps) {
    const a = t - q.t;
    if (a < 0 || a > 0.3 || q.x === undefined)
      continue;
    g.save();
    g.globalAlpha = 0.6 * (1 - a / 0.3);
    g.lineWidth = 2;
    g.strokeStyle = "#fff";
    g.beginPath();
    g.arc(q.x / F.k + F.left, q.y / F.k, 22 + a * 90, 0, TAU2);
    g.stroke();
    g.restore();
  }
}
export {
  W,
  body,
  draw2 as draw,
  follow,
  memory,
  ready,
  stage,
  view
};
