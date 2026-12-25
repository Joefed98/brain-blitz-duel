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

/** Where everything stands, in px: the board, its frame and the side boards. `one` is the squarer window's layout. */
export function layout(ratio: number, W: number, H: number, one = false) {
  const u = H / 1080;
  const bh = Math.round(BOARD * H);
  const bw = Math.round(ratio * bh);
  // One side board (round 3, squarer windows): the board and its frame move left, everything beside it goes on the right.
  const x = one
    ? Math.round((W - bw - (KIT.jw + 8 + 14 + KIT.face[2]! * 1.2 + 62) * u) / 2)
    : Math.round((W - bw) / 2);
  const y = Math.round((H - bh) / 2);
  const free = (one ? W - x - bw : x) / u - KIT.jw - 8; // beside the upright, in u
  // The side boards scale on their own, so a short window (1280x720) still gets text of the same size: up to 1.2 times.
  const most = H < 700 ? 1.38 : 1.2;
  const k = Math.max(
    1,
    Math.min(most, 275 / (KIT.face[2]! * u), (free - 14) / (KIT.face[2]! + 52)),
  );
  const outer = (KIT.face[2]! + 2 * 26) * k; // the side board with its frame
  const drop = Math.min(-540 * (k - 1) + Math.min(60, 300 * (k - 1)), 1072 - 933 * k); // the picture's top, in u; its foot stays inside the window
  const gap = Math.max(14, Math.min(46, (free - outer) * 0.36));
  const edge = one ? W - x - bw : x; // from the board to the window's edge on the side the boards hang
  const faceR = edge - (KIT.jw + 8 + gap + 26 * k) * u; // the left board's clear face ends here
  const sideL = faceR - (KIT.face[0]! + KIT.face[2]!) * u * k;
  return { u, bh, bw, x, y, free, k, drop, gap, faceR, sideL };
}

