/**
 * Pictures of a game's own signed 3D figures for its flat view (looks build, December 2026; a tool, not a check). The flat
 * view is what a phone without the 3D view shows, so its people are the same people: each is posed and lit by the game's
 * own 3D code, drawn alone on nothing by scripts/shots/flat-cuts/<game>.ts, cut to its edges and packed into one sheet.
 *
 *   bun scripts/shots/flat-cuts.ts <game>
 *
 *   bun scripts/shots/flat-cuts.ts downhill --cast    (his cuts alone, once for each of the cast in his place: colours only)
 *
 * Writes public/3d/<game>/flat.webp and src/lib/arcade/<game>Flat.data.ts (each cut's place in the sheet, where its anchor
 * is, and how many sheet px it has to a metre). A game whose places differ gets a sheet for each (PARTS), so a phone loads
 * only the one it plays; Downhill's three are the skier, what stands beside the course, and the sky.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { startHarnessServer } from "./downhill-harness-server";

/** What a game's page hands back (scripts/shots/flat-cuts/kit.ts). */
interface Sheet {
  webp: string;
  cuts: Record<string, number[]>;
  w: number;
  h: number;
  extra: Record<string, { note: string; value: Record<string, number[]> }>;
}
const game = process.argv[2]!;
const PARTS: Record<string, readonly string[]> = { racing: ["park", "harbour", "ridge"], downhill: ["skier", "land", "sky"] };
const parts = PARTS[game] ?? [""];
const cast = process.argv.includes("--cast");
const { server, origin } = await startHarnessServer({ name: `cuts-${game}`, entry: `scripts/shots/flat-cuts/${game}.ts` });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
async function sheet(part: string, who: string | null = null, his: Record<string, readonly number[]> | null = null): Promise<Sheet> {
  const page = await browser.newPage();
  // A page that cannot start fails here at once, not at the wait below.
  const broken = new Promise<never>((_, no) => page.on("pageerror", (e) => no(e)));
  page.on("console", (m) => m.type() === "log" && console.log(m.text()));
  await page.addInitScript(([p, w, h]) => void Object.assign(window, { __DUELZ_3D_FULL__: true, __PART: p, __CAST: w, __HIS: h }), [part, who, his] as const);
  await page.goto(`${origin}/cuts-${game}.html`);
  await Promise.race([page.waitForFunction(() => "__sheet" in window, null, { timeout: 100_000 }), broken]);
  const s = (await page.evaluate(() => (window as unknown as { __sheet: Sheet }).__sheet)) as Sheet;
  await page.close();
  return s;
}
const table = (v: Record<string, number[]>, pad: string) => Object.entries(v).map(([n, a]) => `${pad}${n}: [${a.join(", ")}],`).join("\n");
/** The cast in the figure's place: the same cuts in the same places, so only a sheet of colours each (src/lib/arcade/cast). */
async function castSheets(): Promise<void> {
  const { CHARACTER_IDS } = await import("../../src/lib/arcade/cast/cast");
  const flat = ((await import(`../../src/lib/arcade/${game}Flat.data.ts`)) as Record<string, Record<string, Record<string, readonly number[]>>>)[`${game.toUpperCase()}_FLAT`]!;
  const rows: string[] = [];
  for (const who of CHARACTER_IDS) {
    const s = await sheet(parts[0]!, who, flat[parts[0]!]), bytes = Buffer.from(s.webp.split(",")[1]!, "base64");
    if (JSON.stringify(s.cuts) !== JSON.stringify(flat[parts[0]!])) throw new Error(`${who}: his cuts are not where the Captain's are`);
    writeFileSync(`public/captain/cast/${who}/${game}.webp`, bytes);
    rows.push(`    ${who}: "/captain/cast/${who}/${game}.webp?v=${Bun.hash(bytes).toString(16).slice(0, 8)}",`);
    console.log(`${who}: ${bytes.length} bytes`);
  }
  writeFileSync("src/lib/arcade/cast/castSheets.data.ts", `/** Built by scripts/shots/flat-cuts.ts ${game} --cast: a flat view's cuts with each of the cast in the Captain's place. */\nexport const CAST_SHEETS = {\n  ${game}: {\n${rows.join("\n")}\n  },\n} as const;\n`);
}
try {
  if (cast) {
    await castSheets();
    process.exit(0);
  }
  const name = `${game.toUpperCase()}_FLAT`, urls: Record<string, string> = {}, cuts: Record<string, string> = {};
  let extra = "";
  for (const part of parts) {
    const s = await sheet(part), bytes = Buffer.from(s.webp.split(",")[1]!, "base64"), file = part ? `flat-${part}` : "flat";
    writeFileSync(`public/3d/${game}/${file}.webp`, bytes);
    urls[part] = `"/3d/${game}/${file}.webp?v=${Bun.hash(bytes).toString(16).slice(0, 10)}"`;
    cuts[part] = table(s.cuts, part ? "    " : "  ");
    extra = Object.entries(s.extra).map(([k, e]) => `/** ${e.note} */\nexport const ${k} = {\n${table(e.value, "  ")}\n} as const satisfies Record<string, readonly number[]>;\n`).join("");
    console.log(`${part || game}: ${Object.keys(s.cuts).length} cuts, ${s.w} x ${s.h}, ${bytes.length} bytes`);
  }
  const one = parts[0] === "";
  writeFileSync(
    `src/lib/arcade/${game}Flat.data.ts`,
    `/** Built by scripts/shots/flat-cuts.ts ${game}: the flat view's pictures of the 3D figures. [x, y, w, h, anchor x, anchor y, sheet px a metre]. */\n` +
      (one
        ? `export const ${name}_URL = ${urls[""]};\nexport const ${name} = {\n${cuts[""]}\n} as const satisfies Record<string, readonly number[]>;\n${extra}`
        : `export const ${name}_URL = { ${parts.map((p) => `${p}: ${urls[p]}`).join(", ")} } as const;\nexport const ${name} = {\n${parts.map((p) => `  ${p}: {\n${cuts[p]}\n  },`).join("\n")}\n} as const satisfies Record<string, Record<string, readonly number[]>>;\n${extra}`),
  );
} finally {
  await browser.close();
  await server.close();
}
