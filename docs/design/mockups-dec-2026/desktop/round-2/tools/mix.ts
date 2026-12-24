/**
 * Round 2: the mix of A and C, composed and photographed (a mockup tool; it draws pictures, not app code).
 *   ASSETS=<dir> bun docs/design/mockups-dec-2026/desktop/round-2/tools/mix.ts <out dir> <WxH,…> [game,…]
 * ASSETS holds boards/ and worlds/ (round 1) and kit/ (kit.py). Every game's frame is the same four pictures at every size.
 *
 * It also measures every line of text on the side boards and prints the smallest: the px size, and the angle its capitals make
 * at the eye on a common screen (24-inch 1920x1080 at 65 cm; 14-inch 1440x900 at 55 cm). 16 minutes of arc is the usual floor
 * for reading (ISO 9241-303); 20 and over is comfortable.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { CHROMIUM_PATHS } from "../../../../../../scripts/theme-screens";
import { gameDisplayName } from "../../../../../../src/lib/duel/gameNames";
import {
  ASSETS,
  av,
  BASE,
  boardImg,
  chev,
  file,
  G,
  icon,
  keys,
  place,
  ROOM,
  segs,
  type Game,
} from "../../tools/frames";

/** The board's share of the window's height. */
export const BOARD = 0.96;
const KIT = JSON.parse(readFileSync(`${ASSETS}/kit/kit.json`, "utf8")) as {
  face: number[];
  side: number;
  jamb: number;
  jw: number;
  rail: number;
};
const px = (n: number) => `calc(${n}*var(--u))`;
/** A's size, in window units, but never under the floor (--fl): 18 px, or 20 px in a short window, which is a small, dense screen. */
const f = (n: number) => `max(var(--fl),${px(n)})`;

