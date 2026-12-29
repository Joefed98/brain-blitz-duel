/**
 * Sports part A's 3D models, cut down for phones (Flightpath, Swish, Ringer, Puck Rush; Dec 2026; display only). Reads
 * what the signed mock-ups' Blender scripts built (README.md beside this) and writes, per game, public/3d/<id>/:
 *   <file>.glb        every model: simplified (meshoptimizer's simplifier, MIT, as three.js ships it), welded, quantised
 *                     (KHR_mesh_quantization), materials kept, unused texture coordinates and images dropped;
 *   <file>-light.webp the room's baked light; <file>-env.webp what its chrome and lacquer reflect (sRGB, over `scale`);
 * and src/lib/three/games/<file>3d.data.ts (addresses with a content hash, bytes, bounds).
 *
 * Deterministic: the same inputs give the same bytes. `--check` rebuilds and compares, writing nothing.
 *   bun scripts/three-art/sports_a/pack.ts <build folder> [game…] [--check]
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { Quaternion, Vector3 } from "three";
import { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import { JOBS, type Cut, type Job, type Source } from "./jobs";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ROOT = new URL("../../../", import.meta.url).pathname;
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const [SRC, ...only] = args.filter((a) => !a.startsWith("--"));
if (!SRC) throw new Error("name the build folder");
await MeshoptSimplifier.ready;

const COMP: Record<number, [any, number]> = { 5120: [Int8Array, 1], 5121: [Uint8Array, 1], 5122: [Int16Array, 2], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] };
const WIDE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

function read(file: string) {
  const d = readFileSync(file);
  const n = d.readUInt32LE(12);
  const json = JSON.parse(d.subarray(20, 20 + n).toString("utf8"));
  const bin = d.subarray(28 + n);
  const get = (i: number): Float32Array | Uint32Array => {
    const a = json.accessors[i];
    const v = json.bufferViews[a.bufferView];
    const [T, size] = COMP[a.componentType]!;
    const w = WIDE[a.type]!;
    const at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const step = v.byteStride ?? size * w;
    const max = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType as 5120]! : 1;
    const out = a.type === "SCALAR" ? new Uint32Array(a.count) : new Float32Array(a.count * w);
    for (let k = 0; k < a.count; k++) {
      const row = new T(bin.buffer.slice(bin.byteOffset + at + k * step, bin.byteOffset + at + k * step + size * w));
      for (let q = 0; q < w; q++) out[k * w + q] = row[q] / max;
    }
    return out;
  };
  const image = (i: number) => {
    const v = json.bufferViews[json.images[i].bufferView];
    return Buffer.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
  };
  return { json, get, image };
}

interface Part {
  mat: string;
  pos: Float32Array;
  nrm: Float32Array;
  uv: Float32Array | null;
  uv1: Float32Array | null;
  idx: Uint32Array;
}

/** One vertex where the build scripts wrote several with the same place and light (within a normal of 1 in 24, so soft edges join). */
function join(p: Part): Part {
  const seen = new Map<string, number>();
  const keep: number[] = [];
  let ext = 0;
  for (const v of p.pos) ext = Math.max(ext, Math.abs(v));
  const to = Array.from({ length: p.pos.length / 3 }, (_, i) => {
    const key = [
      ...[0, 1, 2].map((c) => Math.round((p.pos[i * 3 + c]! / ext) * 16000)), ...[0, 1, 2].map((c) => Math.round(p.nrm[i * 3 + c]! * 24)),
      ...(p.uv ? [Math.round(p.uv[i * 2]! * 8192), Math.round(p.uv[i * 2 + 1]! * 8192)] : []), ...(p.uv1 ? [Math.round(p.uv1[i * 2]! * 8192), Math.round(p.uv1[i * 2 + 1]! * 8192)] : []),
    ].join();
    let at = seen.get(key);
    if (at === undefined) {
      seen.set(key, (at = keep.length));
      keep.push(i);
    }
    return at;
  });
  const pick = (a: Float32Array, w: number) => new Float32Array(keep.flatMap((i) => [...a.subarray(i * w, i * w + w)]));
  const idx: number[] = [];
  for (let t = 0; t < p.idx.length; t += 3) {
    const [a, b, c] = [to[p.idx[t]!]!, to[p.idx[t + 1]!]!, to[p.idx[t + 2]!]!];
    if (a !== b && b !== c && a !== c) idx.push(a, b, c);
  }
  return { ...p, pos: pick(p.pos, 3), nrm: pick(p.nrm, 3), uv: p.uv && pick(p.uv, 2), uv1: p.uv1 && pick(p.uv1, 2), idx: new Uint32Array(idx) };
}

