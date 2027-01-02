/**
 * Captain Joulz in 3D: the one Captain of every 3D game that shows him (Roofbound, Crazy Golf, Downhill, Slipstream; the
 * signed master sheet, docs/build-dec-2026/README.md "Captain Joulz"). One skinned model (scripts/three-art/captain), one cape
 * drawn from the pose, and the master's own surfaces, which take whatever light the scene has. Display only.
 *
 *   const him = await loadCaptain({ lite: host.software });
 *   him.root.scale.setScalar(size / 2);                  // he stands 2 tall on the origin and looks along +x
 *   scene.add(him.root);
 *   him.pose(CAPTAIN_POSES.run, frame.nowMs / 260);       // each frame: a pose, and how far on the cape's folds are
 *   him.pose(mixPose(CAPTAIN_POSES.crouch, CAPTAIN_POSES.soar, t));
 *   him.dispose();                                       // with the view
 *
 * The signed poses are in captain3d.data.ts; a game's own pose is a `CaptainPose` (captainPose.ts). His suit and boots are
 * near black: on a dark scene give him a light from behind (the master's phone pictures have two).
 *
 * One of the cast (arcade/cast/cast.ts) is this same model, lit by the same lights: `pose` looks at whose Captain is being drawn
 * and, once he is lit, his surfaces take that suit's colour at the brightness they already have.
 */
import {
  AdditiveBlending,
  BackSide,
  Bone,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  FrontSide,
  Group,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshPhysicalMaterial,
  Skeleton,
  SkinnedMesh,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  type Material,
  type MeshPhysicalMaterialParameters,
  type Texture,
} from "three";
import { CAPTAIN_3D_URL, CAPTAIN_BIND, CAPTAIN_BONES } from "./captain3d.data";
import { CAPE_BOLT, capeSheet, captainBones, captainJoints, type CaptainJoints, type CaptainPose, type HandShape, type P3 } from "./captainPose";
import { loadProps, type PropSet } from "./loader";
import { CAST, characterNow, SUIT_MIX, toneOf, type CharacterId } from "@/lib/arcade/cast/cast";
import { modelColours } from "@/lib/arcade/cast/castModel";

interface Look extends MeshPhysicalMaterialParameters {
  /** Colour and strength of the worn, brighter edge. */
  edge?: string;
  wear?: number;
  /** Weave: threads a unit, and how deep they stand. */
  weave?: number;
  deep?: number;
  /** Uneven gloss. */
  scuff?: number;
  /** How much the bake darkens it. */
  ao?: number;
  /** Its own light: even, or (glass) stronger toward the rim. */
  own?: string;
  ownK?: number;
  glass?: boolean;
  /** Light through the cloth. */
  thin?: number;
}

