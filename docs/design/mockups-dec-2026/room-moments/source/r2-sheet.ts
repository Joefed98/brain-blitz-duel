/** Round 2's compare sheets: bun r2-sheet.ts <stills dir> <out dir> <codex 12.png>. One picture a moment: Claude's approved frame, Codex's, the combined one, at 375x667 and 390x844. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { chromium } from "playwright";
const [st, out, codex] = process.argv.slice(2) as [string, string, string];
mkdirSync(out, { recursive: true });
/** Where Codex's frames stand on its sheet: [row top at 375, row top at 390]. */
const CX: Record<string, [number, number]> = {
  prepare: [173, 946],
  title: [1896, 2669],
  lead: [3619, 4392],
  final: [5342, 6115],
};
const M: [string, string, string, string[]][] = [
  ["start", "Room starting", "start-A", ["c-start"]],
  ["prepare", "Prepare to Duel", "prepare-A", ["c-prepare"]],
  ["title", "Round title", "title-A", ["c-title1", "c-title2"]],
  ["final", "Final round", "final-C", ["c-final"]],
  ["hand", "Game to result", "hand-A", ["c-hand"]],
  ["lead", "Lead change", "lead-A", ["c-lead"]],
  ["seal", "Last scores, hidden", "seal-A", ["c-seal"]],
  ["found", "Match found", "found-A", ["c-found"]],
  ["rank", "Rank change", "rank-A", ["c-rank"]],
];
const SIZES = [
  [375, 667],
  [390, 844],
] as const;
const crops: [string, number, number, number, number][] = [];
for (const [m, tops] of Object.entries(CX))
  SIZES.forEach(([w, h], s) => {
    crops.push([`cx-${m}-01-${w}x${h}`, s ? 450 : 458, tops[s]!, w, h]);
    if (m === "title") crops.push([`cx-${m}-02-${w}x${h}`, s ? 860 : 868, tops[s]!, w, h]);
  });
spawnSync("python3", [
  "-c",
  "import sys,json;from PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB')\nfor n,x,y,w,h in json.loads(sys.argv[3]): i.crop((x,y,x+w,y+h)).save(f'{sys.argv[2]}/{n}.png')",
  codex,
  st,
  JSON.stringify(crops),
]);
const font = resolve("docs/design/mockups-dec-2026/room-moments/assets/archivo-var-latin.woff2");
const b = await chromium.launch({
  executablePath: ["/opt/pw-browsers/chromium"].find(existsSync)!,
});
await Promise.all(
  M.map(async ([m, title, was, now]) => {
    const cols: [string, string, (z: string) => string | null][] = [
      ["Claude", "as approved on 24 Dec", (z) => `${was}-${z}`],
      ...(CX[m]
        ? ([
            ["Codex 01", "shared stage", (z) => `cx-${m}-01-${z}`],
            ...(m === "title" ? [["Codex 02", "one focal point", (z) => `cx-${m}-02-${z}`]] : []),
          ] as never[])
        : ([["Codex", "", () => null]] as never[])),
      ...now.map(
        (id, i) =>
          [
            now.length > 1 ? `Combined ${i + 1}` : "Combined",
            now.length > 1 ? ["the number", "the game’s tile"][i]! : "this round",
            (z: string) => `${id}-${z}`,
          ] as never,
      ),
    ];
    const cell = (z: string, w: number, h: number, f: string | null) =>
      f
        ? `<img src="file://${resolve(st, f)}.png" width="${w}" height="${h}">`
        : `<div class="none" style="width:${w}px;height:${h}px">Codex did not draw this moment.<br>Its clean stage is used in the combined one.</div>`;
    const html = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Archivo;src:url("file://${font}");font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box}body{margin:0;background:#121825;color:#EEF2FF;font:500 15px/1.35 Archivo;width:max-content;padding:36px 36px 40px}h1{font:900 34px/1.1 Archivo;font-stretch:115%;margin:0 0 22px}
.g{display:grid;grid-template-columns:repeat(${cols.length},390px);gap:14px 26px;justify-items:center}.h{justify-self:start}.h b{display:block;font-size:20px;font-weight:800}.h span{color:#B5C6DD}.z{grid-column:1/-1;justify-self:start;color:#B5C6DD;margin-top:14px;font-variant-numeric:tabular-nums}img,.none{display:block;border-radius:10px}.none{display:grid;place-content:center;text-align:center;border:1px dashed #2B3654;color:#B5C6DD;padding:20px}</style><h1>${title}</h1><div class="g">${cols.map(([a, c]) => `<div class="h"><b>${a}</b><span>${c || "not drawn"}</span></div>`).join("")}${SIZES.map(
      ([w, h]) =>
        `<div class="z">${w} × ${h}</div>` +
        cols.map((c) => cell(`${w}x${h}`, w, h, c[2](`${w}x${h}`))).join(""),
    ).join("")}</div>`;
    const f = `${resolve(st)}/sheet-${m}.html`;
    writeFileSync(f, html);
    const p = await b.newPage({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 2 });
    await p.goto(`file://${f}`);
    await p.evaluate("document.fonts.ready");
    await p.locator("body").screenshot({ path: `${st}/sheet-${m}.png` });
    await p.close();
  }),
);
await b.close();
spawnSync(
  "python3",
  [
    "-c",
    "import sys,glob,os;from PIL import Image\nfor f in glob.glob(sys.argv[1]+'/sheet-*.png')+glob.glob(sys.argv[1]+'/strip-c-*.png'):\n i=Image.open(f).convert('RGB');n=os.path.basename(f)[:-4];i.save(f'{sys.argv[2]}/{n}.webp',quality=88 if n[1]=='h' else 86,method=5);print(n,i.size)",
    st,
    out,
  ],
  { stdio: "inherit" },
);
