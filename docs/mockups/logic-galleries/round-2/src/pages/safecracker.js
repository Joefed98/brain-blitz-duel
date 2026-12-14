// title: Safe Cracker (mockup)
// Safe Cracker as a 3D vault door: a steel door with bolts, hinges, a spoked wheel and a bevel, the dials drums set
// into it, the clues on a paper card above. Easy 3 dials 0–9, Normal 4 dials 0–9, Hard 5 dials 0–15, Expert 6 dials
// 0–15 (instructions.ts); tries 3, 3, 2, 1. Every dial is in ONE row at every level: the drums shrink with the
// door's width, so Expert's six fit both phones (today its strip runs off both sides). Clues are written to fit each
// level's code (uniqueness not checked: mockup puzzles).
const LV = {
  easy: { code: [7, 2, 5], set: [7, 4, 5], tries: 3, used: 0, clues: ["{1} is odd", "{2} is less than {3}", "{1} + {3} = 12", "{2} is even"], broke: [2] },
  normal: { code: [3, 8, 1, 6], set: [3, 8, 4, 6], tries: 3, used: 1, clues: ["{1} + {2} = 11", "{2} − {3} = 7", "{3} is odd", "{4} is twice {1}", "{2} and {4} differ by exactly 2"], broke: [1, 2] },
  hard: { code: [12, 4, 9, 15, 3], set: [12, 4, 9, 13, 0], tries: 2, used: 1, clues: ["{1} − {2} = 8", "{3} is a square number", "{4} is the largest dial", "{5} is a prime", "{1} and {3} differ by exactly 3", "{2} + {5} = 7", "{4} is odd"], broke: [3, 4] },
  expert: { code: [5, 13, 0, 10, 7, 2], set: [5, 11, 0, 10, 6, 2], tries: 1, used: 0, clues: ["{1} + {6} = 7", "{2} is a prime", "{3} is less than every other dial", "{4} is twice {1}", "{5} and {1} differ by exactly 2", "{2} − {4} = 3", "{6} is even", "{5} is odd", "{3} + {5} = 7"], broke: [] },
};

