/** What pack.ts cuts for each of Sports part A's games, and by how much (the build scripts' file and part names). */

export interface Cut {
  /** The share of the triangles kept, and the furthest the shape may move (a share of the part's size). */
  ratio: number;
  error?: number;
  /** How much a change of the surface's light counts (its normals). */
  normal?: number;
  /** With the source's `eye`: how far past edge-on a triangle may turn before it is dropped (more for a thing that moves). */
  past?: number;
  /** By material, where one needs more or less. */
  by?: Readonly<Record<string, { ratio: number; error?: number; normal?: number }>>;
}
export interface Source {
  file: string;
  /** Lit by the baked light (its second texture coordinates are kept). */
  light?: boolean;
  /** The view's one camera (scene units), where it never moves: what faces away from it is dropped. */
  eye?: readonly [number, number, number];
  /** Closed shapes, though the build scripts left their materials two-sided: their backs may be dropped too. */
  solid?: boolean;
  only?: readonly string[];
  skip?: readonly string[];
  dropMaterials?: readonly string[];
  /** This model's pictured materials are packed as a model of their own ("<name>pics"), so the rest need no picture coordinates. */
  apart?: string;
  /** Materials that keep their picture, and how wide it is packed. */
  pictures?: Readonly<Record<string, { wide: number; quality?: number }>>;
  keepUv?: readonly string[];
  /** Models whose painted shade (vertex colours) is kept, as the first texture coordinate: how light it is. */
  shadeUv?: readonly string[];
  cut?: Readonly<Record<string, Cut>>;
}
export interface Job {
  title: string;
  file: string;
  from: readonly Source[];
  pictures: readonly { as: string; file: string; wide: number; quality: number }[];
}