export function mix(
  g: Game,
  t: string,
  W: number,
  H: number,
  opt: { world?: boolean } = {},
): string {
  const u = H / 1080;
  const bh = Math.round(BOARD * H);
  const bw = Math.round(g.ratio * bh);
  const x = Math.round((W - bw) / 2);
  const y = Math.round((H - bh) / 2);
  const kit = (p: string) => file(`${ASSETS}/kit/${g.cab}-${p}.png`);
  const free = x / u - KIT.jw - 8; // beside the upright, in u
  // The side boards scale on their own, so a short window (1280x720) still gets text of the same size: up to 1.2 times.
  const k = Math.max(1, Math.min(1.2, 275 / (KIT.face[2]! * u), (free - 14) / (KIT.face[2]! + 52)));
  const outer = (KIT.face[2]! + 2 * 26) * k; // the side board with its frame
  const drop = -540 * (k - 1) + Math.min(60, 300 * (k - 1)); // the picture's top, in u
  const gap = Math.max(14, Math.min(46, (free - outer) * 0.36));
  const faceR = x - (KIT.jw + 8 + gap + 26 * k) * u; // the left board's clear face ends here
  const sideL = faceR - (KIT.face[0]! + KIT.face[2]!) * u * k;
  const long = gameDisplayName(t as never).length > 10;
  const race = g.race
    ? ROOM.map((p) => {
        const at = `bottom:${g.race![p.n]! * 92 + 3}%`;
        return p.me || p.n === "Kit"
          ? `<span class="${p.me ? "me" : ""}" style="${at}">${av(p.a, 34)}</span>`
          : `<s style="${at}"></s>`;
      }).join("") + `<b class="flag"></b>`
    : ROOM.map((_, i) => `<i class="${6 - i <= (g.done?.length ?? 0) ? "ok" : ""}"></i>`).join("");
  const face = `--u:${u * k}px;top:${(drop + KIT.face[1]! * k) * u}px;width:${px(KIT.face[2]!)};height:${px(KIT.face[3]!)}`;
  return `<style>${BASE}
body{--fl:${H <= 900 ? 20 : 18}px}
.world{${opt.world === false ? "display:none;" : ""}${g.world === "minigolf" ? "background-size:auto 100%;" : ""}filter:brightness(var(--dim,.86))}
.pc{position:absolute;background-repeat:no-repeat}
.jamb{top:0;height:100%;width:${px(KIT.jamb)};background-size:100% 100%;background-image:url(${kit("jamb")})}
.side{top:${drop * u}px;height:${1080 * k * u}px;width:${KIT.side * k * u}px;background-size:100% 100%;background-image:url(${kit("side")});filter:drop-shadow(0 ${px(10)} ${px(16)} rgb(2 4 12/.7))}
.flip{transform:scaleX(-1)}
.rl{left:${x}px;width:${bw}px;height:${y}px;background-size:auto 100%;background-position:0 0}
.sh{position:absolute;top:0;bottom:0;left:${x - KIT.jw * u}px;right:${x - KIT.jw * u}px;box-shadow:0 0 ${px(46)} ${px(10)} rgb(2 4 12/.8)}
.board{left:${x}px;top:${y}px;width:${bw}px;height:${bh}px}
.ch{position:absolute;top:${y}px;height:${bh}px;width:${px(10)}}
.tm{left:calc(${x}px - ${px(17.5)})}.tm i{position:absolute;left:0;right:0;bottom:0;height:${g.time * 100}%;background:${g.timer};border-radius:${px(2)}}
.rc{left:calc(${x + bw}px + ${px(7.5)})}
.rc span{position:absolute;left:${px(1)};line-height:0}.rc span.me{z-index:2}.rc .av{box-shadow:0 0 0 2px #0b0f1c,0 0 0 3px rgb(214 226 255/.6)}.rc .me .av{box-shadow:0 0 0 ${px(3)} var(--cy)}
.rc s{position:absolute;left:0;width:100%;height:${px(6)};background:rgb(214 226 255/.8)}
.flag{position:absolute;left:0;right:0;top:0;height:${px(20)};background:repeating-conic-gradient(#EEF2FF 0 25%,#0b0f1c 0 50%) 0 0/${px(10)} ${px(10)}}
.rc.fi{display:grid;gap:${px(6)}}.rc.fi i{background:rgb(214 226 255/.16);border-radius:${px(2)}}.rc.fi i.ok{background:#16C35B}
.pq{position:absolute;${face};padding:${px(26)} ${px(24)} ${px(22)};display:flex;flex-direction:column}
.pq.l{left:${faceR - KIT.face[2]! * u * k}px}.pq.r{left:${W - faceR}px}
h1{font-size:${px(long ? 37 : gameDisplayName(t as never).length > 9 ? 37 : 48)};margin-bottom:${px(10)};white-space:nowrap}
.sub{font-size:${f(19)}}.segs{margin-top:${px(16)}}
.score{font-size:${px(128)};font-weight:900;font-stretch:120%;line-height:.86;letter-spacing:-.03em}
.mid{margin:auto 0}
.stats{display:flex;gap:${px(30)};margin-top:${px(22)}}.stats.big{margin:0}
.lab{font-size:${f(18)}}.stats b{display:block;font-size:${px(32)};font-weight:900;font-stretch:112%;white-space:nowrap}.stats.big b{font-size:${px(76)};line-height:1}
.keys{display:grid;gap:${px(11)}}.keys small{font-size:${f(19)};line-height:1.12;font-weight:650;color:#EEF2FF}.keys em{font-size:${f(18)}}
.keys p{gap:${px(12)}}kbd{font-size:${f(18)};min-width:${px(38)};height:${px(37)}}
.gap{font-size:${px(30)};font-weight:900;font-stretch:112%;margin-bottom:${px(6)};white-space:nowrap}.pq.r .sub{margin-bottom:${px(12)}}
ol{display:grid}li{height:${px(64)};font-size:${px(26)};border-top:1px solid rgb(214 226 255/.15);gap:${px(9)}}li:first-child{border:0}
li.me{margin:0 ${px(-12)};padding:0 ${px(12)};background:rgb(34 228 255/.15);box-shadow:inset ${px(4)} 0 0 var(--cy);border-color:transparent}
li .nm em{font-size:${f(18)}}li strong{font-size:${px(29)}}.pl{width:${px(30)};height:${px(30)};font-size:${f(18)}}
.foot{margin-top:auto}.fin{display:block}.fin p{margin:0;font-size:${f(19)};color:#DCE6F6}
.end{display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgb(214 226 255/.18);padding-top:${px(12)};margin-top:${px(16)}}
.code{font-size:${px(26)}}.icons{gap:0}.icons svg{width:${px(44)};height:${px(44)}}
</style>
<div class="world" style="background-image:url(${file(`${ASSETS}/worlds/${g.world === "pool" ? "pool-2" : g.world}.png`)})"></div>
<div class="pc side" style="left:${sideL}px"></div><div class="pc side flip" style="right:${sideL}px"></div>
<div class="sh"></div>
<div class="pc rl" style="top:0;background-image:url(${kit("rail-t")})"></div><div class="pc rl" style="bottom:0;background-image:url(${kit("rail-b")})"></div>
<div class="pc jamb" style="left:calc(${x}px - ${px(KIT.jamb)})"></div><div class="pc jamb flip" style="left:${x + bw}px"></div>
<div class="board">${boardImg(g)}</div>
<div class="ch tm"><i></i></div><div class="ch rc ${g.race ? "" : "fi"}">${race}</div>
<div class="pq l"><h1>${gameDisplayName(t as never)}</h1><div class="sub">${g.group}, <b>Round 4 of 6</b></div>${segs}
<div class="mid">${g.score !== undefined ? `<div class="score">${g.score}</div>` : ""}<div class="stats ${g.score === undefined ? "big" : ""}">${g.stats.map(([a, b]) => `<div><span class="lab">${a}</span><b>${b}</b></div>`).join("")}</div></div>${keys(g)}</div>
<div class="pq r"><div class="gap">8 behind Kit</div><div class="sub">After round 3</div><ol>${ROOM.map((p, i) => `<li class="${p.me ? "me" : ""}">${place(i)}${chev(p.d)}${av(p.a, 38)}<span class="nm">${p.n}${p.me ? "<em>You</em>" : ""}</span><strong>${p.t}</strong></li>`).join("")}</ol>
<div class="foot">${g.race ? "" : `<div class="fin"><p>${g.done?.length ? `${g.done.length} of 6 finished` : "All six still playing"}</p></div>`}<div class="end"><span class="code">SAFE</span><div class="icons">${icon.sound}${icon.full}${icon.menu}</div></div></div></div>`;
}

