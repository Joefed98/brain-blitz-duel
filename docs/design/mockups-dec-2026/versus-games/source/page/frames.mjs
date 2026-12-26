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
const phone = (g, img, f, [a, b, of, ha = 0, hb = 0], body, cls = "") => `<div class="phone"><div class="hd">${ring(g, f)}<div class="nm">${g}</div><div class="live">Live</div><div class="mn"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="4" r="1.800"/><circle cx="10" cy="10" r="1.800"/><circle cx="10" cy="16" r="1.800"/></svg></div></div><div class="play ${cls}" style="background-image:url(../../frames/render/${img}.webp)"><div class="vs"><div><b>You</b>${cells(a, of, "y", ha)}</div><div><b>Rowan</b>${cells(b, of, "r", hb)}</div></div>${body}</div></div>`;
const over = (d) => `<svg class="over" viewBox="0 0 390 792" fill="none" stroke-linecap="round">${d}</svg>`;
const thumb = (x, y, r = 24, o = 1) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".24" stroke="#fff" stroke-width="2.500"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="#fff" fill-opacity=".92"/></g>`;
const slide = (x0, y0, x1, y1) => { const a = Math.atan2(y1 - y0, x1 - x0), t = (d) => `${(x1 - 26 * Math.cos(a) * 0 + 9 * Math.cos(a + d)).toFixed(1)} ${(y1 + 9 * Math.sin(a + d)).toFixed(1)}`; return `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#fff" stroke-width="3" stroke-opacity=".55" stroke-dasharray="1 8"/>`; };
const press = (x, y) => `<circle cx="${x}" cy="${y}" r="36" stroke="#fff" stroke-opacity=".55" stroke-width="2.500"/>`;
const big = (t, s, go, tally = "", c = "") => `<div class="big"><b style="color:${c || "#EEF2FF"};font-size:${t.length > 9 ? 44 : t.length > 8 ? 48 : 54}px">${t}</b><span>${s}</span>${tally}<div class="go gold">${go}</div></div>`;
const tick = (ok) => `<svg viewBox="0 0 24 24" fill="none" stroke="${ok ? "#16C35B" : "#ff4d66"}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round">${ok ? '<path d="M5 13l4.500 4.500L19 7"/>' : '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'}</svg>`;