const LOOK = {
  cloth: { color: "#1B1E24", roughness: 0.86, metalness: 0, sheen: 1, sheenRoughness: 0.42, sheenColor: "#39424F", weave: 330, deep: 0.42, ao: 1 }, // design-lint-ignore: 3D game art
  armour: { color: "#1E2838", roughness: 0.29, metalness: 0.46, clearcoat: 0.68, clearcoatRoughness: 0.16, edge: "#79858F", wear: 0.62, scuff: 0.16 }, // design-lint-ignore: 3D game art
  heavy: { color: "#2A3547", roughness: 0.35, metalness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, edge: "#8D99A6", wear: 0.4, scuff: 0.16 }, // design-lint-ignore: 3D game art
  dark: { color: "#0A0C0F", roughness: 0.6, metalness: 0.2, scuff: 0.1 }, // design-lint-ignore: 3D game art
  seal: { color: "#23282F", roughness: 0.58, metalness: 0, sheen: 0.4, sheenColor: "#4A5664" }, // design-lint-ignore: 3D game art
  glove: { color: "#15181D", roughness: 0.6, metalness: 0.02, sheen: 0.6, sheenRoughness: 0.5, sheenColor: "#39424F", weave: 420, deep: 0.2, edge: "#3C444E", wear: 0.08 }, // design-lint-ignore: 3D game art
  boot: { color: "#15181D", roughness: 0.44, metalness: 0.05, clearcoat: 0.25, clearcoatRoughness: 0.4, edge: "#59636E", wear: 0.5, scuff: 0.2 }, // design-lint-ignore: 3D game art
  gold: { color: "#F1A82B", roughness: 0.22, metalness: 0.85, clearcoat: 0.4, clearcoatRoughness: 0.2, edge: "#FFE6A0", wear: 0.5 }, // design-lint-ignore: 3D game art
  cape: { color: "#FFBC18", roughness: 0.78, metalness: 0, specularIntensity: 0.35, sheen: 0.25, sheenRoughness: 0.4, sheenColor: "#FFD652", weave: 420, deep: 0.22, thin: 0.08 }, // design-lint-ignore: 3D game art
  collar: { color: "#FFBC18", roughness: 0.78, metalness: 0, specularIntensity: 0.35, sheen: 0.25, sheenRoughness: 0.4, sheenColor: "#FFD652", weave: 420, deep: 0.22, thin: 0.08 }, // design-lint-ignore: 3D game art
  capein: { color: "#E4AB1D", roughness: 0.78, metalness: 0, specularIntensity: 0.3, sheen: 0.2, sheenRoughness: 0.4, sheenColor: "#FFCA32", weave: 420, deep: 0.22, thin: 0.08, side: BackSide }, // design-lint-ignore: 3D game art
  visor: { color: "#011A22", roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, own: "#02DFFF", ownK: 1.4, glass: true }, // design-lint-ignore: 3D game art
  light: { color: "#06303A", roughness: 0.3, own: "#35E4FF", ownK: 1.5 }, // design-lint-ignore: 3D game art
  bolt: { color: "#000000", roughness: 1, specularIntensity: 0, own: "#FFBC18", ownK: 0.98 }, // design-lint-ignore: 3D game art
} satisfies Record<string, Look>;
type Surface = keyof typeof LOOK;
const HALO = { visor: "#00E3FF", bolt: "#FF9E12" } as const; // design-lint-ignore: 3D game art

const f = (n: number) => n.toFixed(5);
/** The bolt cut in the shader, so its edge is crisp however coarse the cape's sheet is. */
const PRINT = `float boltAt(vec2 p){ vec2 b[${CAPE_BOLT.length}]; ${CAPE_BOLT.map(([x, y], i) => `b[${i}] = vec2(${f(x)}, ${f(y)});`).join(" ")}
  float d = 1e9, s = 1.0; for (int i = 0; i < ${CAPE_BOLT.length}; i++) { vec2 a = b[i], c = b[(i + ${CAPE_BOLT.length - 1}) % ${CAPE_BOLT.length}], e = c - a, w = p - a, q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
  d = min(d, dot(q, q)); bvec3 t = bvec3(p.y >= a.y, p.y < c.y, e.x * w.y > e.y * w.x); if (all(t) || all(not(t))) s = -s; } return s * sqrt(d); }`;
