/**
 * Finding a ranked match, round 2: the radar is the page. A from your card, B from the middle (the clock sits where VS lands), C a lit floor
 * running to the horizon. Each ring is 50 rating, so the opponent lights up at their true distance. All a function of t, so stills and clips agree.
 * The page under it is the signed Match found page (VsScreen, #931) with your card already in place.
 */
import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { VsScreen } from "@/components/rated/RatedMatchScreens";
import { Button, Disc, PC, n, ratedPlayer, who } from "./kit";
import { bandAt, io, mix, out, rgba, rnd, seg } from "./search";
const CY = "#22E4FF", TURN = 2800;
type Rect = { x: number; y: number; w: number; h: number };
interface Geo { W: number; H: number; them: Rect; me: Rect; card: Rect; rail: Rect; title: Rect; foot: number }
type Dir = "A" | "B" | "C";
/** Centre, ring step, and how far the floor is tipped (1 = seen from straight above). */
const plan = (g: Geo, d: Dir) => {
  const top = g.title.y + g.title.h;
  if (d === "A") { const cy = g.card.y + g.card.h / 2; return { cx: g.W / 2, cy, step: (cy - top + 6) / 4, sq: 1 }; }
  if (d === "B") { const cy = g.rail.y + g.rail.h / 2; return { cx: g.W / 2, cy, step: (cy - top + 4) / 4, sq: 1 }; }
  return { cx: g.W / 2, cy: g.card.y + g.card.h / 2, step: 1, sq: 1 };
};
const ANG = { A: -1.18, B: -1.05, C: -1.25 };
/** C's floor: a point `x` across and `z` ahead of you (in rings) as the phone sees it. */
const HOR = (g: Geo) => g.title.y + g.title.h + (g.H > 700 ? 20 : 8);
const floor = (g: Geo, x: number, z: number) => { const d = Math.max(0.06, z + 1), h = HOR(g); return { x: g.W / 2 + (x * g.W * 0.44) / d, y: h + (g.card.y + g.card.h / 2 - h) / d }; };
const blip = (g: Geo, d: Dir, diff: number) => { if (d === "C") { const r = diff / 50, a = -1.2; return floor(g, Math.cos(a) * r, -Math.sin(a) * r); } const p = plan(g, d), r = (diff / 50) * p.step; return { x: p.cx + Math.cos(ANG[d]) * r, y: p.cy + Math.sin(ANG[d]) * r * p.sq }; };
/** The found moment waits for the arm to reach them: the arm's angle at t. */
const armAt = (t: number) => (t / TURN) * Math.PI * 2 - Math.PI / 2;

