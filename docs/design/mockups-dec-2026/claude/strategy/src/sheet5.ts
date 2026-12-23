/** Round 5's sheets, last round beside this one: bun docs/design/mockups-dec-2026/claude/strategy/src/sheet5.ts [game…] */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const SET = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  NEW = `${SET}/round-5`,
  only = process.argv.slice(2);
const FRAMES = [
  ["start", "Start"],
  ["mid", "Mid-play"],
  ["win-1", "Win, beginning"],
  ["win-2", "Win, peak"],
  ["win-3", "Win, end"],
  ["loss-1", "Loss, beginning"],
  ["loss-2", "Loss, peak"],
  ["loss-3", "Loss, end"],
] as const;
interface Sheet {
  name: string;
  /** The last round's mid-play picture, and the folder of its full set where there is one. */
  last: string;
  set?: string;
  changed: string[];
  play: [string, string];
  /** Close-ups: a picture, the crop (x, y, wide, tall in CSS px) and its caption. */
  close?: [string, [number, number, number, number], string][];
  /** A strip of frames in play order, each with its caption. */
  strip?: [string, [string, string][]];
}
const SHEETS: Record<string, Sheet> = {
  inkbridge: {
    name: "Rainbow Bridge",
    last: `${SET}/round-4/inkbridge/mid-390x844.webp`,
    set: `${SET}/round-4/inkbridge`,
    changed: [
      "The drawn lines are 12 px across, the same as today's live game. They were 16 px.",
      "The bend preview under a line is slimmer to match, and the coin sits down on the thinner line.",
      "The ink bar has its full rainbow back, red to violet, and is a little deeper.",
      "Spent ink keeps its colour, only dimmer, so the bar never turns to plain navy. A white edge marks what is left.",
      "The par mark is gold.",
      "The wins and losses now show the final Captain Joulz too, in the same poses and places.",
    ],
    play: ["390 × 792 px, the whole sky. Lines 12 px", "375 × 615 px, the whole sky. Lines 11 px"],
    close: [
      ["mid", [0, 55, 390, 62], "The ink bar and its gold par mark"],
      ["mid", [10, 380, 230, 120], "A drawn line and its bend preview"],
    ],
  },
  tilt: {
    name: "Tilt",
    last: `${SET}/round-4/tilt/mid-390x844.webp`,
    set: `${SET}/round-4/tilt`,
    changed: [
      "The floor is warm red-brown walnut again, as on Codex's round 1 table.",
      "The walls are gold from top to foot, with a bright top edge, so every opening still reads.",
      "The rail is walnut between two gold beads, with gold corners and a gold band outside.",
      "The bench is a warmer brown, lit round the pad and dark at the corners. The pad is walnut in a gold ring.",
      "The table leans further in play, so the dip shows.",
      "New: three frames of the table dipping to the side the player pushes, with both balls rolling that way.",
      "The mazes, pieces, marks and sizes are as they were.",
    ],
    play: [
      "maze 344 × 513 px. Cells 32 px, marbles 28 px, pad 120 px",
      "maze 301 × 447 px. Cells 28 px, marbles 24 px, pad 100 px",
    ],
    strip: [
      "The table dips to the right",
      [
        ["dip-1", "1. Level, both balls at rest"],
        ["dip-2", "2. Pushed right: the right side drops"],
        ["dip-3", "3. Right over, both balls at the low side"],
      ],
    ],
  },
  bubble: {
    name: "Coral Pop",
    last: `${SET}/round-4/bubble/mid-390x844.webp`,
    set: `${SET}/round-4/bubble`,
    changed: [
      "The crab, starfish, fish, jellyfish and shell are the first Claude trial's icons again, made from the trial's own shapes, colours and light.",
      "They are drawn finer, so the edges stay clean close up.",
      "The bubbles, treasure chest, three earned specials, reef, launcher and both finishes are as they were.",
    ],
    play: [
      "390 × 566 px from the header to the rope. Bubbles 38 px, ten across",
      "375 × 398 px from the header to the rope. Bubbles 36 px, ten across",
    ],
    close: [["close", [0, 66, 390, 392], "Every bubble, close up"]],
  },
};

