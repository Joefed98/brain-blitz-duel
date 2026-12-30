import { type Env, type P, type Scene, clamp, disc, inQuad, lerp, light, line, outBack, outCubic, pulse, ring, block, seg, smooth, sparks, thumb, within } from "../kit";
import { CARD_FACE_ASPECT, paintCardFace } from "../../../../../../../src/lib/arcade/cards/cardFace.renderer";
type C = CanvasRenderingContext2D;
const X = (l: number) => (l + 0.5) * 97.5, TRAY = 518, DECK: P = [195, 666], T0 = 1500, CW = 50;
const faces = new Map<number, HTMLCanvasElement>();
/** rank 1 to 13, suit 0 to 3 */
const K = (rank: number, suit: number) => suit * 13 + rank - 1;
function card(c: C, n: number, x: number, y: number, w: number, turn = 0, a = 1) { let f = faces.get(n); const h = w / CARD_FACE_ASPECT; if (!f) { f = document.createElement("canvas"); f.width = 192; f.height = Math.round(192 / CARD_FACE_ASPECT); paintCardFace(f.getContext("2d")!, n, f.width, f.height); faces.set(n, f); } within(c, () => { c.globalAlpha *= a; c.translate(x, y); c.rotate(turn); c.fillStyle = "rgba(0,0,0,.34)"; c.beginPath(); c.roundRect(-w / 2 + 1, -h / 2 + 3, w, h, w * 0.1); c.fill(); c.drawImage(f!, -w / 2, -h / 2, w, h); }); }
const place = (l: number, e: number, k: number): P => { const step = k > 1 ? Math.min(22, 34 / (k - 1)) : 0; return [X(l) + (e - (k - 1) / 2) * step, TRAY - 4 + e * 4]; };
interface Ship { l: number; y: number; hp: number; v?: number; out?: number; dent?: number }
interface Shot { l: number; t: number; top: number; n: number }
/** The real table: ships, hands and beams are set through the game's own state. */
function table(e: Env, ships: readonly Ship[], hands: number[][], next: number[], killed: number, shots: readonly Shot[]) {
  const s = e.s, t = e.t, tick = T0 + Math.round(t * 60); s.tick = tick; s.hands = hands; s.jam = [0, 0, 0, 0]; s.last = [null, null, null, null]; s.held = 0; s.rest = 0; s.lives = 3; s.killed = killed; s.at = 30; s.cards = s.cards.slice(); next.forEach((n, i) => { s.cards[30 + i] = n; });
  s.ships = s.ships.slice(); s.y = s.y.map(() => -10240); s.hp = s.hp.map(() => 0); s.sh = s.sh.map(() => 0); s.ev = [];
  ships.forEach((f, i) => { const y = f.y + (f.v ?? 18) * (f.out !== undefined ? Math.min(t, f.out) : t); s.ships[i] = { lane: f.l, to: f.l, at: 0, hp: f.hp, shield: false, v: 80 }; s.y[i] = y * 256; s.hp[i] = f.out !== undefined && t >= f.out ? 0 : f.dent !== undefined && t >= f.dent ? f.hp - 1 : f.hp; if (f.out !== undefined) s.ev.push({ t: T0 + Math.round(f.out * 60), k: 4, lane: f.l, y, n: f.hp, id: i }); });
  shots.forEach((b) => s.ev.push({ t: T0 + Math.round(b.t * 60), k: 3, lane: b.l, y: b.top, n: b.n, id: 0 }));
  s.ev = s.ev.filter((v: any) => v.t <= tick); e.base(s); return e.w;
}
const flick = (e: Env, t: number, a: number, b: number, to: P) => { if (t < a || t > b + 0.12) return; const k = smooth(seg(t, a, b)); thumb(e.o, lerp(DECK[0], to[0], k * 0.7), 52 + lerp(DECK[1] + 12, to[1], k * 0.7), 1, { trail: [[DECK[0], 52 + DECK[1] + 12]], a: 1 - clamp((t - b) / 0.12) }); };
const fly = (c: C, n: number, k: number, to: P, from: P = DECK) => card(c, n, lerp(from[0], to[0], outCubic(k)), lerp(from[1], to[1], outCubic(k)) - 16 * Math.sin(Math.PI * k), lerp(60, CW, k), Math.sin(k * 3) * 0.12);