function draw(c: CanvasRenderingContext2D, g: Geo, dir: Dir, t: number, f: number | null, x: number | null, opp: string, diff: number) {
  if (dir === "C") return drawFloor(c, g, t, f, x, opp, diff);
  const { cx, cy, step, sq } = plan(g, dir), far = Math.hypot(g.W, g.H) * (dir === "C" ? 1.35 : 1), born = out(seg(t, 0, 700)), stop = x === null ? 0 : io(seg(x, 0, 420)), fade = f === null ? 1 : 1 - seg(f, 520, 1000);
  const vis = born * (1 - stop) * fade; if (vis <= 0.002) return;
  const zoom = (f === null ? 1 : 1 + 0.35 * io(seg(f, 420, 1000))) * mix(0.55, 1, born) * (1 - 0.5 * stop), S = step * zoom;
  const q = f === null ? t : t - f, b = bandAt(q), into = q < 6440 ? out(seg(q % 2000, 0, 460)) : 1, open = (q < 2000 ? 50 * out(seg(q, 200, 800)) : b > 50 && q < 6440 ? b - 50 + 50 * into : b) / 50;
  c.save(); c.globalAlpha = vis; c.translate(cx, cy); c.scale(1, sq);
  // The glass: the whole page, lit where the range is open.
  const base = c.createRadialGradient(0, 0, 0, 0, 0, far); base.addColorStop(0, "#1F5A85"); base.addColorStop(0.24, "#244A74"); base.addColorStop(0.55, "#2C3C5C"); base.addColorStop(1, "#222B40");
  c.fillStyle = base; c.fillRect(-far, -far, far * 2, far * 2);
  const lit = c.createRadialGradient(0, 0, 0, 0, 0, S * open + 1); lit.addColorStop(0, rgba(CY, 0.06)); lit.addColorStop(0.75, rgba(CY, 0.12)); lit.addColorStop(1, rgba(CY, 0.3)); c.beginPath(); c.arc(0, 0, S * open, 0, 7); c.fillStyle = lit; c.fill();
  // Bearings and rings, out past every edge of the phone.
  c.strokeStyle = rgba("#9DB8F0", 0.13); c.lineWidth = 1; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; c.beginPath(); c.moveTo(Math.cos(a) * S * 0.6, Math.sin(a) * S * 0.6); c.lineTo(Math.cos(a) * far, Math.sin(a) * far); c.stroke(); }
  for (let i = 1; i <= 9; i++) { c.beginPath(); c.arc(0, 0, S * i, 0, 7); c.lineWidth = i <= open ? 1.5 : 1; c.strokeStyle = i <= open ? rgba(CY, 0.55) : rgba("#9DB8F0", i <= 4 ? 0.3 : 0.14); c.stroke(); }
  c.beginPath(); c.arc(0, 0, S * open, 0, 7); c.lineWidth = 3; c.strokeStyle = CY; c.shadowColor = CY; c.shadowBlur = 18; c.stroke(); c.shadowBlur = 0;
  // The dial's ticks (the front door's charging dial), on the range's edge, turning slowly.
  const T = 120; for (let i = 0; i < T; i++) { const a = (i / T) * 6.2832 + t / 9000, r0 = S * open + 7, long = i % 10 === 0; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * (r0 + (long ? 15 : 8)), Math.sin(a) * (r0 + (long ? 15 : 8))); c.lineWidth = long ? 2.5 : 1.5; c.strokeStyle = rgba(CY, long ? 0.9 : 0.45); c.stroke(); }
  // The arm sweeps the whole page, its light trailing.
  const a = armAt(t), arm = c.createConicGradient(a - Math.PI * 0.8, 0, 0); arm.addColorStop(0, rgba(CY, 0)); arm.addColorStop(0.25, rgba(CY, 0.1)); arm.addColorStop(0.4, rgba(CY, 0.46)); arm.addColorStop(0.4001, rgba(CY, 0)); arm.addColorStop(1, rgba(CY, 0));
  c.fillStyle = arm; c.fillRect(-far, -far, far * 2, far * 2);
  for (const [w, al, col] of [[14, 0.16, CY], [6, 0.35, CY], [2.5, 1, "#E6FCFF"]] as const) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * far, Math.sin(a) * far); c.lineWidth = w; c.strokeStyle = rgba(col, al); c.stroke(); }
  // A pulse leaves you on every turn; after 8 s, two.
  for (const o of t > 8000 ? [0, 0.5] : [0]) { const p = (t / TURN + o) % 1; c.beginPath(); c.arc(0, 0, far * 0.8 * p, 0, 7); c.lineWidth = 2.5; c.strokeStyle = rgba(CY, 0.5 * (1 - p) ** 1.5); c.stroke(); }
  c.restore();
  // What each ring is, in ratings: up the page for higher, on the rings themselves.
  c.save(); c.globalAlpha = vis * (f === null ? 1 : 1 - seg(f, 0, 200)); c.font = '700 12px Archivo'; c.textAlign = "center"; c.textBaseline = "middle"; const mine = who("me").rating;
  for (let i = 1; i <= 4; i++) { const an = dir === "A" ? -2.02 : -2.35, px = cx + Math.cos(an) * S * i, py = cy + Math.sin(an) * S * i * sq; if (px < 24 || py < 24 || i === 1) continue; const on = i <= open + 0.01; c.fillStyle = on ? "rgba(10,60,88,.94)" : "rgba(16,26,54,.9)"; c.beginPath(); c.roundRect(px - 21, py - 10, 42, 20, 10); c.fill(); c.fillStyle = on ? "#D9FBFF" : "#C3CDEB"; c.fillText(`+${i * 50}`, px, py + 0.5); }
  void mine; c.restore();
  if (f !== null) { const o = blip(g, dir, diff), k = seg(f, 0, 90) * (1 - seg(f, 520, 700)), back = io(seg(f, 0, 460));
    for (const m of [1, 0.6]) { c.beginPath(); c.ellipse(o.x, o.y, mix(g.W * m, 16, back), mix(g.W * m, 16, back), 0, 0, 7); c.lineWidth = 3.5; c.strokeStyle = rgba(opp, seg(f, 0, 90) * (1 - seg(f, 460, 580))); c.stroke(); }
    const gl = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, 70); gl.addColorStop(0, rgba("#FFFFFF", k)); gl.addColorStop(0.18, rgba(opp, 0.95 * k)); gl.addColorStop(1, rgba(opp, 0)); c.fillStyle = gl; c.fillRect(o.x - 70, o.y - 70, 140, 140); }
}

