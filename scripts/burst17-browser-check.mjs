// Standalone real stage, including the shared input recorder and React buttons.
// PLAYWRIGHT_CHROMIUM points at a local Chromium launcher.
import { build } from "esbuild";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { decodeBurstRun, replayBurstRun } from "../src/lib/duel/burst";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
const puzzle = { type: "burst", seed: 1453580015, burstRev: 17 };
const js = await build({
  stdin: {
    contents: `
import React from "react";
import {createRoot} from "react-dom/client";
import {burstPuzzle} from "./src/puzzles/burst";
window.drafts=[];
createRoot(document.getElementById('app')).render(<burstPuzzle.Stage puzzle={${JSON.stringify(puzzle)}} locked={false} onDraftAnswer={raw=>window.drafts.push(raw)} onSubmit={raw=>window.drafts.push(raw)}/>);
`,
    loader: "tsx",
    resolveDir: process.cwd(),
  },
  plugins: [
    {
      name: "offline",
      setup(build) {
        build.onResolve({ filter: /^@tanstack\/react-start/ }, (args) => ({
          path: args.path,
          namespace: "offline",
        }));
        build.onLoad({ filter: /.*/, namespace: "offline" }, () => ({
          contents:
            "const fn=()=>new Proxy(()=>{}, {get:()=>fn});export const getRequest=fn,createServerFn=fn,createMiddleware=fn;",
        }));
      },
    },
  ],
  bundle: true,
  write: false,
  format: "iife",
  tsconfig: "tsconfig.json",
  define: {
    "import.meta.env": "{}",
    "import.meta.env.DEV": "false",
    "import.meta.env.PROD": "true",
    "process.env.NODE_ENV": '"production"',
  },
});
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM });
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: touch });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e);
      console.error(e.message);
    });
    await page.setContent(
      '<style>body{margin:0}#app,[data-stage-column]{display:flex;flex-direction:column;width:390px;height:800px} [data-game-controls]{display:grid;grid-template-columns:1fr 1fr;margin-top:-44px;z-index:2}button{height:44px} [data-play-area]{position:relative;flex:1} canvas.puzzle-board{width:390px;height:700px;display:block}</style><div id="app"></div>',
    );
    await page.addScriptTag({ content: js.outputFiles[0].text });
    const left = page.getByRole("button", { name: "Move left" }),
      right = page.getByRole("button", { name: "Move right" });
    const pos = async (el) => {
      await el.waitFor({ timeout: 8000 });
      const b = await el.boundingBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    const l = await pos(left),
      r = await pos(right),
      f = await pos(page.locator("canvas.puzzle-board"));
    const wait = () => page.waitForTimeout(130);
    await wait();
    if (touch) {
      const client = await page.context().newCDPSession(page);
      const gesture = async (type, points) => {
        await client.send("Input.dispatchTouchEvent", { type, touchPoints: points });
        await wait();
      };
      const a = { ...l, id: 1 },
        b = { ...r, id: 2 },
        c = { ...f, id: 3 };
      await gesture("touchStart", [a]);
      await gesture("touchStart", [a, b]);
      await gesture("touchStart", [a, b, c]);
      await gesture("touchEnd", [c]);
      await gesture("touchEnd", [b]);
      await gesture("touchCancel", []);
    } else {
      await page.keyboard.down("ArrowLeft");
      await wait();
      await page.mouse.move(r.x, r.y);
      await page.mouse.down();
      await wait();
      await page.keyboard.down("Space");
      await page.keyboard.down("Space");
      await wait();
      await page.keyboard.up("Space");
      await page.mouse.up();
      await wait();
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      await wait();
      await page.keyboard.up("ArrowLeft");
    }
    await page.waitForTimeout(700);
    assert.deepEqual(errors, []);
    const drafts = await page.evaluate(() => window.drafts);
    assert(drafts.length);
    for (const raw of drafts) {
      const result = replayBurstRun(puzzle.seed, raw, 17);
      const grade = gradeAnswer(puzzle, raw, 0);
      assert(!result.flagged && grade.extra.flagged === false && grade.score === result.score);
    }
    const events = decodeBurstRun(drafts.at(-1)).events;
    console.log(
      touch ? "touch" : "mixed",
      drafts.length,
      events.map((e) => [e.t, e.k, e.a, e.b]),
    );
    assert.deepEqual(
      events.map((e) =>
        e.k === 0 ? "fire" : e.a === 0 ? "left" : e.a === 390 ? "right" : "release",
      ),
      ["left", "right", "fire", "left", "release"],
    );
    await page.close();
  }
} finally {
  await browser.close();
}