/* ---- Blast Maze: the left thumb steers, the right one drops ---- */
const ARROWS = S('<path d="M75 10v28M75 112v28M10 75h28M112 75h28M66 19l9-9 9 9M66 131l9 9 9-9M19 66l-9 9 9 9M131 66l9 9-9 9"/>', 150);
const maze = (reach, bombs, left, kick, th, dn) => `<div class="pad" style="height:292px"><div class="have"><span>${REACH}Reach <b>${reach}</b></span><span>${BOMB}Bombs <b>${left} of ${bombs}</b></span><span class="${kick ? "" : "off"}">${KICK}Kick</span></div><div class="stick" style="top:58px;height:210px">${ARROWS}</div><div class="round ${dn ? "dn" : ""}" style="top:99px">${BOMB}Drop</div></div>${over(th)}`;
const SX = 117, SY = 663, DX = 307, DY = 662;      // the middle of the stick, the middle of the button
const st = (dx, dy) => slide(SX, SY, SX + dx, SY + dy) + thumb(SX + dx, SY + dy);
/* ---- Bluff: one thumb on the pad, slid to a bid ---- */
const FIVE = [2, 3, 4, 5, 6], word = (n) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][n];
const legal = (n, f, s) => !s || n > s[0] || (n === s[0] && f > s[1]);
const pad = (rows, stand, on, btn, th, mine = 0) => `<div class="pad" style="height:232px"><div class="bid"><span class="f"></span>${FIVE.map((f) => `<span class="f">${die(f)}</span>`).join("")}${rows.map((n) => `<span>${n}</span>` + FIVE.map((f) => { const is = (p) => p && p[0] === n && p[1] === f; return `<span class="${is(on) ? "on" : is(stand) ? (mine ? "st me" : "st") : legal(n, f, stand) ? "c" : "no"}">${is(on) ? "You" : ""}</span>`; }).join("")).join("")}</div><div class="two">${btn}</div></div>${over(th)}`;
const cellAt = (rows, n, f) => [12 + 44 + 4 + (f - 2) * 62.4 + 29.2, 792 - 232 + 10 + 30 + 4 + rows.indexOf(n) * 37 + 16.5];
const bidB = (n, f) => `<div class="gold">Bid ${word(n)} ${f}s</div><div class="dark">Call it</div>`, wait = (t) => `<div class="wait">${t}</div>`;
const call = (y, c, t, n, f, sm = "") => `<div class="call ${c}" style="top:${y}px">${t} ${word(n)}${die(f)}${sm ? `<small>${sm}</small>` : ""}</div>`;
/* ---- Spitfire: slide to steer, hold the guns ---- */
const jet = (x, y, a) => `<path d="M${(x + 34 * Math.cos(a)).toFixed(1)} ${(y + 34 * Math.sin(a)).toFixed(1)}L${(x + 58 * Math.cos(a)).toFixed(1)} ${(y + 58 * Math.sin(a)).toFixed(1)}" stroke="#E2C07A" stroke-width="5"/>`;
const sky = (dx, dy, gun, label = "Guns") => { const x = 102, y = 672; return `<div class="pad" style="height:232px;background:linear-gradient(rgba(12,18,42,.88),rgba(8,12,28,.96))"><div class="stick" style="left:14px;width:176px;top:20px;height:196px;border-radius:98px"><svg viewBox="0 0 150 150" fill="none" stroke="currentColor" stroke-width="3"><circle cx="75" cy="75" r="62"/><path d="M75 13v10M75 127v10M13 75h10M127 75h10"/></svg></div><div class="round ${gun ? "dn" : ""}" style="right:26px;top:54px">${S('<circle cx="12" cy="12" r="7.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>')}${label}</div></div>${over(slide(x, y + 6, x + dx, y + 6 + dy) + thumb(x + dx, y + 6 + dy) + (gun ? press(301, 658) + thumb(301, 658) : ""))}`; };
const P = (cx, cy, r, d) => [cx + r * Math.cos(d * Math.PI / 180), cy + r * Math.sin(d * Math.PI / 180)].map((v) => v.toFixed(1)).join(" ");
const arcp = (cx, cy, r, a, b) => `M${P(cx, cy, r, a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${P(cx, cy, r, b)}`;
/** The bead: three arcs round the one being aimed at, filled as it is held. */
const bead = (x, y, r, full, c, w = 6) => [0, 1, 2].map((i) => { const a = -90 + i * 120 + 6, k = Math.max(0, Math.min(1, full - i)); return `<path d="${arcp(x, y, r, a, a + 108)}" stroke="#04081a" stroke-opacity=".45" stroke-width="${w + 3}"/><path d="${arcp(x, y, r, a, a + 108)}" stroke="#fff" stroke-opacity=".55" stroke-width="${w * .55}"/>${k ? `<path d="${arcp(x, y, r, a, a + 108 * k)}" stroke="${c}" stroke-width="${w}"/>` : ""}`; }).join("");
const cone = (x, y, a, l, h, c) => `<path d="M${x} ${y}L${P(x, y, l, a - h)}L${P(x, y, l, a + h)}Z" fill="${c}" fill-opacity=".20" stroke="${c}" stroke-opacity=".55" stroke-width="1.500"/>`;
/* ---- TV ---- */
const tv = (g, img, clock, body, say, a, b, of, ea, eb, red = "") => `<div class="tv" style="background-image:url(../../frames/render/${img}.webp)">${body}<div class="top"><span class="g">JOULZ</span><span>${g}</span><span class="t ${red}">${clock}</span></div><div class="rt"><div class="live">Live</div><div class="code">joulz.uk<b>KBR7</b></div></div><div class="bar"><div class="p" style="--c:var(--you)"><b>Sam</b>${cells(a, of, "y")}<em>${ea}</em></div><div class="say">${say}</div><div class="p" style="--c:var(--riv)"><b>Rowan</b>${cells(b, of, "r")}<em>${eb}</em></div></div></div>`;
const who = (p, n, c, dy = 0) => `<div class="who" style="left:${p[0]}px;top:${p[1] + dy}px;--c:${c}">${n}</div>`;