/** Only what the one camera can see: triangles turned away from `eye` by more than `past` (the sine) are left out. */
function facing(p: Part, eye: readonly number[], past: number, at: readonly number[]): Part {
  const v = (i: number) => new Vector3(p.pos[i * 3]! + at[0]!, p.pos[i * 3 + 1]! + at[1]!, p.pos[i * 3 + 2]! + at[2]!);
  const e = new Vector3(eye[0], eye[1], eye[2]);
  const idx: number[] = [];
  for (let t = 0; t < p.idx.length; t += 3) {
    const [a, b, c] = [v(p.idx[t]!), v(p.idx[t + 1]!), v(p.idx[t + 2]!)];
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (n.dot(e.clone().sub(a).normalize()) > -past) idx.push(p.idx[t]!, p.idx[t + 1]!, p.idx[t + 2]!);
  }
  return { ...p, idx: new Uint32Array(idx) };
}

/** Fewer triangles for the same shape: `ratio` of them kept, never further than `error` of the part's size away. */
function simplify(whole: Part, cut: Cut): Part {
  const p = join(whole);
  const n = p.pos.length / 3;
  const w = 3 + (p.uv ? 2 : 0) + (p.uv1 ? 2 : 0);
  const at = new Float32Array(n * w);
  for (let i = 0; i < n; i++) {
    at.set(p.nrm.subarray(i * 3, i * 3 + 3), i * w);
    if (p.uv) at.set(p.uv.subarray(i * 2, i * 2 + 2), i * w + 3);
    if (p.uv1) at.set(p.uv1.subarray(i * 2, i * 2 + 2), i * w + w - 2);
  }
  const weights = [cut.normal ?? 0.35, cut.normal ?? 0.35, cut.normal ?? 0.35, ...(p.uv ? [1, 1] : []), ...(p.uv1 ? [1, 1] : [])];
  const target = Math.max(3, Math.floor((p.idx.length * cut.ratio) / 3) * 3);
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(p.idx, p.pos, 3, at, w, weights, null, target, cut.error ?? 0.01, ["Permissive"]);
  return { ...p, idx: new Uint32Array(idx) };
}

/** One vertex for every distinct quantised (place, normal, uv), in the order the triangles first use them. */
function weld(p: Part, extent: number): { data: { pos: Int16Array; nrm: Int8Array; uv: Uint16Array | Float32Array | null; uv1: Uint16Array | null }; idx: number[]; n: number } {
  const seen = new Map<string, number>();
  const pos: number[] = [], nrm: number[] = [], uv: number[] = [], uv1: number[] = [], idx: number[] = [];
  // a picture that repeats keeps its coordinates as they are; the rest fit 0 to 1
  const wide = !!p.uv && p.uv.some((v) => v < -1e-4 || v > 1.0001);
  const unit = (v: number) => Math.max(0, Math.min(65535, Math.round(v * 65535)));
  for (let t = 0; t < p.idx.length; t += 3) {
    const tri: number[] = [];
    for (let k = 0; k < 3; k++) {
      const i = p.idx[t + k]!;
      const q = [0, 1, 2].map((c) => Math.round((p.pos[i * 3 + c]! / extent) * 32767));
      const m = [0, 1, 2].map((c) => Math.round(p.nrm[i * 3 + c]! * 127));
      const u = p.uv ? [p.uv[i * 2]!, p.uv[i * 2 + 1]!].map((v) => (wide ? Math.round(v * 8192) / 8192 : unit(v))) : [];
      const v = p.uv1 ? [unit(p.uv1[i * 2]!), unit(p.uv1[i * 2 + 1]!)] : [];
      const key = [...q, ...m, ...u, ...v].join();
      let at = seen.get(key);
      if (at === undefined) {
        seen.set(key, (at = seen.size));
        pos.push(...q, 0); nrm.push(...m, 0); uv.push(...u); uv1.push(...v);
      }
      tri.push(at);
    }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) idx.push(...tri);
  }
  return { data: { pos: new Int16Array(pos), nrm: new Int8Array(nrm), uv: p.uv ? (wide ? new Float32Array(uv) : new Uint16Array(uv)) : null, uv1: p.uv1 ? new Uint16Array(uv1) : null }, idx, n: seen.size };
}