/** His cape's bolt, for a crowd of him (party/marchers.ts). */
export const CAPE_PRINT = PRINT;
const NOISE = `float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

/** Who he is drawn as, and the soft glows in the air before him: where each is, how wide, how strong and its colour. */
interface Worn {
  who: CharacterId | null;
  /** How far the light inside a suit has moved (Dark matter's): the cape's own clock. */
  flow: { value: number };
  glows: { at: Vector3; size: number; k: number; his: Color }[];
}
/** The polish on a suit's armour (below); cast-check and the flat view's cuts turn it off to see the colours alone. */
export const CAST_SHINE = { on: true };
const POLISHED: Partial<Record<Surface, number>> = { armour: 1, heavy: 0.8, boot: 0.55, glove: 0.4 };
/**
 * The shine: strips of a studio's light lying on the plates, which slide as he turns (his own movement moves them, no clock).
 * What a strip adds is taken from the plate round it, so over him as a whole he is no brighter than the Captain. It fades out
 * toward his edge, where he stands out against the course, and on a figure too small to carry a strip.
 */
const SHINE = `float shine_(vec3 n, vec3 e, float l) { float f = dot(n, e); vec3 r = reflect(-e, n); float s = r.y * 0.86 + r.x * 0.5, w = fwidth(s);
  float strip = exp(-pow((s - 0.66) / 0.07, 2.0)) + 0.6 * exp(-pow((s - 0.38) / 0.03, 2.0)), round_ = exp(-pow((s - 0.55) / 0.36, 2.0));
  return smoothstep(0.52, 0.82, f) * (1.0 - smoothstep(0.06, 0.2, w)) * (0.3 * strip - min(0.16 * round_, l * 0.55)); }`;
const vec = (v: readonly number[]) => `vec3(${v.map(f).join(", ")})`;
/** A glow's colour as a suit wears it, at the brightness it has on the screen: half as strong as the suit's own, so it stays a light. */
const tint = (who: CharacterId) => `vec3 worn_(vec3 c) { const vec3 Y = vec3(0.299, 0.587, 0.114); float l = dot(c, Y); vec3 q = ${vec(CAST[who].light.map((v) => (v / 255) * (SUIT_MIX.suit / 2 + SUIT_MIX.light)))}; q -= dot(q, Y);
  float lo = min(q.r, min(q.g, q.b)), hi = max(q.r, max(q.g, q.b)); return l + q * min(1.0, min(lo < 0.0 ? l / -lo : 1.0, hi > 0.0 ? (1.0 - l) / hi : 1.0)); }`;

/**
 * One surface. The model's colours are its bake: red is how open the spot is, green how sharp an edge it stands on. `glow`
 * scales his own lights to the scene; `lite` is the software tier's, without the weave, the gloss and the reflections.
 */
function surface(kind: Surface, glow: number, lite: boolean, span: Vector2, worn: Worn): Material {
  const { edge = "#000000", wear = 0, weave = 0, deep = 0, scuff = 0, ao = 0.9, own, ownK = 0, glass, thin = 0, sheenColor, side = FrontSide, ...p }: Look = LOOK[kind]; // design-lint-ignore: 3D game art
  const m = lite ? new MeshLambertMaterial({ color: p.color ?? 0, side }) : new MeshPhysicalMaterial({ side, ...p, ...(sheenColor ? { sheenColor: new Color(sheenColor) } : {}) });
  const print = kind === "cape";
  m.onBeforeCompile = (g) => {
    Object.assign(g.uniforms, { uEdge: { value: new Color(edge) }, uOwn: { value: new Color(own ?? "#000000") }, uSpan: { value: span } }); // design-lint-ignore: 3D game art
    g.vertexShader = `attribute vec4 color; ${print ? "attribute vec2 print; varying vec2 vPrint;" : ""} varying vec4 vBake; varying vec3 vAt, vN0;\n${g.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\nvBake = color; vAt = position; vN0 = normal;${print ? " vPrint = print;" : ""}`)}`;
    let frag = g.fragmentShader
      .replace(
        "#include <color_fragment>",
        `float open_ = clamp(vBake.r, 0.0, 1.0), worn = ${lite ? "0.5" : "n3(vAt * 38.0) * 0.6 + n3(vAt * 110.0) * 0.4"}, printed = 1.0;
        diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, smoothstep(0.18, 0.75, vBake.g * (0.55 + 0.9 * worn)) * ${f(wear)});
        ${print ? "{ float d = boltAt(vPrint), w = max(fwidth(d), 0.0004); printed = smoothstep(-w, w, d); diffuseColor.rgb = mix(vec3(0.0036, 0.004, 0.0052), diffuseColor.rgb, printed); }" : ""}
        diffuseColor.rgb *= mix(1.0, 0.30 + 0.70 * open_, ${f(ao)});`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        !own
          ? ""
          : glass
            ? // The light sits round the rim of the glass and falls away into the helmet, with the room's gleam on its curve.
              `{ vec3 nv = normalize(normal), ev = normalize(vViewPosition); float f = 1.0 - clamp(dot(ev, nv), 0.0, 1.0), up_ = clamp((vAt.y - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0), sl = vAt.z - 0.42 * (vAt.y - uSpan.x);
              float k = mix(0.87, 1.0, smoothstep(0.0, 0.7, f)) * mix(1.25, 0.52, smoothstep(0.16, 0.94, up_));
              sl += 0.026 * nv.x;
              float aa = clamp(fwidth(sl), 0.003, 0.024);
              float gleam = 1.0 - smoothstep(0.007, 0.007 + aa, abs(sl - 0.023));
              gleam += 0.52 * (1.0 - smoothstep(0.002, 0.002 + aa, abs(sl - 0.045)));
              totalEmissiveRadiance += uOwn * ${f(ownK * glow)} * k + vec3(0.30, 0.95, 1.0) * ${f(0.4 * glow)} * smoothstep(0.55, 0.92, f) + vec3(0.45, 0.95, 1.0) * gleam * ${f(0.52 * glow)}; }`
            : `totalEmissiveRadiance += uOwn * ${f(ownK * glow)};`,
      );
    if (!lite)
      frag = frag
        .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (worn - 0.5) * ${f(scuff * 1.4)}, 0.04, 1.0);`)
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
          ${
            weave
              ? `{ float px = length(fwidth(vAt)) * ${f(weave)}, t = threads(vAt, normalize(vN0)) * ${f(deep)} * smoothstep(0.9, 0.25, px);
            vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1);
            vec3 gr = sign(dt) * (dFdx(t) * r1 + dFdy(t) * r2) * ${f(0.5 / weave)}; normal = normalize(abs(dt) * normal - gr); }`
              : ""
          }`,
        )
        .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${sheenColor ? "material.sheenColor *= printed;" : ""}`)
        .replace(
          "#include <aomap_fragment>",
          `reflectedLight.indirectDiffuse *= open_; reflectedLight.indirectSpecular *= smoothstep(0.0, 0.8, open_); reflectedLight.directSpecular *= 0.35 + 0.65 * open_;
          ${thin ? `reflectedLight.indirectDiffuse += diffuseColor.rgb * ${f(thin)};` : ""}`,
        );
    // A twill, laid on from the side the cloth faces; it fades out before it can shimmer.
    const threads = `float threads(vec3 p, vec3 n){ vec3 w = pow(abs(n), vec3(6.0)); w /= w.x + w.y + w.z; p *= ${f(weave)};
      #define TW(q) (sin((q.x + q.y) * 3.14159) * 0.6 + sin((q.x - q.y) * 6.28318) * 0.25)
      return TW(p.yz) * w.x + TW(p.xz) * w.y + TW(p.xy) * w.z; }`;
    if (worn.who) {
      // Last of all, on the finished colour: the suit's own at the same brightness (cast.ts `suited`, the same sum). The glows are
      // added over it later, and the screen cuts off what is too bright, which falls differently on his cyan and on another
      // colour. So the brightness kept is the Captain's with his glows on, as the screen shows it, less the glows still to come.
      const n = worn.glows.length;
      const each = (line: (i: number, k: number) => string) => worn.glows.map((v, i) => line(i, v.k)).join("\n");
      if (n) Object.assign(g.uniforms, { uGlowAt: { value: worn.glows.map((v) => v.at) }, uGlowHis: { value: worn.glows.map((v) => v.his) }, uGlowMap: { value: halo() } });
      g.vertexShader = g.vertexShader
        .replace("attribute vec4 color;", `attribute vec4 color; attribute vec3 suit; varying vec3 vSuit;${n ? ` uniform vec3 uGlowAt[${n}]; varying vec4 vGlow[${n}]; centroid varying vec3 vOn; varying float vDeep;` : ""}`)
        .replace("vBake = color;", `vBake = color; vSuit = suit; ${worn.glows.map((v, i) => `vGlow[${i}] = vec4((modelViewMatrix * vec4(uGlowAt[${i}], 1.0)).xyz, length(modelViewMatrix[0].xyz) * ${f(v.size)});`).join(" ")}`)
        // Read inside the shape even on its very edge, where a pixel's middle can lie off it.
        .replace("#include <project_vertex>", `#include <project_vertex>\n${n ? "vOn = mvPosition.xyz; vDeep = mvPosition.z;" : ""}`);
      const glowing = `uniform vec3 uGlowHis[${n}]; uniform sampler2D uGlowMap; varying vec4 vGlow[${n}]; centroid varying vec3 vOn; varying float vDeep;
        ${tint(worn.who)}
        vec3 shown(vec3 c) {
          #ifdef TONE_MAPPING
          c = toneMapping(c);
          #endif
          return linearToOutputTexel(vec4(c, 1.0)).rgb; }
        // How strong the glow is here, and how much of the pixel lies behind it: a depth is tested at four points of the
        // pixel, a hair softened for a screen whose points lie elsewhere.
        float front(float z, vec2 on) { float d = z - vDeep - dot(vec2(dFdx(vDeep), dFdy(vDeep)), on); return clamp(d / max(fwidth(vDeep) * 0.1, 1e-5) + 0.5, 0.0, 1.0); }
        vec2 glowAt(vec4 g, vec3 at, float k) { vec2 on = isOrthographic ? at.xy : at.xy * (g.z / at.z); return vec2(texture2D(uGlowMap, clamp((on - g.xy) / g.w + 0.5, 0.0, 1.0)).a * k, 0.25 * (front(g.z, vec2(-0.125, 0.375)) + front(g.z, vec2(0.375, 0.125)) + front(g.z, vec2(-0.375, -0.125)) + front(g.z, vec2(0.125, -0.375)))); }`;
      const polish = lite || !CAST_SHINE.on ? 0 : (POLISHED[kind] ?? 0);
      g.uniforms["uFlow"] = worn.flow;
      frag = `varying vec3 vSuit; uniform float uFlow;\n${polish ? SHINE : ""}\n${n ? glowing : ""}\n${frag.replace(
        "#include <colorspace_fragment>",
        `#include <colorspace_fragment>
        { const vec3 Y = vec3(0.299, 0.587, 0.114); vec3 c = clamp(gl_FragColor.rgb, 0.0, 1.0), still = vec3(0.0);
          ${each((i, k) => `{ vec3 h = shown(uGlowHis[${i}]); vec2 a = glowAt(vGlow[${i}], vOn, ${f(k)}); c = mix(c, min(c + h * a.x, 1.0), a.y); still += worn_(h) * a.x * a.y; }`)}
          float l = max(dot(c, Y) - dot(still, Y), 0.0);
          vec3 suit_ = vSuit;
          ${
            polish
              ? // His own light on the plates' turning edges, and moving in them (Dark matter's drift, Struck gold's slow gleam): colour alone, no brighter.
                `{ vec3 nv = normalize(normal), ev = normalize(vViewPosition); float rim = 1.0 - clamp(dot(nv, ev), 0.0, 1.0);
            suit_ = mix(suit_, ${vec(CAST[worn.who].light.map((v) => v / 255))}, 0.7 * rim * rim);
            ${CAST[worn.who].flows === "drift" ? `suit_ = mix(suit_ * 0.55, ${vec(CAST[worn.who].light.map((v) => v / 255))}, smoothstep(0.42, 0.7, n3(vAt * 7.0 + vec3(0.0, uFlow * 0.35, uFlow * 0.2)) * 0.7 + n3(vAt * 19.0 - vec3(uFlow * 0.3)) * 0.3));` : ""}
            ${CAST[worn.who].flows === "gleam" ? `{ float g = abs(fract(dot(vAt, vec3(0.3, 0.55, 0.2)) - uFlow * 0.045) - 0.5); suit_ = mix(suit_, vec3(1.0, 0.95, 0.74), 0.85 * (1.0 - smoothstep(0.03, 0.14, g))); }` : ""}
            l = clamp(l + ${f(polish)} * shine_(nv, ev, l), 0.0, 1.0); }`
              : ""
          }
          vec3 q = suit_ * ${f(SUIT_MIX.suit)} + ${vec(toneOf(worn.who).map((v) => (v / 255) * SUIT_MIX.light))}; q -= dot(q, Y);
          vec3 up = (1.0 - still - l) / max(q, 1e-4), down = l / max(-q, 1e-4), k = vec3(q.r > 0.0 ? up.r : down.r, q.g > 0.0 ? up.g : down.g, q.b > 0.0 ? up.b : down.b);
          gl_FragColor.rgb = max(l + q * min(1.0, min(k.r, min(k.g, k.b))), 0.0); }`,
      )}`;
    }
    g.fragmentShader = `uniform vec3 uEdge, uOwn; uniform vec2 uSpan; varying vec4 vBake; varying vec3 vAt, vN0;${print ? ` varying vec2 vPrint;\n${PRINT}` : ""}\n${lite ? "" : `${NOISE}\n${weave ? threads : ""}`}\n${frag}`;
  };
  m.customProgramCacheKey = () => `captain-${kind}-${glow}-${lite ? 1 : 0}${worn.who ? `-${worn.who}${worn.glows.map((v) => `-${v.k}`).join("")}${CAST_SHINE.on ? "-s" : ""}` : ""}`;
  return m;
}

