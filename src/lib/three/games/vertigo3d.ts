/**
 * Vertigo's 3D view (Dec 2026; display only, never read by the sim). The signed round-3 look (#752): the ball on the
 * floating course above the clouds, through the very chase camera the 2D renderer uses (vertigoView.ts vgCamera), so a
 * piece is drawn at the same screen point either way.
 *
 * Scene frame (three.js, y up): a course point (distance s, across u, lift) is vgScenePt(layout, s, u, lift). The decks,
 * glass, tiles, sliding platforms, strips and the gate are built here from the deal's pieces and the same layout, each
 * at the sim's own widths (the bounds rule: the deck's edges are the sim's ±hw, the platform's the sim's ±pw at
 * vgMoverX, a gem's half width VG_GEM_R). The gems and the masts come from the Blender file (scripts/three-art/vertigo.py);
 * the ball (Joe, 23 Dec 2026) is built here, its radius the sim's VG_DART_HW, and rolls, leans, hops and squashes as
 * vertigoBall.ts reads it from the state, its shadow on the deck. The sky behind is the
 * 2D renderer's own painting (drawVertigoSky); the pills, the juice, the fireworks and the finish are the 2D overlay
 * (drawVertigoOverlay) drawn over this view.
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  DoubleSide,
  Fog,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import type { CanvasSize } from "@/lib/arcade/engine";
import { arcadeFx } from "@/lib/arcade/arcadeFx.renderer";
import { drawingLive } from "@/lib/arcade/finishPlaque.renderer";
import { VERTIGO_REV_ROLL, type VrState } from "@/lib/arcade/vertigoRoll";
import { VERTIGO_REV_RACE,
  VG_BACK, VG_BOOST_TICKS, VG_DART_HW, VG_FALL, VG_FINISH, VG_GAP, VG_GEM_R, VG_GLASS, VG_LAUNCH, VG_MOVER, VG_MOVER_LEAD, VG_MOVER_PW,
  VG_START, VG_TILES, VG_TILE_COLS, VG_U, vgAfterGap, vgDealOf, vgMoverX, vgNext, type VgCourse, type VgPiece, type VgState,
} from "@/lib/arcade/vertigo";
import { BALL_DARK, BALL_LIGHT, BALL_RING, VERTIGO_FX, drawFireworks, drawVertigoOverlay, drawVertigoSky, vgLiveView, vgNoteTrail } from "@/lib/arcade/vertigo.renderer";
import { VG_BALL, vgBallMemory, vgBallPanel, vgBallPose, vgNoteBall } from "@/lib/arcade/vertigoBall";
import { reducedMotion } from "@/lib/arcade/art.renderer";
import { VG_HOVER, vgCamera, vgDartAt, vgLayout, vgPieceLayout, vgScenePt, vgStateLayout, type VgLayout } from "@/lib/arcade/vertigoView";
import type { Vec3 } from "../projection";
import { createHost } from "../host";
import { applyLighting, liteMaterials } from "../lighting";
import { loadProps, type PropSet } from "../loader";
import type { ThreeView, ThreeViewModule } from "../view";
import { VERTIGO_3D_URL } from "./vertigo3d.data";

const cu = (v: number) => v / VG_U;
/** The .glb's old craft at the sim's half span: no longer drawn (three-vertigo-check still measures the file's model). */
export const VG_DART_SCALE = cu(VG_DART_HW) / 0.21;
/** A gem's drawn shape: its half width is the sim's pickup radius; a little taller than wide, as the 2D diamond. */
export const VG_GEM_SHAPE = { across: cu(VG_GEM_R), tall: cu(VG_GEM_R) * 1.25 } as const;
/** The deck's slab depth (course units), as the 2D renderer's. */
const DECK_TH = 0.3;

