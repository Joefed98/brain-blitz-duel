import { live } from "./live";
import { tcAnswers, trueColoursRule } from "../../../src/lib/duel/trueColours";
await live("truecolours", async ({ page, full, desktop, shot, wait }) => {
  if (full.type !== "truecolours") throw Error();
  const n = trueColoursRule(full).n;
  const total = process.argv.includes("--partial") ? 4 : full.cards.length;
  for (let i = 0; i < total; i++) {
    const card = page.locator(`[data-tc-card="${i}"][data-tc-face="up"]`);
    for (let n = 0; n < 25 && !(await card.isVisible()); n++) await wait(50);
    if (!(await card.isVisible())) throw Error(`No face ${i}`);
    const answer = tcAnswers(full.cards[i]!.items, n).set[0]!;
    const miss = i === 1 || (process.argv.includes("--lose") && i >= 5 && i <= 7);
    const pick = miss ? (answer + 1) % n : answer;
    const target = page.locator(`[data-tc-token="${pick}"]`);
    await wait(325);
    if (desktop && i % 3 === 0) await page.keyboard.press(String(pick + 1));
    else if (desktop && i % 3 === 1) {
      await target.focus();
      await page.keyboard.press("Enter");
    } else if (desktop) await target.click();
    else {
      const box = (await target.boundingBox())!;
      await page.touchscreen.tap(box.x + (i % 2 ? box.width / 2 : 4), box.y + box.height / 2);
    }
    if (i === 1) {
      await wait(80);
      console.log("Rule after miss", await page.locator(".tcl-play svg text").first().textContent({ timeout: 450 }));
      await shot("miss");
    }
  }
  if (total === full.cards.length) {
    await wait(950);
    await shot("finish");
  }
});