let soft: Texture | null = null;
function halo(): Texture {
  if (soft) return soft;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 1], [0.3, 0.42], [0.65, 0.09], [1, 0]] as const) g.addColorStop(at, `rgba(255,255,255,${a})`); // design-lint-ignore: 3D game art
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return (soft = new CanvasTexture(c));
}

/** The master's axes (x forward, y left, z up) in the engine's (y up). */
const place = (v: P3): [number, number, number] => [v[0], v[2], -v[1]];

/** Each bone's matrix for a pose's joints. */
function boneMatrices(j: CaptainJoints): Matrix4[] {
  return captainBones(j).map(({ at, frame: [x, y, z] }) => {
    const m = new Matrix4().makeBasis(new Vector3(...place(x)), new Vector3(...place(y)), new Vector3(...place(z)));
    return m.setPosition(...place(at));
  });
}

const HANDS: readonly HandShape[] = ["fist", "open", "flat", "rest"];
const BONE = (name: (typeof CAPTAIN_BONES)[number]): number => CAPTAIN_BONES.indexOf(name);
const CUT = new WeakMap<BufferGeometry, [BufferGeometry, BufferGeometry]>();

/** A glove shape's left and right hands, apart (each hand has its own shape). */
function hands(both: BufferGeometry): [BufferGeometry, BufferGeometry] {
  let cut = CUT.get(both);
  if (!cut) {
    const skin = both.getAttribute("skinIndex");
    const index = both.getIndex()!;
    const of = (bone: number): BufferGeometry => {
      const g = new BufferGeometry();
      for (const [name, a] of Object.entries(both.attributes)) g.setAttribute(name, a);
      const keep: number[] = [];
      for (let i = 0; i < index.count; i += 3) if (skin.getX(index.getX(i)) === bone) keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
      g.setIndex(keep);
      return g;
    };
    cut = [of(BONE("handL")), of(BONE("handR"))];
    CUT.set(both, cut);
  }
  return cut;
}

