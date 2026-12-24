/** The Captain in the cave: the lit 3D master (captain3d.ts) standing in the scene itself, so the rivers, the crystal and the day light him as they light the stone, and his weight shows on it. */
import { Box3, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, Vector3 } from "three";
import type { PropSet } from "@/lib/three/loader";
import { captain } from "../../../captain-joulz/source/captain3d";

export interface Stand { at: Vector3; quarter: number; scale: number; turn?: [number, number, number]; grounded: boolean; sun?: boolean }
export function runner(cap: PropSet, s: Stand): Group {
  const him = captain(cap, { glow: 1, air: s.sun ? 0.3 : 0.6 });
  const [pitch, yaw, tilt] = s.turn ?? [0, 0, 0], hip = new Group(), outer = new Group(), rad = Math.PI / 180;
  him.rotation.y = Math.PI / 2; // he runs away from us
  him.position.y = -1.0 * s.scale;
  him.scale.setScalar(s.scale);
  hip.position.y = 1.0 * s.scale; // his own turn is about his middle
  hip.rotation.set(pitch * rad, yaw * rad, tilt * rad, "YXZ");
  hip.add(him);
  outer.add(hip);
  outer.position.copy(s.at);
  outer.rotation.z = (s.quarter * Math.PI) / 2;
  if (s.grounded) { // where each boot bears: dark and tight under the sole, soft round it
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,.72)"); g.addColorStop(0.75, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const map = new CanvasTexture(c), dark = (px: number, pz: number, w: number, d: number, o: number) => {
      const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map, color: "#050204", transparent: true, opacity: o, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -60 }));
      m.rotation.x = -Math.PI / 2; m.position.set(px, 0.018, pz); m.renderOrder = 1; him.add(m);
    };
    dark(-0.06, 0, 1.25, 0.85, s.sun ? 0.35 : 0.62);
    for (const [n, p] of cap) if (n.startsWith("sole")) {
      const q = p.geometry.getAttribute("position"), v = new Vector3(), b = new Box3(); // only what bears: a heel in the air throws nothing here
      let low = 9;
      for (let i = 0; i < q.count; i++) low = Math.min(low, q.getY(i));
      for (let i = 0; i < q.count; i++) if (q.getY(i) < low + 0.03) b.expandByPoint(v.fromBufferAttribute(q, i));
      const m = b.getCenter(new Vector3()), w = b.max.x - b.min.x + 0.05, d = b.max.z - b.min.z + 0.05;
      if (low < 0.05) { dark(m.x, m.z, w * 2.3, d * 3.4, 0.9); dark(m.x, m.z, w * 1.1, d * 1.2, 0.95); }
    }
  }
  return outer;
}
/** The rivers at his heels and the cold of the crystal, close by him. */
export const lamp = (col: string, k: number, reach: number, at: Vector3) => { const l = new PointLight(new Color(col), k, reach, 1.7); l.position.copy(at); return l; };
