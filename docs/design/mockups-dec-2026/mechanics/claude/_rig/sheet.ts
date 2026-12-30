/**
 * Joins a game's frames and words into its sheet.jpg and notes.md (and --category=<name> <id>…: one contact sheet of the picks).
 *   bun docs/design/mockups-dec-2026/mechanics/claude/_rig/sheet.ts <id>
 *   bun docs/design/mockups-dec-2026/mechanics/claude/_rig/sheet.ts --category=sports <id> <id> …
 */
import { existsSync, writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";
import { gameDisplayName } from "../../../../../../src/lib/duel/gameNames";

export interface Words {
  /** Place in the briefs' ranking (1 is the largest gap). */
  rank: number;
  shelf: "Retro" | "Sports" | "Action";
  practiceOnly?: boolean;
  /** How it plays today, from playing it: what is good, what runs out. */
  today: string;
  ideas: { id: string; size: "Bold" | "Middle" | "Modest"; name: string; line: string; captions: string[]; does: string; master: string; score: string; modes: string; unsure?: string }[];
  pick: string;
  why: string;
}
const HERE = "docs/design/mockups-dec-2026/mechanics/claude";
const category = process.argv.find((a) => a.startsWith("--category="))?.slice(11);
const ids = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const words = async (id: string) => ((await import(resolve(HERE, id, "words.ts"))) as { default: Words }).default;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const pic = (f: string) => `data:image/png;base64,${readFileSync(f).toString("base64")}`;
const shot = (id: string, idea: string, n: number) => join(".shots/mech", id, `${idea}-${n}.png`);
const GOLD = "#E2C07A";
const CSS = `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${readFileSync("public/fonts/archivo-var-latin.woff2").toString("base64")})}*{box-sizing:border-box}body{margin:0;background:#06080F;color:#EEF2FF;font:600 25px/1.36 Archivo;width:max-content}h1{font:800 66px/1 Archivo;font-stretch:115%;margin:0}h2{font:800 42px/1.1 Archivo;margin:0;font-stretch:110%}.p{padding:48px 44px}.tag{font:800 22px Archivo;color:#06080F;background:#B5C6DD;padding:7px 14px}.tag.pick{background:${GOLD}}.f{display:flex;gap:14px}.f figure{margin:0;width:390px}.f img{width:390px;height:844px;display:block}.f figcaption{font:600 22px/1.3 Archivo;color:#B5C6DD;padding:12px 4px 0}.row{border-top:2px solid #1E2640;padding:34px 0 40px}.w{display:grid;grid-template-columns:repeat(4,1fr);gap:34px;margin-top:24px}.w b{display:block;color:#8F9BBF;font:700 20px Archivo;margin-bottom:5px}`;

const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
async function shoot(html: string, out: string, quality: number) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.setContent(`<!doctype html><meta charset=utf-8><style>${CSS}</style><body>${html}</body>`, { waitUntil: "load" });
  await page.evaluate(() => Promise.all(["600 20px Archivo", "800 40px Archivo"].map((f) => document.fonts.load(f))));
  await page.locator("body").screenshot({ path: out, type: "jpeg", quality });
  await page.close();
  console.log(out);
}

/** The three frames a contact sheet shows, where first, middle and last but one would miss the moment. */
const BEST: Record<string, number[]> = { hover: [2, 4, 5], vertigo: [1, 3, 4], skyline: [2, 4, 6], bastion: [1, 2, 6], orbit: [2, 3, 4], onebolt: [2, 4, 5], swerve: [2, 4, 6], freekick: [1, 4, 6], homerun: [1, 3, 5] };

