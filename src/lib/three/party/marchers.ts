/**
 * A crowd of one figure, all marching, drawn in one pass however many there are (Decoys). The signed Captain is posed once for each
 * step of his walk, made of fewer and larger parts, and put in a texture; the graphics chip then stands each of them where he is,
 * at his own place in the step. So forty-eight of him cost a TV about what two whole ones do. Display only.
 *
 * It is the Captain as he comes, in nobody's colour: who a player is drawn as when they are shown is the cast's (cast.ts).
 */
import { BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, FloatType, InstancedBufferAttribute, InstancedMesh, MeshDepthMaterial, MeshStandardMaterial, NearestFilter, Object3D, RGBADepthPacking, RGBAFormat, SkinnedMesh, Vector3, type Material, type Mesh, type MeshLambertMaterial, type WebGLProgramParametersWithUniforms } from "three";
import { CAPE_PRINT, captain3D } from "../captain3d";
import { CAPTAIN_3D_URL, CAPTAIN_POSES } from "../captain3d.data";
import { mixPose, type CaptainPose } from "../captainPose";
import { loadProps } from "../loader";

const STEPS = 8;
/** Standing, after the steps. */
const FRAMES = STEPS + 1;
const WIDE = 1_024;
const P = CAPTAIN_POSES as unknown as Record<string, CaptainPose>;

interface Baked {
  geometry: BufferGeometry;
  frames: DataTexture;
  rows: number;
}
let baked: Promise<Baked> | null = null;

async function bake(): Promise<Baked> {
  const him = captain3D(await loadProps(CAPTAIN_3D_URL), { lite: true, shadow: false, air: 0 });
  // A walk is the run with more than half of it taken out.
  const poses = [...Array.from({ length: STEPS }, (_, i) => mixPose(P[`cycle${i}`]!, P["inhale"]!, 0.6)), mixPose(P["inhale"]!, P["exhale"]!, 0.5)];
  const spot = new Vector3();
  const read = (me: Mesh, i: number): Vector3 => me.getVertexPosition(i, spot);
  him.pose(poses[STEPS]!);
  him.root.updateMatrixWorld(true);
  const parts = (him.root.children as Mesh[]).filter((me) => me.visible && me.geometry && me.name !== "capein");
  /** The corners kept, each the middle of those that fell together: [part, its corner]… */
  const kept: [Mesh, number][][] = [];
  const colours: number[] = [];
  const glows: number[] = [];
  const prints: number[] = [];
  const index: number[] = [];
  for (const me of parts) {
    const cloth = !(me instanceof SkinnedMesh);
    const grid = me.name === "visor" || me.name === "bolt" || me.name === "gold" ? 0.03 : 0.045;
    const cells = new Map<string, number>();
    const to: number[] = [];
    const m = me.material as MeshLambertMaterial;
    const print = me.geometry.getAttribute("print");
    for (let i = 0; i < me.geometry.getAttribute("position").count; i++) {
      const v = read(me, i);
      const key = cloth ? String(i) : `${Math.round(v.x / grid)},${Math.round(v.y / grid)},${Math.round(v.z / grid)}`;
      let at = cells.get(key);
      if (at === undefined) {
        cells.set(key, (at = kept.length));
        kept.push([]);
        const ink = me.name === "visor" ? VISOR : m.color;
        colours.push(ink.r, ink.g, ink.b);
        glows.push(me.name === "visor" ? 1.5 : me.name === "bolt" || me.name === "light" ? 0.7 : 0);
        prints.push(...(cloth && print ? [print.getX(i), print.getY(i)] : [9, 9]));
      }
      kept[at]!.push([me, i]);
      to.push(at);
    }
    const list = me.geometry.getIndex()!;
    for (let i = 0; i < list.count; i += 3) {
      const [a, b, c] = [to[list.getX(i)]!, to[list.getX(i + 1)]!, to[list.getX(i + 2)]!];
      if (a !== b && b !== c && a !== c) index.push(a, b, c);
    }
  }
  const count = kept.length;
  const rows = Math.ceil(count / WIDE);
  const data = new Float32Array(WIDE * rows * FRAMES * 2 * 4);
  const shape = new BufferGeometry().setIndex(index);
  poses.forEach((pose, f) => {
    him.pose(pose, f * 0.8);
    him.root.updateMatrixWorld(true);
    const at = new Float32Array(count * 3);
    kept.forEach((corners, k) => {
      for (const [me, i] of corners) {
        const v = read(me, i);
        at[k * 3]! += v.x / corners.length;
        at[k * 3 + 1]! += v.y / corners.length;
        at[k * 3 + 2]! += v.z / corners.length;
      }
    });
    shape.setAttribute("position", new BufferAttribute(at, 3));
    shape.computeVertexNormals();
    const normal = shape.getAttribute("normal");
    for (let k = 0; k < count; k++) {
      data.set([at[k * 3]!, at[k * 3 + 1]!, at[k * 3 + 2]!, 1], (f * rows * WIDE + k) * 4);
      data.set([normal.getX(k), normal.getY(k), normal.getZ(k), 0], ((FRAMES + f) * rows * WIDE + k) * 4);
    }
  });
  him.dispose();
  const frames = new DataTexture(data, WIDE, rows * FRAMES * 2, RGBAFormat, FloatType);
  Object.assign(frames, { minFilter: NearestFilter, magFilter: NearestFilter, needsUpdate: true });
  shape.setAttribute("color", new BufferAttribute(new Float32Array(colours), 3));
  shape.setAttribute("aGlow", new BufferAttribute(new Float32Array(glows), 1));
  shape.setAttribute("aPrint", new BufferAttribute(new Float32Array(prints), 2));
  return { geometry: shape, frames, rows };
}
const VISOR = new Color("#02DFFF"); // design-lint-ignore: 3D game art