/** C. The same radar laid flat: rings run away to a lit horizon, the arm crosses the floor, and the opponent goes up as a pillar of light. */
function drawFloor(c: CanvasRenderingContext2D, g: Geo, t: number, f: number | null, x: number | null, opp: string, diff: number) {
  const born = out(seg(t, 0, 700)), stop = x === null ? 0 : io(seg(x, 0, 420)), fade = f === null ? 1 : 1 - seg(f, 620, 1100), vis = born * (1 - stop) * fade; if (vis <= 0.002) return;
  const h = HOR(g), P = (r: number, a: number) => floor(g, Math.cos(a) * r, -Math.sin(a) * r), q = f === null ? t : t - f, b = bandAt(q), into = q < 6440 ? out(seg(q % 2000, 0, 460)) : 1, open = ((q < 2000 ? 50 * out(seg(q, 200, 800)) : b > 50 && q < 6440 ? b - 50 + 50 * into : b) / 50) * mix(0.4, 1, born);
  c.save(); c.globalAlpha = vis;
  const sky = c.createLinearGradient(0, 0, 0, g.H); sky.addColorStop(0, "#2B3852"); sky.addColorStop(h / g.H - 0.001, "#2D6E95"); sky.addColorStop(h / g.H, "#1D4F78"); sky.addColorStop(0.5, "#24456C"); sky.addColorStop(1, "#1F2A45"); c.fillStyle = sky; c.fillRect(0, 0, g.W, g.H);
  const hz = c.createRadialGradient(g.W / 2, h, 0, g.W / 2, h, g.W * 0.75); hz.addColorStop(0, rgba("#9BEFFF", 0.55)); hz.addColorStop(0.35, rgba(CY, 0.2)); hz.addColorStop(1, rgba(CY, 0)); c.save(); c.translate(0, h); c.scale(1, 0.34); c.translate(0, -h); c.fillStyle = hz; c.fillRect(0, h - g.W, g.W, g.W * 2); c.restore();
  c.beginPath(); c.rect(0, h, g.W, g.H - h); c.clip();
  const ring = (r: number, a0 = 0, a1 = Math.PI * 2, n = 160) => { for (let i = 0; i <= n; i++) { const p = P(r, a0 + ((a1 - a0) * i) / n); i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y); } };
  c.beginPath(); ring(open); c.closePath(); const lit = c.createLinearGradient(0, h, 0, g.H); lit.addColorStop(0, rgba(CY, 0.4)); lit.addColorStop(0.35, rgba(CY, 0.2)); lit.addColorStop(1, rgba(CY, 0.05)); c.fillStyle = lit; c.fill();
  c.strokeStyle = rgba("#9DB8F0", 0.16); c.lineWidth = 1; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, p = P(0.5, a), e = P(40, a); if (Math.sin(a) > 0.02) continue; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(e.x, e.y); c.stroke(); }
  for (let i = 1; i <= 12; i++) { c.beginPath(); ring(i); c.lineWidth = i <= open ? 2 : 1; c.strokeStyle = i <= open ? rgba(CY, 0.7) : rgba("#9DB8F0", i <= 4 ? 0.4 : 0.2); c.stroke(); }
  c.beginPath(); ring(open); c.lineWidth = 3.5; c.strokeStyle = CY; c.shadowColor = CY; c.shadowBlur = 18; c.stroke(); c.shadowBlur = 0;
  for (let i = 0; i < 120; i++) { const a = (i / 120) * 6.2832 + t / 9000, long = i % 10 === 0, p = P(open + 0.06, a), e = P(open + (long ? 0.32 : 0.16), a); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(e.x, e.y); c.lineWidth = long ? 2.5 : 1.5; c.strokeStyle = rgba(CY, long ? 0.9 : 0.5); c.stroke(); }
  // The arm swings across the floor in front of you and back again, so it's never out of sight behind you.
  const u = (t / 2600) % 2, k = u < 1 ? io(u) : 1 - io(u - 1), dirn = u < 1 ? 1 : -1, a = -Math.PI + 0.12 + (Math.PI - 0.24) * k, o0 = P(0.02, a);
  const C = (q: number) => Math.max(-Math.PI, Math.min(0, q));
  for (let i = 26; i > 0; i--) { c.beginPath(); c.moveTo(o0.x, o0.y); for (let m = 0; m <= 6; m++) { const p = P(60, C(a - (dirn * i * 0.035 * m) / 6)); c.lineTo(p.x, p.y); } c.closePath(); c.fillStyle = rgba(CY, 0.03); c.fill(); }
  const e = P(60, a); for (const [w, al, col] of [[14, 0.18, CY], [6, 0.4, CY], [2.5, 1, "#E6FCFF"]] as const) { c.beginPath(); c.moveTo(o0.x, o0.y); c.lineTo(e.x, e.y); c.lineWidth = w; c.strokeStyle = rgba(col, al); c.stroke(); }
  for (const z of t > 8000 ? [0, 0.5] : [0]) { const p = (t / 2600 + z) % 1; c.beginPath(); ring(0.3 + 6 * p); c.lineWidth = 3; c.strokeStyle = rgba(CY, 0.6 * (1 - p)); c.stroke(); }
  c.restore(); c.save(); c.globalAlpha = vis * (f === null ? 1 : 1 - seg(f, 0, 200)); c.font = "700 12px Archivo"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let i = 1; i <= 4; i++) { const p = P(i, -2.05 + i * 0.09), on = i <= open + 0.01; c.fillStyle = on ? "rgba(10,60,88,.94)" : "rgba(16,26,54,.9)"; c.beginPath(); c.roundRect(p.x - 21, p.y - 9, 42, 18, 9); c.fill(); c.fillStyle = on ? "#D9FBFF" : "#C3CDEB"; c.fillText(`+${i * 50}`, p.x, p.y + 0.5); }
  c.restore();
  if (f !== null) { const o = blip(g, "C", diff), k2 = seg(f, 0, 90) * (1 - seg(f, 560, 760)), top = o.y * out(seg(f, 0, 280)), L = c.createLinearGradient(0, o.y - top, 0, o.y); L.addColorStop(0, rgba(opp, 0)); L.addColorStop(0.5, rgba(opp, 0.55 * k2)); L.addColorStop(1, rgba(opp, k2)); c.fillStyle = L; const wd = 34 * (1 - 0.4 * seg(f, 300, 700)); c.fillRect(o.x - wd, o.y - top, wd * 2, top); c.fillStyle = rgba("#FFFFFF", 0.85 * k2); c.fillRect(o.x - 3, o.y - top, 6, top);
    for (const m of [0.4, 0.8]) { c.beginPath(); c.ellipse(o.x, o.y, 30 + 230 * m * out(seg(f, 0, 520)), 8 + 52 * m * out(seg(f, 0, 520)), 0, 0, 7); c.lineWidth = 3; c.strokeStyle = rgba(opp, (1 - seg(f, 200, 560)) * seg(f, 0, 60)); c.stroke(); } }
}