if (category) {
  let html = `<div class=p style="width:2060px"><h1>${category === "Action" ? "Hover and Action" : esc(category)}: my pick for each game</h1><div style="color:#B5C6DD;margin:16px 0 30px">Worst first. Three frames of each pick; every idea is in the game’s own folder.</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:44px 30px">`;
  for (const id of ids) {
    const w = await words(id), i = w.ideas.find((q) => q.id === w.pick)!, n = i.captions.length, take = BEST[id] ?? [1, Math.ceil((n + 1) / 2), n - 1 > Math.ceil((n + 1) / 2) ? n - 1 : n];
    html += `<div><div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px"><h2 style="font-size:34px">${esc(gameDisplayName(id as never))}</h2><span style="color:#8F9BBF;font-size:20px">#${w.rank}${w.practiceOnly ? " · Practice only" : ""}</span></div><div style="display:flex;gap:6px">${take.map((k) => `<img src="${pic(shot(id, i.id, k))}" style="width:208px;height:450px">`).join("")}</div><div style="margin-top:10px"><span style="color:${GOLD};font-weight:800">${esc(i.name)}</span> <span style="font-size:21px;color:#B5C6DD">${esc(i.line)}</span></div></div>`;
  }
  await shoot(`${html}</div></div>`, join(HERE, `contact-${category.toLowerCase()}.jpg`), 84);
} else
  for (const id of ids) {
    const w = await words(id), name = gameDisplayName(id as never);
    const wide = Math.max(...w.ideas.map((i) => i.captions.length)) * 404 - 14;
    const part = (h: string, t: string) => `<div><b>${h}</b>${esc(t)}</div>`;
    let html = `<div class=p style="width:${wide + 88}px"><h1>${esc(name)}</h1><div style="color:#B5C6DD;margin:18px 0 36px;max-width:1900px">${esc(w.today)}</div>`;
    for (const i of w.ideas) {
      const pick = i.id === w.pick;
      html += `<div class=row><div style="display:flex;align-items:center;gap:20px;margin-bottom:8px"><h2>${esc(i.name)}</h2><span class="tag ${pick ? "pick" : ""}">${i.size}${pick ? " · My pick" : ""}</span></div><div style="margin-bottom:20px;color:#EEF2FF">${esc(i.line)}</div><div class=f>${i.captions.map((c, k) => `<figure><img src="${pic(shot(id, i.id, k + 1))}"><figcaption>${esc(c)}</figcaption></figure>`).join("")}</div><div class=w>${part("What you do", i.does)}${part("What a master does", i.master)}${part("How it scores", i.score)}${part("Race, attack or live", i.modes)}</div></div>`;
    }
    html += `<div class=row style="padding-bottom:0"><h2 style="color:${GOLD}">My pick: ${esc(w.ideas.find((i) => i.id === w.pick)!.name)}</h2><div style="max-width:1900px;margin-top:10px">${esc(w.why)}</div></div></div>`;
    mkdirSync(join(HERE, id), { recursive: true });
    await shoot(html, join(HERE, id, "sheet.jpg"), 80);
    const clip = (i: string) => (existsSync(join(HERE, id, `idea-${i}.mp4`)) ? `\n\n[Clip](idea-${i}.mp4)` : "");
    writeFileSync(join(HERE, id, "notes.md"), `# ${name}\n\n#${w.rank} of 119 in the briefs · ${w.shelf}${w.practiceOnly ? " · Practice only" : ""} · \`${id}\`\n\n![Three ideas](sheet.jpg)\n\n**Today.** ${w.today}\n\n${w.ideas.map((i) => `## ${i.name} (${i.size.toLowerCase()}${i.id === w.pick ? ", my pick" : ""})\n\n${i.line}${clip(i.id)}\n\n${i.captions.map((c, k) => `${k + 1}. ${c}`).join("\n")}\n\n- **What you do:** ${i.does}\n- **What a master does that a good player cannot:** ${i.master}\n- **How it scores:** ${i.score}\n- **Race, attack or live:** ${i.modes}${i.unsure ? `\n- **I was unsure, and chose:** ${i.unsure}` : ""}`).join("\n\n")}\n\n## My pick: ${w.ideas.find((i) => i.id === w.pick)!.name}\n\n${w.why}\n`);
  }
await browser.close();
