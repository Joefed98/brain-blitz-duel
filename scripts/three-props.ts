/**
 * A game's .glb read in a check with no browser: the props as src/lib/three/loader.ts gives them (one geometry a top-level
 * node, a group a material), with its pictures left out. Script-only.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Float32BufferAttribute, type BufferGeometry, type Material, type Mesh } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Prop, PropSet } from "../src/lib/three/loader";

function shapes(file: Buffer): ArrayBuffer {
  const n = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + n).toString()) as Record<string, unknown> & { materials?: { name: string }[] };
  delete json["images"];
  delete json["textures"];
  json.materials = (json.materials ?? []).map((m) => ({ name: m.name }));
  const bare = Buffer.from(JSON.stringify(json)), text = Buffer.concat([bare, Buffer.alloc((4 - (bare.length % 4)) % 4, " ")]), rest = file.subarray(20 + n), head = Buffer.from(file.subarray(0, 20));
  head.writeUInt32LE(20 + text.length + rest.length, 8);
  head.writeUInt32LE(text.length, 12);
  return new Uint8Array(Buffer.concat([head, text, rest])).buffer;
}

export async function readProps(path: string): Promise<{ props: PropSet; bytes: number; tag: string }> {
  const file = readFileSync(path);
  (globalThis as { self?: unknown }).self ??= globalThis;
  const { scene } = await new GLTFLoader().parseAsync(shapes(file), "");
  scene.updateMatrixWorld(true);
  const props = new Map<string, Prop>();
  for (const node of scene.children) {
    const parts: Mesh[] = [];
    node.traverse((o) => void ((o as Mesh).isMesh && parts.push(o as Mesh)));
    const geoms = parts.map((m) => {
      const g = m.geometry.clone() as BufferGeometry;
      for (const name of Object.keys(g.attributes)) {
        const a = g.getAttribute(name), out: number[] = [];
        for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out.push(a.getComponent(i, k));
        g.setAttribute(name, new Float32BufferAttribute(out, a.itemSize));
      }
      return g.applyMatrix4(m.matrixWorld);
    });
    if (!geoms.length) continue;
    const geometry = geoms.length === 1 ? geoms[0]! : mergeGeometries(geoms, true)!, mats = parts.map((m) => m.material as Material);
    geometry.computeBoundingBox();
    props.set(node.name, { geometry, material: mats.length === 1 ? mats[0]! : mats });
  }
  return { props, bytes: file.length, tag: createHash("sha256").update(file).digest("hex").slice(0, 10) };
}

/** How far the data file's bounds are from the props' own. */
export function boundsOff(props: PropSet, bounds: Readonly<Record<string, { min: readonly number[]; max: readonly number[] }>>): number {
  let off = props.size === Object.keys(bounds).length ? 0 : Infinity;
  for (const [n, p] of props) {
    const box = p.geometry.boundingBox!, b = bounds[n];
    if (!b) return Infinity;
    [box.min.toArray(), box.max.toArray()].forEach((c, i) => c.forEach((v, k) => (off = Math.max(off, Math.abs(v - (i ? b.max : b.min)[k]!)))));
  }
  return off;
}
