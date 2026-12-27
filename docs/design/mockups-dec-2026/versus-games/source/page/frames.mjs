// The words and controls over each render. "You" is the holder of the phone; Rowan is a made-up rival.
const COL = (f) => f > .75 ? "#2FBF71" : f > .5 ? "#8BD86A" : f > .25 ? "#F2D04B" : f > .1 ? "#F28C38" : "#E5484D";
const S = (d, v = 24) => `<svg viewBox="0 0 ${v} ${v}" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const MOTIF = {
  "Blast Maze": '<g fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><circle cx="13" cy="16.500" r="7.500"/><path d="M17.500 10l2.500-3M22 5.500h2M21.500 2.500v1M9.500 15a4 4 0 0 1 3-2.800"/></g>',
  Bluff: '<g fill="none" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round"><path d="M7 4h14l3 15H4z"/><path d="M3 23.500h22" stroke-linecap="round"/></g><circle cx="14" cy="12" r="2.200" fill="currentColor"/>',
  Spitfire: '<path fill="currentColor" d="M25 12.500c0-1.200-1.500-2-3.500-2h-5L11 3H8.500l2.600 7.500H6.500L4 7.500H2.200L3.500 12.500 2.200 17.500H4l2.500-3h4.600L8.500 22H11l5.500-7.500h5c2 0 3.500-.8 3.500-2z"/>',
};
const PIP = { 2: [[8, 8], [20, 20]], 3: [[8, 8], [14, 14], [20, 20]], 4: [[8, 8], [20, 8], [8, 20], [20, 20]], 5: [[8, 8], [20, 8], [14, 14], [8, 20], [20, 20]], 6: [[8, 7], [20, 7], [8, 14], [20, 14], [8, 21], [20, 21]] };
export const die = (n) => `<svg viewBox="0 0 28 28"><rect x="1.500" y="1.500" width="25" height="25" rx="6" fill="#f3efe4"/>${PIP[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.500" fill="#1a2038"/>`).join("")}</svg>`;
const REACH = S('<path d="M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500"/>'), BOMB = S('<circle cx="11" cy="14" r="7"/><path d="M15.500 8.500 18 6M20.500 4.500h.5M20 2v.5"/>'), KICK = S('<path d="M5 5l7 7-7 7M12.500 5l7 7-7 7"/>');
const ring = (n, f) => { const c = 2 * Math.PI * 20.5; return `<svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="20.500" fill="none" stroke="#1E2640" stroke-width="4"/><circle cx="23" cy="23" r="20.500" fill="none" stroke="${COL(f)}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 23 23)"/><g transform="translate(9 9)" color="#E2C07A">${MOTIF[n]}</g></svg>`; };
const cells = (n, of, c, hit = 0) => `<div class="cells">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? c : i < n + hit ? "x" : ""}"></i>`).join("")}</div>`;
const phone = (g, img, f, [a, b, of, ha = 0, hb = 0], body, cls = "", vs = null) => `<div class="phone"><div class="hd">${ring(g, f)}<div class="nm">${g}</div><div class="live">Live</div><div class="mn"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="4" r="1.800"/><circle cx="10" cy="10" r="1.800"/><circle cx="10" cy="16" r="1.800"/></svg></div></div><div class="play ${cls}" style="background-image:url(../../frames/render/${img}.webp)">${vs ?? `<div class="vs"><div><b>You</b>${cells(a, of, "y", ha)}</div><div><b>Rowan</b>${cells(b, of, "r", hb)}</div></div>`}${body}</div></div>`;
const over = (d) => `<svg class="over" viewBox="0 0 390 792" fill="none" stroke-linecap="round">${d}</svg>`;
const thumb = (x, y, r = 24, o = 1) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".24" stroke="#fff" stroke-width="2.500"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="#fff" fill-opacity=".92"/></g>`;
const slide = (x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0), t = (d) => `${(x1 - 26 * Math.cos(a) * 0 + 9 * Math.cos(a + d)).toFixed(1)} ${(y1 + 9 * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#fff" stroke-width="3" stroke-opacity=".55" stroke-dasharray="1 8"/>`; };
const press = (x, y) => `<circle cx="${x}" cy="${y}" r="36" stroke="#fff" stroke-opacity=".55" stroke-width="2.500"/>`;
const big = (t, s, go, tally = "", c = "") => `<div class="big"><b style="color:${c || "#EEF2FF"};font-size:${t.length > 9 ? 44 : t.length > 8 ? 48 : 54}px">${t}</b><span>${s}</span>${tally}<div class="go gold">${go}</div></div>`;
const tick = (ok) => `<svg viewBox="0 0 24 24" fill="none" stroke="${ok ? "#16C35B" : "#ff4d66"}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round">${ok ? '<path d="M5 13l4.500 4.500L19 7"/>' : '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'}</svg>`;

