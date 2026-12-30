/** Mockup tool only: `bun sheet.ts <shots> <id…>` lays a game's strips out as sheet.jpg and writes its notes.md; `--contact <group>` makes a category's contact sheet. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { launch } from "./stage";
import type { Words } from "./words";
const HOME = resolve(import.meta.dir, "..");
const args = process.argv.slice(2);
const font = readFileSync(resolve(HOME, "../../../../../public/fonts/archivo-var-latin.woff2")).toString("base64");
const TONE: Record<string, string> = { Retro: "#36E2F5", Strategy: "#8E80FF", Joulz: "#C08400", "Cards & Board": "#FF5C93" };
const css = `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box;margin:0}body{background:#04060C;color:#EEF2FF;font-family:Archivo;width:2520px;padding:56px 60px 60px}
h1{font-size:76px;font-weight:850;letter-spacing:-1px}.sub{color:#B5C6DD;font-size:30px;line-height:1.4;margin-top:14px;max-width:2100px;text-wrap:pretty}.idea{margin-top:64px;padding-top:44px;border-top:2px solid #1C2A52}
h2{font-size:50px;font-weight:800;display:flex;align-items:baseline;gap:24px}h2 i{font-style:normal;font-size:28px;font-weight:700}h2 b{font-size:28px;font-weight:750;color:#04060C;background:#E2C07A;border-radius:8px;padding:5px 16px;align-self:center}.line{font-size:32px;color:#B5C6DD;margin:10px 0 28px}
.strip{display:flex;gap:12px}.f{width:390px}.f img{width:390px;height:844px;display:block;border-radius:14px}.f p{font-size:25px;line-height:1.32;margin-top:14px;color:#EEF2FF;text-wrap:pretty;padding-right:10px}
.say{display:grid;grid-template-columns:repeat(4,1fr);gap:40px;margin-top:32px}.say h3{font-size:25px;font-weight:750;color:#EEF2FF;margin-bottom:8px}.say p{font-size:25px;line-height:1.4;color:#B5C6DD;text-wrap:pretty}
.pick{margin-top:64px;padding:40px 44px;background:#101A33;border-radius:20px;font-size:32px;line-height:1.42;text-wrap:pretty}.pick b{color:#E2C07A}
.c{display:grid;grid-template-columns:repeat(3,1fr);gap:28px 30px;margin-top:20px}.g{margin-top:52px;padding-top:34px;border-top:2px solid #1C2A52}.g h2{font-size:42px}.c .strip{gap:6px}.c .f{width:auto;flex:1}.c .f img{width:100%;height:auto;border-radius:8px}.c h4{font-size:27px;font-weight:750;margin-bottom:12px;display:flex;gap:12px;align-items:center}.c h4 b{font-size:20px;color:#04060C;background:#E2C07A;border-radius:6px;padding:3px 10px}`;
const img = (p: string) => `data:image/png;base64,${readFileSync(p).toString("base64")}`;
const b = await launch();
async function save(html: string, to: string, q = 82) {
  const page = await b.newPage({ viewport: { width: 2520, height: 1200 } });
  await page.setContent(`<style>${css}</style>${html}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({ path: to, type: "jpeg", quality: q, fullPage: true });
  await page.close();
}
const words = async (id: string): Promise<Words> => (await import(`./words/${id}.ts`)).default;
if (args[0] === "--contact") {
  const [, shots, group] = args as [string, string, string];
  const all = (await Promise.all(readdirSync(join(import.meta.dir, "words")).map((f) => words(f.replace(".ts", ""))))).filter((w) => w.group === group).sort((a, c) => a.rank - c.rank);
  const html = `<h1 style="color:${TONE[group]}">${group}</h1><p class="sub">${all.length} games, worst first. Three ideas each, first frame, turning point and payoff. The gold tag is my pick.</p>` + all.map((w) => `<div class="g"><h2>${w.name}<i style="color:#8F9BBF">#${w.rank} of 119${w.practice ? ", Practice only" : ""}</i></h2><div class="c">${Object.entries(w.ideas).map(([k, i]) => { const n = i.frames.length, pickF = [1, Math.ceil(n / 2) + (n > 4 ? 0 : 0), n]; return `<div><h4>${i.title}${w.pick === k ? "<b>Pick</b>" : ""}</h4><div class="strip">${pickF.map((f) => `<div class="f"><img src="${img(join(shots, w.id, `${k}-${f}.png`))}"></div>`).join("")}</div></div>`; }).join("")}</div></div>`).join("");
  const to = join(HOME, `contact-${group.toLowerCase().replace(/[^a-z]+/g, "-")}.jpg`);
  await save(html, to, 80);
  console.log(to, (statSync(to).size / 1e6).toFixed(1), "MB");
} else {
  const [shots, ...ids] = args as [string, ...string[]];
  for (const id of ids) {
    const w = await words(id), dir = join(HOME, id);
    mkdirSync(dir, { recursive: true });
    const at = JSON.parse(readFileSync(join(shots, id, "at.json"), "utf8")) as Record<string, number[]>;
    for (const [k, i] of Object.entries(w.ideas)) if (at[k]!.length !== i.frames.length) throw new Error(`${id} ${k}: ${at[k]!.length} frames drawn, ${i.frames.length} captions`);
    const html = `<h1>${w.name}</h1><p class="sub"><span style="color:${TONE[w.group]}">${w.group}</span>, #${w.rank} of 119${w.practice ? ", Practice only" : ""}. ${w.strong ? "<b>Already strong.</b> " : ""}${w.played}</p>` + Object.entries(w.ideas).map(([k, i]) => `<div class="idea"><h2>${i.title}<i style="color:${TONE[w.group]}">${i.size}</i>${w.pick === k ? "<b>My pick</b>" : ""}</h2><p class="line">${i.line}</p><div class="strip">${i.frames.map((c, f) => `<div class="f"><img src="${img(join(shots, id, `${k}-${f + 1}.png`))}"><p>${c}</p></div>`).join("")}</div><div class="say">${[["What the player does", i.does], ["What a master does", i.master], ["How it scores", i.score], ["Against others", i.modes]].map(([h, p]) => `<div><h3>${h}</h3><p>${p}</p></div>`).join("")}</div></div>`).join("") + `<div class="pick"><b>My pick: ${w.ideas[w.pick]!.title}.</b> ${w.why}</div>`;
    await save(html, join(dir, "sheet.jpg"));
    const clips: string[] = [];
    for (const k of Object.keys(w.ideas)) if (existsSync(join(shots, id, `${k}.mp4`))) { const name = `${k}-${w.ideas[k]!.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.mp4`; copyFileSync(join(shots, id, `${k}.mp4`), join(dir, name)); clips[k as never] = name as never; }
    const md = [`# ${w.name}`, "", `${w.group}, #${w.rank} of 119 in the 30 December ranking${w.practice ? ", Practice only" : ""} (\`${id}\`). Pictures: [sheet.jpg](sheet.jpg).`, "", "## How it plays today", "", "_From watching its recorded run on the real screen and reading its rules. Not played by hand._", "", `${w.strong ? "**Already strong.** " : ""}${w.played}`, "",
      ...Object.entries(w.ideas).flatMap(([k, i]) => [`## ${i.title} (${i.size.toLowerCase()})${w.pick === k ? ", my pick" : ""}`, "", `${i.line}${clips[k as never] ? ` [Watch the clip](${clips[k as never]}).` : ""}`, "", ...i.frames.map((f, n) => `${n + 1}. ${f}`), "", `- **What the player does:** ${i.does}`, `- **What a master does that a good player cannot:** ${i.master}`, `- **How it scores:** ${i.score}`, `- **As a race, attack or live match:** ${i.modes}`, ""]),
      "## My pick", "", `**${w.ideas[w.pick]!.title}.** ${w.why}`, "", ...(w.chose ? ["## What I chose where I was unsure", "", w.chose, ""] : [])].join("\n");
    writeFileSync(join(dir, "notes.md"), md);
    console.log(id, (statSync(join(dir, "sheet.jpg")).size / 1e6).toFixed(1), "MB", readdirSync(dir).join(" "));
  }
}
await b.close();
