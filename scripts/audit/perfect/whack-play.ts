/** Drive the unchanged room proof through the actual lawn. Always run with
 * --stepped. --retired instead probes one press on a sinking gopher. */
import assert from "node:assert/strict";
import { live } from "./live";
import { arcadeClock } from "./arcade";
import { WHACK_RUN_TICKS, type WhackState } from "../../../src/lib/arcade/whack";
import { whackRoute } from "../../../src/lib/duel/whackDeal.server";
import { fairLayout } from "../../../src/lib/arcade/whackFair.renderer";

const keys = process.argv.includes("--keys");
const partial = process.argv.includes("--partial");
await live(
  "whack",
  async ({ page, full, desktop, shot }) => {
    assert.equal(full.type, "whack");
    assert(process.argv.includes("--stepped"));
    const board = page.locator("[data-bonk-fair] .puzzle-board").first();
    const box = await board.boundingBox();
    assert(box);
    const { go, read } = await arcadeClock<WhackState>(page);
    const { cols, rows, schedule } = await read();
    assert(cols && rows);
    const field = fairLayout(box.width, box.height, cols, rows);
    const press = async (h: number) => {
      const pt = field.holes[h]!;
      const x = box.x + pt.x,
        y = box.y + pt.y - field.s * 29;
      if (keys)
        await page.keyboard.press(
          ["12345", "qwert", "asdfg", "zxcvb", "67890", "yuiop"][Math.floor(h / cols)]![h % cols]!,
        );
      else if (desktop) await page.mouse.click(x, y);
      else await page.touchscreen.tap(x, y);
    };
    if (process.argv.includes("--retired")) {
      const i = schedule.from!.findIndex((t) => t > 0);
      const retirement = schedule.at[i]! + schedule.life[i]!;
      const at = await go(retirement);
      await shot("retired");
      await press(schedule.hole[i]!);
      await go(at + 2);
      const s = await read();
      console.log(
        "Retires",
        retirement,
        "pressed",
        at,
        "total",
        s.taps,
        "hits",
        s.hits,
        "empty",
        s.empty,
      );
      return;
    }
    if (process.argv.includes("--badge")) {
      const i = schedule.from!.findIndex((t) => !t);
      assert(i >= 0);
      await go(schedule.at[i]! + 14);
      await press(schedule.hole[i]!);
      await go(WHACK_RUN_TICKS);
      return;
    }
    if (process.argv.includes("--map")) {
      const i = schedule.from!.findIndex((t, k) => t >= schedule.at[k]! + 4);
      assert(i >= 0);
      const h = schedule.hole[i]!,
        flip = schedule.from![i]!;
      await go(6);
      await press(h); // Empty
      await go(flip - 2);
      await press(h); // Wrong now, right just after the flip
      await go(flip + 19);
      await press(h);
      await go(flip + 23);
      const s = await read();
      console.log("burrow", h, "hits wrong empty", s.hits, s.wrong, s.empty);
      assert.deepEqual([s.hits, s.wrong, s.empty], [1, 1, 1]);
      await go(WHACK_RUN_TICKS);
      return;
    }
    const route = whackRoute(full.seed, full.bonkLevel ?? null);
    let contacts = 0;
    for (const e of route.taps) {
      await go(e.t - 1);
      await press(e.a);
      contacts++;
      if (contacts === 1) {
        await go(e.t + 2);
        await shot("hit");
      }
      if (partial && contacts >= 12) break;
    }
    await go(Math.min(WHACK_RUN_TICKS - 1, route.taps[contacts - 1]!.t + 4));
    const s = await read();
    console.log(
      keys ? "keyboard" : desktop ? "mouse" : "touch",
      box,
      contacts,
      s.taps,
      s.hits,
      s.wrong,
      s.bombs,
      s.empty,
    );
    assert.equal(s.taps, contacts);
    assert.equal(s.hits, contacts);
    if (!partial) await go(WHACK_RUN_TICKS);
  },
  async ({ page, wait, shot }) => {
    const rows = await page
      .locator("[data-whack-reveal-map] > *")
      .evaluateAll((nodes) =>
        nodes.map((el) => [
          Number(el.getAttribute("data-hits")),
          Number(el.getAttribute("data-wrong")),
        ]),
      );
    console.log("reveal map", JSON.stringify(rows));
    await wait(2100);
    const geometry = await page
      .locator(
        rows.some((x) => x[1])
          ? "[data-whack-reveal-map] [data-wrong]"
          : "[data-whack-reveal-map] > *",
      )
      .first()
      .evaluate((el) => {
        const box = el.getBoundingClientRect();
        const scale = box.width / parseFloat(getComputedStyle(el).width);
        const px = (s: string) => Math.round(parseFloat(s) * scale * 10) / 10;
        return {
          width: box.width,
          height: box.height,
          points: px(getComputedStyle(el).fontSize),
          badge: el.hasAttribute("data-wrong")
            ? px(getComputedStyle(el, "::after").fontSize)
            : null,
        };
      });
    console.log("rendered px", geometry);
    await shot("settled");
  },
);