const DECK = "#211F33"; // design-lint-ignore: 3D game art
const DECK_START = "#2A2A4E"; // design-lint-ignore: 3D game art
const DECK_FIN = "#4E3A20"; // design-lint-ignore: 3D game art
const DECK_FIN_WIN = "#8A5A1A"; // design-lint-ignore: 3D game art
const UNDER = "#0B0E24"; // design-lint-ignore: 3D game art
const EDGE = "#3FD8FF"; // design-lint-ignore: 3D game art
const EDGE_GLASS = "#BFF6FF"; // design-lint-ignore: 3D game art
const GOLD = "#FFD98A"; // design-lint-ignore: 3D game art
const AMBER = "#FFB547"; // design-lint-ignore: 3D game art
const STRIP = "#C25A10"; // design-lint-ignore: 3D game art
const VIOLET = "#8A4DFF"; // design-lint-ignore: 3D game art
const TILE = "#3A4AA0"; // design-lint-ignore: 3D game art
const TILE_WEAK = "#5A1A2A"; // design-lint-ignore: 3D game art
const MOVER = "#2E8FA0"; // design-lint-ignore: 3D game art
const MOVER_EDGE = "#5BFFD0"; // design-lint-ignore: 3D game art
const WHITE = "#FFF6E8"; // design-lint-ignore: 3D game art
const HAZE = "#F3947A"; // design-lint-ignore: 3D game art
const RED = "#FF5A6E"; // design-lint-ignore: 3D game art