const CSS = `
.vault { display: flex; flex-direction: column; align-items: stretch; gap: 10px; }
.clues { position: relative; background: linear-gradient(180deg, #fbf5e6, #efe3c6); border-radius: 6px; padding: 10px 14px 10px 14px; box-shadow: 0 6px 16px rgb(0 0 0 / 0.45), inset 0 0 0 1px #d8c79f; color: #23201a; }
.clues::before { content: ""; position: absolute; left: 50%; top: -6px; width: 56px; height: 12px; transform: translateX(-50%); border-radius: 3px; background: linear-gradient(180deg, #d9d9df, #8d8f98); box-shadow: 0 1px 2px rgb(0 0 0 / 0.5); }
.clue { display: flex; align-items: center; gap: 5px; font-weight: 650; white-space: nowrap; position: relative; }
.clue .tick { width: 14px; flex: none; display: grid; place-items: center; }
.clue.broke { color: #b3122b; }
.clue.broke .txt { text-decoration: line-through 2px #d2203c; }
.cn { display: inline-grid; place-items: center; border-radius: 50%; border: 1.6px solid currentColor; font-weight: 800; flex: none; }
.frame { position: relative; border-radius: 18px; background: linear-gradient(180deg, #1a1e27, #0b0d12); box-shadow: inset 0 3px 8px rgb(0 0 0 / 0.8), 0 1px 0 rgb(255 255 255 / 0.08); padding: 10px; }
.inside { position: absolute; inset: 10px; border-radius: 10px; overflow: hidden; background: linear-gradient(180deg, #2a1d08, #120c03); display: flex; flex-wrap: wrap; align-content: flex-end; justify-content: center; gap: 4px; padding: 14px; }
.bar { width: 26%; height: 22%; border-radius: 4px; background: linear-gradient(160deg, #fff1c2, #e2c07a 45%, #a8843e); box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.7), 0 2px 4px rgb(0 0 0 / 0.5); }
.door { position: relative; border-radius: 12px; background: linear-gradient(145deg, #b9bfc9 0%, #8a919d 38%, #6c7380 70%, #555b66 100%); box-shadow: inset 0 2px 0 rgb(255 255 255 / 0.55), inset 0 -3px 0 rgb(0 0 0 / 0.35), inset 3px 0 0 rgb(255 255 255 / 0.2), inset -3px 0 0 rgb(0 0 0 / 0.25), 0 10px 22px rgb(0 0 0 / 0.6); transform-origin: 0 50%; }
.door .plate { position: absolute; inset: 9px; border-radius: 8px; box-shadow: inset 0 0 0 2px rgb(0 0 0 / 0.18), inset 0 2px 0 rgb(0 0 0 / 0.25), 0 1px 0 rgb(255 255 255 / 0.35); background: repeating-radial-gradient(circle at 50% 40%, rgb(255 255 255 / 0.05) 0 2px, transparent 2px 5px); }
.bolt { position: absolute; width: 9px; height: 9px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #f2f4f7, #7b828e 60%, #3e434c); box-shadow: 0 1px 1px rgb(0 0 0 / 0.6); }
.pin { position: absolute; height: 12px; border-radius: 3px; background: linear-gradient(180deg, #e4e7ec, #8b919b 55%, #5a5f68); box-shadow: 0 1px 2px rgb(0 0 0 / 0.6); }
.hinge { position: absolute; left: -7px; width: 12px; border-radius: 4px; background: linear-gradient(90deg, #4b5059, #a7adb7 50%, #5a5f68); box-shadow: 0 1px 2px rgb(0 0 0 / 0.6); }
.dtop { position: relative; display: flex; align-items: center; justify-content: space-between; padding: 0 8px; }
.lamps { display: flex; align-items: center; gap: 8px; }
.lamps small { font-size: 12px; font-weight: 800; color: #20242c; letter-spacing: 0.5px; }
.lamp { width: 15px; height: 15px; border-radius: 50%; box-shadow: inset 0 -2px 2px rgb(0 0 0 / 0.4), 0 0 0 2px #3d424b; }
.lamp.on { background: radial-gradient(circle at 40% 35%, #d8ffe5, #2fe07a 55%, #0e8a42); box-shadow: inset 0 -2px 2px rgb(0 0 0 / 0.3), 0 0 0 2px #3d424b, 0 0 8px #2fe07a; }
.lamp.off { background: radial-gradient(circle at 40% 35%, #6a6f78, #2b2f36); }
.lamp.red { background: radial-gradient(circle at 40% 35%, #ffd6dc, #ff3b5c 55%, #9b1028); box-shadow: inset 0 -2px 2px rgb(0 0 0 / 0.3), 0 0 0 2px #3d424b, 0 0 9px #ff3b5c; }
.drums { position: relative; display: flex; justify-content: center; }
.drum { display: flex; flex-direction: column; align-items: center; }
.arrow { display: grid; place-items: center; color: #262a31; }
.win { position: relative; overflow: hidden; border-radius: 7px; background: #0b0c10; box-shadow: inset 0 0 0 2px #2a2e36, inset 0 4px 6px rgb(0 0 0 / 0.9), 0 1px 0 rgb(255 255 255 / 0.4); }
.roll { position: absolute; left: 3px; right: 3px; top: 3px; bottom: 3px; border-radius: 5px; background: linear-gradient(180deg, #4b3a17 0%, #c9a65c 22%, #f6e2ae 50%, #c9a65c 78%, #4b3a17 100%); display: flex; flex-direction: column; align-items: center; justify-content: center; color: #23180a; font-weight: 900; font-stretch: 112%; }
.roll .ghost { opacity: 0.38; font-weight: 800; }
.roll.gold { background: linear-gradient(180deg, #4b3a17 0%, #e2c07a 22%, #fff4d0 50%, #e2c07a 78%, #4b3a17 100%); }
.roll.red { background: linear-gradient(180deg, #3b1218 0%, #c46b78 22%, #f6c6ce 50%, #c46b78 78%, #3b1218 100%); }
.idx { font-size: 11px; font-weight: 800; color: #262a31; }
.wheel { position: relative; }
`;

function cn(n, size) { return h("span", { class: "cn", style: { width: size + "px", height: size + "px", fontSize: Math.max(10, size * 0.62) + "px" } }, n); }
function clueLine(text, size, broke) {
  const parts = text.split(/(\{\d\})/).filter(Boolean).map((p) => (/^\{\d\}$/.test(p) ? cn(p[1], size + 4) : p));
  const mark = broke
    ? s("svg", { width: 12, height: 12, viewBox: "0 0 12 12" }, s("path", { d: "M2 2l8 8m0-8l-8 8", stroke: "#d2203c", "stroke-width": 2.4, "stroke-linecap": "round" }))
    : null;
  return h("div", { class: "clue" + (broke ? " broke" : ""), style: { fontSize: size + "px", lineHeight: Math.round(size * 1.3) + "px" } }, h("span", { class: "tick" }, mark), h("span", { class: "txt", style: { display: "inline-flex", alignItems: "center", gap: "4px" } }, ...parts));
}

