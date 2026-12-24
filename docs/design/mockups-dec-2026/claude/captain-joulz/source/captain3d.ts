/**
 * Captain Joulz lit: the materials of the 3D master, for any scene of the repo's engine. The model (model3d.py) is one mesh a part;
 * every part here is a real surface (coated armour, woven suit, glass, satin cape) and takes whatever light the scene has. No ink line.
 * Vertex colour carries the bake: red is how open the spot is, green how sharp an edge it stands on. A picture, not game code.
 */
import { AdditiveBlending, CanvasTexture, Color, DoubleSide, FrontSide, Group, Mesh, MeshPhysicalMaterial, Sprite, SpriteMaterial, Vector2, Vector3, type MeshPhysicalMaterialParameters, type Texture } from "three";
import type { PropSet } from "@/lib/three/loader";

type Look = MeshPhysicalMaterialParameters & {
  /** Colour and strength of the worn, brighter edge. */ edge?: string; wear?: number;
  /** Weave: threads a unit, and how deep they stand. */ weave?: number; deep?: number;
  /** Uneven gloss. */ scuff?: number; /** How much the bake darkens it. */ ao?: number;
  /** Its own light, stronger toward the rim (glass) or even. */ own?: string; ownK?: number; glass?: boolean; thin?: number;
};
const LOOK: Record<string, Look> = {
  cloth: { color: "#1B1E24", roughness: 0.86, metalness: 0, sheen: 1, sheenRoughness: 0.42, sheenColor: new Color("#39424F"), weave: 330, deep: 0.42, ao: 1 },
  armour: { color: "#14171C", roughness: 0.34, metalness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22, edge: "#79858F", wear: 0.62, scuff: 0.16 },
  heavy: { color: "#20252C", roughness: 0.42, metalness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3, edge: "#8D99A6", wear: 0.6, scuff: 0.16 },
  dark: { color: "#0A0C0F", roughness: 0.6, metalness: 0.2, scuff: 0.1 },
  seal: { color: "#23282F", roughness: 0.58, metalness: 0, sheen: 0.4, sheenColor: new Color("#4A5664") },
  glove: { color: "#15181D", roughness: 0.6, metalness: 0.02, sheen: 0.6, sheenRoughness: 0.5, sheenColor: new Color("#39424F"), weave: 420, deep: 0.2, edge: "#3C444E", wear: 0.4 },
  boot: { color: "#15181D", roughness: 0.44, metalness: 0.05, clearcoat: 0.25, clearcoatRoughness: 0.4, edge: "#59636E", wear: 0.5, scuff: 0.2 },
  gold: { color: "#E39A18", roughness: 0.27, metalness: 0.85, clearcoat: 0.4, clearcoatRoughness: 0.2, edge: "#FFE6A0", wear: 0.5 },
  cape: { color: "#E09B02", roughness: 0.78, metalness: 0, specularIntensity: 0.35, sheen: 0.25, sheenRoughness: 0.4, sheenColor: new Color("#FFC21E"), weave: 420, deep: 0.22, thin: 0.08, side: DoubleSide },
  capein: { color: "#C98A05", roughness: 0.78, metalness: 0, specularIntensity: 0.3, sheen: 0.2, sheenRoughness: 0.4, sheenColor: new Color("#FFB81E"), weave: 420, deep: 0.22, thin: 0.08, side: DoubleSide },
  visor: { color: "#011A22", roughness: 0.05, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, own: "#10C8EE", ownK: 0.92, glass: true },
  light: { color: "#06303A", roughness: 0.3, own: "#35E4FF", ownK: 1.5 },
  bolt: { color: "#000000", roughness: 1, specularIntensity: 0, own: "#FFBC18", ownK: 0.98 },
  vine: { color: "#2C6420", roughness: 0.75, sheen: 0.4, sheenColor: new Color("#8FD06A"), edge: "#8CC66A", wear: 0.3 },
  leaf: { color: "#3A8428", roughness: 0.55, sheen: 0.3, sheenColor: new Color("#B6EC8C"), side: DoubleSide },
  sack: { color: "#8A5E30", roughness: 0.92, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new Color("#C99A62"), weave: 70, deep: 0.35 },
  rope: { color: "#A9854E", roughness: 0.9, weave: 240, deep: 0.5 },
};
const PARTS: [string, string][] = [["vine", "vine"], ["leaf", "leaf"], ["sack", "sack"], ["rope", "rope"], ["bar", "gold"], ["cloth", "cloth"], ["armour", "armour"], ["shellhelm", "armour"], ["heavy", "heavy"], ["vent", "dark"], ["neckseal", "seal"], ["collar", "cape"], ["rimvisor", "dark"], ["inset", "dark"], ["earlight", "light"], ["visor", "visor"], ["trim", "gold"], ["clasp", "gold"], ["buckle", "gold"],
  ["bolt", "bolt"], ["glove", "glove"], ["shoe", "boot"], ["sole", "dark"], ["capein", "capein"], ["cape", "cape"], ["seam", "dark"], ["slot", "dark"], ["pouch", "glove"]];
