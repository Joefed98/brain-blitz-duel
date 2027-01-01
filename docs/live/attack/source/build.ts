/** Builds ../index.html, whole and self-contained: bun docs/live/attack/source/build.ts */
const here = import.meta.dir, root = `${here}/../../../..`;
const b64 = async (path: string): Promise<string> => Buffer.from(await Bun.file(path).arrayBuffer()).toString("base64");
const out = await Bun.build({ entrypoints: [`${here}/page.ts`], target: "browser", format: "iife", minify: true });
if (!out.success) throw new Error(out.logs.join("\n"));
const faces = await Promise.all([0, 1, 2, 3, 4].map(async (i) => `data:image/webp;base64,${await b64(`${here}/faces/${i}.webp`)}`));
const js = (await out.outputs[0]!.text()).replaceAll("</script", "<\\/script"), css = await Bun.file(`${here}/page.css`).text();
await Bun.write(`${here}/../index.html`, `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no"><meta name="theme-color" content="#04060C"><title>Attack: three options to play</title><meta name="claude:search" content="A playable phone page for a falling-blocks game called Blockzone, comparing three ways a good player can send rows to an opponent: Throw, Trade and The bell. You choose an option, 2 or 5 players and how hard the rivals are, then play with touch or keys or watch it. Dark blue board with bright blocks.">
<style>@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${await b64(`${root}/public/fonts/archivo-var-latin.woff2`)}) format("woff2")}
${css}</style></head><body><div id="app"></div><script>const FACES=${JSON.stringify(faces)};
${js}</script></body></html>
`);
console.log(`index.html ${(Bun.file(`${here}/../index.html`).size / 1024).toFixed(0)} KB`);
