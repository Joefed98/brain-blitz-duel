/**
 * Motion audit (Dec 2026), section 4 (small touches), report only. Needs motion-env.ts running.
 * For every kind of tappable control on the main pages: press (pointer down), sample its computed look while held,
 * slide off and release (no click), and report what changed and when. With --desktop: hover and keyboard focus too.
 *   bun scripts/audit-dec-2026/motion-press.ts [--desktop] [--reduced]
 */
import { open, ORIGIN, settle, writeJson } from "./motion-lib";

const desktop = process.argv.includes("--desktop");
const reduced = process.argv.includes("--reduced");
const o = await open(desktop ? { w: 1440, h: 900, dpr: 1, reduced } : { reduced });
const PAGES = ["/", "/practice", "/tournaments", "/profile", "/practice?page=reaction", "/leaderboards", "/settings", "/challenges", "/daily", "/rooms"];
const SEL = 'button, [role="button"], [role="tab"], [role="switch"], [role="radio"], [role="checkbox"], [role="option"], a[href], summary';

type Look = Record<string, string>;
const out: Record<string, unknown>[] = [];
const kinds = new Map<string, number>();
for (const path of PAGES) {
  await o.page.goto(ORIGIN + path);
  await settle(o.page, 1500);
  const items: { i: number; kind: string; label: string; x: number; y: number }[] = await o.page.evaluate((sel) => {
    const els = Array.from(document.querySelectorAll(sel)) as HTMLElement[];
    return els
      .map((el, i) => {
        const r = el.getBoundingClientRect();
        const kind = [
          el.tagName.toLowerCase(),
          el.getAttribute("role") ?? "",
          el.dataset.jz ?? "",
          el.dataset.variant ?? "",
          (el.className && typeof el.className === "string" ? el.className.split(/\s+/).filter((c) => /^(jz-|hp-|gm-|ap-|cp-|lb-|st-|press|game-tile|th-)/.test(c)).slice(0, 2).join(".") : ""),
        ].join("|");
        return { i, kind, label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30), x: r.left + r.width / 2, y: r.top + r.height / 2, ok: r.width > 8 && r.height > 8 && r.top > 0 && r.bottom < innerHeight - 4 && !el.closest("[data-game-arena]") };
      })
      .filter((e) => e.ok);
  }, SEL);
  for (const it of items) {
    const key = it.kind;
    if ((kinds.get(key) ?? 0) >= 2) continue;
    kinds.set(key, (kinds.get(key) ?? 0) + 1);
    const look = (): Promise<Look> =>
      o.page.evaluate(([sel, i]) => {
        const el = document.querySelectorAll(sel as string)[i as number] as HTMLElement;
        if (!el) return {};
        const cs = getComputedStyle(el);
        const bf = getComputedStyle(el, "::before");
        return { transform: cs.transform, scale: cs.scale, translate: cs.translate, opacity: cs.opacity, filter: cs.filter, bg: cs.backgroundColor, bgImage: cs.backgroundImage.slice(0, 40), shadow: cs.boxShadow.slice(0, 50), color: cs.color, outline: `${cs.outlineStyle} ${cs.outlineWidth}`, beforeT: bf.transform, beforeTr: bf.translate, transition: `${cs.transitionProperty.slice(0, 60)} ${cs.transitionDuration.slice(0, 40)} ${cs.transitionTimingFunction.slice(0, 40)}` };
      }, [SEL, it.i]);
    try {
      await o.page.mouse.move(2, 2);
      await o.page.waitForTimeout(120);
      const rest = await look();
      const samples: { t: number; diff: Record<string, string> }[] = [];
      const t0 = Date.now();
      await o.page.mouse.move(it.x, it.y);
      if (desktop) {
        await o.page.waitForTimeout(250);
        const hv = await look();
        samples.push({ t: -1, diff: Object.fromEntries(Object.entries(hv).filter(([k, v]) => k !== "transition" && v !== rest[k])) });
      }
      await o.page.mouse.down();
      for (const t of [16, 50, 100, 200]) {
        await o.page.waitForTimeout(Math.max(0, t - (Date.now() - t0)));
        const l = await look();
        samples.push({ t, diff: Object.fromEntries(Object.entries(l).filter(([k, v]) => k !== "transition" && v !== rest[k])) });
      }
      await o.page.mouse.move(2, 2);
      await o.page.mouse.up();
      await o.page.waitForTimeout(250);
      const after = await look();
      let focus: Record<string, string> | undefined;
      if (desktop) {
        await o.page.evaluate(([sel, i]) => (document.querySelectorAll(sel as string)[i as number] as HTMLElement)?.blur(), [SEL, it.i]);
        await o.page.keyboard.press("Tab").catch(() => {});
        await o.page.evaluate(([sel, i]) => (document.querySelectorAll(sel as string)[i as number] as HTMLElement)?.focus({ focusVisible: true } as FocusOptions), [SEL, it.i]);
        await o.page.waitForTimeout(150);
        const f = await look();
        focus = Object.fromEntries(Object.entries(f).filter(([k, v]) => k !== "transition" && v !== rest[k]));
      }
      const r = { page: path, kind: key, label: it.label, transition: rest.transition, hover: desktop ? samples[0]?.diff : undefined, held: samples.filter((s) => s.t >= 0), back: Object.fromEntries(Object.entries(after).filter(([k, v]) => k !== "transition" && v !== rest[k])), focus };
      out.push(r);
      console.log(JSON.stringify(r).slice(0, 600));
    } catch (e) {
      console.log("ERR", key, String(e).slice(0, 120));
    }
  }
}
writeJson(`.shots/motion/press-${desktop ? "desktop" : "phone"}${reduced ? "-reduced" : ""}.json`, out);
await o.close();