/* ---- Blast Maze: slide anywhere to walk, one small button to drop. The gold round its rim is the bombs you have left ---- */
const DX = 328, DY = 716, SX = 92, SY = 716;
const rim = (left, of) => Array.from({ length: of }, (_, i) => { const w = 360 / of, a = -90 + i * w + 7, b = -90 + (i + 1) * w - 7; return `<path d="${arcp(DX, DY, 47, a, b)}" stroke="${i < left ? "#E2C07A" : "#46568a"}" stroke-width="5"/>`; }).join("");
const maze = (left, of, th, dn) => `<div class="drop ${dn ? "dn" : ""}">${BOMB}</div>${over(rim(left, of) + th)}`;
const st = (dx, dy) => slide(SX, SY, SX + dx, SY + dy) + `<circle cx="${SX}" cy="${SY}" r="5" fill="#fff" fill-opacity=".6"/>` + thumb(SX + dx, SY + dy);
const pop = (p, t) => `<div class="pop" style="left:${p[0]}px;top:${p[1] - 34}px">${t}</div>`;
/* ---- Bluff: one line. Every bid in order, lowest first; slide it, tap the gold one, or call the lie ---- */
const word = (n) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][n];
const at5 = ([n, f], d) => { const i = n * 5 + f - 2 + d; return [Math.floor(i / 5), (i % 5) + 2]; };
const RY = 734, line = (on, th = "", { verb = "Bid", low = null, lie = 1 } = {}) => `<div class="line"><div class="rib">${[-1, 0, 1].map((d) => { const [n, f] = at5(on, d), no = low && n * 5 + f <= low[0] * 5 + low[1]; return `<span class="${d ? "" : "gold"} ${no ? "no" : ""}">${d ? "" : `<em>${verb}</em>`}${n}${die(f)}</span>`; }).join("")}</div><div class="lie ${lie ? "" : "off"}">Lie!</div></div>${over(th)}`;
const sides = (th = "", pick = "") => `<div class="line two2"><div class="tru ${pick === "t" ? "on" : ""}">True</div><div class="lie ${pick === "l" ? "on" : ""}">Lie!</div></div>${over(th)}`;
const swipe = (x0, x1) => slide(x0, RY + 14, x1, RY + 14) + thumb(x1, RY + 14, 22);
const call = (y, c, t, n, f, sm = "") => `<div class="call ${c}" style="top:${y}px">${t} ${word(n)}${die(f)}${sm ? `<small>${sm}</small>` : ""}</div>`;
/* ---- Spitfire: slide anywhere to steer. The ring fills by itself; lift your thumb and you have fired ---- */
const SKX = 196, SKY_ = 640, sky = (dx, dy, on = 1) => over(`<g style="filter:drop-shadow(0 0 1px #0b1a44) drop-shadow(0 0 3px #0b1a44) drop-shadow(0 0 9px #0b1a44)">` + (on ? slide(SKX, SKY_, SKX + dx, SKY_ + dy) + `<circle cx="${SKX}" cy="${SKY_}" r="5" fill="#fff" fill-opacity=".7"/>` + thumb(SKX + dx, SKY_ + dy) : `<circle cx="${SKX + dx}" cy="${SKY_ + dy}" r="24" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 7"/><circle cx="${SKX + dx}" cy="${SKY_ + dy}" r="36" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>`) + "</g>");
const P = (cx, cy, r, d) => [cx + r * Math.cos(d * Math.PI / 180), cy + r * Math.sin(d * Math.PI / 180)].map((v) => v.toFixed(1)).join(" ");
const arcp = (cx, cy, r, a, b) => `M${P(cx, cy, r, a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${P(cx, cy, r, b)}`;
/** The bead: three arcs round the one being aimed at, filled as it is held. */
const bead = (x, y, r, full, c, w = 6) => [0, 1, 2].map((i) => { const a = -90 + i * 120 + 6, k = Math.max(0, Math.min(1, full - i)); return `<path d="${arcp(x, y, r, a, a + 108)}" stroke="#04081a" stroke-opacity=".45" stroke-width="${w + 3}"/><path d="${arcp(x, y, r, a, a + 108)}" stroke="#fff" stroke-opacity=".55" stroke-width="${w * .55}"/>${k ? `<path d="${arcp(x, y, r, a, a + 108 * k)}" stroke="${c}" stroke-width="${w}"/>` : ""}`; }).join("");
const cone = (x, y, a, l, h, c) => `<path d="M${x} ${y}L${P(x, y, l, a - h)}L${P(x, y, l, a + h)}Z" fill="${c}" fill-opacity=".20" stroke="${c}" stroke-opacity=".55" stroke-width="1.500"/>`;
/* ---- TV ---- */
const tv = (g, img, clock, body, say, a, b, of, ea, eb, red = "") => `<div class="tv" style="background-image:url(../../frames/render/${img}.webp)">${body}<div class="top"><span class="g">JOULZ</span><span>${g}</span><span class="t ${red}">${clock}</span></div><div class="rt"><div class="live">Live</div><div class="code">joulz.uk<b>KBR7</b></div></div><div class="bar"><div class="p" style="--c:var(--you)"><b>Sam</b>${cells(a, of, "y")}<em>${ea}</em></div><div class="say">${say}</div><div class="p" style="--c:var(--riv)"><b>Rowan</b>${cells(b, of, "r")}<em>${eb}</em></div></div></div>`;
const who = (p, n, c, dy = 0) => `<div class="who" style="left:${p[0]}px;top:${p[1] + dy}px;--c:${c}">${n}</div>`;