async function webp(bytes: Buffer, wide: number | undefined, quality: number): Promise<Buffer> {
  const im = await loadImage(bytes);
  const k = wide ? Math.min(1, wide / im.width) : 1;
  const c = createCanvas(Math.round(im.width * k), Math.round(im.height * k));
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(im, 0, 0, c.width, c.height);
  return c.toBuffer("image/webp", quality);
}

async function build(id: string, job: Job) {
  const out: any = { asset: { version: "2.0", generator: "joulz sports_a/pack" }, scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [], extensionsUsed: ["KHR_mesh_quantization"], extensionsRequired: ["KHR_mesh_quantization"] };
  const chunks: Buffer[] = [];
  let size = 0;
  const view = (b: ArrayBufferView, target?: number, stride?: number) => {
    const buf = Buffer.from(b.buffer, b.byteOffset, b.byteLength);
    const pad = (4 - (size % 4)) % 4;
    if (pad) chunks.push(Buffer.alloc(pad));
    size += pad;
    out.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: buf.length, ...(target ? { target } : {}), ...(stride ? { byteStride: stride } : {}) });
    chunks.push(buf);
    size += buf.length;
    return out.bufferViews.length - 1;
  };
  const acc = (a: any) => out.accessors.push(a) - 1;
  const bounds: Record<string, { min: number[]; max: number[] }> = {};
  const mats = new Map<string, number>();
  const textures = new Map<string, number>();
  const report: string[] = [];
  for (const src of job.from.flatMap((f) => (f.apart ? [{ ...f, keep: null }, { ...f, only: [f.apart], keep: Object.keys(f.pictures ?? {}), as: `${f.apart}pics` }] : [{ ...f, keep: null }])) as (Source & { keep: string[] | null; as?: string })[]) {
    const { json, get, image } = read(`${SRC}/${src.file}.glb`);
    /** A material by its name: the mock-up's own numbers; its picture only where the job keeps one. */
    const material = async (i: number) => {
      const m = structuredClone(json.materials[i]);
      const key = `${src.file}:${m.name}`;
      if (mats.has(key)) return mats.get(key)!;
      const pic = src.pictures?.[m.name];
      for (const holder of [m, m.pbrMetallicRoughness ?? {}]) for (const k of Object.keys(holder)) if (k.endsWith("Texture") && !(pic && k === "baseColorTexture")) delete holder[k];
      for (const e of Object.values((m.extensions ?? {}) as Record<string, any>)) for (const k of Object.keys(e)) if (k.endsWith("Texture")) delete e[k];
      const t = m.pbrMetallicRoughness?.baseColorTexture;
      if (t && pic) {
        const tex = json.textures[t.index];
        const from = json.images[tex.source ?? tex.extensions?.EXT_texture_webp?.source];
        if (!textures.has(from.name)) {
          const img = await webp(image(json.images.indexOf(from)), pic.wide, pic.quality ?? 80);
          (out.images ??= []).push({ bufferView: view(img), mimeType: "image/webp", name: from.name });
          (out.samplers ??= [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }]);
          (out.textures ??= []).push({ sampler: 0, extensions: { EXT_texture_webp: { source: out.images.length - 1 } } });
          textures.set(from.name, out.textures.length - 1);
          report.push(`${from.name} ${img.length}`);
        }
        m.pbrMetallicRoughness.baseColorTexture = { index: textures.get(from.name), texCoord: 0 };
      }
      mats.set(key, out.materials.push(m) - 1);
      for (const e of [...Object.keys(m.extensions ?? {}), ...(t && pic ? ["EXT_texture_webp"] : [])]) if (!out.extensionsUsed.includes(e)) out.extensionsUsed.push(e);
      return mats.get(key)!;
    };
    for (const ni of json.scenes[json.scene ?? 0].nodes) {
      const node = json.nodes[ni];
      if (src.skip?.includes(node.name) || (src.only && !src.only.includes(node.name))) continue;
      const cut: Cut = src.cut?.[node.name] ?? src.cut?.["*"] ?? { ratio: 1 };
      const parts: { part: Part; mat: number }[] = [];
      const [t, r, s] = [node.translation ?? [0, 0, 0], node.rotation, node.scale ?? [1, 1, 1]];
      const turn = new Quaternion(...((r ?? [0, 0, 0, 1]) as [number, number, number, number]));
      /** A turned model is packed as it stands. */
      const stand = (a: Float32Array) => {
        if (!r) return a;
        const v = new Vector3();
        for (let i = 0; i < a.length; i += 3) v.fromArray(a, i).applyQuaternion(turn).toArray(a, i);
        return a;
      };
      for (const prim of json.meshes[node.mesh].primitives) {
        const name = json.materials[prim.material]?.name ?? "";
        if (src.dropMaterials?.includes(name) || (src.apart === node.name && !src.keep && src.pictures?.[name])) continue;
        if (src.keep && !src.keep.includes(name)) continue;
        const pos = new Float32Array(get(prim.attributes.POSITION));
        for (let i = 0; i < pos.length; i++) pos[i] = pos[i]! * s[i % 3];
        stand(pos);
        // the loader joins a model's parts, so they all have what one of them needs
        const pictured = json.meshes[node.mesh].primitives.some((q: any) => src.pictures?.[json.materials[q.material]?.name] && !(src.apart === node.name && !src.keep));
        let uv = pictured || src.keepUv?.includes(node.name) ? (get(prim.attributes.TEXCOORD_0) as Float32Array) : null;
        if (src.shadeUv?.includes(node.name)) {
          // the model's own painted shade (its vertex colours are near grey), carried as a place on a grey ramp
          const c = get(prim.attributes.COLOR_0);
          uv = new Float32Array((c.length / 4) * 2).map((_, i) => (i % 2 ? 0.5 : c[(i >> 1) * 4 + 1]!));
        }
        const lit = src.light && prim.attributes.TEXCOORD_1 !== undefined ? (get(prim.attributes.TEXCOORD_1) as Float32Array) : null;
        const part: Part = { mat: name, pos, nrm: stand(new Float32Array(get(prim.attributes.NORMAL))), uv, uv1: lit, idx: get(prim.indices) as Uint32Array };
        const one = cut.by?.[name] ?? cut;
        const seen = src.eye && (src.solid || !json.materials[prim.material]?.doubleSided) ? facing(part, src.eye, cut.past ?? 0.05, t) : part;
        if (seen.idx.length) parts.push({ part: one.ratio < 1 ? simplify(seen, one) : seen, mat: await material(prim.material) });
      }
      let ext = 0;
      for (const { part } of parts) for (const i of part.idx) for (let c = 0; c < 3; c++) ext = Math.max(ext, Math.abs(part.pos[i * 3 + c]!));
      const prims: any[] = [];
      let tris = 0, verts = 0;
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const { part, mat } of parts) {
        if (!part.idx.length) continue;
        const w = weld(part, ext);
        const mn = [32767, 32767, 32767], mx = [-32767, -32767, -32767];
        for (let i = 0; i < w.data.pos.length; i++) if (i % 4 < 3) { mn[i % 4] = Math.min(mn[i % 4]!, w.data.pos[i]!); mx[i % 4] = Math.max(mx[i % 4]!, w.data.pos[i]!); }
        for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c]!, (mn[c]! / 32767) * ext + t[c]); hi[c] = Math.max(hi[c]!, (mx[c]! / 32767) * ext + t[c]); }
        const attributes: any = {
          POSITION: acc({ bufferView: view(w.data.pos, 34962, 8), componentType: 5122, normalized: true, count: w.n, type: "VEC3", min: mn, max: mx }),
          NORMAL: acc({ bufferView: view(w.data.nrm, 34962, 4), componentType: 5120, normalized: true, count: w.n, type: "VEC3" }),
        };
        if (w.data.uv) attributes.TEXCOORD_0 = acc({ bufferView: view(w.data.uv, 34962), ...(w.data.uv instanceof Float32Array ? { componentType: 5126 } : { componentType: 5123, normalized: true }), count: w.n, type: "VEC2" });
        if (w.data.uv1) attributes.TEXCOORD_1 = acc({ bufferView: view(w.data.uv1, 34962), componentType: 5123, normalized: true, count: w.n, type: "VEC2" });
        const small = w.n < 65536;
        const indices = acc({ bufferView: view(small ? new Uint16Array(w.idx) : new Uint32Array(w.idx), 34963), componentType: small ? 5123 : 5125, count: w.idx.length, type: "SCALAR" });
        prims.push({ attributes, indices, material: mat });
        tris += w.idx.length / 3;
        verts += w.n;
      }
      const title = src.as ?? node.name;
      if (!prims.length) continue;
      out.meshes.push({ name: title, primitives: prims });
      out.scenes[0].nodes.push(out.nodes.push({ name: title, mesh: out.meshes.length - 1, scale: [ext, ext, ext], ...(t.some((v: number) => v) ? { translation: t } : {}) }) - 1);
      bounds[title] = { min: lo.map((v) => +v.toFixed(5)), max: hi.map((v) => +v.toFixed(5)) };
      report.push(`${title} ${tris} tris ${verts} verts`);
    }
  }
  const bin = Buffer.concat([...chunks, Buffer.alloc((4 - (size % 4)) % 4)]);
  out.buffers = [{ byteLength: bin.length }];
  let js = Buffer.from(JSON.stringify(out));
  js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const head = Buffer.alloc(20);
  head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const mid = Buffer.alloc(8);
  mid.writeUInt32LE(bin.length, 0); mid.writeUInt32LE(0x004e4942, 4);
  const files: [string, Buffer][] = [[`${job.file}.glb`, Buffer.concat([head, js, mid, bin])]];
  for (const p of job.pictures) files.push([`${job.file}-${p.as}.webp`, await webp(readFileSync(`${SRC}/${p.file}`), p.wide, p.quality)]);

  const NAME = job.file.toUpperCase();
  const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex").slice(0, 10);
  const total = files.reduce((a, [, b]) => a + b.length, 0);
  const url = (n: string, b: Buffer) => `/3d/${id}/${n}?v=${hash(b)}`;
  const ts = `/** ${job.title}'s signed 3D models, their baked light and what they reflect (scripts/three-art/sports_a/pack.ts; display only, never read by a sim). */
export const ${NAME}_3D = {
  models: ${JSON.stringify(url(...files[0]!))},
${files.slice(1).map(([n, b], i) => `  ${job.pictures[i]!.as.replace(/-(\w)/g, (_, c) => c.toUpperCase())}: ${JSON.stringify(url(n, b))},`).join("\n")}
} as const;
/** What they weigh together, in bytes. */
export const ${NAME}_3D_BYTES = ${total};
/** Each model's bounds in its own frame (scene units, y up), read from the packed file: the bounds check's measure. */
export const ${NAME}_3D_BOUNDS: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>> = ${JSON.stringify(bounds)};
`;
  const all: [string, Buffer][] = [...files.map(([n, b]) => [`public/3d/${id}/${n}`, b] as [string, Buffer]), [`src/lib/three/games/${job.file}3d.data.ts`, Buffer.from(ts)]];
  if (CHECK) {
    const bad = all.filter(([f, b]) => !existsSync(ROOT + f) || !readFileSync(ROOT + f).equals(b)).map(([f]) => f);
    console.log(bad.length ? `FAIL ${id}: differs ${bad.join(", ")}` : `PASS ${id}: rebuilt byte for byte (${total} bytes)`);
    if (bad.length) process.exitCode = 1;
    return;
  }
  mkdirSync(`${ROOT}public/3d/${id}`, { recursive: true });
  for (const [f, b] of all) writeFileSync(ROOT + f, b);
  console.log(`${id}: ${total} bytes (${files.map(([n, b]) => `${n} ${b.length}`).join(", ")})\n  ${report.join("; ")}`);
}

for (const [id, job] of Object.entries(JOBS)) if (!only.length || only.includes(id)) await build(id, job);
