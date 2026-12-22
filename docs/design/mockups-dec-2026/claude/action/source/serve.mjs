// Serves the mockup pages with Vite so they can import the repo's own code (src/lib/three/). A tool, never part of the app build.
//   node docs/design/mockups-dec-2026/claude/action/source/serve.mjs      (port 5300)
import { createServer } from "vite";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../../../../../", import.meta.url));
const server = await createServer({
  configFile: false, root, appType: "mpa",
  // Every page load reads the files afresh (there is no watcher).
  plugins: [{ name: "fresh", configureServer(s) { s.middlewares.use((q, _r, n) => { if (/\.html/.test(q.url)) s.moduleGraph.invalidateAll(); n(); }); } }],
  logLevel: "warn", cacheDir: tmpdir() + "/action-mockups-vite",
  resolve: { alias: { "@": root + "src" } },
  optimizeDeps: { noDiscovery: true, include: ["three", "three/examples/jsm/loaders/GLTFLoader.js", "three/examples/jsm/environments/RoomEnvironment.js", "three/examples/jsm/postprocessing/EffectComposer.js", "three/examples/jsm/postprocessing/RenderPass.js", "three/examples/jsm/postprocessing/UnrealBloomPass.js", "three/examples/jsm/postprocessing/OutputPass.js", "three/examples/jsm/postprocessing/ShaderPass.js", "three/examples/jsm/utils/BufferGeometryUtils.js"] },
  server: { port: Number(process.env.PORT ?? 5300), host: "127.0.0.1", strictPort: true, watch: null, hmr: false },
});
await server.listen();
console.log("ready");
