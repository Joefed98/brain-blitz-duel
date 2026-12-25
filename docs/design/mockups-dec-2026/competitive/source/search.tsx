/**
 * 4. Finding a ranked match. One page from the tap to Match found: the page IS the signed Match found page (VsScreen, #931),
 * with your own card already in its place. Only the top half changes. Everything is a function of t (ms since the tap), so a
 * still and a clip are the same drawing.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { VsScreen } from "@/components/rated/RatedMatchScreens";
import { Button, Disc, PC, n, ratedPlayer, who } from "./kit";

export const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const seg = (t: number, a: number, b: number) => cl((t - a) / (b - a));
export const out = (k: number) => 1 - (1 - k) ** 4;
export const io = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const rgba = (hex: string, a: number) => { const v = parseInt(hex.slice(1), 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`; };
/** The server's own rule: ±50, and 50 more every 2 s, to ±200 (matchmaking.ts). */
export const bandAt = (t: number) => Math.min(200, 50 + 50 * Math.floor(t / 2000));
const CY = "#22E4FF", WHITE = "#EEF2FF";

type Rect = { x: number; y: number; w: number; h: number };
interface Geo { W: number; H: number; them: Rect; me: Rect; top: Rect; rail: Rect; title: Rect; foot: number }

/** Lightning between two points, the same for the same seed. */
function bolt(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, seed: number, w: number, a: number, col: string, amp = 0.16) {
  const N = 12, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, pts: [number, number][] = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N, off = i === 0 || i === N ? 0 : (rnd(seed + i * 3.7) - 0.5) * 2 * amp * L * Math.sin(Math.PI * k) ** 0.6;
    pts.push([x0 + dx * k - (dy / L) * off, y0 + dy * k + (dx / L) * off]);
  }
  c.lineJoin = "round"; c.lineCap = "round";
  for (const [ww, aa, cc] of [[w * 7, 0.1, col], [w * 3, 0.32, col], [w, 1, WHITE]] as const) {
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineWidth = ww; c.strokeStyle = rgba(cc, a * aa); c.stroke();
  }
  return pts;
}

