/** The app's own dev harness, kept running: bun serve.ts <port file>. */
import { startSafeAreaServer } from "../../../../../scripts/safe-area-server";
const s = await startSafeAreaServer({ cacheDir: "/tmp/claude-0/s/520590926525/scratchpad/sheets/vcache", buildId: "live-match" });
await Bun.write(process.argv[2]!, s.origin);
setInterval(() => 0, 1e6);
