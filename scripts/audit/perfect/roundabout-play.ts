/**
 * Same wheel, slot words, controls, server checks and grade in the two builds.
 * Only the transport is local. Timings below exclude the network round trip.
 * bun scripts/audit/perfect/roundabout-play.ts --bundle=... --desktop
 */
import { strict as assert } from "node:assert";
import { splitPuzzle } from "../../../src/lib/duel/secrets";
import { checkRoundWord } from "../../../src/lib/duel/wordCheck.server";
import { withExposedWords } from "../../../src/lib/duel/wordPlay/roundabout";
import { lwSlotCells } from "../../../src/lib/duel/letterWheel";
import { startWork } from "./work";
import { live } from "./live";

type Attempt = { submitted: number; received: number; filled: number };
declare global {
  interface Window {
    wheelAttempts: Attempt[];
    localWheel: (data: Parameters<typeof checkRoundWord>[2]) => Promise<unknown>;
  }
}
let reviewed = false;
await live(
  "letterwheel",
  async ({ page, full, desktop, shot, wait }) => {
    if (full.type !== "letterwheel" || !full.words?.length) throw Error("Missing crossword");
    const { pub, priv } = splitPuzzle(full);
    const correct: string[] = [];
    await page.exposeFunction("localWheel", async (data: Parameters<typeof checkRoundWord>[2]) => {
      const result = await checkRoundWord(pub, async () => priv, data);
      if (result.valid) correct.push(result.word);
      return result;
    });
    await page.evaluate(() => {
      const harness = (
        window as unknown as {
          __harness: { call: (file: string, name: string, ...a: unknown[]) => unknown };
        }
      ).__harness;
      const call = harness.call;
      const attempts: Attempt[] = (window.wheelAttempts = []);
      harness.call = (file, name, ...args) => {
        if (name !== "practiceCheckWordFn") return call(file, name, ...args);
        return async ({ data }: { data: Parameters<Window["localWheel"]>[0] }) => {
          const row: Attempt = { submitted: performance.now(), received: 0, filled: 0 };
          attempts.push(row);
          const verdict = await window.localWheel(data);
          row.received = performance.now();
          return verdict;
        };
      };
      const counter = document.querySelector('[data-look="roundabout"] [role="status"]');
      if (!counter) throw Error("Missing crossword counter");
      const observer = new MutationObserver(() => {
        const row = attempts.at(-1);
        if (row?.received && !row.filled) row.filled = performance.now();
      });
      observer.observe(counter, { childList: true, subtree: true, characterData: true });
    });
    const cdp = await page.context().newCDPSession(page);
    await wait(750);
    const endIdle = await startWork(cdp);
    await wait(2100);
    const idle = await endIdle();
    const letters = [...full.letters];
    const root = page.locator('[data-game-stage] [data-look="roundabout"]');
    const grid = root.locator(".rb-board");
    const size = await grid.evaluate((el) => ({
      width: el.clientWidth,
      height: el.clientHeight,
      across: Number((el as HTMLElement).style.getPropertyValue("--cols")),
      radius: (el as HTMLElement).style.getPropertyValue("--puzzle-cell-radius"),
    }));
    assert.ok(size.width > 0 && size.height > 0 && size.across > 0);
    assert.equal(size.radius, ((size.width / size.across) * 0.155).toFixed(3) + "px");
    const tiles = await root.locator(".rb-disc").evaluateAll((discs) =>
      discs.map((d) => {
        const r = d.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }),
    );
    assert.equal(tiles.length, letters.length);
    const hit = (pt: { x: number; y: number }) =>
      desktop ? page.mouse.click(pt.x, pt.y) : page.touchscreen.tap(pt.x, pt.y);
    // One crossing cycles between both slots, then neither.
    const cells = full.slots.map((s) => lwSlotCells(s, full.cols));
    const crossing = cells.flat().find((c) => cells.filter((v) => v.includes(c)).length === 2);
    if (crossing !== undefined) {
      const key = grid.locator('[data-lw-cell="' + crossing + '"]');
      for (const slot of [...cells.filter((v) => v.includes(crossing)), []]) {
        await (desktop ? key.click() : key.tap());
        const picked = await grid
          .locator("[data-lw-picked]")
          .evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-lw-cell"))));
        assert.deepEqual(
          picked,
          [...slot].sort((a, b) => a - b),
        );
      }
    }
    await shot("wheel");
    const end = await startWork(cdp);
    const traced: string[] = [];
    const sent: string[] = [];
    for (const [i, word] of full.words.entries()) {
      if (withExposedWords(full.slots, full.cols, traced)[i]) continue;
      const path: number[] = [];
      for (const ch of word) {
        const index = letters.findIndex((l, j) => l === ch && !path.includes(j));
        assert(index >= 0);
        path.push(index);
      }
      if (desktop && sent.length % 2 === 0) {
        await page.keyboard.type(word.toLowerCase());
        await page.keyboard.press("Enter");
      } else if (desktop) {
        for (const [j, index] of path.entries()) {
          const pt = tiles[index]!;
          await page.mouse.move(pt.x, pt.y);
          if (!j) await page.mouse.down();
        }
        await page.mouse.up();
      } else {
        for (const idx of path) await hit(tiles[idx]!);
        await root.locator("[data-lw-submit]").tap();
      }
      traced[i] = word;
      sent.push(word);
      await page.waitForFunction(
        (n) => window.wheelAttempts.length === n && !!window.wheelAttempts.at(-1)?.filled,
        sent.length,
        { timeout: 3000 },
      );
      assert.deepEqual(correct, sent);
    }
    const work = await end();
    const responses = await page.evaluate(() =>
      window.wheelAttempts.map((r) => ({
        typedToFill: +(r.filled - r.submitted).toFixed(1),
        verdictToFill: +(r.filled - r.received).toFixed(1),
      })),
    );
    assert.equal(responses.length, sent.length);
    assert.ok(responses.every((r) => r.verdictToFill >= 0));
    console.log(JSON.stringify({ idle, work, responses, slots: full.words.length, size }));
  },
  async ({ page, full }) => {
    assert(full.type === "letterwheel");
    const total = full.slots.length;
    assert.equal(
      await page.locator('[data-wr-number="words"] .wr-num-value').innerText(),
      total + "/" + total,
    );
    reviewed = true;
  },
);
assert.ok(reviewed, "The answer should show all the slots from the solved board.");
