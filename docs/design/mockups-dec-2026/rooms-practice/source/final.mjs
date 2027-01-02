// node final.mjs <frames folder> <out folder>: before and now, side by side, for the screens changed after Codex's second opinion.
import { chromium } from "playwright"; import fs from "fs"; import path from "path"; import { pathToFileURL } from "url";
const [dir, out] = process.argv.slice(2).map((d) => path.resolve(d)); const url = (f) => pathToFileURL(path.join(dir, f));
export const SHEETS = {
  rooms: ["Kind of room", [
    ["rooms-a-1-choose", "r4-rooms-1-choose", "Choosing the room", "Mixed says “Switch screens between rounds”."],
    ["rooms-a-2-lobby-party", "r4-rooms-2-lobby-party", "Guest’s lobby: Party", "The heavy band is gone. The ring and code are bigger."],
    ["rooms-a-3-lobby-classic", "r4-rooms-3-lobby-classic", "Guest’s lobby: Classic", "The same lighter top and bigger ring."],
    ["rooms-a-4-lobby-mixed", "r4-rooms-4-lobby-mixed", "Guest’s lobby: Mixed", "The same, with “Screens switch between rounds”."],
    ["rooms-a-5-lobby-party-16", "r4-rooms-5-lobby-party-16", "Guest’s lobby: 16 players", "The freed height goes to the 16 seats."]]],
  tv: ["Connect a TV", [
    ["r2-tv-1-1-waiting", "r4-tv-1-waiting", "TV: waiting", "Six level stacks, the code on one line, and it’s named: TV code."],
    ["r2-tv-1-2-connected", "r4-tv-2-connected", "TV: connected", "The room code appears only here, and says what it’s for: Join at joulz.uk."],
    ["r2-tv-1-3-lost", "r4-tv-3-lost-party", "TV: lost, in a Party room", "Party paused, as on the phone. Level stacks, and the room code is gone."],
    ["r2-tv-1-3-lost", "r4-tv-4-lost-classic", "TV: lost, in a Classic room", "Its own words now. Before, every kind of room said the same."],
    ["r2-tv-1-4-phone", "r4-tv-5-phone", "Host’s phone: connecting", "“or type the TV code”, so no one types the room code."],
    ["r2-tv-1-6-phone-connected", "r4-tv-6-phone-connected", "Host’s phone: connected", "Only the TV in the picture has changed."],
    ["r2-tv-1-7-phone-lost", "r4-tv-7-phone-lost-party", "Host’s phone: lost, in a Party room", "The same words as the TV, line for line."],
    ["tv-d-1-classic-drop", "r4-tv-8-phone-lost-classic", "Every phone: lost, in a Classic room", "The same words as the TV. The round carries on."]]],
  name: ["The name after the first game", [
    ["r2-we-5-name-ascend", "r4-we-1-name-ascend", "After Ascend", "“Save” is now “Keep this name”."],
    ["r2-we-5-name-blockzone", "r4-we-1-name-blockzone", "After Blockzone", "The same change."],
    ["r2-we-6-typing", "r4-we-2-typing", "Typing a name", "The same button while typing."]]] };
const font = pathToFileURL(path.resolve("../../../../../public/fonts/archivo-var-latin.woff2"));
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }); const sizes = {};
await Promise.all(Object.entries(SHEETS).flatMap(([k, [t, rows]]) => [[390, 844], [375, 667]].map(async ([w, h]) => {
  const W = 4 * w + 200, f = `${out}/_final-${k}-${w}.html`, pg = await b.newPage({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1.5 });
  const pair = ([a, z, n, l]) => { const tv = fs.existsSync(path.join(dir, `${z}-1920x1080.webp`)), s = tv ? "1920x1080" : `${w}x${h}`; return `<div class="pr${tv ? " tv" : ""}"><h2>${n}</h2><p>${l}</p><div class="two">${[[a, "Before"], [z, "Now"]].map(([i, c]) => `<div class="${c === "Now" ? "now" : ""}"><b>${c}</b><img src="${url(`${i}-${s}.webp`)}"></div>`).join("")}</div></div>`; };
  fs.writeFileSync(f, `<!doctype html><meta charset=utf-8><style>@font-face{font-family:Archivo;src:url(${font});font-weight:100 900;font-stretch:62% 125%}*{box-sizing:border-box}body{margin:0;background:linear-gradient(170deg,#46557f,#212b45 30%,#1a2236);color:#eef2ff;font-family:Archivo;padding:44px}h1{margin:0 0 40px;font-size:50px;font-weight:900;font-stretch:116%;line-height:1.05}h1 span{font-size:24px;font-weight:600;font-stretch:100%;color:#d3ddf3;margin-left:16px}main{display:grid;grid-template-columns:1fr 1fr;gap:54px 64px}.pr h2{margin:0;font-size:27px;font-weight:800;font-stretch:112%;line-height:1.1}.pr p{margin:6px 0 16px;font-size:19px;line-height:1.3;color:#d3ddf3;min-height:25px}.two{display:grid;grid-template-columns:1fr 1fr;gap:16px}.two b{display:inline-block;font-size:18px;font-weight:800;color:#d3ddf3;margin-bottom:10px;padding:3px 0}.now b{background:#22e4ff;color:#0b1020;border-radius:7px;padding:3px 10px}img{display:block;width:100%;height:auto;border-radius:26px;box-shadow:0 0 0 2px #6a7cab}.now img{box-shadow:0 0 0 4px #22e4ff}.tv{grid-column:1/-1}.tv img{border-radius:12px}</style><h1>${t}<span>Final, ${w} × ${h}</span></h1><main>${rows.map(pair).join("")}</main>`);
  await pg.goto(pathToFileURL(f).href); const bad = await pg.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); return document.documentElement.scrollWidth > innerWidth; });
  sizes[`${k}-${w}`] = [W, await pg.evaluate(() => document.documentElement.scrollHeight)]; await pg.screenshot({ path: `${out}/r4-sheet-${k}-${w}x${h}.png`, fullPage: true }); fs.unlinkSync(f); if (bad) console.log("overflow", k, w); })));
await b.close(); console.log(JSON.stringify(sizes));