export const lookOf = (n: string) => PARTS.find(([p]) => n.startsWith(p))?.[1] ?? "heavy";

/** One surface. `glow` scales his own lights to the scene's exposure. */
export function surface(kind: string, glow = 1): MeshPhysicalMaterial {
  const { edge = "#000000", wear = 0, weave = 0, deep = 0, scuff = 0, ao = 0.9, own, ownK = 0, glass, thin = 0, ...p } = LOOK[kind]!;
  const m = new MeshPhysicalMaterial({ side: FrontSide, ...p });
  m.onBeforeCompile = (g) => {
    Object.assign(g.uniforms, { uEdge: { value: new Color(edge) }, uOwn: { value: new Color(own ?? "#000000") }, uSpan: { value: m.userData.span ?? new Vector2(0, 1) } });
    g.vertexShader = "attribute vec4 color; varying vec4 vBake; varying vec3 vAt, vN0;\n" + g.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBake = color; vAt = position; vN0 = normal;");
    g.fragmentShader = `uniform vec3 uEdge, uOwn; uniform vec2 uSpan; varying vec4 vBake; varying vec3 vAt, vN0;
      float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float threads(vec3 p, vec3 n){ // a twill, laid on from the side the cloth faces; it fades out before it can shimmer
        vec3 w = pow(abs(n), vec3(6.0)); w /= w.x + w.y + w.z; p *= ${weave.toFixed(1)};
        #define TW(q) (sin((q.x + q.y) * 3.14159) * 0.6 + sin((q.x - q.y) * 6.28318) * 0.25)
        return TW(p.yz) * w.x + TW(p.xz) * w.y + TW(p.xy) * w.z; }
      ` + g.fragmentShader
      .replace("#include <color_fragment>", `
        float open_ = clamp(vBake.r, 0.0, 1.0), keen = vBake.g, worn = n3(vAt * 38.0) * 0.6 + n3(vAt * 110.0) * 0.4;
        diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, smoothstep(0.18, 0.75, keen * (0.55 + 0.9 * worn)) * ${wear.toFixed(2)});
        float printed = 1.0;
        ${kind === "cape" ? "{ float d = (vBake.b - 0.5) / 6.0, w = max(fwidth(d), 0.0004); diffuseColor.rgb = mix(vec3(0.0036, 0.004, 0.0052), diffuseColor.rgb, smoothstep(-w, w, d)); printed = smoothstep(-w, w, d); }" : ""}
        diffuseColor.rgb *= mix(1.0, 0.30 + 0.70 * open_, ${ao.toFixed(2)});`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (worn - 0.5) * ${(scuff * 1.4).toFixed(3)}, 0.04, 1.0);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${weave ? `{ float px = length(fwidth(vAt)) * ${weave.toFixed(1)}, t = threads(vAt, normalize(vN0)) * ${deep.toFixed(2)} * smoothstep(0.9, 0.25, px);
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float dt = dot(dx, r1);
          vec3 gr = sign(dt) * (dFdx(t) * r1 + dFdy(t) * r2) * ${(0.5 / weave).toFixed(5)}; normal = normalize(abs(dt) * normal - gr); }` : ""}`)
      .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>
        ${p.sheen ? "material.sheenColor *= printed;" : ""}`)
      .replace("#include <emissivemap_fragment>", `
        ${own ? (glass ? `{ vec3 nv = normalize(normal), ev = normalize(vViewPosition); float f = 1.0 - clamp(dot(ev, nv), 0.0, 1.0), up_ = clamp((vAt.y - uSpan.x) / (uSpan.y - uSpan.x), 0.0, 1.0), sl = vAt.z - 0.42 * (vAt.y - uSpan.x);
          float k = mix(0.62, 1.0, smoothstep(0.0, 0.7, f)) * mix(1.12, 0.34, smoothstep(0.25, 0.95, up_));
          float gleam = smoothstep(0.012, 0.018, sl) * smoothstep(0.034, 0.028, sl) + 0.7 * smoothstep(0.040, 0.044, sl) * smoothstep(0.050, 0.046, sl); // the room on the curve of the glass // the light sits round the rim of the glass and falls away into the helmet
          totalEmissiveRadiance += uOwn * ${(ownK * glow).toFixed(2)} * k + vec3(0.30, 0.95, 1.0) * ${(0.40 * glow).toFixed(2)} * smoothstep(0.55, 0.92, f) + vec3(0.45, 0.95, 1.0) * gleam * ${(0.30 * glow).toFixed(2)}; }` : `totalEmissiveRadiance += uOwn * ${(ownK * glow).toFixed(2)};`) : ""}`)
      .replace("#include <aomap_fragment>", `
        reflectedLight.indirectDiffuse *= open_; reflectedLight.indirectSpecular *= smoothstep(0.0, 0.8, open_); reflectedLight.directSpecular *= 0.35 + 0.65 * open_;
        ${thin ? `reflectedLight.indirectDiffuse += diffuseColor.rgb * ${thin.toFixed(2)};` : ""}`);
  };
  m.customProgramCacheKey = () => `joulz-${kind}-${glow}`;
  return m;
}

