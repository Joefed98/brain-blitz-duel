/** Cron Trigger task (L19, L21, L23): the daily ops watch, at 04:37 UTC (opsWatchTask.server.ts). */
import { defineTask } from "nitro/task";

import { runOpsWatchTask } from "./opsWatchTask.server";

export default defineTask({
  meta: { name: "ops:watch", description: "Ops: purge old rate-limit counters, report open reports and failing scheduled jobs" },
  run: () => runOpsWatchTask(),
});
