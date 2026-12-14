/* Mahjong (round 2): the phone-sized Turtle at Easy, Normal and Expert; free tiles lit, blocked tiles dimmed, clearer 3D edges. */
function layer(z, xs, ys) { const o = []; for (const y of ys) for (const x of xs) o.push({ x, y, z }); return o; }
/* The phone-sized Turtle (round 3): six columns, today's width, so the stack fills the felt edge to edge with tiles as
   big as today's. Eight rows on every level: a head and tail row three wide, a shell five wide (set half a tile in), a
   waist four wide at the middle with a wing tile out on each side at full width, the layers stepping in (4 → 3 → 2) to
   a single top tile. x, y in half-tile units (steps of 2; odd values sit half a tile over). */
function shell() {
  const o = [], rows = [[3, 5, 7], [1, 3, 5, 7, 9], [1, 3, 5, 7, 9], [2, 4, 6, 8], [2, 4, 6, 8], [1, 3, 5, 7, 9], [1, 3, 5, 7, 9], [3, 5, 7]];
  rows.forEach((xs, r) => xs.forEach((x) => o.push({ x, y: 2 * r, z: 0 })));
  o.push({ x: 0, y: 7, z: 0 }, { x: 10, y: 7, z: 0 });
  return o;
}
const span = (a, b, step = 2) => { const o = []; for (let v = a; v <= b; v += step) o.push(v); return o; };
const MJ_TURTLE = {
  // Easy, 56 tiles, four layers.
  easy: [...shell(), ...layer(1, [2, 4, 6, 8], span(4, 10)), ...layer(2, [3, 5, 7], [7]), ...layer(3, [5], [7])],
  // Normal, 72 tiles, five layers.
  normal: [...shell(), ...layer(1, [2, 4, 6, 8], span(2, 12)), ...layer(2, [3, 5, 7], [5, 7, 9]), ...layer(3, [4, 6], [7]), ...layer(4, [5], [7])],
  // Expert, 88 tiles, six layers.
  expert: [...shell(), ...layer(1, [2, 4, 6, 8], span(2, 12)), ...layer(2, [3, 5, 7], span(2, 12)), ...layer(3, [4, 6], [5, 7, 9]), ...layer(4, [5], [5, 7, 9]), ...layer(5, [5], [7])],
};
const MJ_NORMAL = MJ_TURTLE.normal;
const R3_NORMAL = { "375x667": 46, "390x844": 57 };
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function faces(n, seed) {
  const f = [];
  for (let i = 0; i < n / 2; i++) f.push(i % 34, i % 34);
  const r = rng(seed);
  for (let i = f.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [f[i], f[j]] = [f[j], f[i]]; }
  return f;
}
const covers = (a, b) => b.z === a.z + 1 && Math.abs(b.x - a.x) < 2 && Math.abs(b.y - a.y) < 2;
const side = (a, b, dx) => b.z === a.z && b.x === a.x + dx && Math.abs(b.y - a.y) < 2;
function isFree(t, live) {
  if (live.some((b) => covers(t, b))) return false;
  return !live.some((b) => side(t, b, -2)) || !live.some((b) => side(t, b, 2));
}
function mjTable(phone, o) {
  frame(phone, "Mahjong Solitaire", "中", o.score, o.time ?? 0.6);
  const R = { t: 26, l: 4, r: 4, b: 62 };
  const T = table(phone, R, { mat: true });
  plaques(T.t, 2, o.plaques);
  buttons(T.t, H - 52 - 58, [{ label: "↶ Undo" }, { label: "↺ Reset" }, { label: "⟳ Shuffle −5", gold: true }]);
  const slots = o.layout ?? MJ_NORMAL;
  const cols = Math.max(...slots.map((s) => s.x)) / 2 + 1, rows = Math.max(...slots.map((s) => s.y)) / 2 + 1;
  const layers = Math.max(...slots.map((s) => s.z));
  // The biggest face that fits: width (cols + depth + lifts) and height (rows + depth + lifts).
  const kx = cols + 6 / 56 + (layers * 5) / 56, ky = rows * (74 / 56) + 6 / 56 + (layers * 6) / 56;
  // Round 4, Normal only: fit the stack's real outline (each tile's body and depth, upper layers lifted up and left),
  // not a box that reserves every layer's lift on every side. The upper layers sit inside the shell, so the stack
  // grows to the felt's edges (2 px each side). Easy and Expert keep round 3's box fit.
  const tight = slots === MJ_NORMAL;
  const ex = slots.map((t) => ({ l: t.x / 2 - (t.z * 5) / 56, t: (t.y / 2) * (74 / 56) - (t.z * 6) / 56 }));
  const minL = Math.min(...ex.map((e) => e.l)), maxR = Math.max(...ex.map((e) => e.l + 62 / 56));
  const minT = Math.min(...ex.map((e) => e.t)), maxB = Math.max(...ex.map((e) => e.t + 80 / 56));
  const fit = tight ? Math.min((T.w - 4) / (maxR - minL), (T.h - 4) / (maxB - minT)) : Math.min((T.w - 8) / kx, (T.h - 6) / ky);
  const fw = Math.floor(Math.min(fit, o.maxFace ?? fit)), fh = (fw * 74) / 56;
  const lx = (fw * 5) / 56, ly = (fw * 6) / 56;
  const bw = fw * kx, bh = fw * ky;
  const ox = tight ? (T.w - (maxR - minL) * fw) / 2 - minL * fw : (T.w - bw) / 2 + layers * lx;
  const oy = tight ? (T.h - (maxB - minT) * fw) / 2 - minT * fw : (T.h - bh) / 2 + layers * ly;
  const F = faces(slots.length, o.seed ?? 9);
  (o.faceSet || []).forEach(([i, f]) => (F[i] = f));
  const live = slots.map((s, i) => ({ ...s, i, f: F[i] })).filter((s) => !(o.gone || []).includes(s.i) && (!o.keep || o.keep.includes(s.i)));
  const order = [...live].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);
  const at = {};
  for (const t of order) {
    const x = ox + (t.x / 2) * fw - t.z * lx, y = oy + (t.y / 2) * fh - t.z * ly;
    at[t.i] = { x, y };
    const free = isFree(t, live);
    tile(T.felt, t.f, x, y, fw, { layer: t.z, free: free && !o.dimAll && !o.noLight, dim: o.dimAll ? !(o.bright || []).includes(t.i) : !free, sel: (o.sel || []).includes(t.i), z: 10 + t.z * 100 + t.y * 6 + t.x });
  }
  const freeTiles = live.filter((t) => isFree(t, live));
  const freeFaces = {};
  freeTiles.forEach((t) => (freeFaces[t.f] = (freeFaces[t.f] || 0) + 1));
  const freePairs = Object.values(freeFaces).filter((n) => n >= 2).length;
  return { T, f: T.felt, fw, fh, at, live, freePairs };
}
const goneWhere = (L, f) => L.map((s, i) => (f(s) ? i : -1)).filter((i) => i >= 0);
const GONE_PLAY = goneWhere(MJ_NORMAL, (s) => s.z === 4 || (s.z === 3) || (s.z === 2 && s.y === 5 && (s.x === 3 || s.x === 7)) || (s.z === 0 && s.y === 0) || (s.z === 1 && s.y === 2 && (s.x === 2 || s.x === 8)));
const mjFrames = [
  { id: "today-play", tag: "Today", today: true, cap: `Today: tiles about ${TODAY.mj} px wide on the jade mat; the layers read mainly from shading.`,
    draw: (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/mahjong-${SIZE}-play2.png`; p.appendChild(i); } },
  { id: "new-play", tag: "New · play", cap: "", draw: (p) => {
      const L = mjTable(p, { score: 33, gone: GONE_PLAY, plaques: [["Pairs", "5/36"], ["Free pairs", "…"], ["Shuffles", "0"]] });
      p.querySelector(".plqrow .plq:nth-child(2) .plqv").textContent = String(L.freePairs);
      const cap = p.closest(".fig").querySelector(".cap");
      const d = Math.round((L.fw / TODAY.mj - 1) * 100);
      cap.textContent = `New, Normal: the phone-sized Turtle, 72 tiles: a stepped shell with a wing tile out at full width on each side and a single top tile (taken here). Tiles ${L.fw} px wide (round 3: ${R3_NORMAL[SIZE]} px; today about ${TODAY.mj} px, ${d >= 0 ? "+" : ""}${d} %): round 4 fits Normal to the stack's real outline, so it reaches the felt's edges, wings kept on in play. Free tiles lit, blocked tiles dimmed, thicker edges and a longer shadow per layer.`;
    } },
  { id: "level-easy-56", tag: "New · Easy", cap: "", draw: (p) => mjLevel(p, "easy", 56, "Easy: 56 tiles, the same eight-row Turtle, four layers high.") },
  { id: "level-expert-88", tag: "New · Expert", cap: "", draw: (p) => mjLevel(p, "expert", 88, "Expert: 88 tiles, the same eight-row Turtle stacked higher in the middle (six layers).") },
  { id: "new-play-selected", tag: "New · pair", cap: "A tile picked glows gold; the other free tiles keep their rim, so the match is easy to find.",
    draw: (p) => {
      const pre = mjTable(document.createElement("div"), { gone: GONE_PLAY, plaques: [] });
      const freeT = pre.live.filter((t) => isFree(t, pre.live));
      const a = freeT[0], b = freeT[3];
      const L = mjTable(p, { score: 33, gone: GONE_PLAY, sel: [a.i], faceSet: [[b.i, a.f]], plaques: [["Pairs", "5/36"], ["Free pairs", "…"], ["Shuffles", "0"]] });
      p.querySelector(".plqrow .plq:nth-child(2) .plqv").textContent = String(L.freePairs);
    } },
  { id: "win-1-last-pair-burst", tag: "Win · 1", cap: "Win: the last pair bursts into light where it lies on the mat; a small \"36 / 36\" on the felt.",
    draw: (p) => {
      const keep = [15, 16];
      const L = mjTable(p, { score: 170, keep, faceSet: [[15, 31], [16, 31]], sel: keep, time: 0.42, plaques: [["Pairs", "35/36"], ["Free pairs", "1"], ["Shuffles", "0"]] });
      const a = L.at[15], b = L.at[16];
      const cx = (a.x + b.x) / 2 + L.fw / 2, cy = (a.y + b.y) / 2 + L.fh / 2;
      burst(L.f, cx, cy, L.fw * 3.2);
      juice(L.f, cx - 24, cy + L.fh + 18, "36 / 36").style.zIndex = 900;
    } },
  { id: "win-2-run-banked", tag: "Win · banked", cap: "Then RUN BANKED, scoring unchanged: Pairs 150 + No shuffles 20 + Speed 30.",
    draw: (p) => {
      mjTable(p, { score: 194, keep: [], time: 0.42, plaques: [["Pairs", "36/36"], ["Free pairs", "0"], ["Shuffles", "0"]] });
      banked(p, [["Pairs", "150 / 150"], ["No shuffles", "20 / 20"], ["Speed", "24 / 30"]], 194, "All 36 pairs · 0:58");
    } },
  { id: "loss-1-stuck-missed-pair", tag: "Loss · 1", cap: "Loss: no free pair is left. The stuck tiles dim; one pair that was free together earlier is shown, linked by a dashed line.",
    draw: (p) => {
      const keep = [];
      MJ_NORMAL.forEach((s, i) => { if ((s.z === 0 && s.y >= 2 && s.y <= 12) || (s.z === 1 && s.y >= 6 && s.y <= 8)) keep.push(i); });
      const pre = mjTable(document.createElement("div"), { keep, plaques: [] });
      const fr = pre.live.filter((t) => isFree(t, pre.live)), blocked = pre.live.filter((t) => !isFree(t, pre.live));
      const faceSet = fr.map((t, n) => [t.i, n + 3]);
      blocked.forEach((t, n) => faceSet.push([t.i, 20 + (n % 12)]));
      const a = fr[fr.length - 1], b = blocked[0];
      faceSet.push([b.i, fr.length + 2]);
      const L = mjTable(p, { score: 131, keep, faceSet, dimAll: true, bright: [a.i, b.i], time: 0, plaques: [["Pairs", "28/36"], ["Free pairs", "0"], ["Shuffles", "0"]] });
      const pa = L.at[a.i], pb = L.at[b.i];
      const NS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "fx"); svg.setAttribute("width", L.T.w); svg.setAttribute("height", L.T.h); svg.style.zIndex = 900;
      const line = document.createElementNS(NS, "path");
      const x0 = pa.x + L.fw / 2, y0 = pa.y + L.fh / 2, x1 = pb.x + L.fw / 2, y1 = pb.y + L.fh / 2;
      line.setAttribute("d", `M${x0},${y0} Q${(x0 + x1) / 2},${Math.min(y0, y1) - 60} ${x1},${y1}`);
      line.setAttribute("fill", "none"); line.setAttribute("stroke", "#FFE7A6"); line.setAttribute("stroke-width", "2.5"); line.setAttribute("stroke-dasharray", "6 5");
      svg.appendChild(line);
      for (const [x, y] of [[x0, y0], [x1, y1]]) {
        const c = document.createElementNS(NS, "rect");
        c.setAttribute("x", x - L.fw / 2 - 3); c.setAttribute("y", y - L.fh / 2 - 3); c.setAttribute("width", L.fw + 6); c.setAttribute("height", L.fh + 6); c.setAttribute("rx", 8);
        c.setAttribute("fill", "none"); c.setAttribute("stroke", "#F2D27A"); c.setAttribute("stroke-width", "2.5");
        svg.appendChild(c);
      }
      L.f.appendChild(svg);
      juice(L.f, Math.max(8, Math.min(x0, x1) - 10), Math.min(y0, y1) - 96, "MISSED PAIR", "pill");
      juice(L.f, 10, L.T.h - 32, "NO FREE PAIRS", "pill red");
    } },
  { id: "loss-2-run-banked", tag: "Loss · banked", cap: "Then RUN BANKED: the pairs taken pay, No shuffles pays its share, Speed waits for a clear.",
    draw: (p) => {
      const keep = [];
      MJ_NORMAL.forEach((s, i) => { if ((s.z === 0 && s.y >= 2 && s.y <= 12) || (s.z === 1 && s.y >= 6 && s.y <= 8)) keep.push(i); });
      mjTable(p, { score: 131, keep, dimAll: true, time: 0, plaques: [["Pairs", "28/36"], ["Free pairs", "0"], ["Shuffles", "0"]] });
      banked(p, [["Pairs", "116 / 150"], ["No shuffles", "15 / 20"], ["Speed", "clear only"]], 131, "No free pairs · 28 of 36 taken");
    } },
];
/* A level's full deal, its caption giving the tile size against today's. */
function mjLevel(p, key, n, text) {
  const L = mjTable(p, { score: 0, time: 1, layout: MJ_TURTLE[key], seed: { easy: 15, normal: 9, expert: 8 }[key], plaques: [["Pairs", `0/${n / 2}`], ["Free pairs", "0"], ["Shuffles", "0"]] });
  p.querySelector(".plqrow .plq:nth-child(2) .plqv").textContent = String(L.freePairs);
  const d = Math.round((L.fw / TODAY.mj - 1) * 100);
  p.closest(".fig").querySelector(".cap").textContent = `${text} Tiles ${L.fw} px wide (${d >= 0 ? "+" : ""}${d} % on today).`;
}
/* Light bursting from a point: soft glow, rays and sparks (in the felt, over the tiles). */
function burst(f, cx, cy, r) {
  const g = el(f, "fx", { left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: "50%", zIndex: 800,
    background: "radial-gradient(circle, rgba(255,248,220,0.95) 0%, rgba(255,220,130,0.55) 22%, rgba(255,200,90,0.18) 50%, rgba(255,200,90,0) 70%)", mixBlendMode: "screen" });
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "fx"); svg.setAttribute("width", W); svg.setAttribute("height", H); svg.style.zIndex = 801;
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + 0.1, r0 = r * 0.35, r1 = r * (k % 2 ? 0.8 : 1.05);
    const ln = document.createElementNS(NS, "line");
    ln.setAttribute("x1", cx + Math.cos(a) * r0); ln.setAttribute("y1", cy + Math.sin(a) * r0);
    ln.setAttribute("x2", cx + Math.cos(a) * r1); ln.setAttribute("y2", cy + Math.sin(a) * r1);
    ln.setAttribute("stroke", "rgba(255,236,180,0.9)"); ln.setAttribute("stroke-width", k % 2 ? 2 : 3.5); ln.setAttribute("stroke-linecap", "round");
    svg.appendChild(ln);
  }
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4, d = r * (0.5 + ((k * 37) % 50) / 100);
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", cx + Math.cos(a) * d); c.setAttribute("cy", cy + Math.sin(a) * d); c.setAttribute("r", 1.5 + (k % 3));
    c.setAttribute("fill", "#FFF6DA");
    svg.appendChild(c);
  }
  f.appendChild(svg);
}
const mjNotes = `
<h2>What changes</h2>
<p>Round 3: the phone-sized Turtle is six columns, today's width, so it fills the felt edge to edge at every level with
tiles as big as today's. Eight rows at every level: a head and tail row three wide, a shell five wide (half a tile in from
each side), a four-wide waist with a wing tile out at full width on each side, and the layers stepping in (4, 3, 2) to a
single top tile. Easy 56 (four layers), Normal 72 (five) and Expert 88 (six) differ only in how high the middle is stacked.
On 375 × 667 the eight rows make the height bind, so the stack there is a little narrower than the felt.</p>
<p><span class="stamp">Needs a new mahjongRev</span>: a new layout means new places, new backwards-built deals and new proofs.</p>
<p>Scoring unchanged (Pairs 150, No shuffles 20, Speed 30). Display only: free tiles lit, blocked tiles dimmed, thicker
tile edges and a longer shadow per layer, the lit green mat on the wood rail, the burst and the stuck finish.</p>`;
gallery("Mahjong Solitaire", "Today's live screen beside the redesign: the phone-sized Turtle on a lit table at Easy, Normal and Expert, free tiles lit, blocked tiles dimmed, clearer 3D layers, then the in-world win and loss finishes before RUN BANKED.", mjFrames, mjNotes);
