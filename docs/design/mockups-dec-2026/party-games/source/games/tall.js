// Tall Story: everyone plays the same twelve seconds in secret, then says a score. Towers are claims; lies are painted floors.
import * as K from "../kit.js";
const { css, rgba, col, nm, disc, at, mid, add, canvas, glow, radial, linear, path, circle, rr, rand, mix } = K;
const game = { name: "Tall Story", motif: "tall", get colour() { return css("--category-pattern"); } };
const LINE = 25;
// id, claim, truth
const HAND = [["sam", 31, 19], ["priya", 27, 27], ["ali", 22, 22], ["kit", 33, 29], ["jo", 36, 9], ["maya", 24, 24]];
const CALLS = { jo: ["sam", "priya", "ali", "kit", "maya"], kit: ["sam", "priya", "jo", "maya"], priya: ["ali"], maya: ["kit"], ali: ["jo"], sam: [] };
const BIG = [["sam", 31, 19], ["priya", 27, 27], ["ali", 22, 22], ["kit", 33, 29], ["jo", 36, 9], ["maya", 24, 24], ["theo", 29, 17], ["zara", 20, 20], ["finn", 34, 21], ["noor", 18, 18], ["leo", 28, 28], ["ivy", 25, 14]];

function sky(g, w, h, base) {
  g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#070B1E"], [0.55, "#1A1746"], [0.86, "#4A2A66"], [1, "#6B3560"]]); g.fillRect(0, 0, w, h);
  const r = rand(12), k = w / 1920;
  for (let i = 0; i < 130; i++) { g.fillStyle = rgba("#EEF2FF", 0.15 + r() * 0.5); circle(g, r() * w, r() * h * 0.5, (0.6 + r() * 1.6) * Math.max(k, 0.5)); g.fill(); }
  radial(g, w * 0.5, base, w * 0.55, [[0, rgba("#FF9BC2", 0.28)], [1, rgba("#FF9BC2", 0)]], [0, 0, w, h]);
  for (let layer = 0; layer < 2; layer++) { let x = -20; g.fillStyle = ["#1B1840", "#120F2E"][layer]; while (x < w) { const bw = (50 + r() * 90) * Math.max(k, 0.4), bh = (110 + r() * 230 - layer * 70) * Math.max(k, 0.4); g.fillRect(x, base - bh, bw, bh); if (layer) for (let i = 0; i < 9; i++) { g.save(); g.fillStyle = rgba("#FFD9A0", r() * 0.35); g.fillRect(x + r() * bw * 0.85, base - r() * bh, 6 * Math.max(k, 0.4), 8 * Math.max(k, 0.4)); g.restore(); } x += bw + r() * 12; } }
  g.fillStyle = "#0B0920"; g.fillRect(0, base, w, h - base); g.fillStyle = rgba("#FFFFFF", 0.12); g.fillRect(0, base, w, 2);
}
/** One tower. mode: plan (scaffold), claim (nobody knows), true (lit), fake (painted floors above the truth), fall. */
function tower(g, x, w, base, u, claim, truth, id, mode) {
  const c = col(id), dark = mix(c, "#0A0A24", 0.62), d = mix(c, "#0A0A24", 0.78), h = claim * u;
  const slab = (y0, y1, lit) => {
    g.fillStyle = linear(g, x - w / 2, 0, x + w / 2, 0, [[0, mix(dark, "#FFFFFF", 0.1)], [0.7, dark], [1, d]]); g.fillRect(x - w / 2, base - y1, w, y1 - y0);
    const n = Math.max(3, Math.round(w / 34)), gap = w / (n + 0.4), r = rand(claim * 31 + 7);
    for (let f = Math.ceil(y0 / (u * 2)); (f + 1) * u * 2 <= y1 + 0.5; f++) for (let i = 0; i < n; i++) {
      const on = lit === "on" || (lit === "maybe" && r() > 0.45);
      g.fillStyle = lit === "on" ? mix("#FFE2A8", c, r() * 0.25) : rgba(on ? "#FFE2A8" : "#FFFFFF", on ? 0.3 : 0.07);
      g.fillRect(x - w / 2 + gap * (i + 0.45), base - (f + 1) * u * 2 + u * 0.45, gap * 0.52, u * 1.15);
    }
  };
  const flat = (y0, y1) => { // a painted board on battens: flat, with crayon windows
    g.fillStyle = "#C9A36B"; g.fillRect(x - w / 2, base - y1, w, y1 - y0); g.fillStyle = rgba(c, 0.55); g.fillRect(x - w / 2 + 5, base - y1 + 5, w - 10, y1 - y0 - 10);
    g.strokeStyle = "#7A5A30"; g.lineWidth = Math.max(2, w * 0.03); path(g, [[x - w / 2 + 6, base - y0 - 6], [x + w / 2 - 6, base - y1 + 6]]); g.stroke(); path(g, [[x + w / 2 - 6, base - y0 - 6], [x - w / 2 + 6, base - y1 + 6]]); g.stroke(); g.strokeRect(x - w / 2 + 2, base - y1 + 2, w - 4, y1 - y0 - 4);
  };
  if (mode === "plan") { g.strokeStyle = rgba(c, 0.8); g.lineWidth = 3; g.setLineDash([12, 10]); g.strokeRect(x - w / 2, base - 10 * u, w, 10 * u); g.setLineDash([]); for (let i = 0; i < 5; i++) { path(g, [[x - w / 2, base - i * 2 * u], [x + w / 2, base - (i + 1) * 2 * u]]); g.strokeStyle = rgba(c, 0.35); g.stroke(); } return; }
  if (mode === "claim") slab(0, h, "maybe");
  if (mode === "true") { glow(g, "#FFD9A0", 40, () => slab(0, h, "on")); }
  if (mode === "fake") { slab(0, truth * u, "on"); flat(truth * u, h); }
  if (mode === "settled") slab(0, truth * u, "on");
  if (mode === "fall") {
    slab(0, truth * u, "on");
    const r = rand(3), n = 5, fh = (h - truth * u) / n;
    for (let i = 0; i < n; i++) { g.save(); const y = base - truth * u - fh * (i + 0.5); g.translate((i % 2 ? 1 : -1) * w * (0.16 + i * 0.13), y - base + fh * 0.4 * i * -0.2 + (4 - i) * 14); g.translate(x, base); g.rotate((i % 2 ? 1 : -1) * (0.12 + i * 0.13)); g.translate(-x, -base); flat(-fh / 2, fh / 2); g.restore(); }
    for (let i = 0; i < 46; i++) { g.fillStyle = rgba("#D9C2A0", 0.1 + r() * 0.2); circle(g, x + (r() - 0.5) * w * 2.6, base - truth * u - r() * 60, 8 + r() * 34); g.fill(); }
    return;
  }
  if (mode !== "plan") { g.fillStyle = mix(c, "#FFFFFF", 0.25); g.fillRect(x - w / 2 - w * 0.04, base - (mode === "settled" ? truth * u : h) - u * 0.5, w * 1.08, u * 0.6); }
}
const X = (n, i, w = 1920, m = 130) => m + ((w - 2 * m) * (i + 0.5)) / n;
/** The whole street. `modes` says how much is known about each tower. */
function street(root, { hand = HAND, modes, line, w = 1920, h = 968, y = 112, base = 866, u = 14.4, tw = 190, names = true, size = 68, disc: ds = 58, claims = true, m, reveal, callers }) {
  const g = canvas(root, w, h, 0, y); sky(g, w, h, base);
  hand.forEach(([id, c, t], i) => { const mode = modes?.[id] ?? "claim"; if (mode !== "none") tower(g, X(hand.length, i, w, m), tw, base, u, c, t, id, mode); });
  if (line) { const ly = base - LINE * u - u * 0.5; g.strokeStyle = css("--jz-cyan"); g.lineWidth = w > 1000 ? 5 : 2; g.setLineDash(w > 1000 ? [22, 16] : [8, 6]); path(g, [[0, ly], [w, ly]]); g.stroke(); g.setLineDash([]); if (w > 1000) add(root, `<div class="abs num" data-over style="left:26px;top:${y + ly - 58}px;font-size:44px;color:${css("--jz-cyan")}">${LINE}</div>`); }
  hand.forEach(([id, c, t], i) => {
    const mode = modes?.[id] ?? "claim", x = X(hand.length, i, w, m), top = y + base - (mode === "fall" || mode === "settled" ? t : c) * u;
    if (names) add(root, `<div class="abs" style="left:${x}px;top:${y + base + 14}px;transform:translateX(-50%);display:flex;align-items:center;gap:12px;font-size:${hand.length > 8 ? 30 : 38}px">${hand.length > 8 ? "" : disc(id, ds)}${nm(id)}</div>`);
    if (claims && !["plan", "none", "fall", "settled"].includes(mode)) add(root, `<div class="abs num" style="left:${x}px;top:${top - size * 1.28}px;transform:translateX(-50%);font-size:${size}px;line-height:1;padding:0 ${size * 0.18}px;border-radius:${size * 0.16}px;background:rgba(10,8,30,.72)">${c}</div>`);
    if (callers?.[id]?.length) add(root, `<div class="abs" style="left:${x}px;top:${top + 22}px;transform:translateX(-50%);display:flex;flex-wrap:wrap;gap:6px;justify-content:center;width:${tw - 14}px" data-over>${callers[id].map((p) => disc(p, 56, { style: `outline:4px solid ${css("--jz-red")};` })).join("")}</div>`);
    if (mode === "plan") add(root, `<div class="abs" style="left:${x}px;top:${y + base - 14 * u}px;transform:translateX(-50%);font-size:32px;white-space:nowrap">${reveal?.includes(id) ? `<span class="pill" style="padding:4px 18px">${K.ICON.lock(28)} In</span>` : `<span class="t3">Thinking</span>`}</div>`);
  });
}
const FACT = (a, b) => `<div class="abs" style="left:0;right:0;top:140px;text-align:center"><div class="wide" style="font-size:64px;line-height:72px;text-shadow:0 3px 20px #000">${a}</div><div class="wide cyan" style="font-size:64px;line-height:72px;text-shadow:0 3px 20px #000">${b}</div></div>`;
const LIT = { ali: "true", maya: "true", priya: "true" };
const TV = {
  s1: (r) => { street(r, { modes: Object.fromEntries(HAND.map(([p]) => [p, "none"])) }); add(r, K.tvHead({ game, sub: "Hand 1 of 4" })); add(r, K.shout("Bonk, twelve seconds", 330, 120, "Play it in secret. Then tell us your score, or tell us a better one.")); },
  s2: (r) => { street(r, { modes: Object.fromEntries(HAND.map(([p]) => [p, "none"])) }); add(r, K.tvHead({ game, sub: "Hand 1 of 4", clock: [7, 12] })); add(r, K.shout("Eyes on your own phone", 360, 120, "No looking left. No looking right.")); },
  s3: (r) => { street(r, { modes: Object.fromEntries(HAND.map(([p]) => [p, "plan"])), reveal: ["priya", "ali", "maya", "kit"] }); add(r, K.tvHead({ game, sub: "Hand 1 of 4", clock: [6, 10] })); add(r, K.shout("What did you get?", 170, 104, "Four stories in, two to come")); },
  mid: (r) => { street(r, { line: true }); add(r, K.tvHead({ game, sub: "Hand 1 of 4", clock: [9, 15] })); add(r, FACT("Four of you say you beat 25.", "Two of you did.")); },
  s5: (r) => { street(r, { line: true, callers: CALLS }); add(r, K.tvHead({ game, sub: "Hand 1 of 4" })); add(r, K.shout("Everybody calls Jo", 160, 104)); },
  s6: (r) => { street(r, { modes: { ...LIT, sam: "fake" } }); add(r, K.tvHead({ game, sub: "Hand 1 of 4" })); add(r, K.shout("Nobody called Sam", 160, 104, "Sam said 31. Sam did 19. Sam keeps 31.")); },
  moment: (r) => { street(r, { modes: { ...LIT, sam: "fake", kit: "settled", jo: "fall" } }); add(r, K.tvHead({ game, sub: "Hand 1 of 4" })); add(r, `<div class="abs" style="left:60px;top:170px;width:1180px"><div class="wide" style="font-size:116px;line-height:124px;text-shadow:0 4px 30px #000">Jo said 36.</div><div class="wide" style="font-size:116px;line-height:124px;text-shadow:0 4px 30px #000">Jo did 9.</div></div>`); },
  s8: (r) => { street(r, { modes: { ...LIT, sam: "fake", kit: "settled", jo: "settled" }, names: false, claims: false, base: 640, u: 11 }); add(r, K.tvHead({ game, sub: "After hand 1 of 4" })); add(r, K.shout("Best story so far: Sam", 170, 88)); add(r, K.tvScores([["sam", 41], ["priya", 37], ["maya", 34], ["ali", 22], ["kit", 0], ["jo", 0]])); },
  twelve: (r) => { street(r, { hand: BIG, line: true, tw: 118, size: 56, m: 90, base: 880 }); add(r, K.tvHead({ game, sub: "Hand 2 of 4, 12 players", clock: [11, 15] })); add(r, FACT("Seven of you say you beat 25.", "Three of you did.")); },
};

