/** Addresses opened cold on a slow phone: when the opening leaves, and when the page first says something. bun probe.ts <pace> <path>… */
import { Hunt, type Pace } from "./kit";
const [pace, ...paths] = process.argv.slice(2);
await Promise.all(paths.map(async (path) => {
  const h = new Hunt("probe", `/tmp/claude-0/s/232749162314/scratchpad/probe${path.replace(/\W/g, "-")}`);
  await h.open();
  const p = await h.phone("probe", { pace: pace as Pace });
  await p.context.addInitScript(() => {
    const w = window as any; w.__o = {};
    const tick = () => {
      const l = document.querySelector(".jz-launch");
      if (l && !w.__o.up) w.__o.up = Math.round(performance.now());
      if ((l?.hasAttribute("data-leaving") || l?.hasAttribute("data-done")) && !w.__o.left) w.__o.left = Math.round(performance.now());
      const t = [...document.querySelectorAll("body *")].some((e) => !e.closest(".jz-launch,script,style,noscript,template") && e.getBoundingClientRect().width > 8 && e.childElementCount === 0 && ((e.textContent ?? "").trim().length > 1 || /skel/i.test(e.className?.toString?.() ?? "")) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true } as any));
      if (t && !w.__o.words) { w.__o.words = Math.round(performance.now()); }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await p.go(path);
  await p.page.waitForFunction(() => (window as any).__o.words && (window as any).__o.left, undefined, { timeout: 40_000 }).catch(() => undefined);
  const o = await p.page.evaluate(() => (window as any).__o).catch(String);
  console.log(path.padEnd(16), JSON.stringify(o), "black for", o.words - o.left, "ms", h.faults.map((f) => f.kind + " " + f.what).join("; ").slice(0, 200));
  await h.close();
}));
process.exit(0);
