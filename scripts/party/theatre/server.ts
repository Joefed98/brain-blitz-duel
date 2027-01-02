/** Serves the party games' own page (page.tsx): the TV's picture and the phone's pad over a scripted match, no app and no live server. */
import { resolve } from "node:path";
import { harnessEdge } from "../../safe-area-server";

export async function startTheatre(cache = "party-theatre") {
  const { createServer } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    plugins: [
      {
        name: "party-theatre",
        configureServer(s) {
          s.middlewares.use(async (req, res, next) => {
            const url = req.url ?? "";
            if (!url.startsWith("/theatre.html")) return next();
            const html = await s.transformIndexHtml(url, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="root"></div><script type="module" src="/scripts/party/theatre/page.tsx"></script></body></html>`);
            res.setHeader("content-type", "text/html");
            res.end(html);
          });
        },
      },
      harnessEdge(),
      react(),
      tailwind(),
    ],
    resolve: { alias: { "@": resolve("src"), "node:async_hooks": resolve("scripts/moment-stage/async-hooks.ts") } },
    define: { __DUELZ_BUILD_ID__: JSON.stringify("party-theatre") },
    server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
    optimizeDeps: { entries: ["scripts/party/theatre/page.tsx"] },
    cacheDir: `node_modules/.vite-${cache}`,
  });
  await server.listen();
  const a = server.httpServer!.address();
  return { origin: `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}`, close: () => server.close() };
}