function drawRadar(c: CanvasRenderingContext2D, g: Geo, t: number, f: number | null, x: number | null, opp: string, diff: number) {
  const cx = g.W / 2, cy = radarY(g), R = radarR(g), fade = f === null ? 1 : 1 - seg(f, 420, 820), grow = f === null ? 0 : io(seg(f, 420, 900));
  const born = out(seg(t, 0, 520)), stop = x === null ? 0 : io(seg(x, 0, 420));
  const vis = born * fade * (1 - stop), r1 = R * mix(0.35, 1, born) * (1 + 0.5 * grow) * (1 - 0.65 * stop);
  if (vis <= 0.002) return;
  c.save(); c.globalAlpha = vis; c.translate(cx, cy);
  // The scope: lit slate glass.
  const face = c.createRadialGradient(0, -r1 * 0.35, r1 * 0.1, 0, 0, r1);
  face.addColorStop(0, "#1C4A74"); face.addColorStop(0.55, "#16305A"); face.addColorStop(1, "#111F41");
  c.shadowColor = "rgba(2,4,12,.55)"; c.shadowBlur = 26; c.shadowOffsetY = 10;
  c.beginPath(); c.arc(0, 0, r1, 0, 7); c.fillStyle = face; c.fill(); c.shadowColor = "transparent";
  // The open part of the range, growing a ring at a time.
  const q = f === null ? t : t - f, b = bandAt(q), into = q < 6000 ? out(seg((q % 2000) / 2000, 0, 0.22)) : 1, open = (q < 2000 ? 50 * out(seg(q, 200, 700)) : q < 8000 && b > 50 && q < 6000 + 440 ? b - 50 + 50 * into : b) / 200;
  const og = c.createRadialGradient(0, 0, 0, 0, 0, r1 * open + 1);
  og.addColorStop(0, rgba(CY, 0.1)); og.addColorStop(0.82, rgba(CY, 0.17)); og.addColorStop(1, rgba(CY, 0.34));
  c.beginPath(); c.arc(0, 0, r1 * open, 0, 7); c.fillStyle = og; c.fill();
  c.lineWidth = 2; c.strokeStyle = rgba(CY, 0.95); c.stroke();
  for (let i = 1; i <= 4; i++) { c.beginPath(); c.arc(0, 0, (r1 * i) / 4, 0, 7); c.lineWidth = 1; c.strokeStyle = rgba("#9DB8F0", i === 4 ? 0.55 : 0.24); c.stroke(); }
  c.strokeStyle = rgba("#9DB8F0", 0.16); c.beginPath(); c.moveTo(-r1, 0); c.lineTo(r1, 0); c.moveTo(0, -r1); c.lineTo(0, r1); c.stroke();
  // The arm, one turn every 2.4 s, its light behind it.
  const a = (t / 2400) * Math.PI * 2 - Math.PI / 2, arm = c.createConicGradient(a - Math.PI * 0.75, 0, 0);
  arm.addColorStop(0, rgba(CY, 0)); arm.addColorStop(0.36, rgba(CY, 0.42)); arm.addColorStop(0.3751, rgba(CY, 0)); arm.addColorStop(1, rgba(CY, 0));
  if (stop < 1) { c.beginPath(); c.arc(0, 0, r1, 0, 7); c.fillStyle = arm; c.fill();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineWidth = 2.5; c.strokeStyle = "#D9FBFF"; c.stroke(); }
  // A pulse leaves you each time the arm comes round.
  const p = (t % 2400) / 2400; c.beginPath(); c.arc(0, 0, r1 * open * out(p), 0, 7); c.lineWidth = 2; c.strokeStyle = rgba(CY, 0.55 * (1 - p)); c.stroke();
  // The rim: ticks, and the 8 s until a recorded run, then one bright tick for every turn waited since.
  for (let i = 0; i < 60; i++) {
    const q = (i / 60) * Math.PI * 2 - Math.PI / 2, on = t < 8000 ? i / 60 < t / 8000 : (i - Math.floor(t / 80)) % 60 > -9 || Math.floor(t / 80) % 60 - i < 9 && Math.floor(t / 80) % 60 - i >= 0;
    c.beginPath(); c.moveTo(Math.cos(q) * (r1 + 5), Math.sin(q) * (r1 + 5)); c.lineTo(Math.cos(q) * (r1 + (i % 5 ? 10 : 13)), Math.sin(q) * (r1 + (i % 5 ? 10 : 13)));
    c.lineWidth = 2; c.strokeStyle = t < 8000 ? (on ? CY : rgba("#9DB8F0", 0.3)) : rgba(CY, 0.25 + 0.75 * Math.max(0, 1 - (((Math.floor(t / 80) - i) % 60) + 60) % 60 / 18)); c.stroke();
  }
  // What each ring is, in ratings.
  c.font = '700 11px Archivo'; c.textAlign = "center"; c.textBaseline = "middle";
  const mine = who("me").rating;
  for (let i = 1; i <= 4; i++) for (const s of [-1, 1]) {
    const lit = i * 50 <= open * 200 + 1, tx = s * (r1 * i) / 4 - s * (i === 4 ? 18 : 0), txt = n(mine + s * i * 50);
    if (i % 2) continue;
    c.fillStyle = "rgba(13,25,54,.82)"; c.beginPath(); c.roundRect(tx - 18, 7, 36, 16, 8); c.fill();
    c.fillStyle = lit ? "#D9FBFF" : "#A9B8DC"; c.fillText(txt, tx, 15.5);
  }
  c.restore();
  if (f !== null) { // The opponent, at their true distance from you.
    const q = blipAt(g, diff), k = seg(f, 0, 90) * (1 - seg(f, 460, 640)), back = io(seg(f, 0, 420));
    c.beginPath(); c.arc(q.x, q.y, mix(R * 1.5, 18, back), 0, 7); c.lineWidth = 3.5; c.strokeStyle = rgba(opp, seg(f, 0, 90) * (1 - seg(f, 420, 520))); c.stroke();
    const gl = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, 46); gl.addColorStop(0, rgba("#FFFFFF", k)); gl.addColorStop(0.2, rgba(opp, 0.95 * k)); gl.addColorStop(1, rgba(opp, 0));
    c.fillStyle = gl; c.fillRect(q.x - 46, q.y - 46, 92, 92);
  }
}
const radarY = (g: Geo) => (g.title.y + g.title.h + g.me.y) / 2 + 3;
const radarR = (g: Geo) => Math.min((g.W - 64) / 2, (g.me.y - g.title.y - g.title.h) / 2 - 17);
const blipAt = (g: Geo, diff: number) => ({ x: g.W / 2 + (Math.cos(-0.75) * radarR(g) * diff) / 200, y: radarY(g) + (Math.sin(-0.75) * radarR(g) * diff) / 200 });

