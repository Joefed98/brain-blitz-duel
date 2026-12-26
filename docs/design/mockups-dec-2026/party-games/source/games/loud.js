// Loudspeller: each phone holds a few letters. The room spells by shouting; a word is only as good as everyone's timing.
import * as K from "../kit.js";
const { css, rgba, col, nm, disc, at, mid, add, canvas, glow, radial, linear, path, circle, rr, rand, mix } = K;
const game = { name: "Loudspeller", motif: "loud", get colour() { return css("--category-word"); } };
const A = { name: "Volt", ids: ["sam", "priya", "kit"] }, B = { name: "Surge", ids: ["ali", "jo", "maya"] };
const DEAL = ["TEIGS", "HNALO", "URDMC"], SWAP = ["HRNES", "TULAD", "OCGIM"];
const holder = (team, ch, deal = DEAL) => team.ids[deal.findIndex((d) => d.includes(ch))];

/** One speaker: a cone with its letter on the cap, edged in its owner's colour. */
function speaker(g, x, y, s, { c, on = true, hot = false }) {
  g.save();
  g.fillStyle = linear(g, x, y - s / 2, x, y + s / 2, [[0, on ? "#26345F" : "#141C36"], [1, on ? "#141C38" : "#0D1326"]]); rr(g, x - s / 2, y - s / 2, s, s, s * 0.14); g.fill();
  g.lineWidth = s * 0.045; g.strokeStyle = on ? c : rgba("#B5C6DD", 0.18); rr(g, x - s / 2 + s * 0.03, y - s / 2 + s * 0.03, s * 0.94, s * 0.94, s * 0.12); g.stroke();
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = rgba("#B5C6DD", on ? 0.4 : 0.15); circle(g, x + dx * s * 0.39, y + dy * s * 0.39, s * 0.022); g.fill(); }
  const f = g.createRadialGradient(x, y - s * 0.05, s * 0.05, x, y, s * 0.4); f.addColorStop(0, on ? mix(c, "#0A1024", 0.35) : "#10182E"); f.addColorStop(0.62, on ? mix(c, "#0A1024", 0.72) : "#0C1224"); f.addColorStop(1, "#070B16"); g.fillStyle = f; circle(g, x, y, s * 0.4); g.fill();
  g.strokeStyle = rgba("#EEF2FF", on ? 0.16 : 0.06); g.lineWidth = s * 0.012; for (const k of [0.4, 0.34, 0.285]) { circle(g, x, y, s * k); g.stroke(); }
  if (hot) glow(g, c, 30, () => { g.strokeStyle = c; g.lineWidth = s * 0.03; circle(g, x, y, s * 0.4); g.stroke(); });
  g.fillStyle = on ? c : "#1B2647"; circle(g, x, y, s * 0.225); g.fill(); g.fillStyle = rgba("#ffffff", on ? 0.2 : 0.05); g.beginPath(); g.ellipse(x - s * 0.05, y - s * 0.1, s * 0.12, s * 0.07, -0.4, 0, 7); g.fill();
  g.restore();
}
const letter = (x, y, s, ch, on = true, id) => mid(x, y, `<span class="up" style="font-weight:900;font-stretch:112%;font-size:${s}px;line-height:1;color:${on ? (id ? K.ink(id) : css("--jz-bg")) : css("--jz-text-2")}">${ch.toLowerCase()}</span>`);
const waves = (g, x, y, c, n = 4, r0 = 120, dr = 62) => { for (let i = 0; i < n; i++) { g.strokeStyle = rgba(c, 0.4 - i * 0.09); g.lineWidth = 9 - i * 1.6; for (const a of [-Math.PI / 2, Math.PI / 2]) { g.beginPath(); g.arc(x, y, r0 + i * dr, a - 0.6, a + 0.6); g.stroke(); } } };
function room(g, w, h) {
  g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#070B18"], [1, "#0E1630"]]); g.fillRect(0, 0, w, h);
  const r = rand(9), s = 150; for (let x = 0; x < w + s; x += s) for (let y = 0; y < h + s; y += s) { g.fillStyle = rgba("#1A2547", 0.32 + r() * 0.2); rr(g, x + 5, y + 5, s - 10, s - 10, 16); g.fill(); g.fillStyle = rgba("#070B16", 0.55); circle(g, x + s / 2, y + s / 2, s * 0.36); g.fill(); g.strokeStyle = rgba("#4D6BB8", 0.1); g.lineWidth = 3; circle(g, x + s / 2, y + s / 2, s * 0.24); g.stroke(); }
  radial(g, w * 0.25, h * 0.4, w * 0.36, [[0, rgba("#4D8CFF", 0.2)], [1, rgba("#4D8CFF", 0)]], [0, 0, w, h]); radial(g, w * 0.75, h * 0.4, w * 0.36, [[0, rgba("#FF6BD6", 0.13)], [1, rgba("#FF6BD6", 0)]], [0, 0, w, h]);
}
/** One team's half: the word on the speakers, the players and their letters, the last words and the points. */
function half(root, x0, team, { word = "", target, deal = DEAL, points, last = [], fizz, wide = 960, big }) {
  const g = canvas(root, wide, 968, x0, 112), show = target ?? word, n = Math.max(3, show.length), s = Math.min(big ?? 172, (wide - 110) / n - 12), cx = wide / 2, y = 330;
  if (word) waves(g, cx, y, col(holder(team, word.at(-1), deal)), 3, 150, 54);
  const px = (i) => cx + (i - (show.length - 1) / 2) * (s + 12);
  [...show].forEach((ch, i) => { const on = i < word.length, id = holder(team, ch, deal), bad = fizz === i; speaker(g, px(i), y, s, { c: bad ? css("--jz-loss") : col(id), on, hot: i === word.length - 1 }); });
  add(root, [...show].map((ch, i) => letter(x0 + px(i), 112 + y, s * 0.32, ch, i < word.length, holder(team, ch, deal))).join(""));
  if (!show.length) for (let i = -1; i < 2; i++) speaker(g, cx + i * (s + 12), y, s, { c: "#fff", on: false });
  add(root, `<div class="abs" style="left:${x0 + 48}px;top:140px;right:${1920 - x0 - wide + 48}px;display:flex;align-items:center;gap:18px"><span class="wide" style="font-size:48px">${team.name}</span><span class="num" style="margin-left:auto;font-size:72px;line-height:1">${points}</span><span class="t2" style="font-size:30px">of 150</span></div>`);
  if (last.length) add(root, `<div class="abs" style="left:${x0}px;width:${wide}px;top:${112 + y + 160}px;display:flex;gap:14px;justify-content:center">${last.map(([w, p]) => `<span class="pill" style="font-size:32px;padding:8px 22px">${w} <b class="num">+${p}</b></span>`).join("")}</div>`);
  // The players and what they hold
  const two = team.ids.length > 4, per = two ? Math.ceil(team.ids.length / 2) : team.ids.length, pw = (wide - 96 - 16 * (per - 1)) / per;
  if (two) { team.ids.forEach((id, i) => { const x = 48 + (i % per) * (pw + 16), top = 634 + Math.floor(i / per) * 160, next = target && word.length < target.length && holder(team, target[word.length], deal) === id; g.fillStyle = css("--jz-surface"); rr(g, x, top, pw, 146, 16); g.fill(); if (next) { g.strokeStyle = col(id); g.lineWidth = 6; g.stroke(); }
    add(root, at(x0 + x + 16, 112 + top + 10, `<span style="display:flex;align-items:center;gap:12px;font-size:32px">${disc(id, 56)}${nm(id)}</span>`));
    [...deal[i]].forEach((ch, k) => { const kx = x + 44 + k * 64, ky = top + 106, lit = next && ch === target[word.length]; g.fillStyle = lit ? col(id) : css("--jz-surface-2"); rr(g, kx - 28, ky - 28, 56, 56, 10); g.fill(); add(root, `<div class="abs up" style="left:${x0 + kx}px;top:${112 + ky}px;transform:translate(-50%,-50%);font-size:36px;font-weight:900;color:${lit ? K.ink(id) : css("--jz-text")}">${ch.toLowerCase()}</div>`); }); }); return; }
  team.ids.forEach((id, i) => { const x = 48 + i * (pw + 16), next = target && word.length < target.length && holder(team, target[word.length], deal) === id; const top = 690;
    g.fillStyle = css("--jz-surface"); rr(g, x, top, pw, 238, 18); g.fill(); if (next) { g.strokeStyle = col(id); g.lineWidth = 6; g.stroke(); }
    add(root, at(x0 + x + 20, 112 + top + 18, `<span style="display:flex;align-items:center;gap:14px;font-size:38px">${disc(id, 62)}${nm(id)}</span>`));
    const L = deal[i], ks = Math.min(58, (pw - 40) / L.length - 8); [...L].forEach((ch, k) => { const kx = x + pw / 2 + (k - (L.length - 1) / 2) * (ks + 8), ky = top + 152, lit = next && ch === target[word.length]; g.fillStyle = lit ? col(id) : css("--jz-surface-2"); rr(g, kx - ks / 2, ky - ks / 2, ks, ks * 1.16, 10); g.fill(); add(root, `<div class="abs up" style="left:${x0 + kx}px;top:${112 + ky + 5}px;transform:translate(-50%,-50%);font-size:${Math.max(30, ks * 0.62)}px;font-weight:900;color:${lit ? K.ink(id) : css("--jz-text")}">${ch.toLowerCase()}</div>`); }); });
}
const TVB = (r, sub, clock) => { room(canvas(r, 1920, 968, 0, 112), 1920, 968); add(r, K.tvHead({ game, sub, clock })); };
const split = (r) => { const g = canvas(r, 1920, 968, 0, 112); g.fillStyle = css("--jz-line"); g.fillRect(958, 40, 4, 880); };
const TV = {
  s1: (r) => { TVB(r, "Two teams, the same letters"); half(r, 0, A, { points: 0 }); half(r, 960, B, { points: 0 }); split(r); add(r, K.shout("Your phone is five letters", 560, 76)); },
  s2: (r) => { TVB(r, "Two teams, the same letters", [82, 90]); half(r, 0, A, { word: "TEA", points: 3, last: [["Ten", 3]] }); half(r, 960, B, { word: "SO", target: "SOAR", points: 5, last: [["Hand", 5]] }); split(r); },
  s3: (r) => { TVB(r, "Two teams, the same letters", [64, 90]); half(r, 0, A, { word: "", target: "THUNDER", points: 26, last: [["Garden", 12], ["Aloud", 8]] }); half(r, 960, B, { word: "STR", target: "STREAM", points: 21, last: [["Chart", 8]] }); split(r); add(r, `<div class="abs" style="left:48px;width:864px;top:216px;text-align:center;font-size:40px">Sam calls <b>thunder</b></div>`); },
  mid: (r) => { TVB(r, "Two teams, the same letters", [58, 90]); half(r, 0, A, { word: "THUND", target: "THUNDER", points: 26, last: [["Garden", 12], ["Aloud", 8]] }); half(r, 960, B, { word: "MA", target: "MASTER", points: 33, last: [["Stream", 12], ["Chart", 8]] }); split(r); },
  s5: (r) => { TVB(r, "Two teams, the same letters", [49, 90]); half(r, 0, A, { word: "", target: "", points: 43, last: [["Thunder", 17], ["Garden", 12]] }); half(r, 960, B, { word: "CHAL", target: "CHAL", fizz: 3, points: 45, last: [["Master", 12], ["Stream", 12]] }); split(r); add(r, `<div class="abs" style="left:1008px;width:864px;top:216px;text-align:center;font-size:42px;display:flex;gap:14px;justify-content:center;align-items:center">${K.ICON.cross(48)} Jo jumped in. They wanted chart.</div>`); },
  s6: (r) => { TVB(r, "Letters on the move", [45, 90]); half(r, 0, A, { points: 43, deal: SWAP }); half(r, 960, B, { points: 45, deal: SWAP }); split(r); add(r, K.shout("All change", 560, 110)); },
  moment: (r) => { TVB(r, "Letters on the move", [6, 90]); const g = canvas(r, 1920, 968, 0, 112); radial(g, 960, 440, 1000, [[0, rgba("#4D8CFF", 0.35)], [1, rgba("#4D8CFF", 0)]], [0, 0, 1920, 968]); waves(g, 960, 440, "#EEF2FF", 5, 170, 70);
    const w = "THUNDERCLOUD", s = 140; [...w].forEach((ch, i) => { const id = holder(A, ch, SWAP), x = 960 + (i - 5.5) * (s + 10); speaker(g, x, 440 + Math.sin(i * 0.9) * 10, s, { c: col(id), hot: true }); add(r, letter(x, 552 + Math.sin(i * 0.9) * 10, s * 0.32, ch, true, id)); });
    add(r, `<div class="abs" style="left:0;right:0;top:170px;text-align:center"><div class="wide" style="font-size:92px;line-height:1.05">Twelve letters. Three people.</div></div>` + `<div class="abs" style="left:0;right:0;top:760px;text-align:center"><div class="num" style="font-size:150px;line-height:1">+45</div><div style="margin-top:24px;display:flex;gap:44px;justify-content:center;font-size:44px">${[["sam", 4], ["priya", 6], ["kit", 2]].map(([p, n]) => `<span style="display:flex;gap:16px;align-items:center">${disc(p, 84)}${nm(p)} ${n}</span>`).join("")}</div></div>`); },
  s8: (r) => { TVB(r, "Time"); add(r, K.shout("Volt out-spell Surge", 200, 116, "131 points to 104")); const g = canvas(r, 1920, 968, 0, 112); [..."THUNDERCLOUD"].forEach((ch, i) => { const id = holder(A, ch, SWAP), x = 960 + (i - 5.5) * 104; speaker(g, x, 410, 96, { c: col(id) }); add(r, letter(x, 522, 31, ch, true, id)); }); add(r, `<div class="abs t2" style="left:0;right:0;top:590px;text-align:center;font-size:38px">Word of the round</div>` + K.tvScores([["priya", 175], ["sam", 172], ["kit", 167], ["maya", 146], ["ali", 142], ["jo", 133]])); },
  twelve: (r) => { const a = { name: "Volt", ids: ["sam", "priya", "kit", "theo", "zara", "noor"] }, b = { name: "Surge", ids: ["ali", "jo", "maya", "finn", "leo", "ivy"] }, d = ["TEW", "HIN", "USL", "NDA", "DOR", "ERG"]; TVB(r, "12 players, three letters each", [37, 90]); half(r, 0, a, { word: "SHOUL", target: "SHOULDER", deal: d, points: 74, last: [["Wonder", 12]] }); half(r, 960, b, { word: "THE", target: "THEATRE", deal: d, points: 68, last: [["Island", 12], ["Outside", 17]] }); split(r); },
};

