/**
 * The three directions' game screens, composed and photographed (a mockup tool; it draws pictures, not app code).
 *   bun docs/design/mockups-dec-2026/desktop/tools/frames.ts <out dir> <WxH,…> [A,B,C] [game,…]
 * ASSETS: a folder with boards/ (boards.ts), worlds/ (worlds.py, paint.py, the pier) and cabinets/ (cabinets.py).
 * Everything is set in --u: the window's height / 1080, so 1440x900 is the same layout a step smaller.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../scripts/theme-screens";
import { gameDisplayName } from "../../../../../src/lib/duel/gameNames";

const ROOT = resolve(import.meta.dir, "../../../../..");
export const ASSETS = resolve(process.env.ASSETS ?? "");
const [out, sizes, dirs = "A,B,C", games = "wordsmith,tubes,snake,ricochet,minigolf,pool"] =
  process.argv.slice(2) as [string, string, string?, string?];
export const file = (p: string) => `file://${p}`;
export const pub = (p: string) => file(`${ROOT}/public/${p}`);

type Stat = readonly [string, string];
export interface Game {
  /** The board's own shape, w / h, never changed. */ ratio: number;
  board: string;
  crop?: boolean;
  /** The picture is exactly the board (round 3). */ whole?: boolean;
  ground?: string;
  world: string;
  cab: string;
  group: string;
  tint: string;
  time: number;
  timer: string;
  score?: string;
  stats: Stat[];
  keys: readonly (readonly [string[], string])[];
  race?: Record<string, number>;
  done?: string[];
}
export const G: Record<string, Game> = {
  wordsmith: {
    ratio: 390 / 620,
    board: "wordsmith",
    ground: "radial-gradient(90% 60% at 50% 42%,#4a3a78 0%,#2b2050 55%,#1a1338 100%)",
    world: "nucleus",
    cab: "nucleus",
    group: "Word",
    tint: "#4D8CFF",
    time: 0.56,
    timer: "#8BD86A",
    stats: [
      ["Words", "1"],
      ["Points left", "2"],
    ],
    keys: [
      [["A–Z"], "Pick a letter"],
      [["⌫"], "Take one back"],
      [["Enter"], "Send the word"],
      [["Esc"], "Clear"],
    ],
    done: ["Sol"],
  },
  tubes: {
    ratio: 760 / 1040,
    board: "tubes",
    ground: "radial-gradient(90% 60% at 50% 45%,#2c4267 0%,#1f2f4c 55%,#17233a 100%)",
    world: "tubes",
    cab: "tubes",
    group: "Logic",
    tint: "#2FD3B5",
    time: 0.41,
    timer: "#F2D04B",
    stats: [
      ["Pours", "9"],
      ["Par", "20"],
    ],
    keys: [
      [["1", "–", "0"], "Pick a flask"],
      [["Z"], "Undo"],
      [["R"], "Reset"],
    ],
    done: [],
  },
  snake: {
    ratio: 582 / 1060,
    board: "snake-900",
    crop: true,
    world: "snake",
    cab: "snake",
    group: "Retro",
    tint: "#36E2F5",
    time: 0.75,
    timer: "#2FBF71",
    score: "32",
    stats: [
      ["Stars", "7 / 35"],
      ["Gold", "0 / 8"],
    ],
    keys: [[["←", "↑", "↓", "→"], "Turn"]],
    race: { Maya: 0.2, Kit: 0.26, Jo: 0.17, Sol: 0.12, Bea: 0.22, Finn: 0.09 },
  },
  ricochet: {
    ratio: 582 / 1060,
    board: "ricochet-600",
    crop: true,
    world: "ricochet",
    cab: "ricochet",
    group: "Action",
    tint: "#FF5A5F",
    time: 0.82,
    timer: "#2FBF71",
    score: "21",
    stats: [
      ["Climbed", "26 m"],
      ["Moon", "190 m"],
    ],
    keys: [
      [["Space"], "Leap, again to double jump"],
      [["←", "→"], "Leap off a lantern"],
    ],
    race: { Maya: 0.137, Kit: 0.19, Jo: 0.16, Sol: 0.1, Bea: 0.12, Finn: 0.07 },
  },
  minigolf: {
    ratio: 532 / 1060,
    board: "minigolf-start",
    crop: true,
    world: "minigolf",
    cab: "minigolf",
    group: "Sports",
    tint: "#5BD75B",
    time: 0.97,
    timer: "#2FBF71",
    score: "0",
    stats: [
      ["Hole", "1"],
      ["Shots", "0"],
    ],
    keys: [
      [["←", "→"], "Aim"],
      [["↑", "↓"], "Power"],
      [["C"], "Putt or chip"],
      [["Space"], "Play the shot"],
    ],
    race: { Maya: 0, Kit: 0.03, Jo: 0, Sol: 0.02, Bea: 0, Finn: 0 },
  },
  pool: {
    ratio: 532 / 1060,
    board: "pool-start",
    crop: true,
    world: "pool",
    cab: "pool",
    group: "Sports",
    tint: "#5BD75B",
    time: 0.96,
    timer: "#2FBF71",
    score: "0",
    stats: [
      ["Potted", "0"],
      ["Fouls", "0"],
    ],
    keys: [
      [["←", "→"], "Aim, Shift for fine"],
      [["↑", "↓"], "Power"],
      [["W", "A", "S", "D"], "Spin"],
      [["Space"], "Shoot"],
    ],
    race: { Maya: 0, Kit: 0.07, Jo: 0, Sol: 0, Bea: 0.07, Finn: 0 },
  },
};
export const ROOM = [
  { n: "Kit", t: 467, a: "meteor/comic-ink", d: 0 },
  { n: "Maya", t: 459, a: "nucleus/lightning-core", d: 1, me: true },
  { n: "Jo", t: 441, a: "home-run/gem-ruby", d: -1 },
  { n: "Sol", t: 430, a: "orbit/gem-amber", d: 0 },
  { n: "Bea", t: 402, a: "gemstone/gem-jade", d: 1 },
  { n: "Finn", t: 377, a: "hover/gem-amethyst", d: -1 },
];
export const av = (a: string, s: number) =>
  `<i class="av" style="--s:${s};background-image:url(${pub(`identity/avatars/${a}.webp`)})"></i>`;
