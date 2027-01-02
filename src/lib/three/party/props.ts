/** Things more than one party game's field is dressed with: painted textures, water, a crowd in its stand. Display only. */
import { AdditiveBlending, BoxGeometry, CanvasTexture, CapsuleGeometry, Color, ConeGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SphereGeometry, SRGBColorSpace, type Material, type Texture } from "three";
import { many, type SceneKit } from "./stage";

/** The colours of a field's things, in one place: 3D game art, never page chrome. */
/* design-lint-ignore-start: 3D game art */
export const PAINT = {
  white: "#F4F7FF", cream: "#E9ECF4", pale: "#AEC0EE", blue: "#2E5BD0", deep: "#12337F", red: "#E2353C", dark: "#10141F", iron: "#262C38", steel: "#C9D2E2",
  pool: "#1FB7E6", poolLight: "#8FEFFF", deck: "#D9DEE8", sand: "#E8DEC6", yellow: "#FFC83A", orange: "#F28A3C", green: "#3FBF6A", violet: "#7B4DFF", pink: "#F06AB0", night: "#05060C", navy: "#131A33",
  canvas: "#C99A5E", canvasDark: "#8A6233", canvasLight: "#EBC793", navyPlate: "#141A4A", rim: "#BFE0FF", danger: "#FF1414", dangerDeep: "#B00008", teal: "#14B8C4", cityWall: "#123A6B", cityDark: "#0A1730", lampWarm: "#F2B45C", lampCool: "#6CC7E8", stormSky: "#17305E", slab: "#141B2E", slabLight: "#2C3C5E", kerb: "#1D2A4A", cloud: "#5B5596", cloudGlow: "#6A4FC0", brassSky: "#D79A4C", dangerEdge: "#FF6A5A",
  reactorDark: "#04122E", reactorDeep: "#0A3F9C", reactorBlue: "#1C86F2", reactorHot: "#8FD6FF", reactorEdge: "#5FE3FF", reactorWall: "#101C38", reactorFloor: "#151A26", copper: "#C2703A", redHot: "#FF6456", amberHot: "#FFC23D",
  stoneHoney: "#D9A765", stoneMid: "#5C564F", stoneWet: "#2E3740", lagoon: "#0E8C9C", lagoonFar: "#1C8C9E", sandPale: "#B9BCCB", sandBlue: "#8FA6D6", sandDeep: "#3E5590", pond: "#0E6E86", pondNight: "#0A3550", moss: "#2E7A3C", rock: "#2A3348", bamboo: "#1F7A52", leaf: "#2C9A5E",
  iceTint: "#9CC4D0", ice: "#2FB4C8", iceCliff: "#3C8FC8", iceDeep: "#1E5A9C", dawnSnow: "#7F8FD0", dawnViolet: "#8A5FB0", dawnOrange: "#F0885A", dawnGold: "#FFC070", peakFar: "#A87C9E", peakNear: "#6E6AA8",
  vaultDark: "#0A1626", vaultWall: "#1F4E78", vaultFloor: "#27455E", brass: "#C99A3C", gold: "#FFB52E",
  polar: "#062A3A", snowNight: "#6E90BE", yard: "#1E2E4C", wagonRust: "#9A5A34", wagonBlue: "#2C52B4", wagonTeal: "#2A7F86", aurora: "#2BE0A8", auroraViolet: "#6A5AD8", crate: "#5A3A22",
  lapis: "#1C38B8", lapisDeep: "#101F7A", cherry: "#6E2A1E", cherryDark: "#2E1210", dusk: "#2A2466", duskGlow: "#6A4CC0",
  stoneWarm: "#D2AC72", peacock: "#12908C", peacockDeep: "#0A4F58",
  clay: "#C98A4C", clayLine: "#7E4B26", clayWall: "#B8693A", clayDark: "#4A2A1C", glaze: "#178A8E", glazeTop: "#2FB3AE", wood: "#8E5228", woodDark: "#2A170E", fire: "#FF7A1E", fireDeep: "#FF3C0A", fireHot: "#FFE08A",
  skyTop: "#12246E", skyMid: "#5A4AA0", sunset: "#FF8A3A", sunGold: "#FFD27A", sea: "#3A2E78", seaFar: "#8A4E8E", hull: "#7E88B4", hullDark: "#4C5480",
  shade: "#0B0E22", shadeBlue: "#141A3E",
  hallSky: "#4FB4EE", hallWall: "#8FA9AC", marbleSea: "#28726F", marbleSeaDeep: "#1F6262", marbleCream: "#A38E6E", marbleHoney: "#977F5A", column: "#0F5A5C", columnDark: "#083638", columnLight: "#2A8C88", postBlack: "#14161C", globeDark: "#23272F", globeLit: "#FFF4DC",
  cloth: "#1F8A57", clothDeep: "#0F5A3A", clothLight: "#3FB878", cardWood: "#7A2F1A", cardWall: "#1E3A30", cardFloor: "#26343C", cardDark: "#0A1412", cardNight: "#1A2660", cardDusk: "#34407E", cardPlate: "#16120F", cup: "#2E2320", ivory: "#F2EBD8", pip: "#15110E", boltInk: "#C0701C", diceLit: "#FFF0B8", diceDim: "#A39B8C",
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
export function water(size: number, tile: number, lite: boolean, { ink = PAINT.pool, light = PAINT.poolLight, how = 0.55, flatLight = false, wild = false }: { ink?: string; light?: string; how?: number; flatLight?: boolean; /** Open sea: uneven cells. */ wild?: boolean } = {}): { mesh: Group; move(time: number): void } {
  const net = (seed: number): Texture =>
    painted(256, 256, (c) => {
      // Cells of light, the same on all four sides so the tile repeats.
      const spots = Array.from({ length: 26 }, (_, i) => (wild ? [(Math.sin(i * 12.99 + seed * 7.1) * 43_758.5 % 1 + 1) % 1 * 256, (Math.sin(i * 78.23 + seed * 3.7) * 24_634.6 % 1 + 1) % 1 * 256] as const : [((i * 97 + seed * 31) * 53) % 256, ((i * 61 + seed * 17) * 89) % 256] as const));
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
  // With no shadows the lagoon and its moving highlights can share one opaque draw.
  if (lite && flatLight) {
    const map = net(1);
    const canvas = map.image as HTMLCanvasElement;
    const c = canvas.getContext("2d")!;
    c.globalCompositeOperation = "source-in";
    c.globalAlpha = how;
    c.fillStyle = light;
    c.fillRect(0, 0, 256, 256);
    c.globalCompositeOperation = "destination-over";
    c.globalAlpha = 1;
    c.fillStyle = ink;
    c.fillRect(0, 0, 256, 256);
    map.anisotropy = 1;
    mesh.add(new Mesh(flat, new MeshBasicMaterial({ map })));
    return { mesh, move(time) { map.offset.set(time / 52_000, Math.sin(time / 9_000) * 0.03); } };
  }
  const base = new Mesh(flat, new MeshStandardMaterial({ color: ink, roughness: 0.25, metalness: 0.05 }));
  base.receiveShadow = true;
  mesh.add(base);
  const nets = (lite ? [1] : [1, 2]).map((seed, i) => {
    const map = net(seed);
    const sheet = new Mesh(flat, new MeshBasicMaterial({ map, color: light, transparent: true, opacity: how, depthWrite: false }));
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

/** A dark house all round the field, from `from` out: heads and shoulders with a little light on them, and a phone held up here and there. */
export function nightCrowd(kit: SceneKit, { from, rows, y }: { from: number; rows: number; y: number }): { group: Group; move(time: number, joy: number): void } {
  const group = new Group();
  const lots: { at: readonly [number, number, number]; size: number; ink: string }[][] = [[], [], []];
  const phones: { at: readonly [number, number, number]; size: number }[] = [];
  const gap = kit.lite ? 2.5 : 1.65;
  for (let r = 0; r < rows; r++) {
    const out = from + r * 2;
    const each = Math.floor((Math.PI * 2 * out) / gap);
    for (let i = 0; i < each; i++) {
      const h = (i * 7_919 + r * 104_729) % 1_000;
      const a = ((i + (r % 2) / 2) / each) * Math.PI * 2;
      // Nobody stands between the camera and the field.
      if (h < 120 || Math.abs(a - Math.PI / 2) < 0.95) continue;
      const at = [Math.cos(a) * out, y + r * 0.95, Math.sin(a) * out] as const;
      lots[h % 3]!.push({ at, size: 0.95 + (h % 9) / 30, ink: h % 5 ? PAINT.shade : PAINT.shadeBlue });
      if (h > 968) phones.push({ at: [at[0], at[1] + 1.9, at[2]], size: 0.16 });
    }
  }
  const body = new CapsuleGeometry(0.5, 0.5, 3, 8);
  const head = new SphereGeometry(0.34, 10, 8);
  const cloth = matt(PAINT.white, { rough: 1 });
  const parts = lots.map((lot) => {
    const g = new Group();
    g.add(many(new InstancedMesh(body, cloth, lot.length), lot), many(new InstancedMesh(head, cloth, lot.length), lot.map((p) => ({ ...p, at: [p.at[0], p.at[1] + 0.92 * p.size, p.at[2]] as const }))));
    group.add(g);
    return g;
  });
  const lit = many(new InstancedMesh(new BoxGeometry(0.7, 1.2, 0.1), new MeshBasicMaterial({ color: PAINT.rim, toneMapped: false }), phones.length), phones);
  group.add(lit);
  return {
    group,
    move(time, joy) {
      parts.forEach((g, i) => (g.position.y = Math.abs(Math.sin(time / (460 - joy * 200) + i * 1.9)) * (0.05 + joy * 0.5)));
      lit.position.y = Math.sin(time / 500) * 0.1;
    },
  };
}

/** Coloured beams from high behind the field, sweeping slowly. */
export function beams(kit: SceneKit, { far, high, inks }: { far: number; high: number; inks: readonly string[] }): { group: Group; move(time: number, joy: number): void } {
  const group = new Group();
  const long = high * 2.3;
  const fade = painted(8, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, PAINT.white);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(0, 0, 8, 128);
  });
  const lights = inks.map((ink, i) => {
    const cone = new Mesh(new ConeGeometry(long * 0.16, long, 20, 1, true).translate(0, -long / 2, 0), new MeshBasicMaterial({ color: ink, map: fade, transparent: true, opacity: kit.lite ? 0.2 : 0.3, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: false }));
    const a = -Math.PI / 2 + ((i - (inks.length - 1) / 2) / inks.length) * Math.PI * 1.1;
    cone.position.set(Math.cos(a) * far, high, Math.sin(a) * far);
    group.add(cone);
    return { cone, a };
  });
  return {
    group,
    move(time, joy) {
      lights.forEach(({ cone, a }, i) => {
        cone.rotation.set(0.12 + Math.sin(time / (3_100 - joy * 1_500) + i * 2) * 0.22, 0, Math.cos(a) * 0.35 + Math.sin(time / (2_600 - joy * 1_200) + i * 1.3) * 0.34);
      });
    },
  };
}