/* ---- phones ---- */
const back = (root, w, h) => { const g = canvas(root, w, h); g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#0B0E26"], [1, "#2A1B49"]]); g.fillRect(0, 0, w, h); return g; };
const mine = (b, claim = 31) => `<div class="abs panel" style="left:16px;right:16px;bottom:${b}px;height:52px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;font-size:15px;white-space:nowrap"><span class="t2">Only you see this</span><span>You did <b class="num">19</b>, you said <b class="num">${claim}</b></span></div>`;
function calls(root, w, h, { online = false, on = ["jo", "kit"], score = 0, order = ["jo", "kit", "priya", "maya", "ali"] }) {
  back(root, w, h); const tall = h > 700, top = 52; let y = top;
  if (online) { const sh = tall ? 214 : 158; street(root, { w, h: sh, y: top, base: sh - 14, u: tall ? 3.6 : 2.5, tw: 40, names: false, size: 17, m: 10, line: true }); y += sh; }
  add(root, K.phHead({ game, left: 0.6, line: "Hand 1 of 4", score }));
  add(root, `<div class="abs" style="left:16px;right:16px;top:${y + (tall && !online ? 26 : online ? 10 : 14)}px"><div class="wide" style="font-size:${online ? 20 : 24}px;line-height:${online ? 25 : 30}px">Who’s telling stories?</div><div class="t2" style="font-size:15px;line-height:20px;margin-top:2px">${online ? "Four say over 25. Two did it." : "Two calls. Right is 5, wrong costs 5."}</div></div>`);
  y += online ? 66 : tall ? 104 : 80;
  const end = h - (tall ? 100 : 78), gap = online && !tall ? 6 : 8, rh = Math.min(76, (end - y - gap * 4) / 5);
  order.forEach((p, i) => { const c = HAND.find((q) => q[0] === p)[1], sel = on.includes(p); add(root, `<div class="abs panel" style="left:16px;right:16px;top:${y + i * (rh + gap)}px;height:${rh}px;border-radius:12px;display:flex;align-items:center;gap:12px;padding:0 8px 0 12px;${sel ? `box-shadow:inset 0 0 0 2px ${css("--jz-red")}` : ""}">${disc(p, 36)}<span style="font-size:17px">${nm(p)}</span><span class="num" style="margin-left:auto;font-size:24px">${c}</span><span style="width:84px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:15px;background:${sel ? css("--jz-red") : css("--jz-surface-2")};color:${sel ? css("--jz-on-gold") : css("--jz-text")}">${sel ? "Called" : "Call"}</span></div>`); });
  add(root, mine(tall ? 32 : 14));
}
function bonk(root, w, h) {
  const g = back(root, w, h), top = 52, gh = h - top; g.fillStyle = linear(g, 0, top, 0, h, [[0, "#3E8E4A"], [1, "#1D5A33"]]); g.fillRect(0, top, w, gh);
  const up = { 1: 1, 6: 1, 8: 2 };
  for (let i = 0; i < 12; i++) { const x = w * (0.2 + 0.3 * (i % 3)), y = top + 190 + Math.floor(i / 3) * 142; g.fillStyle = "#12381F"; g.beginPath(); g.ellipse(x, y, 46, 18, 0, 0, 7); g.fill(); if (up[i]) { const o = up[i] === 2 ? 26 : 0; g.save(); g.beginPath(); g.rect(x - 60, y - 110, 120, 112); g.clip(); g.fillStyle = "#A8713F"; rr(g, x - 32, y - 74 + o, 64, 100, 32); g.fill(); g.fillStyle = "#E9C79A"; g.beginPath(); g.ellipse(x, y - 28 + o, 19, 15, 0, 0, 7); g.fill(); g.fillStyle = "#1C1208"; circle(g, x - 12, y - 48 + o, 5); g.fill(); circle(g, x + 12, y - 48 + o, 5); g.fill(); g.beginPath(); g.ellipse(x, y - 35 + o, 7, 5, 0, 0, 7); g.fill(); g.restore(); } }
  add(root, K.phHead({ game, left: 0.58, line: "Bonk, just for you" })); add(root, `<div class="abs num" style="left:16px;top:64px;font-size:72px;line-height:72px">11</div><div class="abs" style="left:18px;top:134px;font-size:15px">in 5 seconds</div>`);
}
function say(root, w, h, claim = 31) {
  back(root, w, h); add(root, K.phHead({ game, left: 0.6, line: "Hand 1 of 4", score: 0 }));
  add(root, `<div class="abs" style="left:0;right:0;top:92px;text-align:center"><div class="t2" style="font-size:17px">You did <b class="num" style="color:${css("--jz-text")}">19</b></div><div class="wide" style="font-size:32px;line-height:38px;margin-top:6px">What will you say?</div></div>`);
  add(root, `<div class="abs num" style="left:0;right:0;top:230px;text-align:center;font-size:150px;line-height:150px">${claim}</div>`);
  const g = canvas(root, w, 120, 0, 420), x = (v) => 30 + ((w - 60) * v) / 40; g.lineWidth = 12; g.strokeStyle = css("--jz-surface-2"); path(g, [[x(0), 50], [x(40), 50]]); g.stroke(); g.strokeStyle = col("sam"); path(g, [[x(0), 50], [x(claim), 50]]); g.stroke(); g.fillStyle = "#fff"; circle(g, x(claim), 50, 18); g.fill(); g.lineWidth = 3; g.strokeStyle = css("--jz-text-2"); path(g, [[x(19), 28], [x(19), 72]]); g.stroke();
  add(root, `<div class="abs t2" style="left:${x(19)}px;top:498px;transform:translateX(-50%);font-size:15px">the truth</div><div class="abs t2" style="left:0;right:0;top:560px;text-align:center;font-size:15px;line-height:20px">Called on a lie, you keep nothing.<br>Say too little and you keep too little.</div>`);
  add(root, `<div class="ph-foot"><div class="btn gold">Say ${claim}</div></div>`);
}
const card = (o) => (r, w, h) => { back(r, w, h); add(r, K.phHead({ game, left: o.left ?? 1, line: "Hand 1 of 4", score: o.score })); add(r, K.phCard(o)); if (!o.quiet) add(r, K.eyes(26)); };
const ph = (w, h, draw) => ({ kind: "ph", w, h, draw }), P = (d) => ph(390, 844, d), T = (id) => ({ kind: "tv", draw: TV[id] });
export const frames = {
  "tv-mid": T("mid"), "tv-moment": T("moment"), "tv-twelve": T("twelve"),
  "phone-tv-375x667": ph(375, 667, (r, w, h) => calls(r, w, h, {})), "phone-tv-390x844": P((r, w, h) => calls(r, w, h, {})),
  "phone-online-375x667": ph(375, 667, (r, w, h) => calls(r, w, h, { online: true })), "phone-online-390x844": P((r, w, h) => calls(r, w, h, { online: true })),
  "phone-say-390x844": P(say),
  ...Object.fromEntries(["s1", "s2", "s3", "mid", "s5", "s6", "moment", "s8"].map((s, i) => [`story-${i + 1}-tv`, T(s)])),
  "story-1-ph": P(card({ title: "Hide your screen", sub: "Twelve seconds of Bonk.<br>Only you will see your score.", score: 0, quiet: true })),
  "story-2-ph": P(bonk), "story-3-ph": P(say), "story-4-ph": P((r, w, h) => calls(r, w, h, {})),
  "story-5-ph": P(card({ title: "Calls are in", sub: "You called Jo and Kit.<br>Nobody has called you.", score: 0 })),
  "story-6-ph": P(card({ title: "Got away with it", sub: "You keep all 31.<br>Try to look innocent.", score: 31 })),
  "story-7-ph": P(card({ title: "Two right calls", sub: "Jo was lying, and so was Kit.<br>10 more for you.", score: 41 })),
  "story-8-ph": P(card({ title: "41 this hand", sub: "Three hands to go.<br>They’ll be watching you now.", score: 41, quiet: true })),
};
