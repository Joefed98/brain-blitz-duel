/** Team colours on the Blender athletes: the shirt's own atlas painted once per team (front left half, back right half). */
import { T, dressMat, tex, noise2, fbm } from "./kit";

export interface Kit {
  shirt: string;
  trim: string;
  shorts?: string;
  shortsTrim?: string;
  socks?: string;
  shoe?: string;
  glove?: string;
  stripe?: string;
  num?: string;
  bolt?: string;
  pin?: string;
  piping?: string;
  sleeve?: number;
  cap?: string;
  word?: string;
  belt?: string;
  buttons?: boolean;
}
const W = 2048,
  H = 700; // x -0.62…0.62 twice, y 0.78…1.62
const X = (x: number, back: boolean) => ((x + 0.62) / 1.24) * (W / 2) + (back ? W / 2 : 0);
const Y = (y: number) => (1 - (y - 0.78) / 0.84) * H;
const S = W / 2 / 1.24;

export function bolt(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  fill: string,
): void {
  // the Joulz bolt, as on the Captain's chest
  const p = [
    [0.18, -0.5],
    [-0.3, 0.06],
    [-0.02, 0.06],
    [-0.2, 0.5],
    [0.32, -0.12],
    [0.05, -0.12],
    [0.3, -0.5],
  ];
  g.beginPath();
  p.forEach(([a, b], i) =>
    i ? g.lineTo(x + a! * h, y + b! * h) : g.moveTo(x + a! * h, y + b! * h),
  );
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}

export function dress(o: T.Object3D, k: Kit): T.Object3D {
  const n = noise2(4);
  void fbm;
  void n;
  const t = tex(W, H, (g) => {
    g.fillStyle = k.shirt;
    g.fillRect(0, 0, W, H);
    for (const back of [false, true]) {
      if (k.stripe) {
        g.fillStyle = k.stripe;
        for (let x = -0.6; x < 0.6; x += 0.1) g.fillRect(X(x, back), 0, 0.05 * S, H);
      }
      if (k.pin) {
        g.fillStyle = k.pin;
        for (let x = -0.6; x < 0.62; x += 0.035) g.fillRect(X(x, back), 0, 2.4, H);
      }
      // the sides of the body are a darker panel; the cuff and hem carry the trim
      const e = k.sleeve ?? 0.375;
      g.fillStyle = k.trim;
      for (const s of [-1, 1])
        g.fillRect(X(s * e, back) - (s < 0 ? 0.02 * S : 0), Y(1.6), 0.02 * S, H);
      if (k.piping) {
        g.strokeStyle = k.piping;
        g.lineWidth = 7;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(X(s * 0.07, back), Y(1.56));
          g.quadraticCurveTo(X(s * 0.17, back), Y(1.42), X(s * 0.185, back), Y(1.0));
          g.stroke();
        }
      }
    }
    if (k.buttons) {
      g.fillStyle = "rgba(0,0,0,.28)";
      g.fillRect(X(0, false) - 2, Y(1.52), 3, H);
      g.fillStyle = k.trim;
      for (let y = 1.42; y > 0.9; y -= 0.085) {
        g.beginPath();
        g.arc(X(0, false), Y(y), 5, 0, 7);
        g.fill();
      }
    }
    if (k.bolt) bolt(g, X(k.word ? 0.1 : 0, false), Y(1.33), 0.21 * S, k.bolt);
    if (k.num) {
      g.fillStyle = k.piping ?? k.trim;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `800 ${0.27 * S}px Archivo`;
      g.fillText(k.num, X(0, true), Y(1.23));
      if (!k.bolt) {
        g.font = `800 ${0.1 * S}px Archivo`;
        g.fillText(k.num, X(0.085, false), Y(1.33));
      }
    }
  });
  t.flipY = false;
  dressMat(o, "shirt", (m) => {
    m.map = t;
    m.color.set("#fff");
    m.roughness = 0.72;
    m.sheen = 0.4;
    m.sheenRoughness = 0.5;
    m.sheenColor = new T.Color(k.shirt).lerp(new T.Color("#fff"), 0.5);
  });
  const c = (name: string, hex: string | undefined, r?: number) =>
    hex &&
    dressMat(o, name, (m) => {
      m.color.set(hex);
      if (r !== undefined) m.roughness = r;
    });
  c("band", k.trim, 0.8);
  c("shorts", k.shorts, 0.72);
  c("sock", k.socks, 0.85);
  c("shoe", k.shoe, 0.35);
  c("glove", k.glove, 0.55);
  c("helmet", k.cap, 0.18);
  c("cap", k.cap, 0.7);
  c("belt", k.belt);
  dressMat(o, "skin", (m) => {
    m.roughness = 0.52;
    m.envMapIntensity = 0.9;
  });
  return o;
}

export const RED: Kit = {
  shirt: "#c4122b",
  stripe: "#ad0d24",
  trim: "#ffffff",
  shorts: "#f2f4f8",
  socks: "#c4122b",
  shoe: "#12151f",
};
export const KEEP: Kit = {
  shirt: "#b9ee1e",
  stripe: "#a9de12",
  trim: "#141b2c",
  shorts: "#141b2c",
  socks: "#b9ee1e",
  shoe: "#f4f6fa",
  glove: "#f3f6fb",
  sleeve: 0.6,
};
export const NAVY: Kit = {
  shirt: "#14286a",
  stripe: "#112258",
  trim: "#e3b04b",
  shorts: "#14286a",
  socks: "#14286a",
  shoe: "#f3f5fa",
  bolt: "#ecb947",
};
