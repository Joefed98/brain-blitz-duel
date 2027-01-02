/**
 * Puts the prototype's parts into one page, flail.html: node build.cjs. Pictures, font and sounds are copied out of public/ as they are.
 * players.json (node players.cjs save) gives the computer players' middle scores shown on the result.
 */
const fs = require("node:fs"), path = require("node:path");
const here = (f) => path.join(__dirname, f), pub = (f) => path.join(__dirname, "../../../public", f);
const data = (f, type) => `data:${type};base64,${fs.readFileSync(pub(f)).toString("base64")}`;
const art = Object.fromEntries(["kit", "boss", "fire", "sky"].map((k) => [k, data(`retro/flail/${k}.webp`, "image/webp")]));
const sounds = Object.fromEntries(Object.entries({ whirr: "orbit.thrust", hit: "arc_retro_hit", clang: "arc_clank", blast: "arc_retro_explode", catch: "arc_latch", crash: "arc_crash", hurt: "arc_lose_life", cut: "skyline.goldChime", wave: "arc_retro_note", win: "podium_fanfare", lost: "moment.stage.fail", throw: "arrow.whoosh", call: "arc_retro_pickup" }).map(([k, f]) => [k, data(`sounds/${f}.mp3`, "audio/mpeg")]));
const rows = JSON.parse(fs.readFileSync(here("players.json"), "utf8"));
const others = Object.fromEntries(Object.entries(rows.levels).map(([l, t]) => [l, Object.fromEntries(Object.entries(t).map(([n, r]) => [n, r.score]))]));
let page = fs.readFileSync(here("page.html"), "utf8");
const put = (mark, text) => { if (!page.includes(mark)) throw new Error(`no ${mark}`); page = page.replace(mark, () => text); };
put("/*FONT*/", data("fonts/archivo-var-latin.woff2", "font/woff2"));
put("/*SIM*/", fs.readFileSync(here("sim.cjs"), "utf8"));
put("/*DRAW*/", fs.readFileSync(here("draw.js"), "utf8"));
put("/*ART*/{}", JSON.stringify(art));
put("/*SOUNDS*/{}", JSON.stringify(sounds));
put("/*OTHERS*/{}", JSON.stringify(others));
put("/*PAGE*/", fs.readFileSync(here("page.js"), "utf8"));
fs.writeFileSync(here("flail.html"), page);
console.log(`flail.html ${(page.length / 1024).toFixed(0)} KB`);
