/**
 * Downhill's signed mountain (downhillRev 3; looks build, December 2026; display only, never read by the sim): a bright day,
 * cut corduroy between orange nets, chalets and snow-laden spruces stepping down both sides, timing arches at the splits
 * and the red arch, its church and its crowd at the foot. From the signed mockup's own scene (docs/design/mockups-dec-2026/
 * claude/sports/source/scenes/downhill.ts on claude/sports-mockups-b-dec22), laid along the sim's own course. The gates'
 * poles and panels and the nets stand on the sim's lines (downhill3dLayout.ts); everything else stands outside the nets.
 */
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CircleGeometry, CylinderGeometry, CatmullRomCurve3, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Fog, Group, HemisphereLight,
  InstancedMesh, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, SphereGeometry, TubeGeometry, Vector2, Vector3,
  type CanvasTexture, type DirectionalLight, type Material, type Object3D, type Sprite, type Texture,
} from "three";
import { downhillPoles, downhillSplitGates, type DownhillLevel, type DownhillGate } from "@/lib/arcade/downhill";
import type { DvHill } from "@/lib/arcade/downhillView";
import type { ThreeHost } from "../host";
import type { V3 } from "./athleteRig";
import { DH3D, dh3dS, dh3dX, type Dh3dWidths } from "./downhill3dLayout";
import { MTN_ARCH, MTN_MARK, mtnBeam, MTN_LINE, MTN_PALE, MTN_SPLIT_AHEAD, MTN_START, MTN_TRUSS } from "./downhillMtnLayout";
import { canvasTex, clamp, crowd, dome, envFrom, fbm, glow, lerp, lit, merge, noise2, paint, painted, rng, smooth, sun, type Atlas, type Crowd, type Fan } from "./nightKit";

const N = noise2(31), UP = new Vector3(0, 1, 0);
const RED = "#d3202f", BLUE = "#1c55c4", GOLD = "#e8b04a", NAVY = "#14265e", WHITE = "#f3f6fb", ORANGE = "#ff4a1c"; // design-lint-ignore: 3D game art (race paint)
const HAZE = "#cfe3f6"; // design-lint-ignore: 3D game art (mountain haze)
/** The far shapes stand this far round the camera, and move with it. */
const FAR = 620;
const CHUNK = 100;
/** Chalets, trees and people are drawn from this far behind the camera to this far ahead of it (m). */
const BEHIND = 30, AHEAD = 430;
/** Spruces nearer than this have every bough. */
const FULL_TREE = 110;
/** The day's light, from ahead and to the right, so shadows fall back up the hill to the left. */
const SUN: V3 = [0.72 * 46, 0.58 * 46, -0.42 * 46];

type RGB = readonly number[];
const mixc = (a: RGB, b: RGB, t: number): number[] => a.map((v, i) => lerp(v, b[i]!, clamp(t)));
const bolt = (g: CanvasRenderingContext2D, x: number, y: number, h: number, colour: string) => {
  const k = h / 26;
  g.fillStyle = colour;
  g.beginPath();
  ([[2, -13], [-7, 1], [-0.5, 1], [-3, 13], [7, -3], [0.5, -3]] as const).forEach(([a, b], i) => (i ? g.lineTo(x + a * k, y + b * k) : g.moveTo(x + a * k, y + b * k)));
  g.closePath();
  g.fill();
};

/* ---------------------------------------------------------------- painted surfaces */

/** Groomed snow: cut ridges, a lit face and a shaded groove each, hard ice grain, and the machine's pass line. 2.6 m wide. */
const cordTex = () =>
  paint(512, 1024, (x, y) => {
    const u = (x / 512) * 13 + (N(y / 32, Math.floor((x / 512) * 13) * 3.1) - 0.5) * 0.08, t = u - Math.floor(u), ridge = t < 0.17 ? -0.13 : t < 0.32 ? 0.055 : t < 0.72 ? 0.02 : -0.02;
    const g = N(x * 0.8, y * 0.8) - 0.5, chip = N(x / 4 + 40, y / 4) > 0.86 ? 0.045 : 0, nick = N(x / 8 + 9, y / 3) > 0.9 ? -0.05 : 0, pass = x < 9 ? -0.2 : x < 17 ? 0.07 : 0, k = 0.935 + ridge + g * 0.07 + chip + nick + pass;
    return [236 * k, 244 * k, 255 * Math.min(1, k * 1.03)];
  }, { repeat: [1, 1] });
const softTex = () =>
  paint(256, 256, (x, y) => {
    const f = (N(x / 32, y / 32) + N(x / 16 + 40, y / 16 + 9) * 0.5) / 1.5 - 0.5, e = N(x, y) - 0.5, k = 0.95 + f * 0.16 + e * 0.11;
    return [242 * k, 248 * k, 255 * Math.min(1, k)];
  }, { repeat: [1, 1] });
const netTex = () =>
  canvasTex(256, 128, (g) => {
    g.strokeStyle = ORANGE;
    g.lineWidth = 5;
    for (let i = -128; i < 256; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 128, 128);
      g.moveTo(i + 128, 0);
      g.lineTo(i, 128);
      g.stroke();
    }
    g.fillStyle = ORANGE;
    g.fillRect(0, 0, 256, 11);
    g.fillRect(0, 118, 256, 10);
  }, { repeat: [1, 1] });
const panelTex = (col: string) =>
  canvasTex(256, 192, (g) => {
    g.fillStyle = col;
    g.fillRect(0, 0, 256, 192);
    g.fillStyle = "rgba(255,255,255,.95)"; // design-lint-ignore: 3D game art (gate panel)
    g.fillRect(0, 14, 256, 9);
    g.fillRect(0, 169, 256, 9);
    bolt(g, 128, 96, 112, WHITE);
  });
const PLANK: readonly RGB[] = [[150, 92, 54], [112, 68, 42], [176, 116, 70]];
const plankAt = (k: number, x: number, y: number): number[] => {
  const r = Math.floor(y / 21), e = y % 21 < 2, g = N(x * 0.06 + r * 9 + k * 40, y * 0.6) - 0.5, t = N(r * 3.3 + k * 9, 2), q = (e ? 0.5 : 0.84 + t * 0.32) * (1 + g * 0.36);
  return PLANK[k]!.map((v) => v * q);
};
/** Bare rock showing through snow in hard-edged ledges. */
const cliffTex = () =>
  paint(512, 512, (x, y) => {
    const q = y + x * 0.35, a = fbm(N, x / 20, q / 8, 5), b = fbm(N, x / 5 + 50, q / 2.2 + 50, 3), t = a * 0.66 + b * 0.34, r = smooth(0.49, 0.515, t), v = 0.86 + (b - 0.45) * 0.9;
    return [lerp(255, 142 * v, r * 0.66), lerp(255, 158 * v, r * 0.66), lerp(255, 196 * v, r * 0.66)];
  }, { repeat: [1, 1] });
const sky = () =>
  paint(512, 256, (x, y) => {
    const h = (1 - y / 256 - 0.5) * 2, hh = clamp(h), base = hh < 0.2 ? mixc([214, 234, 250], [110, 176, 236], hh / 0.2) : mixc([110, 176, 236], [28, 84, 184], (hh - 0.2) / 0.5);
    const k = smooth(0.85, 1, x / 512), c = (X: number) => fbm(N, X / 30, y / 11, 5), m = smooth(0.5, 0.64, lerp(c(x), c(x - 512), k)) * smooth(0.03, 0.14, hh) * 0.85;
    return h < 0 ? [200, 216, 234] : mixc(base, [255, 255, 255], m);
  });

/* ---------------------------------------------------------------- shapes */

