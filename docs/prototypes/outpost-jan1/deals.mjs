/* Writes deals.js: the deals the page plays, each one a deal on which the strongest made-up player has reached 200 (a real build
   would prove this before dealing). Kept with it: what the three players scored at their first try, [seed, beginner, good, master].
     node deals.mjs [deals a level=40] */
import { writeFileSync } from "node:fs";
import { runAll } from "./players.mjs";
const O = globalThis.OP, n = +(process.argv[2] || 40), out = {};
for (const l of Object.keys(O.LEVELS)) {
  const ok = []; let from = 40001, looked = 0;
  while (ok.length < n) {
    const seeds = Array.from({ length: 16 }, () => from++); let left = seeds; const first = new Map(), won = new Set();
    for (let t = 0; t < 4 && left.length; t++) { // up to four tries, and only for the deals not yet won
      const rows = await runAll(left.map((s) => [s, l, "master", { salt: t * 7777 }]));
      for (const q of rows) { if (!t) first.set(q.seed, q.total); if (q.total === 200) won.add(q.seed); }
      left = left.filter((s) => !won.has(s));
    }
    for (const s of seeds) if (ok.length < n) { looked++; if (won.has(s)) ok.push([s, first.get(s)]); }
  }
  const rest = await runAll(ok.flatMap(([s]) => [[s, l, "beginner"], [s, l, "good"]]));
  out[l] = ok.map(([s, m], i) => [s, rest[i * 2].total, rest[i * 2 + 1].total, m]); console.log(l, ok.length, "kept of", looked, "looked at");
}
writeFileSync(new URL("deals.js", import.meta.url), `/* Made by deals.mjs. Each deal: [seed, beginner, good player, master], scores at a first try. */\nwindow.DEALS = ${JSON.stringify(out)};\n`);