export const place = (i: number) => `<b class="pl p${i + 1}">${i + 1}</b>`;
export const segs = `<span class="segs">${["#4D8CFF", "#36E2F5", "#3DDC84"].map((c) => `<i style="background:${c}"></i>`).join("")}<i class="now"></i><i></i><i></i></span>`;
export const kcap = (k: string) =>
  k === "–" ? `<em>to</em>` : `<kbd class="${k.length > 1 ? "w" : ""}">${k}</kbd>`;
export const keys = (g: Game) =>
  `<div class="keys">${g.keys.map(([k, t]) => `<p><span>${k.map(kcap).join("")}</span><small>${t}</small></p>`).join("")}</div>`;
export const chev = (d: number) =>
  d ? `<i class="mv ${d > 0 ? "up" : "dn"}"></i>` : `<i class="mv"></i>`;
const rows = (g: Game, o: { s: number; status?: boolean }) =>
  ROOM.map(
    (p, i) =>
      `<li class="${p.me ? "me" : ""}">${place(i)}${chev(p.d)}${av(p.a, o.s)}<span class="nm">${p.n}${p.me ? "<em>You</em>" : ""}</span>${o.status ? (g.done?.includes(p.n) ? `<span class="st ok">finished</span>` : `<span class="st">playing</span>`) : ""}<strong>${p.t}</strong></li>`,
  ).join("");
export const lanes = (g: Game) =>
  g.race
    ? `<div class="lanes">${[...ROOM]
        .sort((a, b) => g.race![b.n]! - g.race![a.n]!)
        .map(
          (p) =>
            `<div class="lane ${p.me ? "me" : ""}"><s></s><u style="width:${g.race![p.n]! * 92}%"></u><span style="left:${g.race![p.n]! * 92}%">${av(p.a, 26)}</span></div>`,
        )
        .join("")}</div>`
    : `<div class="fin">${ROOM.map((p) => `<span class="${g.done?.includes(p.n) ? "ok" : ""}">${av(p.a, 34)}</span>`).join("")}<p>${g.done?.length ? `${g.done.length} of 6 finished` : "All six still playing"}</p></div>`;
