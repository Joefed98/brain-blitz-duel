/** Every page, as a guest and as an account, top to bottom, at the small and the usual phone; then turned on its side. */
import { account, guest, sleep, type Hunt, type Pace, type Phone } from "./kit";

export const PAGES = ["/", "/practice", "/practice?page=wordsmith", "/practice?page=blockfall", "/daily", "/daily?kind=arcade", "/daily-archive", "/daily-board", "/challenges", "/challenge", "/rooms", "/rated", "/tournaments", "/tiers", "/leaderboards", "/profile", "/career", "/badges", "/card", "/customise", "/friends", "/squad", "/shop", "/settings", "/more", "/happening", "/account", "/terms", "/privacy", "/tournament-rules", "/tv", "/nowhere", "/duel/ZZZZ", "/c/zzzzzz", "/m/zzzzzz"];

async function tour(h: Hunt, p: Phone, pages = PAGES) {
  for (const path of pages) {
    await p.go(path);
    await p.page.waitForFunction(() => document.getElementById("app-styles") !== null && !document.querySelector(".jz-launch:not([data-done])"), undefined, { timeout: 15_000 }).catch(() => undefined);
    await sleep(1500);
    const text = await p.text();
    h.write({ who: p.who, page: path, now: p.page.url(), text: text.slice(0, 500) });
    await p.shot(path);
    // Down the page, as a thumb goes.
    for (let i = 0; i < 6; i++) {
      const more = await p.page.evaluate(() => {
        const s = [document.scrollingElement!, ...Array.from(document.querySelectorAll("*"))].find((e) => e.scrollHeight > e.clientHeight + 30 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY)));
        if (!s) return false;
        const before = s.scrollTop;
        s.scrollTop += innerHeight * 0.75;
        return s.scrollTop > before + 5;
      }).catch(() => false);
      if (!more) break;
      await sleep(500);
      await p.shot(`${path}-down-${i + 1}`);
    }
  }
}
const some = (k: number, n: number) => PAGES.filter((_, i) => i % n === k);
export const guestA = async (h: Hunt, pace: Pace) => tour(h, await guest(h, "guest", { pace, size: [375, 667] }), some(0, 2));
export const guestB = async (h: Hunt, pace: Pace) => tour(h, await guest(h, "guest", { pace, size: [375, 667] }), some(1, 2));
export const memberA = async (h: Hunt, pace: Pace) => tour(h, (await account(h, "member", { pace })).phone, some(0, 2));
export const memberB = async (h: Hunt, pace: Pace) => tour(h, (await account(h, "member", { pace })).phone, some(1, 2));
export const light = async (h: Hunt, pace: Pace) => tour(h, (await account(h, "light", { pace, size: [360, 740], storage: { "duelz-appearance:v1": "light" } })).phone);
export const sideways = async (h: Hunt, pace: Pace) => tour(h, (await account(h, "sideways", { pace, size: [844, 390] })).phone);
