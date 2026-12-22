/** Round 3's sheets, last round beside this one: bun docs/design/mockups-dec-2026/claude/strategy/src/sheet3.ts [game…] */
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const SET = resolve(dirname(fileURLToPath(import.meta.url)), ".."),
  NEW = `${SET}/round-3`,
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
    last: `${SET}/inkbridge/mid-390x844.webp`,
    set: `${SET}/inkbridge`,
    changed: [
      "Softer blue sky, a sun with long rays and a deep bank of cloud, after Codex's picture.",
      "The clouds are soft and muted, so the coin, rails, anchors, birds and pot are the brightest things on screen.",
      "The bend preview shows the rail itself, faint, at its lowest point, edged with bright dashes from anchor to anchor.",
      "Captain Joulz is the armoured adult version. His three poses sit in one folder, so he is easy to swap.",
      "Everything keeps a small margin. The buttons leave when the round ends, and the rainbow's far foot sinks into the cloud.",
    ],
    play: [
      "390 × 792 px, the whole sky. Coin 32 px, rails 16 px, buttons 44 px",
      "375 × 615 px, the whole sky. Coin 30 px, rails 15 px, buttons 44 px",
    ],
    close: [
      ["mid", [0, 318, 230, 118], "How far the rail will bend"],
      ["mid", [190, 505, 195, 110], "The armoured Captain Joulz"],
    ],
  },
  tilt: {
    name: "Tilt",
    last: `${SET}/tilt/mid-390x844.webp`,
    set: `${SET}/tilt`,
    changed: [
      "The taller 11 × 17 maze is now the design at both sizes, with a small margin all round.",
      "The small phone keeps all 17 rows, so both players in a duel get the same maze.",
      "The plate and its gate are both green with a white diamond. The key and its gate are both violet.",
      "Shut, a bar crosses the gate. After the crossing the bar is gone, the way through is lit and a gold ring locks round the diamond.",
      "Each cup is ringed in its own marble's swirl, round an empty well.",
    ],
    play: [
      "maze 346 × 520 px. Cells 32 px, marbles 28 px, pad 120 px",
      "maze 303 × 454 px. Cells 28 px, marbles 24 px, pad 100 px",
    ],
    close: [
      ["start", [70, 385, 190, 100], "Gate shut"],
      ["held", [70, 385, 190, 100], "Blue holds the plate, amber crosses"],
      ["mid", [70, 385, 190, 100], "Amber is through: locked open"],
    ],
  },
  bubble: {
    name: "Coral Pop",
    last: `${SET}/bubble-round-2/mid-a-and-b.jpg`,
    changed: [
      "Every bubble is style B: solid, shiny colour.",
      "The faces and dark raised creatures are gone. Each colour has one plain sea shape, pale and soft, set inside the glass.",
      "The treasure chest bubble has the same quiet mark, in amber.",
      "The full set is new: the start, the win, the loss and the smaller phone.",
      "The reef has a small margin each side. The rest of the scene is round 2's.",
    ],
    play: [
      "390 × 566 px from the header to the rope. Bubbles 38 px, ten across",
      "375 × 398 px from the header to the rope. Bubbles 36 px, ten across",
    ],
    close: [["close", [0, 52, 390, 610], "The six marks, close up"]],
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
        .map((q) => crop(id, q, s.close!.length > 1 ? 560 : 420))
        .join("");
      const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${face});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#0A0F1F;color:#EEF2FF;font-family:Archivo;padding:44px 40px;width:2560px}
h1{font-size:48px;font-weight:800;letter-spacing:-.01em;margin-bottom:26px}
h2{font-size:24px;font-weight:700;margin:40px 0 14px;color:#F2C96B}h2 span{color:#AEB9DC;font-weight:500;margin-left:10px}h2.was{color:#AEB9DC;margin-top:26px;font-size:20px}
li{font-size:27px;line-height:1.36;font-weight:500;color:#DDE3F8;margin:0 0 15px;padding-left:4px}ul{padding-left:26px}
.top{display:flex;gap:30px;align-items:flex-start}.side{flex:1;padding-left:18px}.side h2{margin-top:0}.near{display:flex;flex-direction:column;gap:14px}
.row{display:flex;gap:20px;align-items:flex-start}figure img{width:100%;display:block;border-radius:14px}figcaption{font-size:19px;font-weight:600;color:#C5CEEC;margin-top:10px}</style>
<h1>${s.name}, round 3</h1><div class="top">${card(s.last, "Last round", 480)}${card(`${NEW}/${id}/mid-390x844.webp`, "This round", 480)}<div class="side"><h2>What changed</h2><ul>${s.changed.map((q) => `<li>${q}</li>`).join("")}</ul></div>${near ? `<div class="near">${near}</div>` : ""}</div>${sizes}`;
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
