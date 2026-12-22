import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
// Serves one scene at a time; the built models come from $WORK/assets.
const here = fileURLToPath(new URL(".", import.meta.url));
const repo = fileURLToPath(new URL("../../../../../../../", import.meta.url));
const work = process.env.WORK;
if (!work) throw new Error("set WORK to the folder build.sh wrote to");
export default defineConfig({
  root: here,
  publicDir: work + "/assets",
  cacheDir: work + "/.vite",
  server: { port: 5300, host: "127.0.0.1", fs: { strict: false }, hmr: false },
  resolve: {
    alias: [
      { find: /^@\//, replacement: repo + "src/" },
      { find: /^three$/, replacement: repo + "node_modules/three/build/three.module.js" },
      {
        find: /^three\/examples\/jsm\//,
        replacement: repo + "node_modules/three/examples/jsm/",
      },
    ],
  },
  optimizeDeps: { noDiscovery: true, include: [] },
});