// ------------------------------------------------------------------------- A: broadside
const F1 = 1.0, F2 = 2.25, GO = 2.75;
const SA: Ship[] = [{ l: 0, y: 300, hp: 1 }, { l: 1, y: 250, hp: 2 }, { l: 2, y: 330, hp: 1 }, { l: 3, y: 270, hp: 3 }, { l: 0, y: 190, hp: 2 }, { l: 1, y: 120, hp: 1 }, { l: 2, y: 210, hp: 2 }, { l: 3, y: 130, hp: 1 }].map((s) => ({ ...s, out: GO + 0.12 + (410 - (s.y + 18 * GO)) / 620 }));
const ten = K(10, 0), five = K(5, 1), three = K(3, 3), jack = K(11, 2), six = K(6, 1), seven = K(7, 0), nine = K(9, 2), four = K(4, 1);
const A = {
  from: 20, secs: 4.6, at: [0.4, 1.35, 2.4, 2.72, 2.98, 3.9], score: (t: number) => 72 + SA.filter((s) => t >= s.out!).length * 6,
  draw: (e: Env) => {
    const t = e.t, a = t >= F1 + 0.22, b = t >= F2 + 0.2, lit = t >= GO, hands = lit ? [[ten], [], [jack], []] : [[ten, five], [three], a ? [jack, six] : [jack], b ? [seven] : []];
    const next = t < F1 ? [six, seven] : t < F2 ? [seven, nine] : [nine, four];
    const g = table(e, SA, hands, next, 15 + SA.filter((s) => t >= s.out!).length, []);
    if (t >= F1 && !a) fly(g, six, seg(t, F1, F1 + 0.22), place(2, 1, 2)); if (t >= F2 && !b) fly(g, seven, seg(t, F2, F2 + 0.2), place(3, 0, 1));
    flick(e, t, F1 - 0.16, F1 + 0.05, [X(2), TRAY]); flick(e, t, F2 - 0.16, F2 + 0.05, [X(3), TRAY]);
    // The front card of each hand lights in turn, a gold thread running through them.
    const front: [number, P][] = [[five, place(0, 1, 2)], [three, place(1, 0, 1)], [six, place(2, 1, 2)], [seven, place(3, 0, 1)]];
    if (b && t < GO + 0.4) { front.forEach(([n, p], i) => { const k = seg(t, F2 + 0.2 + i * 0.07, F2 + 0.34 + i * 0.07); if (k <= 0) return; const up = lit ? outCubic(seg(t, GO, GO + 0.4)) : 0; light(g, p[0], p[1] - up * 90, 62, "255,206,90", 0.75 * k * (1 - up)); card(g, n, p[0], p[1] - 5 * k - up * 90, CW + 5 * k, 0, 1 - up); if (!lit) block(g, p[0] - 28.5, p[1] - 5 - 40, 57, 80, 6, null, "#FFE28A", 3 * k); }); if (!lit) line(g, front.map(([, p]) => [p[0], p[1] - 5] as P).filter((_, i) => t > F2 + 0.27 + i * 0.07), "#FFD45E", 3, { glow: 16, a: 0.85, add: true }); }
    if (lit && t < GO + 1) { const q = t - GO, y = 410 - 620 * Math.max(0, q - 0.12), w = 1 - clamp((q - 0.6) / 0.35); if (y > -60) within(g, () => { g.globalCompositeOperation = "lighter"; const h = 26, gr = g.createLinearGradient(0, y - h * 1.7, 0, y + h * 3.4); gr.addColorStop(0, "rgba(255,207,90,0)"); gr.addColorStop(0.3, `rgba(255,255,255,${w})`); gr.addColorStop(0.42, `rgba(255,214,100,${0.75 * w})`); gr.addColorStop(1, "rgba(255,190,70,0)"); g.fillStyle = gr; g.fillRect(0, y - h * 1.7, 390, h * 5.1); for (let i = 0; i < 4; i++) { light(g, X(i), y, 60, "255,236,170", 0.6 * w); sparks(g, X(i), y + 10, (q * 3) % 0.4, { n: 7, speed: 200, life: 0.4, size: 2.4, colours: ["#FFE9A8"], seed: i + Math.floor(q * 8) }); } }); if (q < 0.25) for (let i = 0; i < 4; i++) light(g, X(i), 404, 90, "255,240,190", 1 - q / 0.25); }
  },
};