export interface Marchers {
  mesh: InstancedMesh;
  /** Figure `i`: where he is, which way he faces (as `At.face`), how many steps he has taken, and how still he stands, 0 to 1. */
  put(i: number, x: number, z: number, face: number, steps: number, still: number, size: number): void;
  /** How many there are this frame. */
  done(count: number): void;
}

/** Room for `most` of him. */
export async function marchers(most: number, shadow: boolean): Promise<Marchers> {
  const { geometry, frames, rows } = await (baked ??= bake());
  const own = geometry.clone();
  const how = new InstancedBufferAttribute(new Float32Array(most * 2), 2);
  own.setAttribute("aHow", how);
  const walk = (g: WebGLProgramParametersWithUniforms): void => {
    g.uniforms["uSteps"] = { value: frames };
    g.vertexShader = `attribute vec2 aHow; uniform highp sampler2D uSteps;
      vec3 stepAt(int f) { return texelFetch(uSteps, ivec2(gl_VertexID % ${WIDE}, gl_VertexID / ${WIDE} + f * ${rows}), 0).xyz; }
      vec3 stepped(int from) { float at = fract(aHow.x) * ${STEPS}.0; int f = int(at);
        return mix(mix(stepAt(from + f), stepAt(from + (f + 1) % ${STEPS}), fract(at)), stepAt(from + ${STEPS}), aHow.y); }
      ${g.vertexShader.replace("#include <beginnormal_vertex>", `vec3 objectNormal = normalize(stepped(${FRAMES}));`).replace("#include <begin_vertex>", "vec3 transformed = stepped(0);")}`;
  };
  const skin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12, side: DoubleSide });
  skin.onBeforeCompile = (g) => {
    walk(g);
    g.vertexShader = `attribute float aGlow; attribute vec2 aPrint; varying float vGlow; varying vec2 vPrint;\n${g.vertexShader.replace("#include <color_vertex>", "#include <color_vertex>\nvGlow = aGlow; vPrint = aPrint;")}`;
    g.fragmentShader = `varying float vGlow; varying vec2 vPrint;\n${CAPE_PRINT}\n${g.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\nif (vPrint.x < 4.0) { float d = boltAt(vPrint), w = max(fwidth(d), 0.0004); diffuseColor.rgb = mix(vec3(0.0036, 0.004, 0.0052), diffuseColor.rgb, smoothstep(-w, w, d)); }")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vGlow;")}`;
  };
  skin.customProgramCacheKey = () => "marchers";
  const mesh = new InstancedMesh(own, skin as Material, most);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = shadow;
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  depth.onBeforeCompile = walk;
  depth.customProgramCacheKey = () => "marchers-depth";
  mesh.customDepthMaterial = depth;
  mesh.count = 0;
  const thing = new Object3D();
  return {
    mesh,
    put(i, x, z, face, steps, still, size) {
      thing.position.set(x, 0, z);
      thing.rotation.set(0, -face, 0);
      thing.scale.setScalar(size);
      thing.updateMatrix();
      mesh.setMatrixAt(i, thing.matrix);
      how.setXY(i, steps, still);
    },
    done(count) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = how.needsUpdate = true;
    },
  };
}
