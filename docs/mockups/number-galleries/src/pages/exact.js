// title: Exact: proposal
// exact.html?s=easy|normal|hard|expert|par|win|loss  (&t=seconds freezes the win and loss animations)
// Deals checked by brute force: each level's par is its true fewest steps (Easy 2, Normal 3, Hard 4, Expert 5).
const css = `
.ex-target { position: relative; margin: 0 auto; border-radius: 14px; padding: 5px;
  background: linear-gradient(170deg, #f3dc9e, #c99c4a 40%, #8d6526 72%, #e1bf78); box-shadow: 0 6px 18px #0008; }
.ex-target .glass { border-radius: 10px; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: radial-gradient(90% 120% at 50% 30%, #123826, #06140d 70%); box-shadow: inset 0 2px 8px #000c; }
.ex-target small { font-size: 13px; line-height: 15px; font-weight: 700; color: #9fe8bd; }
.ex-target b { font-weight: 800; font-stretch: 120%; color: #d6ffe5; text-shadow: 0 0 14px #3ddc84, 0 0 32px #3ddc8466; }
.ex-target.gold .glass { background: radial-gradient(90% 120% at 50% 30%, #3c2e10, #140e04 70%); }
.ex-target.gold small { color: #f5dc9c; }
.ex-target.gold b { color: #fff3cf; text-shadow: 0 0 14px #e2c07a, 0 0 36px #e2c07a88; }
.ex-tiles { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ex-tile { border-radius: 12px; display: grid; place-items: center; font-weight: 800; font-stretch: 115%; color: #2b1d06; position: relative;
  background: linear-gradient(172deg, #fbe7ad 0%, #e3bd69 40%, #c1913f 72%, #edd08b 100%);
  box-shadow: inset 0 1px 0 #fff6d6, inset 0 -3px 0 #8f6626, 0 4px 0 #5e4217, 0 6px 12px #0007; }
.ex-tile.made { background: linear-gradient(172deg, #f6d2b0 0%, #d79a66 40%, #a96a3a 72%, #e5b48a 100%); box-shadow: inset 0 1px 0 #ffe7d3, inset 0 -3px 0 #7a4720, 0 4px 0 #4e2c12, 0 6px 12px #0007; }
.ex-tile.made::after { content: "made"; position: absolute; top: 3px; right: 6px; font-size: 10px; line-height: 12px; font-weight: 800; color: #5a2e0e; font-stretch: 100%; }
.ex-tile.sel { outline: 3px solid var(--jz-cyan); outline-offset: 2px; }
.ex-tile.gone { background: #0a1124; box-shadow: inset 0 2px 6px #000c; color: transparent; border: 1px dashed #2a3866; }
.ex-chain { border-radius: 14px; background: color-mix(in srgb, var(--jz-surface) 88%, transparent); padding: 8px; display: flex; flex-direction: column; gap: 6px; }
.ex-ch-h { display: flex; align-items: center; gap: 8px; padding: 0 4px; height: 22px; }
.ex-ch-h b { font-size: 13px; font-weight: 700; color: var(--jz-text-3); }
.ex-ch-h .chip { margin-left: auto; height: 22px; }
.ex-step { border-radius: 10px; display: flex; align-items: center; gap: 10px; padding: 0 10px; background: var(--jz-surface-2); font-size: 18px; font-weight: 700; white-space: nowrap; }
.ex-step .n { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 800; background: var(--jz-bg); color: var(--jz-text-3); flex: none; }
.ex-step .eq { color: var(--jz-text-3); }
.ex-step .res { margin-left: auto; font-weight: 800; font-stretch: 115%; }
.ex-step .op { color: var(--jz-cyan); font-weight: 900; }
.ex-step .box { display: inline-block; width: 30px; height: 24px; border-radius: 6px; border: 2px dashed #3a4c86; vertical-align: middle; }
.ex-step.empty { background: transparent; border: 2px dashed #26355f; color: #4a5a88; }
.ex-step.empty .n { background: transparent; border: 1px solid #26355f; color: #6070a0; }
.ex-step.live { background: #13284a; box-shadow: inset 0 0 0 2px var(--jz-cyan); }
.ex-step.over { background: #2a2030; }
.ex-step.lit { background: linear-gradient(90deg, #4a3812, #2a2210); box-shadow: inset 0 0 0 2px var(--jz-gold), 0 0 14px #e2c07a55; }
.ex-step.lit .n { background: var(--jz-gold); color: var(--jz-on-gold); }
.ex-step.lit .res { color: var(--jz-gold); }
.ex-step.route { background: #0f2a3a; box-shadow: inset 0 0 0 1px #22e4ff66; }
.ex-step.route .n { background: #0a1a26; color: var(--jz-cyan); }
.ex-parline { position: relative; height: 0; border-top: 2px solid var(--jz-gold); margin: 1px 4px; }
.ex-parline span { position: absolute; right: 0; top: -9px; background: var(--jz-surface); padding: 0 6px; font-size: 13px; line-height: 16px; font-weight: 700; color: var(--jz-gold); }
.ex-note { font-size: 13px; line-height: 16px; font-weight: 600; color: var(--jz-text-3); padding: 0 4px; white-space: nowrap; }
`;
document.head.append(h("style", {}, css));

