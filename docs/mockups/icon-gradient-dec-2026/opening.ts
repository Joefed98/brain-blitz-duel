/**
 * The opening in each option's gold and ground, shot from the real app (dev server on 4173) with styles laid over the page;
 * no app file changes. Writes opening/<option>-full.webp and opening/<option>-land.webp.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";
import { ONBOARDING_KEY } from "../../../src/lib/onboarding";
import { OPTIONS } from "./build";

const GROUNDS = {
  black: "#04060C",
  navy: "linear-gradient(180deg,#04060C,#070B1A 35%,#142454)",
  slate:
    "radial-gradient(ellipse 100% 60% at 50% 0%,rgb(226 192 122/.07),transparent 78%),linear-gradient(180deg,#171D2B,#121825 88%)",
  electric: "radial-gradient(circle at 50% 50%,#103346,#0B2230 30%,#04060C 70%)",
};
const out = `${import.meta.dir}/opening`;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--disable-blink-features=AutomationControlled"],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await context.addInitScript((k) => {
  Object.defineProperty(navigator, "webdriver", { get: () => false });
  localStorage.setItem(k, "1");
}, ONBOARDING_KEY);
const page = await context.newPage();
await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
await page.waitForSelector("[data-launch][data-done]", { state: "attached", timeout: 60_000 });
await page.waitForTimeout(2500);
const shot = async (name: string) => {
  const img = await loadImage(await page.screenshot());
  const c = createCanvas(img.width, img.height);
  c.getContext("2d").drawImage(img, 0, 0);
  writeFileSync(`${out}/${name}.webp`, c.toBuffer("image/webp", 88));
};
for (const o of OPTIONS) {
  await page.evaluate(
    ({ ground, gold }) => {
      document.getElementById("option")?.remove();
      const s = document.createElement("style");
      s.id = "option";
      s.textContent =
        `.jz-launch-stage::before{background:${ground}!important}` +
        (gold
          ? ".jz-launch-metal-1{stop-color:#FFF9E6!important}.jz-launch-metal-2{stop-color:#E9BE64!important}.jz-launch-metal-3{stop-color:#A06A1E!important}.jz-launch-bolt-art[data-gold] .jz-launch-bolt-edge{fill:#7A4C12!important}"
          : "");
      document.head.append(s);
      const el = document.querySelector<HTMLElement>("[data-launch]")!;
      el.removeAttribute("data-done");
      el.removeAttribute("data-leaving");
      void el.offsetWidth;
      for (const a of el.getAnimations({ subtree: true })) {
        a.pause();
        a.currentTime = 700;
      }
    },
    { ground: GROUNDS[o.ground], gold: o.gold },
  );
  await shot(`${o.id}-full`);
  await page.evaluate(() => {
    const el = document.querySelector<HTMLElement>("[data-launch]")!;
    el.setAttribute("data-leaving", "");
    void el.offsetWidth;
    for (const a of el.getAnimations({ subtree: true }))
      if (a instanceof CSSTransition) {
        a.pause();
        // The landing: the bolt's move finished, its own fade not begun.
        a.currentTime = a.transitionProperty === "transform" ? 170 : 138;
      }
  });
  await shot(`${o.id}-land`);
}
await browser.close();
console.log("opening shot");