export const FRAMES = (M) => {
  const m = (g, s) => { const o = M[g + "/" + s] ?? {}; const k = /^(play|win|loss|p\d+b?|[ho]\d)$/.test(s) ? 2 : 520 / 390; return Object.fromEntries(Object.entries(o).map(([n, p]) => [n, [p[0] / k, p[1] / k]])); };
  const sp = (s) => ({ you: [100, 300], rival: [290, 300], ...m("sky", s) }), Y = "#FFC04A", R = "#ff4d6a", GO = "#E2C07A"; const F = {}, B = "Blast Maze", U = "Bluff", K = "Spitfire";
  // Blast Maze
  const mk = (n) => m("maze", n);
  F["maze-play"] = phone(B, "maze/play", .52, [4, 2, 5], maze(1, 3, st(-46, 0)));
  F["maze-s1"] = phone(B, "maze/s1", 1, [5, 5, 5], `<div class="mid" style="top:300px;font-size:92px;line-height:92px">3</div>` + maze(2, 2, thumb(SX, SY)));
  F["maze-s2"] = phone(B, "maze/s2", .91, [5, 5, 5], pop([mk("s2").you[0] + 74, mk("s2").you[1] + 6], "Reach 3") + maze(2, 2, st(0, -46)));
  F["maze-s3"] = phone(B, "maze/s3", .74, [5, 5, 5], maze(1, 2, st(-46, 0) + press(DX, DY) + thumb(DX, DY), 1));
  F["maze-s4"] = phone(B, "maze/s4", .55, [4, 3, 5], maze(1, 3, st(46, 0)));
  F["maze-s5"] = phone(B, "maze/s5", .28, [2, 2, 5], `<div class="call r" style="top:56px;height:36px;font-size:17px">Walls closing in</div>` + maze(2, 3, st(-34, -34)));
  F["maze-s6"] = phone(B, "maze/s6", .12, [1, 0, 5, 0, 1], maze(3, 3, thumb(SX, SY)));
  F["maze-win"] = phone(B, "maze/win", .11, [2, 0, 5], big("Knockout", "Rowan’s last cell, with two of yours left", "Rematch", "", GO));
  F["maze-loss"] = phone(B, "maze/loss", .19, [0, 3, 5], big("Knocked out", "You took two of Rowan’s five cells", "Rematch"));
  // Bluff
  const CUP = [98, 560], look = thumb(...CUP) + press(...CUP), BY = 246;
  F["bluff-play"] = phone(U, "bluff/play", .46, [2, 3, 4], call(BY, "r", "Rowan bids", 4, 5) + line([5, 5], look + swipe(290, 246), { low: [4, 5] }));
  F["bluff-s1"] = phone(U, "bluff/s1", .50, [2, 2, 4], `<div class="call" style="top:${BY}px">Open in secret<small>5 s</small></div>` + line([3, 5], swipe(290, 246), { verb: "Open", lie: 0 }));
  F["bluff-s2"] = phone(U, "bluff/s2", .47, [2, 2, 4], call(BY, "r", "Rowan opened", 2, 6, "lower") + call(610, "y", "You opened", 3, 5));
  F["bluff-s3"] = phone(U, "bluff/s3", .43, [2, 2, 4], call(BY, "r", "Rowan bids", 4, 5) + line([5, 2], swipe(290, 246), { low: [4, 5] }));
  F["bluff-s4"] = phone(U, "bluff/s4", .41, [2, 2, 4], call(BY, "r", "Rowan bids", 4, 5) + `<div class="call" style="top:${BY + 54}px;height:34px;font-size:15px">Rowan sees you look</div>` + line([5, 5], look, { low: [4, 5] }));
  F["bluff-s5"] = phone(U, "bluff/s5", .37, [2, 2, 4], `<div class="mid" style="top:632px;color:#ff6b80">Lie!<small style="color:#EEF2FF">Rowan calls your five 5s</small></div>`);
  F["bluff-s6"] = phone(U, "bluff/s6", .34, [3, 2, 4], `<div class="mid" style="top:640px;color:#E2C07A;font-size:56px;line-height:60px">Five<small style="color:#EEF2FF">It was true. The hand is yours</small></div>`);
  F["bluff-win"] = phone(U, "bluff/win", .20, [4, 2, 4], big("You called it", "Four hands to two", "Rematch", "", GO));
  F["bluff-loss"] = phone(U, "bluff/loss", .16, [3, 4, 4], big("Caught out", "Three hands to four", "Rematch"));
  // Bluff at a full table
  const lead = (you, n, who_, c) => `<div class="vs"><div class="n"><b>You</b><i>${you}</i></div><div class="n"><b>${who_}<small>First</small></b><i style="color:${c}">${n}</i></div></div>`;
  const tags = (o, L) => L.map(([id, n, dx = 0]) => `<div class="tag" style="left:${o[id][0] + dx}px;top:${o[id][1] - 16}px">${n}</div>`).join("");
  { const o = m("bluff", "p6"); F["bluff-p6"] = phone(U, "bluff/p6", .62, [0, 0, 0], tags(o, [["nkechi", "Nkechi"], ["hana", "Hana"], ["rowan", "Rowan"], ["ali", "Ali"], ["jo", "Jo"]]) + call(62, "", "Jo bids", 4, 4) + line([5, 4], swipe(290, 246), { low: [4, 4] }), "", lead(4, 6, "Hana", "#76F4F4")); }
  { const o = m("bluff", "p6b"); F["bluff-p6b"] = phone(U, "bluff/p6b", .38, [0, 0, 0], tags(o, [["nkechi", "Nkechi"], ["hana", "Hana"], ["rowan", "Rowan"], ["ali", "Ali"], ["jo", "Jo"]]) + call(62, "r", "Ali calls Rowan’s", 6, 4) + sides(thumb(162, RY + 14, 22), "t"), "", lead(5, 7, "Hana", "#76F4F4")); }
  F["bluff-p16"] = phone(U, "bluff/p16", .30, [0, 0, 0], call(62, "r", "Oskar calls Lu’s", 6, 4) + sides(thumb(162, RY + 14, 22), "t"), "", lead(3, 5, "Kit", "#4fb4e8"));
  // Spitfire
  { const p = sp("play"); F["sky-play"] = phone(K, "sky/play", .46, [4, 3, 5], over(cone(p.you[0] + 38, p.you[1] - 16, -23, 250, 9, Y) + bead(...p.rival, 62, 1.55, Y)) + sky(34, -38)); }
  F["sky-s1"] = phone(K, "sky/s1", 1, [5, 5, 5], `<div class="mid" style="top:170px;font-size:44px">Fly<small>Nothing hits nose to nose</small></div>` + sky(0, 0));
  F["sky-s2"] = phone(K, "sky/s2", .86, [5, 5, 5], sky(16, -56));
  { const p = sp("s3"); F["sky-s3"] = phone(K, "sky/s3", .72, [5, 5, 5], over(cone(p.you[0] + 32, p.you[1] + 20, 31, 250, 9, Y) + bead(...p.rival, 60, .5, Y)) + sky(44, 32)); }
  { const p = sp("s4"); F["sky-s4"] = phone(K, "sky/s4", .66, [5, 3, 5, 0, 2], pop([p.rival[0], p.rival[1] - 34], "Two cells") + sky(50, -16, 0)); }
  { const p = sp("s5"); F["sky-s5"] = phone(K, "sky/s5", .30, [3, 2, 5], `<div class="edge"></div>` + over(cone(p.rival[0] + 36, p.rival[1] + 6, 8, 230, 9, R) + bead(...p.you, 60, 1.3, R)) + sky(-6, 56)); }
  F["sky-s6"] = phone(K, "sky/s6", .13, [1, 0, 5, 0, 1], sky(44, 26, 0));
  F["sky-win"] = phone(K, "sky/win", .13, [1, 0, 5], big("Shot down", "Rowan’s last cell, with one of yours left", "Rematch", "", GO));
  F["sky-loss"] = phone(K, "sky/loss", .22, [0, 2, 5], big("You’re hit", "You took three of Rowan’s five cells", "Rematch"));
  { const p = m("sky", "p8"); F["sky-p8"] = phone(K, "sky/p8", .44, [0, 0, 0], `<div class="edge half"></div>` + over(cone(p.sam[0] + 40, p.sam[1] - 10, -18, 250, 9, Y) + bead(...p.nkechi, 60, 1.35, Y) + cone(p.ali[0] + 28, p.ali[1] - 30, -46, 150, 9, R) + bead(...p.sam, 58, .7, R, 5)) + `<div class="tag" style="left:${p.nkechi[0]}px;top:${p.nkechi[1] - 66}px">Nkechi</div>` + sky(38, -30), "", lead(6, 7, "Hana", "#76F4F4")); }
  // TV
  const T = (k) => M[k + "/tv"];
  F["maze-tv"] = tv(B, "maze/tv", "0:41", who(T("maze").you, "Sam", Y, -14) + who(T("maze").rival, "Rowan", "#ff5670", -14), "Kicked. Two seconds left", 4, 3, 5, "3 bombs", "2 bombs");
  F["bluff-tv"] = tv(U, "bluff/tv", "0:58", `<div class="tvbid">Four${die(5)}</div>` + who(T("bluff").you, "Sam", Y, -118) + who(T("bluff").rival, "Rowan", "#ff5670", -118), "Rowan’s bid. Sam to answer", 2, 3, 4, "Looked twice", "Not looked");
  { const y = T("sky").you, r = T("sky").rival; F["sky-tv"] = tv(K, "sky/tv", "0:27", `<svg class="tov" viewBox="0 0 1920 1080" fill="none" stroke-linecap="round">${cone(y[0] + 190, y[1] - 42, -13, 900, 7, Y)}${bead(r[0], r[1], 262, 1.55, Y, 16)}</svg>` + who([y[0], y[1] - 150], "Sam", Y), "One cell. Let go, or hold on?", 3, 2, 5, "Aiming", "Turning", "red"); }
  // TVs with a room in them
  const C16 = { sam: ["Sam", Y], nkechi: ["Nkechi", "#E3945F"], bart: ["Bart", "#00C73F"], hana: ["Hana", "#76F4F4"], bilal: ["Bilal", "#A9ADC0"], kit: ["Kit", "#2fa8e8"], freya: ["Freya", "#FF87FF"], dev: ["Dev", "#C7CFFF"], rowan: ["Rowan", "#ff5670"], lu: ["Lu", "#97F700"], oskar: ["Oskar", "#F7DFB7"], ali: ["Ali", "#A385FF"], tamsin: ["Tamsin", "#FF6A52"], marcus: ["Marcus", "#F04CF0"], jo: ["Jo", "#8FC72A"], priya: ["Priya", "#EE78A8"] };
  const room = (g, img, clock, body, say, top, red = "") => tv(g, img, clock, body, say, 0, 0, 0, "", "", red).replace(/<div class="bar">.*$/s, `<div class="bar rm"><div class="say">${say}</div><div class="top5">${top.map(([id, n], i) => `<div style="--c:${C16[id][1]}"><em>${i + 1}</em><b>${C16[id][0]}</b><i>${n}</i></div>`).join("")}</div></div></div>`);
  const names = (o, dy = {}, base = -26) => Object.keys(C16).filter((k) => o[k]).map((k) => who([Math.max(70, Math.min(1850, o[k][0])), o[k][1]], C16[k][0], C16[k][1], dy[k] ?? base)).join("");
  { const o = M["bluff/tv6"]; F["bluff-tv6"] = room(U, "bluff/tv6", "0:51", names(o, {}, -92) + `<div class="tvbid" style="top:690px">Five${die(4)}</div>`, "Nkechi calls Sam a liar. Pick a side", [["hana", 6], ["sam", 5], ["jo", 4], ["rowan", 3]]); }
  { const o = M["bluff/tv16"]; F["bluff-tv16"] = room(U, "bluff/tv16", "0:22", names(o, {}, -52) + `<div class="cnt"><b>Six${die(4)}</b><span>It was true. <i class="t">Seven</i> backed it, <i class="l">seven</i> called it a lie</span></div>`, "Lu’s bid stands. Three cells", [["lu", 6], ["kit", 6], ["hana", 5], ["sam", 4]], "red"); }
  { const o = M["sky/tv8"]; F["sky-tv8"] = room(K, "sky/tv8", "0:41", `<svg class="tov" viewBox="0 0 1920 1080" fill="none" stroke-linecap="round">${cone(o.sam[0] + 150, o.sam[1] - 30, -14, 560, 7, Y)}${bead(o.nkechi[0], o.nkechi[1], 172, 1.6, Y, 12)}${cone(o.ali[0] + 100, o.ali[1] - 70, -32, 430, 7, "#A385FF")}${bead(o.sam[0], o.sam[1], 176, .7, "#A385FF", 9)}</svg>` + names(o, { sam: 236, ali: 170, bilal: 150, nkechi: -186 }, -106), "Ali has Sam. Sam has Nkechi", [["hana", 7], ["sam", 6], ["nkechi", 6], ["ali", 4]]); }
  const two = (n, pos, id, sub, v) => `<div class="vs"><div class="n"><b>You<small style="text-align:left">${pos}</small></b><i>${n}</i></div><div class="n"><b>${C16[id][0]}<small>${sub}</small></b><i style="color:${C16[id][1]}">${v}</i></div></div>`;
  // Sixteen in one sky: a phone follows its own plane, the TV follows the best chase, and a strip shows the whole sky
  const edge = (y, name, c, side = "l") => `<div class="ed ${side}" style="top:${y}px;color:${c}"><svg width="17" height="30" viewBox="0 0 17 30"><path d="M14.500 2.500 3 15l11.500 12.500Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg><b>${name}</b></div>`;
  { const p = m("sky", "o1"); F["sky-o1"] = phone(K, "sky/o1", .44, [0, 0, 0], `<div class="edge half"></div>` + over(cone(p.sam[0] + 40, p.sam[1] - 10, -20, 250, 9, Y) + bead(...p.lu, 60, 1.35, Y) + bead(...p.sam, 58, .7, R, 5)) + `<div class="tag" style="left:${p.lu[0]}px;top:${p.lu[1] - 66}px">Lu</div>` + edge(p.sam[1] + 74, "Ali", "#ff4d6a") + sky(38, -30), "", two(7, "4th", "hana", "First", 9)); }
  { const p = m("sky", "o2"); F["sky-o2"] = phone(K, "sky/o2", .38, [0, 0, 0], `<div class="edge half"></div>` + over(cone(p.sam[0] + 40, p.sam[1] - 6, -12, 250, 9, Y) + bead(...p.marcus, 60, .8, Y) + cone(p.bart[0] + 28, p.bart[1] - 30, -46, 150, 9, R) + bead(...p.sam, 58, .5, R, 5)) + `<div class="tag" style="left:${p.marcus[0]}px;top:${p.marcus[1] - 66}px">Marcus</div>` + sky(40, -18), "", two(8, "3rd", "hana", "First", 10)); }
  { const p = m("sky", "o3"); F["sky-o3"] = phone(K, "sky/o3", .61, [0, 0, 0], edge(p.sam[1] - 46, "Dev", "#fff", "r") + sky(36, -20), "", two(4, "6th", "hana", "First", 6)); }
  const POS = { sam: [-3.4, 1.2], lu: [3.2, 2.9], ali: [-9.8, -1.6], kit: [11.0, 6.2], dev: [6.4, -4.6], oskar: [-16.6, 6.4], hana: [-23.4, 1.4], nkechi: [-17.6, -3.6], jo: [-30.0, 5.8], priya: [-36.2, 1.0], bilal: [-28.6, -6.0], freya: [18.4, 1.2], marcus: [24.6, 5.4], bart: [30.4, .2], rowan: [36.0, 5.0], tamsin: [22.0, -5.6] }, strip = (cam, half) => { const X = (x) => (x + 41) / 82 * 1824, H = (z) => 50 - z * 4.2; return `<svg class="strip" viewBox="0 0 1824 100"><rect width="1824" height="100" rx="12" fill="#080D22" fill-opacity=".94"/><rect x="${X(cam - half)}" y="4" width="${X(2 * half - 41)}" height="92" rx="8" fill="#fff" fill-opacity=".10" stroke="#fff" stroke-width="3"/>${Object.entries(POS).map(([k, [x, z]]) => `<circle cx="${X(x)}" cy="${H(z)}" r="${k === "hana" ? 14 : 11}" fill="${C16[k][1]}"${k === "hana" ? ' stroke="#fff" stroke-width="4"' : ""}/>`).join("")}</svg>`; };
  { const o = M["sky/tvone"]; F["sky-tvone"] = room(K, "sky/tvone", "0:41", `<svg class="tov" viewBox="0 0 1920 1080" fill="none" stroke-linecap="round">${cone(o.sam[0] + 150, o.sam[1] - 30, -14, 560, 7, Y)}${bead(o.lu[0], o.lu[1], 172, 1.6, Y, 12)}${cone(o.ali[0] + 100, o.ali[1] - 70, -32, 430, 7, "#A385FF")}${bead(o.sam[0], o.sam[1], 176, .7, "#A385FF", 9)}</svg>` + names(o, { sam: 236, ali: 138, lu: -186, kit: 142 }, -106) + strip(0, 14), "Ali has Sam. Sam has Lu", [["hana", 9], ["lu", 8], ["kit", 8], ["sam", 7]]); }
  { const o = M["sky/tvall"]; F["sky-tvall"] = room(K, "sky/tvall", "1:27", names(o, {}, -40), "Sixteen in one sky", []).replace('<div class="top5"></div>', "").replace('class="bar rm"', 'class="bar all"'); }
  // Nine to sixteen in Spitfire, the other way: two skies at once, then the top half of each meet
  const UP = [["hana", "sam", "nkechi", "kit"], ["lu", "oskar", "freya", "marcus"]], shift = (o, dx) => Object.fromEntries(Object.entries(o).map(([k, [x, y]]) => [k, [x + dx, y]]));
  { const a = M["sky/tvdawn"], b = shift(M["sky/tvdusk"], 960); F["sky-tvsplit"] = tv(K, "sky/tvdawn", "0:50", `<div class="duskhalf" style="background-image:url(../../frames/render/sky/tvdusk.webp)"></div><div class="cut"></div>` + names({ ...a, ...b }, {}, -44), "", 0, 0, 0, "", "").replace('class="tv"', 'class="tv sp"').replace(/<div class="bar">.*$/s, `<div class="bar eq"><div class="say">Dawn sky</div><div class="say">Dusk sky</div></div></div>`); }
  { const o = M["sky/tvheat"], L = [["hana", 6], ["sam", 5], ["nkechi", 4], ["kit", 4], ["ali", 3]]; F["sky-tvheat"] = room(K, "sky/tvheat", "0:04", names(o, { ali: 190, kit: 170, sam: 150, hana: 165 }, -96), "Kit takes the last place up", L, "red").replace("<span>Spitfire</span>", "<span>Spitfire, Dawn sky</span>").replace('<div style="--c:#A385FF"><em>5', '<u></u><div class="out" style="--c:#A385FF"><em>5'); }
  { const o = M["sky/tvfinal"], side = (L) => `<div>${L.map((k) => `<b style="color:${C16[k][1]}">${C16[k][0]}</b>`).join("")}</div>`; F["sky-tvfinal"] = tv(K, "sky/tvfinal", "0:55", names(o, {}, -56), "", 0, 0, 0, "", "").replace(/<div class="bar">.*$/s, `<div class="bar meet">${side(UP[0])}<div class="say">The final</div>${side(UP[1])}</div></div>`); }
  { const p = m("sky", "h1"); F["sky-h1"] = phone(K, "sky/h1", .44, [0, 0, 0], over(cone(p.sam[0] + 40, p.sam[1] - 14, -24, 250, 9, Y) + bead(...p.kit, 60, 1.3, Y)) + `<div class="tag" style="left:${p.kit[0]}px;top:${p.kit[1] - 66}px">Kit</div>` + sky(38, -30), "", two(2, "5th", "kit", "Last place up", 3)); }
  F["sky-h2"] = phone(K, "sky/h2", 1, [0, 0, 0], `<div class="mid up" style="top:500px">You’re up<small>Second in the Dawn sky. The final is next</small></div>`, "", two(5, "2nd", "hana", "First", 6));
  { const p = m("sky", "h3"); F["sky-h3"] = phone(K, "sky/h3", .36, [0, 0, 0], `<div class="edge half"></div>` + over(cone(p.sam[0] + 40, p.sam[1] - 10, -20, 250, 9, Y) + bead(...p.oskar, 60, 1.35, Y) + cone(p.lu[0] + 28, p.lu[1] - 30, -45, 150, 9, R) + bead(...p.sam, 58, .7, R, 5)) + `<div class="tag" style="left:${p.oskar[0]}px;top:${p.oskar[1] - 66}px">Oskar</div>` + sky(38, -30), "", two(3, "2nd", "lu", "First", 4)); }
  F["sky-h4"] = phone(K, "sky/h4", .97, [0, 0, 0], `<div class="mid up" style="top:478px">Fly for ninth<small>So close. One cell short of the final</small></div>` + sky(0, 0), "", two(0, "Start again", "tamsin", "Dusk sky", 0));
  return F;
};