const DEALS = {
  easy: { target: 82, nums: [2, 8, 75, 3, 10, 5], par: 2, sub: null,
    route: [[2, "+", 75, 77], [5, "+", 77, 82]] },
  normal: { target: 438, nums: [50, 6, 3, 9, 2, 7], par: 3, sub: null,
    route: [[50, "×", 9, 450], [6, "×", 2, 12], [450, "−", 12, 438]] },
  hard: { target: 528, nums: [10, 7, 10, 4, 25, 2], par: 4, sub: "Target 1 of 2",
    route: [[10, "×", 7, 70], [10, "−", 2, 8], [70, "−", 4, 66], [8, "×", 66, 528]] },
  expert: { target: 317, nums: [9, 3, 8, 3, 1, 2], par: 5, sub: "Target 3 of 3",
    route: [[9, "−", 1, 8], [3, "+", 2, 5], [8, "×", 8, 64], [5, "×", 64, 320], [320, "−", 3, 317]] },
};

// how far through the route each state is: steps done, then the live step's first number and sign
const PLAN = {
  easy: { lvl: "easy", done: 1, live: [77, "+"] },
  normal: { lvl: "normal", done: 1, live: [6, "×"] },
  hard: { lvl: "hard", done: 2, live: [70, "−"] },
  expert: { lvl: "expert", done: 3, live: [5, "×"] },
  par: { lvl: "normal", done: 4, alt: [[50, "×", 9, 450], [450, "−", 7, 443], [443, "−", 3, 440], [440, "−", 2, 438]] },
  win: { lvl: "normal", done: 3 },
  loss: { lvl: "normal", done: 3, alt: [[50, "×", 9, 450], [450, "−", 7, 443], [443, "−", 3, 440]] },
};

// the tiles after some steps: a used pair leaves one socket and its result takes the other's place
function tilesAfter(nums, steps) {
  const tiles = nums.map((v) => ({ v, made: false, gone: false }));
  for (const [a, , b, r] of steps) {
    const ia = tiles.findIndex((t) => !t.gone && t.v === a);
    tiles[ia] = { v: a, made: false, gone: true };
    const ib = tiles.findIndex((t, i) => !t.gone && t.v === b && i !== ia);
    tiles[ib] = { v: r, made: true, gone: false };
  }
  return tiles;
}

const parBonus = (steps, par) => Math.round(20 * clamp((2 * par - steps) / par, 0, 1));