function wheel(d, ang) {
  const r = d / 2, c = r;
  const spokes = [];
  for (let i = 0; i < 3; i++) {
    const a = ((ang + i * 120) * Math.PI) / 180;
    spokes.push(s("line", { x1: c, y1: c, x2: c + Math.cos(a) * r * 0.86, y2: c + Math.sin(a) * r * 0.86, stroke: "url(#spoke)", "stroke-width": d * 0.11, "stroke-linecap": "round" }));
    spokes.push(s("circle", { cx: c + Math.cos(a) * r * 0.86, cy: c + Math.sin(a) * r * 0.86, r: d * 0.09, fill: "#2b2f36" }));
  }
  return s("svg", { class: "wheel", width: d, height: d, viewBox: `0 0 ${d} ${d}` },
    s("defs", {}, s("linearGradient", { id: "spoke", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#eef0f3" }), s("stop", { offset: 1, "stop-color": "#6b717c" }))),
    s("circle", { cx: c, cy: c, r: r * 0.72, fill: "none", stroke: "#3a3f48", "stroke-width": d * 0.06 }),
    ...spokes,
    s("circle", { cx: c, cy: c, r: d * 0.17, fill: "url(#spoke)", stroke: "#3a3f48", "stroke-width": 1.5 }),
  );
}

function vault(state, t, w, hgt, csIn) {
  if (!document.getElementById("sc-css")) document.head.append(h("style", { id: "sc-css" }, CSS));
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const n = L.code.length;
  const win = state === "win", loss = state === "loss", tried = state === "tried";
  const bw = Math.min(w - 16, 390);
  // the drums: one row, as wide as the door allows; never past the screen
  const doorInner = bw - 20 - 18 - 16;
  const gap = n >= 6 ? 5 : 8;
  const dw = Math.floor(Math.min(70, (doorInner - (n - 1) * gap) / n));
  // Round 2 (Joe): the door keeps its size; the clue card grows up into all the height left, so the clues are bigger.
  const ar = 20;
  const total = Math.min(hgt - 16, 640);
  const nl = L.clues.length;
  // the clue size from the card's height (a line about 1.35 × the size), at most 24 px; where that falls under 15 px
  // (Expert's nine clues on a short phone) the drums give up height first, down to 56 px. vault() is called again
  // smaller if a line is too wide (csIn).
  const sizeFor = (dhh) => { const doorHH = 18 + 40 + ar * 2 + dhh + 20 + 14; const ch = Math.max(120, total - (doorHH + 20) - 10); return [doorHH, ch, (ch - 28) / nl / 1.35]; };
  let dh = Math.floor(clamp(dw * 1.5, 56, 104));
  let [doorH, cardH, csH] = sizeFor(dh);
  if (csH < 15) { dh = Math.max(56, Math.floor(dh - (15 - csH) * nl * 1.35)); [doorH, cardH, csH] = sizeFor(dh); }
  const cs = csIn ?? Math.floor(clamp(csH, 12, 24));
  const val = (k) => (win ? L.code[k] : loss ? (t >= 1 ? L.code[k] : L.set[k]) : L.set[k]);
  const max = level === "hard" || level === "expert" ? 15 : 9;
  const fs = Math.max(16, Math.min(dw * 0.52, dh * 0.34, 34));
  const drums = h("div", { class: "drums", style: { gap: gap + "px", marginTop: "6px" } },
    ...L.code.map((_, k) => {
      const v = val(k);
      const tone = win || (loss && t >= 1) ? " gold" : tried && L.broke.length && k === 2 ? "" : "";
      const chev = (up) => s("svg", { width: Math.min(22, dw * 0.5), height: 12, viewBox: "0 0 22 12" }, s("path", { d: up ? "M3 10 11 3l8 7" : "M3 2l8 7 8-7", fill: "none", stroke: "currentColor", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
      return h("div", { class: "drum" },
        h("div", { class: "arrow", style: { height: ar + "px" } }, chev(true)),
        h("div", { class: "win", style: { width: dw + "px", height: dh + "px" } },
          h("div", { class: "roll" + tone, style: { fontSize: fs + "px", lineHeight: 1.05 } },
            h("span", { class: "ghost", style: { fontSize: Math.max(10, fs * 0.5) + "px" } }, (v + 1) % (max + 1)),
            h("span", {}, v),
            h("span", { class: "ghost", style: { fontSize: Math.max(10, fs * 0.5) + "px" } }, (v + max) % (max + 1)))),
        h("div", { class: "arrow", style: { height: ar + "px" } }, chev(false)),
        h("div", { class: "idx" }, k + 1));
    }),
  );
  const left = L.tries - L.used - (tried ? 1 : 0);
  const lamps = h("div", { class: "lamps" }, h("small", {}, "TRIES"),
    ...Array.from({ length: L.tries }, (_, i) => h("span", { class: "lamp " + (loss ? (t >= 0.1 + i * 0.12 ? "red" : i < 1 ? "on" : "off") : win ? "on" : i < left ? "on" : "off") })));
  const wAng = win ? span(t, 0.3, 0.9) * 300 : 15;
  const dtop = h("div", { class: "dtop", style: { height: "40px", marginTop: "18px" } }, lamps, wheel(38, wAng));
  // the bolts: four steel pins out of the door's right edge into the frame; they slide in on a win
  const pinOut = win ? 1 - span(t, 0, 0.35) : 1;
  const door = h("div", { class: "door", style: { height: doorH + "px", marginLeft: "9px" } },
    h("div", { class: "plate" }),
    ...[0.18, 0.4, 0.62, 0.84].map((p) => h("div", { class: "pin", style: { top: `calc(${p * 100}% - 6px)`, right: -9 * pinOut - 1 + "px", width: 10 + 9 * pinOut + "px" } })),
    ...[0.22, 0.78].map((p) => h("div", { class: "hinge", style: { top: `calc(${p * 100}% - 18px)`, height: "36px" } })),
    ...[[14, 14], [14, -1], [-1, 14], [-1, -1]].map(([x, y]) => h("div", { class: "bolt", style: { [x >= 0 ? "left" : "right"]: "15px", [y >= 0 ? "top" : "bottom"]: "15px" } })),
    dtop, drums,
  );
  if (win) {
    const o = span(t, 0.9, 1.6);
    door.style.transform = `perspective(700px) rotateY(${o * 72}deg)`;
    door.style.filter = `brightness(${1 - o * 0.3})`;
  }
  const inside = h("div", { class: "inside" }, ...Array.from({ length: 9 }, () => h("div", { class: "bar" })));
  if (win) inside.style.boxShadow = `inset 0 0 ${40 * span(t, 1.1, 1.6)}px rgb(255 214 120 / 0.55)`;
  const frame = h("div", { class: "frame" }, inside, door);
  const card = h("div", { class: "clues", style: { padding: "14px 14px", height: cardH + "px", display: "flex", flexDirection: "column", justifyContent: "space-evenly" } },
    ...L.clues.map((c, i) => clueLine(c, cs, (tried || (loss && t >= 0.5)) && L.broke.concat(loss && !L.broke.length ? [0] : []).includes(i))));
  const wrap = h("div", { class: "board vault", style: { width: bw + "px" } }, card, frame);
  if (win && t >= 1.6) wrap.append(h("div", { class: "banner", style: { top: `calc(100% - ${doorH / 2 + 14}px)`, background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.6, 1.9) } }, "Cracked"));
  if (loss && t >= 1.2) wrap.append(h("div", { class: "banner", style: { top: "calc(100% - 14px)", fontSize: "21px", padding: "7px 16px", background: "rgb(20 8 14 / 0.94)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 1.2, 1.5) } }, "Locked out"));
  return wrap;
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  return {
    name: "Safe Cracker",
    level,
    goal: `Find the ${["", "", "", "three", "four", "five", "six"][L.code.length]}-dial code that fits every clue`,
    timer: state === "loss" ? 0.2 : state === "win" ? 0.52 : 0.64,
    // draw, then step the clue size down until every line fits the card's width
    board: (w, hh, stage) => {
      let b = vault(state, t, w, hh), cs = parseFloat(b.querySelector(".clue").style.fontSize);
      for (;;) {
        stage.append(b);
        const over = [...b.querySelectorAll(".clue")].some((c) => c.scrollWidth > c.clientWidth + 0.5 || c.getBoundingClientRect().right > c.parentElement.getBoundingClientRect().right - 10);
        b.remove();
        if (!over || cs <= 12) return b;
        cs -= 1; b = vault(state, t, w, hh, cs);
      }
    },
    dock: () => state === "win" ? result(true, "Door open", "on the second try", "+196")
      : state === "loss" ? result(false, "Out of tries", "the code is on the dials", "+40")
      : h("div", { class: "row" }, h("div", { class: "btn gold", style: { fontSize: "19px", fontWeight: 900, letterSpacing: "1px" } }, "TRY")),
  };
});
