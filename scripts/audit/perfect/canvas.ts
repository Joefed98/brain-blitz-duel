/** Small isolated renderer harness. Both pictures use a real Chromium canvas.
 * Keep timed batches separate from pixel comparisons. */
import { chromium, type Page } from "playwright";
import { readFileSync } from "node:fs";

export async function withCanvas(
  entries: string[],
  run: (page: Page) => Promise<void>,
  publicFiles: string[] = [],
) {
  const built = await Bun.build({
    entrypoints: entries.map((name) => "src/lib/" + name + ".ts"),
    target: "browser",
    splitting: true,
    tsconfig: "tsconfig.json",
    define: { "import.meta.env.DEV": "false", "process.env.NODE_ENV": '"production"' },
  });
  if (!built.success) throw Error(built.logs.join("\n"));
  const modules = new Map(built.outputs.map((file) => [file.path.split("/").at(-1), file]));
  const local = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(req) {
      const path = new URL(req.url).pathname;
      if (path === "/")
        return new Response("<canvas></canvas>", { headers: { "content-type": "text/html" } });
      if (publicFiles.includes(path)) return new Response(readFileSync("public" + path));
      const mod = modules.get(path.slice(1));
      return mod
        ? new Response(mod, { headers: { "content-type": "application/javascript" } })
        : new Response(null, { status: 404 });
    },
  });
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/usr/bin/chromium",
  });
  try {
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:" + local.port);
    await run(page);
  } finally {
    await browser.close();
    local.stop(true);
  }
}