const data = (p: string) =>
  `data:image/${p.endsWith("jpg") ? "jpeg" : "webp"};base64,${readFileSync(p).toString("base64")}`;
const face = readFileSync(
  resolve(SET, "../../../../..", "public/fonts/archivo-var-latin.woff2"),
).toString("base64");
const card = (src: string, cap: string, w: number) =>
  `<figure style="width:${w}px"><img src="${data(src)}"><figcaption>${cap}</figcaption></figure>`;
const crop = (id: string, [f, [x, y, w, h], cap]: [string, number[], string], wide: number) => {
  const k = wide / w!;
  return `<figure style="width:${wide}px"><div style="width:${wide}px;height:${h! * k}px;overflow:hidden;border-radius:14px;position:relative"><img src="${data(`${NEW}/${id}/${f}-390x844.webp`)}" style="position:absolute;border-radius:0;width:${390 * k}px;left:${-x! * k}px;top:${-y! * k}px"></div><figcaption>${cap}</figcaption></figure>`;
};
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
await Promise.all(
  Object.entries(SHEETS)
    .filter(([id]) => !only.length || only.includes(id))
    .map(async ([id, s]) => {
      const row = (dir: string, size: string, w: number) =>
        `<div class="row">${FRAMES.filter(([f]) => existsSync(`${dir}/${f}-${size}.webp`))
          .map(([f, cap]) => card(`${dir}/${f}-${size}.webp`, cap, w))
          .join("")}</div>`;
      const sizes = (["390x844", "375x667"] as const)
        .map(
          (size, i) =>
            `<h2>This round, ${size.replace("x", " × ")} <span>Play area ${s.play[i]}</span></h2>${row(`${NEW}/${id}`, size, 290)}${s.set ? `<h2 class="was">Last round, ${size.replace("x", " × ")}</h2>${row(s.set, size, 190)}` : ""}`,
        )
        .join("");
      const near = (s.close ?? [])
        .map((q) => crop(id, q, s.close!.length > 2 ? 440 : 420))
        .join("");
      const strip = s.strip
        ? `<h2>${s.strip[0]}</h2><div class="row">${s.strip[1].map(([f, cap]) => card(`${NEW}/${id}/${f}-390x844.webp`, cap, 480)).join("")}</div>`
        : "";
      const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${face});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0A0F1F;color:#EEF2FF;font-family:Archivo;padding:44px 40px;width:2560px}
h1{font-size:48px;font-weight:800;letter-spacing:-.01em;margin-bottom:26px}
h2{font-size:24px;font-weight:700;margin:40px 0 14px;color:#F2C96B}h2 span{color:#AEB9DC;font-weight:500;margin-left:10px}h2.was{color:#AEB9DC;margin-top:26px;font-size:20px}
li{font-size:27px;line-height:1.36;font-weight:500;color:#DDE3F8;margin:0 0 15px;padding-left:4px}ul{padding-left:26px}
.top{display:flex;gap:30px;align-items:flex-start}.side{flex:1;padding-left:18px}.side h2{margin-top:0}.near{display:flex;flex-direction:column;gap:14px}
.row{display:flex;gap:20px;align-items:flex-start}figure img{width:100%;display:block;border-radius:14px}figcaption{font-size:19px;font-weight:600;color:#C5CEEC;margin-top:10px}</style>
<h1>${s.name}, round 5</h1><div class="top">${card(s.last, "Last round", 480)}${card(`${NEW}/${id}/mid-390x844.webp`, "This round", 480)}<div class="side"><h2>What changed</h2><ul>${s.changed.map((q) => `<li>${q}</li>`).join("")}</ul></div>${near ? `<div class="near">${near}</div>` : ""}</div>${strip}${sizes}`;
      const page = await browser.newPage({
        deviceScaleFactor: 1.3,
        viewport: { width: 2560, height: 900 },
      });
      await page.setContent(html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await (await page.$("body"))!.screenshot({
        path: `${NEW}/${id}/sheet.jpg`,
        type: "jpeg",
        quality: 90,
      });
      console.log(`sheet ${id}`);
    }),
);
await browser.close();
