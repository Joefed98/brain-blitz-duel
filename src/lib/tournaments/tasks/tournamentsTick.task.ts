/**
 * Cron Trigger task (W4b): the tournaments' tick, every 5 minutes (tournamentsTick.server.ts). It runs inside the app's
 * own bundle (speed fix L1, src/lib/serverTask.ts): importing the tick here built a second copy of the puzzle generator
 * and its banks into the Worker.
 */
import { defineTask } from "nitro/task";

import { runInAppBundle } from "@/lib/serverTask";

export default defineTask({
  meta: { name: "tournaments:tick", description: "Starts, calls off, finishes and pays tournaments; sends reminders" },
  run: () => runInAppBundle("tournaments:tick"),
});