/** A mountain wall `w` wide and `h` high, its foot at z 0, running back `d`; snow on the shelves, rock on the faces. */
function peaks(w: number, d: number, h: number, seed: number): BufferGeometry {
  const U = 230, V = 34, P: number[] = [], C: number[] = [], I: number[] = [], T: number[] = [];
  const H = (u: number, v: number) => {
    let a = 0, k = 0.55, x = u * 7 + seed * 11 + 9 + 0.35 * N(u * 9, v * 6 + 3), y = v * 4.2 * (d / 400) + seed * 5 + 9;
    for (let i = 0; i < 6; i++) {
      a += k * (1 - Math.abs(2 * N(x, y) - 1)) ** 1.7;
      x *= 2.07;
      y *= 2.07;
      k *= 0.47;
    }
    return a * Math.sin(Math.PI * Math.min(1, v * 0.62)) ** 0.8;
  };
  const Y: number[][] = [];
  for (let j = 0; j <= V; j++) Y.push(Array.from({ length: U + 1 }, (_, i) => H(i / U, j / V)));
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const u = i / U, y = Y[j]![i]!, sl = Math.abs(Y[j]![Math.min(U, i + 1)]! - Y[j]![Math.max(0, i - 1)]!) + Math.abs(Y[Math.min(V, j + 1)]![i]! - Y[Math.max(0, j - 1)]![i]!) * 0.35;
    const rock = smooth(0.1, 0.24, sl + (N(u * 190, j * 2) - 0.5) * 0.12) * 0.5, low = smooth(0.24, 0.1, y) * 0.3;
    P.push((u - 0.5) * w, y * h * (0.62 + 0.5 * N(u * 5 + seed * 3, 2)), (-j / V) * d);
    T.push(((u - 0.5) * w) / 210, (y * h) / 210);
    C.push(...mixc(mixc([0.86, 0.91, 1], [0.3, 0.35, 0.48], rock), [0.36, 0.46, 0.55], low));
    if (i < U && j < V) {
      const a = j * (U + 1) + i;
      I.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("color", new Float32BufferAttribute(C, 3));
  g.setAttribute("uv", new Float32BufferAttribute(T, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
/** A snow-laden spruce, unit height: `K` skirts of `n` boughs. */
/** The furthest a branch reaches from the trunk, for each metre of its height: the race's trees keep inside their net by it. */
const SPRUCE_REACH = 0.3;
function spruce(seed: number, K: number, n: number): BufferGeometry {
  const R = rng(seed), P: number[] = [], C: number[] = [], Q: number[] = [];
  const tri = (a: number[], b: number[], c: number[], ca: RGB, cb: RGB, cc: RGB) => (P.push(...a, ...b, ...c), C.push(...ca, ...cb, ...cc));
  const dk = [0.022, 0.07, 0.065], md = [0.05, 0.14, 0.11];
  for (let k = 0; k < K; k++) {
    const t = k / (K - 1), y0 = 0.08 + 0.76 * t, r = 0.22 * Math.pow(1 - t, 0.85) + 0.028, h = (0.2 - 0.07 * t) * (K < 7 ? 1.5 : 1), turn = R() * 6;
    for (let i = 0; i < n; i++) {
      const a = turn + (i / n) * 6.283, d = 6.283 / n, L = r * (0.82 + R() * 0.36), dr = (0.03 + R() * 0.045) * (1.2 - t);
      const v = (q: number, rr: number, y: number) => [Math.cos(q) * rr, y, Math.sin(q) * rr];
      const top = v(a, 0.004, y0 + h), tip = v(a, L, y0 - dr), l = v(a - d * 0.6, r * 0.56, y0 + 0.012), m = v(a + d * 0.6, r * 0.56, y0 + 0.012), un = v(a, r * 0.18, y0 + 0.008);
      const sn = R() < 0.72 ? [0.86, 0.92, 1] : [0.2, 0.33, 0.32], s2 = v(a, L * 0.72, y0 - dr * 0.4 + 0.012);
      tri(top, m, s2, dk, md, sn);
      tri(top, s2, l, dk, sn, md);
      tri(s2, m, tip, sn, md, sn);
      tri(s2, tip, l, sn, sn, md);
      if (K >= 7) {
        tri(un, tip, m, dk, md, dk);
        tri(un, l, tip, dk, dk, md);
      }
    }
  }
  const q = new Vector3();
  for (let i = 0; i < P.length; i += 3) {
    q.set(P[i]! * 5, 0.42, P[i + 2]! * 5).normalize();
    Q.push(q.x, q.y, q.z);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new Float32BufferAttribute(Q, 3));
  g.setAttribute("color", new Float32BufferAttribute(C, 3));
  return merge([painted(new CylinderGeometry(0.013, 0.024, 0.2, 5).translate(0, 0.08, 0).toNonIndexed(), () => [0.13, 0.08, 0.06]), g], true);
}
const at = (g: BufferGeometry, x: number, y: number, z: number, rz = 0, ry = 0) => (rz && g.rotateZ(rz), ry && g.rotateY(ry), g.translate(x, y, z));
const box = (w: number, h: number, d: number, x: number, y: number, z: number, rz = 0) => at(new BoxGeometry(w, h, d), x, y, z, rz);
const bar = (a: V3, b: V3, r: number, seg = 6): BufferGeometry => {
  const A = new Vector3(...a), d = new Vector3(...b).sub(A), g = new CylinderGeometry(r, r, d.length(), seg);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate(A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2);
};
/** A chalet's four pieces: its painted front and back, its boarding, its snow and its plaster. The gable faces +z. */
interface Chalet { front: BufferGeometry; wood: BufferGeometry; snow: BufferGeometry; plaster: BufferGeometry }
const CH = { w: 8.4, d: 9.5, h: 5.6 } as const;
function chalet(): Chalet {
  const { w, d, h } = CH, rise = w * 0.3, a = Math.atan2(rise, w / 2), L = Math.hypot(rise, w / 2) + 1.25;
  const sh = new Shape([new Vector2(-w / 2, 0), new Vector2(w / 2, 0), new Vector2(w / 2, h), new Vector2(0, h + rise), new Vector2(-w / 2, h)]);
  const body = new ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), P = body.getAttribute("position"), T = body.getAttribute("uv"), Q = body.getAttribute("normal");
  // The gables carry the painted front; the sides show its boarding between two windows.
  for (let i = 0; i < P.count; i++) {
    const side = Math.abs(Q.getX(i)) > 0.5;
    T.setXY(i, side ? (P.getZ(i) / d + 0.5) * 0.96 + 0.02 : P.getX(i) / w + 0.5, P.getY(i) / (h + rise));
  }
  const wood: BufferGeometry[] = [], snow: BufferGeometry[] = [], bz = d / 2 + 0.65;
  for (const e of [-1, 1]) {
    const lay = (g: BufferGeometry) => g.rotateZ(-e * a).translate(0, h + rise + 0.05, 0);
    wood.push(lay(box(L, 0.18, d + 2.6, (e * L) / 2, 0.02, 0.25)));
    const c = new Shape();
    c.moveTo(0, 0);
    c.lineTo(e * (L + 0.1), 0);
    c.quadraticCurveTo(e * (L + 0.42), 0.18, e * (L + 0.05), 0.5);
    c.quadraticCurveTo(e * L * 0.5, 0.66, 0, 0.52);
    c.closePath();
    snow.push(lay(new ExtrudeGeometry(c, { depth: d + 2.7, bevelEnabled: false, curveSegments: 4 }).translate(0, 0.1, -(d + 2.7) / 2 + 0.25)));
    wood.push(bar([(e * w) / 2, 0, bz + 0.55], [(e * w) / 2, 2.75, bz + 0.55], 0.1));
  }
  wood.push(box(w + 0.5, 0.16, 1.4, 0, 2.75, bz - 0.05), box(w + 0.5, 0.12, 0.12, 0, 3.75, bz + 0.6));
  for (let i = 0; i <= 12; i++) wood.push(box(0.16, 0.95, 0.05, (i / 12 - 0.5) * (w + 0.3), 3.28, bz + 0.6));
  snow.push(box(w + 0.6, 0.14, 0.24, 0, 3.87, bz + 0.6), box(1.1, 0.34, 1.1, w * 0.24, h + rise * 0.9 + 1.25, -d * 0.2));
  const tidy = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g);
  return { front: body, wood: merge(wood.map(tidy)), snow: merge(snow.map(tidy)), plaster: merge([box(0.9, 2.2, 0.9, w * 0.24, h + rise * 0.9, -d * 0.2), box(w + 0.14, 0.7, d + 0.1, 0, 0.3, 0)].map(tidy)) };
}
/** A chalet's front: a white ground floor, boarding above it, shuttered windows, some of them lit. */
const frontTex = (k: number) =>
  canvasTex(256, 256, (g) => {
    const { w, h } = CH, top = h + w * 0.3, S = 256 / w, X = (v: number) => (v + w / 2) * S, H = (v: number) => (v / top) * 256, Y = (v: number) => 256 - H(v);
    const im = g.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) im.data.set([...plankAt(k, (i & 255) * 2, (i >> 8) * 2), 255], i * 4);
    g.putImageData(im, 0, 0);
    g.fillStyle = "#efe8dc"; // design-lint-ignore: 3D game art (plaster)
    g.fillRect(0, Y(2.5), 256, H(2.5));
    const win = (cx: number, y: number, ww: number, hh: number, on: boolean) => {
      g.fillStyle = "#f6f1e6"; // design-lint-ignore: 3D game art (window frame)
      g.fillRect(X(cx - ww / 2) - 3, Y(y + hh) - 3, ww * S + 6, H(hh) + 6);
      const q = g.createLinearGradient(0, Y(y + hh), 0, Y(y));
      q.addColorStop(0, on ? "#ffe6ad" : "#86b4da"); // design-lint-ignore: 3D game art (window)
      q.addColorStop(1, on ? "#ffb35c" : "#2f4a70"); // design-lint-ignore: 3D game art (window)
      g.fillStyle = q;
      g.fillRect(X(cx - ww / 2), Y(y + hh), ww * S, H(hh));
      g.fillStyle = "#f6f1e6"; // design-lint-ignore: 3D game art (window frame)
      g.fillRect(X(cx) - 1.5, Y(y + hh), 3, H(hh));
      g.fillStyle = ["#a8323a", "#2c6b52", "#24508c"][k]!; // design-lint-ignore: 3D game art (shutters)
      for (const e of [-1, 1]) g.fillRect(X(cx + e * (ww / 2 + 0.3)) - 0.2 * S, Y(y + hh) - 2, 0.4 * S, H(hh) + 4);
    };
    for (const e of [-0.31, 0, 0.31]) win(e * w, 3.35, 1, 1.25, (k + Math.round(e * 10)) % 2 === 0);
    win(-0.3 * w, 0.95, 1, 1, true);
    win(0.3 * w, 0.95, 1, 1, k % 2 === 0);
    win(0, h + 0.05, 0.9, 0.95, true);
    g.fillStyle = "#5a3524"; // design-lint-ignore: 3D game art (door)
    g.fillRect(X(-0.6), Y(2.25), 1.2 * S, H(1.8));
  });
/** The crowd in winter clothes, painted once: four poses (arms up, clapping, one arm up, still) in seven jackets. */
function winterAtlas(): Atlas {
  const px = 96, py = 148, ways: readonly [string, string][] = [["#c8202f", "#1c2f66"], ["#1f57c2", "#e9edf6"], ["#e0a93a", "#7a1f2c"], ["#eef2fa", "#c8202f"], ["#1f8f86", "#e0a93a"], ["#3a3f63", "#c8202f"], ["#e2662c", "#1c2f66"]]; // design-lint-ignore: 3D game art (jackets)
  const t = canvasTex(px * 4, py * ways.length, (g) => {
    ways.forEach(([jacket, hat], w) => {
      for (let p = 0; p < 4; p++) {
        g.save();
        g.translate(p * px + px / 2, (ways.length - w) * py);
        const limb = (a: readonly number[], b: readonly number[], c: readonly number[], r: number, col: string) => {
          g.strokeStyle = col;
          g.lineWidth = r;
          g.lineCap = g.lineJoin = "round";
          g.beginPath();
          g.moveTo(a[0]!, a[1]!);
          g.lineTo(b[0]!, b[1]!);
          g.lineTo(c[0]!, c[1]!);
          g.stroke();
        };
        for (const e of [-1, 1]) limb([e * 6, -46], [e * 7, -24], [e * 7, -4], 11, "#22283c"); // design-lint-ignore: 3D game art (trousers)
        const arm = (e: number, up: boolean, clap: boolean) => {
          const hand = up ? [e * 25, -132] : clap ? [e * 4, -84] : [e * 18, -56], el = up ? [e * 24, -110] : clap ? [e * 20, -72] : [e * 19, -74];
          limb([e * 13, -92], el, hand, 9, jacket);
          g.fillStyle = hat;
          g.beginPath();
          g.arc(hand[0]!, hand[1]!, 5.5, 0, 7);
          g.fill();
        };
        if (p === 0 || p === 2) arm(-1, true, false);
        if (p === 0) arm(1, true, false);
        g.fillStyle = jacket;
        g.beginPath();
        g.roundRect(-17, -99, 34, 56, 11);
        g.fill();
        const q = g.createLinearGradient(-17, 0, 17, 0);
        q.addColorStop(0, "rgba(10,20,60,.34)"); // design-lint-ignore: 3D game art (shade)
        q.addColorStop(0.55, "rgba(10,20,60,0)"); // design-lint-ignore: 3D game art (shade)
        q.addColorStop(1, "rgba(255,250,235,.25)"); // design-lint-ignore: 3D game art (light)
        g.fillStyle = q;
        g.fill();
        if (p === 1) (arm(-1, false, true), arm(1, false, true));
        if (p === 2 || p === 3) arm(1, false, false);
        if (p === 3) arm(-1, false, false);
        g.fillStyle = ["#8a5a3c", "#e2b190", "#c98f68", "#f0c5a4"][(w + p) % 4]!; // design-lint-ignore: 3D game art (faces)
        g.beginPath();
        g.arc(0, -109, 9.5, 0, 7);
        g.fill();
        g.fillStyle = hat;
        g.beginPath();
        g.arc(0, -112, 10.5, Math.PI, 0);
        g.roundRect(-11, -114, 22, 5, 2);
        g.arc(0, -124, 4, 0, 7);
        g.fill();
        g.restore();
      }
    });
  });
  t.premultiplyAlpha = true;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  return { target: { texture: t, dispose: () => t.dispose() }, poses: 4, ways: ways.length };
}

/* ---------------------------------------------------------------- the mountain */

export interface MtnGate {
  s: number;
  x: number;
  colour: 0 | 1;
  group: Group;
  /** [left inner, left outer, left panel, right inner, right outer, right panel], as the checks read them. */
  solids: Mesh[];
  lamps: Mesh[];
  halos: Sprite[];
  line: Mesh;
}
/** The race's own mountain (downhillRev 5): its rolls, where each part ends, each gate's colour, and the netted trees that part its two ways. */
export interface MtnRace {
  /** What the rolls add to the snow's height at (x, s) metres. */
  lift: (x: number, s: number) => number;
  /** Where each part but the last ends (m). */
  ends: readonly number[];
  colours: readonly number[];
  /** The trees' stand: from, to, across, and half its width at a place (m). */
  trees: { from: number; to: number; x: number; half: (s: number) => number };
}
interface Near { from: number; to: number; what: Object3D[] }

export class MountainWorld {
  readonly sun: DirectionalLight;
  readonly gates: MtnGate[] = [];
  /** The timing arches' boards. */
  /** The finish's striped cloth (the win's own two flags wear it too). */
  stripe: Material | null = null;
  readonly splits: { s: number; board: Mesh; text: CanvasTexture | null; said: string }[] = [];
  /** The nets, as drawn. */
  private readonly netting: Mesh[] = [];
  private readonly far = new Group();
  private readonly near: Near[] = [];
  private readonly trees: { s: number; full: BufferGeometry; low: BufferGeometry; mesh: InstancedMesh }[] = [];
  private readonly people: Crowd[] = [];
  private readonly flags: Mesh[] = [];
  private readonly free: (() => void)[] = [];
  private readonly soft: boolean;
  private readonly F: number;
  private readonly paint2: { pole: Material; panel: Material }[][];
  private readonly lampLit = lit("#ff9d14", 1.35); // design-lint-ignore: 3D game art (a passed gate's lamps)
  private readonly lampNext = lit("#ffffff"); // design-lint-ignore: 3D game art (the next gate's lamps)
  private readonly dom = typeof document !== "undefined";

  constructor(private readonly host: ThreeHost, course: { gates: readonly DownhillGate[]; finish: number; lv: DownhillLevel }, private readonly hill: DvHill, private readonly wide: Dh3dWidths, private readonly race?: MtnRace) {
    const s = host.scene, F = dh3dS(course.finish), full = !host.software;
    this.F = F;
    this.soft = !full;
    s.fog = new Fog(HAZE, 120, 900);
    s.add(new HemisphereLight("#a8cbff", "#dfeaff", full ? 0.72 : 1.5)); // design-lint-ignore: 3D game art (daylight)
    this.sun = sun(s, "#ffe9c4", 3.3, SUN, [0, 0, 0], full ? 26 : 0, 2048, 2); // design-lint-ignore: 3D game art (sunlight)
    if (this.dom && host.renderer) this.free.push(envFrom(host.renderer, s, "#6aa8ea", "#dcebfa", "#dfe9f7", [{ dir: [0.72, 0.58, -0.42], size: 6, color: "#fff0d4", power: 26 }], 0.62)); // design-lint-ignore: 3D game art (daylight)
    if (this.dom) this.far.add(dome(sky(), 1300));
    const rock = this.dom ? cliffTex() : null;
    const range = new MeshLambertMaterial({ vertexColors: true, map: rock, side: DoubleSide, fog: false });
    // The far wall stands back in the air: its rock never fights the gates in front of it.
    range.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <fog_fragment>", "gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.68,.78,.90), .42);");
    };
    for (const [g, x, y, z] of [[peaks(1700, 460, 430, 1), 40, -110, -FAR], [peaks(1100, 170, 105, 4), -60, -66, -FAR + 150]] as const) {
      const m = new Mesh(g, range);
      m.position.set(x, y, z);
      m.frustumCulled = false;
      this.far.add(m);
    }
    s.add(this.far);
    this.paint2 = [RED, BLUE].map((col) => {
      const map = this.dom ? panelTex(col) : null;
      return MTN_PALE.map((pale, i) => ({
        pole: this.pale(this.std({ color: col, roughness: 0.35 }), pale),
        panel: this.pale(this.std({ map, color: map ? "#ffffff" : col, roughness: 0.65, side: DoubleSide, emissive: col, emissiveIntensity: i ? 0.1 : 0.35 }), pale), // design-lint-ignore: 3D game art (gate panel)
      }));
    });
    this.ground(F);
    this.nets(F);
    this.start();
    course.gates.forEach((g, i) => this.gate(course.lv, g, i));
    if (race) {
      for (const s of race.ends) this.arch(s + MTN_SPLIT_AHEAD);
      this.island(race.trees);
    } else for (const k of downhillSplitGates(course.gates.length)) this.arch(dh3dS(course.gates[k - 1]!.y) + MTN_SPLIT_AHEAD);
    this.finish(F);
    this.village(F);
  }

  private std(p: ConstructorParameters<typeof MeshStandardMaterial>[0] & { emissive?: string }): Material {
    if (!this.soft) return new MeshStandardMaterial({ envMapIntensity: 0.75, ...p });
    const { roughness: _r, metalness: _m, envMapIntensity: _e, ...rest } = p as Record<string, unknown>;
    return new MeshLambertMaterial(rest);
  }
  /** The start gate: a navy post each side with a gold cap and its lamps (the last one still dark), and the red wand he pushes through. */
  private start(): void {
    const { x, tall, r, lamps, wand, raceBack } = MTN_START, back = this.race ? raceBack : 0, y = this.hill.y(0) + back * this.hill.slope(0), what: Object3D[] = [];
    const navy = this.std({ color: "#17235c", roughness: 0.35 }), gold = this.std({ color: "#c79a24", roughness: 0.4 }), red = this.std({ color: "#e0342a", roughness: 0.5 }), on = lit("#ff5a36", 1.25), off = this.std({ color: "#0d1536", roughness: 0.4 }); // design-lint-ignore: 3D game art (the start gate)
    const put = (g: BufferGeometry, m: Material, at: V3): Mesh => {
      const q = new Mesh(g, m);
      q.position.set(at[0], at[1], at[2] + back);
      q.castShadow = !this.soft;
      what.push(q);
      return q;
    };
    const post = new CylinderGeometry(r, r, tall, 20), cap = new CylinderGeometry(r * 1.12, r * 1.12, 0.1, 20), bulb = new SphereGeometry(0.07, 14, 10);
    for (const e of [-1, 1]) {
      put(post, navy, [e * x, y + tall / 2, 0]);
      put(cap, gold, [e * x, y + tall, 0]);
      lamps.forEach((h, i) => put(bulb, i < 2 ? on : off, [e * x, y + h, r]));
    }
    put(new CylinderGeometry(0.022, 0.022, x - 0.3, 8).rotateZ(Math.PI / 2), red, [-(x + 0.3) / 2, y + wand, 0.02]);
    this.keep(-30, 30, ...what);
  }
  /** Paler paint, never see-through: every edge of a later gate stays hard. */
  private pale(m: Material, k: number): Material {
    if (k) m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <fog_fragment>", `gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.89,.92,.97), ${k.toFixed(2)});\n#include <fog_fragment>`);
    };
    m.customProgramCacheKey = () => `gate${k}`;
    return m;
  }
  /** The snow's height at (x, s): the sim's hill, banked up outside the nets. */
  ground2(x: number, s: number): number {
    const d = Math.abs(x) - this.wide.fence - 1.5;
    const plain = 1 - smooth(this.F + 60, this.F + 170, s) * 0.92;
    // Past the village the ground falls away, so the peaks stand straight behind it.
    return this.hill.y(s) - Math.max(0, s - this.F - 150) * 0.55 + (d > 0 ? plain * (Math.min(d, 60) * 0.15 + (fbm(N, x / 9 + 60, s / 9 + 40, 3) - 0.44) * Math.min(3, d * 0.5)) : 0) + (this.race ? this.race.lift(x, s) : 0);
  }
  private keep(from: number, to: number, ...what: Object3D[]): void {
    for (const o of what) this.host.scene.add(o);
    this.near.push({ from, to, what });
  }

  private ground(F: number): void {
    const cord = this.std({ map: this.dom ? cordTex() : null, roughness: 0.62 }), soft = this.std({ map: this.dom ? softTex() : null, roughness: 0.78 });
    const half = this.wide.fence + 1.6, across = Array.from({ length: 21 }, (_, i) => lerp(-half, half, i / 20)), out = [0, 1.5, 3.2, 5.5, 8.5, 12, 17, 24, 33, 45, 60, 84, 120, 170].map((d) => half + d);
    const sheet = (s0: number, s1: number, step: number, X: readonly number[], m: Material, u: number, v: number) => {
      const n = Math.max(1, Math.round((s1 - s0) / step)), P: number[] = [], Q: number[] = [], T: number[] = [], I: number[] = [], W = X.length, q = new Vector3();
      for (let j = 0; j <= n; j++) for (let i = 0; i < W; i++) {
        const s = lerp(s0, s1, j / n), x = X[i]!, e = 0.8;
        P.push(x, this.ground2(x, s), -s);
        q.set(this.ground2(x - e, s) - this.ground2(x + e, s), 2 * e, this.ground2(x, s + e) - this.ground2(x, s - e)).normalize();
        Q.push(q.x, q.y, q.z);
        T.push(x / u, s / v);
        if (j < n && i < W - 1) {
          const a = j * W + i;
          I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W);
        }
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(P, 3));
      g.setAttribute("normal", new Float32BufferAttribute(Q, 3));
      g.setAttribute("uv", new Float32BufferAttribute(T, 2));
      g.setIndex(I);
      const x = new Mesh(g, m);
      x.receiveShadow = true;
      this.host.scene.add(x);
    };
    for (let a = -40; a < F + 200; a += CHUNK * 2) {
      const b = a + CHUNK * 2;
      sheet(a, b, this.race ? 1.25 : 2.5, across, cord, 2.6, 5.2);
      sheet(a, b, 5, [...out].reverse().map((x) => -x), soft, 9, 9);
      sheet(a, b, 5, out, soft, 9, 9);
    }
  }

  private nets(F: number): void {
    const net = this.std({ map: this.dom ? netTex() : null, color: "#f4d9d2", transparent: true, alphaTest: 0.04, depthWrite: false, side: DoubleSide, roughness: 0.7, emissive: ORANGE, emissiveIntensity: 0.1 }), post = this.std({ color: WHITE, roughness: 0.4 }); // design-lint-ignore: 3D game art (net)
    const one = new CylinderGeometry(0.045, 0.045, 2, 6).translate(0, 0.8, 0), M = new Matrix4();
    for (let a = -10; a < F + 8; a += CHUNK) {
      const b = Math.min(F + 8, a + CHUNK), n = Math.round((b - a) / 2), P: number[] = [], T: number[] = [], I: number[] = [], posts: V3[] = [];
      for (const e of [-1, 1]) for (let j = 0; j <= n; j++) {
        const s = lerp(a, b, j / n), x = e * this.wide.fence, y = this.hill.y(s) + (this.race?.lift(x, s) ?? 0), k = P.length / 3;
        P.push(x, y + 0.05, -s, x, y + 1.55, -s);
        T.push(s / 3, 0, s / 3, 1);
        if (j) I.push(k - 2, k - 1, k, k - 1, k + 1, k);
        if (j % 2 === 0 && j < n) posts.push([x + e * 0.06, y, -s]);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(P, 3));
      g.setAttribute("uv", new Float32BufferAttribute(T, 2));
      g.setIndex(I);
      g.computeVertexNormals();
      const im = new InstancedMesh(one, post, posts.length);
      posts.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p)));
      im.frustumCulled = false;
      // Its weave is finer than the shadow map: cast, it lay on the snow as a blocky chequer.
      const m = new Mesh(g, net);
      this.netting.push(m);
      this.keep(a, b, m, im);
    }
  }

  /** How far across the drawn nets stand (m; the check reads it). */
  fence(): number {
    return Math.max(...this.netting.map((m) => (m.geometry.computeBoundingBox(), m.geometry.boundingBox!.max.x)));
  }

  private gate(lv: DownhillLevel, g: DownhillGate, i: number): void {
    const s = dh3dS(g.y), [l, r] = downhillPoles(lv, g).map((p) => dh3dX(p / 256)) as [number, number], group = new Group(), solids: Mesh[] = [], lamps: Mesh[] = [], halos: Sprite[] = [], colour = ((this.race?.colours[i] ?? i) % 2) as 0 | 1, y = this.hill.y(s) + (this.race?.lift(dh3dX(g.x), s) ?? 0);
    const pole = new CylinderGeometry(DH3D.poleR, DH3D.poleR, DH3D.poleH, 10), cap = new SphereGeometry(0.11, 12, 8), first = this.paint2[colour]![0]!;
    const w = DH3D.panelW - DH3D.poleR * 2, hi = DH3D.poleH - 0.12, tall = 0.7, cloth = new PlaneGeometry(w, tall, 8, 1), C = cloth.getAttribute("position");
    for (let k = 0; k < C.count; k++) C.setZ(k, Math.sin((C.getX(k) / w + 0.5) * Math.PI) * 0.04);
    cloth.computeVertexNormals();
    for (const [inner, side] of [[l, -1], [r, 1]] as const) {
      const outer = inner + side * DH3D.panelW;
      for (const x of [inner, outer]) {
        const m = new Mesh(pole, first.pole);
        m.position.set(x, y + DH3D.poleH / 2, -s);
        const c = new Mesh(cap, this.lampNext), h = glow("#ffffff", 0.55, 0.45, [x, y + DH3D.poleH + 0.06, -s]); // design-lint-ignore: 3D game art (lamp)
        c.position.set(x, y + DH3D.poleH + 0.06, -s);
        solids.push(m);
        lamps.push(c);
        halos.push(h);
        group.add(m, c, h);
      }
      const m = new Mesh(cloth, first.panel);
      m.position.set((inner + outer) / 2, y + hi - tall / 2, -s);
      solids.push(m);
      group.add(m);
    }
    for (const m of solids) m.castShadow = true;
    // The way through: the gate's own colour as a dyed line across the snow between its inner poles.
    const dye = new PlaneGeometry(r - l - 0.16, 0.62, 1, 1).rotateX(-Math.PI / 2 + Math.atan(-this.hill.slope(s)));
    const line = new Mesh(dye, new MeshBasicMaterial({ color: colour ? BLUE : RED, transparent: true, opacity: 0.84, depthWrite: false }));
    line.position.set((l + r) / 2, y + 0.035, -s);
    line.renderOrder = 1;
    group.add(line);
    this.host.scene.add(group);
    this.gates.push({ s, x: dh3dX(g.x), colour, group, solids, lamps, halos, line });
  }

  /**
   * The race: leans gate `i`'s `side` pole and all it carries `a` radians over, the way his arm sends it (down the hill and out), and stands
   * it up again at 0.
   */
  bend(i: number, side: -1 | 1, a: number): void {
    const g = this.gates[i];
    if (!g || (a === 0 && !this.bent.has(i))) return;
    if (a === 0) this.bent.delete(i);
    else this.bent.add(i);
    const y = this.hill.y(g.s) + (this.race?.lift(g.x, g.s) ?? 0), up = new Vector3(side * 0.78 * Math.sin(a), Math.cos(a) - 0.62 * Math.sin(a) * this.hill.slope(g.s), -0.62 * Math.sin(a)), way = up.clone().normalize(), right = new Vector3(1, 0, 0), foot = new Vector3(), from = side < 0 ? 0 : 7;
    for (const o of g.group.children.slice(from, from + 7)) {
      const m = o as Mesh, home = (m.userData["home"] ??= [m.position.x, m.position.y - y]) as [number, number];
      foot.set(home[0], y + (a ? 0.03 : 0), -g.s).addScaledVector(up, home[1]);
      if ((m.geometry as PlaneGeometry | undefined)?.type === "PlaneGeometry") {
        m.matrixAutoUpdate = false;
        m.matrix.makeBasis(right, up, right.clone().cross(way)).setPosition(foot);
        m.matrixWorldNeedsUpdate = true;
        continue;
      }
      m.position.copy(foot);
      m.quaternion.setFromUnitVectors(UP, way);
    }
  }
  private readonly bent = new Set<number>();

  /** The race's stand of spruces between its two ways down the pitch, netted on the line that stops him. */
  private island(t: MtnRace["trees"]): void {
    const M = new Matrix4(), Q = new Quaternion(), R = rng(29), net = this.std({ map: this.dom ? netTex() : null, color: "#f4d9d2", transparent: true, alphaTest: 0.04, depthWrite: false, side: DoubleSide, roughness: 0.7, emissive: ORANGE, emissiveIntensity: 0.1 }), post = this.std({ color: WHITE, roughness: 0.4 }); // design-lint-ignore: 3D game art (net)
    const P: number[] = [], T: number[] = [], I: number[] = [], posts: V3[] = [], n = Math.round((t.to - t.from) / 2);
    for (const e of [-1, 1]) for (let j = 0; j <= n; j++) {
      const s = lerp(t.from, t.to, j / n), x = t.x + e * t.half(s), y = this.ground2(x, s), k = P.length / 3;
      P.push(x, y + 0.05, -s, x, y + 1.55, -s);
      T.push(s / 3, 0, s / 3, 1);
      if (j) I.push(k - 2, k - 1, k, k - 1, k + 1, k);
      if (j % 2 === 0 && t.half(s) > 0.15) posts.push([x - e * 0.1, y, -s]);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new Float32BufferAttribute(T, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    const poles = new InstancedMesh(new CylinderGeometry(0.045, 0.045, 2, 6).translate(0, 0.8, 0), post, posts.length);
    posts.forEach((p, i) => poles.setMatrixAt(i, M.makeTranslation(...p)));
    const count = Math.round((t.to - t.from) / 4), leaf = this.std({ vertexColors: true, roughness: 0.85, side: DoubleSide, envMapIntensity: 0.6 }), what: Object3D[] = [new Mesh(g, net), poles];
    [2, 7, 12].forEach((seed, k) => {
      const mine = Array.from({ length: count }, (_, i) => i).filter((i) => i % 3 === k), im = new InstancedMesh(spruce(seed, this.soft ? 5 : 7, 10), leaf, mine.length);
      mine.forEach((i, j) => {
        const s = lerp(t.from + 5, t.to - 5, (i + 0.5) / count), room = t.half(s), h = Math.min(3.4 + (i % 5) * 0.8, (room * 0.98) / SPRUCE_REACH), x = t.x + (R() - 0.5) * 2 * Math.max(0, room - h * SPRUCE_REACH);
        im.setMatrixAt(j, M.compose(new Vector3(x, this.ground2(x, s) - 0.2, -s), Q.setFromAxisAngle(UP, i * 2.1), new Vector3(h, h, h)));
      });
      im.castShadow = im.receiveShadow = true;
      what.push(im);
    });
    for (const o of what) o.frustumCulled = false;
    this.keep(t.from, t.to, ...what);
  }

  /** A timing arch: a white truss higher than the camera rides, the time on its navy board. */
  private arch(s: number, last = false): void {
    const y = this.hill.y(s), W = this.wide.fence + 0.9, h = last ? MTN_TRUSS.tall : mtnBeam(this.hill, s), z = -s, gs: BufferGeometry[] = [];
    for (const e of [-1, 1]) gs.push(bar([e * W, y - 0.5, z], [e * W, y + h, z], 0.16, 10));
    for (const [a, b] of [[0, 0.25], [0, -0.25], [0.62, 0]] as const) gs.push(bar([-W, y + h + a, z + b], [W, y + h + a, z + b], 0.055));
    const n = Math.round((2 * W) / 1.1), d = (2 * W) / n;
    for (let k = 0; k < n; k++) for (const b of [-0.25, 0.25]) {
      const x0 = -W + k * d;
      gs.push(bar([x0, y + h, z + b], [x0 + d / 2, y + h + 0.62, z], 0.028, 4), bar([x0 + d / 2, y + h + 0.62, z], [x0 + d, y + h, z + b], 0.028, 4));
    }
    const truss = new Mesh(merge(gs), this.std({ color: WHITE, roughness: 0.4 }));
    const text = this.dom ? canvasTex(640, 128, () => undefined) : null, face = this.std({ color: NAVY, roughness: 0.35 }), board = new Mesh(new BoxGeometry(1, 2, 0.3), face);
    board.position.set(0, y + h + 1.1, z + 0.4);
    const show = new Mesh(new PlaneGeometry(1, 1.8), new MeshBasicMaterial({ map: text, transparent: true, fog: false }));
    show.position.set(0, 0, 0.17);
    const ledge = new Mesh(new BoxGeometry(1.01, 0.13, 0.44), this.snow());
    ledge.position.set(0, 1.05, 0);
    board.add(show, ledge);
    truss.castShadow = true;
    this.keep(s, s, truss, board);
    this.splits.push({ s, board, text, said: "-" });
    this.say(this.splits.length - 1, null);
    if (!last) return;
    // The one past the finish keeps its bolt: nothing is timed there.
    this.splits.pop();
    board.scale.multiplyScalar(MTN_TRUSS.board);
  }
  /** What a split's board says: the bolt until the split is in, then the time and how it stands. */
  say(i: number, words: { time: string; gap: string; good: boolean } | null): void {
    const a = this.splits[i];
    if (!a) return;
    const key = words ? `${words.time} ${words.gap}` : "";
    if (a.said === key) return;
    a.said = key;
    a.board.scale.set(words ? 13.4 : 2.9, words ? 1.4 : 1.25, 1);
    const g = (a.text?.image as HTMLCanvasElement | undefined)?.getContext("2d");
    if (!a.text || !g) return;
    g.clearRect(0, 0, 640, 128);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!words) {
      g.setTransform(640 / 128, 0, 0, 1, 0, 0);
      bolt(g, 64, 64, 104, GOLD);
      g.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      g.font = "800 98px Archivo, system-ui, sans-serif";
      g.textBaseline = "middle";
      const w = g.measureText(words.time).width, v = g.measureText(words.gap).width, k = Math.min(1, 590 / (w + v + 30));
      g.setTransform(k, 0, 0, k, 320 - ((w + v + 30) * k) / 2, 68);
      g.fillStyle = WHITE;
      g.fillText(words.time, 0, 0);
      g.fillStyle = words.good ? "#4df0a0" : "#ffb0a6"; // design-lint-ignore: 3D game art (the split's gap)
      g.fillText(words.gap, w + 30, 0);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
    a.text.needsUpdate = true;
  }
  private snowMat: Material | null = null;
  private snow(): Material {
    return (this.snowMat ??= this.std({ color: "#f4f8ff", roughness: 0.62, side: DoubleSide })); // design-lint-ignore: 3D game art (snow)
  }

  /** The finish: a chequered line between two flagged poles on the sim's line, and the red arch beyond it. */
  private finish(F: number): void {
    const y = this.hill.y(F), tilt = -Math.PI / 2 + Math.atan(-this.hill.slope(F)), W = this.wide.fence;
    const cheq = this.dom ? canvasTex(MTN_LINE.n * 16, 32, (g) => {
      for (let i = 0; i < MTN_LINE.n; i++) for (let j = 0; j < 2; j++) {
        g.fillStyle = (i + j) % 2 ? "#12182c" : WHITE; // design-lint-ignore: 3D game art (the line)
        g.fillRect(i * 16, j * 16, 16, 16);
      }
    }) : null;
    const line = new Mesh(new PlaneGeometry(2 * W, MTN_LINE.half * 2).rotateX(tilt), new MeshBasicMaterial({ map: cheq, depthWrite: false, transparent: true }));
    line.position.set(0, y + 0.04, -F);
    const under = new Mesh(new PlaneGeometry(2 * W, 0.1).rotateX(tilt), new MeshBasicMaterial({ color: RED, transparent: true, depthWrite: false }));
    under.position.set(0, this.hill.y(F - MTN_LINE.half - 0.15) + 0.04, -(F - MTN_LINE.half - 0.15));
    line.renderOrder = under.renderOrder = 1;
    const red = this.std({ color: RED, roughness: 0.4 }), check = this.dom ? canvasTex(MTN_MARK.stripes * 16, 32, (g) => {
      for (let i = 0; i < MTN_MARK.stripes; i++) {
        g.fillStyle = i % 2 ? WHITE : RED;
        g.fillRect(i * 16, 0, 16, 32);
      }
    }) : null, cloth = (this.stripe = this.std({ map: check, side: DoubleSide, roughness: 0.7, emissive: "#ffffff", emissiveMap: check, emissiveIntensity: 0.4 }));
    const bits: Object3D[] = [line, under];
    for (const e of [-1, 1]) {
      const m = new Mesh(new CylinderGeometry(0.07, 0.07, 3.4, 10).translate(0, 1.6, 0), red), f = new Mesh(new PlaneGeometry(0.9, 1, 8, 1).translate(-0.45 * e, 0, 0), cloth);
      m.position.set(e * (W - 0.3), y, -F);
      f.position.set(e * (W - 0.3), y + 2.7, -F);
      m.castShadow = f.castShadow = true;
      this.flags.push(f);
      bits.push(m, f);
    }
    // The inflatable arch.
    const s = F + MTN_ARCH, b = this.hill.y(s), z = -s, k = 1.12;
    const way = ([[-8.6, -0.4], [-8.6, 4.6], [-7.6, 6.3], [-5.5, 7], [5.5, 7], [7.6, 6.3], [8.6, 4.6], [8.6, -0.4]] as const).map(([p, q]) => new Vector3(p * k, b + q * k, z));
    const arch = new Mesh(new TubeGeometry(new CatmullRomCurve3(way, false, "centripetal"), 60, 0.72, 14), this.std({ color: RED, roughness: 0.4 }));
    arch.castShadow = true;
    const board = this.dom ? canvasTex(512, 48, (g) => {
      for (let i = 0; i < 32; i++) for (let j = 0; j < 3; j++) {
        g.fillStyle = (i + j) % 2 ? "#12182c" : WHITE; // design-lint-ignore: 3D game art (the arch's banner)
        g.fillRect(i * 16, j * 16, 16, 16);
      }
    }) : null;
    const banner = new Mesh(new PlaneGeometry(12.6 * k, 1.18 * k), this.std({ map: board, roughness: 0.6 })), cap = new Mesh(new BoxGeometry(10.6 * k, 0.3, 1.1), this.snow());
    banner.position.set(0, b + 5.5 * k, z + 0.12);
    cap.position.set(0, b + 7.74 * k, z);
    bits.push(arch, banner, cap);
    // Bolt flags on tall poles before the arch.
    const F3 = [RED, BLUE, GOLD].map((c) => this.std({ side: DoubleSide, roughness: 0.7, map: this.dom ? canvasTex(128, 80, (g) => {
      g.fillStyle = c;
      g.fillRect(0, 0, 128, 80);
      bolt(g, 64, 40, 60, c === GOLD ? NAVY : WHITE);
    }) : null }));
    const pole = this.std({ color: WHITE, roughness: 0.4 });
    for (let i = 0; i < 3; i++) for (const e of [-1, 1]) {
      const q = s - 8 - i * 9, x = e * (W + 0.6), g = this.hill.y(q), m = new Mesh(new CylinderGeometry(0.05, 0.05, 5.6, 6).translate(0, 2.8, 0), pole), f = new Mesh(new PlaneGeometry(1.9, 1.2, 8, 1).translate(0.95, 0, 0), F3[(i + (e > 0 ? 1 : 0)) % 3]!);
      m.position.set(x, g, -q);
      f.position.set(x, g + 4.9, -q);
      this.flags.push(f);
      bits.push(m, f);
    }
    this.keep(F - 60, s, ...bits);
    this.arch(s + MTN_TRUSS.past, true);
    for (const c of this.steeples(F)) this.church(c.x, c.s);
  }

  /** A church in each hamlet, one by one down the hill, and the village's own behind the red arch. */
  private steeples(F: number): { x: number; s: number }[] {
    const out = [{ x: -9.5, s: F + MTN_ARCH + 70 }];
    for (let s = 190, i = 0; s < F - 170; s += 270, i++) out.push({ x: (i % 2 ? 1 : -1) * (this.wide.fence + 21), s });
    return out;
  }
  private church(x: number, s: number): void {
    const w = this.std({ color: "#f3ede2", roughness: 0.8 }), roof = this.std({ color: "#3f7f74", roughness: 0.45, metalness: 0.35 }), g = new Group(); // design-lint-ignore: 3D game art (church)
    const add = (q: BufferGeometry, m: Material) => g.add(new Mesh(q, m));
    add(box(4.6, 15, 4.6, 0, 7.5, 0), w);
    add(at(new ConeGeometry(3.7, 12, 4), 0, 21, 0, 0, Math.PI / 4), roof);
    add(at(new SphereGeometry(0.4, 12, 8), 0, 27.2, 0), this.std({ color: GOLD, roughness: 0.25, metalness: 0.9 }));
    const clock = this.dom ? canvasTex(128, 128, (q) => {
      q.fillStyle = NAVY;
      q.beginPath();
      q.arc(64, 64, 63, 0, 7);
      q.fill();
      q.strokeStyle = GOLD;
      q.lineWidth = 6;
      q.beginPath();
      q.arc(64, 64, 57, 0, 7);
      q.stroke();
      q.lineCap = "round";
      q.strokeStyle = WHITE;
      q.beginPath();
      q.moveTo(64, 25);
      q.lineTo(64, 64);
      q.lineTo(89, 75);
      q.stroke();
    }) : null;
    add(at(new CircleGeometry(1.35, 24), 0, 12, 2.36), this.std({ map: clock, roughness: 0.5 }));
    const nave = new Shape([new Vector2(-4.4, 0), new Vector2(4.4, 0), new Vector2(4.4, 6), new Vector2(0, 10), new Vector2(-4.4, 6)]);
    add(new ExtrudeGeometry(nave, { depth: 13, bevelEnabled: false }).translate(0, 0, -15), w);
    for (const e of [-1, 1]) add(box(6.8, 0.6, 14, e * 2.45, 8.25, -8.5, -e * 0.738), this.snow());
    g.scale.setScalar(1.25);
    g.position.set(x, this.ground2(x, s) - 0.5, -s);
    this.keep(s, s, g);
  }

  /** Chalets, spruces and people, outside the nets all the way down and close round the finish. */
  private village(F: number): void {
    const R = rng(17), W = this.wide.fence, steeples = this.steeples(F), homes: { x: number; s: number; yaw: number; k: number; y: number }[] = [], shape = chalet(), end = F + MTN_ARCH;
    const put = (x: number, s: number, yaw: number) => !steeples.some((c) => Math.abs(c.x - x) < 11 && s > c.s - 9 && s < c.s + 26) && homes.push({ x, s, yaw: (yaw * Math.PI) / 180, k: homes.length % 3, y: this.ground2(x, s) - 0.5 });
    // Down the course: a hamlet a side at a time, spruces between them.
    for (const e of [-1, 1]) for (let s = e < 0 ? 26 : 40; s < F - 30; s += 18 + R() * 7) {
      if (R() < 0.14) {
        s += 18;
        continue;
      }
      put(e * (W + 9.5 + R() * 2.5), s, -e * (36 + R() * 12));
      if (R() < 0.6) put(e * (W + 24 + R() * 5), s + 9, -e * (28 + R() * 8));
    }
    // Round the finish.
    for (const [x, s, yaw] of [[-10, -26, 44], [11, -14, -42], [-9, 6, 46], [12, 26, -46], [-15, 36, 60], [16, 48, -62], [-22, 62, 78], [21, 76, -80], [-26, 92, 30], [30, 98, -36]] as const) put(Math.sign(x) * (W + Math.abs(x)), F + s, yaw);
    for (const [x, s, yaw] of [[-17, 98, 14], [4, 104, -4], [20, 99, -22]] as const) put(x, F + s, yaw);
    const mats = [0, 1, 2].map((k) => this.air(this.std({ map: this.dom ? frontTex(k) : null, color: this.dom ? "#ffffff" : "#96603a", roughness: 0.78, envMapIntensity: 0.6 }))); // design-lint-ignore: 3D game art (chalets)
    const boards = this.dom ? paint(128, 128, (x, y) => plankAt(1, x * 2, y * 2), { repeat: [0.35, 0.35] }) : null;
    const wood = this.air(this.std({ map: boards, color: this.dom ? "#ffffff" : "#704428", roughness: 0.78 })), snow = this.snow(), plaster = this.air(this.std({ color: "#ece4d8", roughness: 0.85 })); // design-lint-ignore: 3D game art (chalets)
    const M = new Matrix4(), Q = new Quaternion(), up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1);
    for (let a = 0; a < end + 80; a += CHUNK) {
      const here = homes.filter((h) => h.s >= a && h.s < a + CHUNK), out: Object3D[] = [];
      const lay = (list: typeof homes, g: BufferGeometry, m: Material) => {
        if (!list.length) return;
        const im = new InstancedMesh(g, m, list.length);
        list.forEach((h, i) => im.setMatrixAt(i, M.compose(new Vector3(h.x, h.y, -h.s), Q.setFromAxisAngle(up, h.yaw), one)));
        im.castShadow = im.receiveShadow = true;
        im.frustumCulled = false;
        out.push(im);
      };
      [0, 1, 2].forEach((k) => lay(here.filter((h) => h.k === k), shape.front, mats[k]!));
      lay(here, shape.wood, wood);
      lay(here, shape.snow, snow);
      lay(here, shape.plaster, plaster);
      if (out.length) this.keep(a, a + CHUNK, ...out);
    }
    // Spruces.
    const kinds = [2, 7, 12].map((k) => ({ full: spruce(k, 9, 13), low: spruce(k, 5, 8) })), leaf = this.std({ vertexColors: true, roughness: 0.85, side: DoubleSide, envMapIntensity: 0.6 }), tint = new Color();
    for (let a = -30; a < end + 130; a += CHUNK) {
      const T: { x: number; s: number; h: number }[] = [];
      for (let i = 0; i < 300 && T.length < 46; i++) {
        const s = a + R() * CHUNK, e = R() < 0.5 ? -1 : 1, x = s > end + 60 ? e * R() * 110 : e * (W + 4.5 + Math.pow(R(), 1.5) * 90);
        if (s > F - 10 && s < end + 60 && Math.abs(x) < W + 22 + Math.max(0, s - F) * 0.2) continue;
        if (homes.some((h) => Math.hypot(h.x - x, h.s - s) < 8.4) || steeples.some((c) => Math.abs(c.x - x) < 11 && s > c.s - 9 && s < c.s + 26)) continue;
        // Its boughs never reach over the net.
        T.push({ x, s, h: Math.min(6 + R() * 7.5, (Math.abs(x) - W) * 2.9) });
      }
      kinds.forEach(({ full, low }, k) => {
        const list = T.filter((_, i) => i % 3 === k);
        if (!list.length) return;
        const im = new InstancedMesh(low, leaf, list.length);
        list.forEach((t, i) => {
          im.setMatrixAt(i, M.compose(new Vector3(t.x, this.ground2(t.x, t.s) - 0.2, -t.s), Q.setFromAxisAngle(up, R() * 6.28), new Vector3(t.h, t.h, t.h)));
          const b = 0.85 + R() * 0.3;
          im.setColorAt(i, tint.setRGB(b, b, b));
        });
        im.castShadow = im.receiveShadow = true;
        im.frustumCulled = false;
        this.trees.push({ s: a + CHUNK / 2, full, low, mesh: im });
        this.keep(a, a + CHUNK, im);
      });
    }
    if (!this.dom) return;
    // People behind the nets: thickest at the finish, and a knot of them at each split.
    const atlas = winterAtlas();
    const fog = { color: HAZE, near: 20, far: 300, max: 0.5 };
    const stand = (from: number, to: number, rows: number, gaps: number) => {
      const fans: Fan[] = [];
      for (const e of [-1, 1]) for (let s = from; s < to; s += 0.62) for (let r = 0; r < rows; r++) {
        if (R() < gaps) continue;
        const x = e * (W + 1 + r * 0.85 + R() * 0.2);
        fans.push({ at: [x, this.ground2(x, s) + (rows > 2 ? r * 0.42 : 0), -s], lit: 0.95 + R() * 0.25 });
      }
      return fans;
    };
    const show = (fans: Fan[], from: number, to: number) => {
      const c = crowd(atlas, fans, { eye: [0, 0, 1e4], seed: 6, fog, mix: [0.34, 0.34, 0.24, 0.08] });
      this.people.push(c);
      this.keep(from, to, c);
    };
    for (const a of this.splits) show(stand(a.s - 34, a.s + 6, 2, 0.35), a.s - 34, a.s + 6);
    show(stand(12, 34, 2, 0.4), 12, 34);
    const round = stand(F - 46, end + 8, 4, 0.06);
    for (let r = 0; r < 7; r++) for (let x = -16; x < 16; x += 0.6) if (R() > 0.06) round.push({ at: [x + R() * 0.2, this.hill.y(end + 26) + 0.4 + r * 0.45, -(end + 26 + r * 0.85)], lit: 0.95 + R() * 0.2 });
    show(round, F - 46, end + 30);
  }
  /** Chalets stand back a little in the air, so the course stays the clearest thing. */
  private air(m: Material): Material {
    m.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <fog_fragment>", "gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.70,.80,.90), .15);\n#include <fog_fragment>");
    };
    m.customProgramCacheKey = () => "air";
    return m;
  }

  /** What stands round the camera for a skier `s` metres down, with `next` the gate he has to take. */
  update(eye: V3, s: number, next: number, passed: (i: number) => boolean, t: number, cheer: number, hush: number, rank?: (i: number) => number): void {
    // The far peaks keep to the snow line ahead, whatever the slope under him.
    const drop = (this.hill.y(s) - this.hill.y(s + 200)) / 200;
    this.far.position.set(eye[0], eye[1] - drop * FAR * 0.86, eye[2]);
    for (const c of this.near) {
      const on = c.to > s - BEHIND && c.from < s + AHEAD;
      if (c.what[0]!.visible !== on) for (const o of c.what) o.visible = on;
    }
    for (const q of this.trees) {
      const g = !this.soft && Math.abs(q.s - s) < FULL_TREE ? q.full : q.low;
      if (q.mesh.geometry !== g) q.mesh.geometry = g;
    }
    this.gates.forEach((g, i) => {
      g.group.visible = g.s > s - 14 && g.s < s + AHEAD;
      if (!g.group.visible) return;
      const after = rank ? rank(i) : i - next;
      const k = Math.min(MTN_PALE.length - 1, Math.max(0, after)), p = this.paint2[g.colour]![k]!, taken = after < 0, lamp = taken ? passed(i) : after === 0;
      g.solids.forEach((m, j) => (m.material = j % 3 === 2 ? p.panel : p.pole));
      for (const m of g.lamps) {
        m.visible = lamp;
        m.material = taken ? this.lampLit : this.lampNext;
      }
      for (const h of g.halos) {
        h.visible = lamp;
        h.material.color.set(taken ? "#ff8a10" : "#ffffff"); // design-lint-ignore: 3D game art (lamp)
      }
      g.line.visible = after === 0;
    });
    this.flags.forEach((f, i) => {
      const P = f.geometry.getAttribute("position");
      if (!f.visible) return;
      for (let j = 0; j < P.count; j++) P.setZ(j, Math.sin(P.getX(j) * 3.4 - t * 7 + i * 1.7) * 0.16 * Math.min(1, Math.abs(P.getX(j))));
      P.needsUpdate = true;
    });
    for (const c of this.people) {
      const u = c.material.uniforms;
      (u["eye"]!.value as Vector3).set(...eye);
      u["t"]!.value = t;
      u["up"]!.value = cheer;
      u["hush"]!.value = hush;
    }
  }
  dispose(): void {
    for (const f of this.free) f();
    for (const c of this.people) (c.material.uniforms["map"]!.value as Texture | null)?.dispose();
  }
}
