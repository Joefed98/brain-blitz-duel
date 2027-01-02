/** Things more than one party game's field is dressed with: painted textures, water, a crowd in its stand. Display only. */
import { BoxGeometry, CanvasTexture, CapsuleGeometry, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SphereGeometry, SRGBColorSpace, type Material, type Texture } from "three";
import { many, type SceneKit } from "./stage";

/** The colours of a field's things, in one place: 3D game art, never page chrome. */
/* design-lint-ignore-start: 3D game art */
export const PAINT = {
  white: "#F4F7FF", cream: "#E9ECF4", pale: "#AEC0EE", blue: "#2E5BD0", deep: "#12337F", red: "#E2353C", dark: "#10141F", iron: "#262C38", steel: "#C9D2E2",
  pool: "#1FB7E6", poolLight: "#8FEFFF", deck: "#D9DEE8", sand: "#E8DEC6", yellow: "#FFC83A", orange: "#F28A3C", green: "#3FBF6A", violet: "#7B4DFF", pink: "#F06AB0", night: "#05060C", navy: "#131A33",
} as const;
/* design-lint-ignore-end */

export function painted(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]): Texture {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: w, height: h });
  draw(canvas.getContext("2d")!);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
export const matt = (color: string, o: { rough?: number; metal?: number; map?: Texture; glow?: string; glowK?: number } = {}): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, map: o.map ?? null, emissive: new Color(o.glow ?? PAINT.night), emissiveIntensity: o.glow ? (o.glowK ?? 1) : 0 });
export function box(w: number, h: number, d: number, m: Material, [x, y, z]: readonly [number, number, number] = [0, 0, 0]): Mesh {
  const mesh = new Mesh(new BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Sunlit water: a net of light that drifts two ways at once. `move` it every frame. */
export function water(size: number, tile: number, lite: boolean): { mesh: Group; move(time: number): void } {
  const net = (seed: number): Texture =>
    painted(256, 256, (c) => {
      // Cells of light, the same on all four sides so the tile repeats.
      const spots = Array.from({ length: 26 }, (_, i) => [((i * 97 + seed * 31) * 53) % 256, ((i * 61 + seed * 17) * 89) % 256] as const);
      const px = c.createImageData(256, 256);
      for (let y = 0; y < 256; y++)
        for (let x = 0; x < 256; x++) {
          let [a, b] = [1e9, 1e9];
          for (const [sx, sy] of spots) {
            const dx = Math.abs(x - sx), dy = Math.abs(y - sy);
            const d = Math.hypot(Math.min(dx, 256 - dx), Math.min(dy, 256 - dy));
            if (d < a) [a, b] = [d, a];
            else if (d < b) b = d;
          }
          const edge = Math.max(0, 1 - (b - a) / 9) ** 2;
          px.data.set([255, 255, 255, Math.round(edge * 215)], (y * 256 + x) * 4);
        }
      c.putImageData(px, 0, 0);
    }, [size / tile, size / tile]);
  const mesh = new Group();
  const flat = new PlaneGeometry(size, size).rotateX(-Math.PI / 2);
  const base = new Mesh(flat, new MeshStandardMaterial({ color: PAINT.pool, roughness: 0.25, metalness: 0.05 }));
  base.receiveShadow = true;
  mesh.add(base);
  const nets = (lite ? [1] : [1, 2]).map((seed, i) => {
    const map = net(seed);
    const sheet = new Mesh(flat, new MeshBasicMaterial({ map, color: PAINT.poolLight, transparent: true, opacity: 0.55, depthWrite: false }));
    sheet.position.y = 0.02 * (i + 1);
    mesh.add(sheet);
    return map;
  });
  return {
    mesh,
    move(time) {
      nets.forEach((t, i) => t.offset.set((time / 52_000) * (i ? -1 : 1), Math.sin(time / 9_000 + i) * 0.03 + (i * time) / 70_000));
    },
  };
}

/** A stand full of people, from `x` -half to half, its front row at `z`. Three lots of them, each on its own beat. */
export function crowd(kit: SceneKit, { half, z, y, rows, colours, seat, gap = 1.35 }: { half: number; z: number; y: number; rows: number; colours: readonly string[]; seat: string; gap?: number }): { group: Group; move(time: number, joy: number): void } {
  const group = new Group();
  const steps = matt(seat, { rough: 0.95 });
  for (let r = 0; r < rows; r++) group.add(box(half * 2 + 6, 1, 1.9, steps, [0, y + r * 0.95 - 0.5, z - r * 1.8]));
  const each = Math.floor((half * 2) / (kit.lite ? gap * 1.6 : gap));
  const spots: { at: readonly [number, number, number]; ink: string; size: number }[][] = [[], [], []];
  for (let r = 0; r < rows; r++)
    for (let i = 0; i < each; i++) {
      const h = (i * 7_919 + r * 104_729) % 1_000;
      if (h < 90) continue;
      spots[h % 3]!.push({ at: [-half + (i + 0.5 + (r % 2) / 2) * ((half * 2) / each), y + r * 0.95 + 0.55, z - r * 1.8], ink: colours[h % colours.length]!, size: 0.85 + (h % 7) / 24 });
    }
  const body = new CapsuleGeometry(0.34, 0.62, 3, 8);
  const head = new SphereGeometry(0.27, 10, 8);
  const arm = new CapsuleGeometry(0.09, 0.62, 2, 5);
  const lots = spots.map((lot) => {
    const g = new Group();
    const cloth = matt(PAINT.white, { rough: 0.9 });
    const skin = matt(PAINT.white, { rough: 0.8 });
    g.add(many(new InstancedMesh(body, cloth, lot.length), lot), many(new InstancedMesh(head, skin, lot.length), lot.map((p) => ({ ...p, at: [p.at[0], p.at[1] + 0.78 * p.size, p.at[2]] as const }))));
    const up = lot.filter((_, i) => i % 2 === 0).flatMap((p) => [-1, 1].map((side) => ({ ...p, at: [p.at[0] + side * 0.42 * p.size, p.at[1] + 0.62 * p.size, p.at[2] + 0.05] as const })));
    g.add(many(new InstancedMesh(arm, cloth, up.length), up));
    group.add(g);
    return g;
  });
  return {
    group,
    move(time, joy) {
      lots.forEach((g, i) => (g.position.y = Math.abs(Math.sin(time / (430 - joy * 190) + i * 1.9)) * (0.07 + joy * 0.42)));
    },
  };
}