export const JOBS: Readonly<Record<string, Job>> = {
  bullseye: {
    title: "Flightpath",
    file: "field",
    from: [
      {
        file: "flight",
        only: ["target"],
        pictures: { face: { wide: 512, quality: 80 }, straw: { wide: 512, quality: 72 }, wood: { wide: 256, quality: 74 } },
        eye: [0.22, 1.66, 2.3],
        solid: true,
        cut: { target: { ratio: 0.7, error: 0.003, normal: 0.3, past: 0.35, by: { face: { ratio: 1 } } } },
      },
      {
        file: "flightprops",
        only: ["arrow", "flaghi", "flaglo"],
        pictures: { vane: { wide: 96, quality: 82 }, vanew: { wide: 96, quality: 82 } },
        cut: { arrow: { ratio: 0.6, error: 0.004, normal: 0.2 }, "*": { ratio: 0.6, error: 0.004, normal: 0.3 } },
      },
      { file: "flightprops", only: ["quiver"], pictures: { wood: { wide: 256, quality: 74 } }, apart: "quiver", eye: [0.3, 1.6, 3.6], solid: true, cut: { quiver: { ratio: 0.4, error: 0.006, normal: 0.3, past: 0.3 } } },
      {
        // seen from the archer's own eye (in the bow's frame): it never turns
        file: "bowplay",
        pictures: { riser: { wide: 512, quality: 82 }, lam: { wide: 192, quality: 80 }, limb: { wide: 192, quality: 80 }, limbk: { wide: 128, quality: 80 } },
        eye: [-0.93, 0.12, 1.48],
        solid: true,
        cut: { bowplay: { ratio: 0.16, error: 0.003, normal: 0.3, past: 0.25 } },
      },
    ],
    pictures: [{ as: "env", file: "flight-env.png", wide: 512, quality: 88 }],
  },
  puckrush: {
    title: "Puck Rush",
    file: "puckhall",
    from: [
      { file: "puckapp", light: true, keepUv: ["surf"], cut: { table: { ratio: 0.42, error: 0.02, normal: 0.12 }, "*": { ratio: 0.5, error: 0.02, normal: 0.12 } } },
      { file: "puckprops", skip: ["slat"], cut: { striker: { ratio: 0.34, error: 0.03, normal: 0.12 }, keeper: { ratio: 0.34, error: 0.03, normal: 0.12 }, puck: { ratio: 0.3, error: 0.03, normal: 0.12 }, "*": { ratio: 0.6, error: 0.02, normal: 0.12 } } },
    ],
    pictures: [
      { as: "light", file: "puckapp-lm.png", wide: 1024, quality: 84 },
      { as: "env", file: "puckapp-env.png", wide: 512, quality: 88 },
    ],
  },
  bintoss: {
    title: "Swish",
    file: "swishhall",
    from: [
      {
        file: "swishapp",
        light: true,
        skip: ["view"],
        pictures: { floor: { wide: 512, quality: 74 }, desk: { wide: 768, quality: 78 } },
        eye: [0, 2.2, 3],
        apart: "room",
        cut: {
          room: { ratio: 0.4, error: 0.004, normal: 0.2, by: { floor: { ratio: 1 }, desk: { ratio: 0.3, error: 0.003, normal: 0.25 }, ceil: { ratio: 1 }, wall: { ratio: 1 }, frame: { ratio: 1 }, rug: { ratio: 0.3, error: 0.004 }, rugl: { ratio: 0.12, error: 0.004 }, brass: { ratio: 0.35, error: 0.003, normal: 0.25 } } },
          "*": { ratio: 0.5, error: 0.02, normal: 0.12 },
        },
      },
      {
        file: "swishprops",
        only: ["bin", "books", "box", "fanblades", "fancage", "fanstand", "paper0", "paper1", "paper2", "stool"],
        pictures: { card: { wide: 256, quality: 78 }, pages: { wide: 64, quality: 78 } },
        shadeUv: ["paper0", "paper1", "paper2"],
        cut: {
          bin: { ratio: 0.45, error: 0.006, normal: 0.3 },
          books: { ratio: 0.3, error: 0.008, normal: 0.12, by: { pages: { ratio: 1 }, foil: { ratio: 0.2, error: 0.01 } } },
          box: { ratio: 1 },
          paper0: { ratio: 0.075, error: 0.04, normal: 0.3 },
          paper1: { ratio: 0.075, error: 0.04, normal: 0.3 },
          paper2: { ratio: 0.075, error: 0.04, normal: 0.3 },
          fancage: { ratio: 0.14, error: 0.02, normal: 0.08 },
          "*": { ratio: 0.5, error: 0.015, normal: 0.2 },
        },
      },
    ],
    pictures: [
      { as: "light", file: "swishapp-lm.png", wide: 1024, quality: 82 },
      { as: "env", file: "swishapp-env.png", wide: 512, quality: 88 },
      { as: "view", file: "w_view.png", wide: 1024, quality: 78 },
    ],
  },
  alleyroll: {
    title: "Ringer",
    file: "ringhall",
    from: [
      {
        file: "ringerapp",
        light: true,
        pictures: { maple: { wide: 512, quality: 78 }, face: { wide: 512, quality: 80 }, dais: { wide: 384, quality: 80 } },
        eye: [0, 4.6, 5.1],
        apart: "cab",
        cut: {
          cab: { ratio: 0.42, error: 0.006, normal: 0.3, by: { maple: { ratio: 1 }, face: { ratio: 1 }, lac: { ratio: 0.5, error: 0.005, normal: 0.35 }, gold: { ratio: 0.36, error: 0.004, normal: 0.4 }, chrome: { ratio: 0.4, error: 0.004, normal: 0.4 } } },
          sign: { ratio: 0.45, error: 0.01, normal: 0.15 },
          atop: { ratio: 1 },
          btop: { ratio: 1 },
          arim: { ratio: 0.5, error: 0.01, normal: 0.3 },
          brim: { ratio: 0.5, error: 0.01, normal: 0.3 },
          "*": { ratio: 0.5, error: 0.015, normal: 0.2, past: 0.45 },
        },
      },
    ],
    pictures: [
      { as: "light", file: "ringerapp-lm.png", wide: 1536, quality: 82 },
      { as: "ring", file: "ringerapp-ring-lm.png", wide: 768, quality: 84 },
      { as: "env", file: "ringerapp-env.png", wide: 512, quality: 88 },
    ],
  },
};