/** A loft: a strip of quads through cross-sections (each a list of [across, lift] points) at the given distances. */
function loft(L: VgLayout, ss: readonly number[], section: (s: number) => readonly (readonly [number, number])[], closed = false): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const n = section(ss[0]!).length;
  for (const s of ss) for (const [u, h] of section(s)) pos.push(...vgScenePt(L, s, u, h));
  const segs = closed ? n : n - 1;
  for (let i = 0; i < ss.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * n + j;
      const b = i * n + ((j + 1) % n);
      const c = (i + 1) * n + ((j + 1) % n);
      const d = (i + 1) * n + j;
      idx.push(a, d, b, b, d, c);
    }
  }
  if (closed && n > 2) {
    // The two ends capped (the sections are convex): a closed piece that drops or tilts never shows its inside.
    const last = (ss.length - 1) * n;
    for (let j = 1; j < n - 1; j++) idx.push(0, j, j + 1, last, last + j + 1, last + j);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function range(a: number, b: number, step: number): number[] {
  const out: number[] = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(x);
  out.push(b);
  return out;
}

/** The ball at radius 1, its axle along x, as groups of light panels, dark panels and the hubs' rings (vgBallPanel). */
function ballGeometry(): BufferGeometry {
  const A = 20;
  const T = 48;
  const pos: number[] = [];
  const faces: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= A; i++) {
    const a = (i / A) * Math.PI;
    for (let j = 0; j <= T; j++) {
      // x along the axle, z back (ahead is −z), y up: the turn runs from ahead to up, as the 2D ball's.
      const t = (j / T) * Math.PI * 2;
      pos.push(Math.cos(a), Math.sin(a) * Math.sin(t), -Math.sin(a) * Math.cos(t));
    }
  }
  for (let i = 0; i < A; i++) {
    for (let j = 0; j < T; j++) {
      const k = i * (T + 1) + j;
      const q = faces[vgBallPanel(Math.cos(((i + 0.5) / A) * Math.PI), ((j + 0.5) / T) * Math.PI * 2)];
      q.push(k, k + 1, k + T + 2, k, k + T + 2, k + T + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  // On a unit ball a point is its own normal.
  g.setAttribute("normal", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(faces.flat());
  let at = 0;
  faces.forEach((f, m) => {
    g.addGroup(at, f.length, m);
    at += f.length;
  });
  return g;
}

interface Tile {
  mesh: Mesh;
  mid: number;
  weak: boolean;
}
interface Mover {
  mesh: Mesh;
  piece: VgPiece;
  across: Vector3;
}

class VertigoView implements ThreeView<VgState> {
  private readonly disposeLights: () => void;
  private readonly owned: { dispose(): void }[] = [];
  private readonly L: VgLayout;
  private readonly course: VgCourse;
  private readonly ball: Mesh;
  private readonly shadow: Mesh;
  private readonly shadowMat: MeshBasicMaterial;
  private readonly rolled = vgBallMemory();
  private readonly gems: Mesh[] = [];
  private readonly tiles: Tile[] = [];
  private readonly movers: Mover[] = [];
  private readonly finTop: MeshStandardMaterial;
  private readonly gateGlow: MeshBasicMaterial;
  private readonly tileMat: MeshStandardMaterial;
  private readonly weakMat: MeshStandardMaterial;
  private readonly glow: PointLight;
  private readonly trail: Mesh;
  private readonly trailPos: Float32Array;
  private readonly trailCol: Float32Array;
  private backdrop: CanvasTexture | null = null;
  private backdropCanvas: HTMLCanvasElement | null = null;

  constructor(
    private readonly host: NonNullable<ReturnType<typeof createHost>>,
    props: PropSet,
    state: Readonly<VgState>,
  ) {
    const scene = host.scene;
    const deal = vgDealOf(state as VgState);
    this.course = deal;
    const L = vgLayout(deal);
    this.L = L;
    this.disposeLights = host.renderer ? applyLighting(host.renderer, scene, "sunset", 200) : () => undefined;
    scene.background = new Color(UNDER);
    scene.fog = new Fog(new Color(HAZE), 14, 110);

    const std = (colour: string, metal = 0.4, rough = 0.45): MeshStandardMaterial => {
      const m = new MeshStandardMaterial({ color: new Color(colour), metalness: metal, roughness: rough });
      this.owned.push(m);
      return m;
    };
    const lit = (colour: string, opacity = 1): MeshBasicMaterial => {
      const m = new MeshBasicMaterial({ color: new Color(colour), toneMapped: false, transparent: opacity < 1, opacity, side: DoubleSide });
      this.owned.push(m);
      return m;
    };
    const deckMat = std(DECK, 0.3, 0.42);
    const startMat = std(DECK_START, 0.3, 0.42);
    this.finTop = std(state.ended === 1 ? DECK_FIN_WIN : DECK_FIN, 0.5, 0.3);
    const underMat = std(UNDER, 0.7, 0.45);
    const edgeMat = lit(EDGE);
    const edgeGlass = lit(EDGE_GLASS);
    const goldMat = lit(GOLD);
    const amberMat = lit(AMBER);
    const stripMat = lit(STRIP, 0.9);
    const violet = lit(VIOLET, 0.7);
    const white = lit(WHITE);
    const glassMat = new MeshStandardMaterial({ color: new Color("#7FE3FF"), transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, side: DoubleSide }); // design-lint-ignore: 3D game art
    this.owned.push(glassMat);
    this.tileMat = std(TILE, 0.3, 0.4);
    this.weakMat = new MeshStandardMaterial({ color: new Color(TILE_WEAK), emissive: new Color(AMBER), emissiveIntensity: 0.12 });
    this.owned.push(this.weakMat);
    const moverMat = std(MOVER, 0.3, 0.4);
    const moverEdge = lit(MOVER_EDGE);
    this.gateGlow = lit(GOLD);

    const add = (g: BufferGeometry, m: Material): Mesh => {
      const mesh = new Mesh(g, m);
      scene.add(mesh);
      this.owned.push(g);
      return mesh;
    };
    const c = deal;
    const main = L;
    c.pieces.forEach((p, i) => {
      const L = vgPieceLayout(main, i);
      const s1 = cu(p.s1);
      const s2 = cu(p.s2);
      const hw = cu(p.hw);
      const ss = range(s1, s2, 0.25);
      if (p.kind === VG_GAP) return;
      if (p.kind === VG_MOVER) {
        // The slide rails at each end; the platform is moved across each frame (the piece is straight: one across).
        const rhw = cu(c.rules.hw) * 1.25;
        for (const sv of [s1 + 0.05, s2 - 0.05]) add(loft(L, [sv - 0.025, sv + 0.025], () => [[-rhw, -0.27], [rhw, -0.27], [rhw, -0.3], [-rhw, -0.3]], true), amberMat);
        const pw = cu(Math.floor((c.rules.hw * VG_MOVER_PW) / 100));
        const ms = range(cu(p.s1 + VG_MOVER_LEAD), cu(p.s2 - VG_MOVER_LEAD), 0.3);
        const plat = add(loft(L, ms, () => [[-pw, -0.04], [pw, -0.04], [pw * 0.9, -0.24], [-pw * 0.9, -0.24]], true), moverMat);
        for (const sd of [-1, 1]) {
          const e = add(loft(L, ms, () => [[sd * pw - 0.04, -0.02], [sd * pw, -0.02], [sd * pw, -0.1], [sd * pw - 0.04, -0.1]], true), moverEdge);
          plat.add(e);
        }
        const mid = (s1 + s2) / 2;
        const a = vgScenePt(L, mid, 0);
        const b = vgScenePt(L, mid, 1);
        this.movers.push({ mesh: plat, piece: p, across: new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]) });
        return;
      }
      if (p.kind === VG_TILES) {
        const n = p.rows.length;
        for (let r = 0; r < n; r++) {
          const t1 = cu(p.s1 + r * p.rowLen);
          const t2 = r === n - 1 ? s2 : cu(p.s1 + (r + 1) * p.rowLen);
          for (let col = 0; col < VG_TILE_COLS; col++) {
            const weak = ((p.rows[r]! >> col) & 1) === 1;
            const u0 = -hw + (2 * hw * col) / VG_TILE_COLS + 0.035;
            const u1 = -hw + (2 * hw * (col + 1)) / VG_TILE_COLS - 0.035;
            const ts = [t1 + 0.035, (t1 + t2) / 2, t2 - 0.035];
            const mesh = add(loft(L, ts, () => [[u0, 0], [u1, 0], [u1, -0.2], [u0, -0.2]], true), this.tileMat);
            if (weak) {
              // A weak tile's amber trim (the mockup's tell), carried by the tile so it drops with it.
              const trims = [
                loft(L, ts, () => [[u0, 0.004], [u0 + 0.03, 0.004]]),
                loft(L, ts, () => [[u1 - 0.03, 0.004], [u1, 0.004]]),
                loft(L, [ts[0]!, ts[0]! + 0.03], () => [[u0, 0.004], [u1, 0.004]]),
                loft(L, [ts[2]! - 0.03, ts[2]!], () => [[u0, 0.004], [u1, 0.004]]),
              ];
              for (const g of trims) {
                this.owned.push(g);
                mesh.add(new Mesh(g, amberMat));
              }
            }
            this.tiles.push({ mesh, mid: (t1 + t2) / 2, weak });
          }
        }
        // The thin neon edge strips of a deck (the tiles carry no slab under them, so no under-glow).
        for (const sd of [-1, 1]) add(loft(L, ss, () => [[sd * hw - 0.05, 0.03], [sd * hw, 0.03], [sd * hw, -0.06], [sd * hw - 0.05, -0.06]], true), edgeMat);
        return;
      }
      if (p.kind === VG_GLASS) {
        add(loft(L, ss, () => [[-hw, 0], [hw, 0], [hw, -0.07], [-hw, -0.07]], true), glassMat);
        for (const sd of [-1, 1]) add(loft(L, ss, () => [[sd * hw - 0.035, 0.035], [sd * hw + 0.035, 0.035], [sd * hw + 0.035, -0.08], [sd * hw - 0.035, -0.08]], true), edgeGlass);
      } else {
        const th = p.kind === VG_START || p.kind === VG_FINISH ? 0.42 : DECK_TH;
        const top = p.kind === VG_START ? startMat : p.kind === VG_FINISH ? this.finTop : deckMat;
        add(loft(L, ss, () => [[-hw, 0], [hw, 0]]), top);
        add(loft(L, ss, () => [[hw, 0], [hw * 0.94, -th * 0.45], [hw * 0.55, -th], [-hw * 0.55, -th], [-hw * 0.94, -th * 0.45], [-hw, 0]]), underMat);
        const edge = p.kind === VG_FINISH ? goldMat : edgeMat;
        for (const sd of [-1, 1]) {
          add(loft(L, ss, () => [[sd * hw - 0.05, 0.03], [sd * hw, 0.03], [sd * hw, -0.06], [sd * hw - 0.05, -0.06]], true), edge);
          add(loft(L, ss, () => [[sd * hw * 0.6, -th - 0.005], [sd * hw * 0.5, -th - 0.005]]), violet);
        }
        // The panel seams: a lit line across every half unit.
        for (let x = Math.ceil(s1 / 0.5) * 0.5; x < s2; x += 0.5) add(loft(L, [x - 0.008, x + 0.008], () => [[-hw, 0.003], [hw, 0.003]]), lit("#AAE1FF", 0.35)); // design-lint-ignore: 3D game art
      }
      if (p.strip) {
        const sd = p.strip;
        add(loft(L, ss, () => [[sd * hw * 0.66, 0.004], [sd * hw * 0.9, 0.004]]), stripMat);
        for (let x = s1 + 0.2; x < s2 - 0.25; x += 0.5) {
          add(loft(L, [x, x + 0.2], (s) => (s === x ? [[sd * hw * 0.68, 0.012], [sd * hw * 0.72, 0.012]] : [[sd * hw * 0.76, 0.012], [sd * hw * 0.8, 0.012]])), amberMat);
          add(loft(L, [x, x + 0.2], (s) => (s === x ? [[sd * hw * 0.84, 0.012], [sd * hw * 0.88, 0.012]] : [[sd * hw * 0.76, 0.012], [sd * hw * 0.8, 0.012]])), amberMat);
        }
      }
      for (const j of vgNext(c, i)) {
        const nx = c.pieces[j]!;
        if (nx.kind !== VG_GAP && nx.kind !== VG_MOVER) continue;
        // At a split only the high bridge's side of the edge is a take-off.
        const at = nx.route ? vgPieceLayout(main, j) : L;
        const w = nx.route ? cu(nx.hw) : hw;
        for (let k = 0; k < 10; k += 2) {
          const u0 = -w + (2 * w * k) / 10;
          const u1 = -w + (2 * w * (k + 1)) / 10;
          add(loft(at, [s2 - 0.32, s2], () => [[u0, 0.006], [u1, 0.006]]), amberMat);
        }
      }
      // A split: the line between its two routes (the sim's own divide).
      if (vgNext(c, i).length > 1) for (let x = s2 - 3; x < s2 - 0.05; x += 0.6) add(loft(main, [x, x + 0.38], () => [[-0.03, 0.01], [0.03, 0.01]]), white);
      // A high bridge's front: a wall down to the take-off's height (below its top the Dart flies into it).
      if (p.fl) {
        const up = cu(p.fl);
        add(loft(L, [s1 + 0.001, s1 + 0.04], () => [[-hw, 0], [hw, 0], [hw, -up], [-hw, -up]], true), this.weakMat);
        for (const h of [0, -up]) add(loft(L, [s1 + 0.001, s1 + 0.004], () => [[-hw, h + 0.02], [hw, h + 0.02], [hw, h - 0.02], [-hw, h - 0.02]], true), amberMat);
      }
      if (vgAfterGap(c, i)) add(loft(L, [s1, s1 + 0.06], () => [[-hw, 0.008], [hw, 0.008]]), white);
      if (p.kind === VG_START) {
        for (const [rr, m] of [[0.62, edgeMat], [0.86, goldMat]] as const) {
          const pts: Vector3[] = [];
          for (let k = 0; k <= 48; k++) {
            const a = (k / 48) * Math.PI * 2;
            pts.push(new Vector3(...vgScenePt(L, cu(c.s0) + rr * Math.sin(a), rr * Math.cos(a), 0.01)));
          }
          add(new TubeGeometry(new CatmullRomCurve3(pts, true), 96, 0.022, 6, true), m);
        }
      }
      if (p.kind === VG_FINISH) this.buildGate(p, add, white);
    });

    // The masts, every 13 units, alternating sides.
    for (let sp = 6; sp < cu(c.pieces[c.pieces.length - 1]!.s2); sp += 13) {
      const side = Math.round(sp / 13) % 2 ? 1 : -1;
      if (c.routes?.some((r) => sp > cu(r.s1) - 6 && sp < cu(r.s2) + 6)) continue;
      const p = this.pieceAt(sp);
      const u = side * (Math.max(cu(p.hw), 0.8) + 2.2);
      const mast = this.propMesh(props, "mast");
      mast.position.set(...vgScenePt(L, sp, u, -9));
      scene.add(mast);
    }
    // The gems.
    c.gems.forEach((g) => {
      const m = this.propMesh(props, "gem");
      m.scale.set(VG_GEM_SHAPE.across, VG_GEM_SHAPE.tall, VG_GEM_SHAPE.across);
      m.position.set(...vgScenePt(vgStateLayout(L, g), cu(g.s), cu(g.u), VG_HOVER + cu(g.h)));
      scene.add(m);
      this.gems.push(m);
    });
    // The ball, its shadow and, while a boost burns, its glow.
    this.ball = add(ballGeometry(), std(BALL_LIGHT, 0, 0.45));
    this.ball.name = "ball";
    this.ball.material = [this.ball.material as Material, std(BALL_DARK, 0, 0.45), std(BALL_RING, 0, 0.5)];
    this.ball.matrixAutoUpdate = false;
    this.ball.frustumCulled = false;
    this.shadowMat = new MeshBasicMaterial({ color: new Color("#04030F"), transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false }); // design-lint-ignore: 3D game art
    this.owned.push(this.shadowMat);
    this.shadow = add(new CircleGeometry(1, 28), this.shadowMat);
    this.shadow.name = "ball-shadow";
    this.shadow.matrixAutoUpdate = false;
    this.shadow.renderOrder = 1;
    this.glow = new PointLight(new Color("#73E6FF"), 2.5, 2.5, 1.6); // design-lint-ignore: 3D game art
    scene.add(this.glow);
    // The trail: a ribbon through the view's memory of recent places (rebuilt each frame).
    const N = VG_BOOST_TICKS / 2;
    this.trailPos = new Float32Array(N * 2 * 3);
    this.trailCol = new Float32Array(N * 2 * 3);
    const tg = new BufferGeometry();
    tg.setAttribute("position", new BufferAttribute(this.trailPos, 3));
    tg.setAttribute("color", new BufferAttribute(this.trailCol, 3));
    const ti: number[] = [];
    for (let k = 0; k < N - 1; k++) ti.push(2 * k, 2 * k + 1, 2 * k + 3, 2 * k, 2 * k + 3, 2 * k + 2);
    tg.setIndex(ti);
    const tm = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false });
    this.trail = new Mesh(tg, tm);
    this.trail.frustumCulled = false;
    scene.add(this.trail);
    this.owned.push(tg, tm);
    if (host.software) liteMaterials(scene);
  }

  private pieceAt(s: number): VgPiece {
    const c = this.course;
    for (const p of c.pieces) if (p.s2 > s * VG_U && !p.route) return p;
    return c.pieces[c.pieces.length - 1]!;
  }

  private propMesh(props: PropSet, name: string): Mesh {
    const p = props.get(name);
    if (!p) return new Mesh(new BufferGeometry(), new MeshBasicMaterial());
    const mats = (Array.isArray(p.material) ? p.material : [p.material]).map((m) => {
      if (m.name === "engine" || m.name === "flame" || m.name === "beacon" || m.name === "gem") {
        const src = m as MeshStandardMaterial;
        const b = new MeshBasicMaterial({ color: src.color ?? new Color("#FFFFFF"), toneMapped: false }); // design-lint-ignore: 3D game art
        this.owned.push(b);
        return b;
      }
      return m;
    });
    return new Mesh(p.geometry, mats.length === 1 ? mats[0]! : mats);
  }

  private buildGate(p: VgPiece, add: (g: BufferGeometry, m: Material) => Mesh, white: Material): void {
    const L = this.L;
    const da = cu(this.course.gate);
    const hw = cu(p.hw);
    const hwA = hw + 0.15;
    for (let k = 0; k < 16; k += 2) {
      const u0 = -hw + (2 * hw * k) / 16;
      const u1 = -hw + (2 * hw * (k + 1)) / 16;
      add(loft(L, [da - 0.14, da + 0.14], () => [[u0, 0.006], [u1, 0.006]]), white);
    }
    for (let x = cu(p.s1) - 3; x < cu(p.s2) - 0.4; x += 0.55) {
      const q = this.pieceAt(x);
      if (q.kind === VG_GAP || q.kind === VG_MOVER) continue;
      for (const sd of [-1, 1]) {
        const g = new TubeGeometry(new CatmullRomCurve3([new Vector3(...vgScenePt(L, x, sd * (cu(q.hw) - 0.14), 0.02)), new Vector3(...vgScenePt(L, x, sd * (cu(q.hw) - 0.14), 0.06))]), 1, 0.035, 6, true);
        add(g, this.gateGlow);
      }
    }
    const arch: Vector3[] = [new Vector3(...vgScenePt(L, da, -hwA, -0.4))];
    for (let k = 0; k <= 24; k++) {
      const ang = (Math.PI * k) / 24;
      arch.push(new Vector3(...vgScenePt(L, da, -hwA * Math.cos(ang), 2 + 0.9 * Math.sin(ang))));
    }
    arch.push(new Vector3(...vgScenePt(L, da, hwA, -0.4)));
    add(new TubeGeometry(new CatmullRomCurve3(arch), 120, 0.09, 8, false), this.gateGlow);
  }

  /** The sky behind (the 2D renderer's painting through the same camera), repainted each frame. */
  private paintBackdrop(state: VgState, size: CanvasSize): void {
    if (typeof document === "undefined") return;
    const c = this.backdropCanvas ?? document.createElement("canvas");
    this.backdropCanvas = c;
    const w = Math.round(size.width);
    const h = Math.round(size.height);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const ctx = c.getContext("2d");
    if (!ctx) return;
    drawVertigoSky(ctx, vgCamera(this.L, state, size.width, size.height), this.L, state, size.width, size.height);
    if (!this.backdrop) {
      this.backdrop = new CanvasTexture(c);
      this.backdrop.colorSpace = SRGBColorSpace;
      this.owned.push(this.backdrop);
      this.host.scene.background = this.backdrop;
    } else this.backdrop.needsUpdate = true;
  }

  draw(state: Readonly<VgState>, size: CanvasSize, ratio: number): void {
    const s = state as VgState;
    const L = this.L;
    const view = vgLiveView();
    if (view) vgNoteTrail(view, s);
    this.paintBackdrop(s, size);
    const d = vgDartAt(s);
    const won = s.ended === 1;
    this.finTop.color.set(won ? DECK_FIN_WIN : DECK_FIN);
    this.gateGlow.color.set(won ? "#FFE9B8" : GOLD); // design-lint-ignore: 3D game art
    // Tiles: weak ones lit a beat ahead and dropping as the Dart nears; tiles behind it crumble away.
    for (const t of this.tiles) {
      const ahead = t.mid - d.s;
      let drop = 0;
      if (t.weak && ahead < 1.3) drop = (1.3 - ahead) * 1.6;
      // Tiles behind the Dart crumble once they are behind the chase camera (2 units back), out of the picture.
      if (ahead < -2.3) drop = Math.max(drop, (-2.3 - ahead) * 0.9);
      drop = drop * drop * 0.9;
      t.mesh.visible = drop <= 9;
      t.mesh.position.y = -drop;
      t.mesh.material = t.weak && (ahead < 5.6 || drop > 0) ? this.weakMat : this.tileMat;
    }
    for (const m of this.movers) m.mesh.position.copy(m.across).multiplyScalar(cu(vgMoverX(m.piece, s.tick)));
    // Gems: those passed are gone (taken ones burst in the overlay).
    this.gems.forEach((g, i) => {
      g.visible = i >= s.gi;
      if (!g.visible) return;
      const gem = this.course.gems[i]!;
      g.position.set(...vgScenePt(vgStateLayout(L, gem), cu(gem.s), cu(gem.u), VG_HOVER + cu(gem.h)));
      g.rotation.y = s.tick * 0.04 + i;
    });
    // The ball as it has rolled (scene axes: vgPt's (x, y, z) is (x, z, −y) here), squashed along the world's up.
    const falling = s.phase === VG_FALL;
    vgNoteBall(this.rolled, L, s);
    const pose = vgBallPose(L, s, this.rolled, reducedMotion());
    const r = VG_BALL.r;
    const axis = (v: readonly [number, number, number], k: number) => new Vector3(v[0] * k, v[2] * k * pose.squash, -v[1] * k);
    this.ball.matrix.makeBasis(axis(pose.axle, r), axis(pose.up, r), axis(pose.ahead, -r)).setPosition(pose.centre[0], pose.centre[2], -pose.centre[1]);
    // Its shadow stays on the deck, smaller and fainter the higher the ball is; none over a gap.
    this.shadow.visible = pose.shadow !== null;
    if (pose.shadow !== null) {
      const LS = vgStateLayout(L, s);
      const k = Math.min(1, pose.height / 0.8);
      const w = r * (0.96 - 0.3 * k);
      const o = new Vector3(...vgScenePt(LS, d.s, d.u, pose.shadow + 0.014));
      const x = new Vector3(...vgScenePt(LS, d.s, d.u + 1, pose.shadow + 0.014)).sub(o).setLength(w);
      const y = new Vector3(...vgScenePt(LS, d.s + 0.1, d.u, pose.shadow + 0.014)).sub(o).setLength(w);
      this.shadow.matrix.makeBasis(x, y, new Vector3().crossVectors(x, y).normalize()).setPosition(o);
      this.shadowMat.opacity = 0.62 - 0.27 * k;
    }
    this.glow.position.set(pose.centre[0], pose.centre[2] + r, -pose.centre[1]);
    this.glow.color.set("#FFAA55"); // design-lint-ignore: 3D game art
    this.glow.visible = s.boost > 0 && !falling;
    this.updateTrail(s, view?.trail ?? []);
    this.host.setCamera(vgCamera(L, s, size.width, size.height));
    this.host.render(size.width, size.height, ratio);
  }

  /** The glow behind the ball, on the deck it rolled along (as high as its hop in the air). */
  private updateTrail(s: VgState, mem: readonly { s: number; u: number; lift: number; boost: boolean; route?: number }[]): void {
    const N = this.trailPos.length / 6;
    const pts = s.phase === VG_LAUNCH || s.phase === VG_BACK ? [] : mem.slice(-N);
    const boost = s.boost > 0;
    const col = new Color(boost ? "#FF8C28" : "#14A0FF"); // design-lint-ignore: 3D game art
    for (let k = 0; k < N; k++) {
      const m = pts[Math.min(k, pts.length - 1)];
      const f = pts.length > 1 ? Math.min(k, pts.length - 1) / (pts.length - 1) : 0;
      const w = 0.045 * (0.15 + 0.85 * f);
      const a: Vec3 = m ? vgScenePt(vgStateLayout(this.L, m), m.s, m.u - w, m.lift - VG_HOVER + 0.02) : [0, -100, 0];
      const b: Vec3 = m ? vgScenePt(vgStateLayout(this.L, m), m.s, m.u + w, m.lift - VG_HOVER + 0.02) : [0, -100, 0];
      this.trailPos.set(a, k * 6);
      this.trailPos.set(b, k * 6 + 3);
      const glow = pts.length > 1 ? f * f * 0.1 : 0;
      for (const o of [0, 3]) this.trailCol.set([col.r * glow, col.g * glow, col.b * glow], k * 6 + o);
    }
    const g = this.trail.geometry;
    (g.getAttribute("position") as BufferAttribute).needsUpdate = true;
    (g.getAttribute("color") as BufferAttribute).needsUpdate = true;
  }

  overlay(ctx: CanvasRenderingContext2D, state: Readonly<VgState>, size: CanvasSize): void {
    const s = state as VgState;
    const view = vgLiveView();
    if (view) view.size = { width: size.width, height: size.height };
    // The live stage's frame (the 3D view is never a reveal's): the fireworks, then the overlay and the finish plaque.
    drawFireworks(ctx, vgCamera(this.L, s, size.width, size.height), this.L, s);
    drawingLive(() => arcadeFx(ctx, VERTIGO_FX, s, () => drawVertigoOverlay(ctx, s, size, view), size));
  }

  dispose(): void {
    for (const o of this.owned) o.dispose();
    this.host.scene.remove(this.glow);
    this.glow.dispose();
    this.host.scene.fog = null;
    this.disposeLights();
    this.host.dispose();
  }
}

