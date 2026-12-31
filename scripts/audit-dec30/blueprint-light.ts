/** bun scripts/audit-dec30/blueprint-light.ts > src/lib/three/games/blueprintLight.data.ts */
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const entry = fileURLToPath(new URL("./blueprint-light.page.ts", import.meta.url));
const code = execFileSync("bun", ["build", entry, "--target=browser", "--define", "import.meta.env.DEV=false"], {
  encoding: "utf8",
  maxBuffer: 8 * 1024 * 1024,
});
const browser = await chromium.launch({
  executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium",
  args: ["--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
  const grey: number[] = await page.evaluate(async (source) => {
    const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
    return (await import(url)).default();
  }, code);
  if (grey.length !== 384) throw new Error("Expected six 8 by 8 faces");
  console.log("// Generated with bun scripts/audit-dec30/blueprint-light.ts using the studio room.");
  console.log("export const BLUEPRINT_GREY = [");
  for (let row = 0; row < 48; row++) {
    if (row > 0 && row % 8 === 0) console.log();
    console.log("  " + grey.slice(row * 8, row * 8 + 8).join(", ") + ",");
  }
  console.log("] as const;");
} finally {
  await browser.close();
}