export function Radar({ dir, t, foundAt = null, cancelAt = null, opp = "mar" }: { dir: Dir; t: number; foundAt?: number | null; cancelAt?: number | null; opp?: string }) {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), [g, setG] = useState<Geo | null>(null);
  const f = foundAt !== null && t >= foundAt ? t - foundAt : null, x = cancelAt !== null && t >= cancelAt ? t - cancelAt : null;
  useLayoutEffect(() => {
    const r = (q: string): Rect => { const e = root.current!.querySelector(q)!.getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; };
    const read = () => { const card = r(".rt-vs-me .pcard"); setG({ W: innerWidth, H: innerHeight, them: r(".rt-vs-them .pcard"), me: r(".rt-vs-me .rt-vs-label"), card, rail: r(".rt-vs-rail"), title: r(".rt-vs-title"), foot: card.y + card.h + (innerHeight > 700 ? 18 : 5) }); };
    read(); void document.fonts.ready.then(read); const id = setTimeout(read, 400); return () => clearTimeout(id);
  }, []);
  const mine = who("me").rating, them = who(opp), col = PC[opp]!;
  useLayoutEffect(() => {
    const e = cv.current; if (!e || !g) return; const d = devicePixelRatio; e.width = g.W * d; e.height = g.H * d; const c = e.getContext("2d")!; c.setTransform(d, 0, 0, d, 0, 0);
    draw(c, g, dir, t, f, x, col, them.rating - mine);
    if (f !== null) { const cx = g.W / 2, cy = g.them.y + g.them.h / 2, k = seg(f, 560, 1040); if (k > 0 && k < 1) for (let i = 0; i < 30; i++) { const q = rnd(i) * 6.283, d0 = 70 + 200 * out(k) * (0.5 + rnd(i + 40)), xx = cx + Math.cos(q) * d0 * 1.2, yy = cy + Math.sin(q) * d0 * 0.7; c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx + Math.cos(q) * 14 * (1 - k), yy + Math.sin(q) * 10 * (1 - k)); c.lineWidth = 2; c.strokeStyle = rgba(i % 3 ? col : "#FFFFFF", (1 - k) * 0.9); c.stroke(); } }
  }, [g, t, dir, f, x, col, mine, them.rating]);
  const land = f === null ? 0 : out(seg(f, 480, 860)), words = f === null ? 0 : seg(f, 660, 900), rail = f === null ? 0 : out(seg(f, 800, 1100)), tail = f === null ? 0 : seg(f, 1020, 1280);
  const off = f === null ? (x === null ? 1 : 1 - seg(x, 0, 260)) : 1 - seg(f, 0, 260), b = bandAt(f === null ? t : foundAt!), q = g ? blip(g, dir, them.rating - mine) : null;
  const dx = g && q ? (q.x - g.W / 2) * (1 - land) : 0, dy = g && q ? (q.y - (g.them.y + g.them.h / 2)) * (1 - land) : 0, clock = `${Math.floor(t / 60000)}:${String(Math.floor(t / 1000) % 60).padStart(2, "0")}`, late = t >= 8000;
  const style = { "--opp": col, "--land": land, "--rail": rail, "--words": words, "--tail": tail, "--tx": `${dx}px`, "--ty": `${dy}px`, "--s": mix(0.12, 1, land), "--flash": f === null ? 0 : 1 - seg(f, 520, 800), "--in": out(seg(t, 0, 400)), "--search": off } as CSSProperties;
  const match = { id: "m", pick: "mixed", format: "bo3", bestOf: 3, roomCode: "RTD2", me: ratedPlayer("me"), them: ratedPlayer(opp), source: { kind: "live" }, headToHead: { won: 0, lost: 0, drawn: 0 }, placement: null, stakes: { win: 8, loss: -7 } } as never;
  return (
    <div ref={root} className="se r2" data-dir={dir} style={style}>
      <div className="se-glow se-me" /><div className="se-glow se-them" /><canvas ref={cv} className="se-cv" /><div className="r2-foot" style={{ opacity: off }} />
      <div className="rt-page se-vs"><VsScreen match={match} nowMs={0} /></div>
      {g ? <>
        <div className="se-title" style={{ top: g.title.y, opacity: off }}><h1>Searching</h1><p>Mixed, Best of 3</p></div>
        {dir === "B" ? <div className="r2-hub" style={{ top: g.rail.y + g.rail.h / 2, opacity: off }}><i /><span>{clock}</span></div> : null}
        <div className="se-foot" style={{ top: g.foot, opacity: off }}>
          <div className="se-clock">{dir === "B" ? null : <b>{clock}</b>}<span>{`Rated ${n(mine - b)} to ${n(mine + b)}`}</span></div>
          <p>{late ? "Longer than usual. Nobody’s free yet and there’s no recorded run in range. Still looking." : "If nobody’s free by 0:08, you play a recorded run by a real player. It’s always labelled."}</p>
          <Button variant="secondary" size={g.H > 700 ? 52 : 44} block>Cancel</Button>
        </div></> : null}
    </div>
  );
}
void Disc;