let soft: Texture | null = null;
const halo = () => {
  if (soft) return soft;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(255,255,255,.42)"); g.addColorStop(0.65, "rgba(255,255,255,.09)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (soft = new CanvasTexture(c));
};

/** The whole man, standing on the origin and looking along +x, ready for the scene's lights. `air` is how much of a glow his lights have round them. */
export function captain(cap: PropSet, o: { glow?: number; air?: number } = {}): Group {
  const g = new Group(), mats: Record<string, MeshPhysicalMaterial> = {}, { glow = 1, air = 0.5 } = o;
  for (const [n, p] of cap) {
    const k = lookOf(n), mat = (mats[k] ??= surface(k, glow)), me = new Mesh(p.geometry, mat);
    if (n === "visor") { p.geometry.computeBoundingBox(); mat.userData.span = new Vector2(p.geometry.boundingBox!.min.y, p.geometry.boundingBox!.max.y); }
    me.name = n;
    me.castShadow = me.receiveShadow = true;
    g.add(me);
    if (air && (n === "visor" || n === "bolt")) {
      p.geometry.computeBoundingBox();
      const s = new Sprite(new SpriteMaterial({ map: halo(), color: n === "visor" ? "#16C4EE" : "#FF9E12", blending: AdditiveBlending, transparent: true, opacity: air * (n === "visor" ? 0.55 : 0.75), depthWrite: false, fog: false }));
      s.position.copy(p.geometry.boundingBox!.getCenter(new Vector3())).add(new Vector3(n === "visor" ? 0.09 : 0.03, 0, 0));
      s.scale.setScalar(n === "visor" ? 0.62 : 0.55);
      s.renderOrder = 5;
      g.add(s);
    }
  }
  return g;
}
