/**
 * Journeys audit (Dec 2026), report only (section 4): every route opened directly by a fresh guest, reloaded, then
 * the browser's Back and (separately) the app's own Back, on the LOCAL harness. Not a check.
 *   bun scripts/audit-dec-2026/journeys-routes.ts [--account=<storageState.json>] [--sizes=390,1440]
 */
import { open, closeBrowser, PHONE, DESKTOP, writeJson } from "./journeys-lib";

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const state = arg("account");
const tag = arg("tag") ?? (state ? "account" : "guest");
const devs = (arg("sizes") ?? "390").split(",").map((s) => (s === "1440" ? DESKTOP : PHONE));
const ROUTES = [
  "/", "/practice", "/practice?page=reaction", "/practice?game=reaction", "/daily", "/daily?kind=arcade", "/daily-board",
  "/daily-archive", "/tournaments", "/tournament?id=x", "/tournament-rules?kind=arena", "/leaderboards", "/profile",
  "/customise", "/card", "/badges", "/friends", "/challenges", "/challenge", "/challenge?code=ZZZZZZ", "/c/ZZZZZZ",
  "/rooms", "/duel/ZZZZ", "/settings", "/account", "/shop", "/rated", "/tiers", "/terms", "/tv", "/more", "/play",
  "/replay-lab", "/dev-design", "/nope",
];
const TERMS = "localStorage.setItem('duelz-terms:v1', JSON.stringify({agreedAt: new Date().toISOString(), version: 1}))";
const rows: Record<string, unknown>[] = [];
for (const dev of devs) {
  for (const path of ROUTES) {
    const row: Record<string, unknown> = { path, size: dev.name, tag };
    const summary = async (j: Awaited<ReturnType<typeof open>>) => {
      const a = await j.audit(path);
      const text = (await j.visible()).replace(/\n/g, " / ");
      return { url: a.url, head: a.headings.slice(0, 3).join(" | ") || text.slice(0, 80), notes: a.notes.map((x) => `${x.kind}: ${x.text}`).filter((x) => !/404 \(Not Found\)|status of 404/.test(x) || path !== "/nope") };
    };
    // 1. Direct open, then reload.
    {
      const j = await open(dev, { storageState: state, init: TERMS });
      await j.go(path);
      await j.wait(1200);
      row.direct = await summary(j);
      await j.shot(`s4-${tag}-${dev.name}-${path.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home"}`, { keep: false });
      await j.page.reload({ waitUntil: "domcontentloaded" }).catch(() => {});
      await j.page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {});
      await j.wait(1500);
      row.reload = await summary(j);
      await j.page.goBack({ timeout: 8000 }).catch(() => {});
      await j.wait(1500);
      row.browserBack = { url: j.page.url() };
      await j.ctx.close();
    }
    // 2. Direct open, then the app's own Back (the first visible control named Back…, or a back arrow).
    {
      const j = await open(dev, { storageState: state, init: TERMS });
      await j.go(path);
      await j.wait(1200);
      const back = j.page.getByRole("button", { name: /^(back|‹|←)/i }).or(j.page.getByRole("link", { name: /^back/i })).first();
      if (await back.isVisible().catch(() => false)) {
        const label = ((await back.getAttribute("aria-label")) ?? (await back.innerText())).trim();
        await back.click({ timeout: 4000 }).catch(() => {});
        await j.wait(1800);
        row.appBack = { label, url: j.page.url().replace(/^https?:\/\/[^/]+/, "") };
      } else row.appBack = { label: "(none)", url: "" };
      await j.ctx.close();
    }
    rows.push(row);
    const d = row.direct as { url: string; head: string; notes: string[] };
    const r = row.reload as { url: string; head: string; notes: string[] };
    console.log(`${dev.name} ${path}\n  direct → ${d.url} :: ${d.head}${d.notes.length ? `\n    ! ${d.notes.join("\n    ! ")}` : ""}\n  reload → ${r.url} :: ${r.head}${r.notes.length ? `\n    ! ${r.notes.join("\n    ! ")}` : ""}\n  browser back → ${(row.browserBack as { url: string }).url}\n  app back [${(row.appBack as { label: string }).label}] → ${(row.appBack as { url: string }).url}`);
  }
}
writeJson(`routes-${tag}`, rows);
await closeBrowser();