// ------------------------------------------------------------------------- B: split the pair
const SP = 0.95, B1 = 1.75, B2 = 2.7, eA = K(8, 0), eB = K(8, 1), ace = K(1, 2), ace2 = K(1, 1), two = K(2, 0), king = K(13, 3);
const SB: Ship[] = [{ l: 1, y: 270, hp: 2 }, { l: 1, y: 180, hp: 2 }, { l: 1, y: 90, hp: 1 }, { l: 2, y: 300, hp: 3 }, { l: 2, y: 200, hp: 1 }, { l: 2, y: 110, hp: 2 }, { l: 0, y: 130, hp: 1 }].map((s) => (s.l === 0 ? s : { ...s, out: (s.l === 1 ? B1 + 0.62 : B2 + 0.62) }));
const B = {
  from: 20, secs: 4.6, at: [0.45, 1.08, 1.5, 2.45, 2.95, 3.42], score: (t: number) => 58 + SB.filter((s) => s.out !== undefined && t >= s.out).length * 6,
  draw: (e: Env) => {
    const t = e.t, k = smooth(seg(t, SP, SP + 0.3)), land1 = t >= B1 + 0.2, tw = t >= B1 + 0.6, land2 = t >= B2 + 0.2, tw2 = t >= B2 + 0.6, split = t >= SP + 0.3;
    const h1 = tw ? [] : land1 ? [eA, three, king] : split ? [eA] : [], h2 = tw2 ? [] : land2 ? [eB, two, K(11, 1)] : split ? [eB] : [];
    // Each eight is dealt its two cards: three then king, two then jack.
    const mid1 = t >= B1 - 0.18 && !land1 ? [eA, three] : null, mid2 = t >= B2 - 0.18 && !land2 ? [eB, two] : null;
    const g = table(e, SB, [[four], mid1 ?? h1, mid2 ?? h2, [K(9, 3), K(5, 0)]], t < B1 - 0.4 ? [three, king] : t < B1 ? [king, two] : t < B2 - 0.4 ? [two, K(11, 1)] : t < B2 ? [K(11, 1), ace] : [ace, ace2], 12 + SB.filter((s) => s.out !== undefined && t >= s.out).length, [{ l: 1, t: B1 + 0.6, top: -40, n: 4 }, { l: 2, t: B2 + 0.6, top: -40, n: 4 }]);
    if (!split) { const a = place(1, 0, 2), b = place(1, 1, 2), to1 = place(1, 0, 1), to2 = place(2, 0, 1); if (k > 0) light(g, lerp(b[0], to2[0], k), TRAY, 70, "255,212,94", 0.7 * Math.sin(k * Math.PI)); card(g, eA, lerp(a[0], to1[0], k), lerp(a[1], to1[1], k), CW, -0.025); card(g, eB, lerp(b[0], to2[0], k), lerp(b[1], to2[1], k) - 26 * Math.sin(k * Math.PI), CW + 8 * Math.sin(k * Math.PI), 0.025 + 0.2 * Math.sin(k * Math.PI)); if (k <= 0) label(g, "16", X(1), 587); }
    if (t > SP - 0.3 && t < SP + 0.45) thumb(e.o, lerp(X(1) + 12, X(2), k), 52 + TRAY + 16, 1, { trail: [[X(1) + 12, 52 + TRAY + 16]], a: 1 - seg(t, SP + 0.33, SP + 0.45) });
    for (const [n, at, to] of [[three, B1 - 0.4, place(1, 1, 2)], [king, B1, place(1, 2, 3)], [two, B2 - 0.4, place(2, 1, 2)], [K(11, 1), B2, place(2, 2, 3)]] as [number, number, P][]) { if (t >= at && t < at + 0.2) fly(g, n, seg(t, at, at + 0.2), to); flick(e, t, at - 0.13, at + 0.05, to); }
    for (const [l, at] of [[1, B1 + 0.2], [2, B2 + 0.2]] as const) if (t > at && t < at + 0.4) { block(g, X(l) - 43, 456, 86, 142, 4, null, "#FFE28A", 3); light(g, X(l), TRAY, 80, "255,212,94", 0.5 + 0.2 * pulse(t, 0.2)); }
    if (t > SP + 0.28) ring(g, X(2), TRAY, t - SP - 0.28, { r: 60, colour: "#FFE28A", life: 0.35 });
    void outBack;
  },
};
function label(c: C, s: string, x: number, y: number) { within(c, () => { c.font = "900 25px Archivo, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.strokeStyle = "rgba(3,28,18,.75)"; c.lineWidth = 4; c.lineJoin = "round"; c.strokeText(s, x, y); c.fillStyle = "#ffd27a"; c.fillText(s, x, y); }); }

// ------------------------------------------------------------------------- C: up your sleeve
const PUT = 0.85, U1 = 1.75, PULL = 2.65, SL: P = [62, 660];
const SC: Ship[] = [{ l: 3, y: 300, hp: 3 }, { l: 3, y: 210, hp: 2 }, { l: 3, y: 120, hp: 2 }, { l: 0, y: 170, hp: 1 }, { l: 1, y: 90, hp: 2 }].map((s) => (s.l === 3 ? { ...s, out: PULL + 0.42 } : s));
const C_ = {
  from: 20, secs: 4.2, at: [0.4, 0.98, 1.6, 2.5, 2.78, 3.2], score: (t: number) => 81 + SC.filter((s) => s.out !== undefined && t >= s.out).length * 7,
  draw: (e: Env) => {
    const t = e.t, put = t >= PUT + 0.25, got = t >= U1 + 0.2, out = t >= PULL + 0.2, fired = t >= PULL + 0.4, q = K(12, 1);
    const g = table(e, SC, [[six], [ten, four], t >= U1 - 0.3 ? [nine, seven] : [nine], fired ? [] : out ? [ace, king] : got ? [king] : []], t < PUT ? [ace, seven] : t < U1 - 0.5 ? [seven, king] : t < U1 ? [king, two] : [two, q], 17 + SC.filter((s) => s.out !== undefined && t >= s.out).length, [{ l: 3, t: PULL + 0.4, top: -40, n: 4 }, { l: 0, t: PULL + 0.4, top: -40, n: 1 }, { l: 1, t: PULL + 0.4, top: -40, n: 1 }, { l: 2, t: PULL + 0.4, top: -40, n: 1 }]);
    // The cuff: dark cloth with a gold link, the card's corner showing over it.
    const k = t < PUT ? 0 : seg(t, PUT, PUT + 0.25), pull = seg(t, PULL, PULL + 0.2);
    const cardAt = (): [P, number, number] => (t < PUT + 0.25 ? [[lerp(DECK[0], SL[0], outCubic(k)), lerp(DECK[1], SL[1] + 4, outCubic(k))], lerp(60, 52, k), -0.16 * k] : [[lerp(SL[0], X(3), outCubic(pull)), lerp(SL[1] + 4, TRAY, outCubic(pull)) - 60 * Math.sin(pull * Math.PI)], 52, lerp(-0.16, 0.05, pull)]);
    const back = () => block(g, 14, 664, 96, 70, 10, "#0b0d12", "#2b3040", 1.5), cuff = () => { block(g, 10, 688, 104, 60, 8, "#12151d", "#39404f", 1.5); block(g, 10, 688, 104, 13, 5, "#f4f1e6"); disc(g, 96, 694.5, 4.4, "#8a5a10"); disc(g, 96, 694.5, 3.2, "#ffd45e"); };
    back(); if (t >= PUT && !out) { const [p, w, r] = cardAt(); const inside = k >= 0.7 && pull < 0.25; if (inside && put) light(g, SL[0], SL[1] - 20, 46, "255,212,94", 0.3 + 0.2 * pulse(t, 0.8)); card(g, ace, p[0], p[1], w, r); if (inside) cuff(); else { cuff(); card(g, ace, p[0], p[1], w, r); } } else cuff();
    if (t >= U1 - 0.5 && t < U1 - 0.3) fly(g, seven, seg(t, U1 - 0.5, U1 - 0.3), place(2, 1, 2)); 
    if (t >= U1 && !got) fly(g, king, seg(t, U1, U1 + 0.2), place(3, 0, 1));
    if (t > PUT - 0.12 && t < PUT + 0.3) { const u = smooth(seg(t, PUT - 0.05, PUT + 0.2)); thumb(e.o, lerp(DECK[0], SL[0], u), 52 + lerp(DECK[1] + 14, SL[1] + 14, u), 1, { trail: [[DECK[0], 52 + DECK[1] + 14]], a: 1 - seg(t, PUT + 0.2, PUT + 0.3) }); }
    flick(e, t, U1 - 0.13, U1 + 0.05, [X(3), TRAY]);
    if (t > PULL - 0.25 && t < PULL + 0.25) { const u = smooth(seg(t, PULL - 0.05, PULL + 0.18)); thumb(e.o, lerp(SL[0], X(3), u), 52 + lerp(SL[1], TRAY + 14, u), 1, { trail: [[SL[0], 52 + SL[1]]], a: 1 - seg(t, PULL + 0.18, PULL + 0.25) }); }
    if (out && !fired) light(g, X(3), TRAY, 90, "255,212,94", 0.8);
    void inQuad;
  },
};
export default { a: A, b: B, c: C_ } satisfies Scene;
