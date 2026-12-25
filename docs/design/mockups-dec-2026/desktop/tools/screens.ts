/**
 * The app screens laid out for a wide window, in direction A (a mockup tool; it draws pictures, not app code).
 *   ASSETS=<folder> bun docs/design/mockups-dec-2026/desktop/tools/screens.ts <out dir> <WxH,…> [screen,…]
 * Names, counts and tiles are the app's own; the players and scores are made up, as the harness's are.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../scripts/theme-screens";
import { arcadeGroupOf } from "../../../../../src/lib/duel/arcadeGroups";
import { puzzleInfo, RETIRED_TYPES } from "../../../../../src/lib/duel/catalogue";
import { GAME_DISPLAY_NAMES, gameDisplayName } from "../../../../../src/lib/duel/gameNames";

const ROOT = resolve(import.meta.dir, "../../../../..");
const ASSETS = resolve(process.env.ASSETS ?? "");
const [out, sizes, only] = process.argv.slice(2) as [string, string, string?];
mkdirSync(out, { recursive: true });
const pub = (p: string) => `file://${ROOT}/public/${p}`;
const world = (n: string) => `url(file://${ASSETS}/worlds/${n}.png)`;
const nm = (t: string) => gameDisplayName(t as never);
const tile = (t: string) => pub(`tiles/${t}.webp`);
const groups: Record<string, string[]> = {};
for (const t of Object.keys(GAME_DISPLAY_NAMES)) {
  if (RETIRED_TYPES.has(t as never)) continue;
  let c: string | null = null;
  try {
    c = String(puzzleInfo(t as never).category);
  } catch {
    continue;
  }
  const k = c === "arcade" ? arcadeGroupOf(t) : c;
  if (k) (groups[k] ??= []).push(t);
}
const total = Object.values(groups).flat().length;
const FAM: [string, string, string][] = [
  ["word", "Word", "#4D8CFF"],
  ["number", "Number", "#3DDC84"],
  ["speed", "Speed", "#FF8A3D"],
  ["attention", "Attention", "#FF5FB8"],
  ["pattern", "Pattern", "#A06BFF"],
  ["logic", "Logic", "#2FD3B5"],
  ["retro", "Retro", "#36E2F5"],
  ["sports", "Sports", "#5BD75B"],
  ["cards", "Cards & Board", "#F0637C"],
  ["action", "Action", "#FF5A5F"],
  ["strategy", "Strategy", "#8E8BFF"],
];
const av = (a: string, s: number, x = "") =>
  `<i class="av ${x}" style="--s:${s};background-image:url(${pub(`identity/avatars/${a}.webp`)})"></i>`;
const P = {
  Kit: "meteor/comic-ink",
  Maya: "nucleus/lightning-core",
  Jo: "home-run/gem-ruby",
  Sol: "orbit/gem-amber",
  Bea: "gemstone/gem-jade",
  Finn: "hover/gem-amethyst",
} as const;
const coin = `<i class="coin"><svg viewBox="0 0 24 24"><path d="M13.4 4 7 13h4.2l-1.1 7L17 11h-4.4z"/></svg></i>`;
const joule = `<svg class="jl" viewBox="0 0 24 24"><path d="M14 1 4 13.5h6.2L8.5 23 20 9.6h-6.6z"/></svg>`;
const star = (n: number) =>
  `<span class="stars">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? "on" : ""}"><path d="m12 2.4 2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.400-6.7-5-4.600 6.700-.8z"/></svg>`).join("")}</span>`;
const go = `<svg class="chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>`;
const head = (t: string, more = "") =>
  `<div class="hd"><h2>${t}</h2>${more ? `<span class="more">${more}${go}</span>` : ""}</div>`;
const place = (i: number) => `<b class="pl p${i}">${i}</b>`;

const NAV = [
  ["home", "Home"],
  ["games", "Games"],
  ["tournaments", "Compete"],
  ["shop", "Shop"],
  ["profile", "You"],
] as const;
const bar = (on: string) =>
  `<nav><div class="w"><span class="jz">JOULZ</span>${NAV.map(([i, l]) => `<a class="${l === on ? "on" : ""}"><img src="${pub(`nav/${i}-2x.webp`)}">${l}</a>`).join("")}<span class="sp"></span><span class="find"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.500"/><path d="m16 16 5 5"/></svg>Search games<kbd>/</kbd></span><span class="bal">${coin}1,240</span><img class="nic" src="${pub("nav/friends-2x.webp")}"><span class="me">${av(P.Maya, 40)}Maya</span></div></nav>`;
const roomBar = (code: string, mid: string, right = "") =>
  `<nav class="room"><div class="w"><svg class="bolt" viewBox="0 0 24 24"><path d="M14 1 4 13.5h6.2L8.500 23 20 9.600h-6.600z"/></svg><span class="code">${code}</span><span class="sp"></span>${mid}<span class="sp"></span>${right}<svg class="ic" viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg><svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></div></nav>`;

const BASE = `
@font-face{font-family:Archivo;src:url(${pub("fonts/archivo-var-latin.woff2")}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100%;overflow:hidden;font-family:Archivo;color:#EEF2FF;font-size:calc(16*var(--u));font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
background:radial-gradient(ellipse 100% 60% at 50% 0%,rgb(226 192 122/.07),transparent 78%),linear-gradient(180deg,#171D2B,#121825 88%)}
body{--t2:#B5C6DD;--t3:#B0BCDA;--gold:#E2C07A;--cy:#22E4FF;--w:min(calc(1640*var(--u)),calc(100vw - 96*var(--u)))}
.w{width:var(--w);margin:0 auto}
nav{height:calc(76*var(--u));background:linear-gradient(180deg,#1d2538,#151b2a);box-shadow:inset 0 -1px 0 rgb(214 226 255/.13)}
nav .w{height:100%;display:flex;align-items:center;gap:calc(8*var(--u))}
.jz{font-weight:900;font-stretch:118%;font-size:calc(29*var(--u));letter-spacing:.02em;margin-right:calc(34*var(--u))}
nav a{display:flex;align-items:center;gap:calc(10*var(--u));height:calc(48*var(--u));padding:0 calc(18*var(--u)) 0 calc(12*var(--u));border-radius:calc(12*var(--u));font-weight:700;font-size:calc(17*var(--u));color:var(--t2)}
nav a img{width:calc(28*var(--u))}nav a.on{color:#fff;background:linear-gradient(180deg,#24397a,#142454);box-shadow:inset 0 1px 0 rgb(214 226 255/.2),inset 0 0 0 1px #2F4A94}
.sp{flex:1}
.find{display:flex;align-items:center;gap:calc(10*var(--u));width:calc(250*var(--u));height:calc(44*var(--u));padding:0 calc(10*var(--u)) 0 calc(14*var(--u));border-radius:calc(12*var(--u));background:#0f1424;box-shadow:inset 0 0 0 1px #2a355c;color:var(--t3);font-weight:600;font-size:calc(15*var(--u))}
.find svg,.ic,.chev{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;width:calc(19*var(--u))}
.find kbd{margin-left:auto}
kbd{display:inline-grid;place-items:center;min-width:calc(26*var(--u));height:calc(26*var(--u));padding:0 calc(7*var(--u));border-radius:calc(6*var(--u));background:linear-gradient(180deg,#2a3866,#1a2446);box-shadow:inset 0 1px 0 rgb(214 226 255/.28),inset 0 0 0 1px #3b4d80,0 calc(2*var(--u)) 0 #0a0f22;font:800 calc(14*var(--u)) Archivo;color:#EEF2FF}
.bal{display:flex;align-items:center;gap:calc(8*var(--u));font-weight:800;margin:0 calc(12*var(--u)) 0 calc(18*var(--u))}
.coin{display:inline-grid;place-items:center;width:calc(24*var(--u));height:calc(24*var(--u));border-radius:50%;background:linear-gradient(165deg,#FBEDC4,#E6C67E 34%,#D2AC5E 68%,#EED79C);box-shadow:inset 0 0 0 calc(2*var(--u)) #9A7A3A;flex:none}.coin svg{width:62%;fill:#3a2a0c}
.jl{width:calc(16*var(--u));fill:#C6FF3D;vertical-align:-.15em}
.nic{width:calc(34*var(--u));margin-right:calc(12*var(--u))}
.me{display:flex;align-items:center;gap:calc(10*var(--u));font-weight:800}
.av{display:inline-block;width:calc(var(--s)*var(--u));height:calc(var(--s)*var(--u));border-radius:50%;background-size:cover;flex:none;background-color:#0F1424;box-shadow:0 0 0 1.5px rgb(214 226 255/.25)}
.bolt{width:calc(28*var(--u));fill:var(--gold)}.code{font-stretch:125%;font-weight:900;letter-spacing:.06em;font-size:calc(24*var(--u));margin-left:calc(8*var(--u))}
.ic{width:calc(42*var(--u));padding:calc(9*var(--u));color:#DCE6F6}
main{height:calc(100vh - 76*var(--u));padding-top:calc(26*var(--u));overflow:hidden}
h1{font-stretch:125%;font-weight:900;letter-spacing:-.01em;line-height:1;font-size:calc(44*var(--u))}
h2{font-size:calc(23*var(--u));font-weight:900;font-stretch:115%}
h3{font-size:calc(19*var(--u));font-weight:800}
.hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:calc(14*var(--u))}
.more{color:var(--cy);font-weight:700;font-size:calc(15*var(--u));display:flex;align-items:center;gap:calc(3*var(--u))}.chev{width:calc(16*var(--u))}
.s{color:var(--t2);font-weight:600;font-size:calc(16*var(--u))}
.sm{color:var(--t3);font-weight:600;font-size:calc(14*var(--u))}
.lit{position:relative;background:linear-gradient(168deg,#22305A,#121B38);box-shadow:inset 0 1px 0 rgb(214 226 255/.2),inset 0 0 0 1px rgb(52 70 116/.7),0 calc(8*var(--u)) calc(18*var(--u)) calc(-6*var(--u)) rgb(2 4 12/.45);border-radius:calc(18*var(--u));overflow:hidden}
.pad{padding:calc(22*var(--u))}
.tint{background:radial-gradient(95% 120% at 100% 100%,color-mix(in srgb,var(--c) 34%,transparent),transparent 72%),linear-gradient(168deg,#22305A,#121B38)}
.btn{display:inline-grid;grid-auto-flow:column;gap:calc(10*var(--u));place-items:center;place-content:center;height:calc(52*var(--u));padding:0 calc(28*var(--u));border-radius:calc(12*var(--u));font-weight:800;font-size:calc(18*var(--u));background:linear-gradient(180deg,#24397a,#142454);box-shadow:inset 0 1px 0 rgb(214 226 255/.24),inset 0 0 0 1px #2F4A94,0 calc(4*var(--u)) 0 #0a1230;white-space:nowrap}
.gold{background:linear-gradient(165deg,#FBEDC4 0%,#E6C67E 34%,#D2AC5E 68%,#EED79C 100%);color:#1c1406;box-shadow:0 calc(5*var(--u)) 0 #A8843E;clip-path:polygon(calc(14*var(--u)) 0,100% 0,100% calc(100% - 14*var(--u)),calc(100% - 14*var(--u)) 100%,0 100%,0 calc(14*var(--u)));border-radius:0}
.gold{height:calc(60*var(--u));font-size:calc(21*var(--u));padding:0 calc(46*var(--u));box-shadow:inset 0 calc(-5*var(--u)) 0 #A8843E}
.bars{height:calc(10*var(--u));border-radius:99px;background:#0b1022;overflow:hidden}.bars i{display:block;height:100%;border-radius:99px}
.stars{display:inline-flex;gap:calc(1*var(--u))}.stars svg{width:calc(16*var(--u));fill:rgb(181 198 221/.25)}.stars .on{fill:var(--gold)}
.pl{width:calc(28*var(--u));height:calc(28*var(--u));border-radius:50%;display:grid;place-items:center;font-size:calc(15*var(--u));font-weight:900;color:var(--t2);flex:none}
.p1{background:linear-gradient(165deg,#FBEDC4,#E6C67E 34%,#D2AC5E 68%,#EED79C);color:#241a08}.p2{background:linear-gradient(165deg,#F6F9FF,#C9D3EA 45%,#97A5C6);color:#141a2a}.p3{background:linear-gradient(165deg,#F3CFA0,#D9A066 45%,#A86F3A);color:#241306}
.scene{background-size:cover;background-position:50% 50%}
.t{border-radius:calc(14*var(--u));overflow:hidden;position:relative;aspect-ratio:1;background-size:cover;box-shadow:inset 0 0 0 1px rgb(214 226 255/.2),0 calc(8*var(--u)) calc(16*var(--u)) calc(-6*var(--u)) rgb(2 4 12/.6)}
.g{display:grid}
`;

const lane = (v: number) => `${Math.round(v * 100)}%`;
function home(): string {
  const back = [
    "pool",
    "tubes",
    "matchup",
    "blockfall",
    "sudoku",
    "minesweeper",
    "swing",
    "wordsmith",
    "racing",
    "freecell",
  ];
  const card = (t: string, a: string, b: string, done: string) =>
    `<div class="lit day"><div class="im" style="background-image:url(${tile(t)})"></div><div class="pad2"><h3>${a}</h3><span class="s">${b}</span><div class="ft">${done}</div></div></div>`;
  return `<style>
.top{grid-template-columns:1fr calc(430*var(--u));gap:calc(20*var(--u));height:calc(404*var(--u))}
.hero{display:flex;flex-direction:column;justify-content:space-between;padding:calc(34*var(--u)) calc(38*var(--u))}
.hero .scene{position:absolute;inset:0;background-position:50% 62%}.hero .scene:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgb(9 12 26/.93),rgb(9 12 26/.7) 42%,rgb(9 12 26/.08) 74%)}
.hero>*{position:relative}.hero .scene{position:absolute}
.rank{display:flex;align-items:center;gap:calc(22*var(--u))}.rank img{width:calc(128*var(--u));margin:calc(-16*var(--u)) 0 calc(-16*var(--u)) calc(-14*var(--u))}
.big{font-size:calc(88*var(--u));font-weight:900;font-stretch:122%;line-height:.86;letter-spacing:-.03em}
.day{display:grid;grid-template-columns:calc(148*var(--u)) 1fr}.day .im{background-size:cover;background-position:50% 30%}.pad2{padding:calc(18*var(--u));display:flex;flex-direction:column;gap:calc(3*var(--u))}.ft{margin-top:auto;font-weight:700;font-size:calc(15*var(--u))}
.fr{display:flex;align-items:center;gap:calc(12*var(--u));height:calc(50*var(--u));font-weight:700}.fr .s{margin-left:auto;font-size:calc(14*var(--u))}
.ok{color:#5BE08A!important}
.goal{display:grid;grid-template-columns:1fr auto;gap:calc(6*var(--u)) calc(12*var(--u));font-weight:700;font-size:calc(15*var(--u));align-items:center}.goal .bars{grid-column:1/3;height:calc(7*var(--u))}
</style>${bar("Home")}<main class="w">
<div class="g top"><div class="lit hero"><div class="scene" style="background-image:${world("snake")}"></div>
<div class="rank"><img src="${pub("identity/emblems/volt.webp")}"><div><span class="s">Volt I</span><div class="big">1,482</div></div></div>
<div style="width:calc(470*var(--u))"><div class="bars"><i style="width:82%;background:var(--gold)"></i></div><div class="s" style="display:flex;justify-content:space-between;margin-top:calc(8*var(--u))"><span>18 to Surge III</span><span class="ok">Up 22 this week</span></div></div>
<div style="display:flex;gap:calc(14*var(--u));align-items:center"><span class="btn gold">Find a match</span><span class="btn" style="height:calc(60*var(--u))">Mixed games</span></div></div>
<div class="g" style="gap:calc(20*var(--u));grid-template-rows:auto 1fr"><div class="lit tint pad" style="--c:#22E4FF"><h2>Play friends</h2><div style="display:flex;gap:calc(10*var(--u));margin-top:calc(16*var(--u))"><span class="btn" style="flex:1">Create a room</span><span class="btn" style="background:#0f1424;box-shadow:inset 0 0 0 1px #344674;color:var(--t3);flex:1;font-stretch:115%">Enter a code</span></div></div>
<div class="lit pad" style="padding-block:calc(18*var(--u))">${head("Friends", "All 12")}${[
    ["Kit", "KiraPlays", "Playing Meteor", "ok"],
    ["Jo", "Sam_Volt", "In a room", "ok"],
    ["Finn", "Ollie_K", "7 h ago", ""],
  ]
    .map(
      ([a, n, s, c]) =>
        `<div class="fr">${av(P[a as keyof typeof P], 36)}${n}<span class="s ${c}">${s}</span></div>`,
    )
    .join("")}</div></div></div>
<div class="g" style="grid-template-columns:repeat(3,1fr) calc(430*var(--u));gap:calc(20*var(--u));margin-top:calc(22*var(--u));height:calc(200*var(--u))">
${card("codebreaker", "Daily Puzzle", "6 rounds, one try", `<span class="s">You haven’t played yet</span>`)}${card("rally", "Daily Arcade", "3 rounds, one try", `<div class="bars"><i style="width:33%;background:var(--cy)"></i></div><span class="s">1 of 3 played</span>`)}${card("matchup", "Today’s pick", "Gemstone", `<span class="s">Your best 162</span>`)}
<div class="lit pad g" style="align-content:space-between"><div class="hd" style="margin:0"><h2>This week</h2><span class="sm">Ends Monday</span></div>${[
    ["Play 3 games new to you", "0 of 3", 0.02],
    ["Score 150 in 3 Number games", "1 of 3", 0.33],
    ["Score 175 in both Dailies", "2 of 3", 0.66],
  ]
    .map(
      ([a, b, v]) =>
        `<div class="goal"><span>${a}</span><span class="s">${b}</span><div class="bars"><i style="width:${lane(v as number)};background:#C6FF3D"></i></div></div>`,
    )
    .join("")}</div></div>
<div style="margin-top:calc(26*var(--u))">${head("Jump back in", `All ${total} games`)}<div class="g" style="grid-template-columns:repeat(10,1fr);gap:calc(16*var(--u))">${back.map((t, i) => `<div><div class="t" style="background-image:url(${tile(t)})"></div><div style="font-weight:800;margin-top:calc(9*var(--u));font-size:calc(15*var(--u));white-space:nowrap">${nm(t)}</div>${star([2, 1, 3, 1, 2, 0, 1, 2, 0, 1][i]!)}</div>`).join("")}</div></div></main>`;
}

function games(): string {
  const shelf = (k: string, n = 9) => {
    const f = FAM.find((x) => x[0] === k)!;
    return `<section><div class="hd"><h2><i class="dot" style="background:${f[2]}"></i>${f[1]}</h2><span class="more">All ${groups[k]!.length}${go}</span></div><div class="row">${groups[
      k
    ]!.slice(0, n)
      .map(
        (t, i) =>
          `<div class="c ${t === "tents" ? "hov" : ""}"><div class="t" style="background-image:url(${tile(t)})"></div><b>${nm(t)}</b>${star((i * 5 + k.length) % 4)}</div>`,
      )
      .join("")}</div></section>`;
  };
  return `<style>
main{display:grid;grid-template-columns:calc(236*var(--u)) 1fr;gap:calc(32*var(--u))}
.side a{display:flex;align-items:center;gap:calc(12*var(--u));height:calc(43*var(--u));padding:0 calc(14*var(--u));border-radius:calc(11*var(--u));font-weight:700;font-size:calc(17*var(--u));color:#DCE6F6}.side a span{margin-left:auto;color:var(--t3);font-size:calc(15*var(--u))}.side a.on{background:linear-gradient(180deg,#24397a,#142454);box-shadow:inset 0 1px 0 rgb(214 226 255/.2),inset 0 0 0 1px #2F4A94;color:#fff}
.dot{display:inline-block;width:calc(11*var(--u));height:calc(11*var(--u));transform:rotate(45deg);border-radius:2px;margin-right:calc(2*var(--u))}h2 .dot{margin-right:calc(12*var(--u))}
.feat{height:calc(290*var(--u));padding:calc(30*var(--u)) calc(34*var(--u));display:flex;flex-direction:column;justify-content:space-between}.feat .scene{position:absolute;inset:0;background-position:50% 48%}.feat .scene:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgb(9 12 26/.94),rgb(9 12 26/.72) 38%,rgb(9 12 26/.05) 76%)}.feat>div:not(.scene){position:relative}
section{margin-top:calc(24*var(--u))}.row{display:grid;grid-template-columns:repeat(9,1fr);gap:calc(14*var(--u))}
.c b{display:block;font-size:calc(15*var(--u));font-weight:800;margin:calc(8*var(--u)) 0 calc(2*var(--u));line-height:1.15}
</style>${bar("Games")}<main class="w"><div class="side"><h1 style="margin-bottom:calc(20*var(--u))">Games</h1><a class="on">All games<span>${total}</span></a><a>For you</a><a>Close to a star<span>5</span></a><div style="height:1px;background:rgb(214 226 255/.13);margin:calc(12*var(--u)) 0"></div>${FAM.map(([k, l, c]) => `<a><i class="dot" style="background:${c}"></i>${l}<span>${groups[k]!.length}</span></a>`).join("")}
<div class="lit pad" style="margin-top:calc(22*var(--u));padding:calc(18*var(--u))"><span class="s">Your stars</span><div style="font-size:calc(34*var(--u));font-weight:900;font-stretch:115%">74 <span class="s">of ${total * 3}</span></div><div class="bars" style="margin-top:calc(8*var(--u))"><i style="width:23%;background:var(--gold)"></i></div></div></div>
<div><div class="lit feat"><div class="scene" style="background-image:${world("tubes")}"></div><div><span class="s">Game of the week</span><h1 style="font-size:calc(52*var(--u));margin-top:calc(8*var(--u))">Polypotions</h1><p class="s" style="font-size:calc(18*var(--u));margin-top:calc(12*var(--u))">${puzzleInfo("tubes" as never).goal}</p></div><div style="display:flex;align-items:center;gap:calc(26*var(--u))"><span class="btn gold">Play</span><span class="s">Your best <b style="color:#fff">168</b></span><span>${star(2)}</span><span class="s">7 more for the third star</span></div></div>
${shelf("logic")}${shelf("retro")}${shelf("sports")}${shelf("word")}</div></main>`;
}

function compete(): string {
  const tiers = [
    ["spark", "Spark", 0],
    ["charge", "Charge", 0],
    ["volt", "Volt", 1],
    ["surge", "Surge", 0],
    ["storm", "Storm", 0],
    ["lightning", "Lightning", 0],
  ] as const;
  const board: [string, string, string, string][] = [
    ["Bea", "Priya", "Lightning", "2,418"],
    ["Finn", "Noor", "Lightning", "2,377"],
    ["Sol", "Callum", "Storm I", "2,140"],
    ["Jo", "Isla", "Storm I", "2,112"],
    ["Kit", "Theo", "Storm II", "2,046"],
    ["Bea", "Amara", "Storm II", "2,031"],
  ];
  const near: [number, string, string, string][] = [
    [811, "Jo", "Sam_Volt", "1,491"],
    [812, "Maya", "Maya", "1,482"],
    [813, "Kit", "KiraPlays", "1,476"],
  ];
  const ev = (when: string, n: string, s: string, w: string, live = false, b = "Enter") =>
    `<div class="lit ev"><div class="scene" style="background-image:${world(w)}"></div><div class="in">${live ? `<span class="live">Live</span>` : `<span class="when">${when}</span>`}<h3>${n}</h3><span class="s">${s}</span></div><span class="btn">${b}</span></div>`;
  return `<style>
.top{grid-template-columns:1fr calc(470*var(--u));gap:calc(22*var(--u))}
.rk{padding:calc(32*var(--u)) calc(36*var(--u));height:calc(534*var(--u));display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(60% 110% at 84% 22%,rgb(226 192 122/.2),transparent 70%),linear-gradient(168deg,#22305A,#121B38)}
.lad{display:grid;grid-template-columns:repeat(6,1fr);position:relative}.lad:before{content:"";position:absolute;left:8%;right:8%;top:calc(49*var(--u));height:calc(4*var(--u));background:#0b1022}.lad:after{content:"";position:absolute;left:8%;width:49%;top:calc(49*var(--u));height:calc(4*var(--u));background:var(--gold)}
.lad div{display:grid;justify-items:center;gap:calc(4*var(--u));position:relative;z-index:1;font-weight:700;color:var(--t3);font-size:calc(15*var(--u))}.lad img{height:calc(100*var(--u))}.lad .now{color:#fff}.lad .far img{filter:saturate(.25) brightness(.55)}
.lr{display:flex;align-items:center;gap:calc(12*var(--u));height:calc(44*var(--u));font-weight:700}.lr b.n{width:calc(40*var(--u));text-align:center;color:var(--t2)}.lr .s{margin-left:auto;font-size:calc(14*var(--u))}.lr strong{width:calc(66*var(--u));text-align:right;font-weight:900}.lr.me{display:flex;margin:0 calc(-10*var(--u));padding:0 calc(10*var(--u));background:rgb(34 228 255/.12);box-shadow:inset calc(3*var(--u)) 0 0 var(--cy);border-radius:calc(9*var(--u))}
.ev{height:calc(286*var(--u));display:flex;flex-direction:column}.ev .scene{height:calc(118*var(--u))}.ev .in{padding:calc(14*var(--u)) calc(18*var(--u)) 0;display:grid;gap:calc(4*var(--u))}.ev .btn{margin:auto calc(18*var(--u)) calc(18*var(--u));height:calc(44*var(--u));font-size:calc(16*var(--u))}
.when{color:var(--gold);font-weight:800;font-size:calc(15*var(--u))}.live{justify-self:start;background:#E5243F;border-radius:calc(6*var(--u));padding:calc(2*var(--u)) calc(9*var(--u));font-weight:800;font-size:calc(14*var(--u))}
.big{font-size:calc(112*var(--u));font-weight:900;font-stretch:122%;line-height:.84;letter-spacing:-.03em}
</style>${bar("Compete")}<main class="w"><div class="g top"><div class="lit rk"><div style="display:flex;justify-content:space-between"><div><span class="s" style="font-size:calc(20*var(--u))">Volt I, 812th in the UK</span><div class="big" style="margin-top:calc(12*var(--u))">1,482</div></div><div style="display:grid;gap:calc(12*var(--u));align-content:start;width:calc(330*var(--u))"><span class="btn gold">Find a match</span><span class="btn">Mixed games</span></div></div>
<div class="lad">${tiers.map(([f, l, n]) => `<div class="${n ? "now" : ["surge", "storm", "lightning"].includes(f) ? "far" : ""}"><img src="${pub(`identity/emblems/${f}.webp`)}">${l}</div>`).join("")}</div>
<div class="g" style="grid-template-columns:repeat(4,1fr);gap:calc(20*var(--u))">${[
    ["Puzzles", "1,530"],
    ["Arcade", "1,410"],
    ["Won", "41 of 71"],
    ["To Surge III", "18"],
  ]
    .map(
      ([a, b]) =>
        `<div style="border-top:1px solid rgb(214 226 255/.16);padding-top:calc(12*var(--u))"><span class="s">${a}</span><div style="font-size:calc(28*var(--u));font-weight:900;font-stretch:112%">${b}</div></div>`,
    )
    .join("")}</div></div>
<div class="lit pad">${head("Leaderboard", "UK")}${board.map(([a, n, t, r], i) => `<div class="lr"><b class="n" style="display:grid;place-items:center">${i < 3 ? place(i + 1) : i + 1}</b>${av(P[a as keyof typeof P], 32)}${n}<span class="s">${t}</span><strong>${r}</strong></div>`).join("")}<div style="height:1px;background:rgb(214 226 255/.16);margin:calc(10*var(--u)) 0"></div>${near.map(([i, a, n, r]) => `<div class="lr ${a === "Maya" ? "me" : ""}"><b class="n">${i}</b>${av(P[a as keyof typeof P], 32)}${n}${a === "Maya" ? `<span style="color:var(--cy);font-size:calc(14*var(--u))">You</span>` : ""}<strong style="margin-left:auto">${r}</strong></div>`).join("")}</div></div>
<div style="margin-top:calc(28*var(--u))">${head("Tournaments", "All 5")}<div class="g" style="grid-template-columns:repeat(5,1fr);gap:calc(18*var(--u))">${ev("", "Lunchtime Arena", "Mixed, free, ends 3:18 pm", "ricochet", true)}${ev("", "Number Day", "Number, 50 coins, ends midnight", "nucleus", true)}${ev("8:00 pm", "Evening Arena", "Mixed, free", "snake", false, "Remind me")}${ev("Tomorrow, 1:00 pm", "Lunchtime Arena", "Mixed, free", "minigolf", false, "Remind me")}${ev("Saturday, 7:00 pm", "Saturday night quiz", "6 rounds, room PLAY", "pool", false, "Remind me")}</div></div></main>`;
}

function shop(): string {
  const set: [string, string, string][] = [
    ["card-art.neon-city", "Neon City", "Card art"],
    ["name-colour.emerald-glow", "Emerald Glow", "Name colour"],
    ["card-art.sunset", "Sunset", "Card art"],
    ["card-art.galaxy", "Galaxy", "Card art"],
    ["card-art.lava", "Lava", "Card art"],
    ["avatar-finish.chrome", "Chrome", "Avatar finish"],
  ];
  const it = (f: string, n: string, k: string, c: string, d: string) =>
    `<div class="lit it"><div class="im" style="background-image:url(${pub(`shop/${f}.webp`)})"></div><div class="in"><h3 style="color:${d}">${n}</h3><span class="s">${k}</span></div><span class="btn">${coin}${c}</span></div>`;
  return `<style>
.top{grid-template-columns:1fr calc(560*var(--u));gap:calc(22*var(--u));height:calc(470*var(--u))}
.im{background-size:cover;background-position:50% 50%;background-color:#07080d}
.st{display:grid;grid-template-columns:repeat(3,1fr);gap:calc(14*var(--u))}.st .im{height:calc(120*var(--u));border-radius:calc(11*var(--u));box-shadow:inset 0 0 0 1px rgb(214 226 255/.16)}.st b{display:block;margin-top:calc(8*var(--u));font-size:calc(16*var(--u))}
.st .sel .im{box-shadow:inset 0 0 0 calc(3*var(--u)) var(--cy)}
.stage{display:grid;place-items:center;align-content:center;gap:calc(22*var(--u));background:radial-gradient(70% 60% at 50% 34%,#3a2766,transparent 75%),linear-gradient(168deg,#22305A,#121B38)}
.pc{width:calc(470*var(--u));height:calc(190*var(--u));border-radius:calc(14*var(--u));background-size:cover;background-position:50% 50%;box-shadow:0 0 0 calc(6*var(--u)) #1b1130,0 0 0 calc(8*var(--u)) #8f6bff,0 calc(24*var(--u)) calc(40*var(--u)) rgb(2 4 12/.6);display:flex;align-items:center;gap:calc(18*var(--u));padding:0 calc(24*var(--u))}
.it{display:flex;flex-direction:column}.it .im{height:calc(196*var(--u));background-size:contain;background-repeat:no-repeat}.it .in{padding:calc(14*var(--u)) calc(16*var(--u)) calc(12*var(--u))}.it .btn{margin:0 calc(16*var(--u)) calc(18*var(--u));height:calc(46*var(--u))}
.seg{display:inline-flex;padding:calc(4*var(--u));border-radius:calc(13*var(--u));background:#121B38;box-shadow:inset 0 0 0 1px #344674}.seg span{padding:calc(9*var(--u)) calc(30*var(--u));font-weight:800;color:var(--t2);border-radius:calc(10*var(--u))}.seg .on{background:linear-gradient(180deg,#24397a,#142454);box-shadow:inset 0 0 0 1px #2F4A94;color:#fff}
</style>${bar("Shop")}<main class="w"><div class="hd" style="margin-bottom:calc(20*var(--u))"><h1>Shop</h1><div class="seg"><span class="on">Shop</span><span>Pass</span><span>Plus</span></div></div>
<div class="g top"><div class="lit pad" style="padding:calc(28*var(--u));display:flex;flex-direction:column;justify-content:space-between"><div class="hd" style="margin:0"><div><h1 style="font-size:calc(38*var(--u))">City Lights</h1><p class="s" style="margin-top:calc(8*var(--u))">This week’s set, six items, ends Monday</p></div></div><div class="st">${set.map(([f, n, k], i) => `<div class="${i === 3 ? "sel" : ""}"><div class="im" style="background-image:url(${pub(`shop/${f}.webp`)})"></div><b>${n} <span class="sm" style="margin-left:calc(4*var(--u))">${k}</span></b></div>`).join("")}</div></div>
<div class="lit stage"><span class="s">On your card now: Galaxy</span><div class="pc" style="background-image:url(${pub("cosmetics/redrawn/card-art.galaxy.webp")})">${av(P.Maya, 96)}<div><div style="font-size:calc(31*var(--u));font-weight:900;font-stretch:112%;color:#5BE08A">Maya</div><div class="s">Logician</div><div style="margin-top:calc(8*var(--u));font-weight:800;background:rgb(6 8 15/.75);border-radius:99px;padding:calc(5*var(--u)) calc(15*var(--u));display:inline-block">Volt I <span style="margin-left:calc(8*var(--u))">1,482</span></div></div></div>
<div style="display:flex;align-items:center;gap:calc(18*var(--u))"><span class="btn gold">${coin}Buy the set, 5,500</span><span class="s">1,700 less than<br>one by one</span></div></div></div>
<div style="margin-top:calc(26*var(--u))">${`<div class="hd"><h2>Today</h2><span class="sm">Changes at midnight</span></div>`}<div class="g" style="grid-template-columns:repeat(7,1fr);gap:calc(16*var(--u))">${it("frame.obsidian", "Obsidian", "Frame", "1,600", "#B79BFF")}${it("card-back.holo-foil", "Holo Foil", "Card back", "1,600", "#B79BFF")}${it("name-colour.gold-leaf", "Gold Leaf", "Name colour", "1,000", "#E2C07A")}${it("game-skin.apex.molten-gold", "Molten Gold", "Apex skin", "2,800", "#7FE9FF")}${it("card-art.aurora", "Aurora", "Card art", "2,400", "#7FE9FF")}${it("celebration.fireworks", "Fireworks", "Celebration", "2,000", "#B79BFF")}${it("game-skin.crazy-golf.disco", "Disco", "Crazy Golf skin", "1,400", "#B79BFF")}</div></div></main>`;
}

function radar(ax: [string, string, number][], s = 300): string {
  const c = s / 2,
    R = s * 0.33,
    at = (i: number, r: number) => {
      const a = -Math.PI / 2 + (i / ax.length) * Math.PI * 2;
      return [c + Math.cos(a) * r, c + Math.sin(a) * r] as const;
    };
  return `<svg viewBox="0 0 ${s} ${s}" style="width:100%;display:block">${[0.33, 0.66, 1]
    .map(
      (k) =>
        `<polygon points="${ax
          .map((_, i) =>
            at(i, R * k)
              .map((v) => v.toFixed(1))
              .join(),
          )
          .join(" ")}" fill="none" stroke="rgb(181 198 221/.22)"/>`,
    )
    .join("")}<polygon points="${ax
    .map((a, i) =>
      at(i, R * a[2])
        .map((v) => v.toFixed(1))
        .join(),
    )
    .join(
      " ",
    )}" fill="rgb(34 228 255/.2)" stroke="#22E4FF" stroke-width="2.5" stroke-linejoin="round"/>${ax
    .map((a, i) => {
      const [x, y] = at(i, R * a[2]),
        [lx, ly] = at(i, R + 21);
      return `<circle cx="${x}" cy="${y}" r="4.500" fill="${a[1]}"/><text x="${lx}" y="${ly + 4}" text-anchor="middle" font-size="13" font-weight="700" fill="#DCE6F6">${a[0]}</text>`;
    })
    .join("")}</svg>`;
}
function you(): string {
  const badges = [
    ["score-attack-champion", "Score Attack Champion"],
    ["hot-streak", "Hot Streak"],
    ["challenger", "Challenger"],
    ["daily-habit", "Daily Habit"],
    ["founding-player", "Founding Player"],
    ["first-star", "First Star"],
    ["friendly", "Friendly"],
    ["first-win", "First Win"],
  ];
  const best = [
    "matchup",
    "wordsmith",
    "tubes",
    "racing",
    "swing",
    "queens",
    "snake",
    "pool",
    "whack",
    "flow",
    "mahjong",
    "target",
    "sudoku",
    "blockfall",
    "swapword",
    "homerun",
    "laser",
    "chain",
    "bubble",
    "skyline",
    "tripeaks",
    "maze",
    "pinball",
    "numhunt",
  ];
  return `<style>
main{display:grid;grid-template-columns:calc(500*var(--u)) 1fr;gap:calc(26*var(--u))}
.pc{height:calc(330*var(--u));border-radius:calc(18*var(--u));background-size:cover;background-position:62% 50%;box-shadow:inset 0 0 0 calc(7*var(--u)) #D2AC5E,inset 0 0 0 calc(9*var(--u)) #6b5021,0 calc(18*var(--u)) calc(36*var(--u)) rgb(2 4 12/.5);padding:calc(34*var(--u));display:flex;flex-direction:column;justify-content:space-between}
.st4{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(16*var(--u))}.st4 .lit{padding:calc(18*var(--u)) calc(20*var(--u))}.st4 b{display:block;font-size:calc(40*var(--u));font-weight:900;font-stretch:115%;line-height:1.1}
.bd{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(16*var(--u)) calc(8*var(--u));justify-items:center;text-align:center;font-weight:700;font-size:calc(14*var(--u))}.bd img{height:calc(70*var(--u));display:block;margin:0 auto calc(6*var(--u))}
</style>${bar("You")}<main class="w"><div style="display:grid;gap:calc(20*var(--u));align-content:start"><div class="pc" style="background-image:url(${pub("cosmetics/redrawn/card-art.galaxy.webp")})"><div style="display:flex;align-items:center;gap:calc(20*var(--u))">${av(P.Maya, 124)}<div><h1 style="font-size:calc(42*var(--u))">Maya</h1><div class="s" style="font-size:calc(19*var(--u));margin-top:calc(8*var(--u))">Logician</div></div></div><div style="display:flex;align-items:center;gap:calc(14*var(--u))"><img style="height:calc(74*var(--u));margin:calc(-8*var(--u)) 0" src="${pub("identity/emblems/volt.webp")}"><span style="font-weight:900;font-size:calc(30*var(--u));font-stretch:115%">1,482</span><span class="s">Volt I</span></div></div>
<div style="display:flex;gap:calc(12*var(--u))"><span class="btn" style="flex:1">Customise card</span><span class="btn">Share</span><span class="btn">Settings</span></div>
<div class="lit pad"><div class="hd" style="margin:0"><h2>How you play</h2><span class="sm">Against the UK median</span></div><div class="g" style="grid-template-columns:1fr 1fr;margin:calc(4*var(--u)) calc(-16*var(--u)) calc(-14*var(--u))">${radar(
    [
      ["Word", "#4D8CFF", 0.88],
      ["Number", "#3DDC84", 0.6],
      ["Speed", "#FF8A3D", 0.7],
      ["Attention", "#FF5FB8", 0.52],
      ["Pattern", "#A06BFF", 0.64],
      ["Logic", "#2FD3B5", 0.95],
    ],
  )}${radar([
    ["Retro", "#36E2F5", 0.8],
    ["Sports", "#5BD75B", 0.72],
    ["Cards", "#F0637C", 0.4],
    ["Action", "#FF5A5F", 0.55],
    ["Strategy", "#8E8BFF", 0.66],
  ])}</div></div>
<div class="lit pad">${head("Trophies and medals", "All 5")}<div style="display:flex;justify-content:space-around;align-items:flex-end">${["trophies/gold", "trophies/silver", "medals/gold", "medals/silver", "medals/bronze"].map((f) => `<img style="height:calc(104*var(--u))" src="${pub(`identity/${f}.webp`)}">`).join("")}</div></div></div>
<div style="display:grid;gap:calc(20*var(--u));align-content:start"><div class="st4">${[
    ["Rated wins", "58%", "41 of 71", 0.58, "#16C35B"],
    ["Stars", "74", `of ${total * 3}`, 0.23, "#E2C07A"],
    ["Daily streak", "12", "best 19", 0.63, "#FF8A3D"],
    ["Level", "12", "430 of 1,000 Joules", 0.43, "#C6FF3D"],
  ]
    .map(
      ([a, b, c, v, k]) =>
        `<div class="lit"><span class="s">${a}</span><b>${b}</b><span class="sm">${c}</span><div class="bars" style="margin-top:calc(12*var(--u));height:calc(7*var(--u))"><i style="width:${lane(v as number)};background:${k}"></i></div></div>`,
    )
    .join("")}</div>
<div class="g" style="grid-template-columns:1fr 1fr;gap:calc(20*var(--u))"><div class="lit pad">${head("Badges", "9 of 54")}<div class="bd">${badges.map(([f, n]) => `<div><img src="${pub(`identity/badges/${f}.webp`)}">${n}</div>`).join("")}</div></div>
<div class="lit pad">${head("Last matches", "All")}${[
    ["Kit", "KiraPlays", "Won 4 to 2", "+14", 1],
    ["Sol", "Callum", "Lost 2 to 4", "−9", 0],
    ["Bea", "Priya", "Won 5 to 1", "+17", 1],
    ["Jo", "Sam_Volt", "Won 4 to 3", "+11", 1],
    ["Finn", "Ollie_K", "Lost 3 to 4", "−7", 0],
  ]
    .map(
      ([a, n, r, d, w]) =>
        `<div style="display:flex;align-items:center;gap:calc(12*var(--u));height:calc(47*var(--u));font-weight:700;border-top:1px solid rgb(214 226 255/.1)">${av(P[a as keyof typeof P], 32)}${n}<span class="s" style="margin-left:auto">${r}</span><strong style="width:calc(44*var(--u));text-align:right;color:${w ? "#5BE08A" : "#FF8296"}">${d}</strong></div>`,
    )
    .join("")}</div></div>
<div class="lit pad">${head("Stars by game", `All ${total}`)}<div class="g" style="grid-template-columns:repeat(12,1fr);gap:calc(12*var(--u))">${best.map((t, i) => `<div style="text-align:center"><div class="t" style="background-image:url(${tile(t)});margin-bottom:calc(8*var(--u))"></div>${star(i < 3 ? 3 : i < 11 ? 2 : 1)}</div>`).join("")}</div></div></div></main>`;
}

function lobby(): string {
  const seats: [string, string, string][] = [
    ["nucleus/lightning-core", "Maya", "You, host"],
    ["meteor/comic-ink", "Kit", "Ready"],
    ["home-run/gem-ruby", "Jo", "Ready"],
    ["orbit/gem-amber", "Sol", "Ready"],
    ["gemstone/gem-jade", "Bea", "Ready"],
    ["hover/gem-amethyst", "Finn", "Ready"],
  ];
  const line = (a: string, b: string) =>
    `<div class="ln"><span class="s">${a}</span><b>${b}</b></div>`;
  return `<style>
main{display:grid;grid-template-columns:calc(330*var(--u)) 1fr calc(330*var(--u));gap:calc(26*var(--u))}
.ln{display:flex;justify-content:space-between;align-items:center;height:calc(50*var(--u));border-top:1px solid rgb(214 226 255/.12);font-size:calc(16*var(--u))}
.seat{height:calc(148*var(--u));display:grid;justify-items:center;align-content:center;gap:calc(4*var(--u));font-weight:800;font-size:calc(18*var(--u))}.seat .av{margin-bottom:calc(6*var(--u))}
.free{background:none;box-shadow:inset 0 0 0 1.5px rgb(181 198 221/.22);color:var(--t3);font-weight:600;font-size:calc(15*var(--u))}
.seat.host{box-shadow:inset 0 0 0 calc(2*var(--u)) var(--cy)}
.codeb{text-align:center;padding:calc(10*var(--u)) 0 calc(24*var(--u))}.codeb div{font-size:calc(150*var(--u));font-weight:900;font-stretch:125%;letter-spacing:.05em;line-height:.95;margin-right:-.05em}
.msg{display:grid;grid-template-columns:auto 1fr;gap:calc(10*var(--u));font-weight:600;font-size:calc(15*var(--u));line-height:1.3}.msg b{display:block;font-size:calc(14*var(--u));color:var(--t2)}
</style>${roomBar("SAFE", `<span class="s">Waiting for the host to start</span>`)}<main class="w">
<div style="display:grid;gap:calc(20*var(--u));align-content:start"><div class="lit pad">${head("This room")}${line("Rounds", "6")}${line("Games", "Mixed")}${line("Level", "Normal")}${line("Length", "About 12 minutes")}${line("Format", "Classic")}<span class="btn" style="width:100%;margin-top:calc(14*var(--u))">Change settings</span></div>
<div class="lit pad">${head("Games in the mix")}<div class="g" style="grid-template-columns:repeat(4,1fr);gap:calc(9*var(--u))">${["wordsmith", "snake", "queens", "racing", "matchup", "tubes", "swing", "target"].map((t) => `<div class="t" style="border-radius:calc(10*var(--u));background-image:url(${tile(t)})"></div>`).join("")}</div><p class="sm" style="margin-top:calc(12*var(--u))">Six are dealt when you start.</p></div></div>
<div style="display:flex;flex-direction:column"><div class="codeb"><span class="s">Join at joulz.uk with</span><div>SAFE</div><span style="display:flex;gap:calc(12*var(--u));justify-content:center;margin-top:calc(18*var(--u))"><span class="btn">Copy link</span><span class="btn">Share</span><span class="btn">Show a QR code</span></span></div>
<div class="g" style="grid-template-columns:repeat(4,1fr);gap:calc(14*var(--u))">${seats.map(([a, n, s], i) => `<div class="lit seat ${i ? "" : "host"}">${av(a, 66)}${n}<span class="sm" style="${s === "Ready" ? "color:#5BE08A" : "color:var(--cy)"}">${s}</span></div>`).join("")}${Array.from({ length: 6 }, () => `<div class="lit seat free">Open seat</div>`).join("")}</div>
<div style="display:flex;align-items:center;justify-content:center;gap:calc(24*var(--u));margin-top:calc(26*var(--u))"><span class="btn gold" style="width:calc(420*var(--u))">Start game</span><span class="s">6 of 16 here, all ready</span></div></div>
<div class="lit pad" style="height:calc(100% - 26*var(--u));display:flex;flex-direction:column">${head("Chat")}<div style="display:grid;gap:calc(18*var(--u));margin-top:auto">${[
    ["Kit", "Rematch. I want my crown back"],
    ["Bea", "Please deal Polypotions"],
    ["Finn", "Anything but Kakuro"],
    ["Sol", "Ready when you are"],
  ]
    .map(
      ([n, t]) =>
        `<div class="msg">${av(P[n as keyof typeof P], 34)}<div><b>${n}</b>${t}</div></div>`,
    )
    .join(
      "",
    )}</div><div class="find" style="width:100%;margin-top:calc(22*var(--u))">Say something</div></div></main>`;
}

const R6: [keyof typeof P, number[], number][] = [
  ["Maya", [165, 174, 170, 179, 175], 0],
  ["Kit", [170, 168, 161, 172, 189], 0],
  ["Jo", [152, 171, 158, 180, 156], 0],
  ["Sol", [160, 158, 155, 170, 162], 0],
  ["Bea", [141, 152, 156, 160, 183], 1],
  ["Finn", [150, 155, 153, 165, 158], -1],
];
const RT = ["wordsmith", "snake", "target", "swing", "queens", "minigolf"];
function standings(): string {
  const rows = R6.map(([n, r, d]) => ({ n, r, d, t: r.reduce((a, b) => a + b, 0) })).sort(
      (a, b) => b.t - a.t,
    ),
    top = rows[0]!.t;
  const bestOf = RT.map((_, i) => Math.max(...rows.map((x) => x.r[i] ?? 0)));
  return `<style>
main{display:grid;grid-template-columns:1fr calc(440*var(--u));gap:calc(26*var(--u))}
.tb{padding:calc(12*var(--u)) calc(26*var(--u)) calc(16*var(--u))}
.rw{display:grid;grid-template-columns:calc(44*var(--u)) calc(270*var(--u)) repeat(6,1fr) calc(150*var(--u));align-items:center;height:calc(94*var(--u));border-top:1px solid rgb(214 226 255/.12);position:relative}
.rw.h{height:calc(94*var(--u));border:0;font-weight:700;color:var(--t2);font-size:calc(14*var(--u))}.rw.h img{width:calc(50*var(--u));border-radius:calc(10*var(--u));display:block;margin:0 auto calc(5*var(--u))}
.rw>span{text-align:center;font-weight:700;font-size:calc(20*var(--u));color:#DCE6F6}.rw .nm{display:flex;align-items:center;gap:calc(14*var(--u));font-weight:800;font-size:calc(22*var(--u));color:#fff;text-align:left}
.rw strong{text-align:right;font-size:calc(38*var(--u));font-weight:900;font-stretch:118%}
.rw .bst{color:var(--gold);font-weight:900}
.rw.me{background:rgb(34 228 255/.12);box-shadow:inset calc(4*var(--u)) 0 0 var(--cy);margin:0 calc(-26*var(--u));padding:0 calc(26*var(--u));border-color:transparent}
.gp{position:absolute;left:calc(44*var(--u));right:0;bottom:0;height:calc(3*var(--u))}
.mv{display:inline-block;border:calc(6*var(--u)) solid transparent}.up{border-bottom-color:#16C35B;transform:translateY(calc(-3*var(--u)))}.dn{border-top-color:#FF6B7F;transform:translateY(calc(3*var(--u)))}
.nx{height:calc(520*var(--u));display:flex;flex-direction:column;justify-content:flex-end;padding:calc(28*var(--u))}.nx .scene{position:absolute;inset:0;background-position:72% 50%}.nx .scene:after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgb(9 12 26/.95),rgb(9 12 26/.55) 42%,transparent 70%)}.nx>*:not(.scene){position:relative}
</style>${roomBar("SAFE", `<span class="segs">${[1, 1, 1, 1, 1, 0].map((x) => `<i style="display:inline-block;width:calc(64*var(--u));height:calc(7*var(--u));border-radius:9px;margin:0 calc(3*var(--u));background:${x ? "#22E4FF" : "rgb(181 198 221/.25)"}"></i>`).join("")}</span>`)}<main class="w"><div><div style="display:flex;align-items:baseline;gap:calc(20*var(--u));margin-bottom:calc(20*var(--u))"><h1 style="font-size:calc(52*var(--u))">You lead by 0</h1><span class="s" style="font-size:calc(20*var(--u))">One round left</span></div>
<div class="lit tb"><div class="rw h"><i></i><i></i>${RT.map((t, i) => `<div style="text-align:center;${i === 5 ? "opacity:.45" : ""}"><img src="${tile(t)}">Round ${i + 1}</div>`).join("")}<div style="text-align:right;align-self:end;padding-bottom:calc(16*var(--u))">Total</div></div>
${rows.map((p, i) => `<div class="rw ${p.n === "Maya" ? "me" : ""}">${place(i + 1)}<span class="nm">${av(P[p.n], 52)}${p.n}${p.n === "Maya" ? `<span style="color:var(--cy);font-size:calc(15*var(--u))">You</span>` : ""}${p.d ? `<i class="mv ${p.d > 0 ? "up" : "dn"}"></i>` : ""}</span>${p.r.map((v, k) => `<span class="${v === bestOf[k] ? "bst" : ""}">${v}</span>`).join("")}<span style="color:rgb(181 198 221/.35)">–</span><strong>${p.t}</strong></div>`).join("")}</div>
<p class="s" style="margin-top:calc(16*var(--u))">Gold is the best score of that round. ${rows[1]!.n} is ${top - rows[1]!.t} behind you.</p></div>
<div style="display:grid;gap:calc(20*var(--u));align-content:start"><div class="lit nx"><div class="scene" style="background-image:${world("minigolf")}"></div><span class="s">Final round</span><h1 style="font-size:calc(46*var(--u));margin:calc(8*var(--u)) 0 calc(12*var(--u))">Crazy Golf</h1><p class="s" style="font-size:calc(18*var(--u))">${puzzleInfo("minigolf" as never).goal}</p><span class="btn gold" style="margin-top:calc(24*var(--u))">Ready</span></div>
<div class="lit pad">${head("Chat")}<div style="display:grid;gap:calc(14*var(--u));font-weight:600;font-size:calc(16*var(--u))">${[
    ["Kit", "Best round of my life and still second"],
    ["Bea", "183! Where was that all night"],
  ]
    .map(
      ([n, t]) =>
        `<div style="display:flex;gap:calc(12*var(--u));align-items:center">${av(P[n as keyof typeof P], 34)}${t}</div>`,
    )
    .join(
      "",
    )}</div><div class="find" style="width:100%;margin-top:calc(18*var(--u))">Say something</div></div></div></main>`.replace(
    "You lead by 0",
    `You lead ${rows[1]!.n} by ${top - rows[1]!.t}`,
  );
}

/** Round 2: no top bar from the first round to the last, so the code and the buttons sit where a round's right board has them. */
function standingsMix(): string {
  const page = standings();
  const at = page.indexOf("<nav"),
    end = page.indexOf("</nav>") + 6;
  const icons = [...page.slice(at, end).matchAll(/<svg class="ic".*?<\/svg>/g)].map((m) => m[0]);
  return (page.slice(0, at) + page.slice(end))
    .replace(
      "</style>",
      `.rw.me{gap:0}main{height:100vh!important;padding-top:calc(86*var(--u))!important;grid-template-columns:1fr calc(470*var(--u))!important}
.rw{height:calc(110*var(--u))!important}.rw.h{height:calc(112*var(--u))!important;font-size:max(var(--fl),calc(18*var(--u)))!important}.rw.h img{width:calc(56*var(--u))!important}
.rw>span{font-size:calc(25*var(--u))!important}.rw .nm{font-size:calc(27*var(--u))!important}.rw .nm>span{font-size:max(var(--fl),calc(18*var(--u)))!important}.rw strong{font-size:calc(44*var(--u))!important}
.pl{width:calc(32*var(--u))!important;height:calc(32*var(--u))!important;font-size:max(var(--fl),calc(18*var(--u)))!important}
.s,.lit .find,.lit [style*="font-weight:600"]{font-size:max(var(--fl),calc(19*var(--u)))!important}
.nx{height:calc(560*var(--u))!important}.ft{display:flex;align-items:center;justify-content:space-between;padding:calc(4*var(--u)) calc(10*var(--u)) 0 calc(22*var(--u))}.ft .code{margin:0;font-size:calc(26*var(--u))}
</style>`,
    )
    .replace(
      /<\/div><\/main>$/,
      `<div class="ft"><span class="code">SAFE</span><span>${icons.join("")}</span></div></div></main>`,
    );
}

