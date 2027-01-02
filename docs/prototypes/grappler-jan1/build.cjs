/**
 * Puts the prototype's parts into one page, grappler.html: node build.cjs. The font and sounds are copied out of public/ as they are, and the
 * Captain is the app's own drawing (src/lib/arcade/hero.renderer.ts), copied in by Bun: nothing in the app is changed or reads this.
 * bank.json (node measure.cjs bank 40) gives the courses, each with a proved best run.
 */
const fs = require("node:fs"), path = require("node:path"), { execFileSync } = require("node:child_process");
const here = (f) => path.join(__dirname, f), root = (f) => path.join(__dirname, "../../..", f);
const data = (f, type) => `data:${type};base64,${fs.readFileSync(root("public/" + f)).toString("base64")}`;
const sounds = Object.fromEntries(Object.entries({ catch: "swing.grapple", go: "swing.release", creak: "swing.vineCreak", land: "swing.land", splash: "swing.splash", whoosh: "swing.speedWhoosh", gate: "swing.gate", crash: "swing.crash", bird: "swing.pterodactyl", birdFar: "swing.dragonNear", win: "swing.finish.win", lost: "swing.finish.loss", kick: "ricochet.leap", bed: "swing.jungle" }).map(([k, f]) => [k, data(`sounds/${f}.mp3`, "audio/mpeg")]));
const hero = execFileSync("bun", ["build", root("src/lib/arcade/hero.renderer.ts"), "--target=browser", "--minify", "--format=esm"], { maxBuffer: 1e8 }).toString();
const names = ["captainRig", "drawCaptain", "CAPTAIN_CAPES"], list = /export\s*\{([^}]*)\}\s*;?\s*$/.exec(hero);
if (!list) throw new Error("no export list in the Captain's drawing");
const from = Object.fromEntries(list[1].split(",").map((q) => q.trim().split(/\s+as\s+/)).map(([a, b]) => [b || a, a]));
const captain = `const CaptainArt = (() => {${hero.slice(0, list.index)}\nreturn {${names.map((n) => `${n}:${from[n]}`).join(",")}};})();`;
const bank = JSON.parse(fs.readFileSync(here("bank.json"), "utf8")).filter((b) => b.best).map(({ all, ...b }) => b);
let page = fs.readFileSync(here("page.html"), "utf8");
const put = (mark, text) => { if (!page.includes(mark)) throw new Error(`no ${mark}`); page = page.replace(mark, () => text); };
put("/*FONT*/", data("fonts/archivo-var-latin.woff2", "font/woff2"));
put("/*HERO*/", captain.replace(/<\/script/gi, "<\\/script"));
put("/*SIM*/", fs.readFileSync(here("sim.cjs"), "utf8"));
put("/*CAMERA*/", fs.readFileSync(here("camera.cjs"), "utf8"));
put("/*DRAW*/", fs.readFileSync(here("draw.js"), "utf8"));
put("/*SOUNDS*/{}", JSON.stringify(sounds));
put("/*BANK*/[]", JSON.stringify(bank));
put("/*PAGE*/", fs.readFileSync(here("page.js"), "utf8"));
fs.writeFileSync(here("grappler.html"), page);
console.log(`grappler.html ${(page.length / 1024).toFixed(0)} KB, ${bank.length} courses`);
