/** The review as one web page (build.ts --html=<dir>). Joulz's own colours and type; every game is there when the page opens. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Game } from "./build";

const esc = (s: unknown) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rich = (s: string) =>
  esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*]+)\*/g, "$1<i>$2</i>").replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
/** Paragraphs, bullets, headings and plain tables of our own markdown. */
export function block(md: string): string {
  const out: string[] = []; let list: string[] = [], rows: string[] = [];
  const flush = () => { if (list.length) out.push(`<ul>${list.map((x) => `<li>${rich(x)}</li>`).join("")}</ul>`); list = [];
    if (rows.length) { const [h, , ...b] = rows.map((r) => r.split("|").slice(1, -1).map((c) => c.trim())); out.push(`<div class="scroll"><table><tr>${h!.map((c) => `<th>${rich(c)}</th>`).join("")}</tr>${b.map((r) => `<tr>${r.map((c) => `<td>${rich(c)}</td>`).join("")}</tr>`).join("")}</table></div>`); } rows = []; };
  for (const l of md.split("\n")) {
    if (/^[-*] /.test(l)) { if (rows.length) flush(); list.push(l.slice(2)); } else if (l.startsWith("|")) { if (list.length) flush(); rows.push(l); }
    else { flush(); if (/^#+ /.test(l)) out.push(`<h3>${rich(l.replace(/^#+ /, ""))}</h3>`); else if (l.trim()) out.push(`<p>${rich(l)}</p>`); }
  }
  flush(); return out.join("\n");
}
const LEVELS = ["easy", "normal", "hard", "expert"];
function bars(g: Game): string {
  if (!g.skill) return "";
  const row = (l: string) => {
    const lv = g.skill.levels.find((x: any) => x.level === l); if (!lv) return "";
    const rules = Object.entries(lv.who).filter(([k]) => k.startsWith("rule: ")) as [string, any][], best = rules.sort((a, b) => b[1].med - a[1].med)[0];
    const seg = (k: string) => { const v = lv.who[k]; return v ? `<i class="${k}" style="left:${v.p25 / 2}%;width:${Math.max(1.2, (v.p75 - v.p25) / 2)}%"></i>` : ""; };
    const n = (k: string) => lv.who[k]?.med ?? "";
    return `<div class="lv"><span>${l[0]!.toUpperCase() + l.slice(1)}</span><div class="track">${["beginner", "good", "master"].map(seg).join("")}${best ? `<u style="left:${best[1].med / 2}%"></u>` : ""}</div><span class="nums"><b class="b">${n("beginner")}</b> <b class="g">${n("good")}</b> <b class="m">${n("master")}</b>${best ? ` <b class="r">${best[1].med}</b>` : ""}</span></div>`;
  };
  const nl = g.skill.levels.find((x: any) => x.level === "normal") ?? g.skill.levels[0];
  const rule = (Object.entries(nl.who).filter(([k]) => k.startsWith("rule: ")) as [string, any][]).sort((a, b) => b[1].med - a[1].med)[0];
  return `<figure>${LEVELS.map(row).join("")}<figcaption>Score out of 200 on ${esc(g.skill.deals)} deals a level, middle half of the results: <b class="b">beginner</b>, <b class="g">good</b>, <b class="m">master</b>${rule ? `, and <b class="r">the best one-line rule</b> (on Normal: ${esc(rule[0].slice(6))})` : ""}. Computer players, scored by the server's code.</figcaption></figure>`;
}
export function page({ games, intro, lists, marks }: { games: Game[]; intro: string; lists: Record<string, string>; marks: readonly string[]; head: string[]; skillRows: (g: Game) => string[][] }): string {
  const [title, ...rest] = intro.split("\n"), tone = (n: number) => (n <= 4 ? "bad" : n >= 8 ? "top" : "");
  const count = (k: string) => games.filter((g) => g.list === k).length;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Ranked roster review</title>
<meta name="claude:search" content="A review of every game in the Joulz Ranked roster: each one marked out of ten for fun, skill, clarity, look and feel, sorted worst first, with a picture, skill figures for computer players and the smallest change that would make it great. Dark page with a wall of game screenshots, a sortable table, three lists of fixes and a section a game.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap">
<style>
:root{color-scheme:dark;--bg:#04060c;--raised:#090d1a;--surface:#101a33;--line:#223058;--ink:#eef2ff;--ink2:#b5c6dd;--ink3:#8f9bbf;--gold:#e2c07a;--cyan:#22e4ff;--red:#ff5a75}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:64px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Archivo,system-ui,sans-serif;overflow-x:clip}
.band{padding:clamp(28px,4vw,60px) max(5vw,16px)}.in{max-width:1240px;margin:auto}
h1{font-size:clamp(32px,5vw,52px);line-height:1.05;margin:0 0 14px;font-stretch:118%;font-weight:750;text-wrap:balance}h2{font-size:clamp(26px,3.4vw,38px);line-height:1.08;margin:0 0 18px;font-stretch:115%;font-weight:720}h3{font-size:19px;margin:24px 0 6px}
p{margin:0 0 12px;max-width:70ch}a{color:var(--cyan)}ul{padding-left:20px;max-width:74ch}li{margin:0 0 8px}code{font-size:.9em;overflow-wrap:anywhere}
.wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px;margin-top:26px}
.wall a{position:relative;display:block;aspect-ratio:390/640;overflow:hidden;border-radius:8px;background:var(--surface);text-decoration:none}
.wall img{width:100%;display:block}.wall b{position:absolute;right:0;bottom:0;padding:2px 9px;border-radius:8px 0 0 0;background:var(--bg);color:var(--ink);font-size:17px}.wall b.bad{background:var(--red);color:#04060c}.wall b.top{background:var(--gold);color:#04060c}
nav{position:sticky;top:0;z-index:2;background:var(--raised);border-bottom:1px solid var(--line)}nav div{display:flex;gap:22px;overflow-x:auto;padding:0 max(5vw,16px)}nav a{flex:none;padding:12px 0;color:var(--ink2);text-decoration:none;font-weight:600}
.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:15px}th,td{text-align:left;padding:9px 12px 9px 0;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--ink3);font-weight:600}th button{all:unset;cursor:pointer;color:inherit;padding:6px 0}th button:focus-visible,a:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}td.n{font-variant-numeric:tabular-nums;width:54px}td.o{font-weight:750;font-size:19px;width:62px}td.bad,.o.bad{color:var(--red)}td.top{color:var(--gold)}td.fix{min-width:280px;color:var(--ink2)}td a{color:var(--ink);font-weight:650;text-decoration-color:var(--line);white-space:nowrap}
.lists{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:34px}.lists ul{list-style:none;padding:0}.lists li{color:var(--ink2);padding-bottom:8px;border-bottom:1px solid var(--line)}.lists a{color:var(--ink);font-weight:650;text-decoration:none}
section.game{border-top:1px solid var(--line);padding:clamp(28px,4vw,56px) max(5vw,16px)}section.game .in{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:clamp(20px,4vw,52px)}section.game:nth-of-type(even){background:var(--raised)}
.shot{align-self:start;position:sticky;top:64px}.shot img{width:100%;border-radius:14px;display:block;background:var(--surface)}
.verdict{font-size:19px;line-height:1.4;font-weight:600;max-width:60ch}.meta{color:var(--ink3);font-size:14px}
.marks{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 14px;color:var(--ink2)}.marks b{color:var(--ink);font-size:20px;margin-left:5px}.marks .ov b{font-size:30px;line-height:1}.marks .bad b{color:var(--red)}.marks .top b{color:var(--gold)}
figure{margin:18px 0 22px;max-width:760px}.lv{display:grid;grid-template-columns:62px minmax(0,1fr) 148px;gap:12px;align-items:center;font-size:14px;margin-bottom:7px}.track{position:relative;height:14px;background:var(--surface);border-radius:7px}.track i,.track u{position:absolute;top:0;height:14px;border-radius:7px}.track u{width:3px;top:-3px;height:20px;background:var(--red);margin-left:-1px}i.beginner{background:#7d8cc4}i.good{background:var(--cyan)}i.master{background:var(--gold)}b.b{color:#a3b0e0}b.g{color:var(--cyan)}b.m{color:var(--gold)}b.r{color:var(--red)}.nums{font-variant-numeric:tabular-nums}figcaption{color:var(--ink3);font-size:14px;margin-top:10px}
p,li,td{overflow-wrap:anywhere}
@media(max-width:760px){#t th:last-child,#t td:last-child{display:none}section.game .in{grid-template-columns:minmax(0,1fr)}.shot{position:static;max-width:240px}.lv{grid-template-columns:52px minmax(0,1fr);row-gap:2px}.nums{grid-column:2}}
</style></head><body>
<header class="band"><div class="in"><h1>${esc(title!.replace(/^# /, ""))}</h1>${block(rest.join("\n").split("\n## ")[0]!)}
<div class="wall">${games.map((g) => `<a href="#${g.type}" title="${esc(g.name)}">${g.pic ? `<img src="pics/${g.type}.jpg" alt="${esc(g.name)}" loading="lazy">` : ""}<b class="${tone(g.marks.overall)}">${g.marks.overall}</b></a>`).join("")}</div></div></header>
<nav><div><a href="#findings">What matters most</a><a href="#table">Every game</a><a href="#lists">The three lists</a><a href="#${games[0]?.type}">Game pages</a></div></nav>
<div class="band" id="findings"><div class="in">${rest.join("\n").split("\n## ").slice(1).map((s) => { const [h, ...b] = s.split("\n"); return `<h2>${esc(h)}</h2>${block(b.join("\n"))}`; }).join("")}</div></div>
<div class="band" id="table" style="background:var(--raised)"><div class="in"><h2>Every game, worst first</h2><p>Tap a heading to sort by it.</p><div class="scroll"><table id="t"><thead><tr><th><button>Game</button></th><th><button>Overall</button></th>${marks.slice(0, 5).map((m) => `<th><button>${m[0]!.toUpperCase() + m.slice(1)}</button></th>`).join("")}<th><button>List</button></th><th>The fix</th></tr></thead><tbody>${games.map((g) => `<tr><td><a href="#${g.type}">${esc(g.name)}</a></td><td class="o ${tone(g.marks.overall)}">${g.marks.overall}</td>${(marks.slice(0, 5) as any[]).map((m) => `<td class="n ${tone((g.marks as any)[m])}">${(g.marks as any)[m]}</td>`).join("")}<td>${{ ready: "Ready", tuning: "Tuning", design: "Design" }[g.list]}</td><td class="fix">${rich(g.fix)}</td></tr>`).join("")}</tbody></table></div></div></div>
<div class="band" id="lists"><div class="in lists">${(["ready", "tuning", "design"] as const).map((k) => `<div><h2>${esc(lists[k])} (${count(k)})</h2><ul>${games.filter((g) => g.list === k).reverse().map((g) => `<li><a href="#${g.type}">${esc(g.name)}</a> ${g.marks.overall}. ${rich(g.fix)}</li>`).join("") || "<li>None yet. Ready means 8 or more with nothing that must change first. One Match is the closest.</li>"}</ul></div>`).join("")}</div></div>
${games.map((g) => `<section class="game" id="${g.type}"><div class="in"><div class="shot">${g.pic ? `<img src="pics/${g.type}.jpg" alt="${esc(g.name)} in play" loading="lazy">` : ""}</div><div><h2>${esc(g.name)}</h2><div class="marks"><span class="ov ${tone(g.marks.overall)}">Overall<b>${g.marks.overall}</b></span>${(marks.slice(0, 5) as any[]).map((m) => `<span class="${tone((g.marks as any)[m])}">${m[0].toUpperCase() + m.slice(1)}<b>${(g.marks as any)[m]}</b></span>`).join("")}</div><p class="verdict">${rich(g.verdict)}</p><p class="meta">Dealt now: ${rich(g.stamp)}. Signature: ${rich(g.signature)}</p>${bars(g)}${block(g.body)}</div></div></section>`).join("\n")}
<script>{
const t=document.getElementById('t');let was=1,up=1;
t.tHead.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{up=was===i?-up:1;was=i;const v=r=>r.cells[i].textContent,n=!isNaN(v(t.tBodies[0].rows[0]));[...t.tBodies[0].rows].sort((a,c)=>up*(n?v(a)-v(c):v(a).localeCompare(v(c)))).forEach(r=>t.tBodies[0].append(r))});
}</script></body></html>`;
}