export function mix(
  g: Game,
  t: string,
  W: number,
  H: number,
  opt: { world?: boolean; one?: boolean; crowd?: boolean } = {},
): string {
  const { u, bh, bw, x, y, k, drop, faceR, sideL } = layout(g.ratio, W, H, opt.one);
  const ww = Math.max(H * 1.7778, 2 * (W - x - bw / 2)); // one side board: the world stays centred on the board
  const kit = (p: string) => file(`${ASSETS}/kit/${g.cab}-${p}.png`);
  const race = g.race
    ? ROOM.map((p) => {
        const at = `bottom:${g.race![p.n]! * 92 + 3}%`;
        return p.me || p.n === "Kit"
          ? `<span class="${p.me ? "me" : ""}" style="${at}">${av(p.a, 34)}</span>`
          : `<s style="${at}"></s>`;
      }).join("") + `<b class="flag"></b>`
    : ROOM.map((_, i) => `<i class="${6 - i <= (g.done?.length ?? 0) ? "ok" : ""}"></i>`).join("");
  const row = (p: (typeof ROOM)[number], i: number) =>
    `<li class="${p.me ? "me" : ""}">${place(i)}${chev(p.d)}${av(p.a, 38)}<span class="nm">${p.n}${p.me ? "<em>You</em>" : ""}</span><strong>${p.t}</strong></li>`;
  // A full room of 16: the first three, then you with the player each side of you.
  const list = opt.crowd
    ? [0, 1, 2]
        .map((i) =>
          row(
            { ...ROOM[i === 1 ? 2 : i]!, n: ["Kit", "Jo", "Sol"][i]!, t: 512 - i * 9, me: false },
            i,
          ),
        )
        .join("") +
      `<li class="cut"></li>` +
      [
        row({ ...ROOM[4]!, t: 412 }, 8),
        row({ ...ROOM[1]!, t: 404 }, 9),
        row({ ...ROOM[5]!, t: 398 }, 10),
      ].join("")
    : (opt.one ? ROOM.slice(0, 4) : ROOM).map(row).join("");
  const end = `<div class="end"><span class="code">SAFE</span><div class="icons">${icon.sound}${icon.full}${icon.menu}</div></div>`;
  const figures = `<div class="mid">${g.score !== undefined ? `<div class="score">${g.score}</div>` : ""}<div class="stats ${g.score === undefined ? "big" : ""}">${g.stats.map(([a, b]) => `<div><span class="lab">${a}</span><b>${b}</b></div>`).join("")}</div></div>`;
  const face = `--u:${u * k}px;top:${(drop + KIT.face[1]! * k) * u}px;width:${px(KIT.face[2]!)};height:${px(KIT.face[3]!)}`;
  return `<style>${BASE}
body{--fl:${H <= 900 ? 20 : 18}px}
.world{${opt.world === false ? "display:none;" : ""}${g.world === "minigolf" ? "background-size:auto 100%;" : ""}filter:brightness(var(--dim,.86))}
${opt.one ? `.world{background-size:${ww}px auto;background-position:${x + bw / 2 - ww / 2}px 50%}` : ""}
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
h1{font-size:calc(var(--h1,48)*var(--u));margin-bottom:${px(10)};white-space:nowrap}
.sub{font-size:${f(19)}}.segs{margin-top:${px(16)}}
.score{font-size:${px(128)};font-weight:900;font-stretch:120%;line-height:.86;letter-spacing:-.03em}
.mid{margin:auto 0}
.stats{display:flex;gap:${px(30)};margin-top:${px(22)}}.stats.big{margin:0}
.lab{font-size:${f(18)}}.stats b{display:block;font-size:${px(32)};font-weight:900;font-stretch:112%;white-space:nowrap}.stats.big b{font-size:calc(var(--big,76)*var(--u));line-height:1}.keys p>span{flex:none}.keys p.under>span{flex-wrap:wrap}.keys p.under{flex-direction:column;align-items:flex-start;gap:${px(5)}}
.keys{display:grid;gap:${px(11)}}.keys small{font-size:${f(19)};line-height:1.12;font-weight:650;color:#EEF2FF}.keys em{font-size:${f(18)}}
.keys p{gap:${px(12)}}kbd{white-space:nowrap;font-size:${f(18)};min-width:${px(38)};height:${px(37)}}
.gap{font-size:${px(30)};font-weight:900;font-stretch:112%;margin-bottom:${px(6)};white-space:nowrap}.pq.r:not(.one) .sub{margin-bottom:${px(12)}}
ol{display:grid}li{height:${px(64)};font-size:${px(26)};border-top:1px solid rgb(214 226 255/.15);gap:${px(9)}}li:first-child{border:0}
li.me{margin:0 ${px(-12)};padding:0 ${px(12)};background:rgb(34 228 255/.15);box-shadow:inset ${px(4)} 0 0 var(--cy);border-color:transparent}
li .nm em{font-size:${f(18)}}li strong{font-size:${px(29)}}.pl{width:${px(30)};height:${px(30)};font-size:${f(18)}}
li.cut{height:${px(20)};border:0}li.cut+li{border:0}.one .mid{margin:${px(20)} 0 auto}.one .score{font-size:${px(100)}}.one .stats{margin-top:${px(12)}}.one .stats.big b{font-size:${px(56)}}.one li{height:${px(56)}}.one .end{margin-top:${px(10)}}
.foot{margin-top:auto}.fin{display:block}.fin p{margin:0;font-size:${f(19)};color:#DCE6F6}
.end{display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgb(214 226 255/.18);padding-top:${px(12)};margin-top:${px(16)}}
.code{font-size:${px(26)}}.icons{gap:0}.icons svg{width:${px(44)};height:${px(44)}}
</style>
<div class="world" style="background-image:url(${file(`${ASSETS}/worlds/${g.world === "pool" ? "pool-2" : g.world}.png`)})"></div>
${opt.one ? "" : `<div class="pc side" style="left:${sideL}px"></div>`}<div class="pc side flip" style="right:${sideL}px"></div>
<div class="sh"></div>
<div class="pc rl" style="top:0;background-image:url(${kit("rail-t")})"></div><div class="pc rl" style="bottom:0;background-image:url(${kit("rail-b")})"></div>
<div class="pc jamb" style="left:calc(${x}px - ${px(KIT.jamb)})"></div><div class="pc jamb flip" style="left:${x + bw}px"></div>
<div class="board">${boardImg(g)}</div>
<div class="ch tm"><i></i></div><div class="ch rc ${g.race ? "" : "fi"}">${race}</div>
${
  opt.one
    ? `<div class="pq r one"><h1>${gameDisplayName(t as never)}</h1><div class="sub">${g.group}, <b>Round 4 of 6</b></div>${segs}${figures}<div class="gap">8 behind Kit</div><ol>${list}</ol>${end}</div>`
    : `<div class="pq l"><h1>${gameDisplayName(t as never)}</h1><div class="sub">${g.group}, <b>Round 4 of 6</b></div>${segs}
${figures}${keys(g)}</div>
<div class="pq r"><div class="gap">${opt.crowd ? "8 behind Bea" : "8 behind Kit"}</div><div class="sub">${opt.crowd ? "10th of 16, after round 3" : "After round 3"}</div><ol>${list}</ol>
<div class="foot">${g.race ? "" : `<div class="fin"><p>${g.done?.length ? `${g.done.length} of 6 finished` : "All six still playing"}</p></div>`}${end}</div></div>`
}`;
}

