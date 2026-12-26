/**
 * Cron Trigger task (26 Dec 2026): settles finished ranked matches nobody's phone came back for, every 5 minutes
 * (ratedSettle.server.ts). It runs inside the app's own bundle (src/lib/serverTask.ts), as the tournaments' tick does:
 * settling reaches the puzzle generator and its banks.
 */
import { defineTask } from "nitro/task";

import { runInAppBundle } from "@/lib/serverTask";

export default defineTask({
  meta: { name: "rated:settle", description: "Settles finished ranked matches nobody's phone came back for" },
  run: () => runInAppBundle("rated:settle"),
});