/** The fall's red rail mark colour (the overlay draws it; kept here so the 3D palette lists every colour it uses). */
export const VG_3D_LOSS = RED;

/** The view on a host and props (three-vertigo-check draws it on a host with no renderer). */
export function vertigoViewOn(host: NonNullable<ReturnType<typeof createHost>>, props: PropSet, state: Readonly<VgState>): ThreeView<VgState> {
  return new VertigoView(host, props, state);
}

export const threeView: ThreeViewModule<VgState> = {
  supports: () => true,
  // Every round dealt now is a race: the look to have ready is its own.
  preload: () =>
    import("./vertigoStone3d").then((m) => m.preloadVertigoStone()).then(
      () => undefined,
      () => undefined,
    ),
  async create(canvas, state, onLost) {
    if (state.rev >= VERTIGO_REV_ROLL) {
      const host = createHost(canvas, onLost);
      return host ? ((await import("./vertigoRoll3d")).createVertigoRollView(host, state as unknown as VrState) as Promise<ThreeView<VgState>>) : null;
    }
    // Every race (vertigoRev 2 on) wears the signed stone look, in a chunk only its rounds load.
    if (state.rev >= VERTIGO_REV_RACE) {
      const host = createHost(canvas, onLost);
      return host ? (await import("./vertigoStone3d")).createVertigoStoneView(host) : null;
    }
    const props = await loadProps(VERTIGO_3D_URL);
    const host = createHost(canvas, onLost);
    if (!host) return null;
    return new VertigoView(host, props, state);
  },
};