function drawWire(c: CanvasRenderingContext2D, g: Geo, t: number, f: number | null, x: number | null, opp: string) {
  const s = g.them, m = g.me, born = out(seg(t, 0, 420)), stop = x === null ? 1 : 1 - seg(x, 0, 260), y0 = m.y - 2, y1 = s.y + s.h, gone = f === null ? 1 : 1 - seg(f, 360, 700), a = born * stop * gone, me = PC.me!;
  if (a <= 0.002) return;
  const reach = f !== null || t >= 8000 ? 1 : mix(0.3, 1, Math.min(200, bandAt(t) - 50 + 50 * out(seg(t % 2000, 0, 500))) / 200), f30 = Math.floor(t / 66), late = seg(t, 8000, 30000);
  const feet = [0.3, 0.42, 0.58, 0.7];
  feet.forEach((k, j) => {
    const xa = m.x + m.w * k, wob = Math.sin(t / (410 + j * 90) + j * 2), xb = mix(xa, s.x + s.w * (0.5 + (k - 0.5) * 1.9) + wob * 40, reach), y = mix(y0, y1, reach * (0.86 + 0.14 * rnd(f30 + j * 9)));
    const flick = 0.55 + 0.45 * rnd(f30 * 1.7 + j);
    const pts = bolt(c, xa, y0, xb, y, f30 * 13 + j * 71, 2.6 + 0.8 * late, a * flick, j % 3 === 0 ? "#A98BFF" : CY, 0.11);
    for (let q = 0; q < 2; q++) { const p = pts[4 + ((f30 + q * 3 + j) % 6)]!; bolt(c, p[0], p[1], p[0] + (rnd(f30 + q * 5 + j) - 0.5) * 70, p[1] - 16 - 26 * rnd(f30 + q), f30 * 3 + q + j * 17, 0.9, a * 0.6 * flick, CY, 0.2); }
    const gl = c.createRadialGradient(xb, y, 0, xb, y, 22); gl.addColorStop(0, rgba("#FFFFFF", 0.9 * a * flick)); gl.addColorStop(0.3, rgba(CY, 0.5 * a)); gl.addColorStop(1, rgba(CY, 0)); c.fillStyle = gl; c.fillRect(xb - 22, y - 22, 44, 44);
  });
  // Once open all the way, current runs round the empty frame: a lap every 1.6 s, and one more light for every 8 s waited.
  if (reach >= 0.99) {
    const P = 2 * (s.w + s.h), laps = Math.min(4, 1 + Math.floor(t / 8000)), at = (d: number): [number, number] => { d = ((d % P) + P) % P; if (d < s.w) return [s.x + d, s.y]; d -= s.w; if (d < s.h) return [s.x + s.w, s.y + d]; d -= s.h; if (d < s.w) return [s.x + s.w - d, s.y + s.h]; return [s.x, s.y + s.h - (d - s.w)]; };
    for (let l = 0; l < laps; l++) for (let i = 0; i < 26; i++) { const [px, py] = at((t / 1600) * P + (l * P) / laps - i * 5); c.beginPath(); c.arc(px, py, 2.6 * (1 - i / 30), 0, 7); c.fillStyle = rgba(i < 3 ? "#FFFFFF" : CY, a * (1 - i / 26)); c.fill(); }
  }
  if (f !== null && f < 420) { bolt(c, g.W / 2, y0, g.W / 2, y1, Math.floor(f / 40) * 31, 5, 1 - seg(f, 200, 420), opp, 0.1); bolt(c, g.W / 2 - 40, y0, g.W / 2 - 60, y1, Math.floor(f / 40) * 17, 3, 1 - seg(f, 200, 420), opp, 0.12); }
}

