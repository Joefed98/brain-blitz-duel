// The words and controls over each render. Every number here is worked out from the scoring lines on the design page.
import { EV, TH, NAME, ORDER, VERB, MOTIF } from "./icons.mjs";
const TITLE = "All-Rounder";
const COL = (s) => s > 60 ? "#2FBF71" : s > 40 ? "#8BD86A" : s > 24 ? "#F2D04B" : s > 10 ? "#F28C38" : "#E5484D";
const ring = (s) => { const c = 2 * Math.PI * 20.5, f = s / 90; return `<svg width="46" height="46" viewBox="0 0 46 46"><circle cx="23" cy="23" r="20.5" fill="none" stroke="#1E2640" stroke-width="4"/><circle cx="23" cy="23" r="20.5" fill="none" stroke="${COL(s)}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 23 23)"/><g transform="translate(9 9)" color="#E2C07A">${MOTIF}</g></svg>`; };
const head = (s, score) => `<div class="hd">${ring(s)}<div class="nm">${TITLE}</div><div class="sc">${score}</div><i></i><div class="mn"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><circle cx="10" cy="4" r="1.800"/><circle cx="10" cy="10" r="1.800"/><circle cx="10" cy="16" r="1.800"/></svg></div></div>`;
const strip = (pts, on) => `<div class="ev">${ORDER.map((k, i) => `<div class="${i === on ? "on" : pts[i] != null ? "done" : ""}">${EV[k]}<b>${pts[i] ?? ""}</b></div>`).join("")}</div>`;
const fig = (big, lines, r = "", c = "") => `<div class="fig ${r}"><b class="${c}">${big}</b>${lines.map((l) => `<span class="${l[0] === "*" ? "best" : ""}">${l.replace("*", "")}</span>`).join("")}</div>`;
const hint = (k, w = VERB[k]) => `<div class="hint">${TH[k]}${w}</div>`;
const over = (d) => `<svg class="over" viewBox="0 0 390 792" fill="none" stroke-linecap="round">${d}</svg>`;
const dot = (x, y, r = 25, o = 1) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".20" stroke="#fff" stroke-width="2.500"/><circle cx="${x}" cy="${y}" r="${r * .42}" fill="#fff" fill-opacity=".9"/></g>`;
const P = (cx, cy, r, d) => [cx + r * Math.cos(d * Math.PI / 180), cy + r * Math.sin(d * Math.PI / 180)].map((v) => v.toFixed(1)).join(" ");
const arcp = (cx, cy, r, a, b) => `M${P(cx, cy, r, a)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${b > a ? 1 : 0} ${P(cx, cy, r, b)}`;
const phone = (img, s, score, pts, on, body, cls = "") => `<div class="phone">${head(s, score)}<div class="play ${cls}" style="background-image:url(../../frames/render/${img}.webp)">${strip(pts, on)}${body}</div></div>`;
const row = (k, mark, pt) => `<div class="${pt ? "" : "none"}">${EV[k]}<em>${NAME[k]}</em><u>${mark}</u><b>${pt}</b><s style="width:${pt / 40 * 100}%"></s></div>`;
const box = (img, s, total, cap, col, rows) => `<div class="phone">${head(s, total)}<div class="play dim" style="background-image:url(../../frames/render/${img}.webp)"><div class="boxw"><img src="../../frames/render/board.webp" alt=""><div class="bx"><div class="led" style="color:${col}">${total}</div><div class="cap2">${cap}</div><div class="rows">${rows.map((r) => row(...r)).join("")}</div><div class="go">Continue</div></div></div></div></div>`;
export const FRAMES = (M) => {
  const T = M.high?.thumb ?? [712, 1140]; const tx = T[0] / 2, ty = T[1] / 2;
  const seat = { Sam: "#E2C07A", Nkechi: "#5B7BFF", Priya: "#D23B3B", Jo: "#4FA36A", Ali: "#FF7A1A", Kit: "#C9B8FF", Rowan: "#00BF9F", Hana: "#E700E7" };
  return {
    "1-sprint": phone("sprint", 82, 0, [], 0, fig('6.38<small>s</small>', ["62 m", "In step, 14"]) + over(dot(195, 655) + '<circle cx="195" cy="655" r="38" stroke="#E2C07A" stroke-width="3"/><circle cx="195" cy="655" r="52" stroke="#E2C07A" stroke-opacity=".4" stroke-width="2"/>') + hint("sprint")),
    "2-long-jump": phone("jump", 64, 64, [35], 1, fig("20°", ["Jump 2 of 2", "Headwind 1.2"]) + over(dot(195, 655) + `<circle cx="195" cy="655" r="42" stroke="#fff" stroke-opacity=".22" stroke-width="7"/><path d="${arcp(195, 655, 42, -90, 38)}" stroke="#E2C07A" stroke-width="7"/>`) + hint("jump")),
    "3-high-jump": phone("high", 46, 95, [35, 35], 2, fig('2.10<small>m</small>', ["Jump 3 of 3"]) + over(dot(tx, ty, 24)) + hint("high")),
    "4-hammer": phone("hammer", 31, 128, [35, 35, 31], 3, fig('3<small>turns</small>', ["Throw 2 of 2", "Wind from the left"]) + over(`<circle cx="195" cy="655" r="56" stroke="#fff" stroke-opacity=".20" stroke-width="8"/><path d="${arcp(195, 655, 56, 250, 42)}" stroke="#22E4FF" stroke-opacity=".65" stroke-width="8"/><path d="${arcp(195, 655, 56, 17, -17)}" stroke="#E2C07A" stroke-width="10"/>` + dot(195 + 56 * Math.cos(.733), 655 + 56 * Math.sin(.733), 22)) + hint("hammer")),
    "5-pole-vault": phone("vault", 20, 135, [35, 35, 31, 34], 4, fig('5.40<small>m</small>', ["Vault 1 of 2"]) + over('<path d="M330 560V668" stroke="#fff" stroke-opacity=".25" stroke-width="12"/><path d="M330 560V650" stroke="#E2C07A" stroke-width="12"/>' + dot(330, 664)) + hint("vault", "Let go")),
    "1-sprint-payoff": phone("sprint_win", 76, 35, [35], -1, `<div class="big" style="bottom:22px"><b>10.42 s</b><span>35 points</span></div>`),
    "2-long-jump-payoff": phone("jump_win", 61, 70, [35, 35], -1, `<div class="big" style="bottom:22px"><b>7.92 m</b><span>35 points</span></div>`),
    "3-high-jump-payoff": phone("high_win", 43, 101, [35, 35, 31], -1, `<div class="big" style="bottom:22px"><b>2.22 m</b><span>31 points</span></div>`),
    "4-hammer-payoff": phone("hammer_win", 28, 135, [35, 35, 31, 34], -1, `<div class="big" style="bottom:22px"><b>78.60 m</b><span>34 points</span></div>`),
    "5-pole-vault-payoff": phone("vault_win", 12, 171, [35, 35, 31, 34, 36], -1, `<div class="big" style="bottom:22px"><b>5.80 m</b><span>36 points</span></div>`),
    "6-handover-1": phone("hand1", 77, 35, [35], -1, `<div class="big" style="bottom:22px"><b>35</b><span>points</span></div>`),
    "6-handover-2": phone("hand2", 76, 35, [35], 1, over(`<g opacity=".8">${dot(195, 655, 25, .9)}<circle cx="195" cy="655" r="42" stroke="#fff" stroke-opacity=".3" stroke-width="7"/><path d="${arcp(195, 655, 42, -90, 38)}" stroke="#E2C07A" stroke-width="7"/></g>`) + hint("jump", "Hold, then let go")),
    "6-handover-3": phone("hand3", 75, 35, [35], 1, fig('7<small>m</small>', ["to the board", "Jump 1 of 2"]) + hint("jump")),
    "7-win": phone("win", 12, 171, [35, 35, 31, 34, 36], -1, `<div class="big" style="bottom:34px"><b style="font-size:92px;line-height:88px;color:#E2C07A">171</b><span>5.80 m, your best yet</span></div>`),
    "8-loss": phone("loss", 11, 90, [29, 20, 19, 22, 0], -1, `<div class="big" style="bottom:34px"><b style="font-size:92px;line-height:88px">90</b><span>Bar down at 5.80 m</span></div>`),
    "7-win-box": box("win", 12, 171, "Best meeting, up 9", "#E2C07A", [["sprint", "10.42 s", 35], ["jump", "7.92 m", 35], ["high", "2.22 m", 31], ["hammer", "78.60 m", 34], ["vault", "5.80 m", 36]]),
    "8-loss-box": box("loss", 11, 90, "Best meeting 162", "#EEF2FF", [["sprint", "11.08 s", 29], ["jump", "6.45 m", 20], ["high", "1.98 m", 19], ["hammer", "66.20 m", 22], ["vault", "No height", 0]]),
    "10-one-run-phone": phone("through", 58, 35, [35], 1, fig('7.61<small>m</small>', ["and still running", "Speed 9.2 m/s"]) + hint("high", "Next, slide")),
    "10-one-run-course": `<div class="tv map" style="background-image:url(../../frames/render/lap2.webp)">${ORDER.map((k, i) => { const p = M.lap2?.[k] ?? [0, 0]; return `<div class="pin" style="left:${p[0]}px;top:${p[1]}px">${EV[k]}<b>${i + 1}</b>${NAME[k]}</div>`; }).join("")}</div>`,
    "9-tv": `<div class="tv" style="background-image:url(../../frames/render/tv.webp)"><div class="top"><span class="g">JOULZ</span><span>${TITLE}</span><span>1 of 5, sprint</span></div><div class="code">joulz.uk <b>KBR7</b></div>${Object.entries(M.tv ?? {}).map(([n, p]) => `<div class="tag" style="left:${p[0]}px;top:${p[1]}px;--c:${seat[n]}">${n}</div>`).join("")}<div class="tbl">${[["Sam", "62 m"], ["Priya", "61 m"], ["Ali", "63 m"], ["Nkechi", "61 m"], ["Hana", "60 m"], ["Rowan", "60 m"], ["Jo", "59 m"], ["Kit", "59 m"]].map(([n, d], i) => [n, d, i]).sort((a, b) => parseInt(b[1]) - parseInt(a[1])).map(([n, d], i) => `<div style="--c:${seat[n]}"><span>${n}</span><b>${i + 1}</b><i>${d}</i></div>`).join("")}</div></div>`,
  };
};
