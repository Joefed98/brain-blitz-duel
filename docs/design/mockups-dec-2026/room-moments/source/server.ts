/** The Vite server the moments are drawn from: the app's own CSS, tokens and card components, no app code changed. */
import { resolve } from "node:path";
export async function startMomentServer(cacheDir: string, port = 0) {
  const { createServer } = await import("vite");
  const react = (await import("@vitejs/plugin-react")).default;
  const tailwind = (await import("@tailwindcss/vite")).default;
  const dir = "/docs/design/mockups-dec-2026/room-moments/source";
  const server = await createServer({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    plugins: [
      {
        name: "moments",
        configureServer(s) {
          s.middlewares.use(async (req, res, next) => {
            const page = /^\/(scene|captain)\.html/.exec(req.url ?? "")?.[1];
            if (!page) return next();
            const html = await s.transformIndexHtml(
              req.url!,
              `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div><script type="module" src="${dir}/${page}.tsx"></script></body></html>`,
            );
            res.setHeader("content-type", "text/html");
            res.end(html);
          });
        },
      },
      react(),
      tailwind(),
    ],
    resolve: { alias: { "@": resolve("src") } },
    define: { __DUELZ_BUILD_ID__: JSON.stringify("moments") },
    server: { host: "127.0.0.1", port, hmr: false },
    optimizeDeps: { entries: [`${dir.slice(1)}/scene.tsx`, `${dir.slice(1)}/captain.tsx`] },
    cacheDir,
  });
  await server.listen();
  const a = server.httpServer!.address();
  return {
    origin: `http://127.0.0.1:${typeof a === "object" && a ? a.port : 0}`,
    close: () => server.close(),
  };
}
