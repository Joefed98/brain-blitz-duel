/** The app's own dev harness, kept running: bun serve.ts <port file>. */
import { startSafeAreaServer } from "../../../../../scripts/safe-area-server";
const s = await startSafeAreaServer({ cacheDir: "node_modules/.vite-competitive", buildId: "competitive" });
await Bun.write(process.argv[2]!, s.origin);
setInterval(() => 0, 1e6);
