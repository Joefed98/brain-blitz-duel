/**
 * Drive a Practice round in the built app. Substitute only the local deal and the
 * network. Grade the UI's actual answer with the server entry point, then let the
 * stage use that verdict for its own finish, performance box and reveal.
 */
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { serveHarness, ensureHarness } from "../../harness-bundle";
import { gradeAnswer } from "../../../src/lib/duel/gradeAnswer.server";
import type { PuzzleData, PuzzleType } from "../../../src/lib/duel/types";
import type { Level } from "../../../src/lib/levels/levels";
import { openPractice, play, sampleFrame } from "./opening";

type LocalPractice = Window &
  typeof globalThis & {
    __harness: {
      opened: boolean;
      call: (file: string, name: string, ...args: unknown[]) => unknown;
    };
    localGrade: (answer: string, left: number) => Promise<unknown>;
  };
export type Round = {
  page: Page;
  full: PuzzleData;
  desktop: boolean;
  level: Level;
  wait: (ms: number) => Promise<void>;
  shot: (name: string) => Promise<void>;
};
export async function live(
  game: PuzzleType,
  drive: (round: Round) => Promise<void>,
  review?: (round: Round) => Promise<void>,
) {
  const args = process.argv.slice(2);
  const option = (k: string) => args.find((a) => a.startsWith("--" + k + "="))?.slice(k.length + 3);
  const out = option("out") ?? ".shots/perfect";
  mkdirSync(out, { recursive: true });
  const server = serveHarness(option("bundle") ?? ensureHarness());
  const browser = await chromium.launch({
    executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/usr/bin/chromium",
  });
  const desktop = args.includes("--desktop");
  const w = desktop ? 1280 : args.includes("--small") ? 375 : 390,
    h = desktop ? 800 : w === 375 ? 667 : 844;
  const level = (option("level") ?? "normal") as Level;
  const seed = Number(option("seed") ?? 41030);
  const base = out + "/" + [game, level, w, seed].join("-");
  try {
    const stepped = args.includes("--stepped");
    const { page, context, full, errors } = await openPractice(
      browser,
      server.originFor("live"),
      game,
      level,
      w,
      h,
      seed,
      undefined,
      stepped,
    );
    const wait = async (ms: number) => {
      if (!stepped) return page.waitForTimeout(ms);
      await page.clock.runFor(ms);
    };
    let graded: ReturnType<typeof gradeAnswer> | undefined;
    await page.exposeFunction("localGrade", (answer: string, left: number) => {
      graded = gradeAnswer(full, answer, left, undefined, left);
      console.log(
        JSON.stringify({
          answer: answer.slice(0, 160),
          score: graded.score,
          success: graded.isCorrect,
          extra: graded.extra,
        }).slice(0, 650),
      );
      return {
        puzzle: full,
        // Practice returns the graded answer, with any draft timeline already stripped.
        answer: graded.answer,
        isCorrect: graded.isCorrect,
        score: graded.score,
        msRemaining: left,
        reactionAvgMs: graded.reactionAvgMs ?? null,
        extraJson: graded.extra ? JSON.stringify(graded.extra) : null,
      };
    });
    await page.evaluate(() => {
      const h = (window as LocalPractice).__harness,
        call = h.call;
      h.call = (file: string, name: string, ...a: unknown[]) => {
        if (name === "practiceGradeFn")
          return ({ data }: { data: { answer: string; msRemaining: number } }) =>
            (window as LocalPractice).localGrade(data.answer, data.msRemaining);
        return call(file, name, ...a);
      };
    });
    const shot = async (name: string) => {
      await page.screenshot({ path: base + "-" + name + ".png" });
    };
    try {
      if (stepped) {
        await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1500);
        await page.locator("[data-game-page-play]").first().click();
        for (let i = 0; i < 120; i++) {
          if (
            await page.evaluate(
              () =>
                (window as LocalPractice).__harness.opened &&
                !!document.querySelector("[data-game-stage]") &&
                !document.querySelector("[data-start-hold]"),
            )
          )
            break;
          await page.clock.fastForward(100);
        }
        if (!(await page.evaluate(() => (window as LocalPractice).__harness.opened)))
          throw Error("Game did not start");
      } else await play(page);
      await drive({ page, full, desktop, level, shot, wait });
      if (!args.includes("--partial")) {
        if (stepped) await wait(3800);
        else
          await page
            .waitForFunction(
              () =>
                /Answer|See how|See the|Your score|Well played|Play again|Next round|Show solution/i.test(
                  document.body.innerText,
                ) || document.querySelector("[data-performance-box],.tcl-box"),
              null,
              { timeout: 15000 },
            )
            .catch(() => undefined);
        if (!graded) throw Error("No round reached gradeAnswer");
        await wait(1250);
        await shot("box");
        console.log("Box", (await page.evaluate(sampleFrame)).text.slice(0, 230));
        const button = page
          .getByRole("button", {
            name: /^(View |Show |See |See the |Your )?(Continue|Answers?|Solution|Reveal|Review)( .*)?$/i,
          })
          .first();
        if (await button.isVisible()) {
          await button.click({ timeout: 3000 });
          await wait(700);
          await shot("reveal");
          const f = await page.evaluate(sampleFrame);
          console.log("Reveal", f.text.slice(0, 260), f.clipped);
          await review?.({ page, full, desktop, level, shot, wait });
        }
      }
      if (errors.length) throw Error(errors.join("\n"));
    } catch (e) {
      await shot("failure").catch(() => undefined);
      console.error(
        errors,
        (
          await page
            .locator("body")
            .innerText()
            .catch(() => "")
        ).slice(0, 450),
      );
      throw e;
    } finally {
      await context.close();
    }
  } finally {
    await browser.close();
    server.stop();
  }
}