/** The reflex lights: rounds of 2.6 s; three lamps fill, go out after a pause the phone picks, and you tap. */
const RX = [0.241, 0.268, 0.229, 0.252, 0.236, 0.247, 0.222, 0.259, 0.243, 0.231, 0.249, 0.238];
function rx(t: number) {
  const u = Math.max(0, t - 700), i = Math.floor(u / 2600), v = u - i * 2600, wait = 1350 + 260 * rnd(i + 3), tap = wait + RX[i % RX.length]! * 1000, done = RX.slice(0, 0).concat(Array.from({ length: i + (v >= tap ? 1 : 0) }, (_, k) => RX[k % RX.length]!));
  return { v, lamps: v < wait ? Math.min(3, Math.floor(v / 380) + (v > 60 ? 1 : 0)) : 0, go: v >= wait && v < tap, shown: v >= tap, last: done[done.length - 1] ?? null, best: done.length ? Math.min(...done) : null, done, since: v - tap };
}

export function Search({ dir, t, foundAt = null, cancelAt = null, opp = "mar" }: { dir: "A" | "B" | "C"; t: number; foundAt?: number | null; cancelAt?: number | null; opp?: string }) {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const [g, setG] = useState<Geo | null>(null);
  const f = foundAt !== null && t >= foundAt ? t - foundAt : null, x = cancelAt !== null && t >= cancelAt ? t - cancelAt : null;
  useLayoutEffect(() => {
    const r = (q: string): Rect => { const e = root.current!.querySelector(q)!.getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; };
    const read = () => setG({ W: innerWidth, H: innerHeight, them: r(".rt-vs-them .pcard"), me: r(".rt-vs-me .rt-vs-label"), top: r(".rt-vs-top"), rail: r(".rt-vs-rail"), title: r(".rt-vs-title"), foot: r(".rt-vs-me .pcard").y + r(".rt-vs-me .pcard").h + (innerHeight > 700 ? 18 : 5) });
    read(); void document.fonts.ready.then(read); const id = setTimeout(read, 400); return () => clearTimeout(id);
  }, []);
  const mine = who("me").rating, them = who(opp), col = PC[opp]!;
  useLayoutEffect(() => {
    const e = cv.current; if (!e || !g) return;
    const d = devicePixelRatio; e.width = g.W * d; e.height = g.H * d; const c = e.getContext("2d")!; c.setTransform(d, 0, 0, d, 0, 0);
    if (dir === "A") drawRadar(c, g, t, f, x, col, them.rating - mine);
    if (dir === "B") drawWire(c, { ...g, me: { ...g.me, y: g.me.y + 40 } }, t, f, x, col);
    if (dir === "C" && f !== null) { const cx = g.W / 2, cy = g.them.y + g.them.h / 2; c.beginPath(); c.arc(cx, cy, mix(330, 60, io(seg(f, 0, 420))), 0, 7); c.lineWidth = 4; c.strokeStyle = rgba(col, seg(f, 0, 80) * (1 - seg(f, 420, 560))); c.stroke(); }
    if (f !== null) { // The landing: one ring and a burst of short strokes, as the signed reveal has it.
      const cx = g.W / 2, cy = g.them.y + g.them.h / 2, k = seg(f, 520, 1000); if (k > 0 && k < 1) for (let i = 0; i < 30; i++) { const q = rnd(i) * 6.283, d0 = 70 + 200 * out(k) * (0.5 + rnd(i + 40)), xx = cx + Math.cos(q) * d0 * 1.2, yy = cy + Math.sin(q) * d0 * 0.7; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + Math.cos(q) * 14 * (1 - k), yy + Math.sin(q) * 10 * (1 - k)); c.lineWidth = 2; c.strokeStyle = rgba(i % 3 ? col : "#FFFFFF", (1 - k) * 0.9); c.stroke(); }
    }
  }, [g, t, dir, f, x, col, mine, them.rating]);

  const land = f === null ? 0 : out(seg(f, 440, 820)), words = f === null ? 0 : seg(f, 620, 860), rail = f === null ? 0 : out(seg(f, 760, 1060)), tail = f === null ? 0 : seg(f, 980, 1240);
  const off = f === null ? (x === null ? 1 : 1 - seg(x, 0, 260)) : 1 - seg(f, 0, 260), b = bandAt(f === null ? t : foundAt!);
  const q = g && dir === "A" ? blipAt(g, them.rating - mine) : null, dx = g && q ? (q.x - g.W / 2) * (1 - land) : 0, dy = g ? (q ? (q.y - (g.them.y + g.them.h / 2)) * (1 - land) : dir === "B" ? 0 : 0) : 0;
  const s0 = dir === "A" ? 0.12 : dir === "B" ? 0.96 : 0.3, clock = `${Math.floor(t / 60000)}:${String(Math.floor(t / 1000) % 60).padStart(2, "0")}`, R = rx(t), late = t >= 8000;
  const style = { "--opp": col, "--land": land, "--rail": rail, "--words": words, "--tail": tail, "--tx": `${dx}px`, "--ty": `${dy}px`, "--s": mix(s0, 1, land), "--flash": f === null ? 0 : 1 - seg(f, 480, 760), "--in": out(seg(t, 0, 400)), "--search": off } as CSSProperties;
  const match = { id: "m", pick: "mixed", format: "bo3", bestOf: 3, roomCode: "RTD2", me: ratedPlayer("me"), them: ratedPlayer(opp), source: { kind: "live" }, headToHead: { won: 0, lost: 0, drawn: 0 }, placement: null, stakes: { win: 8, loss: -7 } } as never;
  return (
    <div ref={root} className="se" data-dir={dir} data-found={f !== null ? "" : undefined} style={style}>
      <div className="se-glow se-me" /><div className="se-glow se-cy" /><div className="se-glow se-them" />
      {dir === "B" && g ? <div className="se-socket" style={{ left: g.them.x, top: g.them.y, width: g.them.w, height: g.them.h }}><i /><span><b /><em /><u>{`${n(mine - b)} to ${n(mine + b)}`}</u></span><s style={{ transform: `scaleX(${b / 200})` }} /></div> : null}
      <canvas ref={cv} className="se-cv" />
      <div className="rt-page se-vs"><VsScreen match={match} nowMs={0} /></div>
      {g ? (
        <>
          <div className="se-title" style={{ top: g.title.y, opacity: off }}><h1>Searching</h1><p>Mixed, Best of 3</p></div>
          {dir === "A" ? <span className="se-you" style={{ left: g.W / 2, top: radarY(g), opacity: (f === null ? 1 : 1 - seg(f, 300, 520)) * (x === null ? 1 : 1 - seg(x, 0, 300)) }}><Disc id="me" s={38} /></span> : null}
          {dir === "C" ? (
            <div className="se-rx" style={{ top: g.title.y + g.title.h + 10, height: g.me.y - g.title.y - g.title.h - 22, opacity: off }}>
              <div className="se-lamps">{[0, 1, 2].map((i) => <i key={i} data-on={R.lamps > i ? "" : undefined} data-go={R.go ? "" : undefined} />)}</div>
              <div className="se-pad" data-go={R.go ? "" : undefined} data-hit={R.shown ? "" : undefined} style={{ "--hit": R.shown ? 1 - seg(R.since, 0, 420) : 0 } as CSSProperties}>
                {R.shown ? <><b>{R.last!.toFixed(3)}</b><span>{R.last === R.best && R.done.length > 1 ? "Your best this search" : "seconds"}</span></> : R.go ? <b className="tap">Tap!</b> : <><b className="rdy">{R.lamps ? "Wait" : "Warm up"}</b><span>Tap when the lights go out</span></>}
              </div>
              <div className="se-times">{(R.done.length ? R.done.slice(-5) : []).map((v, i) => <span key={i} data-best={v === R.best ? "" : undefined}>{v.toFixed(3)}</span>)}{R.done.length ? null : <span className="q">Just for you. It never counts.</span>}</div>
            </div>
          ) : null}
          <div className="se-foot" style={{ top: g.foot, opacity: off }}>
            <div className="se-clock"><b>{clock}</b><span>{late ? `Rated ${n(mine - b)} to ${n(mine + b)}` : `Rated ${n(mine - b)} to ${n(mine + b)}`}</span></div>
            <p>{late ? "Longer than usual. Nobody’s free yet and there’s no recorded run in range. Still looking." : "If nobody’s free by 0:08, you play a recorded run by a real player. It’s always labelled."}</p>
            <Button variant="secondary" size={g.H > 700 ? 52 : 44} block>Cancel</Button>
          </div>
        </>
      ) : null}
    </div>
  );
}

/** After Cancel: back on Compete where the tap was, with one line that says what happened. */
export const Cancelled = () => <div className="toast"><span className="wl n"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 7v5l3 2" /><circle cx="12" cy="12" r="9" /></svg></span><div><b>Search stopped at 0:12</b><p>You weren’t matched. Your rating hasn’t moved.</p></div></div>;
