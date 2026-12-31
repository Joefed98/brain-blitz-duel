/** Use Enter, a near miss, mouse/touch, a broken row, a reversal, a complete round and its own answer panel. */
import { live } from "./live";
import { chainMatch } from "./chain";
import {
  chainBoardIndex,
  chainBlockOf,
  chainRules,
  chainTimeLimitMs,
  chainReverseStarts,
} from "../../../src/lib/duel/chain";
import type { ChainPuzzleData } from "../../../src/lib/duel/types";

await live(
  "chain",
  async ({ page, full, desktop, shot, wait }) => {
    const p = full as ChainPuzzleData;
    const block = chainBlockOf(p),
      total = chainRules(p).length;
    const rev = chainReverseStarts(p)[0];
    const partial = process.argv.includes("--partial");
    const before = process.argv.includes("--before");
    const clean = process.argv.includes("--clean");
    const pairs = process.argv.includes("--pairs");
    const multi = process.argv.includes("--multi");
    const spot = (node: number) => page.locator(".chain-spot").nth(node);
    const count = async () =>
      Number(
        await page
          .locator("[data-chain-count]")
          .getAttribute("data-chain-count", { timeout: 2000 }),
      );
    const advance = async (ms: number) => {
      await page.clock.fastForward(ms);
      await wait(20);
    };
    const point = async (node: number) => {
      const b = (await spot(node).boundingBox())!;
      return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
    };
    const click = async (x: number, y: number) =>
      desktop ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
    const press = async (node: number) => {
      const pt = await point(node);
      await click(pt.x, pt.y);
      await wait(22);
    };
    await advance(130);
    console.log("Opening", await count());
    if (desktop) {
      const n = spot(chainMatch(p, 0));
      await n.focus();
      await page.keyboard.press("Enter");
      await wait(38);
      console.log("Enter", await count());
      if (!before && (await count()) !== 1) throw Error("Enter lost");
    }
    if (process.argv.includes("--timeout")) {
      for (let i = 0; i < block + 2; i++) {
        await press(chainMatch(p, i));
        await advance(520);
      }
      await advance(6100);
      if ((await count()) !== block) throw Error("A timed-out row cost a completed one");
      await shot("stalled");
      await advance(chainTimeLimitMs(p) - 9500);
      await wait(1000);
      await shot("finish-loss");
      return;
    }
    const k = await count(),
      id = chainMatch(p, k),
      a = await point(id);
    const test = await page.evaluate(({ x, y, w }) => {
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const px = x + dx! * (w / 2 + 3),
          py = y + dy! * (w / 2 + 3);
        if (document.elementFromPoint(px, py)?.classList.contains("chain-field"))
          return { x: px, y: py };
      }
      return null;
    }, a);
    if (test) {
      await click(test.x, test.y);
      await wait(30);
      console.log("3 px wide", k, await count());
      if (!before && (await count()) !== k + 1) throw Error("Near miss lost");
    }
    await advance(340);
    let made = await count();
    if (!clean) {
      const used = new Set(Array.from({ length: made + 1 }, (_, i) => chainMatch(p, i)));
      const wrong = p.boards[0]!.findIndex((_, i) => !used.has(i));
      await press(wrong);
      console.log(
        "Break",
        await count(),
        "enabled",
        await page.locator(".chain-spot:enabled").count(),
      );
      await shot("break");
      await advance(356);
      if ((await count()) !== 0) throw Error("Break didn't reset");
      if (before && partial) return;
      if ((await page.locator(".chain-spot:enabled").count()) !== 20)
        throw Error("Restart still locked");
      if (multi) {
        await press(chainMatch(p, 0));
        await advance(7000);
        if ((await count()) !== 0) throw Error("No lapse");
      }
    }
    const cdp = await page.context().newCDPSession(page);
    const stroke = async (k: number, mode: "lift" | "cancel" | "last") => {
      const a = await point(chainMatch(p, k));
      const b = await point(chainMatch(p, mode === "last" ? k - 1 : k + 1));
      const spare = await point(
        p.boards[chainBoardIndex(k, p)]!.findIndex(
          (_, id) => id !== chainMatch(p, k) && id !== chainMatch(p, k + 1),
        ),
      );
      const action = async (
        type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
        x = 0,
        y = 0,
      ) => {
        if (desktop) {
          if (type === "touchEnd" || type === "touchCancel") return page.mouse.up();
          await page.mouse.move(x, y);
          if (type === "touchStart") await page.mouse.down();
        } else {
          await cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: type === "touchEnd" || type === "touchCancel" ? [] : [{ x, y }],
          });
        }
      };
      await action("touchStart", a.x, a.y);
      await advance(152);
      await action("touchMove", spare.x, spare.y);
      await advance(96);
      if ((await count()) !== k + 1) throw Error("A crossing added a link");
      await action("touchMove", b.x, b.y);
      await advance(155);
      if (k === block) await shot("lift");
      await action(mode === "cancel" ? "touchCancel" : "touchEnd");
      await wait(25);
      if ((await count()) !== k + (mode === "lift" ? 2 : 1))
        throw Error("Stroke " + k + " " + mode + " got " + (await count()));
    };
    while ((made = await count()) < total) {
      if (made === total - 1) await shot("last");
      if (made === rev || made === rev - 1 || made === block + 1) await shot("row-" + made);
      if (pairs && made + 1 < total && made % block === 0) {
        const mode = !desktop && made === block * 2 ? "cancel" : "lift";
        await stroke(made, mode);
        await advance(452);
        continue;
      }
      if (pairs && made === block - 1) {
        await stroke(made, "last");
        await advance(540);
        continue;
      }
      if (made === 1 && desktop) {
        await spot(chainMatch(p, made)).focus();
        await page.keyboard.press("Space");
        await wait(18);
      } else await press(chainMatch(p, made));
      if (made === total - 1) break;
      if ((await count()) !== made + 1)
        throw Error("Lost link " + (made + 1) + " board " + chainBoardIndex(made, p));
      if (partial && made >= (rev ?? block) + 1) return;
      await advance(made % block === block - 1 ? 710 : 435);
    }
    await wait(650);
    await shot("finish");
  },
  async ({ page, shot, wait }) => {
    if (!process.argv.includes("--multi")) return;
    const next = page.getByRole("button", { name: "Next break" });
    const prev = page.getByRole("button", { name: "Previous break" });
    const pair = page.locator("[data-chain-reveal-break]");
    if (!(await prev.isDisabled()) || !(await pair.getByText("You picked").count()))
      throw Error("Wrong charm missing");
    await next.click({ timeout: 3000 });
    await wait(100);
    if (!(await next.isDisabled()) || !(await pair.getByText("The ring ran out").count()))
      throw Error("Lapse missing");
    await shot("lapse");
    await prev.click({ timeout: 3000 });
    await wait(100);
    if (!(await prev.isDisabled()) || !(await pair.getByText("You picked").count()))
      throw Error("Return to first break failed");
    console.log("Break navigation passed");
  },
);
