/**
 * Sample Chromium's main thread CPU clock around a sequence of actions. This
 * leaves the browser clock alone. It excludes compositor, GPU and server
 * work, so compare it alongside elapsed frames and input response times.
 */
import type { CDPSession } from "playwright";

export async function startWork(cdp: CDPSession) {
  await cdp.send("Performance.enable", { timeDomain: "threadTicks" });
  const read = async () => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  };
  const start = await read();
  return async () => {
    const end = await read();
    await cdp.send("Performance.disable");
    const delta = (key: string) => {
      const value = end[key]! - start[key]!;
      if (!Number.isFinite(value)) throw Error("Missing Chromium metric " + key);
      return value;
    };
    const ms = (key: string) => Math.round(delta(key) * 1e5) / 100;
    return {
      elapsedMs: ms("Timestamp"),
      threadMs: ms("ThreadTime"),
      taskMs: ms("TaskDuration"),
      scriptMs: ms("ScriptDuration"),
      layoutMs: ms("LayoutDuration"),
      styleMs: ms("RecalcStyleDuration"),
      layouts: delta("LayoutCount"),
      styles: delta("RecalcStyleCount"),
    };
  };
}
