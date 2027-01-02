/* Outpost prototype, 1 January 2027: the rules. Used by the page and by the made-up players (players.mjs).
   Same seed, level and actions give the same round. It uses decimals, so a real build needs its own whole-number sim. */
(function (root) {
  "use strict";
  const TPS = 30, DT = 1 / TPS;
  const W = 360, H = 470, WAVES = 6, CLOCK = 120;

  /* ---------- the towers: eight in the set, four or five in a round's shop ---------- */
  // what: the card's words. paths: what each upgrade buys, step 1 then step 2.
  const TOWERS = {
    bolt: { name: "Bolt", cost: 50, range: 84, every: 0.17, dmg: 5.8, air: true, what: "Fast shots, ground and air", pair: "Weak on armour",
      paths: [{ name: "Piercing", cost: [35, 45], buys: ["Shots go through armour", "Damage +50%"] },
              { name: "Triple", cost: [35, 45], buys: ["Fires 50% faster", "50% faster again"] }] },
    lance: { name: "Lance", cost: 80, range: 128, every: 1.5, dmg: 62, air: true, pierce: true, what: "One huge shot, breaks armour", pair: "Wasted on crowds",
      paths: [{ name: "Skewer", cost: [45, 60], buys: ["Shot hits all in its line", "Damage +50%"] },
              { name: "Heavy", cost: [45, 60], buys: ["Damage +80%", "Damage +80% again"] }] },
    mortar: { name: "Mortar", cost: 75, range: 112, every: 1.7, dmg: 36, blast: 33, what: "Blasts a whole group", pair: "Cannot hit flyers",
      paths: [{ name: "Cluster", cost: [40, 55], buys: ["Blast 50% wider", "Damage +60%"] },
              { name: "Skyburst", cost: [40, 55], buys: ["Hits flyers too, damage +30%", "Fires 50% faster"] }] },
    arc: { name: "Arc", cost: 75, range: 78, every: 1, dmg: 18, air: true, jumps: 3, reach: 44, what: "Jumps from one to the next", pair: "Double on chilled",
      paths: [{ name: "Long arc", cost: [40, 55], buys: ["Jumps to 4 more, reaches further", "Damage +60%"] },
              { name: "Overload", cost: [40, 55], buys: ["Stops each one for half a second", "Damage +60%"] }] },
    flame: { name: "Flame", cost: 60, range: 54, every: 0.25, dmg: 15, what: "Sets fire, armour is no help", pair: "Double on tar",
      paths: [{ name: "Blue flame", cost: [35, 50], buys: ["Burns 60% hotter", "60% hotter again"] },
              { name: "Wildfire", cost: [35, 50], buys: ["Fire spreads to those beside", "Burns 60% hotter"] }] },
    frost: { name: "Frost", cost: 45, range: 74, every: 0.5, dmg: 3, air: true, slow: 0.4, what: "Chills, slows all in reach", pair: "Arc hits chilled double",
      paths: [{ name: "Glacier", cost: [30, 40], buys: ["Slows by 55%, reaches further", "Slows by two thirds"] },
              { name: "Shatter", cost: [30, 40], buys: ["Chilled take 40% more from all", "Chilled take 80% more"] }] },
    tar: { name: "Tar", cost: 45, range: 92, every: 2.6, dmg: 0, slow: 0.3, blast: 30, stays: 3, what: "Tar on the road, slows", pair: "Flame burns tar double",
      paths: [{ name: "Deep tar", cost: [25, 40], buys: ["Wider, and slows by half", "Lasts twice as long"] },
              { name: "Acid", cost: [25, 40], buys: ["Melts armour off in the tar", "Tar also hurts: 14 a second"] }] },
    radar: { name: "Radar", cost: 40, range: 104, every: 0, dmg: 0, boost: 0.5, what: "Towers near fire 50% faster", pair: "Does not shoot",
      paths: [{ name: "Fire control", cost: [35, 40], buys: ["Towers near fire 90% faster", "Towers near fire 130% faster"] },
              { name: "Salvage", cost: [25, 30], buys: ["Kills in reach pay double", "Kills in reach pay three times"] }] },
  };
  const SET = Object.keys(TOWERS);

  /* ---------- the enemies ---------- */
  // weight: share of the score; hurts: what it takes off the base; hint: what the next-wave card says.
  const FOES = {
    foot: { name: "Troops", hp: 31, speed: 66, pay: 2.2, weight: 0.7, hurts: 1, hint: "Crowd: blast it" },
    bike: { name: "Bikes", hp: 26, speed: 118, pay: 3, weight: 1, hurts: 1, hint: "Fast: slow or stop them" },
    tank: { name: "Tanks", hp: 134, speed: 55, armour: 9, pay: 9, weight: 3, hurts: 3, hint: "Armour: small shots bounce off" },
    heli: { name: "Flyers", hp: 62, speed: 57, air: true, pay: 6, weight: 2, hurts: 2, hint: "Fly over the bridge" },
    shield: { name: "Shields", hp: 92, speed: 60, pay: 8, weight: 3, hurts: 2, hint: "Halve hits on all beside them" },
    medic: { name: "Medics", hp: 76, speed: 62, pay: 8, weight: 3, hurts: 2, hint: "Heal all beside them" },
  };
  const FOOT = 11; // how close "beside" starts to matter for drawing; the reach of shields and medics is BESIDE
  const BESIDE = 40;

  const LEVELS = {
    easy: { name: "Easy", shop: 4, coins: 150, wage: 55, pay: 0.8, first: 14, pause: 9, hold: 5, hp: 0.63, ramp: 0.2, pace: 1.1, budget: [7, 9, 11, 13, 14, 16], window: 3.4, kinds: ["foot", "bike", "tank"], second: 0, roads: 1, spots: 6, base: 50, keep: 130 },
    normal: { name: "Normal", shop: 5, coins: 140, wage: 55, pay: 0.7, first: 12, pause: 8.5, hold: 4.5, hp: 0.55, ramp: 0.2, pace: 1.12, budget: [9, 13, 15, 18, 20, 22], window: 3.4, kinds: ["foot", "bike", "tank", "heli"], second: 0.12, roads: 1, spots: 6, base: 50, keep: 130 },
    hard: { name: "Hard", shop: 5, coins: 130, wage: 50, pay: 0.55, first: 11, pause: 7, hold: 4, hp: 0.53, ramp: 0.21, pace: 1.13, budget: [10, 15, 17, 20, 23, 26], window: 3.8, kinds: ["foot", "bike", "tank", "heli", "shield"], second: 0.35, roads: 1, spots: 6, base: 50, keep: 120 },
    expert: { name: "Expert", shop: 5, coins: 135, wage: 50, pay: 0.5, first: 10, pause: 6, hold: 4, hp: 0.49, ramp: 0.21, pace: 1.14, budget: [11, 16, 19, 22, 26, 29], window: 4, kinds: ["foot", "bike", "tank", "heli", "shield", "medic"], second: 0.5, roads: 2, spots: 6, base: 50, keep: 110 },
  };

  /* ---------- the twists: one a round, shown before the start ---------- */
  const TWISTS = {
    interest: { name: "Savings", say: "Coins you have not spent grow by a quarter after each wave." },
    movers: { name: "Movers", say: "Sell any tower, any time, for all you paid." },
    rain: { name: "Rain", say: "Arc jumps to two more. Flame burns a third weaker." },
    sale: { name: "Sale", say: "{T} costs 40% less all round." },
    winch: { name: "Strong winch", say: "The bridge can stay up twice as long." },
    wind: { name: "Tailwind", say: "Enemies move 10% faster and pay half as much again." },
    gift: { name: "Old guard", say: "A {T} is already standing. It is yours." },
    bounty: { name: "Bounty", say: "{F} pay three times as much." },
    clear: { name: "Clear skies", say: "High ground sees twice as much further." },
    steel: { name: "Steel is short", say: "Each new tower costs 8 more than the last. Upgrades cost a third less." },
  };

  // One shared bridge is the easiest ground to hold and two bridges the hardest, so enemies are tougher or softer to match.
  const EVEN = { early: 1.28, middle: 0.95, late: 0.92 };

  /* ---------- dealing ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const within = (r, a, b) => a + (b - a) * r();
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  function shuffle(r, list) { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const hyp = Math.hypot;

  /** A smooth line through the points, as points 2 apart. */
  function smoothLine(pts) {
    const P = [pts[0], ...pts, pts[pts.length - 1]], raw = [];
    for (let i = 1; i < P.length - 2; i++) {
      const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
      for (let k = 0; k < 40; k++) {
        const t = k / 40, t2 = t * t, t3 = t2 * t;
        raw.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
      }
    }
    raw.push(pts[pts.length - 1]);
    const out = [raw[0].slice()]; let need = 2;
    for (let i = 1; i < raw.length; i++) {
      let [x0, y0] = raw[i - 1]; const [x1, y1] = raw[i]; let l = hyp(x1 - x0, y1 - y0);
      while (l >= need) { const t = need / l; x0 += (x1 - x0) * t; y0 += (y1 - y0) * t; out.push([x0, y0]); l -= need; need = 2; }
      need -= l;
    }
    return out;
  }

  function dealValley(r, need) {
    // Where the roads meet: before the river (one bridge), after it, or only at the base (two bridges). Chosen once, so no
    // kind of valley is dealt less for being harder to lay out.
    const meet = ["early", "early", "middle", "middle", "middle", "late", "late", "late"][Math.floor(r() * 8)], above = meet === "early";
    for (let tries = 0; tries < 4000; tries++) {
      const river = above ? within(r, 176, 204) : meet === "late" ? within(r, 146, 196) : within(r, 128, 160);
      const inL = [within(r, 46, 96), -18], inR = [within(r, 264, 314), -18];
      const side = r() < 0.5 ? 1 : -1, mid = W / 2;
      const roads = [[], []]; let join;
      const base = [mid + side * within(r, -6, 88), 424];
      if (above) {
        join = [mid + within(r, -46, 46), river - within(r, 62, 74)];
        const bx = join[0] + within(r, -10, 10);
        const tail = [[bx, river - 24], [bx, river + 26], [mid - side * within(r, 84, 116), river + within(r, 78, 96)], [mid + side * within(r, 40, 110), river + within(r, 146, 168)], base];
        roads[0] = [inL, [inL[0] + within(r, -14, 14), 46], join, ...tail];
        roads[1] = [inR, [inR[0] + within(r, -14, 14), 46], join, ...tail];
      } else if (meet === "late") {
        base[0] = mid + within(r, -26, 26); join = [base[0], 372];
        const bend = (k) => { const e = k < 0 ? 0 : W, q = (a, b) => (k < 0 ? within(r, a, b) : W - within(r, a, b)), flip = r() < 0.5, out = () => q(34, 52), inn = () => q(104, 132); return flip
          ? [[q(96, 126), -18], [out(), 58], [q(76, 92), river - 24], [q(76, 92), river + 26], [inn(), river + 76], [out(), river + 138], [q(104, 126), 366], [base[0], 404], base]
          : [[q(40, 70), -18], [inn(), 56], [q(68, 88), river - 24], [q(68, 88), river + 26], [out(), river + 84], [q(70, 110), river + 146], [q(112, 130), 372], [base[0], 404], base]; };
        roads[0] = bend(-1); roads[1] = bend(1);
      } else {
        join = [mid + within(r, -40, 40), river + within(r, 92, 112)];
        const lx = within(r, 62, 108), rx = within(r, 252, 298);
        const tail = [[mid - side * within(r, 60, 112), join[1] + within(r, 66, 84)], base];
        const wide = within(r, 0, 1);
        roads[0] = [inL, [lx + within(r, -18, 30) * wide, 50], [lx, river - 24], [lx, river + 26], join, ...tail];
        roads[1] = [inR, [rx + within(r, -30, 18) * wide, 50], [rx, river - 24], [rx, river + 26], join, ...tail];
      }
      const lines = roads.map(smoothLine);
      if (lines.some((l) => l.length < 245 || l.length > 350)) continue;
      if (lines.some((l) => l.some(([x, y]) => x < 24 || x > W - 24))) continue;
      // No part of a road may run back beside itself.
      if (lines.some((l) => { for (let i = 0; i < l.length; i += 8) for (let j = i + 45; j < l.length; j += 8) if (hyp(l[i][0] - l[j][0], l[i][1] - l[j][1]) < 52) return true; return false; })) continue;
      const gates = lines.map((l) => { const a = l.findIndex((p) => p[1] >= river - 21), b = l.findIndex((p) => p[1] >= river + 21); return { a: a * 2, b: b * 2, x: l[a][0], y: l[a][1] }; });
      if (gates.some((g) => g.a < 0 || g.b <= g.a || g.b - g.a > 74)) continue;
      const all = [...lines[0], ...lines[1]];
      const far = (x, y) => { let d = 1e9; for (let i = 0; i < all.length; i += 3) { const a = all[i][0] - x, b = all[i][1] - y; d = Math.min(d, a * a + b * b); } return Math.sqrt(d); };
      const cover = (x, y, l, R) => { let n = 0; for (let i = 0; i < l.length; i += 4) { const a = l[i][0] - x, b = l[i][1] - y; if (a * a + b * b < R * R) n += 8; } return n; };
      const cand = [];
      for (let y = 30; y < H - 34; y += 7) for (let x = 27; x <= W - 27; x += 7) {
        if (Math.abs(y - river) < 42 || hyp(x - base[0], y - base[1] - 4) < 66) continue;
        const d = far(x, y);
        if (d < 35 || d > 62) continue;
        const c = [cover(x, y, lines[0], 80), cover(x, y, lines[1], 80)];
        if (Math.max(c[0], c[1]) < 40) continue;
        cand.push({ x, y, d, c, gate: gates.map((g) => hyp(g.x - x, g.y - y)) });
      }
      if (meet === "late") { let close = false; for (let i = 0; i < lines[0].length && !close; i += 6) { const a = lines[0][i]; if (a[1] > 352) break; for (let j = 0; j < lines[1].length; j += 6) { const b = lines[1][j]; if (b[1] < 352 && hyp(a[0] - b[0], a[1] - b[1]) < 84) { close = true; break; } } } if (close) continue; }
      const spots = [];
      const bag = shuffle(r, cand);
      const take = (ok) => { const s = bag.find((q) => ok(q) && spots.every((p) => hyp(p.x - q.x, p.y - q.y) >= 56)); if (s) spots.push(s); return !!s; };
      // Each road needs someone to watch its own half and the queue at the bridge; the shared road needs three.
      if (!take((q) => q.gate[0] < 84 && q.y < river) || !take((q) => q.gate[1] < 84 && q.y < river)) continue;
      if (!take((q) => q.y > river && q.gate[0] < 100) || !take((q) => q.y > river && q.gate[1] < 100)) continue;
      const both = meet === "late" ? 48 : 90;
      if (!take((q) => q.c[0] > both && q.c[1] > both) || !take((q) => q.c[0] > both && q.c[1] > both)) continue;
      while (spots.length < need && take(() => true));
      if (spots.length < need) continue;
      const hills = shuffle(r, [...Array(need).keys()]).slice(0, r() < 0.5 ? 2 : 3);
      const order = spots.map((s, i) => ({ x: s.x, y: s.y, high: hills.includes(i), near: s.d })).sort((a, b) => a.y - b.y || a.x - b.x);
      return { meet, above, river, roads: lines, len: lines.map((l) => (l.length - 1) * 2), gates, join, base, spots: order };
    }
    throw new Error("no valley");
  }

  const GROUND_CROWD = ["mortar", "arc", "flame"], ARMOUR = ["lance", "flame"], SKY = ["bolt", "lance", "arc"], HELP = ["frost", "tar", "radar"];
  function dealShop(r, n, kinds) {
    for (;;) {
      const s = shuffle(r, SET).slice(0, n), has = (l) => s.filter((k) => l.includes(k)).length;
      if (!has(GROUND_CROWD) || !has(ARMOUR) || (kinds.includes("heli") && !has(SKY)) || !has(HELP) || has(HELP) > 2) continue;
      if (s.includes("tar") && !s.includes("flame") && !s.includes("mortar")) continue;
      return SET.filter((k) => s.includes(k));
    }
  }
  function dealWaves(r, L) {
    const waves = []; let last = "", side = r() < 0.5 ? 0 : 1, leads = [];
    // Each wave has a lead. Every kind leads once before any leads again, and no kind leads twice running.
    for (let w = 0; w < WAVES; w++) {
      const may = L.kinds.filter((k) => k !== last && !(w === 0 && k !== "foot" && k !== "bike") && !(w < 2 && (k === "shield" || k === "medic")) && !(w === WAVES - 1 && k === "medic"));
      const fresh = may.filter((k) => !leads.includes(k));
      const lead = pick(r, fresh.length ? fresh : may); leads.push(lead); last = lead;
      const others = L.kinds.filter((k) => k !== lead && !(w < 2 && (k === "shield" || k === "medic")) && !(w === 0 && k !== "foot" && k !== "bike"));
      let pts = L.budget[w]; const mix = {};
      const support = lead === "shield" || lead === "medic";
      const second = support ? pick(r, ["foot", "tank"].filter((k) => k !== lead)) : w > 0 && r() < L.second * 2 ? pick(r, others) : null;
      const share = support ? 0.55 : second ? 0.35 : 0;
      if (second) mix[second] = Math.max(1, Math.round((pts * share) / FOES[second].weight));
      if (second) pts -= mix[second] * FOES[second].weight;
      mix[lead] = (mix[lead] || 0) + Math.max(1, Math.round(pts / FOES[lead].weight));
      let list = []; for (const k of Object.keys(mix)) for (let i = 0; i < mix[k]; i++) list.push(k);
      list = shuffle(r, list);
      // A shield or a medic walks among the others, never first.
      if ((list[0] === "shield" || list[0] === "medic") && list.some((k) => k !== list[0])) { const j = list.findIndex((k) => k !== list[0]); [list[0], list[j]] = [list[j], list[0]]; }
      if (w > 0 && r() < 0.68) side = 1 - side;
      const gap = Math.min(0.62, L.window / Math.max(1, list.length - 1));
      waves.push({ lead, mix, roads: L.roads === 2 ? [0, 1] : [side], foes: list.map((k, i) => ({ k, at: i * gap, road: L.roads === 2 ? i % 2 : side, lane: [0, -7, 7, -3.5, 3.5][Math.floor(r() * 5)] })) });
    }
    return waves;
  }
  function deal(seed, level) {
    const L = LEVELS[level], r = rng((seed ^ 0x0a7b05) + level.length * 7919 + level.charCodeAt(0) * 104729);
    for (let i = 0; i < 6; i++) r();
    const valley = dealValley(r, L.spots), shop = dealShop(r, L.shop, L.kinds), waves = dealWaves(r, L);
    const ids = Object.keys(TWISTS).filter((t) => t !== "rain" || (shop.includes("arc") && shop.includes("flame")));
    const twist = { id: pick(r, ids) };
    if (twist.id === "sale") twist.tower = pick(r, shop.filter((k) => TOWERS[k].cost >= 50));
    if (twist.id === "gift") { twist.tower = pick(r, ["bolt", "lance", "mortar", "arc", "frost"]); twist.spot = Math.floor(r() * valley.spots.length); }
    if (twist.id === "bounty") twist.foe = pick(r, [...new Set(waves.slice(0, 5).map((w) => w.lead))]);
    const T = TWISTS[twist.id];
    twist.name = T.name;
    twist.say = T.say.replace("{T}", twist.tower ? TOWERS[twist.tower].name : "").replace("{F}", twist.foe ? FOES[twist.foe].name : "");
    return { seed, level, L, valley, shop, waves, twist, weight: waves.reduce((n, w) => n + w.foes.reduce((m, f) => m + FOES[f.k].weight, 0), 0) };
  }

  /* ---------- a round ---------- */
  function start(D) {
    const G = { D, tick: 0, phase: "plan", left: Math.round(D.L.first * TPS), wave: 0, coins: D.L.coins, hp: D.L.base, towers: D.valley.spots.map(() => null), foes: [], shells: [], tar: [],
      due: 0, fight: 0, winch: 0, up: false, lift: 0, stopped: 0, saved: 0, mark: 0, leaked: 0, built: 0, log: [], out: [], ev: null, earned: 0, spent: 0 };
    G.winch = holdTicks(G);
    if (D.twist.id === "gift") { G.towers[D.twist.spot] = { k: D.twist.tower, path: -1, tier: 0, cool: 0, ang: 1.57, paid: 0, fresh: 0, gift: true }; }
    fit(G);
    return G;
  }
  const holdTicks = (G) => Math.round(G.D.L.hold * (G.D.twist.id === "winch" ? 2 : 1) * TPS);
  const price = (G, k) => Math.round(TOWERS[k].cost * (G.D.twist.id === "sale" && G.D.twist.tower === k ? 0.6 : 1)) + (G.D.twist.id === "steel" ? 8 * G.built : 0);
  const upPrice = (G, t, path) => Math.round(TOWERS[t.k].paths[path].cost[t.tier] * (G.D.twist.id === "steel" ? 0.67 : 1) * (G.D.twist.id === "sale" && G.D.twist.tower === t.k ? 0.6 : 1));
  /** Sold in the pause it was bought in, a tower gives everything back; after that, 60%. */
  const worth = (G, t) => G.D.twist.id === "movers" ? t.paid : Math.floor(t.fresh + (t.paid - t.fresh) * 0.6);
  const goBonus = (G) => G.phase === "plan" ? Math.ceil(G.left / TPS) : 0;
  const highUp = (D) => (D.twist.id === "clear" ? 1.5 : 1.25);

  /** What a tower does now, with its upgrades, the ground it stands on and any radar near it. */
  function stats(D, spot, t) {
    const T = TOWERS[t.k], s = { k: t.k, range: T.range, every: T.every, dmg: T.dmg, air: !!T.air, pierce: !!T.pierce, blast: T.blast || 0, jumps: T.jumps || 0, reach: T.reach || 0, slow: T.slow || 0, stays: T.stays || 0, boost: T.boost || 0, hot: 1 };
    const a = t.path === 0 ? t.tier : 0, b = t.path === 1 ? t.tier : 0;
    switch (t.k) {
      case "bolt": if (a) s.pierce = true; if (a > 1) s.dmg *= 1.5; if (b) s.every /= b > 1 ? 2.25 : 1.5; break;
      case "lance": if (a) s.skewer = true; if (a > 1) s.dmg *= 1.5; if (b) s.dmg *= b > 1 ? 3.24 : 1.8; break;
      case "mortar": if (a) s.blast *= 1.5; if (a > 1) s.dmg *= 1.6; if (b) { s.air = true; s.dmg *= 1.3; } if (b > 1) s.every /= 1.5; break;
      case "arc": if (a) { s.jumps += 4; s.reach = 62; } if (b) s.stun = 0.5; if (t.tier > 1) s.dmg *= 1.6; if (D.twist.id === "rain") s.jumps += 2; break;
      case "flame": if (a) s.dmg *= a > 1 ? 2.56 : 1.6; if (b) s.wild = true; if (b > 1) s.dmg *= 1.6; if (D.twist.id === "rain") s.dmg *= 0.67; break;
      case "frost": if (a) { s.slow = a > 1 ? 0.67 : 0.55; s.range *= 1.2; } if (b) s.brittle = b > 1 ? 0.8 : 0.4; break;
      case "tar": if (a) { s.slow = 0.5; s.blast *= 1.4; } if (a > 1) s.stays *= 2; if (b) s.acid = true; if (b > 1) s.dmg = 14; break;
      case "radar": if (a) s.boost = a > 1 ? 1.3 : 0.9; if (b) s.salvage = b > 1 ? 2 : 1; break;
    }
    if (spot.high) s.range *= highUp(D);
    return s;
  }
  function fit(G) {
    const D = G.D, sp = D.valley.spots;
    G.st = G.towers.map((t, i) => (t ? stats(D, sp[i], t) : null));
    G.st.forEach((s, i) => { if (!s) return; let b = 0; G.st.forEach((q, j) => { if (q && q.boost && j !== i && hyp(sp[i].x - sp[j].x, sp[i].y - sp[j].y) <= q.range) b = Math.max(b, q.boost); }); s.fast = b; if (b && s.every) s.every /= 1 + b; s.dps = 0; });
  }

  function act(G, a) {
    if (G.phase === "over") return false;
    const t = a.spot != null ? G.towers[a.spot] : null;
    let ok = false;
    if (a.do === "build" && a.spot >= 0 && a.spot < G.towers.length && !t && G.D.shop.includes(a.k) && G.coins >= price(G, a.k)) {
      const p = price(G, a.k); G.coins -= p; G.spent += p; G.built++;
      G.towers[a.spot] = { k: a.k, path: -1, tier: 0, cool: 0, ang: 1.57, paid: p, fresh: p }; ok = true;
      say(G, { e: "build", spot: a.spot });
    } else if (a.do === "up" && t && t.tier < 2 && (t.path < 0 || t.path === a.path) && (a.path === 0 || a.path === 1) && G.coins >= upPrice(G, t, a.path)) {
      const p = upPrice(G, t, a.path); G.coins -= p; G.spent += p; t.path = a.path; t.tier++; t.paid += p; t.fresh += p; ok = true;
      say(G, { e: "up", spot: a.spot });
    } else if (a.do === "sell" && t) {
      const v = worth(G, t); if (t.fresh && t.fresh === t.paid && !t.gift) G.built--; G.coins += v; G.spent -= v; G.towers[a.spot] = null; ok = true;
      say(G, { e: "sell", spot: a.spot, v });
    } else if (a.do === "go" && G.phase === "plan") {
      const b = goBonus(G); G.coins += b; G.earned += b; G.early = G.left / TPS; march(G); ok = true;
    } else if (a.do === "bridge" && G.phase === "fight" && a.up !== G.up && (!a.up || G.winch > 4)) { G.up = a.up; if (a.up) slideBack(G); ok = true; say(G, { e: a.up ? "raise" : "drop" }); }
    if (ok) { if (a.spot != null) fit(G); G.log.push([G.tick, a]); }
    return ok;
  }
  const say = (G, e) => { if (G.ev) G.ev.push(e); };
  function march(G) { G.phase = "fight"; G.fight = 0; G.due = 0; G.winch = holdTicks(G); G.up = false; G.lift = 0; G.mark = G.hp; for (const t of G.towers) if (t) t.fresh = 0; say(G, { e: "march" }); }
  function slideBack(G) { for (const f of G.foes) if (!f.air) { const g = G.D.valley.gates[f.road]; if (f.s > g.a && f.s < (g.a + g.b) / 2) f.s = g.a - 1; } }

  function spawn(G, q) {
    const F = FOES[q.k], D = G.D, L = D.L, hp = F.hp * L.hp * EVEN[D.valley.meet] * (1 + L.ramp * G.wave);
    const v = D.valley, len = F.air ? 0 : v.len[q.road];
    const f = { k: q.k, road: q.road, lane: q.lane, s: 0, hp, max: hp, air: !!F.air, armour: F.armour || 0, chill: 0, slow: 0, brittle: 0, burn: 0, hot: 0, wild: false, stun: 0, calm: 0, tar: 0, tarSlow: 0, acid: 0, held: false, cover: false, heal: 0, x: 0, y: 0, dx: 0, dy: 1, hit: 0, id: G.seq = (G.seq || 0) + 1 };
    f.v = F.speed * L.pace * (D.twist.id === "wind" ? 1.1 : 1) * (F.air ? 1 : len / 570);
    place(G, f); G.foes.push(f);
  }
  function place(G, f) {
    const v = G.D.valley, l = v.roads[f.road];
    if (f.air) {
      const a = l[0], b = v.base, d = hyp(b[0] - a[0], b[1] - a[1]), t = f.s / d; f.len = d;
      const bow = Math.sin(Math.min(1, t) * Math.PI) * (f.road ? -34 : 34);
      f.x = a[0] + (b[0] - a[0]) * t + bow + f.lane; f.y = a[1] + (b[1] - a[1]) * t; f.dx = (b[0] - a[0]) / d; f.dy = (b[1] - a[1]) / d; return;
    }
    f.len = v.len[f.road];
    const i = Math.min(l.length - 2, Math.max(0, Math.floor(f.s / 2))), a = l[i], b = l[i + 1], t = f.s / 2 - i;
    const dx = (b[0] - a[0]) / 2, dy = (b[1] - a[1]) / 2;
    f.x = a[0] + (b[0] - a[0]) * t - dy * f.lane; f.y = a[1] + (b[1] - a[1]) * t + dx * f.lane; f.dx = dx; f.dy = dy;
  }

  function hurt(G, f, d, o) {
    if (f.hp <= 0) return;
    o = o || {};
    if (!o.burn && f.armour && !o.pierce && f.acid <= 0) d = Math.max(d * 0.1, d - f.armour * (1 + G.D.L.ramp * G.wave * 0.5));
    if (f.cover && !o.burn) d *= 0.5;
    if (f.brittle > 0 && f.chill > 0) d *= 1 + f.brittle;
    f.hp -= d; f.hit = 3;
    if (f.hp <= 0) fell(G, f);
  }
  function fell(G, f) {
    const F = FOES[f.k], D = G.D; G.stopped += F.weight; G.deep = (G.deep || 0) + F.weight * Math.min(1, f.s / f.len); if (G.tally) G.tally[f.k] = (G.tally[f.k] || 0) + 1;
    let pay = 0;
    if (G.wave < WAVES - 1) { // the last wave pays nothing, so coins left are coins held back
      let m = D.L.pay; if (D.twist.id === "wind") m *= 1.5; if (D.twist.id === "bounty" && D.twist.foe === f.k) m *= 3;
      let extra = 0; G.st.forEach((s, i) => { if (s && s.salvage && hyp(D.valley.spots[i].x - f.x, D.valley.spots[i].y - f.y) <= s.range) extra = Math.max(extra, s.salvage); });
      pay = F.pay * m * (1 + extra); G.purse = (G.purse || 0) + pay; const whole = Math.floor(G.purse); G.purse -= whole; G.coins += whole; G.earned += whole; pay = whole;
    }
    say(G, { e: "fell", k: f.k, x: f.x, y: f.y, pay });
  }

  function step(G) {
    if (G.phase === "over") return;
    if (++G.tick >= CLOCK * TPS) { G.timeUp = true; return over(G); } // two minutes is the whole round; whoever is still on the road was not stopped
    if (G.phase === "plan") { G.early = 0; if (--G.left <= 0) march(G); return; }
    const D = G.D, v = D.valley, wave = D.waves[G.wave];
    G.fight++;
    while (G.due < wave.foes.length && wave.foes[G.due].at * TPS <= G.fight) spawn(G, wave.foes[G.due++]);
    // the bridge
    if (G.up) { if (--G.winch <= 0) { G.up = false; say(G, { e: "drop" }); } }
    G.lift += ((G.up ? 1 : 0) - G.lift) * 0.35;
    // who stands beside a shield or a medic
    if (G.fight % 3 === 0) {
      const sh = G.foes.filter((f) => f.k === "shield"), md = G.foes.filter((f) => f.k === "medic");
      for (const f of G.foes) {
        f.cover = sh.some((q) => q !== f && !f.air && hyp(q.x - f.x, q.y - f.y) < BESIDE);
        f.heal = md.some((q) => q !== f && !f.air && hyp(q.x - f.x, q.y - f.y) < BESIDE) ? 13 * (1 + D.L.ramp * G.wave) : 0;
      }
    }
    // tar on the road
    for (const p of G.tar) p.life -= DT;
    if (G.tar.length && G.tar[0].life <= 0) G.tar.shift();
    for (const p of G.tar) for (const f of G.foes) if (!f.air && hyp(p.x - f.x, p.y - f.y) < p.r) { f.tar = 1.2; f.tarSlow = p.slow; if (p.acid) f.acid = 1.2; if (p.dmg) hurt(G, f, p.dmg * DT, { burn: true }); }
    // walk
    const ahead = [0, 0];
    G.foes.sort((a, b) => b.s - a.s);
    for (const f of G.foes) {
      if (f.hp <= 0) continue;
      if (f.burn > 0) { f.burn -= DT; hurt(G, f, f.hot * (f.tar > 0 ? 2 : 1) * DT, { burn: true }); if (f.hp <= 0) continue; }
      if (f.heal && f.hp < f.max) f.hp = Math.min(f.max, f.hp + f.heal * DT);
      let slow = 0;
      if (f.chill > 0) { f.chill -= DT; slow = f.slow; }
      if (f.tar > 0) { f.tar -= DT; slow = Math.max(slow, f.tarSlow); }
      if (f.acid > 0) f.acid -= DT;
      if (f.calm > 0) f.calm -= DT;
      if (f.hit > 0) f.hit--;
      let go = f.v * (1 - slow) * DT;
      if (f.stun > 0) { f.stun -= DT; go = 0; }
      f.held = false;
      if (!f.air) {
        const g = v.gates[f.road];
        if (G.up && f.s <= g.a) { const room = g.a - Math.floor(ahead[f.road] / 2) * 8; if (f.s + go > room) { go = Math.max(0, room - f.s); } if (f.s + go > g.a - 46) { ahead[f.road]++; } if (go < 0.01) f.held = true; }
      }
      f.s += go; place(G, f);
      if (f.s >= f.len - (f.air ? 8 : 26)) { f.hp = 0; f.in = true; const h = FOES[f.k].hurts; G.hp = Math.max(0, G.hp - h); G.leaked++; if (G.leaks) G.leaks[f.k] = (G.leaks[f.k] || 0) + 1; say(G, { e: "leak", x: f.x, y: f.y, h }); }
    }
    // shells in the air
    for (const q of G.shells) {
      if (--q.t > 0) continue;
      if (q.tar) G.tar.push({ x: q.x, y: q.y, r: q.blast, life: q.stays, slow: q.slow, acid: q.acid, dmg: q.dmg });
      else for (const f of G.foes) if (f.hp > 0 && (!f.air || q.air) && hyp(f.x - q.x, f.y - q.y) < q.blast + 5) { hurt(G, f, q.dmg); }
      say(G, { e: q.tar ? "splat" : "boom", x: q.x, y: q.y, r: q.blast });
    }
    G.shells = G.shells.filter((q) => q.t > 0);
    if (G.tar.length > 1) G.tar.sort((a, b) => a.life - b.life);
    // the towers
    for (let i = 0; i < G.towers.length; i++) { const t = G.towers[i]; if (t && G.st[i].every) shoot(G, t, G.st[i], v.spots[i], i); }
    // spreading fire
    if (G.fight % 8 === 0) for (const a of G.foes) if (a.wild && a.burn > 0 && a.hp > 0) for (const b of G.foes) if (b !== a && !b.air && b.hp > 0 && b.burn <= 0 && hyp(a.x - b.x, a.y - b.y) < 26) { b.burn = 2; b.hot = Math.max(a.hot * 0.8, 1); b.wild = true; }
    if (G.foes.some((f) => f.hp <= 0)) G.foes = G.foes.filter((f) => f.hp > 0);
    if (G.hp <= 0) return over(G);
    if (G.due >= wave.foes.length && !G.foes.length) {
      const clean = G.hp === G.mark;
      if (clean && G.early) G.saved += G.early;
      G.out.push({ clean, early: G.early || 0, lost: G.mark - G.hp, secs: G.fight / TPS }); G.early = 0;
      G.shells = []; G.tar = []; G.up = false; G.lift = 0;
      if (G.wave === WAVES - 1) return over(G);
      G.coins += D.L.wage; G.earned += D.L.wage;
      G.wave++; G.phase = "plan"; G.left = Math.round(D.L.pause * TPS);
      if (D.twist.id === "interest") { const add = Math.floor(G.coins / 4); G.coins += add; G.earned += add; if (add) say(G, { e: "interest", add }); }
      say(G, { e: "clear", clean, early: G.out[G.out.length - 1].early });
    }
  }
  function over(G) { G.phase = "over"; G.fell = G.hp <= 0; say(G, { e: "over", fell: G.fell }); }

  const see = (f, s, p) => f.hp > 0 && (!f.air || s.air) && f.y > -4 && hyp(f.x - p.x, f.y - p.y) <= s.range;
  const togo = (f) => (f.len - f.s) / f.v;
  function shoot(G, t, s, p, i) {
    if (t.cool > 0) { t.cool -= DT; if (t.cool > 0) return; }
    const list = G.foes.filter((f) => see(f, s, p));
    if (!list.length) { t.cool = 0; return; }
    let m = list[0];
    if (t.k === "lance") { for (const f of list) if (f.hp > m.hp) m = f; }
    else if (t.k === "mortar" || t.k === "tar") { let best = -1; for (const f of list) { let n = 0; for (const q of G.foes) if ((!q.air || s.air) && hyp(q.x - f.x, q.y - f.y) < s.blast) n += Math.min(q.hp, s.dmg || 30); if (t.k === "tar" && f.tar > 0) n *= 0.3; if (n > best + 0.01) { best = n; m = f; } } }
    else if (t.k === "flame") { let best = -1; for (const f of list) { const n = (f.burn > 0.6 ? 0 : 2) + (f.tar > 0 ? 1 : 0) + 1 / (1 + togo(f)); if (n > best) { best = n; m = f; } } }
    else for (const f of list) if (togo(f) < togo(m)) m = f;
    t.ang = Math.atan2(m.y - p.y, m.x - p.x); t.cool += s.every; if (t.cool < 0) t.cool = s.every;
    switch (t.k) {
      case "bolt": say(G, { e: "bolt", i, x: m.x, y: m.y, p: s.pierce }); hurt(G, m, s.dmg, s); break;
      case "lance":
        if (s.skewer) {
          const dx = Math.cos(t.ang), dy = Math.sin(t.ang);
          for (const f of G.foes) { if (f.hp <= 0) continue; const ax = f.x - p.x, ay = f.y - p.y, on = ax * dx + ay * dy; if (on > 0 && on < s.range * 1.15 && Math.abs(ax * dy - ay * dx) < 13) hurt(G, f, s.dmg, s); }
          say(G, { e: "lance", i, x: p.x + dx * s.range * 1.15, y: p.y + dy * s.range * 1.15 });
        } else { say(G, { e: "lance", i, x: m.x, y: m.y }); hurt(G, m, s.dmg, s); }
        break;
      case "mortar": case "tar": {
        const T = t.k === "tar" ? 0.45 : 0.55; // aimed a little short of where a fast one will be
        const f2 = { ...m, s: m.s + (m.held || m.stun > 0 ? 0 : m.v * (1 - (m.chill > 0 ? m.slow : 0)) * T * 0.7) }; place(G, f2);
        G.shells.push({ tar: t.k === "tar", x: f2.x, y: f2.y, t: Math.round(T * TPS), T: Math.round(T * TPS), i, blast: s.blast, dmg: s.dmg, air: s.air, slow: s.slow, stays: s.stays, acid: s.acid });
        say(G, { e: t.k === "tar" ? "lob" : "thump", i }); break;
      }
      case "arc": {
        const hitList = [m]; let at = m, d = s.dmg; const pts = [[p.x, p.y]];
        for (let n = 0; n <= s.jumps; n++) {
          pts.push([at.x, at.y]); const x2 = at.chill > 0;
          hurt(G, at, d * (x2 ? 2 : 1), s); if (s.stun && at.calm <= 0) { at.stun = s.stun; at.calm = 2; }
          let next = null, near = s.reach; for (const f of G.foes) if (f.hp > 0 && !hitList.includes(f)) { const q = hyp(f.x - at.x, f.y - at.y); if (q < near) { near = q; next = f; } }
          if (!next) break; hitList.push(next); at = next; d *= 0.9;
        }
        say(G, { e: "arc", i, pts, cold: m.chill > 0 }); break;
      }
      case "flame": {
        const dx = Math.cos(t.ang), dy = Math.sin(t.ang);
        for (const f of list) { const ax = f.x - p.x, ay = f.y - p.y, d = hyp(ax, ay) || 1; if ((ax * dx + ay * dy) / d > 0.8) { f.burn = 2; f.hot = Math.max(f.burn > 0 ? f.hot : 0, s.dmg); f.wild = f.wild || !!s.wild; } }
        say(G, { e: "flame", i, r: s.range, a: t.ang, blue: t.path === 0 }); break;
      }
      case "frost": for (const f of list) { f.chill = 0.7; f.slow = Math.max(s.slow, f.chill > 0 ? Math.min(f.slow, 0.67) : 0); f.brittle = Math.max(f.brittle, s.brittle || 0); hurt(G, f, s.dmg); } say(G, { e: "frost", i, r: s.range }); break;
    }
  }

  /* ---------- the score: 200 in all ---------- */
  const PARTS = { base: 100, stopped: 60, coins: 20, early: 20 };
  /** Full points for early sends: half of all the pauses after the first, pressed away. */
  const earlyFull = (D) => ((WAVES - 1) * D.L.pause) * 0.5;
  function score(G) {
    const D = G.D, one = (x) => Math.max(0, Math.min(1, x));
    const p = { base: PARTS.base * G.hp / D.L.base, stopped: PARTS.stopped * G.stopped / D.weight, coins: G.hp > 0 && G.phase === "over" ? PARTS.coins * one(G.coins / D.L.keep) : 0, early: PARTS.early * one(G.saved / earlyFull(D)) };
    for (const k in p) p[k] = Math.round(p[k]);
    p.total = p.base + p.stopped + p.coins + p.early;
    return p;
  }
  function copy(G) {
    const C = { ...G, ev: null, log: [], out: G.out.slice(), towers: G.towers.map((t) => t && { ...t }), foes: G.foes.map((f) => ({ ...f })), shells: G.shells.map((q) => ({ ...q })), tar: G.tar.map((q) => ({ ...q })), st: G.st.slice(), tally: null, leaks: null };
    return C;
  }
  function replay(seed, level, log) {
    const G = start(deal(seed, level)); let i = 0;
    while (G.phase !== "over" && G.tick < 9000) { while (i < log.length && log[i][0] === G.tick) act(G, log[i++][1]); if (G.phase !== "over") step(G); }
    return G;
  }

  root.OP = { TPS, CLOCK, W, H, WAVES, TOWERS, SET, FOES, LEVELS, TWISTS, PARTS, BESIDE, deal, start, act, step, score, copy, replay, price, upPrice, worth, goBonus, stats, rng, holdTicks, earlyFull, highUp };
  if (typeof module !== "undefined") module.exports = root.OP;
})(typeof window !== "undefined" ? window : globalThis);
