/**
 * A 2D canvas that draws nothing and writes down where (used by fragile-check and bringdown-check): every point a path, a
 * filled box or a picture's corner reaches, in the caller's own units, and every arc with its outer radius. No browser: a
 * renderer's vector stand-ins (its pictures not loaded) are drawn at the same places as its pictures.
 */
type M = [number, number, number, number, number, number];
export interface DrawnArc {
  x: number;
  y: number;
  /** Its radius with half its line's width when it is stroked. */
  r: number;
  colour: string;
}
export interface Recording {
  ctx: CanvasRenderingContext2D;
  points: { x: number; y: number }[];
  /** Every filled box: its corners and its colour. */
  boxes: { corners: { x: number; y: number }[]; colour: string }[];
  arcs: DrawnArc[];
}

export function drawRecorder(): Recording {
  const points: Recording["points"] = [];
  const arcs: DrawnArc[] = [];
  const boxes: Recording["boxes"] = [];
  let m: M = [1, 0, 0, 1, 0, 0];
  let stack: { m: M; style: Record<string, unknown> }[] = [];
  let style: Record<string, unknown> = { lineWidth: 1, fillStyle: "#000", strokeStyle: "#000", globalAlpha: 1 };
  let path: { x: number; y: number; r: number }[] = [];
  const mul = (n: M) => {
    const [a, b, c, d, e, f] = m;
    m = [a * n[0] + c * n[1], b * n[0] + d * n[1], a * n[2] + c * n[3], b * n[2] + d * n[3], a * n[4] + c * n[5] + e, b * n[4] + d * n[5] + f];
  };
  const at = (x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
  const put = (x: number, y: number) => void points.push(at(x, y));
  const box = (x: number, y: number, w: number, h: number) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].forEach(([a, b]) => put(a!, b!));
  const gradient = { addColorStop() {} };
  const own: Record<string, unknown> = {
    save: () => void stack.push({ m: [...m], style: { ...style } }),
    restore: () => {
      const s = stack.pop();
      if (s) ({ m, style } = s);
    },
    translate: (x: number, y: number) => mul([1, 0, 0, 1, x, y]),
    scale: (x: number, y: number) => mul([x, 0, 0, y, 0, 0]),
    rotate: (a: number) => mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    transform: (...n: M) => mul(n),
    setTransform: (...n: M) => void (m = n.length === 6 ? n : [1, 0, 0, 1, 0, 0]),
    beginPath: () => void (path = []),
    moveTo: put,
    lineTo: put,
    arc: (x: number, y: number, r: number) => void path.push({ ...at(x, y), r }),
    fill: () => path.forEach((p) => arcs.push({ ...p, colour: String(style["fillStyle"]) })),
    stroke: () => path.forEach((p) => arcs.push({ ...p, r: p.r + Number(style["lineWidth"]) / 2, colour: String(style["strokeStyle"]) })),
    fillRect: (x: number, y: number, w: number, h: number) => {
      box(x, y, w, h);
      boxes.push({ corners: points.slice(-4), colour: String(style["fillStyle"]) });
    },
    strokeRect: box,
    rect: box,
    drawImage: (_: unknown, ...n: number[]) => (n.length >= 8 ? box(n[4]!, n[5]!, n[6]!, n[7]!) : box(n[0]!, n[1]!, n[2] ?? 0, n[3] ?? 0)),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    measureText: (t: string) => ({ width: t.length * 8 }),
  };
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (_, k: string) => own[k] ?? (k in style ? style[k] : () => {}),
    set: (_, k: string, v) => ((style[k] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, points, boxes, arcs };
}