/** Screens to judge the text on: how big a pixel is, in mm, and how far away the eye sits, in mm. */
const SEEN: Record<string, [string, number, number]> = {
  "1920x1080": ["24-inch monitor at 65 cm", 0.2767, 650],
  "1440x900": ["14-inch laptop at 55 cm", 0.2095, 550],
};

if (import.meta.main) {
  const [out, sizes, games = "wordsmith,tubes,snake,ricochet,minigolf,pool"] = process.argv.slice(
    2,
  ) as [string, string, string?];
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
    for (const t of games.split(",")) {
      const g = G[t]!;
      const html = `${out}/M-${t}-${size}.html`;
      writeFileSync(
        html,
        `<!doctype html><meta charset="utf-8"><body style="--u:${H / 1080}px;--tint:${g.tint}">${mix(g, t, W, H)}`,
      );
      await page.goto(file(resolve(html)), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => {
        const wide = [...document.querySelectorAll("h1,li,.keys p,.stats,.gap,.end,.pq")]
          .filter((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 3)
          .map((e) => `${e.className || e.tagName}: ${(e.textContent ?? "").slice(0, 30)}`);
        const text: [number, string][] = [];
        for (const p of document.querySelectorAll(".pq")) {
          const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
          while (w.nextNode())
            if (w.currentNode.textContent!.trim())
              text.push([
                parseFloat(getComputedStyle(w.currentNode.parentElement!).fontSize),
                w.currentNode.textContent!.trim(),
              ]);
        }
        const kids = [...document.querySelectorAll(".pq.l>*")].map((e) =>
          e.getBoundingClientRect(),
        );
        const b = document.querySelector(".board")!.getBoundingClientRect();
        const covered = [
          ...document.querySelectorAll(".jamb,.rl,.ch,.rc *,.pq"),
        ] /* the side boards lie under the board */
          .filter((e) => {
            const q = e.getBoundingClientRect();
            return (
              q.right > b.left + 1 &&
              q.left < b.right - 1 &&
              q.bottom > b.top + 1 &&
              q.top < b.bottom - 1
            );
          })
          .map((e) => e.className);
        return {
          wide,
          small: text.sort((a, c) => a[0] - c[0])[0]!,
          clash: kids.some((k, i) => i && k.top < kids[i - 1]!.bottom - 1),
          board: b.height / innerHeight,
          covered,
        };
      });
      const s = SEEN[size];
      const cap = 0.686; // Archivo's capital height, as a share of the font size
      console.log(
        `${t} ${size}: board ${(r.board * 100).toFixed(1)}%, smallest text ${r.small[0].toFixed(1)}px “${r.small[1]}”${s ? ` = ${((Math.atan((r.small[0] * cap * s[1]) / s[2]) * 180 * 60) / Math.PI).toFixed(1)}′ on a ${s[0]}` : ""}${r.wide.length ? ` | TOO WIDE ${r.wide.join("; ")}` : ""}${r.clash ? " | LEFT BOARD CLASHES" : ""}${r.covered.length ? ` | OVER THE BOARD: ${r.covered.join(", ")}` : ""}`,
      );
      await page.screenshot({ path: `${out}/M-${t}-${size}.png` });
    }
  }
  await browser.close();
}