export interface CaptainOptions {
  /** The light tier (`host.software`): cheap surfaces, a coarser cape, no glow in the air. */
  lite?: boolean;
  /** How bright his own lights are, for the scene's exposure (1 is the master's). */
  glow?: number;
  /** How much glow hangs round the visor and the bolt (0.5 is the master's; 0 none). */
  air?: number;
  /** He casts and takes shadows (true). */
  shadow?: boolean;
}

export interface Captain3D {
  /** Stands on the origin, 2 tall, looking along +x: place, turn and scale this. */
  readonly root: Group;
  /** Puts him in a pose; `sway` moves the cape's folds on (radians). */
  pose(p: CaptainPose, sway?: number): void;
  /** A joint of the pose he is in, in `root`'s own space (a board under his feet, a rope in his hand). */
  joint(name: (typeof CAPTAIN_BONES)[number]): Vector3;
  dispose(): void;
}

/** A Captain from the loaded model (`loadCaptain` fetches it; the props are shared, so several are cheap). */
export function captain3D(props: PropSet, o: CaptainOptions = {}): Captain3D {
  const { lite = false, glow = 1, air = 0.5, shadow = true } = o;
  const root = new Group();
  root.name = "captain";
  const inverses = boneMatrices(captainJoints(CAPTAIN_BIND)).map((m) => m.invert());
  const bones = CAPTAIN_BONES.map((name) => {
    const b = new Bone();
    b.name = name;
    b.matrixAutoUpdate = false;
    root.add(b);
    return b;
  });
  const skeleton = new Skeleton(bones, inverses);
  const span = new Vector2(0, 1);
  const mats = new Map<Surface, Material>();
  const worn: Worn = { who: null, flow: { value: 0 }, glows: [] };
  const look = (k: Surface): Material => {
    let m = mats.get(k);
    if (!m) mats.set(k, (m = surface(k, glow, lite, span, worn)));
    return m;
  };
  const dress = (me: Mesh): void => {
    me.castShadow = me.receiveShadow = shadow;
    me.frustumCulled = false; // the pose moves him outside the model's own bounds
    me.userData["lite"] = 1; // his light tier is his own: lighting.ts liteMaterials leaves him be
    root.add(me);
  };
  const skinned = (name: string, geometry: BufferGeometry, k: Surface): SkinnedMesh => {
    const me = new SkinnedMesh(geometry, look(k));
    me.name = name;
    dress(me);
    me.bind(skeleton, new Matrix4());
    return me;
  };
  const shapes = { L: new Map<HandShape, Mesh>(), R: new Map<HandShape, Mesh>() };
  for (const [name, prop] of props) {
    const shape = HANDS.find((h) => name === `glove_${h}`);
    if (shape) {
      const [l, r] = hands(prop.geometry);
      shapes.L.set(shape, skinned(`${name}_L`, l, "glove"));
      shapes.R.set(shape, skinned(`${name}_R`, r, "glove"));
      continue;
    }
    if (!(name in LOOK)) continue;
    if (name === "visor") {
      prop.geometry.computeBoundingBox();
      span.set(prop.geometry.boundingBox!.min.y, prop.geometry.boundingBox!.max.y);
    }
    skinned(name, prop.geometry, name as Surface);
  }

  // The cape: one sheet, seen from outside and from in.
  const [nu, nv] = lite ? [25, 21] : [57, 45];
  const at = new Float32Array(nu * nv * 3);
  const sheet = new BufferGeometry();
  const spot = new BufferAttribute(new Float32Array(nu * nv * 3), 3);
  const print = new BufferAttribute(new Float32Array(nu * nv * 2), 2);
  sheet.setAttribute("position", spot);
  sheet.setAttribute("print", print);
  // As the bake: open to the light, darker up under the collar.
  const bake = new Float32Array(nu * nv * 4);
  for (let i = 0; i < nu * nv; i++) bake.set([0.62 + 0.38 * Math.min(1, Math.floor(i / nu) / (nv * 0.25)), 0, 1, 1], i * 4);
  sheet.setAttribute("color", new BufferAttribute(bake, 4));
  const tri: number[] = [];
  for (let i = 0; i < nv - 1; i++)
    for (let k = 0; k < nu - 1; k++) {
      const a = i * nu + k;
      tri.push(a, a + 1, a + nu, a + 1, a + nu + 1, a + nu);
    }
  sheet.setIndex(tri);
  for (const k of ["cape", "capein"] as const) {
    const me = new Mesh(sheet, look(k));
    me.name = k;
    dress(me);
  }

  const glows: { sprite: Sprite; bone: number; from: Vector3 }[] = [];
  if (air > 0 && !lite)
    for (const [name, bone, ahead, size, k] of [["visor", BONE("head"), 0.09, 0.69, 0.92], ["bolt", BONE("chest"), 0.03, 0.55, 0.75]] as const) {
      const g = props.get(name)?.geometry;
      if (!g) continue;
      g.computeBoundingBox();
      const sprite = new Sprite(new SpriteMaterial({ map: halo(), color: HALO[name], blending: AdditiveBlending, transparent: true, opacity: air * k, depthWrite: false, fog: false }));
      sprite.scale.setScalar(size);
      sprite.renderOrder = 5;
      root.add(sprite);
      const from = g.boundingBox!.getCenter(new Vector3()).add(new Vector3(ahead, 0, 0)).applyMatrix4(inverses[bone]!);
      glows.push({ sprite, bone, from });
      worn.glows.push({ at: sprite.position, size, k: air * k, his: sprite.material.color });
      // In a suit the glow is the suit's, at the brightness his is shown at.
      sprite.material.onBeforeCompile = (s) => {
        if (worn.who) s.fragmentShader = `${tint(worn.who)}\n${s.fragmentShader.replace("#include <colorspace_fragment>", "#include <colorspace_fragment>\ngl_FragColor.rgb = worn_(gl_FragColor.rgb);")}`;
      };
      sprite.material.customProgramCacheKey = () => `captain-glow-${worn.who ?? ""}`;
    }

  /** Puts on `who`'s suit: the same shapes with their colours beside them, and the surfaces made again to read them. */
  const wear = (who: CharacterId | null): void => {
    const colours = who && modelColours(who);
    if (who && !colours) return;
    let from = 0;
    if (colours)
      for (const [name, prop] of [...props].sort(([a], [b]) => (a < b ? -1 : 1))) {
        const n = prop.geometry.getAttribute("position").count * 3;
        const suit = new BufferAttribute(colours.subarray(from, from + n), 3, true);
        from += n;
        for (const me of root.children)
          if (me instanceof SkinnedMesh && (me.name === name || me.name === `${name}_L` || me.name === `${name}_R`)) {
            // Its own copy of the shape's list of parts (the parts themselves are shared), so nobody else is dressed by it.
            if (!me.geometry.hasAttribute("suit")) {
              const g = new BufferGeometry();
              for (const part in me.geometry.attributes) g.setAttribute(part, me.geometry.getAttribute(part));
              me.geometry = g.setIndex(me.geometry.getIndex());
            }
            me.geometry.setAttribute("suit", suit);
          }
      }
    if (who && colours) {
      // The cape is one cloth of the collar's own colour.
      let [at, mean] = [0, [0, 0, 0] as [number, number, number]];
      for (const [name, prop] of [...props].sort(([a], [b]) => (a < b ? -1 : 1))) {
        const n = prop.geometry.getAttribute("position").count;
        if (name === "collar") for (let i = 0; i < n * 3; i++) mean[(i % 3) as 0] += colours[at * 3 + i]! / n;
        at += n;
      }
      const cloth = new Uint8Array(nu * nv * 3).map((_, i) => mean[(i % 3) as 0]);
      sheet.setAttribute("suit", new BufferAttribute(cloth, 3, true));
    }
    worn.who = who;
    for (const m of mats.values()) m.needsUpdate = true;
    for (const { sprite } of glows) sprite.material.needsUpdate = true;
  };

  const pose = (p: CaptainPose, sway = 0): void => {
    const who = characterNow();
    if (who !== worn.who) wear(who);
    worn.flow.value = sway;
    const j = captainJoints(p);
    boneMatrices(j).forEach((m, i) => {
      bones[i]!.matrix.copy(m);
      bones[i]!.matrixWorldNeedsUpdate = true;
    });
    for (const [s, hand] of [["L", p.handL], ["R", p.handR]] as const) for (const [shape, me] of shapes[s]) me.visible = shape === hand.shape;
    capeSheet(j, p.cape, nu, nv, at, print.array as Float32Array, sway);
    for (let i = 0; i < nu * nv; i++) spot.setXYZ(i, at[i * 3]!, at[i * 3 + 2]!, -at[i * 3 + 1]!);
    spot.needsUpdate = print.needsUpdate = true;
    sheet.computeVertexNormals();
    for (const { sprite, bone, from } of glows) sprite.position.copy(from).applyMatrix4(bones[bone]!.matrix);
  };
  pose(CAPTAIN_BIND);
  return {
    root,
    pose,
    joint: (name) => new Vector3().setFromMatrixPosition(bones[BONE(name)]!.matrix),
    dispose: () => {
      root.removeFromParent();
      skeleton.dispose();
      sheet.dispose();
      for (const m of mats.values()) m.dispose();
      for (const { sprite } of glows) sprite.material.dispose();
    },
  };
}

/** Fetches the model (once a visit) and makes a Captain. */
export async function loadCaptain(o: CaptainOptions = {}): Promise<Captain3D> {
  return captain3D(await loadProps(CAPTAIN_3D_URL), o);
}
