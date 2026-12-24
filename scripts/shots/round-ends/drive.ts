/**
 * Plays a live arcade round on from wherever it is, for a mid-play picture of a deal only the page knows (a level's deal).
 * The rest of the run is worked out from the state the stage shows (a DEV hook), handed over as the audit input log, and the
 * picture is held still at the tick the run stops on. It starts five seconds on: the page plays while it is worked out,
 * and an input behind its tick is never applied.
 */
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import type { DriverCtx } from "../driver";

export async function driveOn<S extends { tick: number }>({ page }: DriverCtx, hook: string, idle: (s: S) => S, run: (s: S) => { events: ArcadeInputEvent[]; tick: number }): Promise<void> {
  const live = () => page.evaluate((k) => ((window as unknown as Record<string, unknown>)[k] as never) ?? null, hook) as Promise<S | null>;
  let from = await live();
  for (let i = 0; i < 400 && !from; i++) {
    await page.waitForTimeout(40);
    from = await live();
  }
  if (!from) throw new Error("the round never started");
  for (let i = 0; i < 300; i++) from = idle(from);
  const plan = run(from);
  await page.evaluate((log) => void ((window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: log }), plan.events);
  await page.evaluate(
    ([k, tick]) =>
      new Promise<void>((done) => {
        const raf = window.requestAnimationFrame.bind(window);
        const look = () => {
          if (((window as unknown as Record<string, { tick: number } | undefined>)[k]?.tick ?? 0) < tick) return void raf(look);
          window.requestAnimationFrame = () => 0;
          done();
        };
        raf(look);
      }),
    [hook, plan.tick] as const,
  );
}
