// The show's furniture (the TV show session's passed direction) and the phone.
import { css, rgba, mix, ring, timerColour, BOLT, mid } from "../../source/kit.js";
import { CAST, GAMES } from "./data.mjs";
const P = "/pic/", nm = (id) => CAST[id][0], col = (id) => CAST[id][1];
/** The picture from their profile, in their own colour. Lu and Marcus are guests, so they get a letter. */
export const coin = (id, s) => (id === "lu" || id === "marcus" ? `<span class="coin" style="width:${s}px;height:${s}px;--c:${col(id)};font-size:${Math.max(28, s * 0.6)}px">${nm(id)[0]}</span>` : `<span class="coin" style="width:${s}px;height:${s}px;--c:${col(id)}"><img src="/round-3/assets/coins/${id}.webp" alt=""></span>`);
const strip = (L) => { const few = L.length < 7; return `<div class="feet ${few ? "few" : ""}">${L.map(([id, n, out]) => `<div class="st ${out && out !== "Stuck to Priya" && !/wire/.test(out) ? "out" : ""}" style="--c:${col(id)}"><i class="side"></i><i class="lid"></i><div class="face">${coin(id, few ? 92 : 44)}${few ? `<span class="who">${nm(id)}${out ? `<small>${out}</small>` : ""}</span><b class="num">${n}</b>` : `<b class="num">${n}</b><span class="who">${nm(id)}</span>`}</div></div>`).join("")}</div>`; };
const clock = (s) => `0:${String(s).padStart(2, "0")}`;
export async function draw(root, game, kind, w, h) {
  const g = GAMES.find((x) => x.id === game);
  if (kind.startsWith("phone")) return phone(root, g, w, h);
  const f = { "tv-4": g.f4, "tv-16": g.f16, moment: g.m }[kind], [t, all] = f.clock, marks = await (await fetch(`${P}${game}/${kind}.json`)).json(), few = f.strip.length < 7;
  const tags = few && kind !== "moment" ? Object.entries(marks).map(([id, [x, y, k]]) => { const yy = Math.min(892, g.style === "Retro" ? y + k + 8 : y + 36 + (f.dy?.[id] ?? 0)); return yy > 160 && x > 60 && x < 1860 ? `<div class="tag3" style="left:${x}px;top:${yy}px;--c:${col(id)}">${nm(id)}</div>` : ""; }).join("") : "";
  root.innerHTML = `<img class="pic" src="${P}${game}/${kind}.png" alt=""><div class="shade"></div><div class="time"><i style="width:${(100 * t) / all}%;background:${timerColour(t / all, t)}"></i></div>
  <div class="bug"><span class="wm">Joulz${BOLT(36, "var(--jz-gold)")}</span><span class="what" style="background:${mix(g.colour, "#141b30", 0.62)};box-shadow:inset 0 -5px 0 ${g.colour}">${g.name}</span><b class="num">${clock(t)}</b></div><span class="live">Live</span>
  <div class="code"><small>joulz.uk</small><b class="wide up">zk4p</b></div>${tags}${f.say ? `<div class="cap"><span><img src="/assets/captain-joulz-ready.svg" alt=""></span><b>${f.say}</b></div>` : ""}${strip(f.strip)}`;
}
function phone(root, g, w, h) {
  const p = g.ph, c = col("sam"), top = 52, tall = h > 700, y = Math.round(h * (tall ? 0.565 : 0.6)), b = 14, ph = h - y - b, pw = p.wide ? w - 28 : (w - 38) / 2, R = Math.min(pw * 0.36, ph * 0.3), cx = 14 + pw / 2, cy = y + ph * 0.47;
  const pad = (x, cls, inner) => `<div class="pad3 ${cls}" style="left:${x}px;top:${y}px;width:${pw}px;height:${ph}px;--c:${c}">${inner}</div>`, x2 = 24 + pw;
  root.innerHTML = `<img class="phpic" style="top:${top}px;height:${h - top}px${!tall && p.up ? `;object-position:50% ${p.up}%` : ""}" src="${P}${g.id}/phone.png" alt=""><div class="phshade"></div>
  <div class="ph-head">${ring(46, p.left / p.all, timerColour(p.left / p.all, p.left), `<svg width="26" height="26" viewBox="0 0 24 24" fill="${g.colour}" fill-rule="evenodd"><path d="${g.motif}"/></svg>`, 4)}<span class="ph-name">${g.name}</span><span class="ph-score num">${p.score}</span><span class="ph-menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="#8a94b4"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg></span></div>
  <div class="say3" style="top:${top + 12}px"><b>${p.say}</b>${p.sub ? `<i>${p.sub}</i>` : ""}</div>
  ${pad(14, "stick", "")}${mid(cx, cy, "", `width:${R * 2}px;height:${R * 2}px;border-radius:50%;border:3px solid ${rgba("#ffffff", 0.45)};background:${rgba("#070b18", 0.25)}`)}${mid(cx + p.stick[0] * R, cy + p.stick[1] * R, "", `width:${R}px;height:${R}px;border-radius:50%;background:radial-gradient(circle at 38% 30%,#fff,#dfe5f2 70%,#b9c3da);box-shadow:0 8px 18px #0009,0 0 0 8px ${rgba("#ffffff", 0.2)}`)}
  ${p.wide ? "" : pad(x2, p.press ? "act on" : "act", `<b>${p.btn}</b><span>${p.bsub}</span>`)}`;
}
