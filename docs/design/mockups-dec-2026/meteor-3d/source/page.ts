import { facts, Film, paint, ROLL } from "./scene";
import { play } from "./play";
import { SETUPS } from "./setups";
import { CLIPS } from "./clips";
import { compare } from "./compare";
const films = new Map<string, Film>();
const film = (k: string, seed: number, o: any) => { const id = `${k}:${seed}:${JSON.stringify(o)}`; let f = films.get(id); if (!f) films.set(id, (f = new Film(play({ ...SETUPS[k as "box"], seed, ...o })))); return f; };
/** Draws frame `i` (60 a second) of a clip and hands back a JPEG. */
(window as any).frame = async (name: string, i: number, ratio: number, png = false) => {
  const c = CLIPS[name]!;
  const [w, h] = c.vs ? [780, 940] : [390, 844];
  const cv = document.querySelector("canvas")!;
  if (cv.width !== w * ratio) { cv.width = w * ratio; cv.height = h * ratio; }
  const ctx = cv.getContext("2d")!;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const t = c.from + i;
  const f = film(c.shape, c.seed, { player: "master", skill: c.skill ?? "none", seconds: 60, ...c.opts });
  if (c.vs) compare(ctx, film(c.shape, c.seed, { player: "beginner", seconds: 60, ...c.opts }), f, t, c);
  else paint(ctx, f, t, { captions: !png || (c as any).caps, ghost: !!c.skill, bare: !!(png && !(c as any).thumb) });
  const b = await new Promise<Blob>((r) => cv.toBlob((x) => r(x!), png ? "image/png" : "image/jpeg", 0.95));
  const u = new Uint8Array(await b.arrayBuffer()); let s = ""; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768));
  return btoa(s);
};
(window as any).ready = Promise.all([document.fonts.load("800 20px Archivo"), document.fonts.load("800 20px ArchivoWide")]);

/** What the picture does over many runs: how much of the time the wanted star is in it, and how fast it turns. */
(window as any).picture = (k: "box" | "cube" | "drum", seeds: number, roll?: Partial<typeof ROLL>) => {
  Object.assign(ROLL, { lean: 0.46, early: 6, soft: 0.135 }, roll);
  const all = Array.from({ length: seeds }, (_, i) => { const f = new Film(play({ ...SETUPS[k], seed: 100 + i, player: "master", seconds: 60 })); return facts(f, 0, Math.min(3500, f.poses.length - 2)); });
  const mean = (g: (x: (typeof all)[0]) => number) => +(all.reduce((s, x) => s + g(x), 0) / all.length).toFixed(3);
  return { shape: k, roll, starInView: mean((x) => x.seen), newStarSeenAtOnce: mean((x) => x.atOnce), meanSpin: mean((x) => x.mean), p99: mean((x) => x.p99!), peak: mean((x) => x.top), shareOver120: mean((x) => x.fast) };
};