/** Both side boards fit when each can keep a clear face of 260 px. */
export function fitsTwo(ratio: number, W: number, H: number): boolean {
  const { u, free, k } = layout(ratio, W, H);
  return free - 14 >= (KIT.face[2]! + 52) * k - 0.01 && KIT.face[2]! * k * u >= 260;
}

/** Screens to judge the text on: how big a pixel is, in mm, and how far away the eye sits, in mm. */
const SEEN: Record<string, [string, number, number]> = {
  "1920x1080": ["24-inch monitor at 65 cm", 0.2767, 650],
  "1440x900": ["14-inch laptop at 55 cm", 0.2095, 550],
};

/** Composes, tests and photographs each game at each size. The window decides whether both side boards fit. */
export async function shoot(
  G: Record<string, Game>,
  out: string,
  sizes: string,
  games: string,
  o: { crowd?: boolean; pictures?: boolean; name?: string } = {},
) {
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
      const one = !fitsTwo(g.ratio, W, H);
      const html = `${out}/M-${t}-${size}.html`;
      writeFileSync(
        html,
        `<!doctype html><meta charset="utf-8"><body style="--u:${H / 1080}px;--tint:${g.tint}">${mix(g, t, W, H, { one, crowd: o.crowd })}`,
      );
      await page.goto(file(resolve(html)), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      // The name: 48u on one line, else 37u on one line, else two lines at the largest of 44, 40 and 37u that fits. Never cut.
      await page.evaluate(() => {
        const h = document.querySelector("h1")!;
        const fits = (n: number, wrap: boolean) => {
          h.style.setProperty("--h1", `${n}`);
          h.style.whiteSpace = wrap ? "normal" : "nowrap";
          return h.scrollWidth <= h.clientWidth;
        };
        void (
          fits(48, false) ||
          fits(37, false) ||
          fits(44, true) ||
          fits(40, true) ||
          fits(37, true)
        );
        if (h.scrollWidth > h.clientWidth) {
          h.style.fontStretch = "100%"; // one long word (Counterweight): the same height, set narrower
          void (fits(37, false) || fits(34, false));
        }
        // The two figures: as big as fits, 76u down to 32u.
        const big = document.querySelector<HTMLElement>(".stats.big");
        for (const n of [76, 64, 54, 46, 40, 32]) {
          big?.style.setProperty("--big", `${n}`);
          if (!big || big.scrollWidth <= big.clientWidth) break;
        }
        // Keys: a wide cap puts its words underneath; then as many rows as the board has room for.
        for (const p of document.querySelectorAll(".keys p"))
          if (
            p.scrollWidth > p.clientWidth + 1 ||
            p.firstElementChild!.clientWidth > p.clientWidth * 0.62
          )
            p.classList.add("under");
        const board = document.querySelector(".pq.l");
        const rows = [...document.querySelectorAll(".keys p")];
        const over = () => {
          const k = [...board!.children].map((e) => e.getBoundingClientRect());
          return (
            board!.scrollHeight > board!.clientHeight + 1 ||
            k.some((q, i) => i && q.top < k[i - 1]!.bottom + 6)
          );
        };
        while (board && rows.length > 1 && over()) rows.pop()!.remove();
        // One side board in a very short window: the standings give up rows from the bottom, never yours.
        const one = document.querySelector(".pq.one");
        const lis = [...document.querySelectorAll(".one li:not(.me)")];
        while (one && lis.length > 1 && one.scrollHeight > one.clientHeight + 1)
          lis.pop()!.remove();
      });
      const r = await page.evaluate(() => {
        const wide = [...document.querySelectorAll("h1,li,.keys p,.stats,.gap,.end,.pq")]
          .filter(
            (e) =>
              e.scrollWidth > e.clientWidth + 1 ||
              e.scrollHeight > e.clientHeight + 3 * Math.max(1, innerHeight / 1080),
          )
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
        const kids = [...document.querySelectorAll(".pq.l>*,.pq.one>*")].map((e) =>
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
      if (o.pictures !== false)
        await page.screenshot({ path: `${out}/M-${t}-${size}${o.name ?? ""}.png` });
    }
  }
  await browser.close();
}

if (import.meta.main) {
  const [out, sizes, games = "wordsmith,tubes,snake,ricochet,minigolf,pool"] = process.argv.slice(
    2,
  ) as [string, string, string?];
  await shoot(G, out, sizes, games);
}