function winner(): string {
  const last = { Maya: 185, Kit: 185, Jo: 168, Sol: 168, Bea: 177, Finn: 151 } as const;
  const rows = R6.map(([n, r]) => ({
    n,
    f: last[n],
    t: r.reduce((a, b) => a + b, 0) + last[n],
  })).sort((a, b) => b.t - a.t);
  const pod = (i: number, h: number) => {
    const p = rows[i - 1]!;
    return `<div class="pd" style="order:${i === 1 ? 2 : i === 2 ? 1 : 3}">${av(P[p.n], i === 1 ? 168 : 116, `r${i}`)}<b class="pn" style="font-size:calc(${i === 1 ? 38 : 28}*var(--u))">${p.n}</b><div class="bk k${i}" style="height:calc(${h}*var(--u))"><strong>${p.t}</strong><span>${["Winner", "Second", "Third"][i - 1]}</span></div></div>`;
  };
  const aw: [string, string, string][] = [
    ["comeback", "Comeback", "Bea, sixth to fifth"],
    ["close", "Photo finish", `${rows[0]!.n}, by ${rows[0]!.t - rows[1]!.t}`],
    ["fastest", "Fastest", "Kit, Crowns in 31 s"],
    ["perfect", "Best round", "Kit, 189"],
  ];
  return `<style>
body{background:radial-gradient(46% 62% at 50% 44%,rgb(226 192 122/.2),transparent 100%),linear-gradient(180deg,#171D2B,#121825 88%)}
main{display:grid;grid-template-columns:calc(370*var(--u)) 1fr calc(370*var(--u));gap:calc(30*var(--u))}
.rays{position:absolute;inset:calc(76*var(--u)) 0 0;background:repeating-conic-gradient(from 0deg at 50% 46%,rgb(226 192 122/.055) 0 6deg,transparent 6deg 15deg);-webkit-mask:radial-gradient(50% 62% at 50% 46%,#000 20%,transparent)}
.pdw{display:grid;grid-template-columns:1fr 1.18fr 1fr;align-items:end;gap:calc(12*var(--u));height:calc(640*var(--u))}
.pd{display:grid;justify-items:center}.pn{font-weight:900;font-stretch:118%;margin:calc(14*var(--u)) 0 calc(16*var(--u))}
.r1{box-shadow:0 0 0 calc(7*var(--u)) #E6C67E,0 calc(20*var(--u)) calc(40*var(--u)) rgb(2 4 12/.6)}.r2{box-shadow:0 0 0 calc(5*var(--u)) #C9D3EA}.r3{box-shadow:0 0 0 calc(5*var(--u)) #D9A066}
.bk{width:100%;display:flex;flex-direction:column;align-items:center;padding-top:calc(26*var(--u));clip-path:polygon(calc(22*var(--u)) 0,100% 0,100% 100%,0 100%,0 calc(22*var(--u)));color:#1a1204;font-weight:800;font-size:calc(18*var(--u))}
.bk strong{font-size:calc(58*var(--u));font-weight:900;font-stretch:122%;line-height:1}.k1 strong{font-size:calc(84*var(--u))}
.k1{background:linear-gradient(180deg,rgb(18 24 37/0) 55%,#121825),linear-gradient(165deg,#FBEDC4,#E6C67E 34%,#D2AC5E 68%,#EED79C)}.k2{background:linear-gradient(180deg,rgb(18 24 37/0) 45%,#121825),linear-gradient(165deg,#F6F9FF,#C9D3EA 45%,#97A5C6)}.k3{background:linear-gradient(180deg,rgb(18 24 37/0) 40%,#121825),linear-gradient(165deg,#F3CFA0,#D9A066 45%,#A86F3A)}
.lr{display:flex;align-items:center;gap:calc(12*var(--u));height:calc(62*var(--u));font-weight:800;font-size:calc(18*var(--u));border-top:1px solid rgb(214 226 255/.12)}.lr .s{margin-left:auto}.lr strong{width:calc(70*var(--u));text-align:right;font-weight:900;font-size:calc(22*var(--u))}.lr.me{margin:0 calc(-22*var(--u));padding:0 calc(22*var(--u));background:rgb(34 228 255/.12);box-shadow:inset calc(3*var(--u)) 0 0 var(--cy);border-color:transparent}
.aw{display:flex;align-items:center;gap:calc(16*var(--u));height:calc(82*var(--u));border-top:1px solid rgb(214 226 255/.12)}.aw img{height:calc(56*var(--u));width:calc(56*var(--u));object-fit:contain}
</style><div class="rays"></div>${roomBar("SAFE", `<span class="s">All six rounds played</span>`)}<main class="w" style="position:relative"><div class="lit pad" style="align-self:center"><div class="hd"><h2>Final table</h2><span class="sm">Last round</span></div>${rows.map((p, i) => `<div class="lr ${p.n === "Maya" ? "me" : ""}">${place(i + 1)}${av(P[p.n], 38)}${p.n}<span class="s">+${p.f}</span><strong>${p.t}</strong></div>`).join("")}<span class="btn" style="width:100%;margin-top:calc(18*var(--u))">See every round</span></div>
<div style="text-align:center;display:flex;flex-direction:column;align-items:center"><h1 style="font-size:calc(82*var(--u));margin-top:calc(10*var(--u))">You win</h1><p class="s" style="font-size:calc(20*var(--u));margin-top:calc(12*var(--u))">${rows[0]!.t} to ${rows[1]!.t}, decided on the last hole</p><div class="pdw" style="width:100%">${pod(2, 218)}${pod(1, 300)}${pod(3, 160)}</div>
<div style="display:flex;gap:calc(14*var(--u));margin-top:calc(16*var(--u))"><span class="btn gold" style="width:calc(330*var(--u))">Play again</span><span class="btn" style="height:calc(60*var(--u))">Share</span></div></div>
<div class="lit pad" style="align-self:center"><h2 style="margin-bottom:calc(14*var(--u))">Awards</h2>${aw.map(([f, a, b]) => `<div class="aw"><img src="${pub(`identity/awards/${f}.webp`)}"><div><h3>${a}</h3><span class="s">${b}</span></div></div>`).join("")}<div style="border-top:1px solid rgb(214 226 255/.12);padding-top:calc(18*var(--u))" class="s">You earned 60 Joules ${joule} and 40 coins</div></div></main>`;
}

