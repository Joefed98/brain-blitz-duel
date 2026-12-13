// title: Exact: round 2
// round-2/exact.html?s=easy|normal|hard|expert|win|loss
// Round 2 starts from today's game: the lit target and the brass tiles stay, and the tiles stay at today's size or
// larger. A made number becomes an ordinary brass tile in its pair's place (no "made" box), a used tile leaves the grid
// (no empty socket: the tiles re-centre), and the chain of steps is one small row of pills under the tiles. A step names
// its numbers once: a made tile carries its step's badge, and a later step uses the badge ("① − ②") rather than
// repeating the number. The par dots after the pills show how many steps par allows.
document.head.append(h("style", {}, `
.ex-target { position: relative; margin: 0 auto; border-radius: 14px; padding: 5px;
  background: linear-gradient(170deg, #f3dc9e, #c99c4a 40%, #8d6526 72%, #e1bf78); box-shadow: 0 6px 18px #0008; }
.ex-target .glass { border-radius: 10px; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: radial-gradient(90% 120% at 50% 30%, #123826, #06140d 70%); box-shadow: inset 0 2px 8px #000c; }
.ex-target small { font-size: 13px; line-height: 15px; font-weight: 700; color: #9fe8bd; }
.ex-target b { font-weight: 800; font-stretch: 120%; color: #d6ffe5; text-shadow: 0 0 14px #3ddc84, 0 0 32px #3ddc8466; }
.ex-target.gold { box-shadow: 0 0 0 2px #f5dc9c, 0 0 30px #e2c07a99, 0 6px 18px #0008; }
.ex-target.gold .glass { background: radial-gradient(90% 120% at 50% 30%, #3c2e10, #140e04 70%); }
.ex-target.gold small { color: #f5dc9c; }
.ex-target.gold b { color: #fff3cf; text-shadow: 0 0 14px #e2c07a, 0 0 36px #e2c07a88; }
.ex-tiles { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
.ex-tile { border-radius: 12px; display: grid; place-items: center; font-weight: 800; font-stretch: 115%; color: #2b1d06; position: relative;
  background: linear-gradient(172deg, #fbe7ad 0%, #e3bd69 40%, #c1913f 72%, #edd08b 100%);
  box-shadow: inset 0 1px 0 #fff6d6, inset 0 -3px 0 #8f6626, 0 4px 0 #5e4217, 0 6px 12px #0007; }
.ex-tile .badge { position: absolute; top: -7px; left: -7px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center;
  font-size: 12px; font-weight: 800; background: #0b1430; color: var(--jz-gold); box-shadow: 0 0 0 2px var(--jz-gold); font-stretch: 100%; }
.ex-tile .opb { position: absolute; top: -9px; right: -9px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center;
  font-size: 17px; font-weight: 900; background: var(--jz-cyan); color: #04060c; font-stretch: 100%; }
.ex-tile.sel { outline: 3px solid var(--jz-cyan); outline-offset: 2px; }
.ex-tile.dim { filter: saturate(0.4) brightness(0.62); }
.ex-tile.near { outline: 3px solid var(--jz-loss); outline-offset: 2px; }
.ex-tile .tag { position: absolute; bottom: -22px; left: 50%; transform: translateX(-50%); font-size: 12px; line-height: 14px; font-weight: 800; color: #ffb3bd; white-space: nowrap; font-stretch: 100%; }
.ex-chain { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 6px 8px; }
.ex-pill { height: 34px; border-radius: 17px; padding: 0 12px 0 4px; display: inline-flex; align-items: center; gap: 7px; white-space: nowrap;
  background: color-mix(in srgb, #04060c 55%, transparent); font-size: 15px; font-weight: 700; color: var(--jz-text); }
.ex-pill .n { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 800; background: #0b1430; color: var(--jz-gold); box-shadow: inset 0 0 0 2px var(--jz-gold); }
.ex-pill .op { color: var(--jz-cyan); font-weight: 900; }
.ex-pill .ref { color: var(--jz-gold); font-weight: 800; }
.ex-pill.lit { background: linear-gradient(90deg, #6a5016, #3a2c0c); box-shadow: inset 0 0 0 2px var(--jz-gold), 0 0 14px #e2c07a66; }
.ex-pill.lit .n { background: var(--jz-gold); color: var(--jz-on-gold); box-shadow: none; }
.ex-pill.lit .op { color: #fff3cf; }
.ex-pill.route { background: color-mix(in srgb, #082636 80%, transparent); box-shadow: inset 0 0 0 1.5px #22e4ff99; }
.ex-pill.route .n { color: var(--jz-cyan); box-shadow: inset 0 0 0 2px var(--jz-cyan); }
.ex-pill.route .ref { color: var(--jz-cyan); }
.ex-dot { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 800; color: #c9d4ea; border: 2px dotted #9fb0d2; }
.ex-cap { font-size: 13px; line-height: 16px; font-weight: 700; color: #c3cde4; text-align: center; white-space: nowrap; }
`));

