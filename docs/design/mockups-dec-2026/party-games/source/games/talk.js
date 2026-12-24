// Big Talk: say how well you can do it. The boldest has to deliver while everyone else plays the same thing.
import * as K from "../kit.js";
const { css, rgba, col, nm, disc, at, mid, add, canvas, glow, radial, linear, path, circle, rr, rand, mix, SIX } = K;
const game = { name: "Big Talk", motif: "talk", get colour() { return css("--category-speed"); } };
const NUMS = [47, 12, 83, 36, 71, 24, 58, 19, 92, 33, 65, 15, 78, 41, 88, 27, 53, 62, 21, 96, 44, 30, 69, 85];
const ORDER = [...NUMS].sort((a, b) => a - b);

function stage(g, w, h, warm = 1) {
  g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#0A1024"], [0.7, "#111B3C"], [1, "#0A0F22"]]); g.fillRect(0, 0, w, h);
  for (const [x, t, a] of [[0.12, 0.34, 0.16], [0.88, 0.66, 0.16], [0.5, 0.5, 0.2]]) { g.fillStyle = linear(g, w * x, 0, w * t, h, [[0, rgba("#FFE9C7", a * warm)], [1, rgba("#FFE9C7", 0)]]); path(g, [[w * x - 12, -10], [w * x + 12, -10], [w * t + w * 0.17, h], [w * t - w * 0.17, h]], true); g.fill(); }
  // The house curtain, a flat-lit fold each
  for (const side of [0, 1]) for (let i = 0; i < 3; i++) { const fw = w * 0.026, x = side ? w - (i + 1) * fw : i * fw, c = "#7A2F2A"; g.fillStyle = linear(g, x, 0, x + fw, 0, [[0, mix(c, "#120810", 0.7)], [0.5, mix(c, "#120810", 0.25)], [1, mix(c, "#120810", 0.75)]]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + fw, 0); g.lineTo(x + fw * 0.94, h * (0.93 - i * 0.03)); g.quadraticCurveTo(x + fw / 2, h * (0.97 - i * 0.03), x + fw * 0.06, h * (0.93 - i * 0.03)); g.fill(); }
  g.fillStyle = "#0C1024"; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * 0.62, h * 0.17, 0, 0, 7); g.fill(); g.strokeStyle = rgba("#FFE9C7", 0.22); g.lineWidth = Math.max(2, w / 640); g.stroke();
}
/** The bar the talker set, and the stack climbing to it: a tile a tap. */
function bar(root, { x, base, bid, done, u, w = 210, who, label = true, fail = false }) {
  const g = canvas(root, root.clientWidth, root.clientHeight), y = base - bid * u;
  g.strokeStyle = css("--jz-surface-3"); g.lineWidth = 12; for (const s of [-1, 1]) { path(g, [[x + (s * w) / 2 + s * 26, base], [x + (s * w) / 2 + s * 26, y - 46]]); g.stroke(); }
  for (let i = 0; i < done; i++) { g.fillStyle = mix(col(who), "#0A1024", 0.12 + (i % 2) * 0.12); rr(g, x - w / 2 + 10, base - (i + 1) * u + 2, w - 20, u - 4, Math.min(8, u / 4)); g.fill(); }
  const broken = fail ? 0.16 : 0;
  g.save(); g.translate(x - w / 2 - 34, y); g.rotate(broken); glow(g, css("--jz-gold"), 18, () => { g.fillStyle = css("--jz-gold"); rr(g, 0, -7, w + 68, 14, 7); g.fill(); }); g.restore();
  if (label) add(root, `<div class="abs num gold" style="left:${x + w / 2 + 56}px;top:${y - 50}px;font-size:96px;line-height:1">${bid}</div>`);
}
function grid(root, { x, y, w, h, done, cols = 4, gap = 10, fs = 46, who = "sam" }) {
  const rows = NUMS.length / cols, cw = (w - gap * (cols - 1)) / cols, ch = (h - gap * (rows - 1)) / rows, gone = new Set(ORDER.slice(0, done));
  NUMS.forEach((n, i) => add(root, `<div class="abs num" style="left:${x + (i % cols) * (cw + gap)}px;top:${y + Math.floor(i / cols) * (ch + gap)}px;width:${cw}px;height:${ch}px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:${fs}px;${gone.has(n) ? `background:${col(who)};color:${K.ink(who)}` : `background:${css("--jz-surface-2")};box-shadow:0 4px 0 ${css("--jz-ledge-2")}`}">${n}</div>`));
}
const base = (r, warm) => stage(canvas(r, 1920, 968, 0, 112), 1920, 968, warm);
const side = (title, ids, x, colour, icon) => `<div class="abs" style="left:${x}px;top:930px;display:flex;align-items:center;gap:16px;font-size:36px;color:${colour}"><i style="flex:none;display:flex">${icon}</i><span class="nowrap">${title}</span>${ids.map((p) => disc(p, 56)).join("")}</div>`;
function playing(r, { done, clock, cap, sub = "Dare 1 of 4", fail }) {
  base(r); add(r, K.tvHead({ game, sub, clock }));
  add(r, `<div class="abs" style="left:200px;top:170px;width:450px">${disc("sam", 150)}<div class="wide" style="font-size:70px;line-height:78px;margin-top:30px">Sam says seventeen</div><div class="t2" style="font-size:36px;line-height:46px;margin-top:20px">Ascend: tap them lowest to highest. Fifteen seconds.</div></div>`);
  grid(r, { x: 690, y: 172, w: 620, h: 700, done, gap: 12, fs: 54 });
  bar(r, { x: 1510, base: 872, bid: 17, done, u: 34, who: "sam", fail });
  add(r, side("Will do it", ["priya", "kit"], 330, css("--jz-text"), K.ICON.tick(48)) + side("Won’t", ["ali", "jo", "maya"], 1040, css("--jz-text"), K.ICON.cross(48)));
  if (cap) add(r, `<div class="abs" style="left:0;right:0;top:1006px;text-align:center"><span class="wide cyan" style="font-size:44px">${cap}</span></div>`);
}
const TV = {
  s1: (r) => { base(r); add(r, K.tvHead({ game, sub: "Dare 1 of 4" })); add(r, K.shout("Ascend, fifteen seconds", 200, 104, "How many can you tap, lowest to highest?")); grid(r, { x: 510, y: 460, w: 900, h: 420, done: 0, cols: 8, gap: 14, fs: 52 }); add(r, K.caption("Say a number. Then say a bigger one than your mate.")); },
  s2: (r) => { base(r); add(r, K.tvHead({ game, sub: "Dare 1 of 4", clock: [4, 12] })); add(r, K.shout("Who can beat fourteen?", 170, 96)); bids(r, [["ali", 9], ["jo", 11], ["ali", 12], ["kit", 14]]); },
  s3: (r) => { base(r); add(r, K.tvHead({ game, sub: "Dare 1 of 4", clock: [5, 8] })); add(r, `<div class="abs" style="left:0;right:0;top:190px;text-align:center">${disc("sam", 190)}<div class="wide" style="font-size:132px;line-height:140px;margin-top:20px">“Seventeen.”</div><div class="t2" style="font-size:46px;margin-top:14px">Will Sam do it?</div></div>`);
    add(r, `<div class="abs" style="left:360px;top:720px;width:560px;text-align:center"><div style="font-size:52px;display:flex;gap:16px;justify-content:center;align-items:center">${K.ICON.tick(60)} Will</div><div style="margin-top:22px;display:flex;gap:18px;justify-content:center">${["priya", "kit"].map((p) => disc(p, 92)).join("")}</div></div><div class="abs" style="left:1000px;top:720px;width:560px;text-align:center"><div style="font-size:52px;display:flex;gap:16px;justify-content:center;align-items:center">${K.ICON.cross(60)} Won’t</div><div style="margin-top:22px;display:flex;gap:18px;justify-content:center">${["ali", "jo", "maya"].map((p) => disc(p, 92)).join("")}</div></div>`); },
  mid: (r) => playing(r, { done: 11, clock: [5, 15], cap: "Two of you are ahead of Sam" }),
  moment: (r) => { base(r, 1.4); add(r, K.tvHead({ game, sub: "Dare 1 of 4" })); bar(r, { x: 430, base: 960, bid: 17, done: 16, u: 38, who: "sam", w: 260, fail: true });
    add(r, `<div class="abs" style="left:860px;top:210px;width:1000px"><div class="t2" style="font-size:52px">Sam did sixteen</div><div class="wide" style="font-size:140px;line-height:146px;margin-top:6px">One short.</div><div style="display:flex;align-items:center;gap:36px;margin-top:80px">${disc("maya", 170)}<div><div class="wide" style="font-size:72px;line-height:80px">Maya did eighteen</div><div class="t2" style="font-size:46px;margin-top:8px">and never said a word</div></div></div><div style="font-size:44px;margin-top:64px"><span class="pill" style="padding:12px 30px">Maya takes the dare, 50 points</span></div></div>`); },
  s6: (r) => { base(r); add(r, K.tvHead({ game, sub: "Dare 2 of 4", clock: [14, 40] })); add(r, `<div class="abs" style="left:200px;top:180px;width:540px">${disc("jo", 150)}<div class="wide" style="font-size:76px;line-height:82px;margin-top:30px">Jo says nine moves</div><div class="t2" style="font-size:36px;line-height:46px;margin-top:20px">Gridlock: get the gold car out. Fewer is bolder, so this one is said downwards.</div></div>`); gridlock(r, 790, 172, 700); add(r, `<div class="abs" style="left:1560px;top:300px;text-align:center;width:240px"><div class="num" style="font-size:150px;line-height:1">7</div><div class="t2" style="font-size:38px">of <b class="gold">9</b> moves</div></div>` + side("Will do it", ["priya", "ali", "sam", "maya"], 330, css("--jz-text"), K.ICON.tick(48)) + side("Won’t", ["kit"], 1170, css("--jz-text"), K.ICON.cross(48))); },
  s7: (r) => { base(r, 1.4); add(r, K.tvHead({ game, sub: "Dare 2 of 4" })); add(r, `<div class="abs" style="left:0;right:0;top:220px;text-align:center">${disc("jo", 230)}<div class="wide" style="font-size:150px;line-height:160px;margin-top:30px">Jo delivers</div><div class="t2" style="font-size:52px;margin-top:10px">Said nine. Did nine.</div><div style="font-size:44px;margin-top:60px"><span class="pill" style="padding:12px 30px">50 for Jo, 10 each for the four who believed it</span></div></div>`); },
  s8: (r) => { base(r); add(r, K.tvHead({ game, sub: "Four dares done" })); add(r, K.shout("Maya talked least", 230, 130, "and won the most")); add(r, K.tvScores([["maya", 142], ["jo", 131], ["kit", 118], ["priya", 112], ["ali", 104], ["sam", 97]], "bottom:150px")); },
  twelve: (r) => { base(r); add(r, K.tvHead({ game, sub: "Dare 3 of 4, 12 players", clock: [3, 12] })); add(r, K.shout("Who can beat nineteen?", 160, 96)); bids(r, [["theo", 8], ["ali", 10], ["zara", 11], ["kit", 13], ["finn", 14], ["jo", 15], ["leo", 17], ["ivy", 19]]); },
};
function bids(r, list) {
  const g = canvas(r, 1920, 1080), n = list.length, w = Math.min(250, 1500 / n), u = Math.min(30, 520 / list[n - 1][1]), b = 940;
  list.forEach(([p, v], i) => { const x = 960 + (i - (n - 1) / 2) * (w + 14), last = i === n - 1, h = v * u; g.fillStyle = linear(g, 0, b - h, 0, b, [[0, last ? col(p) : mix(col(p), "#0A1024", 0.45)], [1, mix(col(p), "#0A1024", 0.75)]]); rr(g, x - w / 2, b - h, w, h, 12); g.fill();
    add(r, `<div class="abs num" style="left:${x}px;top:${b - h - (last ? 118 : 74)}px;transform:translateX(-50%);font-size:${last ? 112 : 64}px;line-height:1">${v}</div>` + mid(x, b + 2, disc(p, last ? 96 : 76)) + `<div class="abs" style="left:${x}px;top:${b + 54}px;transform:translateX(-50%);font-size:34px">${nm(p)}</div>`); });
}
export function gridlock(r, x, y, s) {
  const c = s / 6, g = canvas(r, 1920, 1080); g.fillStyle = "#1B2340"; rr(g, x - 14, y - 14, s + 28, s + 28, 22); g.fill(); g.strokeStyle = "#3A4A7A"; g.lineWidth = 6; g.stroke(); g.fillStyle = css("--jz-stage-top"); g.fillRect(x + s + 8, y + 2 * c + 6, 12, c - 12);
  for (let i = 0; i < 36; i++) { g.fillStyle = "#232D52"; rr(g, x + (i % 6) * c + 5, y + Math.floor(i / 6) * c + 5, c - 10, c - 10, 12); g.fill(); }
  for (const [cx, cy, l, v, k] of [[2, 2, 2, 0, "g"], [0, 0, 3, 1, "#4D8CFF"], [1, 0, 2, 0, "#B26BFF"], [5, 0, 3, 1, "#2ED3B7"], [4, 3, 2, 1, "#FF6BD6"], [0, 3, 2, 0, "#FF8A3D"], [2, 4, 2, 0, "#3DDC84"], [1, 4, 2, 1, "#4D8CFF"], [2, 5, 3, 0, "#8E80FF"]]) { const w = v ? c : l * c, h = v ? l * c : c, f = k === "g" ? css("--jz-gold") : mix(k, "#0A1024", 0.15); g.fillStyle = linear(g, x + cx * c, y + cy * c, x + cx * c + w, y + cy * c + h, [[0, mix(f, "#FFFFFF", 0.18)], [1, mix(f, "#0A1024", 0.18)]]); rr(g, x + cx * c + 9, y + cy * c + 9, w - 18, h - 18, 24); g.fill(); g.fillStyle = rgba("#0A1024", 0.35); if (v) rr(g, x + cx * c + 26, y + cy * c + h * 0.3, w - 52, h * 0.4, 14); else rr(g, x + cx * c + w * 0.3, y + cy * c + 26, w * 0.4, h - 52, 14); g.fill(); }
}