const SCREENS: Record<string, () => string> = {
  home,
  games,
  compete,
  shop,
  you,
  lobby,
  standings,
  standingsMix,
  winner,
};
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
});
for (const size of sizes.split(",")) {
  const [W, H] = size.split("x").map(Number) as [number, number];
  const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
  for (const s of only ? only.split(",") : Object.keys(SCREENS)) {
    const html = `${out}/${s}-${size}.html`;
    writeFileSync(
      html,
      `<!doctype html><meta charset="utf-8"><style>${BASE}</style><body style="--u:${H / 1080}px;--fl:${H <= 900 ? 20 : 18}px">${SCREENS[s]!()}`.replace(
        /font-size:(calc\([^;}"]+\))(?=[;}"])/g,
        "font-size:max(10px,$1)",
      ),
    );
    await page.goto(`file://${resolve(html)}`, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll("h1,h2,h3,.btn,.lit,.fr,.lr,.goal,.ln,.rw,nav .w,a")]
        .filter((e) => e.scrollWidth > e.clientWidth + 2 && !e.querySelector(".scene"))
        .map((e) => `${e.tagName}.${e.className}: ${(e.textContent ?? "").slice(0, 30)}`),
    );
    await page.screenshot({ path: `${out}/${s}-${size}.png` });
    console.log(`${s}-${size}`, bad.length ? `TOO WIDE: ${bad.join(" | ")}` : "ok");
  }
}
await browser.close();
