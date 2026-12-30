/** Stepped local Practice: real keyboard, mouse and CDP touch, then the UI's actual log through gradeAnswer. */
import { live } from "./live";
import { paceRace } from "./sprint";
import {
  replaySprint,
  type SprintPuzzleData,
  type SprintInput,
} from "../../../src/lib/duel/sprint";
const flags = process.argv.slice(2);
const edge = flags.includes("--edge"),
  partial = flags.includes("--partial"),
  mouse = flags.includes("--mouse");
const hz = flags.includes("--120") ? 120 : 60;
const plant = flags.includes("--plant"),
  failure = flags.includes("--failure");

await live(
  "sprint",
  async ({ page, full, desktop, shot, wait }) => {
    const p = full as SprintPuzzleData;
    const box = (await page.locator(".sprint-pads").boundingBox())!;
    const session = await page.context().newCDPSession(page);
    const now = () =>
      page.evaluate(() =>
        Math.round(
          performance.now() -
            (window as typeof window & { __harness: { opened: number } }).__harness.opened,
        ),
      );
    const at = async (t: number) => {
      const diff = t - (await now());
      if (diff > 25) await page.clock.fastForward(diff - 20);
      if (diff > 0) await wait(diff > 25 ? 20 : diff);
    };
    const frame = async () => page.locator("[data-sprint-track]").getAttribute("aria-label");
    const spot = (k: string) => ({
      x: Math.round(box.x + box.width * (k === "R" ? 0.74 : 0.26)),
      y: Math.round(box.y + box.height * 0.69),
    });
    const gesture = async (k: "J" | "D", distance = 34) => {
      const start = spot("L"),
        dir = k === "J" ? -1 : 1;
      if (mouse) {
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
      } else
        await session.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [start],
        });
      const origin = await now();
      for (let n = 1; n <= Math.ceil((distance / 600) * hz); n++) {
        await at(origin + Math.round((n * 1000) / hz));
        const y = start.y + dir * Math.min(distance, Math.round((n * 600) / hz));
        if (mouse) await page.mouse.move(start.x, y);
        else
          await session.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: start.x, y }],
          });
      }
      if (mouse) await page.mouse.up();
      else await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const keys = { L: "f", R: "j", J: "Space", D: "s" };
    const arrows = { L: "ArrowLeft", R: "ArrowRight", J: "ArrowUp", D: "ArrowDown" };
    const press = async ({ k }: SprintInput, n: number) => {
      if (desktop && !mouse) return page.keyboard.press((n % 2 ? arrows : keys)[k]);
      if (k === "J" || k === "D") return gesture(k, flags.includes("--short") ? 17 : 34);
      const { x, y } = spot(k);
      if (mouse) await page.mouse.click(x, y);
      else await page.touchscreen.tap(x, y);
    };
    const plan = paceRace(p, 170);
    const j = plan.findIndex((o) => o.k === "J");
    if (edge) {
      let end = plan[j]!.t;
      const before = plan.slice(0, j);
      const legal = (t: number) =>
        replaySprint(p, [...before, { k: "J", t }], t + 20).outcomes.at(-1) === "jump";
      if (!legal(end)) throw Error("No jump at centre");
      while (legal(end + 1)) end++;
      plan[j]!.t = p.goMs + (Math.floor(((end - p.goMs) * hz) / 1000) * 1000) / hz;
      plan[j]!.t = Math.round(plan[j]!.t);
      if (failure) plan[j]!.t = end + 1;
      console.log("Last legal", end, "frame", plan[j]!.t, hz);
    }
    console.log("Opening", await now(), p.goMs, box);
    await at(p.goMs - 235);
    await shot("set");
    let n = 0;
    const planted = spot(plan[j - 1]!.k);
    for (const i of plan) {
      await at(i.t);
      if (n === j) await shot("stripe");
      if (i.k === "D") await shot("dip");
      if (n <= j || i.k === "D") console.log(n, i.k, i.t, await now(), await frame());
      if (plant && n === j - 1) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [planted],
        });
      } else if (plant && n === j) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: planted.x, y: planted.y - 23 }],
        });
        await wait(20);
        await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } else await press(i, n);
      if (n === j) {
        await at(i.t + 156);
        await shot("flight");
        console.log("Flight", await frame());
        await at(i.t + 275);
        await shot("landing");
        if (failure) {
          await at(i.t + 700);
          await shot("knocked");
          await at(25020);
          await wait(450);
          await shot("loss");
          return;
        }
        if (partial) {
          await at(i.t + 560);
          console.log(
            "Landed",
            await frame(),
            await page.locator("[data-sprint-hurdle]").first().getAttribute("data-state"),
          );
          if (
            (p.sprintRev ?? 0) >= 3 &&
            (await page.locator("[data-sprint-hurdle]").first().getAttribute("data-state")) !==
              "cleared"
          )
            throw Error("Last-frame jump failed");
          await shot("after-jump");
          return;
        }
      }
      n++;
    }
    await wait(940);
    await shot("finish");
    if (
      (await page.locator("[data-sprint-hurdle][data-state=cleared]").count()) !== p.hurdles.length
    )
      throw Error("Course did not clear");
  },
  async ({ page, shot, wait }) => {
    await wait(1550);
    const text = () => page.locator(".spl-jumps span").textContent();
    const first = await text();
    console.log("Jump review", first);
    if (failure) {
      if (!first?.includes("late")) throw Error("Late jump not explained");
    } else {
      if (!first?.includes("Clear at")) throw Error("Take-off distance missing");
      await page.getByRole("button", { name: "Next hurdle" }).click();
      if (!(await text())?.startsWith("Hurdle 2")) throw Error("No next hurdle");
      await shot("review-next");
      await page.getByRole("button", { name: "Previous hurdle" }).click();
      if (first !== (await text())) throw Error("Jump did not return");
    }
    await shot("settled");
  },
);
