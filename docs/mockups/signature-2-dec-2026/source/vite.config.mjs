// The gallery's own dev server (not the app's): serves the repo root so the pages can import the games' real sims and
// renderers from src/ through the @ alias. Started by capture.ts; never part of the app build.
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../../../", import.meta.url));
export default {
  root,
  configFile: false,
  logLevel: "warn",
  resolve: { alias: { "@": root + "src" } },
  server: { port: 5193, strictPort: true, hmr: false, fs: { strict: false } },
  cacheDir: root + "node_modules/.vite-signature-gallery",
  optimizeDeps: { entries: ["docs/mockups/signature-2-dec-2026/source/games/*.page.ts"], include: ["react", "react-dom", "react/jsx-runtime", "react-dom/client"] },
};