/* ---- phones ---- */
const back = (root, w, h) => { const g = canvas(root, w, h); g.fillStyle = linear(g, 0, 0, 0, h, [[0, "#070B18"], [1, "#121C3E"]]); g.fillRect(0, 0, w, h); return g; };
function keys(root, w, h, { letters = "TEIGS", me = "sam", word = "THUND", target = "THUNDER", online = false, score = 26, left = 0.64, note = "Your letter is next", hint = "e", line = "Volt 26, Surge 33" }) {
  const g = back(root, w, h), tall = h > 700, top = 52; let y = top + 14;
  add(root, K.phHead({ game, left, line, score }));
  const n = Math.max(target.length, 1), s = Math.min(online ? 46 : 40, (w - 32) / n - 5), wy = y + (online ? (tall ? 60 : 46) : 30);
  if (online) add(root, `<div class="abs" style="left:16px;right:16px;top:${y - 2}px;display:flex;justify-content:space-between;font-size:15px"><span>Sam called <b>thunder</b></span><span class="t2">Surge: master</span></div>`);
  [...target].forEach((ch, i) => { const id = holder(A, ch), x = w / 2 + (i - (n - 1) / 2) * (s + 5); speaker(g, x, wy + 4, s, { c: col(id), on: i < word.length }); add(root, letter(x, wy + 4, Math.max(14, s * 0.36), ch, i < word.length, id)); });
  y = wy + s / 2 + 18;
  if (online) { // your team's letters: in the room you'd just shout
    const cw = (w - 40) / 2; ["priya", "kit"].forEach((id, i) => add(root, `<div class="abs panel" style="left:${16 + i * (cw + 8)}px;top:${y}px;width:${cw}px;height:${tall ? 88 : 70}px;border-radius:12px;padding:${tall ? 12 : 8}px 10px"><div style="display:flex;align-items:center;gap:8px;font-size:15px">${disc(id, 26)}${nm(id)}</div><div class="up" style="font-size:20px;font-weight:900;letter-spacing:.16em;margin-top:${tall ? 8 : 3}px">${DEAL[A.ids.indexOf(id)].toLowerCase()}</div></div>`)); y += (tall ? 88 : 70) + 12;
  } else { add(root, `<div class="abs" style="left:0;right:0;top:${y}px;text-align:center;font-size:17px">${note}</div>`); y += 38; }
  const foot = tall ? 104 : 88, H = h - foot - y, gap = 12, rows = [letters.slice(0, 2), letters.slice(2, 4), letters.slice(4)];
  const sz = Math.min((H - gap * 3) / 3, (w - 32 - gap) / 2), y0 = y + (H - gap * 2 - sz * 3) / 2;
  rows.forEach((row, ri) => [...row].forEach((ch, i) => { const kx = w / 2 + (i - (row.length - 1) / 2) * (sz + gap), ky = y0 + sz / 2 + ri * (sz + gap); speaker(g, kx, ky, sz, { c: col(me), hot: !!hint && ch.toLowerCase() === hint }); add(root, letter(kx, ky, sz * 0.3, ch, true, me)); }));
  add(root, `<div class="abs" style="left:16px;right:16px;bottom:${tall ? 30 : 18}px;display:flex;gap:10px">${online ? `<div class="btn" style="flex:1">Call a word</div>` : ""}<div class="btn gold" style="flex:1">Send it</div></div>`);
}
const card = (o) => (r, w, h) => { back(r, w, h); add(r, K.phHead({ game, left: o.left ?? 1, line: o.line ?? "", score: o.score ?? 0 })); add(r, K.phCard(o)); };
const ph = (w, h, draw) => ({ kind: "ph", w, h, draw }), P = (d) => ph(390, 844, d), T = (id) => ({ kind: "tv", draw: TV[id] }), Kp = (o) => P((r, w, h) => keys(r, w, h, o));
export const frames = {
  "tv-mid": T("mid"), "tv-moment": T("moment"), "tv-twelve": T("twelve"),
  "phone-tv-375x667": ph(375, 667, (r, w, h) => keys(r, w, h, {})), "phone-tv-390x844": Kp({}),
  "phone-online-375x667": ph(375, 667, (r, w, h) => keys(r, w, h, { online: true })), "phone-online-390x844": Kp({ online: true }),
  ...Object.fromEntries(["s1", "s2", "s3", "mid", "s5", "s6", "moment", "s8"].map((s, i) => [`story-${i + 1}-tv`, T(s)])),
  "story-1-ph": Kp({ line: "Volt 0, Surge 0", word: "", target: "", note: "These are yours. Learn them.", hint: "", score: 0, left: 1 }),
  "story-2-ph": Kp({ line: "Volt 3, Surge 5", word: "TEA", target: "TEA", note: "Send it, or keep going", hint: "", score: 3, left: 0.9 }),
  "story-3-ph": Kp({ line: "Volt 26, Surge 21", word: "", note: "You start it", hint: "t", left: 0.71 }), "story-4-ph": Kp({}),
  "story-5-ph": Kp({ line: "Volt 43, Surge 45", word: "", target: "", note: "Go again. What have we got?", hint: "", score: 43, left: 0.54 }),
  "story-6-ph": Kp({ line: "Volt 43, Surge 45", letters: SWAP[0], word: "", target: "", note: "New letters. Say them out loud.", hint: "", score: 43, left: 0.5 }),
  "story-7-ph": P(card({ title: "Twelve letters", sub: "Four of them were yours.<br>45 for the team.", score: 131, left: 0.07, line: "Volt 131, Surge 104" })),
  "story-8-ph": P(card({ title: "172", sub: "131 for the team, 41 for your timing.<br>2nd this round.", score: 172, line: "Round over" })),
};
