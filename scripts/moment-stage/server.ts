/** Serves the moments' page (page.tsx) on its own: the app's CSS, tokens, cards and stage, no app shell. `stills`: the mockup's pictures of the live screens. */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export async function startStageServer(cache: string, mock: string | null) {
  const { createServer } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    plugins: [
      {
        name: "moment-stage",
        configureServer(s) {
          s.middlewares.use(async (req, res, next) => {
            const url = req.url ?? "";
            if (mock && url.startsWith("/stills/")) {
              const file = join(mock, url.split("?")[0]!);
              if (!existsSync(file)) return next();
              res.setHeader("content-type", file.endsWith(".json") ? "application/json" : "image/webp");
              return void res.end(readFileSync(file));
            }
            if (!url.startsWith("/stage.html")) return next();
            const html = await s.transformIndexHtml(url, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="root"></div><script type="module" src="/scripts/moment-stage/page.tsx"></script></body></html>`);
            res.setHeader("content-type", "text/html");
            res.end(html);
          });
        },
      },
      react(),
      tailwind(),
    ],
    resolve: { alias: { "@": resolve("src"), "node:async_hooks": resolve("scripts/moment-stage/async-hooks.ts") } },
    define: { __DUELZ_BUILD_ID__: JSON.stringify("moment-stage") },
    server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
    optimizeDeps: { entries: ["scripts/moment-stage/page.tsx"] },
    cacheDir: `node_modules/.vite-${cache}`,
  });
  await server.listen();
  const a = server.httpServer!.address();
  return { origin: `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}`, close: () => server.close() };
}