const CIRC = ["", "①", "②", "③", "④", "⑤"];
const DEALS = {
  easy: { target: 82, nums: [2, 8, 75, 3, 10, 5], par: 2, sub: null,
    route: [[2, "+", 75], [5, "+", "①"]] },
  normal: { target: 438, nums: [50, 6, 3, 9, 2, 7], par: 3, sub: null,
    route: [[50, "×", 9], [6, "×", 2], ["①", "−", "②"]] },
  hard: { target: 528, nums: [10, 7, 10, 4, 25, 2], par: 4, sub: "Target 1 of 2",
    route: [[10, "×", 7], [10, "−", 2], ["①", "−", 4], ["②", "×", "③"]] },
  expert: { target: 317, nums: [9, 3, 8, 3, 1, 2], par: 5, sub: "Target 3 of 3",
    route: [[9, "−", 1], [3, "+", 2], ["①", "×", 8], ["②", "×", "③"], ["④", "−", 3]] },
};
// what each state shows: the steps you've made (their operands as numbers or step badges), then the live tile and sign
const PLAN = {
  easy: { lvl: "easy", steps: 1, live: ["①", "+"] },
  normal: { lvl: "normal", steps: 1, live: [6, "×"] },
  hard: { lvl: "hard", steps: 2, live: ["①", "−"] },
  expert: { lvl: "expert", steps: 3, live: ["②", "×"] },
  win: { lvl: "normal", steps: 3 },
  loss: { lvl: "normal", steps: 3, alt: [[50, "×", 9], ["①", "−", 7], ["②", "−", 3]] },
};
const OPS = { "+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b };

// play the steps on the tiles: a used pair leaves one tile, which takes the result and the step's badge
function play(nums, steps) {
  const tiles = nums.map((v) => ({ v, badge: 0 }));
  const find = (x, skip) => tiles.findIndex((t, i) => i !== skip && (typeof x === "string" ? t.badge === CIRC.indexOf(x) : !t.badge && t.v === x));
  steps.forEach(([a, op, b], i) => {
    const ia = find(a, -1);
    const ib = find(b, ia);
    const r = OPS[op](tiles[ia].v, tiles[ib].v);
    tiles[ib] = { v: r, badge: i + 1 };
    tiles.splice(ia, 1);
  });
  return tiles;
}
const word = (x) => (typeof x === "string" ? h("span", { class: "ref" }, x) : fmt(x));

page((st) => {
  const P = PLAN[st] || PLAN.normal;
  const D = DEALS[P.lvl];
  const mine = (P.alt || D.route).slice(0, P.steps);
  let tiles = play(D.nums, mine);
  const win = st === "win", loss = st === "loss";
  if (win) tiles = tiles.filter((x) => x.v !== D.target); // the winning tile has flown into the target
  const closest = tiles.reduce((b, x) => (Math.abs(x.v - D.target) < Math.abs(b.v - D.target) ? x : b), tiles[0]);
  const off = closest.v - D.target;

  let fig;
  if (win) fig = { label: "Par bonus", value: "+20", tone: "gold", working: [h("span", { class: "ok" }, "✓"), "made in par: the chain lights up"] };
  else if (loss) fig = { label: "Your closest", value: `${fmt(Math.abs(off))} off`, tone: "loss", working: [h("span", { class: "no" }, "✕"), "time’s up. A route that worked is below"] };
  else fig = { label: "Closest so far", value: `${fmt(Math.abs(off))} ${off > 0 ? "over" : "to go"}`, working: ["Pick a tile, a sign, then a tile"] };

  return {
    name: "Exact",
    level: P.lvl,
    goal: "Make the target",
    chips: [D.sub ? h("span", { class: "chip" }, D.sub) : null, h("span", { class: "chip gold" }, `Par ${D.par}`)],
    timer: win ? 0.55 : loss ? 0 : 0.7,
    fig,
    dock: () => {
      if (win) return result(true, "Exact, in par", "41 s left", "+196");
      if (loss) return result(false, "Time’s up", "Your closest counts for credit", "+118");
      const op = P.live ? P.live[1] : null;
      return h("div", { class: "row" },
        h("div", { class: "btn sm", style: { flex: "0 0 46px" } }, "↶"),
        ...["+", "−", "×", "÷"].map((o) => h("div", { class: "btn sm" + (o === op ? " on" : ""), style: { flex: "0 0 46px" } }, o)),
        h("div", { class: "btn" }, "Lock in"),
      );
    },
    board: (sw, sh) => {
      const bw = Math.min(sw - 24, 390);
      const tileW = Math.floor((bw - 24) / 3);
      const pillRows = P.lvl === "expert" || P.lvl === "hard" ? 2 : 1;
      // the board: the target, two rows of tiles and the chain; it grows with the chain's rows (par) and shrinks only
      // if a phone is too short, never below today's tile height (44 px)
      const want = { target: 106, tile: 78 };
      const need = (k) => want.target * k + 28 + 2 * want.tile * k + 12 + 28 + pillRows * 40 + (loss ? 22 : 0);
      let k = 1;
      while (need(k) > sh - 24 && k > 0.7) k -= 0.02;
      const tH = Math.round(want.target * k), tileH = Math.max(44, Math.round(want.tile * k));
      const el = h("div", { class: "board", style: { width: bw + "px", display: "flex", flexDirection: "column", gap: "28px" } });
      el.append(h("div", { class: "ex-target" + (win ? " gold" : ""), style: { width: Math.round(bw * 0.62) + "px", height: tH + "px" } },
        h("div", { class: "glass" }, h("small", {}, "Target"), h("b", { style: { fontSize: Math.round(48 * k) + "px", lineHeight: Math.round(50 * k) + "px" } }, fmt(D.target)))));

      const grid = h("div", { class: "ex-tiles", style: { minHeight: 2 * tileH + 12 + "px", alignContent: "center" } });
      tiles.forEach((x) => {
        const sel = P.live && !win && !loss && (typeof P.live[0] === "string" ? x.badge === CIRC.indexOf(P.live[0]) : !x.badge && x.v === P.live[0]);
        const near = loss && x === closest;
        grid.append(h("div", { class: "ex-tile" + (sel ? " sel" : "") + (win ? " dim" : "") + (near ? " near" : ""), style: { width: tileW + "px", height: tileH + "px", fontSize: Math.round(34 * Math.max(k, 0.85)) + "px" } },
          fmt(x.v),
          x.badge && !loss ? h("span", { class: "badge" }, CIRC[x.badge]) : null,
          sel ? h("span", { class: "opb" }, P.live[1]) : null,
          near ? h("span", { class: "tag" }, "your closest") : null,
        ));
      });
      el.append(grid);

      // the chain: your steps (or, after a loss, a route that worked), then a dot for each step par still allows
      const chain = h("div", { class: "ex-chain" });
      const list = loss ? D.route : mine;
      list.forEach(([a, op, b], i) => chain.append(h("div", { class: "ex-pill" + (win ? " lit" : loss ? " route" : "") },
        h("span", { class: "n" }, i + 1), word(a), h("span", { class: "op" }, op), word(b))));
      if (!win && !loss) for (let i = list.length; i < D.par; i++) chain.append(h("div", { class: "ex-dot" }, i + 1));
      const box = h("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } });
      if (loss) box.append(h("div", { class: "ex-cap" }, "A route that worked"));
      box.append(chain);
      el.append(box);
      return el;
    },
  };
});