page((st, t) => {
  const P = PLAN[st] || PLAN.normal;
  const D = DEALS[P.lvl];
  const steps = (P.alt || D.route).slice(0, P.done);
  const tiles = tilesAfter(D.nums, steps);
  const lastRes = steps.length ? steps[steps.length - 1][3] : null;
  const pool = tiles.filter((x) => !x.gone).map((x) => x.v);
  const closest = pool.reduce((b, v) => (Math.abs(v - D.target) < Math.abs(b - D.target) ? v : b), pool[0]);
  const win = st === "win";
  const loss = st === "loss";
  const showRoute = loss && t >= 1.2;
  const lit = win ? Math.floor(clamp(t / 0.35, 0, 99)) : 0; // rows light one after another

  let fig;
  if (win) fig = { label: "On target", value: fmt(D.target), tone: "gold", working: ["3 steps, par 3: ", h("b", {}, "full bonus +20")] };
  else if (st === "par") fig = { label: "On target", value: fmt(D.target), tone: "gold", working: ["4 steps, 1 over par 3: ", h("b", {}, `bonus +${parBonus(4, 3)} of 20`)] };
  else if (loss) fig = showRoute
    ? { label: "Your closest", value: "440", tone: "loss", working: [h("span", { class: "no" }, "✕"), "2 off. Here’s a route that worked"] }
    : { label: "Your closest", value: "440", tone: "loss", working: [h("span", { class: "no" }, "✕"), h("b", {}, "2 off"), "the target 438"] };
  else {
    const off = closest - D.target;
    fig = { label: "Closest so far", value: fmt(closest), working: [
      steps.length ? `${steps[steps.length - 1][0]} ${steps[steps.length - 1][1]} ${steps[steps.length - 1][2]} = ${fmt(lastRes)},` : "",
      h("b", {}, off === 0 ? "on target" : `${fmt(Math.abs(off))} ${off > 0 ? "over" : "to go"}`),
    ] };
  }

  return {
    name: "Exact",
    level: P.lvl,
    goal: "Make the target",
    chips: [D.sub ? h("span", { class: "chip" }, D.sub) : null, h("span", { class: "chip gold" }, `Par ${D.par}`)],
    timer: win ? 0.55 : loss ? 0 : 0.7,
    fig,
    dock: () => {
      if (win) return result(true, "Exact in 3 steps", "Par bonus +20, 41 s left", "+196");
      if (st === "par") return result(true, "Exact in 4 steps", `One over par: bonus +${parBonus(4, 3)}`, "+186");
      if (loss) return result(false, "Time’s up, 2 off", "Closest 440 kept for credit", "+118");
      const op = P.live ? P.live[1] : null;
      return h("div", { class: "row" },
        h("div", { class: "btn sm", style: { flex: "0 0 46px" } }, "↶"),
        ...["+", "−", "×", "÷"].map((o) => h("div", { class: "btn sm" + (o === op ? " on" : ""), style: { flex: "0 0 46px" } }, o)),
        h("div", { class: "btn" + (closest !== D.target ? "" : " gold") }, "Lock in"),
      );
    },
    board: (sw, sh) => {
      const bw = Math.min(sw - 24, 380);
      // rows to fit: the target, two rows of tiles, the chain (par rows, plus one over-par row on the par page)
      const rows = st === "par" ? 4 : D.par;
      const want = { target: 84, tile: 56, step: 44 };
      const need = (k) => want.target * k + 14 + 2 * want.tile * k + 8 + 14 + 30 + rows * (want.step * k + 6) + 6 + (st === "par" ? 18 : 22) + 10;
      let k = 1;
      while (need(k) > sh - 28 && k > 0.6) k -= 0.02;
      const tH = Math.round(want.target * k), tileH = Math.round(want.tile * k), stepH = Math.max(34, Math.round(want.step * k));
      const el = h("div", { class: "board", style: { width: bw + "px", display: "flex", flexDirection: "column", gap: "14px" } });
      el.append(
        h("div", { class: "ex-target" + (win ? " gold" : ""), style: { width: Math.min(bw, 230) + "px", height: tH + "px" } },
          h("div", { class: "glass" }, h("small", {}, "Target"), h("b", { style: { fontSize: Math.round(44 * k) + "px", lineHeight: Math.round(46 * k) + "px" } }, fmt(D.target)))),
      );
      const grid = h("div", { class: "ex-tiles" });
      tiles.forEach((x, i) => {
        const sel = P.live && !x.gone && x.v === P.live[0] && !win && !loss;
        grid.append(h("div", { class: "ex-tile" + (x.gone ? " gone" : "") + (x.made ? " made" : "") + (sel ? " sel" : ""), style: { height: tileH + "px", fontSize: Math.round(28 * Math.max(k, 0.8)) + "px" } }, fmt(x.v)));
      });
      el.append(grid);

      const chain = h("div", { class: "ex-chain" });
      const title = showRoute ? "A route that worked" : win ? "Your chain" : "Your chain";
      chain.append(h("div", { class: "ex-ch-h" }, h("b", {}, title), h("span", { class: "chip gold" }, `Par ${D.par}: bonus 20`)));
      const list = showRoute ? D.route : (P.alt || D.route);
      for (let i = 0; i < rows; i++) {
        if (st === "par" && i === 3) chain.append(h("div", { class: "ex-parline" }, h("span", {}, "Par 3")));
        const done = i < steps.length || showRoute;
        const s0 = list[i];
        let cls = "ex-step", kids;
        if (done && s0) {
          cls += showRoute ? " route" : win && i < lit ? " lit" : st === "par" && i >= 3 ? " over" : "";
          kids = [h("span", { class: "n" }, i + 1), `${fmt(s0[0])} `, h("span", { class: "op" }, s0[1]), ` ${fmt(s0[2])} `, h("span", { class: "eq" }, "="), h("span", { class: "res" }, fmt(s0[3]))];
        } else if (i === steps.length && P.live && !win && !loss) {
          cls += " live";
          kids = [h("span", { class: "n" }, i + 1), `${fmt(P.live[0])} `, h("span", { class: "op" }, P.live[1]), " ", h("span", { class: "box" }), " ", h("span", { class: "eq" }, "="), h("span", { class: "res" }, "")];
        } else {
          cls += " empty";
          kids = [h("span", { class: "n" }, i + 1)];
        }
        chain.append(h("div", { class: cls, style: { height: stepH + "px" } }, ...kids));
      }
      const note = st === "par"
        ? "Bonus falls from 20 at par to 0 at twice par (6)"
        : showRoute ? "Your closest still counts for credit" : `Full bonus in ${D.par} steps or fewer, none in ${2 * D.par}`;
      chain.append(h("div", { class: "ex-note" }, note));
      el.append(chain);
      return el;
    },
  };
});