export const FRAMES = (M) => {
  const m = (g, s) => { const o = M[g + "/" + s] ?? {}; const k = /^(play|win|loss)$/.test(s) ? 2 : 520 / 390; return Object.fromEntries(Object.entries(o).map(([n, p]) => [n, [p[0] / k, p[1] / k]])); };
  const sp = (s) => ({ you: [100, 300], rival: [290, 300], ...m("sky", s) }), Y = "#FFC04A", R = "#ff4d6a", GO = "#E2C07A"; const F = {}, B = "Blast Maze", U = "Bluff", K = "Spitfire";
  // Blast Maze
  F["maze-play"] = phone(B, "maze/play", .52, [4, 2, 5], maze(3, 3, 1, 1, st(-52, 0) + thumb(DX, DY - 14, 24, .55)));
  F["maze-s1"] = phone(B, "maze/s1", 1, [5, 5, 5], `<div class="mid" style="top:250px;font-size:92px;line-height:92px">3</div>` + maze(2, 2, 2, 0, thumb(SX, SY)));
  F["maze-s2"] = phone(B, "maze/s2", .91, [5, 5, 5], maze(2, 2, 2, 0, st(0, -50)));
  F["maze-s3"] = phone(B, "maze/s3", .74, [5, 5, 5], maze(3, 2, 1, 1, st(-54, 0) + press(DX, DY - 14) + thumb(DX, DY - 14), 1));
  F["maze-s4"] = phone(B, "maze/s4", .55, [4, 3, 5], maze(3, 3, 1, 1, st(54, 0)));
  F["maze-s5"] = phone(B, "maze/s5", .28, [2, 2, 5], `<div class="call r" style="top:58px;height:38px;font-size:17px">Walls closing in</div>` + maze(3, 3, 2, 1, st(-40, -40)));
  F["maze-s6"] = phone(B, "maze/s6", .12, [1, 0, 5, 0, 1], maze(3, 3, 3, 1, thumb(SX, SY)));
  F["maze-win"] = phone(B, "maze/win", .11, [2, 0, 5], big("Knockout", "Rowan’s last cell, with two of yours left", "Rematch", "", GO));
  F["maze-loss"] = phone(B, "maze/loss", .19, [0, 3, 5], big("Knocked out", "You took two of Rowan’s five cells", "Rematch"));
  // Bluff
  const r3 = [3, 4, 5], r4 = [4, 5, 6];
  F["bluff-play"] = phone(U, "bluff/play", .46, [2, 3, 4], call(176, "r", "Rowan bids", 4, 5) + pad(r4, [4, 5], [5, 5], bidB(5, 5), slide(...cellAt(r4, 4, 6), ...cellAt(r4, 5, 5)) + thumb(...cellAt(r4, 5, 5)) + thumb(96, 486) + press(96, 486)));
  F["bluff-s1"] = phone(U, "bluff/s1", .50, [2, 2, 4], `<div class="call" style="top:176px">Open in secret<small>5 s</small></div>` + pad([2, 3, 4], null, [3, 5], `<div class="gold">Open with three 5s</div><div class="dark" style="opacity:.4">Call it</div>`, slide(...cellAt([2, 3, 4], 2, 3), ...cellAt([2, 3, 4], 3, 5)) + thumb(...cellAt([2, 3, 4], 3, 5))));
  F["bluff-s2"] = phone(U, "bluff/s2", .47, [2, 2, 4], call(176, "r", "Rowan opened", 2, 6, "lower") + call(470, "y", "You opened", 3, 5) + pad(r3, [3, 5], null, wait("Rowan’s turn"), thumb(334, 748, 24, .5), 1));
  F["bluff-s3"] = phone(U, "bluff/s3", .43, [2, 2, 4], call(176, "r", "Rowan bids", 4, 5) + pad(r4, [4, 5], [5, 2], bidB(5, 2), (([a, b], [c, d]) => slide(a, b, c, d) + thumb(c, d))(cellAt(r4, 4, 6), cellAt(r4, 5, 2))));
  F["bluff-s4"] = phone(U, "bluff/s4", .41, [2, 2, 4], call(176, "r", "Rowan bids", 4, 5) + `<div class="call" style="top:232px;height:36px;font-size:15px">Rowan sees you look</div>` + pad(r4, [4, 5], [5, 5], bidB(5, 5), thumb(96, 486) + press(96, 486)));
  F["bluff-s5"] = phone(U, "bluff/s5", .37, [2, 2, 4], `<div class="mid" style="top:214px;color:#ff6b80">Lie!<small style="color:#EEF2FF">Rowan calls your five 5s</small></div>` + pad(r4, [5, 5], null, wait("Cups up"), "", 1));
  F["bluff-s6"] = phone(U, "bluff/s6", .34, [3, 2, 4], `<div class="mid" style="top:238px;color:#E2C07A;font-size:52px">Five<small style="color:#EEF2FF">It was true</small></div>` + pad(r4, [5, 5], null, `<div class="wait" style="color:#EEF2FF">You take the hand</div>`, thumb(334, 748, 24, .5), 1));
  F["bluff-win"] = phone(U, "bluff/win", .20, [4, 2, 4], big("You called it", "Four hands to two", "Rematch", "", GO));
  F["bluff-loss"] = phone(U, "bluff/loss", .16, [3, 4, 4], big("Caught out", "Three hands to four", "Rematch"));
  // Spitfire
  { const p = sp("play"); F["sky-play"] = phone(K, "sky/play", .46, [4, 3, 5], over(cone(p.you[0] + 38, p.you[1] - 16, -23, 250, 9, Y) + bead(...p.rival, 62, 1.55, Y)) + sky(34, -38, 1)); }
  F["sky-s1"] = phone(K, "sky/s1", 1, [5, 5, 5], `<div class="mid" style="top:66px;font-size:44px">Fly<small>Nothing hits nose to nose</small></div>` + sky(0, 0, 0));
  F["sky-s2"] = phone(K, "sky/s2", .86, [5, 5, 5], sky(16, -56, 0));
  { const p = sp("s3"); F["sky-s3"] = phone(K, "sky/s3", .72, [5, 5, 5], over(cone(p.you[0] + 32, p.you[1] + 20, 31, 250, 9, Y) + bead(...p.rival, 60, .5, Y)) + sky(44, 32, 1)); }
  { const p = sp("s4"); F["sky-s4"] = phone(K, "sky/s4", .66, [5, 3, 5, 0, 2], `<div class="call y" style="top:62px">Two cells</div>` + sky(50, -16, 0)); }
  { const p = sp("s5"); F["sky-s5"] = phone(K, "sky/s5", .30, [3, 2, 5], `<div class="edge"></div><div class="call r" style="top:446px;height:40px;font-size:17px">On your tail, turn</div>` + over(cone(p.rival[0] + 36, p.rival[1] + 6, 8, 230, 9, R) + bead(...p.you, 60, 1.3, R)) + sky(-6, 56, 0)); }
  F["sky-s6"] = phone(K, "sky/s6", .13, [1, 0, 5, 0, 1], sky(44, 26, 0));
  F["sky-win"] = phone(K, "sky/win", .13, [1, 0, 5], big("Shot down", "Rowan’s last cell, with one of yours left", "Rematch", "", GO));
  F["sky-loss"] = phone(K, "sky/loss", .22, [0, 2, 5], big("You’re hit", "You took three of Rowan’s five cells", "Rematch"));
  // TV
  const T = (k) => M[k + "/tv"];
  F["maze-tv"] = tv(B, "maze/tv", "0:41", who(T("maze").you, "Sam", Y, -14) + who(T("maze").rival, "Rowan", "#ff5670", -14), "Kicked. Two seconds left", 4, 3, 5, "3 bombs", "2 bombs");
  F["bluff-tv"] = tv(U, "bluff/tv", "0:58", `<div class="tvbid">Four${die(5)}</div>` + who(T("bluff").you, "Sam", Y, -118) + who(T("bluff").rival, "Rowan", "#ff5670", -118), "Rowan’s bid. Sam to answer", 2, 3, 4, "Looked twice", "Not looked");
  { const y = T("sky").you, r = T("sky").rival; F["sky-tv"] = tv(K, "sky/tv", "0:27", `<svg class="tov" viewBox="0 0 1920 1080" fill="none" stroke-linecap="round">${cone(y[0] + 190, y[1] - 42, -13, 900, 7, Y)}${bead(r[0], r[1], 262, 1.55, Y, 16)}</svg>` + who([y[0], y[1] - 150], "Sam", Y), "One cell. Let go, or hold on?", 3, 2, 5, "Guns on", "Turning", "red"); }
  return F;
};
