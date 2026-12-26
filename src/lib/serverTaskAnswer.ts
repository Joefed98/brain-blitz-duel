/**
 * The app bundle's side of a Cron Trigger task handed over by its nitro task (speed fix L1, src/lib/serverTask.ts),
 * called from src/server.ts. Kept apart from serverTask.ts, which the task files import: anything this file imports
 * would be built into the tasks' own chunks again.
 */
import type { ServerTaskName } from "./serverTask";

/** The app bundle's side: runs a task call (src/server.ts). */
export async function answerServerTask(name: ServerTaskName): Promise<Response> {
  switch (name) {
    case "tournaments:tick": {
      const { runTournamentsTickTask } = await import("./tournaments/tasks/tournamentsTick.server");
      return Response.json(await runTournamentsTickTask());
    }
    case "rated:settle": {
      const { runRatedSettleTask } = await import("./rated/tasks/ratedSettle.server");
      return Response.json(await runRatedSettleTask());
    }
  }
}