const bolt = `<svg class="bolt" viewBox="0 0 24 24"><path d="M14 1 4 13.5h6.2L8.5 23 20 9.6h-6.6z"/></svg>`;
export const icon = {
  menu: `<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  sound: `<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>`,
  full: `<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>`,
};
const icons = `<div class="icons">${icon.sound}${icon.full}${icon.menu}</div>`;
export const boardImg = (g: Game) =>
  `<div class="screen" style="${g.ground ? `background:${g.ground}` : ""}"><img class="${g.whole ? "whole" : g.crop ? "crop" : "fit"}" src="${file(`${ASSETS}/boards/${g.board}.png`)}"></div>`;
export const worldUrl = (g: Game) => file(`${ASSETS}/worlds/${g.world}.png`);

export const BASE = `
@font-face{font-family:Archivo;src:url(${pub("fonts/archivo-var-latin.woff2")}) format("woff2");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:100%;height:100%;overflow:hidden;background:#06080F;color:#EEF2FF;font-family:Archivo;font-size:calc(16*var(--u));font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased}
body{--t2:#B5C6DD;--t3:#B0BCDA;--gold:#E2C07A;--cy:#22E4FF;position:relative}
.world{position:absolute;inset:0;background-size:cover;background-position:50% 50%}
.board{position:absolute}
.screen{position:absolute;inset:0;overflow:hidden}
.screen img{position:absolute;display:block}
.screen img.whole{width:100%;height:100%;left:0;top:0}
.screen img.crop{width:100%;left:0;top:calc(-4/1060*100%);height:calc(1080/1060*100%)}
.screen img.fit{left:0;right:0;top:0;bottom:0;margin:auto;width:calc(100% - 20*var(--u));height:calc(100% - 20*var(--u));object-fit:contain}
h1{font-stretch:125%;font-weight:900;letter-spacing:-.01em;line-height:1}
.sub{color:var(--t2);font-weight:600;font-size:calc(17*var(--u))}
.sub b{color:#EEF2FF}
.segs{display:flex;gap:calc(5*var(--u))}
.segs i{flex:1;height:calc(6*var(--u));border-radius:9px;background:rgb(181 198 221/.22)}
.segs i.now{background:var(--tint);box-shadow:0 0 0 calc(2*var(--u)) #0b0f1c,0 0 0 calc(3.5*var(--u)) var(--tint)}
.av{display:inline-block;width:calc(var(--s)*var(--u));height:calc(var(--s)*var(--u));border-radius:50%;background-size:cover;background-position:center;flex:none;background-color:#0F1424;box-shadow:0 0 0 1.5px rgb(214 226 255/.25)}
ol{list-style:none}
li{display:flex;align-items:center;gap:calc(10*var(--u));font-weight:700;font-size:calc(18*var(--u))}
li .nm{flex:1;white-space:nowrap}
li .nm em,li em{font-style:normal;font-size:calc(13*var(--u));font-weight:700;color:var(--cy);margin-left:calc(8*var(--u))}
li strong{font-weight:900;font-stretch:112%;font-size:calc(20*var(--u))}
.pl{width:calc(24*var(--u));height:calc(24*var(--u));border-radius:50%;display:grid;place-items:center;font-size:calc(14*var(--u));font-weight:900;color:var(--t2);flex:none}
.p1{background:linear-gradient(165deg,#FBEDC4,#E6C67E 34%,#D2AC5E 68%,#EED79C);color:#241a08}.p2{background:linear-gradient(165deg,#F6F9FF,#C9D3EA 45%,#97A5C6);color:#141a2a}.p3{background:linear-gradient(165deg,#F3CFA0,#D9A066 45%,#A86F3A);color:#241306}
.mv{width:0;height:0;border:calc(5*var(--u)) solid transparent;flex:none;margin:0 calc(-2*var(--u))}
.mv.up{border-bottom-color:#16C35B;transform:translateY(calc(-3*var(--u)))}.mv.dn{border-top-color:#FF6B7F;transform:translateY(calc(3*var(--u)))}
.st{font-size:calc(14*var(--u));color:var(--t3);font-weight:600}.st.ok{color:#5BE08A}
kbd{display:inline-grid;place-items:center;min-width:calc(34*var(--u));height:calc(32*var(--u));padding:0 calc(9*var(--u));border-radius:calc(7*var(--u));background:linear-gradient(180deg,#2a3866,#1a2446);box-shadow:inset 0 1px 0 rgb(214 226 255/.28),inset 0 0 0 1px #3b4d80,0 calc(3*var(--u)) 0 #0a0f22;font:800 calc(15*var(--u)) Archivo;color:#EEF2FF}
.keys p{display:flex;align-items:center;gap:calc(12*var(--u))}
.keys p>span{display:flex;gap:calc(4*var(--u));align-items:center}
.keys em{font-style:normal;font-size:calc(13*var(--u));color:var(--t2)}
.keys small{font-size:calc(15*var(--u));font-weight:600;color:#DCE6F6}
.icons{display:flex;gap:calc(6*var(--u))}
.icons svg{width:calc(40*var(--u));height:calc(40*var(--u));padding:calc(9*var(--u));fill:none;stroke:#DCE6F6;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;border-radius:calc(9*var(--u))}
.bolt{width:calc(26*var(--u));height:calc(26*var(--u));fill:var(--gold)}
.code{font-stretch:125%;font-weight:900;letter-spacing:.06em;font-size:calc(22*var(--u))}
.lanes{display:grid;gap:calc(9*var(--u))}
.lane{position:relative;height:calc(28*var(--u))}
.lane s{position:absolute;left:0;right:0;top:50%;height:calc(4*var(--u));margin-top:calc(-2*var(--u));border-radius:9px;background:rgb(181 198 221/.2)}
.lane u{position:absolute;left:0;top:50%;height:calc(4*var(--u));margin-top:calc(-2*var(--u));border-radius:9px;background:rgb(181 198 221/.6)}
.lane.me u{background:var(--cy)}
.lane span{position:absolute;top:0;line-height:0;padding-top:calc(1*var(--u))}
.lane.me .av{box-shadow:0 0 0 2px var(--cy)}
.fin{display:flex;align-items:center;gap:calc(8*var(--u));flex-wrap:wrap}
.fin span{line-height:0;opacity:.75}.fin span.ok{opacity:1}.fin .ok .av{box-shadow:0 0 0 calc(3*var(--u)) #16C35B}
.fin p{width:100%;font-size:calc(15*var(--u));color:var(--t2);font-weight:600;margin-top:calc(4*var(--u))}
.lab{font-size:calc(15*var(--u));font-weight:700;color:var(--t2)}
.lit{background:linear-gradient(168deg,#22305A,#121B38);box-shadow:inset 0 1px 0 rgb(214 226 255/.2),inset 0 0 0 1px rgb(52 70 116/.7),0 calc(8*var(--u)) calc(18*var(--u)) calc(-6*var(--u)) rgb(2 4 12/.45);border-radius:calc(16*var(--u))}
`;

/** A. Open world: the game's world fills the window; the board stands in it at full height; small pieces float. */
function dirA(g: Game, t: string, W: number, H: number): string {
  const u = H / 1080,
    bw = Math.round(g.ratio * H),
    x = Math.round((W - bw) / 2);
  const vtrack = g.race
    ? `<div class="vt">${ROOM.map((p) => {
        const at = `bottom:calc(${g.race![p.n]! * 92 + 2}%)`;
        return p.me || p.n === "Kit"
          ? `<span class="${p.me ? "me" : "rv"}" style="${at}">${av(p.a, 34)}</span>`
          : `<s style="${at}"></s>`;
      }).join("")}<b class="flag"></b></div>`
    : "";
  return `<style>${BASE}
.world{${g.world === "minigolf" ? "background-size:auto 100%" : ""}}
.shade{position:absolute;top:0;bottom:0;left:${x}px;width:${bw}px}.shade:before,.shade:after{content:"";position:absolute;top:0;bottom:0;width:calc(520*var(--u))}
.shade:before{right:100%;background:linear-gradient(270deg,rgb(7 9 19/.86),rgb(7 9 19/.68) 60%,transparent)}.shade:after{left:100%;background:linear-gradient(90deg,rgb(7 9 19/.86),rgb(7 9 19/.68) 60%,transparent)}
.board{left:${x}px;top:0;width:${bw}px;height:${H}px;box-shadow:0 0 0 1px rgb(214 226 255/.32),0 0 calc(70*var(--u)) calc(16*var(--u)) rgb(3 5 14/.7)}
.tm{position:absolute;right:100%;bottom:0;top:0;width:calc(10*var(--u));margin-right:1px;background:rgb(6 8 15/.72)}
.tm i{position:absolute;left:0;right:0;bottom:0;height:${g.time * 100}%;background:${g.timer}}
.vt{position:absolute;left:100%;top:0;bottom:0;width:calc(10*var(--u));margin-left:1px;background:rgb(6 8 15/.72)}
.vt span{position:absolute;left:50%;transform:translateX(-50%);line-height:0}.vt span.me{z-index:3;left:0;transform:none}.vt span.rv{left:calc(38*var(--u));transform:none}.vt span.rv:before{content:"";position:absolute;right:100%;top:50%;width:calc(38*var(--u));height:calc(3*var(--u));margin-top:calc(-1.5*var(--u));background:rgb(214 226 255/.75)}.vt s{position:absolute;left:0;width:100%;height:calc(6*var(--u));background:rgb(214 226 255/.75)}.vt .me .av{box-shadow:0 0 0 calc(3*var(--u)) var(--cy)}.vt .av{box-shadow:0 0 0 2px #0b0f1c,0 0 0 3px rgb(214 226 255/.5)}
.flag{position:absolute;left:0;right:0;top:0;height:calc(20*var(--u));background:repeating-conic-gradient(#EEF2FF 0 25%,#0b0f1c 0 50%) 0 0/calc(10*var(--u)) calc(10*var(--u))}
.L,.R{position:absolute;top:calc(34*var(--u));bottom:calc(34*var(--u));width:calc(290*var(--u));display:flex;flex-direction:column;text-shadow:0 1px 3px rgb(4 6 14/.7)}
.L{right:calc(${W - x}px + 56*var(--u))}.R{left:calc(${x + bw}px + 92*var(--u))}
.top{display:flex;align-items:center;gap:calc(12*var(--u));height:calc(40*var(--u))}
.mid{margin:auto 0}
h1{font-size:calc(${gameDisplayName(t as never).length > 7 ? 37 : 48}*var(--u));margin-bottom:calc(10*var(--u));white-space:nowrap}
.L .segs{margin-top:calc(16*var(--u));width:calc(260*var(--u))}
.score{font-size:calc(124*var(--u));font-weight:900;font-stretch:120%;line-height:.86;margin-top:calc(54*var(--u));letter-spacing:-.03em}
.stats{display:flex;gap:calc(30*var(--u));margin-top:calc(20*var(--u))}
.stats div b{display:block;font-size:calc(27*var(--u));font-weight:900;font-stretch:112%;white-space:nowrap}
.stats.big{margin-top:calc(54*var(--u))}.stats.big b{font-size:calc(64*var(--u));line-height:1}
.keys{display:grid;gap:calc(13*var(--u))}
.R .top{justify-content:flex-end}.R ol{display:grid;gap:calc(4*var(--u))}
.R li{height:calc(48*var(--u));padding:0 calc(12*var(--u)) 0 calc(8*var(--u));border-radius:calc(10*var(--u))}
.R li.me{background:linear-gradient(90deg,rgb(34 228 255/.2),rgb(34 228 255/.07));box-shadow:inset calc(3*var(--u)) 0 0 var(--cy)}
.gap{font-size:calc(24*var(--u));font-weight:900;margin-bottom:calc(16*var(--u));font-stretch:112%}
.R .fin{margin-top:0}.R .bot{min-height:calc(90*var(--u));display:flex;flex-direction:column;justify-content:flex-end}
</style>
<div class="world" style="background-image:url(${worldUrl(g)})"></div><div class="shade"></div>
<div class="board">${boardImg(g)}<div class="tm"><i></i></div>${vtrack}</div>
<div class="L"><div class="top">${bolt}<span class="code">SAFE</span></div>
<div class="mid"><h1>${gameDisplayName(t as never)}</h1><div class="sub">${g.group}, <b>Round 4 of 6</b></div>${segs}
${g.score !== undefined ? `<div class="score">${g.score}</div>` : ""}<div class="stats ${g.score === undefined ? "big" : ""}">${g.stats.map(([a, b]) => `<div><span class="lab">${a}</span><b>${b}</b></div>`).join("")}</div></div>
${keys(g)}</div>
<div class="R"><div class="top">${icons}</div><div class="mid"><div class="gap">8 behind Kit</div><ol>${rows(g, { s: 32 })}</ol></div><div class="bot">${g.race ? "" : lanes(g)}</div></div>`;
}
/** B. Broadcast: a score bar over the top, a solid column each side, the world as lit haze. The same bones for every game. */
function dirB(g: Game, t: string, W: number, H: number): string {
  const u = H / 1080,
    top = 84,
    bh = Math.round((1080 - top - 24 - 24) * u),
    bw = Math.round(g.ratio * bh),
    x = Math.round((W - bw) / 2);
  return `<style>${BASE}
.world{inset:calc(-60*var(--u));filter:blur(calc(26*var(--u))) saturate(1.15) brightness(.62)}
.shade{position:absolute;inset:0;background:radial-gradient(70% 80% at 50% 50%,transparent 30%,rgb(6 8 15/.62) 100%)}
.bar{position:absolute;left:0;right:0;top:0;height:calc(${top}*var(--u));background:linear-gradient(180deg,#1d2538,#121825);box-shadow:inset 0 -1px 0 rgb(214 226 255/.16),0 calc(10*var(--u)) calc(26*var(--u)) rgb(2 4 12/.5);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;padding:0 calc(28*var(--u))}
.bar>div{display:flex;align-items:center;gap:calc(14*var(--u))}.bar>div:last-child{justify-content:flex-end}
.duel{display:grid!important;grid-template-columns:auto calc(330*var(--u)) auto;gap:calc(26*var(--u))!important}
.who{display:flex;align-items:center;gap:calc(12*var(--u));font-weight:800;font-size:calc(20*var(--u))}.who strong{font-size:calc(34*var(--u));font-weight:900;font-stretch:118%}
.who .me{color:var(--cy)}
.clock{display:grid;gap:calc(9*var(--u));justify-items:center;font-weight:700;font-size:calc(16*var(--u));color:var(--t2)}
.clock>i{display:block;width:100%;height:calc(12*var(--u));border-radius:99px;background:#0b0f1c;box-shadow:inset 0 0 0 1px rgb(214 226 255/.14);overflow:hidden}.clock>i>i{display:block;height:100%;width:${g.time * 100}%;background:${g.timer};border-radius:99px}
.board{left:${x}px;top:${Math.round((top + 24) * u)}px;width:${bw}px;height:${bh}px}
.board .screen{border-radius:calc(14*var(--u))}
.board:after{content:"";position:absolute;inset:-1px;border-radius:calc(15*var(--u));box-shadow:0 0 0 calc(2*var(--u)) rgb(214 226 255/.3),0 0 0 calc(8*var(--u)) rgb(11 15 28/.75),0 calc(18*var(--u)) calc(60*var(--u)) rgb(2 4 12/.7);pointer-events:none}
.col{position:absolute;top:calc(${top + 24}*var(--u));bottom:calc(24*var(--u));width:calc(${Math.min(430, Math.floor((W / u - bw / u) / 2 - 76))}*var(--u));display:flex;flex-direction:column;justify-content:space-between}
.col.l{right:calc(${W - x}px + 44*var(--u))}.col.r{left:calc(${x + bw}px + 44*var(--u))}
.col .lit{padding:calc(22*var(--u))}
.gc{position:relative;display:flex;gap:calc(16*var(--u));align-items:center}
.gc img{width:calc(84*var(--u));height:calc(84*var(--u));border-radius:calc(12*var(--u))}
h1{font-size:calc(${gameDisplayName(t as never).length > 10 ? 27 : 31}*var(--u));margin-bottom:calc(8*var(--u));white-space:nowrap}
.sc{margin-top:calc(26*var(--u));padding-top:calc(24*var(--u));border-top:1px solid rgb(214 226 255/.13)}
.sc>.stats:first-child p:first-child{border:0;padding-top:0}
.sc .score{margin-top:calc(8*var(--u));font-size:calc(132*var(--u));font-weight:900;font-stretch:120%;line-height:.9;letter-spacing:-.03em}
.stats p{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid rgb(214 226 255/.13);padding:calc(13*var(--u)) 0;font-weight:700;color:var(--t2);font-size:calc(17*var(--u))}
.stats p b{font-size:calc(24*var(--u));font-weight:900;color:#EEF2FF}.score+.stats{margin-top:calc(20*var(--u))}
h2{font-size:calc(20*var(--u));font-weight:900;font-stretch:112%;margin-bottom:calc(14*var(--u));display:flex;justify-content:space-between;align-items:baseline}h2 small{font-size:calc(14*var(--u));color:var(--t3);font-weight:600}
.keys{display:grid;gap:calc(12*var(--u))}
.r ol{display:grid}.r li{height:calc(54*var(--u));border-top:1px solid rgb(214 226 255/.1);padding:0 calc(8*var(--u))}.r li:first-child{border:0}
.r li.me{background:rgb(34 228 255/.12);box-shadow:inset calc(3*var(--u)) 0 0 var(--cy);border-radius:calc(8*var(--u));border-color:transparent}
</style>
<div class="world" style="background-image:url(${worldUrl(g)})"></div><div class="shade"></div>
<div class="board">${boardImg(g)}</div>
<div class="bar"><div>${bolt}<span class="code">SAFE</span></div>
<div class="duel"><div class="who">${av("nucleus/lightning-core", 46)}<span class="me">You</span><strong>459</strong></div><div class="clock"><span>Round 4 of 6</span><i><i></i></i></div><div class="who"><strong>467</strong><span>Kit</span>${av("meteor/comic-ink", 46)}</div></div>
<div>${icons}</div></div>
<div class="col l"><div class="lit"><div class="gc"><img src="${pub(`tiles/${t}.webp`)}"><div><h1>${gameDisplayName(t as never)}</h1><div class="sub">${g.group}</div></div></div>
<div class="sc">${g.score !== undefined ? `<span class="lab">Score</span><div class="score">${g.score}</div>` : ""}<div class="stats">${g.stats.map(([a, b]) => `<p>${a}<b>${b}</b></p>`).join("")}</div></div></div>
<div class="lit"><h2>Keys</h2>${keys(g)}</div></div>
<div class="col r"><div class="lit st1"><h2>Standings<small>after round 3</small></h2><ol>${rows(g, { s: 34, status: true })}</ol></div><div class="lit"><h2>${g.race ? "The race" : "This round"}</h2>${lanes(g)}</div></div>`;
}

/** C. The set: the board built into a real object from the game's world; the room and the keys on its own plaques. */
function dirC(g: Game, t: string, W: number, H: number): string {
  const cab = `${ASSETS}/cabinets/${g.cab}-${W}`,
    r = JSON.parse(readFileSync(`${cab}.json`, "utf8")) as Record<
      "board" | "left" | "right",
      number[]
    >;
  const at = (b: number[]) => `left:${b[0]}px;top:${b[1]}px;width:${b[2]}px;height:${b[3]}px`;
  return `<style>${BASE}
.world{inset:calc(-20*var(--u));filter:blur(calc(7*var(--u))) brightness(.6)}
.cab{position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 calc(14*var(--u)) calc(26*var(--u)) rgb(2 4 12/.75))}
.inset{position:absolute;inset:0;box-shadow:inset 0 0 calc(16*var(--u)) rgb(2 4 12/.75)}
.pq{position:absolute;padding:calc(30*var(--u)) calc(26*var(--u));display:flex;flex-direction:column}
h1{font-size:calc(${gameDisplayName(t as never).length > 10 ? 33 : 38}*var(--u));margin-bottom:calc(9*var(--u));white-space:nowrap}
.pq .segs{margin-top:calc(16*var(--u))}
.tb{height:calc(14*var(--u));border-radius:99px;background:rgb(4 6 14/.7);box-shadow:inset 0 0 0 1px rgb(214 226 255/.2);overflow:hidden;margin-top:calc(22*var(--u))}.tb i{display:block;height:100%;width:${g.time * 100}%;background:${g.timer};border-radius:99px}
.mid{margin:auto 0}
.score{font-size:calc(112*var(--u));font-weight:900;font-stretch:120%;line-height:.9;letter-spacing:-.03em}
.stats{display:flex;gap:calc(28*var(--u));margin-top:calc(14*var(--u))}.stats b{display:block;font-size:calc(27*var(--u));font-weight:900;white-space:nowrap}.stats.big b{font-size:calc(58*var(--u));line-height:1.05}
.keys{display:grid;gap:calc(13*var(--u))}
.gap{font-size:calc(25*var(--u));font-weight:900;font-stretch:112%;margin-bottom:calc(14*var(--u))}
.pq ol{display:grid}.pq li{height:calc(54*var(--u));border-top:1px solid rgb(214 226 255/.14)}.pq li:first-child{border:0}
.pq li.me{margin:0 calc(-12*var(--u));padding:0 calc(12*var(--u));background:rgb(34 228 255/.14);box-shadow:inset calc(3*var(--u)) 0 0 var(--cy);border-color:transparent}
.foot{margin-top:auto}
.menu{position:absolute;right:calc(12*var(--u));top:calc(8*var(--u))}
</style>
<div class="world" style="background-image:url(${worldUrl(g)})"></div>
<img class="cab" src="${file(`${cab}.png`)}">
<div class="board" style="${at(r.board)}">${boardImg(g)}<div class="inset"></div></div>
<div class="pq" style="${at(r.left)}"><h1>${gameDisplayName(t as never)}</h1><div class="sub">${g.group}, <b>Round 4 of 6</b></div>${segs}<div class="tb"><i></i></div>
<div class="mid">${g.score !== undefined ? `<div class="score">${g.score}</div>` : ""}<div class="stats ${g.score === undefined ? "big" : ""}">${g.stats.map(([a, b]) => `<div><span class="lab">${a}</span><b>${b}</b></div>`).join("")}</div></div>${keys(g)}</div>
<div class="pq" style="${at(r.right)}"><div class="gap">8 behind Kit</div><ol>${rows(g, { s: 34 })}</ol><div class="foot">${lanes(g)}</div></div>
<div class="icons menu">${icon.menu}</div>`;
}

if (import.meta.main) {
  mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))!,
  });
  for (const size of sizes.split(",")) {
    const [W, H] = size.split("x").map(Number) as [number, number];
    const page = await (
      await browser.newContext({
        viewport: { width: W, height: H },
        deviceScaleFactor: Number(process.env.DPR ?? 1),
      })
    ).newPage();
    for (const d of dirs.split(","))
      for (const t of games.split(",")) {
        const g = G[t]!;
        if (d === "C" && !existsSync(`${ASSETS}/cabinets/${g.cab}-${W}.json`)) {
          console.log(`no cabinet for ${t} ${W}`);
          continue;
        }
        const body = (d === "A" ? dirA : d === "B" ? dirB : dirC)(g, t, W, H);
        const html = `${out}/${d}-${t}-${size}.html`;
        writeFileSync(
          html,
          `<!doctype html><meta charset="utf-8"><body style="--u:${H / 1080}px;--tint:${g.tint}">${body}`.replace(
            /font-size:(calc\([^;}]+\))(?=[;}])/g,
            "font-size:max(10px,$1)",
          ),
        );
        await page.goto(file(resolve(html)), { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        const cut = await page.evaluate(() =>
          [...document.querySelectorAll("h1,li,.keys p,.stats,.stats p,.bar>div")]
            .filter((e) => e.scrollWidth > e.clientWidth + 1)
            .map((e) => (e.textContent ?? "").slice(0, 40)),
        );
        await page.screenshot({ path: `${out}/${d}-${t}-${size}.png` });
        console.log(`${d}-${t}-${size}`, cut.length ? `TOO WIDE: ${cut.join(" | ")}` : "ok");
      }
  }
  await browser.close();
}
