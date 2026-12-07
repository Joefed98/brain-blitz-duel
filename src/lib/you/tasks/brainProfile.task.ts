/** Cron Trigger task (stage 10 PR 10.6): the brain profile's hourly median snapshot (the same as pg_cron's job). */
import { defineTask } from "nitro/task";

import { runBrainProfileTask } from "./brainProfileTask.server";

export default defineTask({
  meta: { name: "you:brain-profile", description: "You: refresh the brain profile's UK medians" },
  run: () => runBrainProfileTask(),
});