/* ---- phones ---- */
const back = (root, w, h) => { const g = canvas(root, w, h); g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#0A1024"], [1, "#15214A"]]); g.fillRect(0, 0, w, h); return g; };
/** Your own board. The talker's also shows the bar; in Online Party a strip carries the talker's stack. */
function board(root, w, h, { me = "sam", done = 11, online = false, left = 0.33 }) {
  back(root, w, h); const tall = h > 700, top = 52, talker = me === "sam";
  add(root, K.phHead({ game, left, line: "Dare 1 of 4", score: 0 }));
  let y = top + 12;
  if (online) { // the talker's bar laid flat
    const sw = w - 32; add(root, `<div class="abs panel" style="left:16px;top:${y}px;width:${sw}px;height:86px;border-radius:12px;padding:10px 12px"><div style="display:flex;align-items:center;gap:10px;font-size:17px">${disc("sam", 32)}Sam says 17<span class="num" style="margin-left:auto;font-size:24px">11</span></div><div style="position:relative;height:14px;margin-top:10px;border-radius:7px;background:${css("--jz-surface-2")}"><div style="height:14px;border-radius:7px;width:${(11 / 17) * 92}%;background:${col("sam")}"></div><div style="position:absolute;left:92%;top:-5px;width:4px;height:24px;border-radius:2px;background:${css("--jz-gold")}"></div></div></div>`); y += 98;
  }
  add(root, `<div class="abs" style="left:16px;top:${y}px;display:flex;align-items:baseline;gap:8px"><b class="num" style="font-size:72px;line-height:72px">${done}</b><span style="font-size:20px">${talker ? "of 17" : "done"}</span></div><div class="abs" style="right:16px;top:${y + 12}px;text-align:right;font-size:15px;line-height:20px">${talker ? "You said 17.<br>Now do it." : `You said <b>won’t</b>.<br><span class="cyan">You’re ahead of Sam</span>`}</div>`);
  y += 84; grid(root, { x: 16, y, w: w - 32, h: h - y - (tall ? 40 : 20), done, gap: 8, fs: 24, who: me });
}
function bidPhone(root, w, h) {
  back(root, w, h); add(root, K.phHead({ game, left: 0.33, line: "Dare 1 of 4", score: 0 }));
  add(root, `<div class="abs" style="left:0;right:0;top:96px;text-align:center">${disc("kit", 56)}<div class="t2" style="font-size:17px;margin-top:10px">Kit says</div><div class="num" style="font-size:140px;line-height:140px">14</div><div class="t2" style="font-size:15px;line-height:20px;margin-top:8px">taps in fifteen seconds</div></div><div class="abs wide" style="left:0;right:0;top:430px;text-align:center;font-size:24px">Can you beat that?</div>`);
  add(root, `<div class="abs" style="left:16px;right:16px;bottom:120px;display:flex;gap:10px">${[15, 16, 17, 18].map((n) => `<div class="btn num" style="flex:1;height:96px;font-size:32px;${n === 17 ? `background:${css("--jz-text")};color:${css("--jz-bg")}` : ""}">${n}</div>`).join("")}</div><div class="ph-foot"><div class="btn gold">Say 17</div></div>`);
}
function believe(root, w, h) {
  back(root, w, h); add(root, K.phHead({ game, left: 0.6, line: "Dare 1 of 4", score: 0 }));
  add(root, K.phCard({ title: "You said seventeen", sub: "Two think you’ll do it. Three don’t.<br>Everyone plays, but it’s your number." }));
}
const card = (o) => (r, w, h) => { back(r, w, h); add(r, K.phHead({ game, left: o.left ?? 1, line: o.line ?? "Dare 1 of 4", score: o.score ?? 0 })); add(r, K.phCard(o)); };
function lock2(root, w, h) {
  back(root, w, h); add(root, K.phHead({ game, left: 0.35, line: "Dare 2 of 4", score: 0 }));
  add(root, `<div class="abs" style="left:16px;top:64px;display:flex;align-items:baseline;gap:8px"><b class="num" style="font-size:72px;line-height:72px">8</b><span style="font-size:20px">moves</span></div><div class="abs" style="right:16px;top:76px;text-align:right;font-size:15px;line-height:20px">You said Jo <b>will</b>.<br>Yours still counts.</div>`);
  const g = document.createElement("div"); g.className = "abs"; g.style.cssText = `left:8px;top:210px;width:1920px;height:1080px;transform-origin:0 0;transform:scale(${(w - 24) / 744}) translate(4px,0)`; root.append(g); gridlock(g, 18, 18, 700);
}
const ph = (w, h, draw) => ({ kind: "ph", w, h, draw }), P = (d) => ph(390, 844, d), T = (id) => ({ kind: "tv", draw: TV[id] });
const two = (n, o) => ({ [`${n}-375x667`]: ph(375, 667, (r, w, h) => board(r, w, h, o)), [`${n}-390x844`]: P((r, w, h) => board(r, w, h, o)) });
export const frames = {
  "tv-mid": T("mid"), "tv-moment": T("moment"), "tv-twelve": T("twelve"),
  ...two("phone-tv", { me: "sam", done: 11 }), ...two("phone-online", { me: "maya", done: 13, online: true }), "phone-say-390x844": P(bidPhone),
  ...Object.fromEntries(["s1", "s2", "s3", "mid", "moment", "s6", "s7", "s8"].map((s, i) => [`story-${i + 1}-tv`, T(s)])),
  "story-1-ph": P(card({ title: "How many could you do?", sub: "You’ll say it out loud in a second.<br>Everyone can hear you." })),
  "story-2-ph": P(bidPhone), "story-3-ph": P(believe), "story-4-ph": P((r, w, h) => board(r, w, h, {})),
  "story-5-ph": P(card({ title: "Sixteen", sub: "One short of your big talk.<br>Nothing for this dare." })),
  "story-6-ph": P(lock2), "story-7-ph": P(card({ title: "You believed Jo", sub: "10 for the right call,<br>20 for matching nine moves.", score: 30, line: "Dare 2 of 4" })),
  "story-8-ph": P(card({ title: "97", sub: "All talk. 6th this round.", score: 97, line: "Round over" })),
};
