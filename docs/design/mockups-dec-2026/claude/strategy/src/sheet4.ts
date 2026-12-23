/** Round 4's sheets, last round beside this one: bun docs/design/mockups-dec-2026/claude/strategy/src/sheet4.ts [game…] */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const SET = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  NEW = `${SET}/round-4`,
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
}
const SHEETS: Record<string, Sheet> = {
  inkbridge: {
    name: "Rainbow Bridge",
    last: `${SET}/round-3/inkbridge/mid-390x844.webp`,
    set: `${SET}/round-3/inkbridge`,
    changed: [
      "The island and its pot sit near the bottom, just above the buttons, with the cloud bank lowered to match.",
      "The coin now travels most of the screen, from the dropper to the pot.",
      "The anchors, rails and birds are spread through the taller sky.",
      "The start screen has a second anchor, so the longer drop is not left empty.",
      "On the small phone the island's rock is flatter, which lets the pot sit lower.",
      "Captain Joulz is the final version on the start and mid-play screens. The wins and losses get their own pass.",
      "The sky, bend preview and both finishes are as they were.",
    ],
    play: [
      "390 × 792 px, the whole sky. The coin drops 520 px to the pot, against 403 px at mid-play last round",
      "375 × 615 px, the whole sky. The coin drops 410 px to the pot, against 374 px at mid-play last round",
    ],
  },
  tilt: {
    name: "Tilt",
    last: `${SET}/round-3/tilt/mid-390x844.webp`,
    set: `${SET}/round-3/tilt`,
    changed: [
      "The coloured squares are gone. The same dark floor runs under the plates and gates, and under the cups too.",
      "The disc behind the key is gone. The key itself is now the violet of its gate, and a little stouter.",
      "A plate and its gate still share green and a white diamond. The key's gate keeps its keyhole.",
      "A locked-open gate shows its mark in a gold ring, with gold bolts, on the plain floor.",
    ],
    play: [
      "maze 346 × 520 px. Cells 32 px, marbles 28 px, pad 120 px",
      "maze 303 × 454 px. Cells 28 px, marbles 24 px, pad 100 px",
    ],
    close: [
      ["start", [48, 126, 190, 74], "The key and its gate"],
      ["start", [70, 385, 190, 88], "Gate shut"],
      ["held", [70, 385, 190, 88], "Blue holds the plate, amber crosses"],
      ["mid", [70, 385, 190, 88], "Amber is through: locked open"],
    ],
  },
  bubble: {
    name: "Coral Pop",
    last: `${SET}/round-3/bubble/mid-390x844.webp`,
    set: `${SET}/round-3/bubble`,
    changed: [
      "The earned specials are back, in a brass chamber on the launcher's left: Joker on top, then Mine, then Torpedo.",
      "Each has a colour no reef bubble has and its own pale mark: a crown, a sea mine, a torpedo.",
      "Joker and Torpedo are earned here and the Mine's place is empty, with only a faint mark. At the start all three are empty.",
      "The treasure chest bubble is round 2's again, with the real small chest inside.",
      "The rescued chests moved right a little, clear of the chamber.",
    ],
    play: [
      "390 × 566 px from the header to the rope. Bubbles 38 px, ten across. Chamber places 45 px apart",
      "375 × 398 px from the header to the rope. Bubbles 36 px, ten across. Chamber places 44 px apart",
    ],
    close: [
      ["mid", [76, 658, 200, 168], "The chamber: two earned, one empty"],
      ["close", [0, 66, 390, 392], "Every bubble, close up"],
    ],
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
      const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${face});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0A0F1F;color:#EEF2FF;font-family:Archivo;padding:44px 40px;width:2560px}
h1{font-size:48px;font-weight:800;letter-spacing:-.01em;margin-bottom:26px}
h2{font-size:24px;font-weight:700;margin:40px 0 14px;color:#F2C96B}h2 span{color:#AEB9DC;font-weight:500;margin-left:10px}h2.was{color:#AEB9DC;margin-top:26px;font-size:20px}
li{font-size:27px;line-height:1.36;font-weight:500;color:#DDE3F8;margin:0 0 15px;padding-left:4px}ul{padding-left:26px}
.top{display:flex;gap:30px;align-items:flex-start}.side{flex:1;padding-left:18px}.side h2{margin-top:0}.near{display:flex;flex-direction:column;gap:14px}
.row{display:flex;gap:20px;align-items:flex-start}figure img{width:100%;display:block;border-radius:14px}figcaption{font-size:19px;font-weight:600;color:#C5CEEC;margin-top:10px}</style>
<h1>${s.name}, round 4</h1><div class="top">${card(s.last, "Last round", 480)}${card(`${NEW}/${id}/mid-390x844.webp`, "This round", 480)}<div class="side"><h2>What changed</h2><ul>${s.changed.map((q) => `<li>${q}</li>`).join("")}</ul></div>${near ? `<div class="near">${near}</div>` : ""}</div>${sizes}`;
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
